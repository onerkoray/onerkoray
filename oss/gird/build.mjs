import {analysis} from './analysis.mjs';
import {config, regions, esc, faviconSvg} from "../../site-kit/kit.mjs";
import {readFileSync, writeFileSync, mkdirSync, copyFileSync,cpSync} from "node:fs";
import assert from "node:assert/strict";

const cfg = config("oss/gird");
const {brand, foot} = regions(cfg);
const {revision, editions} = JSON.parse(readFileSync("oss/gird/editions.json","utf8"));
const source = "https://github.com/"+cfg.repo;
const blob = source+"/blob/"+revision+"/";
const names = {
  WDI:"World Development Indicators", ILO_UNE:"Unemployment", ILO_EAP:"Labour force participation", ILO_EMP:"Employment-to-population ratio",
  GCP:"Global Carbon Budget", PRIMAP:"PRIMAP-hist emissions", EDGAR:"EDGAR emissions", WEO:"World Economic Outlook", GEP:"Global Economic Prospects", OECD:"OECD Economic Outlook",
  ICP_AIC:"Actual individual consumption", ICP_GDP:"GDP per person", ICP_EDUCATION:"Education spending per person", ICP_HEALTH:"Health spending per person",
  MPD:"Maddison Project Database", PWT:"Penn World Table", VDEM:"Varieties of Democracy", SWIID:"Income inequality", UCDP:"Conflict events",
  MPI:"Multidimensional Poverty Index", MPI_ARCHIVE:"MPI archive", HDRO:"Human Development Report", SDG:"Sustainable Development Goals",
  IMR:"Infant mortality", NMR:"Neonatal mortality", ND:"Neonatal deaths", U5D:"Under-five deaths", U5MR:"Under-five mortality",
  IDS:"International Debt Statistics", "IDS-2021+":"International Debt Statistics · 2021 onward",
  "WPP-JAN":"World Population Prospects · January", "WPP-MID":"World Population Prospects · midyear"
};
for (const y of ["17","21"]) {
  names["GROUP"+y]="Poverty estimates · groups · 20"+y+" PPP";
  names["LINE"+y]="Poverty estimates · line-up · 20"+y+" PPP";
  names["PIP"+y]="Poverty and Inequality Platform · 20"+y+" PPP";
}
const groups = new Map();
for (const row of editions) {
  const [track,period,,file] = row;
  assert(Object.hasOwn(names,track) && /^\d{4}(-\d\d){0,2}$/.test(period));
  assert(/^[a-z0-9]+\.(csv|json)$/.test(file));
  if (!groups.has(track)) groups.set(track,[]);
  groups.get(track).push(row);
}
assert.equal(groups.size,38);
assert.equal(editions.length,369);
assert.equal(new Set(editions.map(r=>r[4])).size,369);
const list = Object.keys(names).map(key=>{
  const rows = groups.get(key).sort((a,b)=>a[1].localeCompare(b[1]) || a[4]-b[4]);
  const first=rows[0][1].slice(0,4), last=rows.at(-1)[1].slice(0,4);
  const files = [...new Set(rows.map(r=>r[3]))];
  return `<details class="track" id="${key}">
    <summary><strong>${esc(names[key])}</strong><code>${key}</code><span>${first}–${last}</span><b>${rows.length}</b></summary>
    <div class="body"><p>${key==="MPI_ARCHIVE"?"These four records have no linked observations. ":key==="WEO"?"S denotes spring and F denotes autumn. Entries include forecasts. ":key.startsWith("ILO_")?"Dates refer to archive snapshots. ":""}Source manifest · ${files.map(f=>`<a href="${blob+f}">${f}</a>`).join(" · ")}</p>
    <ol>${rows.map(([,date,label,,id])=>`<li><time>${date}</time><code>${esc(label)}</code><small>#${id}</small></li>`).join("")}</ol></div></details>`;
}).join("\n");
function layout(body,isAnalysis=false){
const {head}=regions(isAnalysis ? {...cfg,url:'https://gird.korayoner.dev/analysis',title:'Analysis · GIRD',description:'Nine visual studies of growth, purchasing power, labour, debt, inequality and emissions using GIRD R8.'} : cfg);
return `<!doctype html>
<html lang="en"><head>
${head.replace('href="favicon.svg"','href="/gird/favicon.svg"').replaceAll('href="fonts/','href="/fonts/').replace('href="kit.css"','href="/kit.css"').replace(/<link rel="(icon|apple-touch-icon)" href="[^"]+\.(ico|png)"[^>]*>/g,"").replace(/<meta property="og:image[^>]*>/g,"").replace('summary_large_image','summary')}
<link rel="stylesheet" href="/gird/explorer.css">
<link rel="stylesheet" href="/gird/${isAnalysis?'analysis':'dashboard'}.css">
<script defer src="/gird/explorer.js"></script>
${isAnalysis?'':'<script type="module" src="/gird/dashboard.js"></script>'}
</head><body>
<header>${brand}<nav><a href="https://oss.korayoner.dev/">All projects</a><a href="${source}">GitHub ↗</a><button id="theme" hidden aria-label="Switch theme">◐</button></nav></header>
<main>
<nav class="views" aria-label="GIRD views">
<a href="/"${isAnalysis?'':' aria-current="page"'}>Dashboard</a>
<a href="/analysis"${isAnalysis?' aria-current="page"':' target="_blank" rel="noopener"'}>Analysis${isAnalysis?'':' ↗'}</a>
</nav>
${body}
</main>${foot}</body></html>`;
}
const page=layout(`
${readFileSync('oss/gird/panel.html','utf8')}
<section class="intro"><div><div class="label">Research notes</div>
<h2>What changes between editions?</h2>
<p>How much can an estimate change after publication? GIRD follows the same place and reference year across editions of international statistics.</p>
<a href="${blob}docs/VINTAGES.md">How editions work ↗</a></div>
<figure><figcaption>When country rankings change</figcaption>
<p>Pairs of economies that switched places between two estimates for 2017, out of 14,535 pairs.</p>
${[["Education spending",1137],["GDP",272]].map(([label,n])=>`<div class="measure">${label} <strong>${n.toLocaleString("en-US")} · ${(n/14535*100).toFixed(2)}%</strong></div><svg role="img" aria-label="${label} ranking reversals, scale zero to ten percent" viewBox="0 0 100 2"><rect width="100" height="2" fill="var(--kd-line2)"/><rect width="${n/14535*1000}" height="2" fill="var(--kd-${n===272?'amber':'accent'})"/></svg>`).join("")}
<div class="axis"><span>0%</span><span>5%</span><span>10%</span></div><small>Per person · 171 economies · <a href="${blob}docs/MACRO.md">ICP study ↗</a></small></figure></section>
<section><h2>Edition explorer</h2>
<p>Browse publication dates and source identifiers for 147 series across 13 domains. This edition index contains metadata only. The full snapshot has 6,929,788 observations.</p>
<div class="filters" hidden><input type="search" placeholder="Search by name, code or edition" aria-label="Search editions"><button id="reset">Reset</button><span role="status"></span></div>
<div class="labels"><span>Collection</span><span>Track</span><span>Period</span><span>Records</span></div>
${list}
</section>
<section class="guide"><h2>Compare estimates locally</h2><p>With a local version 9 database, compare South Africa’s 2019 unemployment estimates across producers. Two sources can repeat the same estimate.</p>
<pre><code>cargo run --release --locked -- --db ../data/gird.sqlite compare-producers unemployment ZAF 2019</code></pre>
<nav><a href="${source}#start-with-the-source">Client setup ↗</a><a href="${blob}docs/V9.md">Source lineage ↗</a><a href="${blob}CITATION.cff">Citation ↗</a></nav></section>`);
mkdirSync("dist/gird",{recursive:true});
cpSync('oss/gird/open','dist/gird/open',{recursive:true});
for(const file of ["analysis.css","additional.mjs","maddison.mjs","worldbank.mjs","regions.mjs","explorer.css","explorer.js","dashboard.js","reader.js","dashboard.css","compare.mjs"]) copyFileSync("oss/gird/"+file,"dist/gird/"+file);
writeFileSync("dist/gird/favicon.svg",faviconSvg(cfg));
writeFileSync("dist/gird/index.html",page);

writeFileSync("dist/gird/analysis.html",layout(analysis(),true));
