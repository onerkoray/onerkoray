// Build static figures from the same reviewed observations as the dashboard.
import assert from 'node:assert/strict';
import {esc} from '../../site-kit/kit.mjs';
import * as growth from './open/GEP_GDP.mjs';
import * as carbon from './open/GCP_FOSSIL_CO2.mjs';
import * as gini from './open/gini_disp.mjs';
import * as national from './open/PRIMAP_HISTCR_CH4.mjs';
import * as external from './open/PRIMAP_HISTTP_CH4.mjs';

import * as usd from './open/ICP_GDP_USD_PC.mjs';
import * as ppp from './open/ICP_GDP_PPP_PC.mjs';
import * as all from './open/ILO_UNE_RT_15.mjs';
import * as youth from './open/ILO_UNE_RT_15_24.mjs';
import * as output from './open/PWT_RGDPNA.mjs';
import * as total from './open/DT.DOD.DECT.CD.mjs';
import * as publicDebt from './open/DT.DOD.DPPG.CD.mjs';
import * as nitrous from './open/EDGAR_N2O_AGRICULTURE.mjs';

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
<h2>${title}</h2><p>${copy}</p><a class="back" href="#figures">All figures ↑</a></div>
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

const wb=' <a href="https://www.worldbank.org/ext/en/legal/terms-conditions/datasets">Dataset terms</a>. Retain the Bank and provider credits and pass this requirement on to downstream users.';
function purchasing(){
  const measure=(data,k)=>get(data,'ICP-2021-GDP',2021,k);
  const rows=sample.map(k=>[countries[k],measure(usd,k),measure(ppp,k)]).sort((a,b)=>b[1]-a[1]);
  const ordered=[...rows].sort((a,b)=>b[2]-a[2]);
  const rank=row=>ordered.indexOf(row);
  const y=i=>48+32*i;
  let chart=label(3,16,'Market rates')+label(526,16,'Purchasing power','end');
  rows.forEach((row,i)=>{
    const j=rank(row),color=j<i?accent:j>i?amber:line;
    chart+=rule(179,y(i),351,y(j),color,2)+dot(179,y(i),color)+dot(351,y(j),color)
      +label(3,y(i)+5,(i+1)+'  '+row[0])+label(526,y(j)+5,row[0]+'  '+(j+1),'end');
  });
  const tr=rows.find(r=>r[0]===countries.TUR);
  assert.deepEqual([rows.indexOf(tr),rank(tr)],[4,2]);
  return story('prices','Türkiye moves up two places',
    `At market exchange rates, Türkiye ranked fifth for GDP per person in this group. Adjusting for local prices moved it above Mexico and China to third. Both rankings use 2021 output. The adjustment changes how much that output can buy across economies.`,
    'GDP per person · rank among eight economies',291,chart,['Economy','US$','Intl $','Rank'],
    rows.map((r,i)=>[r[0],num(r[1],0),num(r[2],0),(i+1)+' → '+(rank(r)+1)]),
    'The World Bank: <a href="'+usd.editions.at(-1)[3]+'">International Comparison Program 2021</a>: ICP Global Office, World Bank. Rank 1 has the highest value. International dollars use purchasing power parities. Values are rounded after ranking.'+wb);
}

function labour(){
  const rate=(data,k)=>get(data,'ILO-UNE-2023-11@2023-12-18',2021,k);
  const rows=sample.map(k=>{
    const a=rate(all,k),b=rate(youth,k);
    return [countries[k],a,b,b-a];
  }).sort((a,b)=>b[3]-a[3]);
  const x=v=>148+v*6;
  let chart=dot(153,14,ink)+label(164,19,'Age 15+')+dot(282,14,accent)+label(293,19,'Age 15–24')+label(525,19,'Gap','end');
  for(let t=0;t<=50;t+=10)chart+=rule(x(t),34,x(t),282)+label(x(t),302,t+'%','middle');
  rows.forEach(([name,a,b,d],i)=>{
    const y=50+31*i;
    chart+=label(2,y+5,name)+rule(x(a),y,x(b),y,accent,2)+dot(x(a),y,ink)+dot(x(b),y,accent)+label(525,y+5,signed(d),'end');
  });
  const [name,a,b,d]=rows[0];
  assert.equal(name,'South Africa');
  return story('jobs',name+' has the widest gap',
    `In 2021, ${num(b)}% of South Africa’s labour force aged 15–24 was unemployed, ${num(d)} percentage points above the rate for ages 15 and over. Young people are included in the wider group. Both rates use the same model release.`,
    'Unemployment rates · gap in percentage points',316,chart,['Economy','15+ (%)','15–24 (%)','Gap (pp)'],
    rows.map(([k,x,y,v])=>[k,num(x,2),num(y,3),signed(v,3)]),
    '© International Labour Organization 2023. <a href="https://ilostat.ilo.org/data/">ILOSTAT</a>, November 2023 modelled estimates via DBnomics (CEPREMAP). The denominator is the labour force in each age group. GIRD calculated the gaps. The ILO did not prepare or approve this analysis.');
}

