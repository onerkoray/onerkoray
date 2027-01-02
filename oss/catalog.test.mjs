import {installation, downloadTag} from "../site-kit/packages.mjs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readdirSync, mkdtempSync, rmdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {config, FAMILY, HUB, regions} from "../site-kit/kit.mjs";

const html = readFileSync("dist/directory.html", "utf8");
test("every entry has a detail section, site, public resource and return path",()=>{
  for(const p of FAMILY){
    assert.equal(html.split('<section id="'+p.id+'"').length,2);
    assert(html.includes('class="primary" href="'+p.url+'"'));
    const {foot}=regions({...p, tagline:p.line, title:p.name, description:p.detail});
    const repo="https://github.com/"+p.repo;
    const section=html.split('<section id="'+p.id+'"')[1].split('</section>')[0];
    const resource=p.privateRepo ? p.url+"report.html" : repo;
    for(const markup of [section,foot]) assert(markup.includes('href="'+resource+'"'), p.id);
    assert(foot.includes('href="'+HUB.url+'"'));
  }
  assert(html.includes('<link rel="canonical" href="'+HUB.url+'">'));
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
});
test("private showcases expose only public destinations",()=>{
  const profile=readFileSync("README.md","utf8");
  for(const id of ["margindag","resildag"]){
    const p=FAMILY.find(entry=>entry.id===id);
    assert.equal(p.privateRepo,true);
    const {foot}=regions({...p, tagline:p.line, title:p.name, description:p.detail});
    const forbidden="github.com/"+p.repo.toLowerCase();
    for(const text of [html,foot,profile]) assert(!text.toLowerCase().includes(forbidden),id);
    assert(profile.includes("["+p.name+"]("+HUB.url+"#"+id+")"));
    assert(profile.includes("[Sample report]("+p.url+"report.html)"));
  }
});
test("Atelier is searchable and links only to the public art site",()=>{
  const id='<section id="atelier"';
  assert.equal(html.split(id).length,2);
  const entry=html.split(id)[1].split('</section>')[0];
  assert.match(entry,/data-group="Creative" data-keywords="[^"]*ebru/);
  assert(html.includes('data-id="Creative"'));
  assert(entry.includes('class="primary" href="https://atelier.korayoner.dev/"'));
  assert(entry.includes('href="https://atelier.korayoner.dev/en/works/"'));
  assert.doesNotMatch(entry,/github|report\.html|download/i);
  assert(html.includes('id="count">'+html.split('<section id=').slice(1).length+' projects'));
});
test("local identity drift fails before stamping",()=>{
  const dir=mkdtempSync(join(tmpdir(),'kit-test-'));
  try {
    for(const p of FAMILY){
      const c={id:p.id, title:p.name, description:p.detail};
      const set = obj => writeFileSync(join(dir,"kit.json"),JSON.stringify(obj));
      set(c);
      assert.equal(config(dir).tagline,p.line);
      for(const key of ["tagline","name","repo","url","licence"]){
        set({...c,[key]:"drift"});
        assert.throws(()=>config(dir),/differs from FAMILY/);
      }
    }
  } finally {
    rmSync(join(dir,"kit.json"),{force:true});
    rmdirSync(dir);
  }
});

test("only released packages have matching install commands and registry links",()=>{
  const profile=readFileSync("README.md","utf8");
  const packages=FAMILY.map(installation).filter(Boolean);
  assert.equal(new Set(packages.map(p=>p.url)).size,9);
  for(const p of FAMILY){
    const section=html.split('<section id="'+p.id+'"')[1].split('</section>')[0];
    const pkg=installation(p);
    assert.equal(section.includes('class="install"'),Boolean(pkg));
    if(!pkg) continue;
    assert.match(pkg.version,/^\d+\.\d+\.\d+$/);
    assert(section.includes('href="'+pkg.url+'"'));
    assert(section.includes('<code>'+pkg.command+'</code>'));
    assert(profile.includes(pkg.badge) && profile.includes(pkg.command));
  }
});

