import {installation, downloadTag} from "../site-kit/packages.mjs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync, rmdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {config, FAMILY, HUB, regions} from "../site-kit/kit.mjs";

const html = readFileSync("dist/directory.html", "utf8");
test("every entry has a detail section, site, repository and return path",()=>{
  for(const p of FAMILY){
    assert.equal(html.split('<section id="'+p.id+'"').length,2);
    assert(html.includes('class="primary" href="'+p.url+'"'));
    assert(html.includes('href="https://github.com/'+p.repo+'"'));
    assert(regions({...p, tagline:p.line, title:p.name, description:p.detail}).foot.includes('href="'+HUB.url+'"'));
  }
  assert(html.includes('<link rel="canonical" href="'+HUB.url+'">'));
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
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
    AGRICULTURE:[41928,41959],BUILDINGS:[43097,43097],FUEL_EXPLOITATION:[41157,38903],
    INDUSTRIAL_COMBUSTION:[42306,42306],POWER_INDUSTRY:[42592,42592],PROCESSES:[16375,43382],
    TRANSPORT:[42950,42950],WASTE:[43382,42612]
  };
  for(const [sector,[ch4,n2o]] of Object.entries(sectors)){
    allowed['EDGAR_CH4_'+sector]=[4,ch4];
    allowed['EDGAR_N2O_'+sector]=[4,n2o];
  }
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
      if(id==='EDGAR_CH4_FUEL_EXPLOITATION')assert.equal(values.COK?.[2025]?.[3]??null,null);
    }
    let seen=0;
    for(const [code,years] of Object.entries(values)){
      assert(codes[code]);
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
