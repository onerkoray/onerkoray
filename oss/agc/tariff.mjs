import {rates, wages, references} from "./july.mjs";

const el=id=>document.getElementById(id), label=r=>r.from+' → '+r.to;
function money(n){
 const s=Math.floor(n/24), d=Math.floor(n%24/2);
 return [s&&s+'s',(n%24||!s)&&((d||!(n%2)?d:'')+(n%2?'½':'')+'d')].filter(Boolean).join(' ');
}
for(const r of rates) el('route').add(new Option(label(r),r.route));
for(const [title,url] of references){
 const link=document.createElement('a');link.href=url;link.textContent=title;el('citations').append(link,document.createElement('br'));
}
function render(){
 const n=el('words').valueAsNumber, valid=Number.isInteger(n)&&n>=1&&n<=1000;
 el('warning').hidden=valid;el('results').hidden=!valid;if(!valid)return;
 const total=r=>r.rate*n+(r.fixed??0), max=Math.max(...rates.map(total));
 const r=rates.find(x=>x.route===el('route').value);
 el('chosen').textContent=label(r);el('price').textContent=money(total(r));
 el('math').textContent=n+' × '+money(r.rate)+(r.fixed?' + '+money(r.fixed)+' fixed':' per word');
 el('wages').replaceChildren();
 for(const w of wages){
 const box=document.createElement('div'), strong=document.createElement('strong'),note=document.createElement('small');
 strong.textContent=(total(r)*100/(24*w.shillings)).toFixed(2)+'%';note.textContent=w.basis;
 box.append(strong,w.occupation+' · '+w.shillings+'s/week',note);el('wages').append(box);
 }
 el('routes').replaceChildren();
 for(const row of rates){
 const b=document.createElement('button');b.className='line';b.setAttribute('aria-pressed',String(r===row));
 b.onclick=()=>{el('route').value=row.route;render();el('routes').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
 for(const txt of [label(row),money(row.rate),row.fixed?money(row.fixed):'—',money(total(row))]){
 const cell=document.createElement('span');cell.textContent=txt;b.append(cell)}
 const bar=document.createElement('progress');bar.max=max;bar.value=total(row);bar.setAttribute('aria-hidden','true');b.append(bar);el('routes').append(b);
 }
}
function reset(){el('route').value='UK4';el('words').value=10;render()}
el('route').onchange=el('words').oninput=render;el('reset').onclick=reset;
const root=document.documentElement;
root.dataset.theme=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
el('theme').onclick=()=>root.dataset.theme=root.dataset.theme==='light'?'dark':'light';
reset();
