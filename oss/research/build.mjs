import {readFileSync, writeFileSync, cpSync} from 'node:fs';
import assert from 'node:assert/strict';
import {config, regions, esc, FAMILY} from '../../site-kit/kit.mjs';

const works = JSON.parse(readFileSync('oss/research/works.json','utf8'));
const url = 'https://research.korayoner.dev/';
const orcid = 'https://orcid.org/0009-0005-8730-3577';
const alex = 'https://openalex.org/A5001113375';
const bio = 'https://korayoner.dev/koray-oner/';
const types = {Paper:'ScholarlyArticle',Dataset:'Dataset',Software:'SoftwareSourceCode'};
const groups = {All:'All works',Paper:'Papers',Dataset:'Datasets',Software:'Software'};
assert.equal(new Set(works.map(w=>w.doi)).size,works.length);
for(const w of works){
  assert(types[w.kind] && w.title && /^10\.5281\/zenodo\.\d+$/.test(w.doi));
  assert.equal(new Date(w.date).toISOString().slice(0,10),w.date);
  if(w.archive) assert.equal(w.archive,'swh:1:rev:'+w.source.split('/').at(-1));
}
const cfg={...config('oss'),url,name:'Research',tagline:'by Koray Öner',licence:'MIT · site code',title:'Koray Öner — Research, papers, datasets and software',description:'Research by Koray Öner on social security, household finance, economic data revisions and digital history. Find papers, datasets, software and citations.'};
const {head,brand,foot}=regions(cfg);
const person={'@type':'Person','@id':url+'#author',name:'Koray Öner',alternateName:'Koray Oner',url,mainEntityOfPage:{'@id':url+'#profile'},identifier:orcid,sameAs:[orcid,alex,bio,'https://github.com/onerkoray']};
const graph={'@context':'https://schema.org','@type':'ProfilePage','@id':url+'#profile',url,name:cfg.title,inLanguage:'en',description:cfg.description,mainEntity:person,hasPart:works.map(w=>({'@type':types[w.kind],name:w.title,url:'https://doi.org/'+w.doi,datePublished:w.date,identifier:w.doi,author:{'@id':person['@id']},...(w.version?{version:w.version}:{}),...(w.source?{[w.kind==='Software'?'codeRepository':'isBasedOn']:w.source}:{})}))};
const count=k=>works.filter(w=>k==='All'||w.kind===k).length;
const rows=works.map(w=>{
 const doi='https://doi.org/'+w.doi;
 const archive=w.archive?' <a href="https://archive.softwareheritage.org/'+w.archive+'/">Archived code ↗</a>':'';
 const name=w.source?.split('/')[4];
 const tool=FAMILY.find(p=>p.repo==='onerkoray/'+name);
 return `<li data-kind="${w.kind}" id="zenodo-${w.doi.split('.').at(-1)}"><time datetime="${w.date}">${w.date}</time><span class="kind">${w.kind}</span>
 <div><h2><a href="${doi}" lang="${w.kind==='Paper'?'tr':'en'}">${esc(w.title)}</a></h2>
 <div class="ids"><a href="${doi}">${w.doi}</a>${w.version?'<span>'+esc(w.version)+'</span>':''}
 ${tool?'<a href="'+tool.url+'">Explore ↗</a> <a href="https://oss.korayoner.dev/#'+tool.id+'">Project ↗</a>':''}${w.source?'<a href="'+w.source+'">Source ↗</a>':''}${archive}${w.download?`<a href="${esc(w.download)}">Download ZIP ↓</a>`:''}${tool?.id==='civilday'?`<a href="${tool.url}Resources.html">Data &amp; methods ↗</a>`:''}</div></div>
 <button class="cite" hidden aria-label="Copy citation for ${esc(w.title)}">Copy citation</button></li>`;
}).join('\n');
const storm=FAMILY.find(p=>p.id==='stormledger');
const lab=FAMILY.find(p=>p.id==='trilemma');
const page=`<!doctype html><html lang="en"><head>
${head.replace(/<meta property="og:image.*\n/g,'').replace('summary_large_image','summary')}
<link rel="stylesheet" href="/research.css"><script defer src="/research.js"></script>
<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script></head>
<body><header>${brand}<a href="https://oss.korayoner.dev/">Open source ↗</a><button id="theme" hidden aria-label="Switch theme">◐</button></header>
<main><section><div><h1>Koray Öner</h1>
<p>I study how changes in tax rules and social security affect households in Türkiye. I also build research software to trace revisions in economic data and explore historical networks. Civil Day Atlas shows how changes to local clocks affect daily weather measurements.</p>
<a href="${bio}" hreflang="tr">Biography in Turkish ↗</a></div>
<dl><dt>ORCID</dt><dd><a href="${orcid}">0009-0005-8730-3577 ↗</a></dd>
<dt>OpenAlex</dt><dd><a href="${alex}">A5001113375 ↗</a></dd>
<dt>GitHub</dt><dd><a href="https://github.com/onerkoray">onerkoray ↗</a></dd></dl></section>
<aside id="${storm.id}" aria-label="Cyclone research"><strong>Interactive atlas · <a href="${storm.url}">${storm.name}</a></strong>
<span>How far apart are agencies’ estimates of the same cyclone’s pressure, winds and position at the same time?</span>
<div class="ids"><a href="${storm.url}atlas.pdf">Atlas (PDF) ↗</a><a href="https://github.com/${storm.repo}/blob/main/docs/STUDIES.md">12 studies ↗</a><a href="https://github.com/${storm.repo}/blob/main/docs/RIGHTS.md">Sources and reuse ↗</a><a href="https://github.com/${storm.repo}">Source ↗</a><a href="https://oss.korayoner.dev/#${storm.id}">Project ↗</a></div></aside>
<aside id="trilemma" aria-label="Research in progress"><strong>Research in progress · <a href="${lab.url}">Trilemma</a></strong>
<span>How do counting rules change estimates of the share of simulated observers?</span>
<div class="ids"><a href="${lab.url}report.pdf">Technical report (PDF) ↗</a><a href="${lab.url}publications/">Related publications ↗</a><a href="${lab.url}studies/">Studies ↗</a><a href="${lab.url}lab/">Lab ↗</a><a href="https://github.com/${lab.repo}">Source ↗</a><a href="https://oss.korayoner.dev/#${lab.id}">Project ↗</a></div></aside>
<div class="bar"><nav hidden aria-label="Filter by work type">${Object.entries(groups).map(([k,label])=>`<button data-filter="${k}" aria-pressed="${k==='All'}">${label} <small>${count(k)}</small></button>`).join('')}</nav>
<input hidden type="search" aria-label="Search works" placeholder="Search title or DOI"></div>
<div class="note"><span role="status">${works.length} selected works</span><a href="/koray-oner.bib" download>Download BibTeX ↓</a></div>
<ul>${rows}</ul><p id="empty" hidden>No matches. Try a shorter title or another type.</p>
</main>${foot}</body></html>`;
writeFileSync('dist/research.html',page);
writeFileSync('dist/koray-oner.bib',works.map(w=>`@misc{Oner${w.doi.split('.').at(-1)},
  author = {Öner, Koray},
  title = {{${w.title.replaceAll('&','\\&').replaceAll('%','\\%')}}},
  year = {${w.date.slice(0,4)}},
  publisher = {Zenodo},${w.version?'\n  version = {'+w.version+'},':''}
  doi = {${w.doi}},
  url = {https://doi.org/${w.doi}}
}`).join('\n\n')+'\n');
for(const ext of ['css','js'])cpSync('oss/research/research.'+ext,'dist/research.'+ext);
writeFileSync('dist/research-sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+url+'</loc></url></urlset>');
writeFileSync('dist/research-robots.txt','User-agent: *\nAllow: /\nSitemap: '+url+'sitemap.xml\n');
