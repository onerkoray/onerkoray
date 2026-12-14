import {additional,asGrowth,labourRows} from './additional.mjs';
import {bank,terms,aggregates,screen} from './worldbank.mjs';
import {step} from './compare.mjs';
import iso2 from './regions.mjs';
const byId = id=>document.getElementById(id);
const [mode,indicator,area,year,chart,feedback,zip] =
  ['mode','indicator','area','year','chart','feedback','zip'].map(byId);
const lag = [
 ['2019-06','2019-02-12',109,'2019-02-12',109],
 ['2020-07','2020-03-27',96,'2020-03-27',96],
 ['2021-07','2021-06-02',29,'2021-06-02',29],
 ['2022-07','2022-03-14',109,'2022-01-17',165],
 ['2023-07','2023-02-27',124,'2023-02-27',124]
];
const tracks = [...document.querySelectorAll(".track")];
const tracksByName = new Map(tracks.map(t=>[t.id,t]));
const fmt = x=>Math.abs(+x)>0&&Math.abs(+x)<1e-9?String(+x):Number(x).toLocaleString('en-US',{maximumSignificantDigits:7});
const put = (id,value)=>byId(id).textContent=value;
const options = (el,list,preferred)=> {
  el.replaceChildren(...list.map(s=>new Option(s,s)));
  if(list.includes(preferred)) el.value=preferred;
};
let worker,meta,series,packageLabel,points=[],selection=0;
const svg = (tag,attrs,label)=>{
  const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,v] of Object.entries(attrs)) el.setAttribute(key,v);
  if(label!==undefined) el.textContent=label;
  chart.append(el);
  return el;
};
function draw(){
  if(!points.length || !chart.clientWidth) return;
  const width=Math.max(230,chart.clientWidth), h=205;
  chart.replaceChildren();
  chart.setAttribute('viewBox','0 0 '+width+' '+h);
  const values=points.flatMap(r=>[r.value,r.peer]).filter(v=>v!=null);
  let lo=Math.min(...values), hi=Math.max(...values);
  if(['lag','coverage'].includes(mode.value)) lo=0;
  if(lo===hi){const pad=Math.abs(lo)*.01||1;lo-=pad;hi+=pad}
  const left=['local','open'].includes(mode.value)?72:38;
  const X=i=>left+(width-left-18)*(points.length===1 ? 0.5 : i/(points.length-1));
  const Y=v=>15+155*(hi-v)/(hi-lo);
  for(let i=0;i<=4;i++){
    const v=lo+(hi-lo)*i/4,y=Y(v);
    svg('line',{x1:left,x2:width-12,y1:y,y2:y,stroke:'var(--kd-line2)'});
    svg('text',{x:left-8,y:y+4,'text-anchor':'end'},String(+v.toPrecision(Math.min(9,Math.max(4,3+Math.ceil(Math.log10(Math.max(Math.abs(hi),Math.abs(lo))/(hi-lo))))))));
  }
  const stride=Math.max(1,Math.ceil(points.length*67/(width-left)));
  points.forEach((r,i)=>{
    const x=X(i),y=Y(r.value);
    if(i&&r.peer!=null&&r.joinPeer)svg('line',{x1:X(i-1),x2:x,y1:Y(points[i-1].peer),y2:Y(r.peer),stroke:'var(--kd-amber)','stroke-width':2,'stroke-dasharray':'5 3'});
    if(i && r.value!=null && r.join) svg('line',{x1:X(i-1),x2:x,y1:Y(points[i-1].value),y2:y,stroke:'var(--kd-accent)','stroke-width':2});
    if(i===selection) svg('line',{x1:x,x2:x,y1:9,y2:174,stroke:'var(--kd-amber)','stroke-dasharray':'3 4'});
    if(i===0||i===points.length-1||(!(i%stride)&&i<points.length-stride))
      svg('text',{x,y:193,'text-anchor':i===0?'start':i===points.length-1?'end':'middle'},r.axis);
  });
  points.forEach((r,i)=>{
    if(r.peer!=null){
      const peer=svg('rect',{x:X(i)-4,y:Y(r.peer)-4,width:8,height:8,fill:'var(--kd-amber)'});
      peer.onclick=()=>select(i);
      const tip=document.createElementNS(peer.namespaceURI,'title');
      tip.textContent=r.cells.join(' · ');peer.append(tip);
    }
    if(r.value==null)return;
    const dot=svg('circle',{cx:X(i),cy:Y(r.value),r:i===selection?6:3.5,fill:'var(--kd-accent)'});
    dot.onclick=()=>select(i);
    const tip=document.createElementNS(dot.namespaceURI,'title');
    tip.textContent=r.cells.join(' · ');
    dot.append(tip);
  });
}
const table=byId('dashboard').querySelector('table');
function select(i){
  selection=i;
  const r=points[i];
  put('readTitle',r.title);
  put('big',r.big);
  put('detail',r.detail);
  byId('flow').replaceChildren(...r.flow.map(s=>{
    const span=document.createElement('span');span.textContent=s;return span;
  }));
  [...table.tBodies[0].rows].forEach((row,k)=>row.querySelector('button').setAttribute('aria-pressed',String(i===k)));
  draw();
}
function render(title,note,columns,rows,method){
  points=rows;
  put('plotTitle',title);
  chart.setAttribute('aria-label',title+'. Values in table below.');
  put('note',note);
  byId('method').hidden=!method;
  if(method){byId('method').href=method;put('method','Method ↗')}
  table.tHead.replaceChildren();
  table.tBodies[0].replaceChildren();
  const head=table.tHead.insertRow();
  columns.forEach(c=>{const th=document.createElement('th');th.scope='col';th.textContent=c;head.append(th)});
  rows.forEach((r,i)=>{
    const row=table.tBodies[0].insertRow();
    r.cells.forEach((v,j)=>{
      const cell=row.insertCell();
      if(j) cell.textContent=v;
      else {const btn=document.createElement('button');btn.textContent=v;cell.append(btn)}
    });
    row.onclick=()=>select(i);
  });
  byId('results').hidden=false;
  select(rows.length-1);
  const scroll=table.parentElement;
  scroll.scrollTop=scroll.scrollHeight;
}
function publicView(){
  const study=mode.value==='lag';
  const track=tracksByName.get(indicator.value);
  const docs='https://github.com/onerkoray/gird/blob/949a22e/docs/';
  if(study){
    const j=indicator.selectedIndex?3:1;
    const rows=lag.map((r,i)=>({
      axis:r[0].slice(0,4),value:r[j+1],join:true,title:'Archive lag · '+r[0],big:r[j+1]+' days',
      flow:['ILO snapshot · '+r[j],'WDI edition · '+r[0]],
      detail:'The WDI edition reproduces the archived ILO estimates for the compared cells.',
      cells:[r[0],r[j],r[j+1]+' days',i?fmt(r[j+1]-lag[i-1][j+1])+' days':'—']
    }));
    render(indicator.value+' · lag in days','Days from the DBnomics snapshot to the WDI comparison date. Select a row or point to trace the source.',['WDI edition','ILO archive date','Lag','Change'],rows,docs+'V9.md');
  } else {
    const counts=new Map();
    for(const t of track?[track]:tracks){
      for(const date of t.querySelectorAll('time')){
        const y=+date.textContent.slice(0,4);
        counts.set(y,(counts.get(y)||0)+1);
      }
    }
    const rows=[...counts.keys()].sort((a,b)=>a-b).map((y,i,years)=>({
      value:counts.get(y),axis:y,join:y===years[i-1]+1,title:'Publication year · '+y,big:String(counts.get(y)),
      flow:[indicator.value,'Edition records · '+y],detail:'Counts of catalogue entries, including editions without linked observations.',
      cells:[y,counts.get(y),counts.has(y-1)?counts.get(y)-counts.get(y-1):'—']
    }));
    render('Edition records by year','Years without an edition are omitted. Lines connect consecutive years only.',['Year','Records','Change vs prior year'],rows,docs+'VINTAGES.md');
  }
}
function localView(rows){
  const view=rows.map((r,i)=>{
    const p=rows[i-1],reason=step(p,r,meta);
    const change=reason?'—':fmt(Number(r.value)-Number(p.value));
    const status=[r.flag,r.quality,r.verified?'Source verified':'',r.projection?'Current / forecast':'',reason].filter(Boolean);
    return {
      value:Number(r.value),axis:r.date.slice(0,7),join:!reason,title:r.edition,big:fmt(r.value),
      flow:reason?[r.edition,reason]:[p.edition+' · '+fmt(p.value),r.edition+' · '+fmt(r.value)],
      detail:reason?meta.unit+' · '+reason:'Change · '+change+' '+meta.unit,
      cells:[r.edition,r.date,r.value,change,[...new Set(status)].join(' · ')||'Adjacent']
    };
  });
  render(indicator.value+' · '+meta.unit,meta.producer+' · '+area.value+' · '+year.value+' · '+meta.note+
    ' Only eligible adjacent values are connected. Differences use browser precision. See the package notices for attribution.',
    ['Edition','Date','Value','Change','Screen'],view);
}
function busy(){
  byId('results').hidden=true;
  for(const el of [mode,indicator,area,year]) el.disabled=true;
  put('feedback','Reading in this tab…');
}
function query(data){busy();worker.postMessage(data)}
const compare=byId('peer'), credits=byId('credits');
const catalog={
  GCP_FOSSIL_CO2:['Fossil CO₂','Mt CO₂','Global Carbon Project','Total fossil emissions, not per capita.'],
  PWT_POP:['Population','million people','Penn World Table','Historical population estimates.'],
  gini_disp:['Gini · disposable income','Gini points','SWIID','Disposable income. Summary estimates without uncertainty draws.'],
  gini_mkt:['Gini · market income','Gini points','SWIID','Market income. Summary estimates without uncertainty draws.']
};
for(const [gas,label] of [['CO2','CO₂'],['CH4','CH₄'],['N2O','N₂O']]){
  for(const [scenario,priority] of [['HISTCR','country reports'],['HISTTP','third-party data']]){
    catalog['PRIMAP_'+scenario+'_'+gas]=[
      'PRIMAP · '+label+' · '+scenario,'Gg '+label+'/year','PRIMAP-hist',
      scenario+' prioritises '+priority+'. National totals exclude land use, land-use change and forestry. Both scenarios fill gaps. Do not add them together.'
    ];
  }
}
const edgarSectors={
  AGRICULTURE:'Agriculture', BUILDINGS:'Buildings', FUEL_EXPLOITATION:'Fuel exploitation',
  INDUSTRIAL_COMBUSTION:'Industrial combustion', POWER_INDUSTRY:'Power industry',
  PROCESSES:'Processes', TRANSPORT:'Transport', WASTE:'Waste'
};
for(const [gas,label] of [['CH4','CH₄'],['N2O','N₂O']]){
  for(const [sector,title] of Object.entries(edgarSectors)){
    const limit=gas==='CH4'&&sector==='FUEL_EXPLOITATION'?' 21 small values verified in JRC workbooks are shown in scientific notation (SHN 1976–1980, COK 2025).':'';
    catalog['EDGAR_'+gas+'_'+sector]=[
      'EDGAR · '+label+' · '+title,'Mt CO₂e/year','EDGAR',
      'Sector emissions expressed as CO₂ equivalents (AR5). PRIMAP uses mass of the individual gas.'+limit
    ];
  }
}
Object.assign(catalog,additional,bank);
let published,request=0;
const regions=new Intl.DisplayNames(['en'],{type:'region'});
// Display ISO names where supplied, retaining the original area codes as keys.
function countries(el,codes,preferred){
  options(el,codes,preferred);
  for(const opt of el.options){
    const iso=iso2[opt.value];
    if(aggregates[opt.value]) opt.textContent=aggregates[opt.value]+' · '+opt.value;
    else if(iso) opt.textContent=regions.of(iso)+' · '+opt.value;
  }
}
async function openSeries(){
  const id=indicator.value,key=++request;
  byId('results').hidden=credits.hidden=true;
  for(const el of [area,compare,year]) el.disabled=true;
  put('feedback','Opening '+catalog[id][0]+'…');
  try{
    const raw=await import('./open/'+id+'.mjs');
    const pack=['MPD_PC_2011','PWT_RGDPNA'].includes(id)?asGrowth(raw):raw;
    if(key!==request)return;
    published=pack;
    const codes=Object.keys(pack.values);
    countries(area,codes,codes.includes(area.value)?area.value:'TUR');
    countries(compare,['None',...codes],compare.value||'DEU');
    for(const el of [area,compare,year]) el.disabled=false;
    const [label,unit,producer]=catalog[id];
    const zero=producer==='SWIID',wb=producer==='World Bank';
    if(id.endsWith('_PPP')){
      compare.value='None';
      compare.disabled=true;
    }
    const link=(caption,url)=>{const a=document.createElement('a');a.href=url;a.textContent=caption;return a};
    const summary=document.createElement('summary');
    summary.textContent=producer+' · '+(zero?'CC0 1.0':wb?'CC BY 4.0 + dataset terms':'CC BY 4.0')+' · Sources and credits';
    credits.replaceChildren(summary,'Selected, harmonised and reshaped by Koray Öner for GIRD 0.9.0. ',
      link(zero?'SWIID figures · CC0':'Source data · CC BY 4.0',zero?'https://creativecommons.org/publicdomain/zero/1.0/':'https://creativecommons.org/licenses/by/4.0/'),
      ' · ',link('GIRD selection · CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'));
    if(wb) credits.append(' · ',link('World Bank dataset terms',terms),
      ' apply in full, including mediation and possible arbitration after 45 days. Credit the World Bank and providers listed below. Require all downstream recipients to retain and pass on the same attribution obligation. No endorsement. Area and series keys standardised, flagged observations omitted.');
    if(producer==='EDGAR') credits.append(' · European Commission, Joint Research Centre. EDGAR Community GHG database. Sector series selected from the 2023–2026 reports, with standardised identifiers. IEA-EDGAR CO₂ is excluded.');
    if(producer==='PRIMAP-hist') credits.append(' · ',link('Gütschow et al. (2016)','https://doi.org/10.5194/essd-8-571-2016'),
      '. National totals from 1970. Identifiers and units standardised to gigagrams of each gas per year, not CO₂ equivalents. The licence covers only the ten archived editions below. ',
      link('Current PRIMAP terms','https://primap.org/primap-hist/'));
    if(zero) credits.append(' · ',link('Solt (2020)','https://doi.org/10.1111/ssqu.12795'),' · Historical estimates for revision research, not multiple-imputation inference.');
    for(const [edition,date,credit,url] of pack.editions){
      const line=document.createElement('p');
      line.append(link(edition,url),' · ',credit);
      credits.append(line);
    }
    if(pack.bibliography){
      credits.append(' Original papers from the Maddison source sheets, including earlier studies. Cite the applicable papers with any graph or small-country selection.');
      for(const [name,refs] of Object.entries(pack.bibliography)){
        const section=document.createElement('details'),heading=document.createElement('summary');
        heading.textContent=name;
        section.append(heading);
        for(const ref of refs){
          const line=document.createElement('p');line.textContent=ref;section.append(line);
        }
        credits.append(section);
      }
    }
    credits.hidden=false;
    if(producer==='ILOSTAT')put('feedback','© International Labour Organization 2023 · ILOSTAT · November 2023 modelled estimates. The ILO did not prepare, review or endorse this selection. The compiler is responsible for its presentation and accuracy.');
    else put('feedback',producer+' · '+codes.length+' areas · '+pack.editions.length+' editions. Select a reference year to trace revisions.');
    updateYears();
  }catch(error){
    if(key===request) put('feedback','Series unavailable. Select another indicator or reload to retry.');
  }
}
function updateYears(){
  const years=Object.keys(published.values[area.value]).reverse();
  options(year,years,year.value||'2019');
  if(compare.value===area.value)compare.value='None';
  for(const o of compare.options)o.disabled=o.value===area.value;
  showSeries();
}
function showSeries(){
  const a=area.value,b=compare.value,y=year.value;
  const other=b!=='None', [label,unit,producer,note]=catalog[indicator.value];
  if(producer==='ILOSTAT'){
    return render(label+' · through '+y+' (%)','One model edition. Changes are year to year in percentage points (pp), not revisions. Recent years may include projections.',
      ['Year',a,'Δ pp',...(other?[b,'Δ pp',a+' − '+b+' (pp)']:[])],labourRows(published.values,a,b,y,fmt));
  }
  const interval=(code,i)=>{
    const pair=published.bounds?.[code]?.[y]?.[i];
    return pair?pair.join('–'):'—';
  };
  const first=published.values[a][y],second=published.values[b]?.[y]||[];
  const diff=(v,w)=>v==null||w==null?'—':fmt(+(v-w).toPrecision(10));
  const rows=[];
  const rules=screen(published,indicator.value,y);
  const pp=indicator.value==='GEP_GDP'||published.growth;
  published.editions.forEach(([edition,date],i)=>{
    const v=first[i],w=second[i];
    if(v==null&&(!other||w==null))return;
    const join=rules.adjacent(a,i)&&first[i-1]!=null;
    const joinPeer=other&&rules.adjacent(b,i)&&second[i-1]!=null;
    const delta=join?diff(v,first[i-1]):'—',gap=rules.gap?diff(v,w):'—';
    const tag=rules.projection(i)?' · current/forecast':'';
    const tick=published.tracks?date.slice(0,7):edition;
    rows.push({
      value:v==null?null:+v,peer:other&&w!=null?+w:null,
      axis:tick.replace('EDGAR-','').replace('PRIMAP-hist-','v').replace('SWIID-','v').replace('PWT-','v').replace('GCB',''),
      join,joinPeer,
      title:edition+tag+' · '+y,big:v==null?'—':fmt(v),
      flow:other?[a+' · '+(v??'—'),b+' · '+(w??'—')]:[a+' · '+unit,'Revision · '+delta],
      detail:other&&rules.gap?a+' − '+b+' · '+gap+' '+(pp?'pp':unit):date+' · '+unit,
      cells:[edition+tag,date,v??'—',delta,...(other?[w??'—',joinPeer?diff(w,second[i-1]):'—',...(rules.gap?[gap]:[])]:[]),
        ...(published.bounds?[interval(a,i),...(other?[interval(b,i)]:[])]:[])]
    });
  });
  const explanation=published.bounds?'Best estimates with reported low–high ranges. Out-of-range estimates omitted. Missing records do not mean zero.':note;
  render(label+' · '+y+' · '+unit,explanation+(published.growth?' Differences in percentage points.':'')+' Changes use consecutive editions only. A dash means no match.'+
    (other&&!rows.some(r=>r.peer!==null&&r.value!==null)?' No common edition for these areas in '+y+'.':''),
    ['Edition','Published',a,'Δ '+a,...(other?[b,'Δ '+b,...(rules.gap?[a+' − '+b]:[])]:[]),
      ...(published.bounds?[a+' range',...(other?[b+' range']:[])]:[])],rows);
  if(published.tracks){
    byId('method').href=terms;
    put('method','World Bank terms ↗');
    byId('method').hidden=false;
  }
}
compare.onchange=showSeries;
function changeMode(){
  request++;
  credits.hidden=true;
  const open=mode.value==='open';
  compare.parentElement.hidden=!open;
  put('nameA',open?'Area':'Track · area');
  for(const el of [area,year]){el.disabled=false;el.parentElement.hidden=!(open||mode.value==='local')}
  if(open){
    put('indicatorLabel','Indicator');
    options(indicator,Object.keys(catalog).filter(id=>!bank[id]));
    for(const o of indicator.options)o.textContent=catalog[o.value][0];
    const groups=new Map();
    for(const [id,[label]] of Object.entries(bank)){
      const prefix=label.split(' · ')[0];
      if(!groups.has(prefix)){
        const group=document.createElement('optgroup');
        group.label='World Bank · '+prefix;
        indicator.append(group);
        groups.set(prefix,group);
      }
      groups.get(prefix).append(new Option(label,id));
    }
    return openSeries();
  }
  put('feedback',mode.value==='local'?'Reading local file…':'Public study · No file required');
  const local=mode.value==='local';
  for(const el of [area,year]) el.parentElement.hidden=!local;
  put('indicatorLabel',local?'Series':mode.value==='lag'?'Indicator':'Track');
  options(indicator,local?series:mode.value==='lag'?['Unemployment','Labour force participation']:['All tracks',...[...tracksByName.keys()].sort()],local?'GCP_FOSSIL_CO2':'');
  indicator.onchange();
}
indicator.onchange=()=>mode.value==='open'?openSeries():mode.value==='local'?query({id:indicator.value}):publicView();
area.onchange=()=>mode.value==='open'?updateYears():query({group:area.value});
year.onchange=()=>mode.value==='open'?showSeries():query({group:area.value,year:year.value});
mode.onchange=changeMode;
const help=feedback.textContent;
function unload(reopen=true){
  worker?.terminate();
  worker=meta=series=packageLabel=null;
  mode.querySelector('[value=local]')?.remove();
  mode.value='open';
  for(const el of [mode,indicator,area,year]) el.disabled=false;
  area.replaceChildren();year.replaceChildren();
  byId('clearFile').hidden=true;
  put('feedback',help);
  if(reopen)changeMode();else request++;
}
byId('clearFile').onclick=unload;
byId('openZip').onclick=()=>zip.click();
zip.onchange=()=>{
  const file=zip.files[0];
  if(!file) return;
  zip.value='';
  unload(false);
  function fail(message){unload(false);mode.value='lag';changeMode();put('feedback',message)}
  if(!window.Worker||!window.DecompressionStream||!crypto.subtle) return fail('Local ZIP analysis needs a recent browser over HTTPS.');
  worker=new Worker('/gird/reader.js');
  worker.onerror=()=>fail('Could not read this package in this browser.');
  worker.onmessage=({data})=>{
    if(data.error) return fail(data.error);
    if(data.series){
      series=data.series;
      packageLabel=data.label;
      mode.add(new Option('Local · '+packageLabel,'local'));
      mode.value='local';
      byId('clearFile').hidden=false;
      changeMode();
    } else if(data.meta){
      meta=data.meta;
      options(area,meta.groups,meta.groups.find(s=>s.includes(' · TUR · '))||meta.groups[0]);
      area.onchange();
    } else if(data.years){
      options(year,data.years,'2019');
      year.onchange();
    } else {
      localView(data.rows);
      for(const el of [mode,indicator,area,year]) el.disabled=false;
      put('feedback','Verified '+packageLabel+' · '+series.length+' series · In memory only');
    }
  };
  query({file});
};
byId('dashboard').hidden=false;
changeMode();
new ResizeObserver(draw).observe(chart.parentElement);
