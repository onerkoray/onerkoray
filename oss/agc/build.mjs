import { config, regions, faviconSvg } from "../../site-kit/kit.mjs";
import { mkdirSync, writeFileSync, copyFileSync } from "node:fs";

const cfg = config("oss/agc");
const {head, brand, foot} = regions(cfg);
const repo = "https://github.com/" + cfg.repo;
mkdirSync("dist/agc",{recursive:true});
for (const file of ["reader.css","reader.mjs","decode.mjs"]) copyFileSync("oss/agc/"+file,"dist/agc/"+file);
writeFileSync("dist/agc/favicon.svg",faviconSvg(cfg));
writeFileSync("dist/agc/index.html",`<!doctype html>
<html lang="en"><head>
${head.replace('href="favicon.svg"','href="/agc/favicon.svg"').replaceAll('href="fonts/','href="/fonts/').replace('href="kit.css"','href="/kit.css"').replace(/<link rel="(icon|apple-touch-icon)" href="[^"]+\.(ico|png)"[^>]*>/g,"").replace(/<meta property="og:image[^>]*>/g,"").replace('summary_large_image','summary')}
<link rel="stylesheet" href="/agc/reader.css">
<script type="module" src="/agc/reader.mjs"></script>
</head><body>
<header>${brand}<nav><a href="https://oss.korayoner.dev/#agc">All projects</a><a href="${repo}">GitHub ↗</a><button id="theme" aria-label="Switch theme">◐</button></nav></header>
<main>
<h1>Archive of Global Communications</h1>
<p>Compare telegram counts across two editions. Edit any printed figure to see how the unit and status affect the comparison.</p>
<section>
<div class="tools"><h2>Telegram ledger</h2><span>Fictional example</span><button id="reset">Reset</button></div>
<div class="grid labels"><span>Station</span><span>Edition A</span><span>Edition B</span><span>Messages · A / B</span><span>Change</span></div>
<div id="rows"></div>
<noscript>Enable JavaScript to use the ledger, or download the reader below.</noscript>
<p class="caption">Each pair uses its own scale. A dash means the count or change is unavailable.</p>
</section>
<aside>
<div><h2>How to read the figures</h2>
<dl><dt>42</dt><dd>42 thousand messages</dd><dt>*42</dt><dd>Estimated or provisional</dd><dt>42M</dt><dd>42 million messages</dd><dt>...</dt><dd>Unavailable</dd><dt>0</dt><dd>Reported zero</dd></dl></div>
<div><h2>Read a local archive</h2><p>The Rust reader opens schema 12 SQLite archives in read-only mode. The browser example uses synthetic values and keeps edits in this tab.</p>
<a href="${repo}/releases/tag/v0.12.1">Reader v0.12.1 ↗</a> · <a href="${repo}/blob/v0.12.1/docs/reader.md">Reader notes ↗</a></div>
</aside></main>${foot}</body></html>`);
