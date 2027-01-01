/* ---------- tabs, and Escape for every page ---------- */
function tab(name){scrollTo(0,0);document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('show',t.id==='tab-'+name));
  document.querySelectorAll('.tabbar [data-tab]').forEach(b=>{const on=b.dataset.tab===name;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  ({saved:renderSaved,progress:renderProgress,train:renderTrain})[name]()}
document.querySelector('.tabbar').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)tab(b.dataset.tab)};
document.addEventListener('click',e=>{if(e.target.closest('[data-me]'))openSettings('main')});
/* topmost first: each page with its back or close button */
const BACKS=[['optbg','optcancel'],['ccbg','cccancel'],['novoice','nvback'],['summary','sumdone'],['pick','pkback'],['builder','bclose'],['how','howback'],['guide','guback'],['history','hiback'],['setup','suback'],['settings','setback'],['testpick','tpback'],['levels','lvback'],['choose','chooseback'],['sess','sesback']];
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;
  if(running){if(paused)resumeRun();else $('stop').click();return}
  const p=BACKS.find(x=>isOpen(x[0]));if(p&&$(p[1]))$(p[1]).click()});
