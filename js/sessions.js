/* ---------- Saved tab ---------- */
const SVGI=d=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
function renderSaved(){renderSesList();const s=db.saved;
  $('savedlist').innerHTML=s.length?`<div class="list">${s.map((d,i)=>{const c={...BASE,...d.cfg};return `<button class="item" data-s="${i}">${icon(c)}<span><b>${esc(d.name)}</b><span class="d">${c.test?'Tap test · ':''}${dose(c)}</span></span><span class="chev">›</span></button>`}).join('')}</div>`
  :'<div class="empty">Nothing saved yet.<br>Build a drill with <b>+</b>, or open any drill on Train and tap Save.</div>'}
/* ---------- sessions: up to 6 drills in one run, with a break between them ---------- */
const SMAX=6;let se=null,pkg=0,sesDelArm=false;
function itemDrill(it){let d=null;
  if(it.kind==='lib')LIB.forEach(G=>G.items.forEach(x=>{if(x.id===it.id)d=libDrill(x,G)}));
  else if(it.kind==='test'){const t=TESTS.find(x=>x.id===it.id);if(t)d=testDrill(t)}
  else if(it.kind==='prog'){const n=+String(it.id).slice(5);if(LEVELS[n-1])d=levelDrill(n)}
  else if(it.kind==='saved'){const x=db.saved.find(y=>y.id===it.id);if(x)d=savedDrill(x);else if(isObj(it.cfg))d=savedDrill({id:it.id,name:it.name||'Drill',cfg:it.cfg})}
  if(d)applySetup(d);return d}
function itemRun(it){const d=itemDrill(it);if(!d)return null;const c=runCfg(d.cfg,(!!it.test||!!d.cfg.test)&&canTest(d.cfg));if(+it.sets>0)c.sets=Math.min(20,+it.sets);c.dist=distOf(d,c);return{it,d,c}}
const sesRuns=x=>x.items.map(itemRun).filter(Boolean);
const sesTime=(x,R)=>R.reduce((t,o,i)=>t+totalSec(o.c)-(i?+o.c.ready:0),0)+x.brk*Math.max(0,R.length-1);
const sesMin=(x,R)=>`~${Math.max(1,Math.round(sesTime(x,R)/60))} min`;
const PLUSI=SVGI('M12 5v14M5 12h14');
function renderSesList(){$('seslist').innerHTML=`<div class="list">${db.sessions.map((x,i)=>{const R=sesRuns(x);return `<button class="item" data-ss="${i}"><span class="ic num" aria-hidden="true">${R.length}</span><span><b>${esc(x.name)}</b><span class="d">${sesMin(x,R)} · ${esc(R.map(o=>o.d.name).join(', '))}</span></span><span class="chev">›</span></button>`}).join('')}<button class="item" data-new="1"><span class="ic">${PLUSI}</span><span><b>New session</b>${db.sessions.length?'':'<span class="d">Several drills in one go</span>'}</span><span></span></button></div>`}
$('seslist').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.new){const x={id:'s-'+Date.now(),name:'Session '+(db.sessions.length+1),brk:60,items:[]};db.sessions.push(x);openSes(x);openPick()}else openSes(db.sessions[+b.dataset.ss])};
function disarmDel(){sesDelArm=false;$('sesdel').classList.remove('arm');$('sesdel').setAttribute('aria-label','Delete session')}
function openSes(x){se=x;disarmDel();$('sesname').value=x.name;renderSes();$('sess').classList.add('show');$('sess').scrollTop=0}
function closeSes(){if(se&&!se.items.length)db.sessions=db.sessions.filter(x=>x!==se);se=null;persist();$('sess').classList.remove('show');renderSaved()}
const setsOpt=(o,i)=>({k:'sets-'+i,html:`<b>${o.c.sets}</b> set${o.c.sets>1?'s':''}`,aria:`${o.d.name}: ${o.c.sets} sets. Change`,title:'Sets',cur:String(o.c.sets),opts:[...new Set([1,2,3,4,5,6,o.c.sets])].sort((a,b)=>a-b).map(n=>[String(n),String(n)])});
const brkOpt=()=>({k:'brk',html:`<b>${se.brk}</b> s`,aria:`Break between drills: ${se.brk} seconds. Change`,title:'Break between drills',cur:String(se.brk),opts:[...new Set([15,30,45,60,90,120,180,se.brk])].sort((a,b)=>a-b).map(n=>[String(n),n+' s'])});
function renderSes(){if(!se)return;se.items=se.items.filter(it=>itemDrill(it));const R=sesRuns(se);
  const short=R.find(o=>needCones(o.c)>db.cones.length);
  $('sesbody').innerHTML=`<div class="lcard">${R.map((o,i)=>`<div class="sesrow">${icon(o.d.cfg)}<div><button class="nm" data-nm="${i}" aria-label="${esc(o.d.name)}. Open">${esc(o.d.name)}</button><div class="ln">${optHtml([setsOpt(o,i)])}<span>× ${o.c.test?o.c.reps+' taps':o.c.work+' s'}</span></div></div><button class="icbtn" data-up="${i}" aria-label="Move ${esc(o.d.name)} up"${i?'':' disabled'}>${SVGI('M12 19V5.5M6 11l6-6 6 6')}</button><button class="icbtn" data-rm="${i}" aria-label="Remove ${esc(o.d.name)}">${SVGI('M7 7l10 10M17 7L7 17')}</button></div>`).join('')}
    ${R.length<SMAX?`<button class="nrow setrow sesadd" id="sesadd" style="min-height:60px"><span class="plus">${PLUSI}</span><span>Add drill</span></button>`:''}</div>
    ${R.length>1?`<div class="lcard"><div class="nrow"><span class="nl">Break between drills</span><span class="optrow">${optHtml([brkOpt()])}</span></div></div>`:''}
    ${short?`<p class="small need">${esc(`${short.d.name} needs ${needCones(short.c)} cones; you have ${db.cones.length}.`)}</p>`:''}`;
  $('sesgo').disabled=!R.length||!!short;$('sesgo').textContent=R.length?`Start · ${sesMin(se,R)}`:'Start'}
