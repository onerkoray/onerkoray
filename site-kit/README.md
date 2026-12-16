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

Edit FAMILY in site-kit/kit.mjs for project identity, copy, examples,
repositories and destinations. HUB defines the English directory.
From the profile repository run:

```sh
node site-kit/sync.mjs ../trueup ../stuntdb ../veri-korayoner
node site-kit/sync.mjs --check-profile
node oss/build.mjs
```

Pass all affected checkouts to sync. It updates the profile table, mirrors
the kit and stamps project pages. Türkiye Verisi has an Astro footer slot.
Review each checkout and run its site checks. Refresh icons after changing
marks or taglines. Project copies work offline. Their check command rejects
local overrides that disagree with the catalogue. The profile workflow
validates the table. Vercel builds the main branch and serves only dist/
at https://oss.korayoner.dev/.

## License

The JavaScript and CSS code is available under the [MIT License](LICENSE).
Koray Öner reserves all rights in his personal text, logos and artwork,
including the icon designs in the JavaScript source. See the [repository
licensing notice](../LICENSE) for details and the separate font licenses
for [Inter](fonts/OFL-Inter.txt) and [JetBrains Mono](fonts/OFL-JetBrainsMono.txt).

## Published packages

Keep release versions in [packages.mjs](packages.mjs). Run `node site-kit/sync.mjs` after changing a version to refresh the profile. Update the matching project README files and deploy the directory before checking production.

[Published package audit](https://github.com/onerkoray/onerkoray/actions/workflows/packages.yml) runs on Mondays at 05:17 UTC, on changes to the package list or audit implementation and on manual dispatch. Run `node site-kit/audit.mjs` from the repository root for the same read-only check.

It compares the latest stable crates.io release or npm latest tag, repository, executable, Shields badge, English and available Turkish installation sections, profile row and live directory. The metadata check itself runs no installation commands. The job summary lists each package and any differences. Network failures also fail the check after retries. Check registry and badge cache freshness before editing a version. No tokens or additional dependencies are required.

### Clean installations

The same workflow builds its installation matrix from [packages.mjs](packages.mjs) via [install-matrix.mjs](install-matrix.mjs). Each pinned release gets a fresh Ubuntu 24.04 runner. The installation jobs have no repository permissions, checkout, publishing credentials, persistent cache or artifact uploads. One failed install does not cancel the others.

- Cargo installs from crates.io with the published lockfile. The installed executable must report the expected version and produce help text.
- npm installs into a temporary project under Node 22 with lifecycle scripts disabled. The job checks the installed name and version. Locale Cases runs its Turkish and German packs. ClaimTrace fixes the bundled example and checks it again for drift.

Open the failed installation job to inspect its logs. A manual dispatch runs the full set again. A successful run covers Linux installations only.

## Responsive typography

The marked block in `kit.css` defines screen typography. At 720 px and below,
titles switch from 40 to 28 px, page headings from 32 to 24 px and navigation
from 14 to 13 px. Compact data views can use the section scale for headings.
Keep application-specific layout rules outside the block. Print styles are separate.

Run `node site-kit/typography.mjs ../trueup ../trilemma` with the checkout
paths to check. Add `--write` to sync the marked block. Refresh release digests
or stylesheet fingerprints where required, then run each site's checks.

## Live layout checks

Run `python site-kit/layout.py` with Chrome and Playwright 1.64.0.
The Wednesday and manual checks use public pages, including on pull requests.
They validate the deployed version, not a branch preview. The check compares
visible titles and navigation at 390 and 1440 CSS pixels against `layout.json`.
A null entry means there is no size expectation for that slot. All five widths
check Inter, the shared scale, horizontal overflow and clipped navigation.
