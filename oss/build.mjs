import { installation, downloadTag } from "../site-kit/packages.mjs";
import { FAMILY, HUB, AUTHOR, tile, regions, config, esc, faviconSvg, iconKey } from "../site-kit/kit.mjs";
import { readFileSync, writeFileSync, cpSync, rmSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const cfg = config("oss");
const portrait = AUTHOR.image;
const {head, brand, foot} = regions({...cfg, profilePage:true, csp: cfg.csp.replace("img-src 'self'", `img-src 'self' ${portrait}`)});
const identityGraph = {"@context":"https://schema.org","@type":"CollectionPage","@id":HUB.url+"#directory","url":HUB.url,"name":cfg.title,"description":cfg.description,"inLanguage":"en","author":AUTHOR,"about":{"@id":AUTHOR["@id"]},"primaryImageOfPage":portrait};
const groups = {Databases:"Databases", Verification:"Verification", Research:"Open data & research", Creative:"Creative tools"};
const projects = FAMILY.slice().sort((a,b) => Object.keys(groups).indexOf(a.group)-Object.keys(groups).indexOf(b.group) || Number(b.id==="trueup")-Number(a.id==="trueup"));
for (const key of ["id","url","repo","name"]) assert.equal(new Set(projects.map(p=>p[key])).size,projects.length);
for (const p of projects) {
  assert(groups[p.group] && p.line && p.detail && p.licence && p.url.startsWith("https://") && p.repo.startsWith("onerkoray/"));
  assert(p.rows.every(row=>row.length===p.columns.length));
  assert(projects.some(x=>x.id===p.related && x!==p));
}
const source = p => "https://github.com/"+p.repo;
const projectLink = p => p.privateRepo
  ? `<a href="${p.url}report.html">Sample report ${arrow}</a>`
  : `<a href="${source(p)}">GitHub ${arrow}</a>`;
const arrow = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg>';
const icon = (project, slot) => tile(project.mark.replaceAll("kd-tr", "kd-tr-"+slot));
const works = JSON.parse(readFileSync("oss/research/works.json","utf8"));
const functions = projects.map(p=>{
  const records = works.filter(w=>w.source?.split("/").slice(0,5).join("/")===source(p));
  const isWeekly = w=>p.id==="blastmap" && w.seriesDoi==="10.5281/zenodo.25034197";
  const snapshots = records.filter(isWeekly).sort((a,b)=>b.version.localeCompare(a.version));
  const citations = records.filter(w=>!isWeekly(w)).map(w=>{
    if (w.kind === "Paper") {
      return `<a href="https://doi.org/${w.doi}">${esc(w.citationType || 'Paper')} DOI ↗</a><a href="https://research.korayoner.dev/#zenodo-${w.doi.split(".").at(-1)}">Cite paper ↗</a>`;
    }
    const label = w.kind==="Dataset" ? (p.id==="blastmap" && w.title.includes("100,000") ? "100K dataset" : "Dataset") : "Software";
    return `<a href="https://research.korayoner.dev/#zenodo-${w.doi.split(".").at(-1)}">${label} citation ↗</a>`;
  });
  const weekly = snapshots.length ? `<div class="weekly">
      <a href="https://doi.org/${snapshots[0].seriesDoi}" rel="noreferrer">All weekly snapshots ↗</a>
      ${snapshots.map(w=>`<span><a href="https://doi.org/${w.doi}" rel="noreferrer">${esc(w.version)} DOI ↗</a>
        <a href="https://research.korayoner.dev/#zenodo-${w.doi.split(".").at(-1)}" aria-label="Cite the ${esc(w.version)} snapshot">Cite</a></span>`).join("")}
    </div>` : "";
  for (const w of records.filter(w => w.download)) {
    citations.push(`<a href="https://doi.org/${w.doi}">DOI ${esc(w.version)} ↗</a><a href="${esc(w.download)}">Download ZIP ↓</a>`);
  }
  if(p.id==="civilday") citations.unshift(`<a href="${p.url}Resources.html">Data &amp; methods ↗</a>`);
  if(["trilemma","stormledger","chronorule"].includes(p.id)) citations.push(`<a href="https://research.korayoner.dev/#${p.id}">Research project ↗</a>`);
  const pkg = installation(p);
  const install = pkg ? `<div class="install">
      <div class="install-title">Install with ${pkg.registry==="npm"?"npm":"Cargo"} <a class="registry" href="${pkg.url}" aria-label="${pkg.name} on ${pkg.registry}, version ${pkg.version}"><span>${pkg.registry}</span><b>v${pkg.version}</b></a></div>
      <div class="command"><code>${esc(pkg.command)}</code><button type="button" hidden aria-label="Copy install command for ${esc(p.name)}">Copy</button></div>
      <span class="copy-status" role="status"></span>
    </div>` : "";
  const related=projects.find(x=>x.id===p.related);
  const download = downloadTag(p)
    ? `<a class="download" href="${source(p)}/releases/tag/${downloadTag(p)}"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 1v9m-4-4 4 4 4-4M2 10v4h12v-4"/></svg>Download v${downloadTag(p).replace(/^(v|binaries-)/,'')}</a>`
    : p.id==="civilday" ? `<a href="https://doi.org/${records.find(w=>w.kind==="Dataset").doi}">Dataset DOI ${arrow}</a>`
    : p.id==="chronorule" ? `<a href="${p.url}verify.html">Verify results ${arrow}</a>`
    : p.id==="stormledger" ? `<a href="${p.url}atlas.pdf">Atlas PDF ${arrow}</a>`
    : p.id==="trilemma" ? `<a href="${p.url}report.pdf">Report PDF ${arrow}</a>`
    : p.datasets ? `<a href="${source(p)}/releases">Data releases ${arrow}</a>` : "";
  const sql = p.sql ? `<pre id="${p.id}-sql" hidden><code>${esc(p.sql)}</code></pre>` : "";
  return `<section id="${p.id}" data-group="${p.group}" data-keywords="${esc([p.name,p.line,p.tags,p.detail,p.privateRepo ? "Sample report" : p.repo,p.action,downloadTag(p),p.sample,p.insight,p.sql,...records.flatMap(w=>[w.title,w.doi]),pkg?.registry,pkg?.command].join(' '))}">
  <h2><a class="item" href="#${p.id}">${icon(p,"list")}<span>${esc(p.name)}<small>${esc(p.line)}</small></span><span class="chev" aria-hidden="true"></span></a></h2>
  <article aria-label="${esc(p.name)} overview">
    <div class="kicker">${groups[p.group]}<span>${esc(p.licence)}</span></div>
    <h3>${icon(p,"preview")}${esc(p.name)}</h3>
    <p>${esc(p.detail)}</p>
    <div class="actions"><a class="primary" href="${p.url}">${esc(p.action)} ${arrow}</a>${projectLink(p)}${download}</div>
    ${install}
    <div class="demo">
    <h4>${esc(p.sample)}<span>Example</span></h4>
    <table aria-label="${esc(p.sample)}"><thead><tr>${p.columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')}</tr></thead>
    <tbody>${p.rows.map((row,index)=>'<tr>'+row.map((x,i)=>'<td'+(i===2&&p.highlight?.includes(index)?' class="diff"':'')+'>'+esc(x)+'</td>').join('')+'</tr>').join('')}</tbody></table>
    ${sql}
    <div class="insight">${esc(p.insight)}${sql ? `<button type="button" hidden aria-controls="${p.id}-sql" aria-expanded="false">View SQL</button>` : ""}</div>
    </div>
    <div class="resources">${esc(p.tags)}${citations.length?`<div class="citations">${citations.join("")}</div>`:""}${weekly}</div>
    <div class="related">Related project <a href="#${related.id}">${icon(related,"related-"+p.id)}${related.name} →</a></div>
  </article></section>`;
});
// The art studio has its own identity and publishing cycle outside the shared project kit.
const atelier = "https://atelier.korayoner.dev/";
const atelierIcon = tile('<g fill="none" stroke="#ede5d2" stroke-width="2.2" stroke-linecap="round"><path d="M11 6c0 8 14 6 4 20M18 5c0 7 13 8 3 20"/></g><circle cx="9" cy="17" r="3.3" fill="#df9e55"/>');
functions.push(`<section id="atelier" data-group="Creative" data-keywords="Koray Öner Atelier digital art studio ebru marbling minyatür miniature ink çini tile beadwork geometry bezeme atölye">
  <h2><a class="item" href="#atelier">${atelierIcon}<span>Koray Öner Atelier<small>paint on water and explore traditional patterns</small></span><span class="chev" aria-hidden="true"></span></a></h2>
  <article aria-label="Koray Öner Atelier overview">
    <div class="kicker">${groups.Creative}<span>Independent art project</span></div>
    <h3>${atelierIcon}Atelier</h3>
    <p>Drop pigment on water, draw a comb through the colours and lift a digital print. Explore the geometry of Turkish marbling alongside miniature painting, tiles and beadwork.</p>
    <div class="actions"><a class="primary" href="${atelier}">Open Atelier ${arrow}</a><a href="${atelier}en/works/">View works ${arrow}</a></div>
    <div class="demo">
      <h4>Marbling <span>Pattern study</span></h4>
      <svg viewBox="0 0 480 142" width="100%" aria-hidden="true">
        <rect width="480" height="142" fill="#173e46"/>
        ${["#a9c4b0","#ecd9ad","#af5039","#f5eacc","#3a7774","#142f3b","#c38b49","#f5eacc","#1e5257"].map((color,i)=>
          `<path fill="${color}" transform="translate(0 ${i*12-45})" d="M-20 56C80 -72 98 142 202 42S352 142 500 5V230H-20Z"/>`
        ).join("")}
      </svg>
      <div class="insight">In ebru, each new drop pushes the earlier colours outwards.</div>
    </div>
    <div class="resources">Turkish · English · In the browser</div>
    <div class="related">Explore Atelier <a href="${atelier}en/">English guide ${arrow}</a></div>
  </article></section>`);
const html=`<!doctype html>
<html lang="en"><head>
${head}
<meta name="robots" content="index, follow, max-image-preview:large">
<script type="application/ld+json">${JSON.stringify(identityGraph).replaceAll("<","\\u003c")}</script>
<link rel="stylesheet" href="directory.css">
<script src="directory.js" defer></script>
</head><body>
<header>${brand}<a href="https://research.korayoner.dev/">Research</a>
<button id="theme" aria-label="Switch theme" title="Switch theme" hidden><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 2.5a7.5 7.5 0 0 0 0 15Z" fill="currentColor"/></svg></button>
<a href="${source(HUB)}" aria-label="View source on GitHub" title="GitHub"><svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.23.49-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.81.06 1.24.83 1.24.83.72 1.24 1.89.88 2.35.67.07-.52.28-.88.51-1.08-1.78-.2-3.64-.89-3.64-3.96 0-.88.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.7 7.7 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.08-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.33c0 .21.15.46.55.38A8 8 0 0 0 8 0"/></svg></a></header>
<main>
<div class="heading"><h1>Developer tools &amp; open data</h1><span role="status" id="count">${functions.length} projects</span></div>
<p><a href="https://korayoner.dev/hakkimda/"><img src="${esc(portrait)}" width="64" height="64" alt="Koray Öner, independent software developer and researcher" decoding="async"> Koray Öner</a> · Independent software developer and researcher. <a href="https://korayoner.dev/en/" hreflang="en">About</a> · <a href="https://research.korayoner.dev/">Research</a> · <a href="https://huggingface.co/korayonerdev" rel="me">Hugging Face</a> · <a href="https://www.linkedin.com/in/koray-oner-software/" rel="me">LinkedIn</a> · <a href="https://www.xing.com/profile/Koray_Oener015108" rel="me">XING</a></p>
<div class="controls" hidden><nav aria-label="Filter projects">${Object.entries({All:'All',...groups}).map(([id,title])=>`<button data-id="${id}" aria-pressed="${id==='All'}">${title}<span class="n" aria-hidden="true"></span></button>`).join('')}</nav>
<label><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="1.5" aria-hidden="true"><circle cx="6.5" cy="6.5" r="5"/><path d="m10 10 4 4"/></svg><input type="search" aria-label="Search projects" placeholder="Search projects" autocomplete="off"><kbd>/</kbd></label></div>
<div class="directory"><div class="glide" aria-hidden="true"></div>${functions.join('\n')}<div id="empty" hidden>No matching projects. <button>Clear filters</button></div><p class="keys" hidden><kbd>↑</kbd><kbd>↓</kbd> move <kbd>/</kbd> search <kbd>Esc</kbd> clear</p><aside></aside></div>
</main>
${foot.replaceAll('kd-tr','footer-tr')}
</body></html>`;
assert.equal(readFileSync('oss/assets/.kit-icons','utf8').trim(),iconKey(cfg),'Refresh icons');
mkdirSync('dist',{recursive:true});
cpSync('site-kit/fonts','dist/fonts',{recursive:true});
for(const name of ['favicon.ico','favicon-96.png','apple-touch-icon.png','og.png']) cpSync('oss/assets/'+name,'dist/'+name);
for(const name of ['directory.js','directory.css']) cpSync('oss/'+name,'dist/'+name);
cpSync('site-kit/kit.css','dist/kit.css');
writeFileSync('dist/favicon.svg',faviconSvg(cfg));
// A static root index would shadow the host-specific rewrite.
rmSync('dist/index.html', {force:true});
writeFileSync('dist/directory.html',html);
// Vercel serves this for any address with no page, on every host of this project.
writeFileSync('dist/404.html',`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="robots" content="noindex">
<title>Page not found · korayoner.dev</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/kit.css">
</head><body>
<main>
<div class="heading"><h1>Page not found</h1></div>
<p>There is no page at this address. Pages here have no <code>.html</code> ending, for example <a href="https://agc.korayoner.dev/atlas">agc.korayoner.dev/atlas</a>.</p>
<p>Start from <a href="https://oss.korayoner.dev/">open source projects</a>, <a href="https://research.korayoner.dev/">research</a> or <a href="https://korayoner.dev/">korayoner.dev</a>.</p>
</main>
</body></html>
`);

await import("./research/build.mjs");
await import("./agc/build.mjs");
await import("./gird/build.mjs");

// robots.txt and sitemap.xml for each host this project serves (research
// writes its own). None sits at the root, because a root file would win over
// vercel.json's host rewrites, which send each host to its own pair.
const hosts = { "oss-": ["https://oss.korayoner.dev/"], "agc/": ["https://agc.korayoner.dev/", "https://agc.korayoner.dev/atlas", "https://agc.korayoner.dev/tariffs"], "gird/": ["https://gird.korayoner.dev/", "https://gird.korayoner.dev/analysis"] };
for (const [dir, urls] of Object.entries(hosts)) {
  const imageNamespace = dir === "oss-" ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : "";
  const image = dir === "oss-" ? `<image:image><image:loc>${esc(portrait)}</image:loc></image:image>` : "";
  writeFileSync(`dist/${dir}sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${imageNamespace}>\n${urls.map(u => `  <url><loc>${u}</loc>${image}</url>`).join("\n")}\n</urlset>\n`);
  writeFileSync(`dist/${dir}robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${urls[0]}sitemap.xml\n`);
}
