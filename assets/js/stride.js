/**
 * The hero runner. StrideFigure calculates the drawing at any point of the run, from 0 to 1, and
 * mountStride puts it in an SVG and returns the function that moves it. site.js decides when.
 *
 * patterns/hero.php holds the output of StrideFigure.markup( config.rest, true ). If the geometry changes
 * here, it has to be generated again.
 */
( function ( root ) {
	'use strict';

	const RAD = Math.PI / 180;

	// Keyframes over one gait cycle, where 0 is foot contact. Angles in degrees.
	const KEYS = {
		thigh: [ [ 0, 34 ], [ 0.12, 22 ], [ 0.25, -2 ], [ 0.37, -24 ], [ 0.46, -20 ], [ 0.6, 18 ], [ 0.74, 58 ], [ 0.84, 62 ], [ 0.93, 46 ] ],
		knee: [ [ 0, 14 ], [ 0.12, 36 ], [ 0.25, 30 ], [ 0.37, 12 ], [ 0.48, 48 ], [ 0.62, 108 ], [ 0.74, 104 ], [ 0.85, 62 ], [ 0.94, 18 ] ],
		foot: [ [ 0, 102 ], [ 0.07, 90 ], [ 0.2, 88 ], [ 0.29, 62 ], [ 0.37, 36 ], [ 0.48, 4 ], [ 0.62, -14 ], [ 0.74, 34 ], [ 0.85, 86 ], [ 0.94, 112 ] ],
	};
	const LENGTH = { thigh: 100, shank: 98, foot: 34, torso: 118, upper: 62, fore: 56 };
	const STANCE = 0.37;

	// Outlines as [ position along the limb from 0 to 1, distance to the side ]. A positive side is the front.
	const OUTLINE = {
		thigh: [ [ -0.1, 0 ], [ -0.04, 17 ], [ 0.2, 21 ], [ 0.5, 18 ], [ 0.8, 12.5 ], [ 1, 11 ], [ 1.07, 0 ], [ 1, -9 ], [ 0.8, -11 ], [ 0.5, -16 ], [ 0.2, -21 ], [ -0.02, -20 ] ],
		shorts: [ [ -0.16, 0 ], [ -0.12, 17 ], [ 0.1, 22 ], [ 0.44, 21.5 ], [ 0.47, 0 ], [ 0.42, -20.5 ], [ 0.1, -24 ], [ -0.1, -20 ] ],
		shank: [ [ -0.07, 0 ], [ -0.02, 10 ], [ 0.15, 10 ], [ 0.5, 8 ], [ 0.85, 5.5 ], [ 1.02, 6 ], [ 1.06, 0 ], [ 1, -5.5 ], [ 0.8, -6 ], [ 0.55, -11 ], [ 0.3, -16.5 ], [ 0.12, -14 ], [ 0, -9 ] ],
		upper: [ [ -0.12, 0 ], [ -0.04, 11 ], [ 0.2, 11.5 ], [ 0.6, 8.5 ], [ 1, 7 ], [ 1.08, 0 ], [ 1, -7 ], [ 0.6, -9 ], [ 0.2, -11 ], [ -0.04, -10 ] ],
		fore: [ [ -0.08, 0 ], [ 0, 7 ], [ 0.25, 8.5 ], [ 0.7, 5.5 ], [ 0.98, 4.5 ], [ 1.08, 7 ], [ 1.26, 6.5 ], [ 1.34, 0 ], [ 1.24, -6 ], [ 1.05, -5 ], [ 0.7, -5 ], [ 0.25, -7.5 ], [ 0, -7 ] ],
		// Up the spine, from the hip to the neck.
		torso: [ [ -0.1, 0 ], [ -0.08, -17 ], [ 0.08, -19 ], [ 0.35, -14.5 ], [ 0.6, -17 ], [ 0.85, -21 ], [ 1.0, -17 ], [ 1.1, -7 ], [ 1.1, 5 ], [ 1.0, 13 ], [ 0.8, 21 ], [ 0.6, 20 ], [ 0.35, 15 ], [ 0.1, 15.5 ], [ -0.06, 14 ] ],
		neck: [ [ 0, 0 ], [ 0, -9 ], [ 0.5, -8 ], [ 1, -8 ], [ 1, 8 ], [ 0.5, 7 ], [ 0, 9 ] ],
		head: [ [ -0.02, 1 ], [ 0.1, 15 ], [ 0.24, 17.5 ], [ 0.42, 18 ], [ 0.5, 21 ], [ 0.62, 17.5 ], [ 0.85, 15 ], [ 1.02, 2 ], [ 0.96, -13 ], [ 0.7, -20.5 ], [ 0.4, -19 ], [ 0.15, -11 ] ],
		cap: [ [ 0.7, 17 ], [ 0.88, 17 ], [ 1.07, 3 ], [ 1.0, -15 ], [ 0.72, -23 ], [ 0.42, -21.5 ], [ 0.3, -13 ], [ 0.46, -5 ], [ 0.62, 3 ] ],
		bun: [ [ 0, 0 ], [ 0.1, 8 ], [ 0.5, 9.5 ], [ 1, 5 ], [ 1.1, 0 ], [ 0.9, -6 ], [ 0.45, -8 ], [ 0.1, -6 ] ],
		// From heel to toe. Here the side points up.
		shoe: [ [ -0.42, 6 ], [ -0.36, 13 ], [ 0.1, 13 ], [ 0.38, 8 ], [ 0.85, 2 ], [ 1.12, -3 ], [ 1.16, -9 ], [ 1.0, -13 ], [ 0.5, -13.5 ], [ 0, -14.5 ], [ -0.4, -14 ], [ -0.5, -5 ] ],
	};

	// From back to front.
	const ORDER = [ 'farArm', 'farLeg', 'farShoe', 'farShorts', 'tail', 'neck', 'head', 'hair', 'nearLeg', 'nearShoe', 'torso', 'nearShorts', 'nearArm' ];
	const JOINTS = { hip: 6.5, knee: 6, ankle: 6 };

	// The runner crosses the frame from x0 to x1 and leaves echoes of the stride behind.
	const config = { x0: 120, x1: 590, ground: 452, t0: 0.079, cycle: 585, echoes: 7, rest: 0.4 };

	const clamp = ( value ) => Math.max( 0, Math.min( 1, value ) );
	const round = ( n ) => Math.round( n * 10 ) / 10;
	const flip = ( points ) => points.map( ( [ along, side ] ) => [ along, -side ] );
	const go = ( [ x, y ], degrees, length ) => [ x + Math.sin( degrees * RAD ) * length, y + Math.cos( degrees * RAD ) * length ];

	// Smooth value of a looping set of keyframes.
	function curve( keys, time ) {
		const t = ( ( time % 1 ) + 1 ) % 1;
		const n = keys.length;
		const last = keys.findLastIndex( ( [ at ] ) => t >= at );
		const i = last < 0 ? n - 1 : last;
		const key = ( q ) => {
			const [ at, value ] = keys[ ( ( q % n ) + n ) % n ];
			return [ at + Math.floor( q / n ), value ];
		};
		const [ a, b, c, d ] = [ key( i - 1 ), key( i ), key( i + 1 ), key( i + 2 ) ];
		const h = c[ 0 ] - b[ 0 ];
		const u = ( t - b[ 0 ] ) / h;
		const m1 = ( ( c[ 1 ] - a[ 1 ] ) / ( c[ 0 ] - a[ 0 ] ) ) * h;
		const m2 = ( ( d[ 1 ] - b[ 1 ] ) / ( d[ 0 ] - b[ 0 ] ) ) * h;
		const u2 = u * u;
		const u3 = u2 * u;
		return ( 2 * u3 - 3 * u2 + 1 ) * b[ 1 ] + ( u3 - 2 * u2 + u ) * m1 + ( 3 * u2 - 2 * u3 ) * c[ 1 ] + ( u3 - u2 ) * m2;
	}

	function leg( hip, t ) {
		const thigh = curve( KEYS.thigh, t );
		const shank = thigh - curve( KEYS.knee, t );
		const foot = curve( KEYS.foot, t );
		const knee = go( hip, thigh, LENGTH.thigh );
		const ankle = go( knee, shank, LENGTH.shank );
		const heelY = go( ankle, foot - 90, 15 )[ 1 ];
		const toeY = go( go( ankle, foot, LENGTH.foot ), foot - 90, 13 )[ 1 ];
		return { hip, knee, ankle, thigh, shank, foot, low: Math.max( heelY, toeY ) };
	}

	// Height of the hip above the ground. It repeats every half cycle, with a short flight at the end.
	function lift( t ) {
		const half = ( ( t % 0.5 ) + 0.5 ) % 0.5;
		const stance = ( at ) => leg( [ 0, 0 ], at ).low;
		if ( half <= STANCE ) {
			return stance( half );
		}
		const u = ( half - STANCE ) / ( 0.5 - STANCE );
		const from = stance( STANCE );
		return from + ( stance( 0 ) - from ) * u + 4 * u * ( 1 - u ) * 9;
	}

	// Closed, smooth outline placed at a joint and turned to an angle.
	function shape( origin, degrees, length, points ) {
		const s = Math.sin( degrees * RAD );
		const c = Math.cos( degrees * RAD );
		const n = points.length;
		const p = points.map( ( [ along, side ] ) => [ origin[ 0 ] + s * along * length + c * side, origin[ 1 ] + c * along * length - s * side ] );
		return (
			p.reduce( ( d, b, i ) => {
				const a = p[ ( i - 1 + n ) % n ];
				const e = p[ ( i + 1 ) % n ];
				const g = p[ ( i + 2 ) % n ];
				const numbers = [
					b[ 0 ] + ( e[ 0 ] - a[ 0 ] ) / 6,
					b[ 1 ] + ( e[ 1 ] - a[ 1 ] ) / 6,
					e[ 0 ] - ( g[ 0 ] - b[ 0 ] ) / 6,
					e[ 1 ] - ( g[ 1 ] - b[ 1 ] ) / 6,
					...e,
				];
				return d + 'C' + numbers.map( round ).join( ' ' );
			}, 'M' + p[ 0 ].map( round ).join( ' ' ) ) + 'Z'
		);
	}

	function pose( t, x, ground ) {
		const hip = [ x, ground - lift( t ) ];
		const up = 180 - ( 11 + 2 * Math.cos( 4 * Math.PI * t ) );
		const neck = go( hip, up, LENGTH.torso );
		const shoulder = go( hip, up, LENGTH.torso * 0.9 );
		const head = go( neck, up - 6, 17 );
		const swing = 20 * Math.sin( 4 * Math.PI * t + 0.6 );
		const near = leg( hip, t );
		const far = leg( hip, t + 0.5 );
		const arm = ( at ) => {
			const c = Math.cos( 2 * Math.PI * ( at - 0.88 ) );
			const upper = -14 - 46 * c;
			const elbow = go( shoulder, upper, LENGTH.upper );
			return shape( shoulder, upper, LENGTH.upper, OUTLINE.upper ) + shape( elbow, upper + ( 98 - 14 * c ), LENGTH.fore, OUTLINE.fore );
		};
		const legShape = ( side ) =>
			shape( side.knee, side.shank, LENGTH.shank, OUTLINE.shank ) + shape( hip, side.thigh, LENGTH.thigh, OUTLINE.thigh );
		const shoe = ( side ) => shape( side.ankle, side.foot, LENGTH.foot, OUTLINE.shoe );
		return {
			near,
			hip,
			d: {
				farArm: arm( t + 0.5 ),
				farLeg: legShape( far ),
				farShoe: shoe( far ),
				farShorts: shape( hip, far.thigh, LENGTH.thigh, OUTLINE.shorts ),
				tail: shape( go( head, up + 32, 32 ), -62 + swing, 42, OUTLINE.bun ),
				neck: shape( go( neck, up, -4 ), up - 8, 28, flip( OUTLINE.neck ) ),
				head: shape( head, up - 4, 46, flip( OUTLINE.head ) ),
				hair: shape( head, up - 4, 46, flip( OUTLINE.cap ) ),
				nearLeg: legShape( near ),
				nearShoe: shoe( near ),
				torso: shape( hip, up, LENGTH.torso, flip( OUTLINE.torso ) ),
				nearShorts: shape( hip, near.thigh, LENGTH.thigh, OUTLINE.shorts ),
				nearArm: arm( t ),
			},
		};
	}

	function figure( progress ) {
		const distance = ( config.x1 - config.x0 ) * progress;
		return pose( config.t0 + distance / config.cycle, config.x0 + distance, config.ground );
	}

	// Path of the ankle, sampled once and then cut at the current point.
	const SAMPLES = 120;
	let samples;
	function trail( progress ) {
		samples ??= Array.from( { length: SAMPLES + 1 }, ( _, i ) => figure( i / SAMPLES ).near.ankle );
		const points = [ ...samples.slice( 0, Math.floor( progress * SAMPLES ) + 1 ), figure( progress ).near.ankle ];
		return 'M' + points.map( ( point ) => point.map( round ).join( ' ' ) ).join( 'L' );
	}

	const echoAt = ( i ) => i / config.echoes;
	const echoOpacity = ( i, progress ) => clamp( ( progress - echoAt( i ) - 0.045 ) * 14 ).toFixed( 3 );
	const shadowOf = ( hip ) => ( { cx: ( hip[ 0 ] + 8 ).toFixed( 1 ), rx: ( 62 + 0.35 * ( hip[ 1 ] - 262 ) ).toFixed( 1 ) } );

	// The whole drawing as SVG. visibleOnly leaves out the echoes that can't be seen yet.
	function markup( progress, visibleOnly = false ) {
		const now = figure( progress );
		const shadow = shadowOf( now.hip );
		const echoes = Array.from( { length: config.echoes }, ( _, i ) => {
			const opacity = echoOpacity( i, progress );
			if ( visibleOnly && Number( opacity ) === 0 ) {
				return '';
			}
			const { d } = figure( echoAt( i ) );
			// The same outlines twice: all the edges first, then all the fills on top.
			const id = 'stride-echo-' + i;
			return `<g class="echo" style="--i:${ i };opacity:${ opacity }"><g class="edge"><g id="${ id }">${ ORDER.map( ( part ) => `<path d="${ d[ part ] }"/>` ).join( '' ) }</g></g><use class="fill" href="#${ id }"/></g>`;
		} );
		return [
			`<path class="ground" d="M-16 ${ config.ground + 0.5 }H730"/>`,
			'<g class="run">',
			...echoes,
			`<path class="trail" d="${ trail( progress ) }"/>`,
			`<ellipse class="shadow" cx="${ shadow.cx }" cy="${ config.ground + 7 }" rx="${ shadow.rx }" ry="5"/>`,
			...ORDER.map( ( part ) => `<path class="${ part }" d="${ now.d[ part ] }"/>` ),
			...Object.entries( JOINTS ).map( ( [ joint, r ] ) => {
				const [ x, y ] = now.near[ joint ];
				return `<circle class="joint" data-joint="${ joint }" cx="${ x.toFixed( 1 ) }" cy="${ y.toFixed( 1 ) }" r="${ r }"/>`;
			} ),
			'</g>',
		]
			.filter( Boolean )
			.join( '\n' );
	}

	root.StrideFigure = { config, figure, trail, markup, order: ORDER };

	root.mountStride = function ( svg, progress ) {
		svg.innerHTML = markup( progress );
		const parts = ORDER.map( ( part ) => [ part, svg.querySelector( '.' + part ) ] );
		const joints = Object.keys( JOINTS ).map( ( joint ) => [ joint, svg.querySelector( '[data-joint="' + joint + '"]' ) ] );
		const echoes = Array.from( svg.querySelectorAll( '.echo' ) );
		const path = svg.querySelector( '.trail' );
		const shadow = svg.querySelector( '.shadow' );

		return function draw( value ) {
			const at = clamp( value );
			const now = figure( at );
			const { cx, rx } = shadowOf( now.hip );
			parts.forEach( ( [ part, element ] ) => element.setAttribute( 'd', now.d[ part ] ) );
			joints.forEach( ( [ joint, dot ] ) => {
				dot.setAttribute( 'cx', now.near[ joint ][ 0 ].toFixed( 1 ) );
				dot.setAttribute( 'cy', now.near[ joint ][ 1 ].toFixed( 1 ) );
			} );
			path.setAttribute( 'd', trail( at ) );
			shadow.setAttribute( 'cx', cx );
			shadow.setAttribute( 'rx', rx );
			echoes.forEach( ( echo, i ) => ( echo.style.opacity = echoOpacity( i, at ) ) );
		};
	};
} )( globalThis );
