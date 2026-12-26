/**
 * Closes the mobile menu after a link to a section on the same page. The core Navigation block keeps it
 * open, so it would cover the section the visitor just asked for.
 */
document.addEventListener( 'click', ( event ) => {
	const link = event.target.closest( '.wp-block-navigation__responsive-container.is-menu-open a[href*="#"]' );
	if ( link && link.pathname === window.location.pathname ) {
		link
			.closest( '.wp-block-navigation__responsive-container' )
			.querySelector( '.wp-block-navigation__responsive-container-close' )
			?.click();
	}
} );
