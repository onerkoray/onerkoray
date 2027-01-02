import {readFileSync, writeFileSync, cpSync} from 'node:fs';
import assert from 'node:assert/strict';
import {AUTHOR, BIO, config, regions, esc, FAMILY} from '../../site-kit/kit.mjs';

const works = JSON.parse(readFileSync('oss/research/works.json','utf8'));
const url = 'https://research.korayoner.dev/';
const orcid = 'https://orcid.org/0009-0005-8730-3577';
const alex = 'https://openalex.org/A5001113375';
const bio = BIO;
const types = {Paper:'ScholarlyArticle',Dataset:'Dataset',Software:'SoftwareSourceCode',Resource:'WebApplication'};
const groups = {All:'All works',Paper:'Papers',Dataset:'Datasets',Software:'Software',Resource:'Online resources'};
const records=works.flatMap(w=>[w,...(w.editions||[])]);
const publisher=w=>w.publisher||'Zenodo';
const anchor=w=>publisher(w).toLowerCase()+'-'+w.doi.split('.').at(-1);
const identifiers=new Set();
for(const w of records){
  const key=w.doi.toLowerCase().replace(/(figshare[.]\d+)[.]v\d+$/,'$1');
  assert(!identifiers.has(key),'Duplicate DOI '+key);
  identifiers.add(key);
  const prefix={Zenodo:'10.5281/zenodo.',Figshare:'10.6084/m9.figshare.',SSRN:'10.2139/ssrn.'}[publisher(w)];
  assert(prefix && key.startsWith(prefix) && /^\d+$/.test(key.slice(prefix.length)));
  assert(w.title && /^\d{4}(-\d{2}-\d{2})?$/.test(w.date));
}
assert.equal(new Set(works.map(anchor)).size,works.length);
for(const w of works){
  assert(types[w.kind]);
  assert.equal(new Date(w.date).toISOString().slice(0,w.date.length),w.date);
  if(w.archive) assert.equal(w.archive,'swh:1:rev:'+w.source.split('/').at(-1));
}
const bibText=value=>value.replaceAll('&','\\&').replaceAll('%','\\%');
const cfg={...config('oss'),url,name:'Research',tagline:'by Koray Öner',licence:'MIT · site code',title:'Koray Öner — Research, papers, datasets and software',description:'Research by Koray Öner on social security, household finance, economic data revisions and digital history. Find papers, datasets, software and citations.'};
const portrait = AUTHOR.image;
const {head,brand,foot}=regions({...cfg,profilePage:true,csp:cfg.csp.replace("img-src 'self'", `img-src 'self' ${portrait}`)});
const person={...AUTHOR,mainEntityOfPage:{'@id':url+'#profile'}};
function datasetFields(w,kind){
 if(kind!=='Dataset') return {};
 const description=w.description?.trim();
 assert(description && description.length>=50 && description.length<=5000,
   'A dataset needs a 50–5000 character summary: '+w.doi);
 assert(person['@id'] && person.name && person.identifier);
 const fields={description,creator:{'@id':person['@id']}};
 // A new deposit may have different terms. Never infer a licence from its publisher.
 if(w.license || w.licenseLabel){
  const label={
   'https://creativecommons.org/licenses/by/4.0/':'CC BY 4.0',
   'https://creativecommons.org/licenses/by-sa/4.0/':'CC BY-SA 4.0',
  }[w.license];
  if(w.rightsNote){
   assert.equal(w.doi,'10.5281/zenodo.25162320');
   assert.equal(w.license,url+'#gird-r8-rights');
   assert(w.licenseLabel?.trim());
  } else {
   assert(label && w.licenseLabel===label,'Check data licence for '+w.doi);
  }
  fields.license=w.license;
 }
 return fields;
}
const graph={'@context':'https://schema.org','@type':'ProfilePage','@id':url+'#profile',url,name:cfg.title,inLanguage:'en',description:cfg.description,primaryImageOfPage:portrait,mainEntity:person,hasPart:works.map(w=>({'@type':types[w.kind],...datasetFields(w,w.kind),...(w.language?{inLanguage:w.language}:{}),name:w.title,url:'https://doi.org/'+w.doi,datePublished:w.date,identifier:w.doi,author:{'@id':person['@id']},publisher:{'@type':'Organization',name:publisher(w)},
 ...(w.editions?{workExample:w.editions.map(e=>({'@type':types[w.kind],...datasetFields(e,w.kind),name:e.title,datePublished:e.date,identifier:e.doi,url:'https://doi.org/'+e.doi,inLanguage:e.publisher==='SSRN'?'en':'tr'}))}:{}),...(w.version?{version:w.version}:{}),...(w.source?{[w.kind==='Software'?'codeRepository':'isBasedOn']:w.source}:{})}))};
