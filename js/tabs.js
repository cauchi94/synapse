/* ---------- tabs, and Escape for every page ---------- */
const RENDER={home:()=>renderHome(),drills:()=>renderDrills(),progress:()=>renderProgress()};
function tab(name){scrollTo(0,0);document.body.dataset.tab=name;document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('show',t.id==='tab-'+name));
  document.querySelectorAll('.tabbar [data-tab]').forEach(b=>{const on=b.dataset.tab===name;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(name==='home')big.size();RENDER[name]()}
/* draw the open tab again, after something under it changed */
const redraw=()=>RENDER[document.body.dataset.tab]();
document.querySelector('.tabbar').onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;if(b.dataset.tab==='drills')closeSearch();tab(b.dataset.tab)};
document.addEventListener('click',e=>{if(e.target.closest('[data-me]'))openSettings()});
/* topmost first: each page with its back or close button */
const BACKS=[['exbg','exclose'],['ivxbg','ivxclose'],['timer','ivback'],['optbg','optcancel'],['timebg','tmclose'],['mvbg','mvclose'],['ccbg','cccancel'],['novoice','nvback'],['before','bfback'],['setup','suback'],['testpick','tpback'],['summary','sumdone'],['pick','pkback'],['builder','bclose'],['guide','guback'],['history','hiback'],['settings','setback'],['sess','sesback']];
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;
  if(running){if(paused)resumeRun();else $('stop').click();return}
  const top=openPages.length&&openPages[openPages.length-1].id,p=BACKS.find(x=>x[0]===top);if(p&&$(p[1]))$(p[1]).click()});
