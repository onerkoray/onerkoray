# Design rules for korayoner.dev project pages

The pages are tools first: a page opens on the thing it does, with real
data, and explains itself in a sentence. These rules keep the family
recognisable; everything else is the project's own.

## Identity

- **Logo.** A 32-unit tile, `#14171d`, corner radius 7, the same on light
  and dark pages. Inside, one drawing in at most three inks: grey
  `#8b919a` or light `#e7e9ee` for structure, indigo `#7d93f0` for the
  subject, amber `#c88626` for the one thing that matters. No text, no
  gradients (Translationum's split is two flat inks). Every logo is in
  `kit.mjs`.
- **Brand.** Logo, name and a lower-case tagline that says what the page
  does, at the left of the top bar. The tagline hides on a phone.
- **Byline.** "Built by Koray Öner", linking to korayoner.dev/koray-oner/,
  first in the footer, and `<meta name="author">`. No other personal data.

## Layout

- **Top bar** 56 px: brand, then the page's own controls, then the icon
  buttons (theme, source) at the right, 32 px each.
- **Footer** one line on a wide screen: byline, the page's note, licence,
  Source, More projects. It never carries controls the page needs.
- Full-height tools use a grid with the top bar, the work area and the
  footer as rows; on a phone they become one scrolling column.

## Type and colour

- Inter for the interface, JetBrains Mono for identifiers, codes, counts
  and dates. Both served from the page (`fonts/`), never from a CDN.
- Base size 14 px; small text 11.5–12.5 px; one heading size per view.
- Neutral surfaces (`--kd-bg`, `--kd-panel`, `--kd-raise`), hairlines
  (`--kd-line`). Indigo is the first series and links in text, amber the
  second series and warnings, green and red only for state, never for
  decoration. Light and dark themes, following the system until the person
  chooses; the choice is remembered per site.
- Boxes have a 10 px radius, controls 7–8 px.

## Behaviour

- Nothing leaves the page that the person did not ask for: no analytics,
  no cookies, no third-party requests. Every page has a
  Content-Security-Policy that says so.
- Work stays on the device; say so in the footer when files are opened.
- Motion only answers an action; "reduce motion" turns it off.
- Keyboard: visible focus everywhere; the search or main input is
  reachable with one key where the page has one.

## Every page has

`<title>` "Name · what it does", a description, canonical address,
`color-scheme`, two `theme-color`s, the favicon set (SVG, ICO, 96 px PNG,
180 px touch icon), Open Graph and Twitter card with `og.png`, `lang`.
`kit.mjs check` verifies all of it.
