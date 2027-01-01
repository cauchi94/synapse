/* ---------- tabs ---------- */
function tab(name){hideTip();scrollTo(0,0);document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('show',t.id==='tab-'+name));
  document.querySelectorAll('.tabbar [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===name));
  if(name==='saved')renderSaved();if(name==='progress')renderProgress();if(name==='guide')renderGuide();if(name==='train')renderTrain()}
document.querySelector('.tabbar').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)tab(b.dataset.tab)};
$('plus').onclick=()=>openBuilder({...BASE},'My drill',null);
