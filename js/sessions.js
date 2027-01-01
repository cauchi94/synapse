/* ---------- Saved: unfinished drills, saved drills, then sessions. The play button starts one, the name opens it. ---------- */
const savedRow=(attr,play,name,sub)=>`<div class="nrow two"><button class="nmb" ${attr}>${nl(name,sub)}</button><button class="playb" ${play} aria-label="Start ${esc(name)}">${PLAYI}</button></div>`;
const BIN='M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13';
const draftRow=(x,i)=>{const n=draftName(x);return`<div class="nrow two"><button class="nmb" data-dr="${i}">${nl(n,x.edit?'Changes not saved':'Not finished')}</button><button class="icbtn" data-dx="${i}" aria-label="Delete unfinished ${esc(n)}">${SVGI(BIN)}</button></div>`};
function renderSaved(){fixDrafts();const s=db.saved,x=db.sessions,u=db.drafts,none=!s.length&&!x.length&&!u.length;
  $('savedlist').innerHTML=none?`<div class="empty"><svg class="emptyart" viewBox="0 0 84 84" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"><circle cx="42" cy="42" r="40"/><circle cx="42" cy="42" r="17"/></svg><p>Nothing saved yet</p></div><button class="go" id="bfirst">Build a drill</button>`
    :s.length||u.length?`<div class="rows">${u.map(draftRow).join('')}${s.map((d,i)=>{const t=ready(savedDrill(d));return savedRow(`data-s="${i}"`,`data-ps="${i}"`,d.name,mins(totalSec(t.run)))}).join('')}</div>`:'';
  $('seslist').innerHTML=x.length?`<div class="rows${s.length||u.length?' after':''}">${x.map((y,i)=>{const R=sesRuns(y);return savedRow(`data-ss="${i}"`,`data-pss="${i}"`,y.name,`${R.length} drill${R.length===1?'':'s'}, ${sesMin(y,R)}`)}).join('')}</div>`:''}
$('savedlist').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='bfirst')openBuilder({...BASE},'My drill',null);else if(d.dr!=null)openDraft(db.drafts[d.dr]);
  else if(d.dx!=null){if(b.classList.contains('arm')){db.drafts.splice(d.dx,1);persist();renderSaved();return}
    const l=b.getAttribute('aria-label');b.classList.add('arm');b.setAttribute('aria-label','Tap again to delete');setTimeout(()=>{b.classList.remove('arm');b.setAttribute('aria-label',l)},3000)}
  else if(d.ps!=null)go(ready(savedDrill(db.saved[d.ps])));else openSheet(savedDrill(db.saved[d.s]),'saved')};
$('seslist').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.ss!=null)return openSes(db.sessions[d.ss]);const x=db.sessions[d.pss],R=sesRuns(x);if(!R.length||R.some(o=>needCones(o.c)>db.cones.length))openSes(x);else launch(()=>runSession(x))};
$('plus').onclick=()=>openOpt($('plus'),{k:'new',title:'New',cur:'',opts:[['drill','Drill'],['session','Session','Several drills in one go']]},(k,v)=>v==='drill'?openBuilder({...BASE},'My drill',null):newSession());
/* ---------- sessions: up to 6 drills in one run, with a break between them ---------- */
const SMAX=6;let se=null,pkg=null,sesDelArm=false;
function itemDrill(it){let d=null;
  if(it.kind==='lib')LIB.forEach(G=>G.items.forEach(x=>{if(x.id===it.id)d=libDrill(x,G)}));
  else if(it.kind==='test'){const t=TESTS.find(x=>x.id===it.id);if(t)d=testDrill(t)}
  else if(it.kind==='prog'){const n=+String(it.id).slice(5);if(LEVELS[n-1])d=levelDrill(n)}
  else if(it.kind==='saved'){const x=db.saved.find(y=>y.id===it.id);if(x)d=savedDrill(x);else if(isObj(it.cfg))d=savedDrill({id:it.id,name:it.name||'Drill',cfg:it.cfg})}
  return d}
