// Build static figures from the same reviewed observations as the dashboard.
import assert from 'node:assert/strict';
import {esc} from '../../site-kit/kit.mjs';
import * as growth from './open/GEP_GDP.mjs';
import * as carbon from './open/GCP_FOSSIL_CO2.mjs';
import * as gini from './open/gini_disp.mjs';
import * as national from './open/PRIMAP_HISTCR_CH4.mjs';
import * as external from './open/PRIMAP_HISTTP_CH4.mjs';

const countries={TUR:'Türkiye',BRA:'Brazil',MEX:'Mexico',DEU:'Germany',USA:'United States',IND:'India',CHN:'China',ZAF:'South Africa'};
const sample=Object.keys(countries);
function get(data,edition,year,iso){
  const i=data.editions.findIndex(e=>e[0]===edition);
  const raw=data.values[iso]?.[year]?.[i];
  assert(raw!=null && String(raw).trim() && Number.isFinite(+raw),[edition,year,iso].join(' '));
  return Number(raw);
}
const num=(v,n=1)=>v.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n}).replace('-','−');
const signed=(v,n=1)=>(v>0?'+':'')+num(v,n);
function pair(data,a,b,year=2019){
  assert.equal(data.editions.findIndex(e=>e[0]===b),data.editions.findIndex(e=>e[0]===a)+1);
  return sample.filter(k=>k!=='ZAF'||data!==gini).map(k=>{
    const x=get(data,a,year,k),y=get(data,b,year,k);
    return [countries[k],x,y,+(y-x).toFixed(6)];
  }).sort((a,b)=>a[3]-b[3]);
}
const accent='var(--kd-accent)',amber='var(--kd-amber)',ink='var(--kd-text)',line='var(--kd-line2)';
const label=(x,y,s,anchor='start',color=ink)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}">${s}</text>`;
const rule=(x,y,u,v,color=line,w=1)=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${w}"/>`;
const dot=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
function story(id,title,copy,caption,height,chart,columns,rows,notes){
  return `<article id="${id}"><div><a class="label" href="#${id}">${id.replaceAll('-',' ')} ↗</a>
<h2>${title}</h2><p>${copy}</p></div>
<figure><figcaption>${caption}</figcaption>
<svg role="img" aria-label="${caption}" viewBox="0 0 530 ${height}">${chart}</svg>
<details><summary>Data and sources</summary><div class="numbers"><table aria-label="${caption}">
<thead><tr>${columns.map(c=>'<th scope="col">'+c+'</th>').join('')}</tr></thead>
<tbody>${rows.map(([name,...cells])=>'<tr><th scope="row">'+name+'</th>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody>
</table></div><p>${notes}</p></details></figure></article>`;
}

function outlook(){
  const keys=['TUR','BRA','MEX'];
  const dates=['2020-01','2020-06','2021-01','2021-06','2022-01','2022-06','2023-01','2023-06'];
  const rows=dates.map(d=>[d,...keys.map(k=>get(growth,'GEP-'+d,2020,k))]);
  const x=i=>42+54*i,y=v=>22+(4-v)*16;
  let svg=[4,0,-4,-8].map(v=>rule(42,y(v),420,y(v),v===0?ink:line)+label(34,y(v)+5,v+'%','end')).join('');
  rows.forEach(([d],i)=>{if(i%2===0)svg+=label(x(i),266,'Jan '+d.slice(2,4),'middle')});
  keys.forEach((k,j)=>{
    const color=[accent,amber,ink][j];
    const points=rows.map((r,i)=>[x(i),y(r[j+1])]);
    svg+='<polyline fill="none" stroke="'+color+'" stroke-width="3" points="'+points.join(' ')+'"/>';
    svg+=points.map(([a,b])=>dot(a,b,color)).join('')+label(430,points.at(-1)[1]+5,countries[k],'start',color);
  });
  return story('growth','Three paths through 2020',
    `In January 2020 the World Bank expected all three economies to grow. By June all three estimates were negative. By June 2023 the Bank put Türkiye’s 2020 growth at ${num(rows.at(-1)[1])}%, Brazil’s at ${num(rows.at(-1)[2])}% and Mexico’s at ${num(rows.at(-1)[3])}%. Each point describes the same year.`,
    'Real GDP growth in 2020 by publication date',280,svg,['Edition',...keys.map(k=>countries[k])],
    rows.map(([d,...v])=>[d,...v.map(a=>num(a)+'%')]),
    'The World Bank: Global Economic Prospects: World Bank GDP growth tables, January and June 2020–23. The series spans outlooks and later estimates. Publication dates alone do not identify final outcomes. <a href="https://www.worldbank.org/en/publication/global-economic-prospects">GEP</a> · <a href="https://www.worldbank.org/ext/en/legal/terms-conditions/datasets">Reuse terms</a>. Pass on the Bank and provider credit requirement.');
}

