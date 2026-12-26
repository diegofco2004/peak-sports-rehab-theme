/**
 * Motion and wayfinding. The page is complete without this file: it only rewinds finished states and
 * plays them back, so nothing depends on it to be visible.
 */
( function () {
	'use strict';

	const reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	const clamp = ( value ) => Math.min( Math.max( value, 0 ), 1 );
	const easeOut = ( t ) => 1 - ( 1 - t ) ** 3;
	const all = ( selector, parent = document ) => Array.from( parent.querySelectorAll( selector ) );
	const pageTop = ( element ) => element.getBoundingClientRect().top + window.scrollY;

	const header = document.querySelector( '.site-header' );
	const updaters = [];
	let frame = 0;

	// The only animation frame for scrolling. It repeats just while an updater says it isn't settled.
	function requestTick() {
		frame ||= window.requestAnimationFrame( ( now ) => {
			frame = 0;
			if ( updaters.map( ( { update } ) => update( now ) ).includes( true ) ) {
				requestTick();
			}
		} );
	}

	function measure() {
		updaters.forEach( ( updater ) => updater.measure() );
		requestTick();
	}

	// Skips the work while the element is off screen, except for one last update as it leaves.
	function addVisible( element, updater ) {
		let visible = false;
		let pending = true;
		new IntersectionObserver( ( [ entry ] ) => {
			visible = entry.isIntersecting;
			pending = true;
			requestTick();
		} ).observe( element );
		updaters.push( {
			measure: updater.measure,
			update( now ) {
				if ( ! visible && ! pending ) {
					return false;
				}
				pending = false;
				return updater.update( now, visible ) && visible;
			},
		} );
	}

	/* Hero: one leg moves through the stride and leaves its phases and joint paths behind. */

	// Joint positions at a point of the stride, from 0 to 1. The static drawing in patterns/hero.php
	// comes from the same formula.
	function pose( u ) {
		const p = ( u * 1.02 + 0.06 ) % 1;
		const bump = ( mid, width ) =>
			[ -1, 0, 1 ].reduce( ( sum, turn ) => sum + Math.exp( -( ( ( p - mid + turn ) / width ) ** 2 ) ), 0 );
		const move = ( [ x, y ], length, degrees ) => {
			const angle = ( degrees * Math.PI ) / 180;
			return [ x + length * Math.sin( angle ), y + length * Math.cos( angle ) ];
		};
		const thigh = 16 + 34 * Math.cos( 2 * Math.PI * p );
		const shin = thigh - 14 - 82 * bump( 0.72, 0.15 ) - 16 * bump( 0.14, 0.1 );
		const hip = [ 90 + u * 700, 236 - 12 * Math.cos( 4 * Math.PI * ( p - 0.12 ) ) ];
		const knee = move( hip, 150, thigh );
		const ankle = move( knee, 150, shin );
		const toe = move( ankle, 42, shin + 82 - 22 * bump( 0.55, 0.15 ) );
		return { shoulder: [ hip[ 0 ] + 40, hip[ 1 ] - 168 ], hip, knee, ankle, toe };
	}

	// Returns how much of a joint's path is drawn at a point of the stride.
	function pathMeter( joint ) {
		const steps = 110;
		const lengths = [ 0 ];
		let last = pose( 0 )[ joint ];
		for ( let i = 1; i <= steps; i++ ) {
			const next = pose( i / steps )[ joint ];
			lengths.push( lengths[ i - 1 ] + Math.hypot( next[ 0 ] - last[ 0 ], next[ 1 ] - last[ 1 ] ) );
			last = next;
		}
		return ( u ) => {
			const i = Math.min( Math.floor( u * steps ), steps - 1 );
			return ( lengths[ i ] + ( lengths[ i + 1 ] - lengths[ i ] ) * ( u * steps - i ) ) / lengths[ steps ];
		};
	}

	function setUpStride( svg ) {
		const REST = 0.34; // Where the opening stride stops.
		const INTRO_MS = 1000;
		const leg = svg.querySelector( '.stride__leg path' );
		const joints = [ 'hip', 'knee', 'ankle' ].map( ( name ) => [ name, svg.querySelector( '[data-joint="' + name + '"]' ) ] );
		const paths = [ 'knee', 'ankle' ].map( ( name ) => [ svg.querySelector( '[data-path="' + name + '"]' ), pathMeter( name ) ] );
		const phases = all( '.stride__phases path', svg );
		const restored = window.scrollY > 0;
		let start = 0;
		let end = 1;
		let drawn = -1;
		let introStart = restored ? -INTRO_MS : 0;

		function draw( u ) {
			const joint = pose( u );
			leg.setAttribute( 'd', 'M' + Object.values( joint ).map( ( point ) => point.map( ( n ) => n.toFixed( 1 ) ).join( ' ' ) ).join( 'L' ) );
			joints.forEach( ( [ name, dot ] ) => {
				dot.setAttribute( 'cx', joint[ name ][ 0 ].toFixed( 1 ) );
				dot.setAttribute( 'cy', joint[ name ][ 1 ].toFixed( 1 ) );
			} );
			paths.forEach( ( [ path, meter ] ) => path.setAttribute( 'stroke-dashoffset', ( 1 - meter( u ) ).toFixed( 4 ) ) );
			// Phases still to come stay faint, and fade in as the leg gets to them.
			phases.forEach( ( phase, i ) => {
				const reached = clamp( ( u - i / ( phases.length - 1 ) ) * 14 + 1 );
				phase.setAttribute( 'opacity', ( 0.1 + ( +phase.dataset.opacity - 0.1 ) * reached ).toFixed( 3 ) );
			} );
		}

		addVisible( svg, {
			// Progress follows the drawing itself, which sits below the text on small screens.
			measure() {
				const top = pageTop( svg );
				const height = svg.getBoundingClientRect().height;
				start = Math.max( 0, top + height * 0.6 - window.innerHeight );
				end = Math.max( start + 160, top + height * 0.4 - header.offsetHeight );
			},
			update( now, visible ) {
				introStart ||= now;
				const intro = visible ? clamp( ( now - introStart ) / INTRO_MS ) : 1;
				const target = REST + ( 1 - REST ) * clamp( ( window.scrollY - start ) / ( end - start ) );
				const goal = target * easeOut( intro );
				// Wheel steps are large, so the leg covers part of the distance on each frame. Once off screen
				// it goes straight to its place.
				const next = ! visible || intro < 1 || drawn < 0 || Math.abs( goal - drawn ) < 0.002 ? goal : drawn + ( goal - drawn ) * 0.3;
				if ( next !== drawn ) {
					drawn = next;
					draw( next );
				}
				return intro < 1 || drawn !== goal;
			},
		} );
		svg.classList.add( 'is-ready' );
	}

	/* How it works: the line carries the progress, and each number lights up when the line gets there. */

	function setUpSteps( list ) {
		const items = all( ':scope > li', list );
		const fills = items.map( ( item ) => {
			const cover = document.createElement( 'span' );
			const fill = document.createElement( 'span' );
			cover.className = 'steps__cover';
			fill.className = 'steps__fill';
			cover.ariaHidden = fill.ariaHidden = 'true';
			item.append( cover, fill );
			return fill;
		} );
		let start = 0;
		let end = 1;
		let stops = [];
		list.classList.add( 'is-live' );

		addVisible( list, {
			measure() {
				const top = pageTop( list );
				const vertical = items[ 1 ].offsetLeft === items[ 0 ].offsetLeft;
				const view = window.innerHeight;
				const distances = items.map( ( item ) => ( vertical ? item.offsetTop - items[ 0 ].offsetTop : item.offsetLeft - items[ 0 ].offsetLeft ) );
				const total = distances.at( -1 );
				stops = distances.map( ( distance ) => distance / total );
				start = top - view * ( vertical ? 0.65 : 0.8 );
				end = vertical ? start + total : top - view * 0.4;
			},
			update() {
				const progress = ( window.scrollY - start ) / ( end - start );
				items.forEach( ( item, i ) => {
					item.classList.toggle( 'is-reached', progress >= stops[ i ] );
					const length = ( stops[ i + 1 ] ?? 1 ) - stops[ i ];
					fills[ i ].style.setProperty( '--fill', length ? clamp( ( progress - stops[ i ] ) / length ).toFixed( 4 ) : 0 );
				} );
				return false;
			},
		} );
	}

	/* Entrances. Only what is still below the screen waits, so a reload or a deep link never hides content. */

	function setUpEntrances() {
		const waiting = [];
		const target = window.location.hash && document.getElementById( window.location.hash.slice( 1 ) );
		const limit = Math.max( window.innerHeight, target ? target.getBoundingClientRect().bottom : 0 );
		const below = ( element ) => element.getBoundingClientRect().top > limit;
		const observer = new IntersectionObserver(
			( entries ) =>
				entries.forEach( ( entry ) => {
					if ( entry.isIntersecting ) {
						entry.target.classList.add( 'is-in' );
						observer.unobserve( entry.target );
					}
				} ),
			{ rootMargin: '0px 0px -12% 0px' }
		);
		all( '.range, .conditions' ).forEach( ( element ) => below( element ) && waiting.push( element ) );
		waiting.forEach( ( element ) => {
			element.classList.add( 'is-waiting' );
			observer.observe( element );
		} );
	}

	/* Navigation: marks the section on screen and slides the indicator to it. */

	function setUpNavigation() {
		const links = all( '.wp-block-navigation a[href*="#"], .wp-block-button a[href*="#"]', header )
			.map( ( link ) => ( { link, section: document.getElementById( link.hash.slice( 1 ) ) } ) )
			.filter( ( { link, section } ) => section && link.pathname === window.location.pathname );
		const indicator = document.createElement( 'span' );
		let sections = [];
		let bottom = 0;
		let current = null;
		let compact = null;

		indicator.className = 'site-header__indicator';
		indicator.ariaHidden = 'true';
		header.append( indicator );

		function placeIndicator() {
			const box = current?.link.getBoundingClientRect();
			const shown = Boolean( box?.width ) && ! header.querySelector( '.is-menu-open' );
			// It fades in on the spot when it wasn't visible, and slides otherwise.
			if ( shown && ! indicator.classList.contains( 'is-shown' ) ) {
				indicator.classList.add( 'is-placing' );
			}
			if ( shown ) {
				const left = box.left - header.getBoundingClientRect().left;
				indicator.style.transform = 'translateX(' + left + 'px) scaleX(' + box.width / 100 + ')';
			}
			indicator.getBoundingClientRect();
			indicator.classList.remove( 'is-placing' );
			indicator.classList.toggle( 'is-shown', shown );
		}

		updaters.push( {
			measure() {
				sections = links
					.map( ( entry ) => ( { ...entry, top: pageTop( entry.section ) } ) )
					.sort( ( a, b ) => a.top - b.top );
				bottom = document.documentElement.scrollHeight - window.innerHeight;
				placeIndicator();
			},
			update() {
				const y = window.scrollY;
				if ( compact !== y > 24 ) {
					compact = y > 24;
					header.classList.toggle( 'is-compact', compact );
				}
				const line = y + window.innerHeight * 0.35;
				const next = y >= bottom - 2 && y > 0 ? sections.at( -1 ) : sections.findLast( ( { top } ) => top <= line );
				if ( next?.link !== current?.link ) {
					current?.link.removeAttribute( 'aria-current' );
					next?.link.setAttribute( 'aria-current', 'true' );
					current = next;
					placeIndicator();
				}
				return false;
			},
		} );

		// The core Navigation block keeps the mobile menu open after a link to the same page.
		header.addEventListener( 'click', ( event ) => {
			const menu = event.target.closest( 'a[href*="#"]' )?.closest( '.is-menu-open' );
			menu?.querySelector( '.wp-block-navigation__responsive-container-close' )?.click();
		} );
	}

	/* Services: a link to the form also picks its service there. */

	function setUpServicePicks() {
		const form = document.querySelector( '#estimate form' );
		const service = form?.elements.namedItem( 'serviceType' );
		const urgency = form?.elements.namedItem( 'urgency' );
		if ( ! service || ! urgency ) {
			return;
		}

		const note = document.createElement( 'p' );
		const describedBy = urgency.getAttribute( 'aria-describedby' ) ?? '';
		note.className = 'picked-service';
		note.id = 'picked-service';

		function clearNote() {
			note.remove();
			urgency.setAttribute( 'aria-describedby', describedBy );
		}

		all( '.service' ).forEach( ( row ) => {
			const name = row.querySelector( 'h3' ).textContent.trim();
			row.querySelector( 'a[href="#estimate"]' )?.addEventListener( 'click', () => {
				const option = Array.from( service.options ).find( ( { text } ) => text.trim() === name );
				if ( ! option ) {
					return;
				}
				service.value = option.value;
				// form.js listens to "input", which a script has to send itself.
				service.dispatchEvent( new Event( 'input', { bubbles: true } ) );
				note.textContent = 'You picked ' + name + '.';
				service.after( note );
				urgency.setAttribute( 'aria-describedby', ( note.id + ' ' + describedBy ).trim() );

				// After the browser has followed the link.
				window.setTimeout( () => {
					form.scrollIntoView();
					urgency.focus( { preventScroll: true } );
				} );
			} );
		} );

		service.addEventListener( 'input', ( { isTrusted } ) => isTrusted && clearNote() );
		form.addEventListener( 'reset', clearNote );
		form.querySelector( '[data-role="sample"]' )?.addEventListener( 'click', clearNote );
	}

	setUpNavigation();
	setUpServicePicks();
	if ( ! reduced ) {
		all( '.stride' ).forEach( setUpStride );
		all( '.steps' ).forEach( setUpSteps );
		// By then the browser has restored the scroll position or jumped to the anchor.
		window.addEventListener( 'load', () => window.requestAnimationFrame( setUpEntrances ) );
	}

	measure();
	window.addEventListener( 'scroll', requestTick, { passive: true } );
	window.addEventListener( 'resize', measure, { passive: true } );
	new ResizeObserver( measure ).observe( document.body );
} )();
