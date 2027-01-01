/* ---------- Train: one drill, its cones, Start ---------- */
/* db.cur = {kind,id}: the drill on Train. A level always follows db.level; without a pick it is your level. */
function curDrill(){const c=db.cur;return(c&&c.kind!=='prog'&&itemDrill(c))||levelDrill(db.level)}
const setCur=d=>{db.cur={kind:d.kind,id:d.id};persist();renderTrain()};
const shortName=d=>d.kind==='prog'?LEVELS[d.level-1].name:d.name;
function renderTrain(){const t=ready(curDrill()),c=t.run,a=advice(),bad=needCones(c)>db.cones.length;
  $('trtitle').textContent=shortName(t);$('trname').setAttribute('aria-label',`${shortName(t)}. Pick another drill`);
  putCourt($('court'),c,`<span class="mid"><button class="start" id="trstart"${bad?' disabled':''}>Start</button></span>`);
  $('trlevel').textContent=`Level ${db.level+(a.dir||0)}${a.dir?'?':''}`;$('trlevel').setAttribute('aria-label',a.dir?a.head:`Level ${db.level}. All levels`);
  $('trtime').textContent=mins(totalSec(c));
  $('trneed').hidden=!bad;if(bad)$('trneed').innerHTML=`Needs ${needCones(c)} cones, you have ${db.cones.length}. <button data-cones>Add cones</button>`;
  $('trstart').onclick=()=>go(t)}
function setLevel(n){db.level=Math.min(10,Math.max(1,n));persist();renderTrain()}
$('trlevel').onclick=()=>openLevels();$('trsetup').onclick=()=>openSheet(curDrill(),'train');
$('trneed').onclick=e=>{if(e.target.closest('[data-cones]')){openSettings('cones')}};

/* ---------- pick a drill: the types, then the drills of one type, or a search over everything ---------- */
let chG=null;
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
  const all=[...LEVELS.map((L,i)=>[matchCost(Q,`level ${i+1} ${L.name}`),()=>lvRow(i+1)]),
    ...LIB.flatMap((G,g)=>G.items.map((it,i)=>[matchCost(Q,`${it.name} ${G.g} ${MODES[{...BASE,...it.s}.mode][0]} ${it.alias||''}`),()=>dRow(g,i)]))].filter(x=>x[0]<Infinity).sort((a,b)=>a[0]-b[0]);
  return all.filter(x=>x[0]===0||all[0][0]>0).map(x=>x[1]()).join('')}
const row=(attr,label,right,cls='',extra='')=>`<button class="nrow ${cls}" ${attr}${extra}>${label}${right}</button>`,nl=(t,s)=>`<span class="nl">${esc(t)}${s?`<small>${esc(s)}</small>`:''}</span>`;
const lvRow=n=>{const on=n===db.level;return row(`data-l="${n}"`,`<span class="nn">${n}</span>${nl(LEVELS[n-1].name)}`,on?`<span class="tick">${TICK}</span>`:'',on?'on':'',(on?' aria-current="true"':'')+` aria-label="Level ${n}: ${esc(LEVELS[n-1].name)}${on?', your level':''}"`)};
const dRow=(g,i)=>row(`data-g="${g}" data-i="${i}"`,nl(LIB[g].items[i].name),`<span class="nv" aria-hidden="true">${glyph(LIB[g].items[i].s)}</span>`);
function renderChoose(){const q=$('q').value.trim(),s=!$('qbox').hidden;let h;
  $('chtitle').textContent=s?'Search':chG==null?'Pick a drill type':LIB[chG].g;$('qopen').hidden=s||chG!=null;
  if(s){h=searchRows(q);
    $('lib').innerHTML=h?`<div class="rows">${h}</div>`:q?`<p>Nothing matches “${esc(q)}”.</p>`:'';return}
  $('lib').innerHTML=`<div class="rows">${chG==null?LIB.map((G,g)=>row(`data-c="${g}"`,nl(G.g),CHEV)).join(''):LIB[chG].items.map((_,i)=>dRow(chG,i)).join('')}</div>`}
function openChoose(){chG=null;$('q').value='';$('qbox').hidden=true;renderChoose();showPage('choose')}
$('trname').onclick=openChoose;
$('qopen').onclick=()=>{$('qbox').hidden=false;renderChoose();$('q').focus()};$('q').addEventListener('input',renderChoose);
$('chooseback').onclick=()=>{if(!$('qbox').hidden){$('qbox').hidden=true;renderChoose()}else if(chG!=null){chG=null;renderChoose()}else hidePage('choose')};
$('lib').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.c!=null){chG=+d.c;renderChoose();$('choose').scrollTop=0;return}
  hidePage('choose');if(d.l)pickLevel(+d.l);else setCur(libDrill(LIB[d.g].items[d.i],LIB[d.g]))};

/* ---------- all levels ---------- */
function pickLevel(n){db.level=n;setCur(levelDrill(n))}
function renderLevels(){const a=advice();$('lvhint').innerHTML=checkHtml(a,'lv');wireCheck(a,'lv',renderLevels);
  $('lvlist').innerHTML=`<div class="rows">${LEVELS.map((_,i)=>lvRow(i+1)).join('')}</div>`}
function openLevels(){renderLevels();showPage('levels')}
$('lvback').onclick=()=>hidePage('levels');
$('lvlist').onclick=e=>{const l=e.target.closest('[data-l]');if(l){hidePage('levels');pickLevel(+l.dataset.l)}};
