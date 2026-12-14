import {openArchive,changes} from "./archive.mjs";
import {land} from "./coast.mjs";
import {rates,references} from "./july.mjs";
const el=id=>document.getElementById(id);
const fmt=n=>n==null?"—":n.toLocaleString("en-US",{maximumFractionDigits:2});
const sum=(rows,f)=>rows.reduce((s,r)=>s+f(r),0);
const colors=["var(--kd-accent)","var(--kd-amber)","var(--kd-muted)"];
const txt=(tag,text)=>{const t=document.createElement(tag);t.textContent=text;return t};
let data=null,mode="history",entries=[],action;
const views=[...document.querySelectorAll("[data-view]")];

function table(title,cols,rows,select,active){
  entries=rows;action=select;
  el("title").textContent=title;
  const tr=document.createElement("tr");
  for(const c of cols)tr.append(txt("th",c));
  document.querySelector("thead").replaceChildren(tr);
  for(const [i,r] of rows.entries())r.active=i===active;
  filter();
}
function filter(){
  const q=el("search").value.toLowerCase().trim();
  const body=document.querySelector("tbody");
  body.replaceChildren();
  let n=0;
  entries.forEach((row,i)=>{
    if(!row.join(" ").toLowerCase().includes(q))return;
    const tr=document.createElement("tr");
    if(row.active)tr.className="active";
    row.forEach((text,j)=>{
      const cell=txt("td",text);
      if(j===0&&action){
        const b=txt("button",text);
        b.onclick=()=>{action(i);el("controls").scrollIntoView({block:"start"});};
        cell.replaceChildren(b);
      }
      tr.append(cell);
    });
    body.append(tr);n++;
  });
  el("count").textContent=n+" of "+entries.length;
}
el("search").oninput=filter;
function control(title,options,value,fn){
  const label=txt("label",title),s=document.createElement("select");
  for(const o of options)s.add(Array.isArray(o)?new Option(o[1],o[0]):new Option(o,o));
  s.value=value;s.onchange=()=>{el("search").value="";fn(s.value);};
  label.append(s);el("controls").append(label);
  return s;
}
function summary(title,value,body,items=[],link){
  const box=el("insight"),dl=document.createElement("dl");
  box.replaceChildren(txt("h2",title),txt("strong",value),txt("p",body));
  for(const [label,num] of items){
    const line=document.createElement("div");
    line.append(txt("dt",label),txt("dd",num));dl.append(line);
  }
  if(items.length)box.append(dl);
  if(link){const a=txt("a",link[0]+" ↗");a.href=link[1];box.append(a);}
}
function frame(title,range,key,caption){
  el("heading").textContent=title;el("range").textContent=range;
  el("key").replaceChildren(...key.map(k=>txt("span",k)));
  el("caption").textContent=caption;
}
const xy=(lon,lat)=>[540+3*lon,270-3*lat];
function map(lines){
  el("chart").replaceChildren();el("map").removeAttribute("hidden");
  const grid=Array.from({length:11},(_,i)=>"M"+(90+i*90)+" 0v540").join("")+"M0 90h1080M0 180h1080M0 270h1080M0 360h1080M0 450h1080";
  const arcs=lines.filter(r=>[r.lon_a,r.lat_a,r.lon_b,r.lat_b].every(x=>x!==""&&Number.isFinite(+x))).map(r=>{
    const [x,y]=xy(+r.lon_a,+r.lat_a),[u,v]=xy(+r.lon_b,+r.lat_b);
    const color=colors[r.color??0];
    const mid=(y+v)/2-Math.min(90,Math.hypot(x-u,y-v)*.23);
    const size=r.focus?5:lines.length>50?2.7:4;
    return `<g stroke="${color}" opacity="${r.focus?1:.78}" fill="${color}">
      <path d="M${x} ${y} Q${(x+u)/2} ${mid} ${u} ${v}" fill="none" stroke-width="${r.focus?4:1.8}"/>
      <circle cx="${x}" cy="${y}" r="${size}"/><circle cx="${u}" cy="${v}" r="${size}"/></g>`;
  });
  el("map").innerHTML=`<path d="${grid}" stroke="var(--kd-line2)" fill="none"/><path class="land" d="${land}"/>`+arcs.join("");
  if(mode==="history"){
    const labels=[
      [545,98,"Europe"],[187,177,"North America"],[770,141,"Asia"],
      [593,271,"Africa"],[330,334,"South America"],[941,360,"Australia"]
    ];
    for(const [x,y,text] of labels){
      const t=document.createElementNS("http://www.w3.org/2000/svg","text");
      t.setAttribute("x",x);t.setAttribute("y",y);t.setAttribute("text-anchor","middle");
      t.setAttribute("fill","var(--kd-muted)");t.setAttribute("font-size",18);
      t.textContent=text;el("map").append(t);
    }
  }
  return arcs.length;
}
function chart(series,yrs,format){
  el("map").setAttribute("hidden","");
  const max=Math.max(1,...series.flat().filter(Number.isFinite));
  const x=k=>94+655*(yrs[k]-yrs[0])/(yrs.at(-1)-yrs[0]);
  const y=v=>299-255*v/max;
  let plot="";
  for(let i=0;i<=4;i++){
    const v=max*i/4;
    plot+=`<path d="M94 ${y(v)}H750" stroke="var(--kd-line2)"/><text x="84" y="${y(v)+5}" text-anchor="end">${format(v)}</text>`;
  }
  yrs.forEach((yr,i)=>{
    if(yrs.length<=6||i%10===0&&i<yrs.length-6||i===yrs.length-1)
      plot+=`<text x="${x(i)}" y="329" text-anchor="middle">${yr}</text>`;
  });
  series.forEach((values,k)=>{
    values.forEach((v,i)=>{
      if(v==null)return;
      if(values[i-1]!=null)plot+=`<line x1="${x(i-1)}" y1="${y(values[i-1])}" x2="${x(i)}" y2="${y(v)}" stroke="${colors[k]}" stroke-width="3"/>`;
      plot+=`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${colors[k]}"><title>${yrs[i]} · ${fmt(v)}</title></circle>`;
    });
  });
  el("chart").innerHTML=`<svg viewBox="0 0 790 355" role="img" aria-labelledby="heading" fill="var(--kd-muted)" font-size="15">${plot}</svg>`;
}

