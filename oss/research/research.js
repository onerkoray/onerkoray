const get = selector => document.querySelector(selector);
const theme = get('#theme');
const system = matchMedia('(prefers-color-scheme: dark)');
let choice;
try { choice = localStorage.getItem('theme'); } catch {}
function paint(){
  const value = choice || (system.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = value;
  theme.setAttribute('aria-label', value === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
paint();
system.onchange = paint;
theme.hidden = false;
theme.onclick = () => {
  choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme',choice); } catch {}
  paint();
};
const rows = [...document.querySelectorAll('[data-kind]')];
const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ı','i');
const search = get('input');
let group = 'All';
function filter(){
  const term = fold(search.value.trim()).replace(/^https?:\/\/doi\.org\//,'');
  let count = 0;
  for(const row of rows){
    row.hidden = (group !== 'All' && row.dataset.kind !== group) || !fold(row.querySelector('div').textContent).includes(term);
    if(!row.hidden) count++;
  }
  get('[role=status]').textContent = count+' '+(count===1?'work':'works')+' in the selection';
  get('#empty').hidden = count !== 0;
}
get('nav').hidden = search.hidden = false;
search.oninput = filter;
const filters = [...document.querySelectorAll('[data-filter]')];
for(const button of filters) button.onclick = () => {
  group = button.dataset.filter;
  for(const b of filters) b.setAttribute('aria-pressed',String(b===button));
  filter();
};
// A citation link should still work after a search or a type filter.
window.addEventListener('hashchange',()=>{
  const target=document.getElementById(location.hash.slice(1));
  if(rows.includes(target) && target.hidden){
    search.value='';
    filters.find(b=>b.dataset.filter==='All').click();
    target.scrollIntoView();
  }
});
for(const row of rows){
  const button = row.querySelector('.cite');
  const link = row.querySelector('h2 a');
  button.hidden = !navigator.clipboard;
  button.onclick = async () => {
    const year = row.querySelector('time').dateTime.slice(0,4);
    const version = row.querySelector('.ids span')?.textContent;
    try {
      await navigator.clipboard.writeText('Öner, K. ('+year+'). '+link.textContent+(version?' (version '+version+')':'')+' ['+row.dataset.kind+']. Zenodo. '+link.href);
      button.textContent = 'Copied';
    } catch { button.textContent = 'Copy failed'; }
    get('[role=status]').textContent = button.textContent+' · '+row.querySelector('.ids a').textContent;
    setTimeout(()=>{button.textContent='Copy citation';filter();},2000);
  };
}
