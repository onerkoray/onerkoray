const theme = document.querySelector('#theme');
const system = matchMedia('(prefers-color-scheme: dark)');
let preference;
try { preference = localStorage.getItem('theme'); } catch {}
function paint() {
  const mode = preference || (system.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = mode;
  theme.setAttribute('aria-label', mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
theme.onclick = () => {
  preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme',preference); } catch {}
  paint();
};
paint();
system.onchange = paint;
theme.hidden = false;

const input = document.querySelector('.filters input');
if(input){
  const tracks = [...document.querySelectorAll('.track')];
  const status = document.querySelector('.filters [role=status]');
  function filter() {
    const term = input.value.trim().toLowerCase();
    let count = 0, records = 0;
    for (const track of tracks) {
      const hits = track.querySelector('summary').textContent.toLowerCase().includes(term) ||
        [...track.querySelectorAll('li')].some(row=>row.textContent.toLowerCase().includes(term));
      track.hidden = !hits;
      track.open = false;
      if (hits) {
        count++;
        records += track.querySelectorAll('li').length;
      }
    }
    if (count === 1) tracks.find(t=>!t.hidden).open = true;
    status.textContent = count ? count+' matching '+(count===1?'track':'tracks')+' · '+records+' total records' : 'No tracks found';
  }
  input.oninput = filter;
  document.querySelector('#reset').onclick = () => {
    input.value = '';
    filter();
    input.focus();
  };
  document.querySelector('.filters').hidden = false;
  filter();
}