function history(){
  const years=[2015,2016,2017,2018,2019];
  const annual=(edition,k,y)=>100*(get(output,edition,y,k)/get(output,edition,y-1,k)-1);
  const data=sample.flatMap(k=>years.map(y=>{
    const a=annual('PWT-10.01',k,y),b=annual('PWT-11.0',k,y);
    return [countries[k],y,a,b,b-a];
  }));
  const peak=data.reduce((a,b)=>Math.abs(a[4])>Math.abs(b[4])?a:b);
  const x=j=>165+80*j;
  let chart=years.map((y,j)=>label(x(j),17,y,'middle')).join('');
  data.forEach(([name,year,,,delta],i)=>{
    const j=years.indexOf(year),y=44+34*Math.floor(i/years.length);
    if(j===0)chart+=label(2,y+5,name);
    const rounded=Math.abs(delta)<0.005?'0.00':signed(delta,2);
    const color=rounded==='0.00'?line:delta<0?amber:accent;
    chart+='<rect x="'+(x(j)-38)+'" y="'+(y-16)+'" width="76" height="31" rx="3" fill="'+color+'" fill-opacity="'+(0.08+0.26*Math.sqrt(Math.abs(delta/peak[4])))+'"/>'+label(x(j),y+5,rounded,'middle');
  });
  assert.deepEqual(peak.slice(0,2),['China',2018]);
  return story('output','China’s 2018 growth was revised upward',
    `Penn World Table 10.01 puts China’s 2018 real GDP growth at ${num(peak[2],2)}%. Version 11.0 puts it at ${num(peak[3],2)}%. That ${num(peak[4],2)} percentage point revision is the largest absolute change across these 40 comparisons.`,
    'Real GDP growth · revision in percentage points',304,chart,['Economy','Year','10.01 (%)','11.0 (%)','Δ (pp)'],
    data.map(([k,y,a,b,d])=>[k,y,num(a,2),num(b,2),Math.abs(d)<0.005?'0.00':signed(d,2)]),
    'Groningen Growth and Development Centre, Penn World Table 10.01 and 11.0. <a href="https://doi.org/10.1257/aer.20130954">Feenstra, Inklaar and Timmer (2015)</a>. Calculate annual growth in real GDP at constant national prices within each edition, then subtract the older rate. Darker shading marks larger absolute revisions. Rounded zeros can conceal small changes.');
}

function debt(){
  const stock=(data,k)=>get(data,'IDS-2026-11',2021,k);
  const rows=['TUR','BRA','MEX','IND','CHN','ZAF'].map(k=>{
    const a=stock(total,k),b=stock(publicDebt,k);
    assert(b>=0 && b<=a && a>0);
    return [countries[k],a,b,100*b/a];
  }).sort((a,b)=>b[3]-a[3]);
  let chart='';
  rows.forEach(([name,,,v],i)=>{
    const y=20+i*36;
    chart+=label(2,y+5,name)+rule(140,y,448,y,line,12)+rule(140,y,140+v*3.08,y,accent,12)+label(525,y+5,num(v)+'%','end');
  });
  assert.deepEqual([rows[0][0],rows.at(-1)[0]],['South Africa','China']);
  return story('debt','The public share of external debt',
    `Public and publicly guaranteed long-term debt accounted for ${num(rows[0][3])}% of South Africa’s external debt in 2021, compared with ${num(rows.at(-1)[3])}% in China. This share describes the mix of borrowers and guarantees. It cannot measure repayment risk on its own.`,
    'Public and publicly guaranteed share · 2021',222,chart,['Economy','Total ($bn)','PPG ($bn)','Share'],
    rows.map(([k,a,b,d])=>[k,num(a/1000,2),num(b/1000,2),num(d)+'%']),
    'The World Bank: <a href="'+total.editions.at(-1)[3]+'">International Debt Statistics</a>: Debtor Reporting System, November 2026. Divide DT.DOD.DPPG.CD by DT.DOD.DECT.CD in current US dollars. The remainder includes short-term debt and other categories.'+wb);
}

