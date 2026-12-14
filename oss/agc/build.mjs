import { config, regions, faviconSvg, iconKey } from "../../site-kit/kit.mjs";
import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from "node:fs";

const cfg = config("oss/agc");
const {brand, foot} = regions(cfg);
const repo = "https://github.com/" + cfg.repo;
mkdirSync("dist/agc",{recursive:true});
for (const file of ["atlas.mjs","coast.mjs","archive.mjs","atlas.css","overview.mjs","overview.css","theme.mjs","compare.css","economics.mjs","reader.css","reader.mjs","decode.mjs","tariff.mjs","july.mjs","tariff.css","og.png","favicon.ico","apple-touch-icon.png","favicon-96.png"]) copyFileSync("oss/agc/"+file,"dist/agc/"+file);
writeFileSync("dist/agc/favicon.svg",faviconSvg(cfg));
if (readFileSync("oss/agc/.kit-icons","utf8").trim() !== iconKey(cfg)) throw Error("Refresh AGC icons");
function page(settings,content,script){
  const {head} = regions(settings);
  return `<!doctype html>
<html lang="en"><head>
${head.replace(/href="(favicon[^"]*|apple-touch-icon.png)"/g,'href="/agc/$1"').replaceAll('href="fonts/','href="/fonts/').replace('href="kit.css"','href="/kit.css"').replace(settings.url+'og.png',cfg.url+'agc/og.png')}
<link rel="stylesheet" href="/agc/reader.css">
${script==="tariff"?'<link rel="stylesheet" href="/agc/tariff.css">':''}
<link rel="stylesheet" href="/agc/overview.css">
${script==="atlas"?'<link rel="stylesheet" href="/agc/atlas.css">':script==="tariff"?'<link rel="stylesheet" href="/agc/compare.css">':'<script type="module" src="/agc/overview.mjs"></script>'}
<script type="module" src="/agc/theme.mjs"></script>
<script type="module" src="/agc/${script}.mjs"></script>
</head><body>
<header>${brand}<nav><a href="${script==="reader"?"#overview":"/"}" id="home">Routes</a><a href="/atlas" ${script==="atlas"?'aria-current="page"':""}>Atlas</a><a href="/tariffs" ${script==="tariff"?'aria-current="page"':""}>Compare</a><a id="book" href="/#ledger">Ledger</a><a href="https://oss.korayoner.dev/#agc">All projects</a><a href="${repo}">GitHub ↗</a><button id="theme" aria-label="Switch theme">◐</button></nav></header>
${content}${foot}</body></html>`;
}
const ledger = `<main>
${readFileSync("oss/agc/overview.html","utf8")}
<div id="ledger" hidden>
<h1>Telegram ledger</h1>
<p>Compare telegram counts across two editions. Edit any printed figure to see how the unit and status affect the comparison.</p>
<section>
<div class="tools"><h2>Telegram ledger</h2><span>Fictional example · edits stay in this tab</span><button id="add">Add station</button><button id="reset">Reset</button></div>
<div class="grid labels"><span>Station</span><span>Edition A</span><span>Edition B</span><span>Messages · A / B</span><span>Change</span></div>
<div id="rows"></div>
<div class="summary" role="status" id="totals"></div>
<noscript>Enable JavaScript to use the ledger, or download the reader below.</noscript>
<p class="caption">Each pair uses its own scale. A dash means the count or change is unavailable.</p>
</section>
<aside>
<div><h2>How to read the figures</h2>
<dl><dt>42</dt><dd>42 thousand messages</dd><dt>*42</dt><dd>Estimated or provisional</dd><dt>42M</dt><dd>42 million messages</dd><dt>...</dt><dd>Unavailable</dd><dt>0</dt><dd>Reported zero</dd></dl></div>
<div><h2>Read a local archive</h2><p>The Rust reader opens schema 12 SQLite archives in read-only mode. The browser example uses synthetic values and keeps edits in this tab.</p>
<a href="${repo}/releases/tag/v0.12.1">Reader v0.12.1 ↗</a> · <a href="${repo}/blob/v0.12.1/docs/reader.md">Reader notes ↗</a></div>
</aside></div></main>`;
writeFileSync("dist/agc/index.html",page(cfg,ledger,"reader"));
const historic = {...cfg,url:cfg.url+"tariffs",title:"1912 cable rates and wages · AGC",description:"Compare the cost of sending a telegram on 14 routes against two weekly wages recorded by the UK Parliament."};
writeFileSync("dist/agc/tariffs.html",page(historic,readFileSync("oss/agc/tariff.html","utf8"),"tariff"));

const atlas = {...cfg,url:cfg.url+"atlas",title:"World telegraph atlas · AGC",description:"Trace selected events from 1850 to 1912 or explore the historical series and cable inventories in a local AGC archive."};
writeFileSync("dist/agc/atlas.html",page(atlas,readFileSync("oss/agc/atlas.html","utf8"),"atlas"));
