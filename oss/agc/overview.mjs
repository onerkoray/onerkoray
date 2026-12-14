import {rates,wages} from "./july.mjs";
import {cost,capacity,share,money,nameOf} from "./economics.mjs";

const el = id=>document.getElementById(id);
const groups = document.querySelectorAll("[data-group]");
const list = id=>rates.filter(r=>r.route.startsWith(id));
let selected = rates.find(r=>r.route==="UK4");
const group = ()=>selected.route.slice(0,2);

function inspect(r) {
  selected=r;
  for(const b of el("diagram").querySelectorAll("button")) {
    b.setAttribute("aria-pressed",String(b.dataset.key===r.route));
  }
  for(const path of el("diagram").querySelectorAll("path"))path.classList.toggle("active",path.dataset.key===r.route);
  el("pair").textContent=nameOf(r);
  el("amount").textContent=money(cost(r,10));
  el("equation").textContent="10 × "+money(r.rate)+(r.fixed?" + "+money(r.fixed)+" fixed":" per word");
  el("shares").replaceChildren();
  for(const w of wages){
    const p=document.createElement("p");
    const v=document.createElement("b");
    v.textContent=share(r,10,w);
    p.append(w.occupation+" · "+w.shillings+"s",v);
    el("shares").append(p);
  }
  el("compare").href="/tariffs?route="+r.route;
}

function draw(){
  for(const b of groups)b.setAttribute("aria-pressed",String(b.dataset.group===group()));
  const rows=list(group());
  const origins=[...new Set(rows.map(r=>r.from))];
  const diagram=el("diagram");
  diagram.replaceChildren();
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 200 350");
  svg.setAttribute("preserveAspectRatio","none");
  svg.setAttribute("aria-hidden","true");
  diagram.append(svg);
  for(const [i,r] of rows.entries()){
    const y=i*50+25;
    const start=group()==="UK"?175:rows.findIndex(x=>x.from===r.from)*50+25;
    const b=document.createElement("button");
    b.dataset.key=r.route;
    b.setAttribute("aria-label",nameOf(r)+", "+money(r.rate)+" per word");
    const show=origins.length===1?i===3:rows.findIndex(x=>x.from===r.from)===i;
    b.innerHTML='<span>'+(show?r.from:"")+'</span><span>'+r.to+'</span><b>'+money(r.rate)+'</b>';
    const path=document.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("d","M3 "+start+" C84 "+start+" 116 "+y+" 197 "+y);
    path.dataset.key=r.route;
    svg.append(path);
    b.onclick=()=>inspect(r);
    diagram.append(b);
  }
  inspect(selected);
  rank();
}
function rank(){
  const w=wages[el("pay").selectedIndex];
  const rows=list(group()).sort((a,b)=>capacity(b,w)-capacity(a,w));
  const best=capacity(rows[0],w);
  el("basis").textContent=w.occupation+" · "+w.shillings+" shillings. "+w.basis+" These are illustrative budgets.";
  el("capacity").replaceChildren();
  for(const r of rows){
    const a=document.createElement("a");
    a.href="/tariffs?route="+r.route;
    const bar=document.createElement("progress");
    bar.value=capacity(r,w);bar.max=best;
    bar.setAttribute("aria-hidden","true");
    const n=document.createElement("b");
    n.textContent=capacity(r,w)+" words";
    a.append(nameOf(r),bar,n);
    el("capacity").append(a);
  }
}
for(const [i,w] of wages.entries()) el("pay").add(new Option(w.occupation+" · "+w.shillings+"s",i));
el("pay").onchange=rank;
for(const b of groups)b.onclick=()=>{
  if(b.dataset.group===group())return;
  selected=list(b.dataset.group)[0];
  draw();
};
draw();
