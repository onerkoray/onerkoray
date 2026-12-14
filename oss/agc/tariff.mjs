import {rates,wages,references} from "./july.mjs";
import {cost,nameOf,money,share} from "./economics.mjs";
const el=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const lookup=key=>rates.find(r=>r.route===key);
const selectors=[el("route"),el("other")];
for(const select of selectors)for(const r of rates)select.add(new Option(nameOf(r),r.route));
for(const [text,url] of references){
  const link=document.createElement("a");
  link.href=url;
  link.textContent=text;
  el("citations").append(link,document.createElement("br"));
}
function quote(r,n){
  const card=document.createElement("div");
  card.innerHTML=`<h2>${nameOf(r)}</h2><strong>${money(cost(r,n))}</strong>
    <small>${n} × ${money(r.rate)}${r.fixed?" + "+money(r.fixed)+" fixed":" per word"}</small>`+
    wages.map(w=>`<p>${w.occupation} <b>${share(r,n,w)}</b></p>`).join("");
  return card;
}
function curve(a,b,n){
  const end=Math.max(n,20);
  const max=Math.max(cost(a,end),cost(b,end));
  const x=i=>52+478*(i-1)/(end-1);
  const y=v=>170-146*v/max;
  const svg=el("curve");
  svg.innerHTML=[0,.5,1].map(k=>`<path d="M52 ${y(max*k)}H530" stroke="var(--kd-line2)"/>
    <text x="45" y="${y(max*k)+4}" text-anchor="end">${(max*k/24).toFixed(1)}</text>`).join("")+
    [1,Math.round(end/2),end].map(i=>`<text x="${x(i)}" y="190" text-anchor="middle">${i}</text>`).join("")+
    `<path d="M${x(n)} 16V170" stroke="var(--kd-muted)" stroke-dasharray="3 4"/>`+
    [a,b].map((r,i)=>`<g stroke="var(--kd-${i?"amber":"accent"})" fill="var(--kd-bg)" stroke-width="2.5">
      <path d="M52 ${y(cost(r,1))} L530 ${y(cost(r,end))}" ${i?'stroke-dasharray="6 4"':""}/>
      <circle cx="${x(n)}" cy="${y(cost(r,n))}" r="${i?3:5}"/></g>`).join("");
  svg.setAttribute("aria-label",[a,b].map(r=>nameOf(r)+" at "+end+" words costs "+money(cost(r,end))).join(". "));
}
function visible(n){
  const group=el("filter").value;
  const rows=rates.filter(r=>r.route.startsWith(group));
  const dir=Number(el("sort").value);
  return dir?rows.sort((a,b)=>dir*(cost(a,n)-cost(b,n))):rows;
}
function table(n){
  const rows=visible(n);
  const max=Math.max(...rows.map(r=>cost(r,n)));
  el("routes").replaceChildren();
  for(const r of rows){
    const b=document.createElement("button");
    b.className="line";
    b.setAttribute("aria-pressed",String(r.route===el("route").value));
    b.onclick=()=>{
      el("route").value=r.route;
      render();
      el("routes").querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    for(const txt of [nameOf(r),money(r.rate),r.fixed?money(r.fixed):"—",money(cost(r,n))]){
      const cell=document.createElement("span");
      cell.textContent=txt;
      b.append(cell);
    }
    const bar=document.createElement("progress");
    bar.max=max;bar.value=cost(r,n);bar.setAttribute("aria-hidden","true");
    b.append(bar);el("routes").append(b);
  }
}
function render(){
  const n=el("words").valueAsNumber;
  const valid=Number.isInteger(n)&&n>=1&&n<=1000;
  el("warning").hidden=valid;
  el("results").hidden=!valid;
  if(!valid)return;
  const a=lookup(el("route").value),b=lookup(el("other").value);
  el("quotes").replaceChildren(quote(a,n),quote(b,n));
  const d=cost(a,n)-cost(b,n);
  el("difference").textContent=d===0?"Both routes cost the same.":nameOf(d>0?a:b)+" costs "+money(Math.abs(d))+" more for "+n+(n===1?" word.":" words.");
  curve(a,b,n);table(n);
  el("permalink").href="/tariffs?"+new URLSearchParams({route:a.route,other:b.route,words:n});
}
el("csv").onclick=()=>{
  const n=el("words").valueAsNumber;
  const rows=visible(n).map(r=>[r.from,r.to,n,r.rate,r.fixed??"",cost(r,n),...wages.map(w=>share(r,n,w)),...references.map(ref=>ref[1]),"Contains Parliamentary information licensed under the Open Parliament Licence v3.0","https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/",r.route.startsWith("UK")?"Per word inferred from question":"Per word stated"].join(","));
  const header="origin,destination,words,halfpence_per_word,fixed_halfpence_if_stated,total_halfpence,share_of_28s,share_of_21s,tariff_source,wage_28s_source,wage_21s_source,credit,licence,unit_basis";
  const url=URL.createObjectURL(new Blob([[header,...rows].join("\r\n")],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download="agc-1912-"+n+"-words.csv";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
function init(p){
  el("route").value=lookup(p.get("route"))?.route??"UK4";
  el("other").value=lookup(p.get("other"))?.route??(el("route").value==="WI3"?"UK4":"WI3");
  el("words").value=p.get("words")??10;
  el("sort").selectedIndex=el("filter").selectedIndex=0;
  render();
}
for(const s of [...selectors,el("filter"),el("sort")])s.onchange=render;
el("words").oninput=render;
el("reset").onclick=()=>init(new URLSearchParams());
init(params);
document.querySelector(".controls").removeAttribute("inert");