function agriculture(){
  const rows=[2023,2024,2025,2026].map(y=>{
    const value=k=>get(nitrous,'EDGAR-'+y,2021,k);
    return [y,value('BRA'),value('USA'),value('BRA')-value('USA')];
  });
  const x=i=>54+121*i,y=v=>24+24*(142-v);
  let chart=[134,136,138,140,142].map(t=>label(43,y(t)+5,t,'end')+rule(54,y(t),417,y(t))).join('');
  rows.forEach(([year],i)=>{
    chart+=label(x(i),246,year,'middle');
    for(const [j,c,name] of [[1,accent,'Brazil'],[2,amber,'US']]){
      if(i)chart+=rule(x(i-1),y(rows[i-1][j]),x(i),y(rows[i][j]),c,3);
      chart+=dot(x(i),y(rows[i][j]),c);
      if(i===3)chart+=label(432,y(rows[i][j])+5,name,'start',c);
    }
  });
  assert.deepEqual(rows.map(r=>Math.sign(r[3])),[-1,1,1,1]);
  return story('farming','Brazil and the US switch places',
    `EDGAR’s 2023 release put US agricultural nitrous oxide emissions ${num(-rows[0][3],2)} million tonnes of CO₂ equivalent above Brazil’s for 2021. The 2024 release reversed that order. Brazil remained higher in the next two editions.`,
    '2021 agricultural N₂O · Mt CO₂e by edition',261,chart,['Edition','Brazil','US','Brazil − US'],
    rows.map(([yr,a,b,v])=>[yr,num(a,2),num(b,2),signed(v,2)]),
    '© European Union 2023–2026. European Commission Joint Research Centre, EDGAR Community GHG database. Crippa et al., GHG emissions of all world countries. AR5 weights convert N₂O to CO₂ equivalents. '+nitrous.editions.map(e=>'<a href="'+e[3]+'">'+e[0]+'</a>').join(' · '));
}

export function analysis(){
  const co=pair(carbon,'GCB2025v15','GCB2026v11'),gi=pair(gini,'SWIID-9.91','SWIID-9.92');
  const revised=co.filter(r=>r[3]>0).length;
  return `<div class="lead"><div class="label">GIRD · Selected series / R8</div>
<h1>How estimates change</h1>
<p>Nine visual studies of economic and environmental indicators. Compare successive estimates, trace changes in rankings and explore how measurement choices affect the results.</p>
<nav id="figures" aria-label="Figures">${['Growth','Carbon','Inequality','Methane','Prices','Jobs','Output','Debt','Farming'].map((s,i)=>'<a href="#'+s.toLowerCase()+'">0'+(i+1)+' · '+s+'</a>').join('')}</nav></div>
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
${purchasing()}
${labour()}
${history()}
${debt()}
${agriculture()}
<section class="guide"><h2>Reading the figures</h2><p>These are illustrative selections, not global rankings. Each table identifies the comparison basis. Differences and ranks use unrounded inputs. Changes in published estimates can reflect methods or data coverage. Preserve the original credits and indicate changes when reusing a figure.</p>
<nav><a href="https://doi.org/10.5281/zenodo.25162320">Öner (2026) · GIRD R8</a><a href="https://zenodo.org/records/25162320/files/GIRD-0.9.0-main-r8-NOTICES.txt?download=1">Credits and terms</a><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 · original analysis</a></nav></section>`;
}
