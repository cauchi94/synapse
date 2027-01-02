/* ---------- Home: your week, your drill on its court, Start ---------- */
const big=new Court($('court'),{centre:'puck'}),low=()=>innerHeight<720;
Object.defineProperty(big,'maxw',{get:()=>innerWidth>=700&&innerHeight>=600?640:430});/* wider on a tablet */
/* the drills a swipe away: your level, what you ran last, what you saved, then a few to try. The order only changes after a run. */
const QUICK=6,SUGGEST=['l-arr','l-odd','l-nogo','l-memcol','l-per'];
let quick=[];
const keyDrill=k=>{const t=TESTS.find(x=>x.id===k);if(t)return testDrill(t);return itemDrill({kind:/^prog-/.test(k)?'prog':/^i-/.test(k)?'timer':'lib',id:k})||itemDrill({kind:'saved',id:k})};
const sameDrill=(a,b)=>a.kind===b.kind&&a.id===b.id;
function fillQuick(){const L=[],add=d=>{if(d&&!d.cfg.test&&L.length<QUICK&&!L.some(x=>sameDrill(x,d)||shortName(x)===shortName(d)))L.push(d)},cur=curDrill();
  if(db.steady){LIB.filter(G=>G.slow).forEach(G=>G.items.forEach(it=>add(libDrill(it,G))));add(cur);quick=L;return}
  add(levelDrill(db.level));add(cur);for(let i=db.hist.length-1;i>=0&&L.length<QUICK-2;i--)if(!db.hist[i].test)add(keyDrill(db.hist[i].key));
  db.saved.slice(-2).reverse().forEach(s=>add(savedDrill(s)));SUGGEST.forEach(k=>add(keyDrill(k)));quick=L}
const quickAt=()=>{const c=curDrill();let i=quick.findIndex(x=>sameDrill(x,c));if(i<0){quick.splice(1,0,c);quick.length=Math.min(quick.length,QUICK);i=1}return i};

/* days trained in the week that starts w weeks before this one: Monday first */
const dayStart=(w,i=0)=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate()-(n.getDay()+6)%7+7*w+i).getTime()};
const weekDays=w=>[0,1,2,3,4,5,6].map(i=>db.hist.some(e=>e.t>=dayStart(w,i)&&e.t<dayStart(w,i+1)));
const daysTx=n=>`${n} day${n===1?'':'s'}`;
let shownDays=null,shownSharp=null;
function renderWeekStack(){const n=weekDays(0).filter(Boolean).length,drop=shownDays!=null&&n>shownDays;shownDays=n;
  $('wk').innerHTML=coneStack(n,50,{drop,dy:low()?6.5:7})+`<span>${n?daysTx(n)+' this week':'No training yet this week'}</span>`;$('wk').setAttribute('aria-label',`${n?daysTx(n):'No days'} trained this week. See your weeks`)}

/* how big the drill's court is drawn, so its widest cone stays on the screen */
const courtFit=P=>Math.min(1.03,.86/Math.max(.1,...P.map(p=>Math.abs(p.x))),low()?.82:9);
const HOME_CY=()=>low()?.505:.5;
let homeP=[];
function layHome(c,drop){homeP=courtPlaces(c);big.lay(homeP,drop)}
function homeView(){big.pitch.to(HOME_PITCH);big.yaw.set(120).to(0);big.scale.to(courtFit(homeP));big.cy.to(HOME_CY());big.puckR.to(.33);big.puckH.to(.13);big.txt='Start';big.arc=null;$('trstart').style.top=HOME_CY()*100+'dvh';big.wake()}

