# Peak Sports Rehab

A small, standalone WordPress block theme for a fictional sports therapy clinic in Denver. It is a portfolio demo and the landing page for the Agency Lead Bridge plugin. See the [live demo](https://live-peak-sports-rehab.pantheonsite.io).

Requires WordPress 6.6 or later and PHP 8.2 or later. There is no parent theme, build step, library or external request.

## Prices are static

The service prices in `patterns/services.php` are plain text. They must match the ones in **Settings > Agency Lead Bridge**. If you change one, change the other, along with the `--min` and `--max` of its price bar. The links that preselect a service in the form match it by name, so names must be the same too. The bars share a scale from $70 to $220, set in `style.css`. The 15% urgent rate in `patterns/faq.php` must match the plugin too.

## Where things are

- `theme.json`: colors, type, spacing and buttons.
- `style.css`: layout and states that `theme.json` can't express.
- `patterns/`: the header, footer and each section of the front page.
- `templates/front-page.html`: the order of the sections. It works without creating a page.
- `functions.php`: loads the assets and renders the form. If the plugin is inactive, visitors see a short message with the phone number.
- `assets/js/stride.js`: the runner in the hero. It only loads on the front page.
- `assets/js/site.js`: motion, the current section in the navigation, the service links and closing the mobile menu.
- `assets/fonts/`: Barlow Semi Condensed Bold for headings, with its SIL Open Font License.

## Motion

Each animation explains something: the runner in the hero and the steps line follow the scroll, the price bars show where each range sits, and the header marks the section on screen. The page is complete without JavaScript, and `prefers-reduced-motion` shows the finished states.

The hero stays in place for a short stretch of normal scrolling, set by `--hold` in `style.css`, so the whole runner is on screen while it moves. Without JavaScript or with reduced motion there is no such stretch.

The runner in `patterns/hero.php` is the output of `StrideFigure.markup( StrideFigure.config.rest, true )` in `stride.js`. To update it after changing the geometry, run that in the browser console on the front page and replace the contents of the `<svg>`.

## Package

```bash
git archive --format=zip --prefix=peak-sports-rehab/ --output="$HOME/Downloads/peak-sports-rehab.zip" HEAD
```

## License

GPL-2.0-or-later. The font has its own license in `assets/fonts/OFL.txt`.