const itu="https://www.itu.int/en/history/pages/ITUsHistory.aspx";
const au="https://www.nma.gov.au/defining-moments/resources/overland-telegraph";
const nz="https://nzhistory.govt.nz/war/first-world-war-postal-service/1914";
const ca="https://parks.canada.ca/culture/spm-whs/indicative-tentative/heartscontent";
const island={Antigua:[-61.8,17.1],Barbados:[-59.5,13.2],Jamaica:[-77.3,18.1],Martinique:[-61,14.6],"St Lucia":[-61,13.9],"St Thomas":[-64.9,18.3],Trinidad:[-61.3,10.5]};
const events=[
 [1850,"English Channel","Britain → France","A submarine wire crosses the Channel. Regular service follows in 1851.","ITU",itu,[[1.3,51.1,1.8,51]]],
 [1858,"First Atlantic cable","Ireland → Newfoundland","An early Atlantic crossing carries messages, then fails within weeks.","Library of Congress","https://tile.loc.gov/storage-services/public/gdcmassbookdig/telegraphictales00john/telegraphictales00john.pdf#page=108",[[-10,51.9,-53.9,47.9]]],
 [1866,"A lasting Atlantic link","Valentia → Heart’s Content","A sustained link opens across the North Atlantic, eight years after the first attempt shown here.","Parks Canada",ca,[[-10,51.9,-53.4,47.9]]],
 [1871,"Australia connects to Asia","Java → Darwin","A submarine link reaches Darwin from Java, connecting northern Australia to a wider telegraph system.","National Museum of Australia",au,[[114,-8,130.8,-12.5]]],
 [1872,"Across Australia","Darwin → Adelaide","An overland line completes the connection from the north coast to Adelaide in August.","National Museum of Australia",au,[[130.8,-12.5,138.6,-34.9]]],
 [1902,"Across the Pacific","Australia → Fiji → Canada","A Pacific link via Fiji provides another connection to Canada. A branch also serves New Zealand.","NZ History",nz,[[153,-27,178,-18],[178,-18,180,-14],[-180,-14,-123,49]]],
 [1912,"West Indies tariffs","United Kingdom → Caribbean","A parliamentary answer lists charges on UK and inter-island routes. Compare a ten-word message with a weekly wage.","Hansard",references[0][1],rates.filter(r=>r.route.startsWith("UK")).map(r=>[-2,52,...island[r.to]])]
];
function historyView(){
  const years=document.createElement("div");years.className="years";
  el("controls").append(years);
  const draw=i=>{
    const [year,title,pair,note,source,url]=events[i];
    [...years.children].forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    const prev=events.slice(0,i+1).flatMap((e,k)=>e[6].map(([lon_a,lat_a,lon_b,lat_b])=>({lon_a,lat_a,lon_b,lat_b,focus:k===i,color:k===i?1:0})));
    map(prev);
    frame("Selected connections","1850 – "+year,["Earlier events","Selected event"],"A schematic chronology. Earlier lines remain for context, even if service ended. The 1912 view highlights seven UK tariff pairs.");
    summary(title,year,note,[["Connection",pair]],["Source · "+source,url]);
    if(year===1912){const a=txt("a","Compare 1912 prices →");a.href="/tariffs";el("insight").append(a);}
    table("Chronology",["Year","Event","Connection","Source"],events.map(e=>[e[0],e[1],e[2],e[4]]),draw,i);
  };
  events.forEach(([year],i)=>{const b=txt("button",year);b.onclick=()=>draw(i);years.append(b);});
  draw(5);
}
function world(){
  const all=data.world_lines;
  const region=control("Corridor",["All",...new Set(all.map(r=>r.corridor))],"All",draw);
  const end=control("Laid through",Array.from({length:26},(_,i)=>1866+i),1891,draw);
  const level=control("Show",["Corridor summary","Individual cables"],"Corridor summary",draw);
  function draw(){
    const rows=all.filter(r=>(region.value==="All"||r.corridor===region.value)&&+r.laid<=+end.value);
    const total=sum(rows,r=>+r.length_milli)/1000;
    const lines=rows.map(r=>({...r,color:r.precision_a==="locality"&&r.precision_b==="locality"?0:1}));
    map(lines);
    frame("World inventory · 1892","Laid through "+end.value,["Two localities","Area or proxy"],"Selected HO103 entries present in 1892, filtered by laying year. This is a retrospective sample, not a count of every cable in operation in the selected year.");
    summary(region.value==="All"?"All corridors":region.value,fmt(rows.length)+" records","Printed lengths in this selection total "+fmt(total)+" nautical miles.",[["Corridors",new Set(rows.map(r=>r.corridor)).size],["Approximate pairs",lines.filter(r=>r.color).length],["Source","HO103 · 1892"]]);
    if(level.selectedIndex===0){
      const corridors=[...new Set(rows.map(r=>r.corridor))].map(k=>{
        const part=rows.filter(r=>r.corridor===k);
        const miles=sum(part,r=>+r.length_milli)/1000;
        return [k,part.length,miles,fmt(miles/part.length),total?fmt(100*miles/total)+"%":"—"];
      }).sort((a,b)=>b[2]-a[2]);
      table("Corridors · select a name for details",["Corridor","Records","Nautical miles","Mean length (nmi)","Share of selection"],
        corridors.map(([k,n,m,...tail])=>[k,n,fmt(m),...tail]),i=>{
          region.value=corridors[i][0];level.selectedIndex=1;el("search").value="";draw();
        });
      return;
    }
    table("Cable inventory",["Corridor","Laid","From","To","Nautical miles","Page"],rows.map(r=>[r.corridor,r.laid,r.a,r.b,(+r.length_milli/1000).toFixed(3),r.pdf_page]));
  }
  draw();
}
function network(){
  const years=[1892,1894,1897];
  const a=control("Edition A",years,1892,draw),b=control("Edition B",years,1897,draw);
  const f=control("Pairs",["All","B only","A only","Both"],"All",draw);
  function draw(){
    const pairs=changes(data.geo_edges,+a.value,+b.value);
    const states=["B only","A only","Both"];
    const shown=pairs.filter(r=>f.value==="All"||r.state===f.value);
    const mapped=map(shown.map(r=>({...r,color:states.indexOf(r.state)})));
    frame("Sampled endpoint pairs",a.value+" → "+b.value,states,"Pairs are matched by unordered printed endpoint names. A difference between samples does not establish a construction or closure date. Unlocated pairs remain in the table.");
    summary("Mapped pairs",mapped+" / "+shown.length,"Counts below cover the full comparison before filtering.",states.map(s=>[s,pairs.filter(r=>r.state===s).length]));
    table("Edition comparison",["From","To","Recorded in","Location quality"],shown.map(r=>[r.a,r.b,r.state,r.spatial_class]));
  }
  draw();
}

