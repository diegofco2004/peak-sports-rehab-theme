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

	/* Hero: the runner. stride.js draws it, and this decides how far along it is. */

	function setUpStride( svg ) {
		const { rest } = window.StrideFigure.config;
		const INTRO_MS = 1300;
		const FINISH = 0.85; // The last part of the hold rests on the final pose.
		const track = svg.closest( '.hero-track' );
		const hero = track.firstElementChild;
		const root = document.documentElement;
		const draw = window.mountStride( svg, reduced ? 1 : 0 );
		svg.classList.add( 'is-ready' );
		if ( reduced ) {
			return;
		}

		let start = 0;
		let length = 0;
		let drawn = 0;
		let introStart = 0;

		addVisible( svg, {
			// The CSS pins the hero, so the stretch is read from the layout instead of calculated again.
			measure() {
				root.style.setProperty( '--header-real', header.offsetHeight + 'px' );
				root.style.setProperty( '--hero-real', hero.offsetHeight + 'px' );
				const { position, top } = window.getComputedStyle( hero );
				length = position === 'sticky' ? track.offsetHeight - hero.offsetHeight : 0;
				start = pageTop( track ) - parseFloat( top );
			},
			update( now, visible ) {
				// A position before the page has loaded is one the browser restored: no opening run then.
				const restored = document.readyState !== 'complete' && window.scrollY > 0;
				introStart = restored ? now - INTRO_MS : introStart || now;
				const intro = visible ? clamp( ( now - introStart ) / INTRO_MS ) : 1;
				// Without a hold, as in older browsers, the opening run goes all the way.
				const held = length > 0 ? clamp( ( window.scrollY - start ) / ( length * FINISH ) ) : 1;
				const goal = ( rest + ( 1 - rest ) * held ) * easeOut( intro );
				// Wheel steps are large, so the runner covers part of the distance on each frame. Off screen it
				// goes straight to its place.
				const next = ! visible || restored || intro < 1 || Math.abs( goal - drawn ) < 0.0006 ? goal : drawn + ( goal - drawn ) * 0.18;
				if ( next !== drawn ) {
					drawn = next;
					draw( next );
				}
				return intro < 1 || drawn !== goal;
			},
		} );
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
	if ( window.mountStride ) {
		all( '.hero-track .stride' ).forEach( setUpStride );
	}
	if ( ! reduced ) {
		all( '.steps' ).forEach( setUpSteps );
		// By then the browser has restored the scroll position or jumped to the anchor.
		window.addEventListener( 'load', () => window.requestAnimationFrame( setUpEntrances ) );
	}

	measure();
	window.addEventListener( 'scroll', requestTick, { passive: true } );
	window.addEventListener( 'resize', measure, { passive: true } );
	new ResizeObserver( measure ).observe( document.body );
	document.fonts.ready.then( measure );
} )();
