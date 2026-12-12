# korayoner.dev site kit

Every project page under `*.korayoner.dev` is built from this kit, so they
read as one family: the same head, logo tile, footer, favicon set, social
card, type and palette. The rules behind it are in [DESIGN.md](DESIGN.md).

| File | What it is |
|---|---|
| `kit.css` | Fonts, palette (`--kd-*`), the brand and the footer. Loaded before the page's own stylesheet. |
| `kit.mjs` | Stamps a page, checks it, draws its icons. The project list (`FAMILY`) and every logo live here. |
| `fonts/` | Inter and JetBrains Mono (OFL), the four subsets every page serves. |

## A page

A page directory holds `index.html`, `kit.json` and `fonts/`. `index.html`
marks three regions, which `kit.mjs` fills:

```html
<head>
<!-- kd:head -->
<!-- /kd:head -->
<link rel="stylesheet" href="style.css">          <!-- the page's own, after kit.css -->
…
<header class="top"><!-- kd:brand --><!-- /kd:brand --> … </header>
…
<!-- kd:foot -->
<!-- /kd:foot -->
```

`kit.json`:

```json
{
  "id": "blastmap",                      // an entry of FAMILY in kit.mjs: name, address, logo
  "title": "blastmap · what fails when a provider does",
  "description": "One or two sentences for search results and link previews.",
  "tagline": "what fails when a provider does",
  "note": "HTML for the footer's middle: what the page is, where the data comes from",
  "repo": "onerkoray/blastmap",
  "licence": "Apache-2.0 · data CC BY 4.0",
  "csp": "default-src 'self'; …",        // optional; the page's Content-Security-Policy
  "lang": "en",                          // optional
  "brand_href": "./",                    // optional
  "logo": "../brand/logo.svg",           // optional: also write the logo for the README
  "i18n": { "tagline": "key", "built_by": "key", "source": "key", "projects": "key" }  // optional: data-i18n keys for bilingual pages
}
```

## Commands

Each repository vendors `kit.mjs` and `kit.css` into `scripts/kit/` and runs
the check in CI (job "Site kit is current").

```sh
node scripts/kit/kit.mjs stamp web   # fill the regions; write kit.css and favicon.svg
node scripts/kit/kit.mjs check web   # exit 1 if the page differs from the kit or a file is missing
node scripts/kit/kit.mjs icons web   # favicon.ico, favicon-96.png, apple-touch-icon.png, og.png
```

`icons` needs `@resvg/resvg-js` and static TTF fonts (the card's text):

```sh
npm i @resvg/resvg-js
KIT_RESVG=$PWD/node_modules/@resvg/resvg-js/index.js \
KIT_FONTS=Inter-Regular.ttf:Inter-Medium.ttf:Inter-SemiBold.ttf:JetBrainsMono-Medium.ttf \
node scripts/kit/kit.mjs icons web
```

(Inter 4.1 `extras/ttf/` and JetBrains Mono 2.304 `fonts/ttf/` from their
GitHub releases.) The drawn files are committed; `.kit-icons` records what
they were drawn from, and `check` fails when the logo, name or tagline
changed since.

## Changing the kit

1. Change `kit.css` or `kit.mjs` here (a new project: add it to `FAMILY`,
   with its logo).
2. Copy both into every repository's `scripts/kit/`, run `stamp` (and
   `icons` when a logo or tagline changed), and open the pull requests.
   Every site's footer lists every project, so a new project means a stamp
   everywhere.

## License

The JavaScript and CSS code is available under the [MIT License](LICENSE).
Koray Öner reserves all rights in his personal text, logos and artwork,
including the icon designs in the JavaScript source. See the [repository
licensing notice](../LICENSE) for details and the separate font licenses
for [Inter](fonts/OFL-Inter.txt) and [JetBrains Mono](fonts/OFL-JetBrainsMono.txt).