test("binary downloads stay separate from registry installs and data releases",()=>{
  for (const p of FAMILY) {
    const section = html.split('<section id="'+p.id+'"')[1].split('</section>')[0];
    const repo = 'https://github.com/'+p.repo;
    assert.equal(section.includes('class="download"'), Boolean(downloadTag(p)));
    if (downloadTag(p)) {
      assert.match(downloadTag(p), /^(v|binaries-)\d+\.\d+\.\d+$/);
      assert(section.includes('href="'+repo+'/releases/tag/'+downloadTag(p)+'"'));
    }
    assert.equal(section.includes('href="'+repo+'/releases"'), Boolean(p.datasets));
    assert.equal((section.match(/class="diff"/g)||[]).length, p.highlight?.length || 0);
    if (p.sql) assert(section.includes('aria-controls="'+p.id+'-sql"'));
  }
});

test("GIRD lists the public edition metadata without bundling the data",()=>{
  const page=readFileSync("dist/gird/index.html","utf8");
  assert.equal((page.match(/class="track"/g)||[]).length,38);
  assert.equal((page.match(/<li><time>/g)||[]).length,369);
  assert(page.includes('WDI-2026-07') && page.includes('ILO_UNE'));
  for (const link of [
    'https://doi.org/10.5281/zenodo.25162320',
    'https://zenodo.org/records/25162320/files/GIRD-0.9.0-main-r8.zip?download=1',
    'https://zenodo.org/records/25162320/files/GIRD-0.9.0-main-r8-NOTICES.txt?download=1'
  ]) assert(page.includes('href="'+link+'"'));
  assert(page.includes('href="/gird/explorer.css"') && page.includes('src="/gird/explorer.js"'));
  assert(!/zenodo.org\/uploads|\.sqlite["']|\.zip["']/.test(page));
  assert(page.includes('href="'+HUB.url+'"'));
});
test("GIRD only joins comparable adjacent releases",async()=>{
  const {step}=await import("../dist/gird/compare.mjs");
  const a={seq:1,context:"a"}, b={seq:2,context:"a"};
  const rule={policy:"within_track",note:"Require matching context IDs."};
  assert.equal(step(a,b,rule),"");
  assert.equal(step(a,{...b,seq:3},rule),"Gap");
  assert.equal(step(a,{...b,context:"b"},rule),"Context differs");
  assert.equal(step({...a,projection:true},b,rule),"Current / forecast");
  assert.equal(step(a,{...b,flag:"check"},rule),"Review");
  assert.equal(step(a,b,{policy:"growth_only"}),"Restricted");
  const page=readFileSync("dist/gird/index.html","utf8");
  assert(page.includes('href="https://gird.korayoner.dev/"'));
  assert(page.includes("connect-src 'none'"));
});
test("GIRD public data stays within the reviewed R7 subset",async()=>{
  const allowed={GCP_FOSSIL_CO2:[9,64833],PWT_POP:[7,68010],gini_disp:[16,94959],gini_mkt:[16,94958]};
  for(const scenario of ['HISTCR','HISTTP']){
    for(const [gas,count] of Object.entries({CH4:105926,CO2:106002,N2O:105876})){
      allowed['PRIMAP_'+scenario+'_'+gas]=[10,count];
    }
  }
  const sectors={
    AGRICULTURE:[41928,41959],BUILDINGS:[43097,43097],FUEL_EXPLOITATION:[41178,38903],
    INDUSTRIAL_COMBUSTION:[42306,42306],POWER_INDUSTRY:[42592,42592],PROCESSES:[16375,43382],
    TRANSPORT:[42950,42950],WASTE:[43382,42612]
  };
  for(const [sector,[ch4,n2o]] of Object.entries(sectors)){
    allowed['EDGAR_CH4_'+sector]=[4,ch4];
    allowed['EDGAR_N2O_'+sector]=[4,n2o];
  }
  const {bank,aggregates}=await import('../dist/gird/worldbank.mjs');
  const counts={
    "DT.DOD.DECT.CD": 67811,
    "DT.DOD.DPPG.CD": 67689,
    "DT.DOD.MLAT.CD": 67332,
    "GEP_GDP": 2860,
    "ICP_AIC_PLI": 695,
    "ICP_AIC_PPP": 2176,
    "ICP_AIC_PPP_PC": 695,
    "ICP_AIC_PPP_TOTAL": 695,
    "ICP_AIC_USD_PC": 696,
    "ICP_AIC_USD_TOTAL": 696,
    "ICP_EDUCATION_PLI": 695,
    "ICP_EDUCATION_PPP": 700,
    "ICP_EDUCATION_PPP_PC": 695,
    "ICP_EDUCATION_PPP_TOTAL": 695,
    "ICP_EDUCATION_USD_PC": 696,
    "ICP_EDUCATION_USD_TOTAL": 696,
    "ICP_GDP_PLI": 754,
    "ICP_GDP_PPP": 2615,
    "ICP_GDP_PPP_PC": 754,
    "ICP_GDP_PPP_TOTAL": 754,
    "ICP_GDP_USD_PC": 754,
    "ICP_GDP_USD_TOTAL": 754,
    "ICP_HEALTH_PLI": 695,
    "ICP_HEALTH_PPP": 700,
    "ICP_HEALTH_PPP_PC": 695,
    "ICP_HEALTH_PPP_TOTAL": 695,
    "ICP_HEALTH_USD_PC": 696,
    "ICP_HEALTH_USD_TOTAL": 696,
    "PIP_GROUP_2017": 30,
    "PIP_GROUP_2021": 30,
    "PIP_LINEUP_2017": 651,
    "PIP_LINEUP_2021": 651,
    "PIP_headcount_2017_consumption": 2856,
    "PIP_headcount_2017_income": 4545,
    "PIP_headcount_2021_consumption": 2856,
    "PIP_headcount_2021_income": 4545,
    "PIP_poverty_gap_2017_consumption": 2856,
    "PIP_poverty_gap_2017_income": 4545,
    "PIP_poverty_gap_2021_consumption": 2856,
    "PIP_poverty_gap_2021_income": 4545,
    "PIP_poverty_severity_2017_consumption": 2856,
    "PIP_poverty_severity_2017_income": 4545,
    "PIP_poverty_severity_2021_consumption": 2856,
    "PIP_poverty_severity_2021_income": 4545,
    "WDI_SI_POV_GINI": 26366
};
  assert.deepEqual(Object.keys(bank).sort(),Object.keys(counts).sort());
  for(const [id,n] of Object.entries(counts)){
    const size=id.startsWith('DT.')?12:id.startsWith('ICP_')?2:id.startsWith('PIP_')?3:id==='GEP_GDP'?34:25;
    allowed[id]=[size,n];
  }
  Object.assign(allowed,{
    ILO_EPR_15:[1,6538],ILO_LFPR_15:[1,6538],ILO_UNE_RT_15:[1,6538],ILO_UNE_RT_15_24:[1,6538],
    MPD_PC_2011:[3,40242],MPD_POP:[3,43240],PWT_RGDPNA:[7,67969],
    UCDP_NS:[6,22493],UCDP_OS:[6,24218],UCDP_SB:[6,24205]
  });
  assert.equal(Object.keys(allowed).length,81);
  assert.equal(Object.values(allowed).reduce((total,item)=>total+item[1],0),2156714);
  const {readdirSync}=await import("node:fs");
  assert.deepEqual(readdirSync("dist/gird/open").sort(),Object.keys(allowed).map(s=>s+".mjs").sort());
  const {default:codes}=await import("../dist/gird/regions.mjs");
  for(const [id,[size,count]] of Object.entries(allowed)){
    const {editions,values}=await import("../dist/gird/open/"+id+".mjs");
    assert.equal(editions.length,size);
    assert(editions.every(([name,date,credit,url],i)=>name&&credit&&url.startsWith("https://")&&(!i||date>editions[i-1][1])));
    if(id.startsWith('PRIMAP_')){
      const ids=['4479172','5175154','5494497','7179775','7585420','7727475','10006301','10705513','13752654','15016289'];
      assert.deepEqual(editions.map(e=>e[3]),ids.map(n=>'https://doi.org/10.5281/zenodo.'+n));
      assert(editions.every(e=>e[2].includes(e[3])));
      assert.equal(values.TUR[2019][0],null);
      if(id==='PRIMAP_HISTCR_CO2')assert.deepEqual(values.TUR[2018].slice(-2),['426000.0','422000.0']);
      if(id==='PRIMAP_HISTTP_CO2')assert.deepEqual(values.TUR[2018].slice(-2),['416000.0','416000.0']);
    }
    if(id.startsWith('EDGAR_')){
      assert.deepEqual(editions.map(e=>e[0]),[2023,2024,2025,2026].map(y=>'EDGAR-'+y));
      assert(editions.every(([name,date,credit,url])=>credit.includes('© European Union '+date)&&url==='https://edgar.jrc.ec.europa.eu/report_'+date));
      if(id==='EDGAR_CH4_AGRICULTURE')assert.equal(values.TUR[2019][3],'46.641410145505');
      if(id==='EDGAR_CH4_FUEL_EXPLOITATION'){
        assert.deepEqual(values.COK[2025],[null,null,null,'9.0518734335597e-11']);
        const verified=['1.5828764e-10','3.298918e-10','3.459274e-10','3.2288494e-10','3.388973e-10'];
        verified.forEach((v,i)=>assert.deepEqual(values.SHN[1976+i],Array(4).fill(v)));
      }
    }
    let seen=0;
    for(const [code,years] of Object.entries(values)){
      assert(codes[code]||aggregates[code]);
      for(const row of Object.values(years)){
        assert.equal(row.length,size);
        for(const v of row)if(v!==null){assert(v!==""&&Number.isFinite(+v));seen++}
      }
    }
    assert.equal(seen,count);
    if(id==="GCP_FOSSIL_CO2")assert.deepEqual(values.TUR[2019].slice(-2),["406.567763","407.722643"]);
    if(id==="PWT_POP")assert.equal(values.TUR[2019][0],null);
  }
});

test("World Bank comparison boundaries survive deployment",async()=>{
  const {screen}=await import('../dist/gird/worldbank.mjs');
  async function check(id,year){
    const pack=await import('../dist/gird/open/'+id+'.mjs');
    assert(pack.editions.every(e=>e[2].startsWith('The World Bank:')));
    return screen(pack,id,year);
  }
  const ids=await check('DT.DOD.DECT.CD',2015);
  assert.equal(ids.adjacent('TUR',3),false);
  assert.equal(ids.adjacent('TUR',4),true);
  const pip=await check('PIP_LINEUP_2017',2022);
  assert.equal(pip.adjacent('CAN',1),false);
  assert.equal(pip.adjacent('CAN',2),true);
  assert.equal(pip.gap,false);
  const gep=await check('GEP_GDP',2019);
  assert(gep.projection(19));
  assert(!gep.adjacent('TUR',20));
  assert(gep.adjacent('TUR',21));
  assert(!(await check('WDI_SI_POV_GINI',2010)).adjacent('TUR',15));
  const currency=await check('ICP_GDP_PPP',2017);
  assert(!currency.gap&&!currency.adjacent('TUR',1));
});

test("R7 time series distinguish growth, annual change and revisions",async()=>{
  const {asGrowth,labourRows}=await import('../dist/gird/additional.mjs');
  const growth=asGrowth({values:{A:{2017:['20','40'],2018:['22','38'],2020:['40','50']}}});
  assert.deepEqual(growth.values.A,{2018:[10,-5]});
  const ilo=await import('../dist/gird/open/ILO_UNE_RT_15.mjs');
  const rows=labourRows(ilo.values,'TUR','DEU',2019,Number);
  assert.deepEqual(rows.at(-1).cells.slice(0,3),['2019','13.67',2.78]);
  const mpd=await import('../dist/gird/open/MPD_PC_2011.mjs');
  assert.equal(Object.keys(mpd.bibliography).length,3);
  for(const kind of ['NS','OS','SB']){
    const {values,bounds}=await import('../dist/gird/open/UCDP_'+kind+'.mjs');
    for(const [area,years] of Object.entries(bounds))for(const [year,pairs] of Object.entries(years)){
      pairs.forEach((pair,i)=>{
        if(!pair)return;
        const v=+values[area][year][i];
        assert(+pair[0]<=v&&v<=+pair[1]);
      });
    }
  }
});

test("ZIP reader isolates R8 decisions and refuses unknown archives",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {webcrypto}=await import("node:crypto");
  const source=readFileSync("dist/gird/reader.js","utf8");
  const scope={TextDecoder,crypto:webcrypto,self:{},file:new Blob(['untrusted'],{type:'application/zip'})};
  const run=code=>runInNewContext(code,scope);
  run(source);
  await assert.rejects(run('archive(file)'),/Unknown archive/);
  assert.deepEqual(Array.from(run('[...packages.values()].map(p=>p.label)')),['Main R8','Main R7','IMF WEO R7']);
  const {step}=await import('../dist/gird/compare.mjs');
  for(const [label,verified] of [['Main R8',true],['Main R7',false]]){
    const rows=['611','612'].map(vid=>'EDGAR_CH4_FUEL_EXPLOITATION,654,SHN,1976,'+vid+',1.5828764e-10,,,below_fixed_point_resolution');
    const keys=['611','612'].map(vid=>'EDGAR_CH4_FUEL_EXPLOITATION,654,1976,'+vid);
    const files={
      'core/series.csv':['EDGAR_CH4_FUEL_EXPLOITATION,climate,JRC_EDGAR,MtCO2eq_AR5_year'],
      'core/sources.csv':['611,EDGAR,EDGAR-2023,2023,EDGAR,1','612,EDGAR,EDGAR-2024,2024,EDGAR,2'],
      'areas.csv':['654,SHN,territory'],'comparison.csv':['EDGAR_CH4_FUEL_EXPLOITATION,within_track,Adjacent'],
      'review.csv':verified?[]:keys.map(k=>k+',below_fixed_point_resolution'),
      'core/observations.csv':rows
    };
    if(verified)files['review-decisions.csv']=keys.map(k=>k+',below_fixed_point_resolution,source,retained_verified');
    scope.fixture={label,parts:['core'],decisions:verified,read:async name=>['header',...files[name]].join('\n')};
    run('archive=async()=>fixture');
    await run('openFile(file)');
    const meta=await run("chooseSeries('EDGAR_CH4_FUEL_EXPLOITATION')");
    const [a,b]=run("[...index.values()][0].get('1976')");
    assert.equal(a.verified,verified);
    assert.equal(b.value,'1.5828764e-10');
    assert.equal(step(a,b,meta),verified?'':'Review');
  }
});

test("GIRD analysis is standalone and cites the R8 observations",()=>{
  const main=readFileSync("dist/gird/index.html","utf8");
  // Both views sit in the top bar, as in the other project pages, and open in the same tab.
  assert.match(main,/<header>.*<a href="\/" aria-current="page">Dashboard<\/a><a href="\/analysis">Analysis<\/a>/s);
  assert(!main.includes('target="_blank"'));
  assert.match(readFileSync("dist/gird/analysis.html","utf8"),/<a href="\/">Dashboard<\/a><a href="\/analysis" aria-current="page">Analysis<\/a>/);
  const html=readFileSync("dist/gird/analysis.html","utf8");
  assert(!html.includes('/dashboard.js'));
  assert(html.includes('rel="canonical" href="https://gird.korayoner.dev/analysis"'));
  for(const tag of ['<article ', '<svg role="img"', '<table ']) assert.equal(html.split(tag).length-1,9);
  for(const id of ['growth','carbon','inequality','methane','prices','jobs','output','debt','farming']){
    assert(html.includes('href="#'+id+'"'));
    assert(html.includes('<article id="'+id+'">'));
  }
  for(const fact of [
    'Türkiye</th><td>9,702</td><td>31,638</td><td>5 → 3',
    'South Africa</th><td>28.77</td><td>49.864</td><td>+21.094',
    'China</th><td>2018</td><td>0.78</td><td>6.75</td><td>+5.97',
    'South Africa</th><td>169.49</td><td>95.23</td><td>56.2%',
    '2024</th><td>140.78</td><td>134.11</td><td>+6.67',
    '2020-06</th><td>−3.8%</td><td>−8.0%</td><td>−7.5%', 'China</th><td>10,713.51</td><td>10,674.80</td><td>−38.72', 'India</th><td>41.6</td><td>47.4</td><td>+5.8','India</th><td>19,500</td><td>28,600</td><td>9,100','10.5281/zenodo.25162320']) assert(html.includes(fact),fact);
});

test("AGC preserves telegram units, missing values and signed 64-bit limits", async () => {
  const {decode} = await import("../dist/agc/decode.mjs");
  assert.equal(decode("*42").value, 42000n);
  assert.equal(decode("*42").status, "Estimated or provisional");
  assert.equal(decode("1M").value, 1000000n);
  assert.equal(decode("0").value, 0n);
  assert.equal(decode("...").status, "Unavailable");
  assert.equal(decode("9223372036854775").value, 9223372036854775000n);
  for(const text of ["...", "**1", "1MM", "-2", "1.5", "", "9223372036854776"]) {
    assert.equal(decode(text).value, null);
  }
  const page = readFileSync("dist/agc/index.html","utf8");
  assert(page.includes('rel="canonical" href="https://agc.korayoner.dev/"'));
  assert(page.includes("connect-src &#39;none&#39;") || page.includes("connect-src 'none'"));
  assert(page.includes("Fictional example"));
});
test("AGC tariff study preserves halfpence, fixed fees and the UK reading caveat", async () => {
  const {rates,wages,references} = await import("../dist/agc/july.mjs");
  assert.equal(new Set(rates.map(r=>r.route)).size,14);
  assert(!rates.some(r=>r.route==="UK3"));
  assert.deepEqual(rates.filter(r=>r.fixed).map(r=>[r.route,r.fixed]),[["WI3",10],["WI4",10]]);
  const jamaica = rates.find(r=>r.route==="UK4");
  assert.deepEqual(wages.map(w=>(100*10*jamaica.rate/(24*w.shillings)).toFixed(2)),["107.14","142.86"]);
  assert.equal(references.length,3);
  const page=readFileSync("dist/agc/tariffs.html","utf8");
  assert(page.includes("leaves the unit unstated"));
  assert(page.includes("Open Parliament Licence v3.0"));
  assert(page.includes("https://agc.korayoner.dev/agc/og.png"));
});
test("1912 route comparisons use whole words and one fixed charge per message", async () => {
  const {rates,wages} = await import("../dist/agc/july.mjs");
  const {capacity,cost,money,share} = await import("../dist/agc/economics.mjs");
  for (const route of rates) for (const wage of wages) {
    const n=capacity(route,wage);
    assert(cost(route,n)<=wage.shillings*24);
    assert(cost(route,n+1)>wage.shillings*24);
  }
  const route=id=>rates.find(r=>r.route===id);
  assert.equal(money(cost(route("WI3"),10)),"8s 9d");
  assert.equal(money(cost(route("WI1"),1)),"1s 4½d");
  assert.equal(money(1),"½d");
  assert.equal(share(route("UK4"),10,wages[1]),"142.86%");
  assert.equal(capacity(route("UK4"),wages[0]),9);
});
test("AGC atlas distinguishes changed pairs, quoted fields and missing values",async()=>{
  const {csv,changes,openArchive}=await import("../dist/agc/archive.mjs");
  const rows=csv('edition,a,b,field\n1,"Port, West",B,\n2,B,"Port, West",0\n1,C,D,3\n2,E,F,8');
  assert.equal(rows[0].field,"");
  assert.equal(rows[1].field,"0");
  assert.deepEqual(changes(rows,1,2).map(x=>x.state),["Both","A only","B only"]);
  await assert.rejects(openArchive(new Blob(["invalid"])));
  const html=readFileSync("dist/agc/atlas.html","utf8");
  assert(html.includes('href="https://agc.korayoner.dev/atlas"'));
  assert(!html.includes("loaded({"));
  assert(!readdirSync("dist/agc").some(n=>/\.(csv|zip|sqlite|exe)$/.test(n)));
});

test("research profile lists each Zenodo version once, with citations and canonical identity", async () => {
  const {readFileSync: read} = await import("node:fs");
  const page = read("dist/research.html","utf8");
  const bib = read("dist/koray-oner.bib","utf8");
  const json = JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.equal(json.mainEntity.name,"Koray Öner");
  assert.equal(json.mainEntity.identifier,"https://orcid.org/0009-0005-8730-3577");
  assert(page.includes('<link rel="canonical" href="https://research.korayoner.dev/">'));
  assert.equal(new Set(json.hasPart.map(w=>w.identifier)).size,json.hasPart.length);
  assert.equal(json.hasPart.length,page.split("<li data-kind=").length-1);
  for (const w of json.hasPart) assert(bib.includes("doi = {"+w.identifier+"}"));
  assert(!page.includes("zenodo.25033270"));
});

test("each research DOI has a single citation and a BibTeX reference", () => {
  const page = readFileSync("dist/research.html", "utf8");
  const bib = readFileSync("dist/koray-oner.bib", "utf8");
  const works = JSON.parse(readFileSync("oss/research/works.json", "utf8"));
  const records = works.flatMap(w => [w, ...(w.editions || [])]);
  const ids = [...page.matchAll(/data-doi="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, records.length);
  assert.equal(ids.length, records.length);
  assert.equal(bib.split("@misc{").length - 1, works.length);
  for (const w of records) {
    assert(ids.includes(w.doi));
    assert(page.includes("]. " + (w.publisher || "Zenodo") + ". https://doi.org/" + w.doi));
    assert(bib.includes(w.doi));
  }
});

test("OriginDAG links to the English working paper and the exact study version", () => {
  const doi = "10.5281/zenodo.25530469";
  const card = html.split('<section id="origindag"')[1].split("</section>")[0];
  assert(card.includes('href="https://doi.org/' + doi + '">Working paper DOI'));
  assert(!card.includes('Software citation'));
  const page = readFileSync("dist/research.html", "utf8");
  const row = page.split('id="zenodo-25530469"')[1].split("</li>")[0];
  assert(row.includes('lang="en">When duty changes the supplier choice'));
  assert(row.includes('version 0.3) [Working paper]'));
  assert(row.includes('OriginDAG/releases/tag/showcase-v0.15.1-rc.2'));
});

test("Blastmap links each weekly snapshot to its own DOI and citation", () => {
  const card = html.split('<section id="blastmap"')[1].split('</section>')[0];
  assert(card.includes('href="https://doi.org/10.5281/zenodo.25034197"'));
  for (const [day, id] of [["09",25034198], ["14",25208423], ["21",25862738], ["28",25862754]]) {
    const href = 'href="https://doi.org/10.5281/zenodo.' + id + '"';
    const parts = card.split(href);
    assert.equal(parts.length, 2);
    assert(parts[1].split('</a>')[0].includes('2026-12-' + day));
    assert(parts[1].split('</span>')[0].includes('href="https://research.korayoner.dev/#zenodo-' + id + '"'));
  }
});

test("directory citations reach the corresponding research records", () => {
  const research = readFileSync("dist/research.html", "utf8");
  const works = JSON.parse(readFileSync("oss/research/works.json", "utf8"));
  for (const w of works.filter(w => w.source)) {
    const id = "zenodo-" + w.doi.split(".").at(-1);
    const row = research.split('id="' + id + '"')[1].split("</li>")[0];
    assert(row.includes('href="https://doi.org/' + w.doi + '"'));
    assert(row.includes('href="' + w.source + '"'));
    const project = FAMILY.find(p => p.repo === w.source.split("/").slice(3,5).join("/"));
    if (!project) continue;
    const card = html.split('<section id="' + project.id + '"')[1].split("</section>")[0];
    assert(card.includes('href="https://research.korayoner.dev/#' + id + '"'));
    if (w.download) {
      assert(w.download.startsWith("https://zenodo.org/records/" + w.doi.split(".").at(-1) + "/files/"));
      assert(card.includes('href="https://doi.org/' + w.doi + '"'));
      for (const view of [card, row]) assert(view.includes('href="' + w.download + '"'));
    }
    assert(row.includes('href="https://oss.korayoner.dev/#' + project.id + '"'));
  }
  assert(html.includes('href="https://doi.org/10.5281/zenodo.25235365"'));
  assert(html.includes('href="https://research.korayoner.dev/#stormledger"'));
  assert(html.includes('href="https://research.korayoner.dev/#chronorule"'));
  assert.equal(research.split('id="chronorule"').length, 2);
  assert(research.includes('href="https://oss.korayoner.dev/#chronorule"'));
  for (const path of ['', 'replay.html', 'effects.html', 'verify.html']) {
    assert(research.includes('href="https://chronorule.korayoner.dev/' + path + '"'));
  }
  assert(research.includes('href="https://github.com/onerkoray/chronorule/releases/tag/v0.16.0-preview.1"'));
  assert(research.includes('id="stormledger"'));
  assert(research.includes('href="https://oss.korayoner.dev/#stormledger"'));
  assert(research.includes('href="https://stormledger.korayoner.dev/atlas.pdf"'));
  assert(research.includes('id="trilemma"'));
  assert(research.includes('href="https://trilemma.korayoner.dev/report.pdf"'));
  assert(research.includes('href="https://trilemma.korayoner.dev/publications/"'));
  assert(!/noindex/i.test(research));
  assert(readFileSync('dist/research-robots.txt','utf8').includes('Sitemap: https://research.korayoner.dev/sitemap.xml'));
  assert(readFileSync('dist/research-sitemap.xml','utf8').includes('<loc>https://research.korayoner.dev/</loc>'));
});

test("Research and OSS preserve one public identity and preferred portrait",()=>{
  const directory=readFileSync("dist/directory.html","utf8");
  const research=readFileSync("dist/research.html","utf8");
  const readSchema=page=>JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
  const d=readSchema(directory), r=readSchema(research);
  assert.equal(d["@type"],"CollectionPage");
  assert.equal(r["@type"],"ProfilePage");
  for(const person of [d.author,r.mainEntity]){
    assert.equal(person["@id"],"https://korayoner.dev/#oner-koray");
    assert.equal(person.jobTitle,"Independent Software Developer and Researcher");
    assert.equal(person.image,"https://korayoner.dev/images/koray-oner-portre.jpg");
    assert.equal(new Set(person.sameAs).size,14);
  }
  assert.deepEqual(d.author.sameAs,r.mainEntity.sameAs);
  for(const [page,schema] of [[directory,d],[research,r]]){
    assert.equal(schema.primaryImageOfPage,d.author.image);
    assert(page.includes('max-image-preview:large'));
    assert(page.includes('href="https://korayoner.dev/en/"'));
    assert(page.includes('href="https://huggingface.co/korayonerdev"'));
    assert(page.includes('src="'+d.author.image+'"'));
  }
  assert(research.includes('property="og:image" content="'+d.author.image+'"'));
});