function changes(id,rows,title,copy,caption,a,b,n,notes){
  const max=Math.max(...rows.map(r=>Math.abs(r[3])));
  const svg=rule(298,6,298,rows.length*32)+rows.map(([name,,,v],i)=>{
    const y=20+i*32,end=298+v/max*143,c=v<0?amber:accent;
    return label(3,y+5,name)+rule(298,y,end,y,c,8)+dot(end,y,c)+label(526,y+5,signed(v,n),'end');
  }).join('');
  return story(id,title,copy,caption,rows.length*32+7,svg,['Economy',a,b,'Change'],
    rows.map(([k,x,y,v])=>[k,num(x,n),num(y,n),signed(v,n)]),notes+' Changes are later minus earlier, calculated before rounding.');
}

function methane(){
  const version='PRIMAP-hist-2.6.1';
  const rows=['BRA','IND'].map(k=>{
    const a=get(national,version,2019,k),b=get(external,version,2019,k);
    return [countries[k],a,b,b-a];
  });
  const svg=label(5,20,'2019 methane')+label(232,20,'Country first','middle',accent)+label(446,20,'Third party first','middle',amber)+
    rows.map(([name,a,b],i)=>{
      const y=78+i*102;
      return label(5,y+5,name)+rule(70,y,120,y)+[a,b].map((v,j)=>{
        const h=y-24+j*48,c=j?amber:accent;
        return rule(120,y,120,h)+rule(120,h,169+j*214,h)+dot(169+j*214,h,c)+label(180+j*214,h+5,num(v,0)+' Gg','start',c);
      }).join('');
    }).join('');
  return story('methane','One year, two source priorities',
    `PRIMAP-hist combines reports in two different orders. Giving third-party sources priority raises India’s 2019 methane estimate by ${num(rows[1][3],0)} Gg and Brazil’s by ${num(rows[0][3],0)} Gg. Both results come from the same release. This gap measures sensitivity to source choice.`,
    'Methane excluding land use · PRIMAP-hist 2.6.1',227,svg,['Country','HISTCR','HISTTP','TP − CR'],rows.map(([k,...v])=>[k,...v.map(x=>num(x,0))]),
    'Gg CH₄ per year. HISTCR prioritises country reporting, HISTTP third-party estimates. Both fill gaps. '+esc(national.editions.find(e=>e[0]===version)[2])+' <a href="https://doi.org/10.5281/zenodo.15016289">Data</a> · <a href="https://doi.org/10.5194/essd-8-571-2016">Method</a>.');
}

export function analysis(){
  const co=pair(carbon,'GCB2025v15','GCB2026v11'),gi=pair(gini,'SWIID-9.91','SWIID-9.92');
  const revised=co.filter(r=>r[3]>0).length;
  return `<div class="lead"><div class="label">GIRD · Selected series / R8</div>
<h1>How estimates change</h1>
<p>Four comparisons hold the reference year fixed. Follow an estimate through time, compare adjacent releases or see how a different source changes the result.</p>
<nav aria-label="Figures">${['Growth','Carbon','Inequality','Methane'].map((s,i)=>'<a href="#'+s.toLowerCase()+'">0'+(i+1)+' · '+s+'</a>').join('')}</nav></div>
${outlook()}
${changes('carbon',co,'A smaller estimate for China',
  `The 2026 Global Carbon Budget lowered China’s 2019 fossil CO₂ estimate by ${num(-co[0][3],2)} million tonnes. It raised estimates for ${revised} of the eight economies shown. The bars measure revisions to 2019, not emissions growth between 2025 and 2026.`,
  '2019 fossil CO₂ revision · million tonnes','2025 v15','2026 v11',2,
  'Andrew and Peters, Global Carbon Project, fossil CO₂ emissions dataset. <a href="https://doi.org/10.5281/zenodo.17417124">GCB2025v15</a> and <a href="https://doi.org/10.5281/zenodo.23667912">GCB2026v11</a>.')}
${changes('inequality',gi,'India’s estimate moved the most',
  `Across these seven economies, the largest shift in the 2019 disposable-income Gini was India’s, from ${num(gi.at(-1)[1])} to ${num(gi.at(-1)[2])}. SWIID reports modelled estimates. These point estimates alone cannot establish statistical significance.`,
  '2019 disposable-income Gini revision · points','9.91','9.92',1,
  'Frederick Solt, <a href="https://doi.org/10.7910/DVN/LM4OWF">Standardized World Income Inequality Database</a>, versions 9.91 and 9.92 (CC0). South Africa lacks a matching 9.91 observation.')}
${methane()}
<section class="guide"><h2>Reading the figures</h2><p>These are illustrative selections, not global rankings. GIRD pairs the same economy and year, then calculates differences from the published values. Preserve the original credits and indicate changes when reusing a figure.</p>
<nav><a href="https://doi.org/10.5281/zenodo.25162320">Öner (2026) · GIRD R8</a><a href="https://zenodo.org/records/25162320/files/GIRD-0.9.0-main-r8-NOTICES.txt?download=1">Credits and terms</a><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 · original analysis</a></nav></section>`;
}
