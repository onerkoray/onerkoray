import {step} from './compare.mjs';
// The public examples use published study results and manifest dates only.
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
const fmt = x=>Number(x).toLocaleString('en-US',{maximumSignificantDigits:7});
const put = (id,value)=>byId(id).textContent=value;
const options = (el,list,preferred)=> {
  el.replaceChildren(...list.map(s=>new Option(s,s)));
  if(list.includes(preferred)) el.value=preferred;
};
let worker,meta,series,points=[],selection=0;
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
  const values=points.map(r=>r.value);
  let lo=Math.min(...values), hi=Math.max(...values);
  if(mode.value!=='local') lo=0;
  if(lo===hi){const pad=Math.abs(lo)*.01||1;lo-=pad;hi+=pad}
  const left=mode.value==='local'?78:38;
  const X=i=>left+(width-left-18)*(points.length===1 ? 0.5 : i/(points.length-1));
  const Y=v=>15+155*(hi-v)/(hi-lo);
  for(let i=0;i<=4;i++){
    const v=lo+(hi-lo)*i/4,y=Y(v);
    svg('line',{x1:left,x2:width-12,y1:y,y2:y,stroke:'var(--kd-line2)'});
    svg('text',{x:left-8,y:y+4,'text-anchor':'end'},Number(v.toPrecision(4)).toString());
  }
  const stride=Math.max(1,Math.ceil(points.length*67/(width-left)));
  points.forEach((r,i)=>{
    const x=X(i),y=Y(r.value);
    if(i && r.join) svg('line',{x1:X(i-1),x2:x,y1:Y(values[i-1]),y2:y,stroke:'var(--kd-accent)','stroke-width':2});
    if(i===selection) svg('line',{x1:x,x2:x,y1:9,y2:174,stroke:'var(--kd-amber)','stroke-dasharray':'3 4'});
    if(i===0||i===points.length-1||(!(i%stride)&&i<points.length-stride+1))
      svg('text',{x,y:193,'text-anchor':i===0?'start':i===points.length-1?'end':'middle'},r.axis);
  });
  points.forEach((r,i)=>{
    const dot=svg('circle',{cx:X(i),cy:Y(r.value),r:i===selection?6:3.5,fill:i===selection?'var(--kd-amber)':'var(--kd-accent)'});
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
  if(method) byId('method').href=method;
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
    const status=[r.flag,r.quality,r.projection?'Current / forecast':'',reason].filter(Boolean);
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
function changeMode(){
  const local=mode.value==='local';
  for(const el of [area,year]) el.parentElement.hidden=!local;
  put('indicatorLabel',local?'Series':mode.value==='lag'?'Indicator':'Track');
  options(indicator,local?series:mode.value==='lag'?['Unemployment','Labour force participation']:['All tracks',...[...tracksByName.keys()].sort()],local?'GCP_FOSSIL_CO2':'');
  indicator.onchange();
}
indicator.onchange=()=>mode.value==='local'?query({id:indicator.value}):publicView();
area.onchange=()=>query({group:area.value});
year.onchange=()=>query({group:area.value,year:year.value});
mode.onchange=changeMode;
const help=feedback.textContent;
function unload(){
  worker?.terminate();
  worker=meta=series=null;
  mode.querySelector('[value=local]')?.remove();
  mode.value='lag';
  for(const el of [mode,indicator,area,year]) el.disabled=false;
  area.replaceChildren();year.replaceChildren();
  byId('clearFile').hidden=true;
  put('feedback',help);
  changeMode();
}
byId('clearFile').onclick=unload;
byId('openZip').onclick=()=>zip.click();
zip.onchange=()=>{
  const file=zip.files[0];
  if(!file) return;
  zip.value='';
  unload();
  function fail(message){unload();put('feedback',message)}
  if(!window.Worker||!window.DecompressionStream||!crypto.subtle) return fail('Local ZIP analysis needs a recent browser over HTTPS.');
  worker=new Worker('/gird/reader.js');
  worker.onerror=()=>fail('Could not read this package in this browser.');
  worker.onmessage=({data})=>{
    if(data.error) return fail(data.error);
    if(data.series){
      series=data.series;
      mode.add(new Option('Local · '+(series.length===3?'IMF WEO':'Main')+' R7','local'));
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
      put('feedback','Verified R7 package · '+series.length+' series · In memory only');
    }
  };
  query({file});
};
byId('dashboard').hidden=false;
changeMode();
new ResizeObserver(draw).observe(chart.parentElement);