$('sesbody').onclick=e=>{const b=e.target.closest('button');if(!b||!se)return;const d=b.dataset;
  if(b.id==='sesadd'){openPick();return}
  if(d.nm!=null){const o=itemRun(se.items[+d.nm]);openSheet(o.d);if(shTest!==!!o.c.test){shTest=!!o.c.test;renderSheet()}return}
  if(d.up!=null){const i=+d.up;se.items.splice(i-1,0,se.items.splice(i,1)[0]);persist();renderSes();const u=$('sesbody').querySelector(`[data-up="${i-1}"]`);if(u&&!u.disabled)u.focus();return}
  if(d.rm!=null){se.items.splice(+d.rm,1);persist();renderSes();return}
  if(d.o){const o=d.o==='brk'?brkOpt():setsOpt(itemRun(se.items[+d.o.slice(5)]),+d.o.slice(5));openOpt(b,o,(k,v)=>{if(k==='brk')se.brk=+v;else se.items[+k.slice(5)].sets=+v;persist();renderSes()});if(optCtx)optCtx.box=$('sesbody')}};
$('sesname').addEventListener('input',()=>{if(se){se.name=$('sesname').value.trim()||'Session';persist()}});
$('sesname').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
$('sesback').onclick=closeSes;
$('sesdel').onclick=()=>{if(!sesDelArm){sesDelArm=true;$('sesdel').classList.add('arm');$('sesdel').setAttribute('aria-label','Tap again to delete');setTimeout(disarmDel,3000);return}
  disarmDel();se.items=[];closeSes()};
$('sesgo').onclick=()=>{const x=se;closeSes();runSession(x)};
/* drill picker: tap to add, as many as fit; the tick goes back to the session */
const PKG=()=>[...LIB.map(G=>({g:G.g,l:G.items.map(x=>libDrill(x,G))})),{g:'Levels',l:LEVELS.map((_,i)=>levelDrill(i+1))},{g:'Tests',l:TESTS.map(testDrill)},...(db.saved.length?[{g:'Saved',l:db.saved.map(savedDrill)}]:[])];
function renderPick(){const G=PKG();pkg=Math.min(pkg,G.length-1);const g=G[pkg],full=se.items.length>=SMAX,tm=db.runAs==='test';
  $('pkcount').textContent=`${se.items.length} of ${SMAX}`;$('pkmode').style.visibility=g.g==='Tests'?'hidden':'';[...$('pkmode').children].forEach(b=>b.classList.toggle('on',(b.dataset.m==='test')===tm));
  $('pkchips').innerHTML=G.map((x,i)=>`<button class="chip${i===pkg?' on':''}" role="tab" aria-selected="${i===pkg}" data-c="${i}">${x.g}</button>`).join('');
  $('pklist').className=g.l.length>9?'tight':'';
  $('pklist').innerHTML=`<div class="list">${g.l.map((d,i)=>{const n=se.items.filter(it=>it.kind===d.kind&&it.id===d.id).length;return `<button class="lvrow" data-i="${i}"${full?' disabled':''} aria-label="Add ${esc(d.name)}${n?`, ${n} in the session`:''}">${d.kind==='prog'?`<span class="lvn" aria-hidden="true">${d.level}</span>`:icon(d.cfg,d.kind==='test')}<b>${esc(d.kind==='prog'?LEVELS[d.level-1].name:d.name)}</b><span class="pkn${n?' on':''}" aria-hidden="true">${n||'+'}</span></button>`}).join('')}</div>`}
function openPick(){renderPick();$('pick').classList.add('show');$('pick').scrollTop=0}
function closePick(){$('pick').classList.remove('show');if(!se.items.length)closeSes();else renderSes()}
$('pkdone').onclick=closePick;
$('pkmode').onclick=e=>{const b=e.target.closest('button');if(b){db.runAs=b.dataset.m;persist();renderPick()}};
$('pkchips').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;const x=$('pkchips').scrollLeft;pkg=+b.dataset.c;renderPick();$('pkchips').scrollLeft=x};
$('pklist').onclick=e=>{const b=e.target.closest('[data-i]');if(!b||b.disabled||se.items.length>=SMAX)return;const d=PKG()[pkg].l[+b.dataset.i];applySetup(d);
  const test=(db.runAs==='test'||!!d.cfg.test)&&canTest(d.cfg),c=runCfg(d.cfg,test);
  /* drills are shorter inside a session (3 sets to start with); levels keep their full sets, they count towards the programme */
  const it={kind:d.kind,id:d.id,name:d.name,test,sets:d.kind==='prog'?c.sets:Math.min(3,c.sets)};if(d.kind==='saved')it.cfg={...d.cfg};se.items.push(it);persist();
  renderPick();const f=$('pklist').querySelector(`[data-i="${b.dataset.i}"]`);if(f)f.focus({preventScroll:true})};
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||running||$('optbg').classList.contains('show')||$('sheetbg').classList.contains('show')||$('builder').classList.contains('show')||$('summary').classList.contains('show'))return;
  if($('pick').classList.contains('show'))closePick();else if($('sess').classList.contains('show'))closeSes()});
$('savedlist').onclick=e=>{const b=e.target.closest('[data-s]');if(b)openSheet(savedDrill(db.saved[b.dataset.s]))};