let trackX=0;
function renderStrip(at){const t=$('trk'),names=quick.map(shortName);t.classList.remove('drag');
  if([...t.children].map(b=>b.textContent).join('|')!==names.join('|'))t.innerHTML=names.map((n,j)=>`<button data-j="${j}">${esc(n)}</button>`).join('');
  [...t.children].forEach((b,j)=>{if(j===at)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
  trackX=t.children[0].offsetLeft-t.children[at].offsetLeft;t.style.transform=`translateX(${trackX}px)`}
function renderHome(drop){const t=ready(curDrill()),c=t.run,a=advice(),need=needCones(c),bad=need>db.cones.length,mine=t.kind==='prog'&&t.level===db.level,ask=mine&&a.dir;
  if(!quick.length)fillQuick();renderWeekStack();layHome(c,drop);homeView();
  /* the line round Start: half full after one sharp session at your level, full when the next level is ready */
  const last=db.hist.filter(e=>e.level===db.level&&(e.test||e.worst!=null)).pop();
  big.ring.to(!mine?0:a.t==='up'?1:db.level<10&&last&&sharp(last)?.5:0);big.off=bad;
  $('trstart').disabled=bad;$('trstart').setAttribute('aria-label',`Start ${shortName(t)}`);
  $('strip').hidden=$('trsetup').hidden=$('duo').hidden=!!ask;$('upt').hidden=$('upn').hidden=$('up').hidden=!ask;
  if(ask){$('upt').textContent=a.dir>0?`Level ${db.level+1} is ready`:`Drop to level ${db.level-1}?`;$('upn').textContent=a.dir>0?LEVELS[db.level].name:'Your last session was rough. That’s normal.';$('upMove').textContent=a.dir>0?'Move up':'Move down';$('upNot').textContent=a.dir>0?'Not yet':'Stay here'}
  else renderStrip(quickAt());
  $('trmeta').textContent=`${t.kind==='prog'?'Level '+t.level:t.kind==='saved'?'Yours':t.group}, ${c.sets} set${c.sets>1?'s':''}, ${mins(totalSec(c))}`;$('trsetup').setAttribute('aria-label',`${$('trmeta').textContent}. Change`);
  $('trneed').hidden=!bad;if(bad)$('trneed').innerHTML=`Needs ${need} cones, you have ${db.cones.length}. <button data-cones>Add cones</button>`;
  const key=sharpKey(),s=key&&steady(key);$('duo').classList.toggle('first',s==null);if(s!=null){if(!$('toprog').firstChild)$('toprog').innerHTML='<b></b><span>Sharpness</span>';
    if(s!==shownSharp){rollTo($('toprog').firstChild,s,shownSharp??s);shownSharp=s}}}
/* Sharpness on Home is the Reaction test's, or your latest test when you never took that one */
const sharpKey=()=>{const R=db.hist.filter(e=>e.test&&e.done>=1&&e.acc!=null);return R.some(e=>e.key===TESTS[0].id)?TESTS[0].id:R.length?R[R.length-1].key:null};

function turnTo(j,dir){big.yaw.v=dir*6;setCur(quick[(j+quick.length)%quick.length]);renderHome()}
$('trk').onclick=e=>{const b=e.target.closest('[data-j]');if(!b)return;const j=+b.dataset.j,at=quickAt();if(j!==at)turnTo(j,j>at?1:-1)};
/* the court turns under the finger; far enough, or fast enough, and the next drill comes round */
{const sw=$('swipe');let g=null;
  sw.onpointerdown=e=>{if($('strip').hidden)return;g={x:e.clientX,yaw:big.yaw.x,h:[[e.timeStamp,e.clientX]]};grip(sw,e)};
  sw.onpointermove=e=>{if(!g)return;const dx=e.clientX-g.x;g.h=[...g.h,[e.timeStamp,e.clientX]].slice(-5);big.yaw.jump(g.yaw-dx/210);big.wake();$('trk').classList.add('drag');$('trk').style.transform=`translateX(${trackX+dx*.7}px)`};
  sw.onpointerup=sw.onpointercancel=e=>{if(!g)return;const dx=e.clientX-g.x,a=g.h[0],b=g.h[g.h.length-1],v=b[0]>a[0]&&e.timeStamp-b[0]<60?(b[1]-a[1])/(b[0]-a[0]):0,up=e.type==='pointerup';g=null;
    if(up&&Math.abs(dx)<6)big.hop(e.clientX,e.clientY);
    big.yaw.to(0);big.yaw.v=-v*4.5;
    if(up&&(Math.abs(dx)>70||(Math.abs(v)>.4&&v*dx>0))){setCur(quick[(quickAt()+(dx<0?1:-1)+quick.length)%quick.length]);renderHome()}else renderStrip(quickAt());big.wake()}}
addEventListener('keydown',e=>{if(document.body.dataset.tab!=='home'||openPages.length||running||$('strip').hidden||!/^Arrow(Left|Right)$/.test(e.key))return;const d=e.key==='ArrowRight'?1:-1;turnTo(quickAt()+d,d)});
/* Start goes down under the finger */
$('trstart').addEventListener('pointerdown',()=>{if($('trstart').disabled)return;big.puckH.to(.02);big.wake()});
for(const t of['pointerup','pointercancel','pointerleave'])$('trstart').addEventListener(t,()=>{if(!running){big.puckH.to(.13);big.wake()}});
$('trstart').onclick=()=>go(curDrill());
$('trsetup').onclick=()=>openSheet(curDrill(),'home');
$('trneed').onclick=e=>{if(e.target.closest('[data-cones]'))openSettings()};
$('wk').onclick=()=>{prView='weeks';tab('progress')};$('toprog').onclick=()=>{prView='speed';pKey=sharpKey();tab('progress')};$('totest').onclick=()=>openTests();
$('upMove').onclick=()=>{big.yaw.v=7;setLevel(db.level+advice().dir);fillQuick();renderHome()};
$('upNot').onclick=()=>{db.snooze=advice().key;persist();renderHome()};
addEventListener('resize',()=>{if(document.body.dataset.tab==='home'&&!running)homeView()});

/* ---------- the same court during a run: from above in the countdown, lower and turning in a rest ---------- */
function courtCount(kind,sec,end){const P=homeP;big.off=false;big.ring.to(0);big.cy.to(.53);big.puckH.to(.1);
  if(kind==='rest'){big.pitch.to(.72);big.scale.to(courtFit(P)*.97);big.puckR.to(.5);big.yaw.set(2).to(.5)}
  else{big.pitch.to(TOP_PITCH);big.yaw.set(120).to(0);big.scale.to(courtFit(P)*1.1);big.puckR.to(.56)}
  big.arc=()=>(end-rnow())/1000/sec;big.arcEvery=calm()?500:50;big.wake()}