function itemRun(it){const d=itemDrill(it);if(!d)return null;ready(d,(!!it.test||!!d.cfg.test)&&canTest(d.cfg));const c=d.run;if(+it.sets>0)c.sets=Math.min(20,+it.sets);return{it,d,c}}
const sesRuns=x=>x.items.map(itemRun).filter(Boolean);
const sesTime=(x,R)=>R.reduce((t,o,i)=>t+totalSec(o.c)-(i?+o.c.ready:0),0)+x.brk*Math.max(0,R.length-1);
const sesMin=(x,R)=>mins(sesTime(x,R));
function newSession(){const x={id:'s-'+Date.now(),name:'Session '+(db.sessions.length+1),brk:60,items:[]};db.sessions.push(x);openSes(x);openPick()}
function disarmDel(){sesDelArm=false;$('sesdel').classList.remove('arm');$('sesdel').setAttribute('aria-label','Delete session')}
function openSes(x){se=x;disarmDel();$('sesname').value=x.name;renderSes();showPage('sess')}
function closeSes(){if(se&&!se.items.length)db.sessions=db.sessions.filter(x=>x!==se);se=null;persist();hidePage('sess');renderSaved()}
const nums=(a,x)=>[...new Set([...a,x])].sort((p,q)=>p-q);
const setsOpt=(o,i)=>({k:'sets-'+i,title:'Sets',cur:String(o.c.sets),opts:nums([1,2,3,4,5,6],o.c.sets).map(n=>[String(n),String(n)])});
const brkOpt=()=>({k:'brk',title:'Break between drills',cur:String(se.brk),opts:nums([15,30,45,60,90,120,180],se.brk).map(n=>[String(n),n+' s'])});
function renderSes(){if(!se)return;se.items=se.items.filter(it=>itemDrill(it));const R=sesRuns(se),short=R.find(o=>needCones(o.c)>db.cones.length);
  $('sesbody').innerHTML=`<div class="rows">${R.map((o,i)=>{const n=esc(shortName(o.d));return`<div class="nrow two sesrow"><span class="nl"><button data-nm="${i}" aria-label="${n}. Open">${n}</button><button class="sets" data-o="sets-${i}" aria-label="${n}: ${o.c.sets} sets. Change">${o.c.sets} set${o.c.sets>1?'s':''} of ${o.c.test?o.c.reps+' taps':o.c.work+' s'}</button></span><button class="icbtn" data-up="${i}" aria-label="Move ${n} up"${i?'':' disabled'}>${SVGI('M12 19V5.5M6 11l6-6 6 6')}</button><button class="icbtn" data-rm="${i}" aria-label="Remove ${n}">${SVGI('M7 7l10 10M17 7L7 17')}</button></div>`}).join('')}
    ${R.length<SMAX?row('id="sesadd"',nl('Add a drill'),`<span class="tick">${SVGI('M12 5v14M5 12h14')}</span>`):''}</div>
    ${R.length>1?`<div class="rows">${optHtml([brkOpt()])}</div>`:''}
    ${short?`<p class="need">${esc(`${shortName(short.d)} needs ${needCones(short.c)} cones, you have ${db.cones.length}.`)}</p>`:''}`;
  $('sesgo').disabled=!R.length||!!short;$('sesgo').textContent=R.length?`Start, ${sesMin(se,R)}`:'Start'}
$('sesbody').onclick=e=>{const b=e.target.closest('button');if(!b||!se)return;const d=b.dataset;
  if(b.id==='sesadd'){openPick();return}
  if(d.nm!=null){const it=se.items[+d.nm];openSheet(itemDrill(it),'ses',it);return}
  if(d.up!=null){const i=+d.up;se.items.splice(i-1,0,se.items.splice(i,1)[0]);persist();renderSes();const u=$('sesbody').querySelector(`[data-up="${i-1}"]`);if(u&&!u.disabled)u.focus();return}
  if(d.rm!=null){se.items.splice(+d.rm,1);persist();renderSes();return}
  if(d.o)openOpt(b,d.o==='brk'?brkOpt():setsOpt(itemRun(se.items[+d.o.slice(5)]),d.o.slice(5)),(k,v)=>{if(k==='brk')se.brk=+v;else se.items[+k.slice(5)].sets=+v;persist();renderSes()})};
$('sesname').addEventListener('input',()=>{if(se){se.name=$('sesname').value.trim()||'Session';persist()}});
$('sesname').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
$('sesback').onclick=closeSes;
$('sesdel').onclick=()=>{if(!sesDelArm){sesDelArm=true;$('sesdel').classList.add('arm');$('sesdel').setAttribute('aria-label','Tap again to delete');setTimeout(disarmDel,3000);return}
  disarmDel();se.items=[];closeSes()};
$('sesgo').onclick=()=>{const x=se;closeSes();launch(()=>runSession(x))};
/* drill picker: a type, then its drills. Tap to add, as many as fit; the tick goes back to the session. */
const PKG=()=>[...LIB.map(G=>({g:G.g,l:G.items.map(x=>libDrill(x,G))})),{g:'Levels',l:LEVELS.map((_,i)=>levelDrill(i+1))},{g:'Tap tests',l:TESTS.map(testDrill)},...(db.saved.length?[{g:'Saved',l:db.saved.map(savedDrill)}]:[])];
function renderPick(){const G=PKG(),g=pkg==null?null:G[pkg],full=se.items.length>=SMAX;
  $('pktitle').textContent=g?g.g:'Add drills';$('pkcount').textContent=`${se.items.length} of ${SMAX}`;
  $('pklist').innerHTML=`<div class="rows">${g?g.l.map((d,i)=>{const n=se.items.filter(it=>it.kind===d.kind&&it.id===d.id).length;return row(`data-i="${i}"`,nl(shortName(d)),n?`<span class="nv">${n}</span>`:`<span class="tick">${SVGI('M12 5v14M5 12h14')}</span>`,n?'on':'',`${full?' disabled':''} aria-label="Add ${esc(shortName(d))}${n?`, ${n} in the session`:''}"`)}).join('')
    :G.map((x,i)=>row(`data-c="${i}"`,nl(x.g),CHEV)).join('')}</div>`}
function openPick(){pkg=null;renderPick();showPage('pick')}
function closePick(){hidePage('pick');if(!se.items.length)closeSes();else renderSes()}
$('pkdone').onclick=closePick;$('pkback').onclick=()=>{if(pkg==null)closePick();else{pkg=null;renderPick()}};
$('pklist').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.c!=null){pkg=+b.dataset.c;renderPick();$('pick').scrollTop=0;return}
  if(se.items.length>=SMAX)return;const d=ready(PKG()[pkg].l[+b.dataset.i]),c=d.run;
  /* drills are shorter inside a session (3 sets to start with); levels keep their full sets, they count towards the programme */
  const it={kind:d.kind,id:d.id,name:d.name,test:!!c.test,sets:d.kind==='prog'?c.sets:Math.min(3,c.sets)};if(d.kind==='saved')it.cfg={...d.cfg};se.items.push(it);persist();
  renderPick();const f=$('pklist').querySelector(`[data-i="${b.dataset.i}"]`);if(f)f.focus({preventScroll:true})};
