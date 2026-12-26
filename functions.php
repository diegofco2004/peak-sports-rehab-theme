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
 * Enqueues the stylesheet and the scripts. The runner is only on the front page.
 */
function enqueue_assets(): void {
	$version = (string) wp_get_theme()->get( 'Version' );
	wp_enqueue_style( 'peak-sports-rehab', get_stylesheet_uri(), array(), $version );
	$script  = array(
		'in_footer' => true,
		'strategy'  => 'defer',
	);
	$needs   = array();
	if ( is_front_page() ) {
		$needs[] = 'peak-sports-rehab-stride';
		wp_enqueue_script( 'peak-sports-rehab-stride', get_theme_file_uri( 'assets/js/stride.js' ), array(), $version, $script );
	}
	wp_enqueue_script( 'peak-sports-rehab', get_theme_file_uri( 'assets/js/site.js' ), $needs, $version, $script );
}
add_action( 'wp_enqueue_scripts', __NAMESPACE__ . '\\enqueue_assets' );

/**
 * Preloads the heading font, so the fallback is rarely seen.
 *
 * @param array<int, array<string, string>> $resources Resources to preload.
 * @return array<int, array<string, string>>
 */
function preload_font( array $resources ): array {
	$resources[] = array(
		'href'        => get_theme_file_uri( 'assets/fonts/barlow-semi-condensed-bold.woff2' ),
		'as'          => 'font',
		'type'        => 'font/woff2',
		'crossorigin' => 'anonymous',
	);
	return $resources;
}
add_filter( 'wp_preload_resources', __NAMESPACE__ . '\\preload_font' );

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
