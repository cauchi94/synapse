/* ---------- Yours: unfinished drills, saved drills, then sessions. A tap opens one. ---------- */
/* the small picture of a saved drill: where its cones stand, or its cue when it has none */
const drillTile=cfg=>{const c=ready(savedDrill({id:'',name:'',cfg})).run,P=courtPlaces(c);return needCones(c)?`<span class="tile">${dotPicture(P)}</span>`:poster(c).replace('class="cue','class="tile cue')};
const draftRow=(x,i)=>{const n=draftName(x);return`<div class="nrow"><button class="nmb" data-dr="${i}"><span class="tile">${ICON('edit')}</span>${nl(n,x.edit?'Changes not saved':'Not finished')}</button><button class="icbtn" data-dx="${i}" aria-label="Delete unfinished ${esc(n)}">${ICON('bin')}</button></div>`};
function renderYours(){fixDrafts();const s=db.saved,x=db.sessions,u=db.drafts,none=!s.length&&!db.timers.length&&!x.length&&!u.length;
  $('savedlist').innerHTML=none?`<div class="empty">${coneStack(0,84)}<p>Your own drills go here</p><button class="go" id="bfirst">Build a drill</button></div>`
    :u.map(draftRow).join('')+s.map((d,i)=>row(`data-s="${i}"`,drillTile(d.cfg)+nl(d.name),`<span class="nv">${mins(totalSec(ready(savedDrill(d)).run))}</span>`)).join('');
  $('ivlist').innerHTML=db.timers.map(t=>timerRow(t)).join('');
  $('seslist').innerHTML=x.map((y,i)=>{const R=sesRuns(y);return row(`data-ss="${i}"`,`<span class="tile">${coneStack(Math.min(5,R.length),30,{dy:4})}</span>`+nl(y.name,`${R.length} drill${R.length===1?'':'s'}`),`<span class="nv">${sesMin(y,R)}</span>`)}).join('')}
$('savedlist').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='bfirst')openBuilder({...BASE},'My drill',null);else if(d.dr!=null)openDraft(db.drafts[d.dr]);
  else if(d.dx!=null){if(b.classList.contains('arm')){db.drafts.splice(d.dx,1);persist();renderYours();return}
    const l=b.getAttribute('aria-label');b.classList.add('arm');b.setAttribute('aria-label','Tap again to delete');setTimeout(()=>{b.classList.remove('arm');b.setAttribute('aria-label',l)},3000)}
  else openSheet(savedDrill(db.saved[d.s]),'list')};
$('seslist').onclick=e=>{const b=e.target.closest('[data-ss]');if(b)openSes(db.sessions[b.dataset.ss])};
$('ivlist').onclick=e=>{const b=e.target.closest('[data-iv]');if(b)openTimer(db.timers.find(t=>t.id===b.dataset.iv))};
$('plus').onclick=()=>openOpt($('plus'),{k:'new',title:'New',cur:'',opts:[['drill','Drill','A cue, your cones and your rules'],['timer','Interval timer','Sets, reps and rest, without cues'],['session','Session','Drills and timers in one go']]},(k,v)=>v==='drill'?openBuilder({...BASE},'My drill',null):v==='timer'?newTimer():newSession());
/* ---------- sessions: up to 6 drills or timers in one run, with a break between them ---------- */
const SMAX=6;let se=null,pkg=null,sesDelArm=false;
function itemDrill(it){let d=null;
  if(it.kind==='lib')LIB.forEach(G=>G.items.forEach(x=>{if(x.id===it.id)d=libDrill(x,G)}));
  else if(it.kind==='test'){const t=TESTS.find(x=>x.id===it.id);if(t)d=testDrill(t)}
  else if(it.kind==='prog'){const n=+String(it.id).slice(5);if(LEVELS[n-1])d=levelDrill(n)}
  else if(it.kind==='timer'){const t=db.timers.find(y=>y.id===it.id)||(isObj(it.cfg)&&Array.isArray(it.cfg.blocks)&&it.cfg.blocks.length?{...it.cfg,id:it.id,name:it.name||'Timer'}:null);if(t)d=timerDrill(t)}
  else if(it.kind==='saved'){const x=db.saved.find(y=>y.id===it.id);if(x)d=savedDrill(x);else if(isObj(it.cfg))d=savedDrill({id:it.id,name:it.name||'Drill',cfg:it.cfg})}
  return d}
