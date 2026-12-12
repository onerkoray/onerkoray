const $ = sel => document.querySelector(sel);
const theme = $('#theme'), input = $('input'), aside = $('aside');
const system = matchMedia('(prefers-color-scheme: dark)');
const narrow = matchMedia('(max-width: 800px)');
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
function show(s){
  if(selected) selected.append(selected.querySelector('article') || aside.firstElementChild);
  selected = s;
  for(const el of sections){
    el.querySelector('article').hidden = el !== s;
    el.querySelector('.item').setAttribute('aria-current',String(el === s));
  }
  if(s && !narrow.matches) aside.append(s.querySelector('article'));
}
function filter(next, preferred){
  group = next;
  const terms = input.value.trim().toLowerCase().split(/\s+/);
  for(const b of filters) b.setAttribute('aria-pressed',String(b.dataset.id === group));
  const visible = sections.filter(s=>{
    s.hidden = (group !== 'All' && group !== s.dataset.group) || terms.some(term=>!s.dataset.keywords.toLowerCase().includes(term));
    return !s.hidden;
  });
  $('#count').textContent = visible.length + (visible.length===1?' project':' projects');
  $('#empty').hidden = visible.length>0;
  show(visible.includes(preferred)?preferred:visible[0]);
  history.replaceState(null,'',selected?'#'+selected.id:location.pathname);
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
    event.preventDefault();navigate(a.hash.slice(1),true);
  }
  if(!event.target.closest('details')) $('details').open=false;
});
document.addEventListener('keydown',e=>{
  if(e.key==='/' && !e.altKey && !e.ctrlKey && !e.metaKey && e.target!==input){e.preventDefault();input.focus()}
  if(e.key==='Escape'){$('details').open=false;input.value='';filter('All')}
});
window.onhashchange=()=>navigate(location.hash.slice(1),true);
narrow.onchange=()=>show(selected);
show(sections.find(s=>'#'+s.id===location.hash)||sections[0]);
theme.hidden=$('.controls').hidden=false;
document.body.classList.add('ready');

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