const count=k=>works.filter(w=>k==='All'||w.kind===k).length;
function citation(w,kind){
 const type=w.citationType || (kind==='Resource'?'Online resource':kind==='Paper'?'Preprint':kind);
 const version=w.version?' (version '+w.version+')':'';
 const value='Öner, K. ('+w.date.slice(0,4)+'). '+w.title+version+' ['+type+']. '+publisher(w)+'. https://doi.org/'+w.doi;
 return `<button class="cite" hidden data-citation="${esc(value)}" data-doi="${w.doi}" aria-label="Copy citation for ${esc(w.title)} on ${publisher(w)}">Copy citation</button>`;
}
function editions(w){
 if(!w.editions) return '';
 return `<details><summary>${w.editions.map(e=>e.publisher==='SSRN'?'SSRN (English)':e.publisher).join(' · ')}</summary>
 ${w.editions.map(e=>`<div class="edition"><div><a href="https://doi.org/${e.doi}" lang="${e.publisher==='SSRN'?'en':'tr'}">${esc(e.title)}</a>
 <div class="ids">${e.publisher} · ${e.date} · ${e.doi}</div></div>${citation(e,w.kind)}</div>`).join('')}</details>`;
}
function componentRights(w,doi){
 assert(w.rightsScope?.trim() && w.componentTerms?.length===3);
 const terms=w.componentTerms.map(({label,url,text})=>{
  assert(label && text.includes(label) && new URL(url).protocol==='https:');
  return '<p>'+esc(text).replace(esc(label),()=>'<a href="'+esc(url)+'">'+esc(label)+'</a>')+'</p>';
 }).join('');
 return '<div id="gird-r8-rights"><p><strong>'+esc(w.licenseLabel)+'.</strong> '+esc(w.rightsScope)+'</p>'+
  terms+'<p>'+esc(w.rightsNote)+' <a href="'+doi+'">Zenodo record</a></p></div>';
}
const rows=works.map(w=>{
 const doi='https://doi.org/'+w.doi;
 const archive=w.archive?' <a href="https://archive.softwareheritage.org/'+w.archive+'/">Archived code ↗</a>':'';
 const name=w.source?.split('/')[4];
 const tool=FAMILY.find(p=>p.repo==='onerkoray/'+name);
 return `<li data-kind="${w.kind}" id="${anchor(w)}"><time datetime="${w.date}">${w.date}</time><span class="kind">${w.kind}</span>
 <div><h2><a href="${doi}" lang="${w.language || (w.kind==='Paper' && w.publisher!=='SSRN'?'tr':'en')}">${esc(w.title)}</a></h2>
 <div class="ids">${w.publisher?w.publisher+' · ':''}<a href="${doi}">${w.doi}</a>${w.version?'<span>'+esc(w.version)+'</span>':''}
 ${tool?'<a href="'+tool.url+'">Explore ↗</a> <a href="https://oss.korayoner.dev/#'+tool.id+'">Project ↗</a>':''}${w.source?'<a href="'+w.source+'">Source ↗</a>':''}${archive}${w.download?`<a href="${esc(w.download)}">Download ZIP ↓</a>`:''}${tool?.id==='civilday'?`<a href="${tool.url}Resources.html">Data &amp; methods ↗</a>`:''}</div>${w.kind==='Dataset'?'<details><summary>Dataset description'+(w.rightsNote?' and usage rights':'')+'</summary><p>'+esc(w.description)+'</p>'+(w.rightsNote?componentRights(w,doi):w.license?'<p>Data licence: <a href="'+esc(w.license)+'">'+esc(w.licenseLabel)+'</a></p>':'')+'</details>':''}${editions(w)}</div>
 ${citation(w,w.kind)}</li>`;
}).join('\n');
const chrono=FAMILY.find(p=>p.id==='chronorule');
const storm=FAMILY.find(p=>p.id==='stormledger');
const lab=FAMILY.find(p=>p.id==='trilemma');
const page=`<!doctype html><html lang="en"><head>
${head.replace(/<meta property="og:image.*\n/g,'').replace('summary_large_image','summary')}
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:image" content="${esc(portrait)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="1200">
<meta property="og:image:alt" content="Koray Öner, independent software developer and researcher">
<meta name="twitter:image" content="${esc(portrait)}">
<link rel="stylesheet" href="/research.css"><script defer src="/research.js"></script>
<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script></head>
<body><header>${brand}<a href="https://oss.korayoner.dev/">Open source ↗</a><button id="theme" hidden aria-label="Switch theme">◐</button></header>
<main><section><div><img src="${esc(portrait)}" width="96" height="96" alt="Koray Öner, independent researcher" decoding="async"><h1>Koray Öner</h1>
<p>Independent software developer and researcher. I study how changes in tax rules and social security affect households in Türkiye. I also build research software to trace revisions in economic data and explore historical networks. Civil Day Atlas shows how changes to local clocks affect daily weather measurements.</p>
<a href="${bio}" hreflang="tr">Biography in Turkish ↗</a> · <a href="https://korayoner.dev/en/" hreflang="en">Biography in English ↗</a></div>
<dl><dt>ORCID</dt><dd><a href="${orcid}">0009-0005-8730-3577 ↗</a></dd>
<dt>OpenAlex</dt><dd><a href="${alex}">A5001113375 ↗</a></dd>
<dt>GitHub</dt><dd><a href="https://github.com/onerkoray" rel="me">onerkoray ↗</a></dd>
<dt>Hugging Face</dt><dd><a href="https://huggingface.co/korayonerdev" rel="me">korayonerdev ↗</a></dd></dl></section>
<aside id="${chrono.id}" aria-label="Decision replay research"><strong>Research preview · <a href="${chrono.url}">${chrono.name}</a></strong>
<span>What changes when a revised rate offsets a correction in usage? Compare the original calculation with the revision, then change one input at a time.</span>
<div class="ids"><a href="${chrono.url}replay.html">Replay a decision ↗</a><a href="${chrono.url}effects.html">Compare effects ↗</a><a href="${chrono.url}verify.html">Verification ↗</a><a href="https://github.com/${chrono.repo}/releases/tag/v0.16.0-preview.1">v0.16.0-preview.1 ↗</a><a href="https://github.com/${chrono.repo}">Source ↗</a><a href="https://oss.korayoner.dev/#${chrono.id}">Project ↗</a></div></aside>
<aside id="${storm.id}" aria-label="Cyclone research"><strong>Interactive atlas · <a href="${storm.url}">${storm.name}</a></strong>
<span>How far apart are agencies’ estimates of the same cyclone’s pressure, winds and position at the same time?</span>
<div class="ids"><a href="${storm.url}atlas.pdf">Atlas (PDF) ↗</a><a href="https://github.com/${storm.repo}/blob/main/docs/STUDIES.md">12 studies ↗</a><a href="https://github.com/${storm.repo}/blob/main/docs/RIGHTS.md">Sources and reuse ↗</a><a href="https://github.com/${storm.repo}">Source ↗</a><a href="https://oss.korayoner.dev/#${storm.id}">Project ↗</a></div></aside>
<aside id="trilemma" aria-label="Research in progress"><strong>Research in progress · <a href="${lab.url}">Trilemma</a></strong>
<span>How do counting rules change estimates of the share of simulated observers?</span>
<div class="ids"><a href="${lab.url}report.pdf">Technical report (PDF) ↗</a><a href="${lab.url}publications/">Related publications ↗</a><a href="${lab.url}studies/">Studies ↗</a><a href="${lab.url}lab/">Lab ↗</a><a href="https://github.com/${lab.repo}">Source ↗</a><a href="https://archive.softwareheritage.org/swh:1:rev:9c1b501deff780b35814b3645b0e835b16e3f3c3/">Archived code ↗</a><a href="https://oss.korayoner.dev/#${lab.id}">Project ↗</a></div></aside>
<div class="bar"><nav hidden aria-label="Filter by work type">${Object.entries(groups).map(([k,label])=>`<button data-filter="${k}" aria-pressed="${k==='All'}">${label} <small>${count(k)}</small></button>`).join('')}</nav>
<input hidden type="search" aria-label="Search works" placeholder="Search title or DOI"></div>
<div class="note"><span role="status">${works.length} works · ${records.length} DOIs</span><a href="/koray-oner.bib" download>Download BibTeX ↓</a></div>
<ul>${rows}</ul><p id="empty" hidden>No matches. Try a shorter title or another type.</p>
</main>${foot}</body></html>`;
writeFileSync('dist/research.html',page);
writeFileSync('dist/koray-oner.bib',works.map(w=>`@misc{Oner${w.doi.split('.').at(-1)},
  author = {Öner, Koray},
  title = {{${bibText(w.title)}}},
  year = {${w.date.slice(0,4)}},
  publisher = {${publisher(w)}},${w.editions?'\n  note = {'+w.editions.map(e=>e.publisher+' ('+e.date.slice(0,4)+')'+(e.publisher==='SSRN'?' '+bibText(e.title):'')+' DOI '+e.doi).join(', ')+'},':''}${w.version?'\n  version = {'+w.version+'},':''}
  doi = {${w.doi}},
  url = {https://doi.org/${w.doi}}
}`).join('\n\n')+'\n');
for(const ext of ['css','js'])cpSync('oss/research/research.'+ext,'dist/research.'+ext);
writeFileSync('dist/research-sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n  <url><loc>${esc(url)}</loc><image:image><image:loc>${esc(portrait)}</image:loc></image:image></url>\n</urlset>\n`);
writeFileSync('dist/research-robots.txt','User-agent: *\nAllow: /\nSitemap: '+url+'sitemap.xml\n');
