/* ---------- Drills: the ten levels, every drill, and yours ---------- */
const row=(attr,label,right,cls='',extra='')=>`<button class="nrow ${cls}" ${attr}${extra}>${label}${right}</button>`,nl=(t,s)=>`<span class="nl">${esc(t)}${s?`<small>${esc(s)}</small>`:''}</span>`;
/* search: every word typed must be in the drill's words. Only when nothing fits are typos allowed: one from 4 letters, two from 7. */
const words=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9]+/).filter(Boolean);
/* edits (a letter added, missing, wrong, or two swapped) between q and the start of w */
function typos(q,w){let a=[],b=[...Array(w.length+1).keys()];
  for(let i=1;i<=q.length;i++){const c=[i];for(let j=1;j<=w.length;j++){c[j]=Math.min(b[j]+1,c[j-1]+1,b[j-1]+(q[i-1]!==w[j-1]));if(i>1&&j>1&&q[i-1]===w[j-2]&&q[i-2]===w[j-1])c[j]=Math.min(c[j],a[j-2]+1)}a=b;b=c}
  return Math.min(...b)}
/* 0 = fits as typed, more = that many typos, Infinity = no */
function matchCost(Q,text){const W=words(text);return Q.reduce((sum,q)=>{if(W.some(w=>w.includes(q)))return sum;
  const max=/\d/.test(q)||q.length<4?0:q.length<7?1:2,n=Math.min(...W.map(w=>typos(q,w)));return sum+(n<=max?n:Infinity)},0)}
function searchRows(q){const Q=words(q);if(!Q.length)return'';
  const all=[...(db.steady?[]:LEVELS).map((L,i)=>[matchCost(Q,`level ${i+1} ${L.name}`),()=>lvRow(i+1)]),
    ...LIB.flatMap((G,g)=>db.steady&&!G.slow?[]:G.items.map((it,i)=>[matchCost(Q,`${it.name} ${G.g} ${MODES[{...BASE,...it.s}.mode]} ${it.alias||''}`),()=>dRow(g,i)])),
    ...db.saved.map((s,i)=>[matchCost(Q,s.name),()=>sRow(i)]),...db.timers.map(t=>[matchCost(Q,`${t.name} timer ${t.blocks.map(b=>b.name).join(' ')}`),()=>timerRow(t,'Timer')])].filter(x=>x[0]<Infinity).sort((a,b)=>a[0]-b[0]);
  return all.filter(x=>x[0]===0||all[0][0]>0).map(x=>x[1]()).join('')}
const lvRow=n=>row(`data-l="${n}"`,poster(levelDrill(n).cfg)+nl(LEVELS[n-1].name),`<span class="nv">Level ${n}</span>`);
const dRow=(g,i)=>row(`data-g="${g}" data-i="${i}"`,poster({...BASE,...LIB[g].items[i].s})+nl(LIB[g].items[i].name),`<span class="nv">${esc(LIB[g].g)}</span>`);
const sRow=i=>row(`data-s="${i}"`,drillTile(db.saved[i].cfg)+nl(db.saved[i].name),'<span class="nv">Yours</span>');
const posterBtn=(attr,c,name,n='',cls='')=>`<button class="po ${cls}" ${attr}>${poster(c)}<span class="nl">${n?`<span class="n">${n}</span>`:''}${esc(name)}</span></button>`;
let dView='levels';
function renderDrills(){const q=$('q').value.trim(),s=!$('qbox').hidden;$('drhead').hidden=s;
  /* steady mode: only the steady drills and your own */
  $('drview').firstChild.hidden=!!db.steady;if(db.steady&&dView==='levels')dView='all';
  [...$('drview').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===dView));
  $('yours').hidden=s||dView!=='yours';$('lib').hidden=!s&&dView==='yours';
  if(s){const h=searchRows(q);$('lib').innerHTML=h||(q?`<div class="empty">${coneStack(0,84)}<p>Nothing matches “${esc(q)}”</p></div>`:'');return}
  if(dView==='yours')renderYours();
  else if(dView==='levels')$('lib').innerHTML=`<div class="grid levels">${LEVELS.map((L,i)=>posterBtn(`data-l="${i+1}" aria-label="Level ${i+1}: ${esc(L.name)}${i+1===db.level?', your level':''}"`,levelDrill(i+1).cfg,L.name,i+1,i+1===db.level?'me':'')).join('')}</div>`;
  else $('lib').innerHTML=LIB.map((G,g)=>db.steady&&!G.slow?'':`<h2>${G.g}</h2><div class="grid">${G.items.map((it,i)=>posterBtn(`data-g="${g}" data-i="${i}"`,{...BASE,...it.s},it.name)).join('')}</div>`).join('')}
function showDrills(v){dView=v;closeSearch();tab('drills')}
$('drview').onclick=e=>{const b=e.target.closest('[data-v]');if(b){dView=b.dataset.v;renderDrills();scrollTo(0,0)}};
$('lib').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.iv)return openTimer(db.timers.find(t=>t.id===d.iv));
  openSheet(d.l?levelDrill(+d.l):d.s?savedDrill(db.saved[d.s]):libDrill(LIB[d.g].items[d.i],LIB[d.g]),'list')};
function closeSearch(){$('q').value='';$('qbox').hidden=true}
$('qopen').onclick=()=>{$('qbox').hidden=false;renderDrills();scrollTo(0,0);$('q').focus()};
$('qclose').onclick=()=>{closeSearch();renderDrills();$('qopen').focus()};
$('q').addEventListener('input',renderDrills);$('q').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
