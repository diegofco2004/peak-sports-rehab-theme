<?php
/**
 * Title: Hero
 * Slug: peak-sports-rehab/hero
 * Categories: featured
 * Inserter: yes
 *
 * @package PeakSportsRehab
 */

defined( 'ABSPATH' ) || exit;
?>
<!-- wp:group {"tagName":"section","align":"full","className":"hero on-dark","style":{"spacing":{"padding":{"top":"var:preset|spacing|70","bottom":"var:preset|spacing|70"}}},"backgroundColor":"deep","textColor":"white","layout":{"type":"constrained"}} -->
<section class="wp-block-group alignfull hero on-dark has-white-color has-deep-background-color has-text-color has-background" style="padding-top:var(--wp--preset--spacing--70);padding-bottom:var(--wp--preset--spacing--70)">
<!-- wp:group {"align":"wide","className":"hero__grid","layout":{"type":"default"}} -->
<div class="wp-block-group alignwide hero__grid">
<!-- wp:group {"layout":{"type":"default"}} -->
<div class="wp-block-group">
<!-- wp:heading {"level":1,"style":{"typography":{"lineHeight":"1"}},"fontSize":"huge"} -->
<h1 class="wp-block-heading has-huge-font-size" style="line-height:1">Get back in motion. Know the price first.</h1>
<!-- /wp:heading -->

<!-- wp:paragraph {"textColor":"sage","fontSize":"medium"} -->
<p class="has-sage-color has-text-color has-medium-font-size">Sports rehab in Denver for people who run, lift, ride and play. Pick a service and see your self-pay range before you contact us.</p>
<!-- /wp:paragraph -->

<!-- wp:buttons {"style":{"spacing":{"margin":{"top":"var:preset|spacing|40"}}}} -->
<div class="wp-block-buttons" style="margin-top:var(--wp--preset--spacing--40)">
<!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="#estimate">Get an estimate</a></div>
<!-- /wp:button -->

<!-- wp:button {"textColor":"white","className":"is-style-outline"} -->
<div class="wp-block-button is-style-outline"><a class="wp-block-button__link has-white-color has-text-color wp-element-button" href="#services">See services</a></div>
<!-- /wp:button -->
</div>
<!-- /wp:buttons -->
</div>
<!-- /wp:group -->

<!-- wp:image {"className":"hero__art"} -->
<figure class="wp-block-image hero__art"><img src="<?php echo esc_url( get_theme_file_uri( 'assets/images/motion.svg' ) ); ?>" alt=""/></figure>
<!-- /wp:image -->
</div>
<!-- /wp:group -->
</section>
<!-- /wp:group -->
