<?php
/**
 * Theme setup. Design settings live in theme.json.
 *
 * @package PeakSportsRehab
 */

declare( strict_types=1 );

namespace PeakSportsRehab;

defined( 'ABSPATH' ) || exit;

const FORM_SHORTCODE = 'agency_lead_form';

/**
 * Loads the stylesheet in the editor.
 */
function setup(): void {
	add_editor_style( 'style.css' );
}
add_action( 'after_setup_theme', __NAMESPACE__ . '\\setup' );

/**
 * Enqueues the stylesheet and the mobile menu script.
 */
function enqueue_assets(): void {
	$version = (string) wp_get_theme()->get( 'Version' );
	wp_enqueue_style( 'peak-sports-rehab', get_stylesheet_uri(), array(), $version );
	wp_enqueue_script(
		'peak-sports-rehab-menu',
		get_theme_file_uri( 'assets/js/menu.js' ),
		array(),
		$version,
		array(
			'in_footer' => true,
			'strategy'  => 'defer',
		)
	);
}
add_action( 'wp_enqueue_scripts', __NAMESPACE__ . '\\enqueue_assets' );

/**
 * Renders the lead form's Shortcode block.
 *
 * Shortcodes inside a theme pattern are not expanded by WordPress, and without the plugin the visitor
 * would see the raw tag. This covers both cases.
 *
 * @param string               $content Rendered block.
 * @param array<string, mixed> $block   Parsed block.
 */
function render_form_block( string $content, array $block ): string {
	$source = trim( (string) ( $block['innerHTML'] ?? '' ) );

	// WordPress may have expanded it already. The core block would then add stray paragraphs to the form.
	if ( str_contains( $source, 'agency-lead-bridge__form' ) ) {
		return $source;
	}
	if ( ! str_contains( $source, '[' . FORM_SHORTCODE ) ) {
		return $content;
	}
	if ( shortcode_exists( FORM_SHORTCODE ) ) {
		return do_shortcode( $source );
	}

	return sprintf(
		'<p class="form-notice">%s <a href="tel:+13035550142">(303) 555-0142</a>.</p>',
		esc_html__( 'Our online estimate form is taking a short break. The price ranges on this page are still current, and you can reach the front desk at', 'peak-sports-rehab' )
	);
}
add_filter( 'render_block_core/shortcode', __NAMESPACE__ . '\\render_form_block', 10, 2 );