function traffic(){
  const raw=data.annual_panel;
  const labels=new Map(raw.filter(r=>r.domestic!=="").map(r=>[r.unit,r.label]));
  const units=[...labels].sort((a,b)=>a[1].localeCompare(b[1]));
  const a=control("Reporting unit A",units,"tr",draw),b=control("Reporting unit B",units,"at",draw);
  const years=Array.from({length:45},(_,i)=>1870+i);
  const start=control("From",years,1870,draw),end=control("Through",years,1914,draw);
  function draw(){
    if(+start.value>=+end.value){
      if(+start.value===1914)start.value=1913;
      end.value=+start.value+1;
    }
    const yrs=years.filter(y=>y>=+start.value&&y<=+end.value);
    const names=[labels.get(a.value),labels.get(b.value)];
    const series=[a,b].map(s=>yrs.map(y=>{
      const r=raw.find(x=>x.unit===s.value&&+x.reference===y);
      return r?.domestic?+r.domestic:null;
    }));
    frame("Domestic telegrams",start.value+" – "+end.value,names,"Reference years. A gap means the annual panel has no resolved figure. Reporting units and historical boundaries can change. Counts are not per capita.");
    chart(series,yrs,v=>new Intl.NumberFormat("en",{notation:"compact"}).format(v));
    const [x,y]=series;
    const shared=yrs.map((_,i)=>i).filter(i=>x[i]!=null&&y[i]!=null);
    const first=shared[0],last=shared.at(-1);
    const change=s=>shared.length<2||!s[first]?"—":fmt(100*(s[last]/s[first]-1))+"%";
    summary("Years with both counts",shared.length+" / "+yrs.length,shared.length<2?"Not enough overlapping years for a change.":"Change between the first and last common years, "+yrs[first]+" and "+yrs[last]+".",[[names[0],change(x)],[names[1],change(y)]]);
    const num=v=>v==null?"—":fmt(v);
    table("Annual series",["Year","A · "+names[0],"B · "+names[1],"A minus B"],yrs.map((yr,i)=>[yr,num(x[i]),num(y[i]),x[i]==null||y[i]==null?"—":num(x[i]-y[i])]));
  }
  draw();
}
function sector(){
  const rows=data.atlas_series;
  const yrs=[...new Set(rows.map(r=>+r.edition))];
  const select=control("Reported sector",["state","private"],"state",draw);
  function draw(){
    const s=rows.filter(r=>r.sector===select.value);
    const last=s.at(-1);
    frame("Share of recorded cables","1892 – 1903",["Count (%)","Length (%)"],"The Bureau’s categories describe reporting arrangements. They need not establish legal ownership. Both 1901 and 1903 come from the December 1903 issue.");
    chart([s.map(r=>+r.count_pct),s.map(r=>+r.length_pct)],yrs,v=>Math.round(v)+"%");
    summary("1903 · "+select.value,fmt(+last.count_pct)+"%","Share by count, compared with "+fmt(+last.length_pct)+"% by length.",[["Cable count",fmt(+last.cables)],["Length",fmt(+last.length_mm/1e6)+" km"]]);
    table("Five inventories",["Year","Cables","Length (km)","Count share","Length share","Issue","Page"],s.map(r=>[r.edition,fmt(+r.cables),fmt(+r.length_mm/1e6),fmt(+r.count_pct)+"%",fmt(+r.length_pct)+"%",r.issue_month,r.pdf_page]));
  }
  draw();
}
function show(view){
  mode=view;
  el("controls").replaceChildren();
  el("search").value="";
  for(const b of views){
    b.disabled=b.dataset.view!=="history"&&!data;
    b.setAttribute("aria-pressed",String(view===b.dataset.view));
  }
  el("guide").hidden=!!data;
  el("clear").hidden=!data;
  ({history:historyView,world,network,traffic,sector})[mode]();
}
for(const b of views)b.onclick=()=>show(b.dataset.view);
function loaded(value){
  data=value;el("message").textContent="AGC 0.12.1 · local session";
  show("world");
}
el("zip").onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.disabled=true;
  el("message").textContent="Checking archive…";
  try{loaded(await openArchive(file));}
  catch{el("message").textContent="Use the original AGC 0.12.1 ZIP. Check failed.";}
  finally{e.target.value="";e.target.disabled=false;}
};
el("clear").onclick=()=>{
  data=null;
  el("message").textContent="Archive closed";
  show("history");
};
show("history");
