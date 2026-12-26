# Peak Sports Rehab

A small, standalone WordPress block theme for a fictional sports therapy clinic in Denver. It is a portfolio demo and the landing page for the Agency Lead Bridge plugin. See the [live demo](https://live-peak-sports-rehab.pantheonsite.io).

Requires WordPress 6.6 or later and PHP 8.2 or later. There is no parent theme, build step, web font or external request.

## Prices are static

The service prices in `patterns/services.php` are plain text. They must match the ones in **Settings > Agency Lead Bridge**. If you change one, change the other. The 15% urgent rate in `patterns/faq.php` must match the plugin too.

## Where things are

- `theme.json`: colors, type, spacing and buttons.
- `style.css`: layout and states that `theme.json` can't express.
- `patterns/`: the header, footer and each section of the front page.
- `templates/front-page.html`: the order of the sections. It works without creating a page.
- `functions.php`: loads the assets and renders the form. If the plugin is inactive, visitors see a short message with the phone number.
- `assets/`: the hero drawing, the logo mark and a small script that closes the mobile menu.

## Package

```bash
git archive --format=zip --prefix=peak-sports-rehab/ --output="$HOME/Downloads/peak-sports-rehab.zip" HEAD
```

## License

GPL-2.0-or-later.
