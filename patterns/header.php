<?php
/**
 * Title: Header
 * Slug: peak-sports-rehab/header
 * Categories: featured
 * Inserter: no
 *
 * @package PeakSportsRehab
 */

defined( 'ABSPATH' ) || exit;
?>
<!-- wp:group {"align":"full","className":"site-header on-dark","backgroundColor":"deep","textColor":"white","layout":{"type":"constrained"}} -->
<div class="wp-block-group alignfull site-header on-dark has-white-color has-deep-background-color has-text-color has-background">
<!-- wp:group {"align":"wide","className":"site-header__row","layout":{"type":"default"}} -->
<div class="wp-block-group alignwide site-header__row">
<!-- wp:paragraph {"className":"brand","style":{"elements":{"link":{"color":{"text":"var:preset|color|white"}}},"typography":{"fontWeight":"700"}},"fontSize":"medium","fontFamily":"display"} -->
<p class="brand has-link-color has-display-font-family has-medium-font-size" style="font-weight:700"><a href="<?php echo esc_url( home_url( '/' ) ); ?>">Peak Sports Rehab</a></p>
<!-- /wp:paragraph -->

<!-- wp:navigation {"overlayMenu":"mobile","overlayBackgroundColor":"deep","overlayTextColor":"white","ariaLabel":"Main","style":{"spacing":{"blockGap":"1.75rem"}},"fontSize":"small"} -->
<!-- wp:navigation-link {"label":"Services","url":"<?php echo esc_url( home_url( '/#services' ) ); ?>","kind":"custom"} /-->
<!-- wp:navigation-link {"label":"How it works","url":"<?php echo esc_url( home_url( '/#how-it-works' ) ); ?>","kind":"custom"} /-->
<!-- wp:navigation-link {"label":"Conditions","url":"<?php echo esc_url( home_url( '/#conditions' ) ); ?>","kind":"custom"} /-->
<!-- wp:navigation-link {"label":"FAQ","url":"<?php echo esc_url( home_url( '/#faq' ) ); ?>","kind":"custom"} /-->
<!-- /wp:navigation -->

<!-- wp:buttons -->
<div class="wp-block-buttons">
<!-- wp:button {"fontSize":"small"} -->
<div class="wp-block-button"><a class="wp-block-button__link has-small-font-size has-custom-font-size wp-element-button" href="<?php echo esc_url( home_url( '/#estimate' ) ); ?>">Get an estimate</a></div>
<!-- /wp:button -->
</div>
<!-- /wp:buttons -->
</div>
<!-- /wp:group -->
</div>
<!-- /wp:group -->
