const $ = sel => document.querySelector(sel);
const theme = $('#theme'), input = $('input'), aside = $('aside');
const system = matchMedia('(prefers-color-scheme: dark)');
const narrow = matchMedia('(max-width: 800px)');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const glider = $('.glide');
let choice;
try { choice = localStorage.getItem('theme'); } catch {}
function paint(){
  const value = choice || (system.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = value;
  theme.title = 'Switch to ' + (value === 'dark' ? 'light' : 'dark') + ' mode';
  theme.setAttribute('aria-label',theme.title);
}
paint();
system.onchange = paint;
theme.onclick = () => {
  choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme',choice); } catch {}
  paint();
};
const sections = [...document.querySelectorAll('section')];
const filters = [...document.querySelectorAll('[data-id]')];
let group = 'All', selected;

// Search terms are marked in the list as they are typed. The original strings are kept.
const labels = sections.map(section=>{
  const span = section.querySelector('.item > span:not(.chev)');
  const name = document.createElement('span');
  name.className = 'nm';
  name.textContent = span.firstChild.textContent;
  span.firstChild.replaceWith(name);
  const line = span.querySelector('small');
  return [[name, name.textContent], [line, line.textContent]];
});
function mark(el, text, terms){
  const words = terms.filter(Boolean).map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  el.textContent = '';
  if(!words.length){ el.textContent = text; return; }
  const parts = text.split(new RegExp('(' + words.join('|') + ')','gi'));
  for(const [i, part] of parts.entries()){
    if(!part) continue;
    if(i % 2){ const m = document.createElement('mark'); m.textContent = part; el.append(m); }
    else el.append(part);
  }
}

// The selection marker moves between rows; it answers a click or a key and stays still otherwise.
function glide(){
  const item = selected && !selected.hidden && !narrow.matches && selected.querySelector('.item');
  glider.hidden = !item;
  if(!item) return;
  const box = glider.parentElement.getBoundingClientRect(), r = item.getBoundingClientRect();
  glider.style.transform = `translateY(${r.top - box.top}px)`;
  glider.style.height = r.height + 'px';
  glider.style.width = r.width + 'px';
}
const enter = el => !still.matches && el.animate(
  [{opacity:0, transform:'translateY(6px)'}, {opacity:1, transform:'none'}],
  {duration:180, easing:'cubic-bezier(.2,.7,.2,1)'});
function show(s){
  const previous = selected;
  if(selected) selected.append(selected.querySelector('article') || aside.firstElementChild);
  selected = s;
  for(const el of sections){
    el.querySelector('article').hidden = el !== s;
    const item = el.querySelector('.item');
    item.setAttribute('aria-current',String(el === s));
    if(narrow.matches) item.setAttribute('aria-expanded',String(el === s));
    else item.removeAttribute('aria-expanded');
  }
  if(s && !narrow.matches) aside.append(s.querySelector('article'));
  if(s && s !== previous && document.body.classList.contains('ready')) enter(s.querySelector('article') || aside.firstElementChild);
  glide();
}
function filter(next, preferred){
  group = next;
  const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = s => terms.every(term=>s.dataset.keywords.toLowerCase().includes(term));
  const before = new Map(sections.filter(s=>!s.hidden).map(s=>[s, s.getBoundingClientRect().top]));
  for(const b of filters){
    b.setAttribute('aria-pressed',String(b.dataset.id === group));
    b.querySelector('.n').textContent = sections.filter(s=>(b.dataset.id === 'All' || s.dataset.group === b.dataset.id) && found(s)).length;
  }
  const visible = sections.filter(s=>{
    s.hidden = (group !== 'All' && group !== s.dataset.group) || !found(s);
    return !s.hidden;
  });
  labels.forEach(pairs=>pairs.forEach(([el, text])=>mark(el, text, terms)));
  // Rows that stay slide to their new place; rows that appear fade in.
  if(!still.matches) for(const s of visible){
    const from = before.get(s), to = s.getBoundingClientRect().top;
    const row = s.querySelector('h2');
    if(from === undefined) row.animate([{opacity:0}, {opacity:1}], {duration:160, easing:'ease-out'});
    else if(Math.abs(from - to) > 1) row.animate([{transform:`translateY(${from - to}px)`}, {transform:'none'}], {duration:220, easing:'cubic-bezier(.2,.7,.2,1)'});
  }
  $('#count').textContent = visible.length + (visible.length===1?' project':' projects');
  $('#empty').hidden = visible.length>0;
  show(visible.includes(preferred)?preferred:visible[0]);
  history.replaceState(null,'',selected?'#'+selected.id:location.pathname+location.search);
}
function navigate(id,scroll){
  const s = sections.find(el=>el.id === id);
  if(!s) return;
  if(s.hidden){input.value='';filter('All',s);}
  else show(s);
  history.replaceState(null,'','#'+id);
  if(scroll) {
    s.querySelector('.item').focus({preventScroll:true});
    s.scrollIntoView({block:narrow.matches?'start':'nearest'});
  }
}
for(const b of filters) b.onclick=()=>filter(b.dataset.id);
input.oninput=()=>filter(group);
$('#empty button').onclick=()=>{input.value='';filter('All');input.focus()};
document.addEventListener('click',event=>{
  const a=event.target.closest('a[href^="#"]');
  if(a && !event.ctrlKey && !event.metaKey && !event.shiftKey){
    event.preventDefault();
    if(narrow.matches && a.matches('.item[aria-expanded="true"]')){
      show(null);
      history.replaceState(null,'',location.pathname + location.search);
    } else navigate(a.hash.slice(1),true);
  }
  if(!event.target.closest('details')) $('details').open=false;
});
document.addEventListener('keydown',e=>{
  if(e.target.matches('.item') && ['ArrowUp','ArrowDown'].includes(e.key) && !e.altKey && !e.metaKey && !e.ctrlKey){
    e.preventDefault();
    const items=sections.filter(s=>!s.hidden);
    const index=items.indexOf(e.target.closest('section'));
    const next=items[index + (e.key==='ArrowDown'?1:-1)];
    if(next) navigate(next.id,true);
  }
  if(e.key==='/' && !e.altKey && !e.ctrlKey && !e.metaKey && e.target!==input){e.preventDefault();input.focus()}
  if(e.key==='Escape'){
    $('details').open=false;
    if(input.value || group!=='All'){input.value='';filter('All',selected)}
  }
});
window.onhashchange=()=>navigate(location.hash.slice(1),true);
narrow.onchange=()=>show(selected || (narrow.matches ? null : sections.find(s=>!s.hidden)));
show(sections.find(s=>'#'+s.id===location.hash) || (narrow.matches ? null : sections[0]));
theme.hidden=$('.controls').hidden=$('.keys').hidden=false;
document.body.classList.add('ready');
for(const b of filters) b.querySelector('.n').textContent = sections.filter(s=>b.dataset.id === 'All' || s.dataset.group === b.dataset.id).length;
glide();
addEventListener('resize', glide);
document.fonts?.ready.then(glide);
// The marker places itself without moving on first paint, then follows selections.
requestAnimationFrame(()=>requestAnimationFrame(()=>glider.classList.add('live')));

for(const button of document.querySelectorAll('.command button')){
  const box = button.closest('.install');
  const code = box.querySelector('code');
  const status = box.querySelector('.copy-status');
  let timer;
  button.hidden = false;
  button.onclick = async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
      status.textContent = 'Command copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Command selected. Use your device’s copy action.';
    }
    timer = setTimeout(() => {
      status.textContent = '';
      button.textContent = 'Copy';
    }, 3000);
  };
}

for(const button of document.querySelectorAll('.insight button')){
  const sql = document.getElementById(button.getAttribute('aria-controls'));
  const table = button.closest('.demo').querySelector('table');
  button.hidden = false;
  button.onclick = () => {
    sql.hidden = !sql.hidden;
    table.hidden = !sql.hidden;
    button.setAttribute('aria-expanded',String(!sql.hidden));
    button.textContent = sql.hidden ? 'View SQL' : 'View table';
  };
}