function itemRun(it){const d=itemDrill(it);if(!d)return null;ready(d,(!!it.test||!!d.cfg.test)&&canTest(d.cfg));const c=d.run;if(+it.sets>0&&it.kind!=='timer')c.sets=Math.min(20,+it.sets);return{it,d,c}}
const sesRuns=x=>x.items.map(itemRun).filter(Boolean);
const sesTime=(x,R)=>R.reduce((t,o,i)=>t+totalSec(o.c)-(i?+o.c.ready:0),0)+x.brk*Math.max(0,R.length-1);
const sesMin=(x,R)=>mins(sesTime(x,R));
function newSession(){const x={id:'s-'+Date.now(),name:'Session '+(db.sessions.length+1),brk:60,items:[]};db.sessions.push(x);openSes(x);openPick()}
function disarmDel(){sesDelArm=false;$('sesdel').classList.remove('arm');$('sesdel').setAttribute('aria-label','Delete session')}
function openSes(x){se=x;disarmDel();$('sesname').value=x.name;renderSes();showPage('sess')}
function closeSes(){if(se&&!se.items.length)db.sessions=db.sessions.filter(x=>x!==se);se=null;persist();hidePage('sess');redraw()}
const nums=(a,x)=>[...new Set([...a,x])].sort((p,q)=>p-q);
const setsOpt=(o,i)=>({k:'sets-'+i,title:'Sets',cur:String(o.c.sets),opts:nums([1,2,3,4,5,6],o.c.sets).map(n=>[String(n),String(n)])});
const brkOpt=()=>({k:'brk',title:'Rest between drills',pic:ICON('rest'),cur:String(se.brk),opts:nums([15,30,45,60,90,120,180],se.brk).map(n=>[String(n),n+' s'])});
function renderSes(){if(!se)return;se.items=se.items.filter(it=>itemDrill(it));const R=sesRuns(se),short=R.find(o=>needCones(o.c)>db.cones.length);
  $('sesbody').innerHTML=R.map((o,i)=>{const n=esc(shortName(o.d));return`<div class="nrow sesrow">${poster(o.c).replace('class="cue','class="tile cue')}<span class="nl"><button data-nm="${i}" aria-label="${n}. Open">${n}</button>${o.d.kind==='timer'?`<small>${parts([['sets',o.c.sets],['time',mins(timerSec(o.c))]])}</small>`:`<button class="sets" data-o="sets-${i}" aria-label="${n}: ${o.c.sets} sets. Change">${parts([['sets',o.c.sets],o.c.test?['taps',o.c.reps]:['work',o.c.work+' s']])}</button>`}</span><button class="icbtn" data-up="${i}" aria-label="Move ${n} up"${i?'':' disabled'}>${ICON('up')}</button><button class="icbtn" data-rm="${i}" aria-label="Remove ${n}">${ICON('minus')}</button></div>`}).join('')
    +(R.length<SMAX?row('id="sesadd"',`<span class="tile">${ICON('plus')}</span>`+nl('Add a drill'),''):'')+(R.length>1?optHtml([brkOpt()]):'')
    +(short?`<p class="need">${esc(`${shortName(short.d)} needs ${needCones(short.c)} cones, you have ${db.cones.length}.`)}</p>`:'');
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
$('sesgo').onclick=()=>{const x=se;closeSes();tab('home');{const C=sesRuns(x).map(o=>o.c);careful(C,()=>meetMoves(C,()=>launch(()=>runSession(x))))}};
/* drill picker: a type, then its drills. Tap to add, as many as fit; the tick goes back to the session. */
const PKG=()=>[...LIB.map(G=>({g:G.g,l:G.items.map(x=>libDrill(x,G))})),{g:'Levels',l:LEVELS.map((_,i)=>levelDrill(i+1))},{g:'Tap tests',l:TESTS.map(testDrill)},...(db.saved.length?[{g:'Saved',l:db.saved.map(savedDrill)}]:[]),...(db.timers.length?[{g:'Timers',l:db.timers.map(timerDrill)}]:[])];
function renderPick(){const G=PKG(),g=pkg==null?null:G[pkg],full=se.items.length>=SMAX;
  $('pktitle').textContent=g?g.g:'Add drills';$('pkcount').textContent=`${se.items.length} of ${SMAX}`;
  $('pklist').innerHTML=g?g.l.map((d,i)=>{const n=se.items.filter(it=>it.kind===d.kind&&it.id===d.id).length;return row(`data-i="${i}"`,poster(d.cfg).replace('class="cue','class="tile cue')+nl(shortName(d)),n?`<span class="nv">${n} added</span>`:`<span class="tick">${ICON('plus')}</span>`,n?'on':'',`${full?' disabled':''} aria-label="Add ${esc(shortName(d))}${n?`, ${n} in the session`:''}"`)}).join('')
    :G.map((x,i)=>row(`data-c="${i}"`,poster(x.l[0].cfg).replace('class="cue','class="tile cue')+nl(x.g),CHEV)).join('')}
function openPick(){pkg=null;renderPick();showPage('pick')}
function closePick(){hidePage('pick');if(!se.items.length)closeSes();else renderSes()}
$('pkdone').onclick=closePick;$('pkback').onclick=()=>{if(pkg==null)closePick();else{pkg=null;renderPick()}};
$('pklist').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.c!=null){pkg=+b.dataset.c;renderPick();$('pick').scrollTop=0;return}
  if(se.items.length>=SMAX)return;const d=ready(PKG()[pkg].l[+b.dataset.i]),c=d.run;
  /* drills are shorter inside a session (3 sets to start with); levels keep their full sets, they count towards the programme */
  const it={kind:d.kind,id:d.id,name:d.name,test:!!c.test,sets:d.kind==='prog'?c.sets:Math.min(3,c.sets)};if(d.kind==='timer')delete it.sets;if(d.kind==='saved'||d.kind==='timer')it.cfg={...d.cfg};se.items.push(it);persist();
  renderPick();const f=$('pklist').querySelector(`[data-i="${b.dataset.i}"]`);if(f)f.focus({preventScroll:true})};
