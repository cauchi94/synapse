/* ---------- Home: the path of your ten levels, and Start on the one you are at ---------- */
const big=new Path($('court'),{centre:'puck'}),low=()=>innerHeight<720;
Object.defineProperty(big,'maxw',{get:()=>innerWidth>=700&&innerHeight>=600?640:430});/* wider on a tablet */
const keyDrill=k=>{const t=TESTS.find(x=>x.id===k);if(t)return testDrill(t);return itemDrill({kind:/^prog-/.test(k)?'prog':/^i-/.test(k)?'timer':'lib',id:k})||itemDrill({kind:'saved',id:k})};
/* where Home stands after something changed: back at your level */
function fillQuick(){if(db.steady)return;big.cam.to(db.level-1)}

/* days trained in the week that starts w weeks before this one: Monday first */
const dayStart=(w,i=0)=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate()-(n.getDay()+6)%7+7*w+i).getTime()};
const weekDays=w=>[0,1,2,3,4,5,6].map(i=>db.hist.some(e=>e.t>=dayStart(w,i)&&e.t<dayStart(w,i+1)));
const daysTx=n=>`${n} day${n===1?'':'s'}`;
let shownDays=null,shownSharp=null;
function renderWeekStack(){const n=weekDays(0).filter(Boolean).length,drop=shownDays!=null&&n>shownDays;shownDays=n;
  $('wk').innerHTML=coneStack(n,50,{drop,dy:low()?6.5:7})+`<span>${n?daysTx(n)+' this week':'No training yet this week'}</span>`;$('wk').setAttribute('aria-label',`${n?daysTx(n):'No days'} trained this week. See your weeks`)}

/* how big the drill's court is drawn, so its widest cone stays on the screen */
const courtFit=P=>Math.min(1.03,.86/Math.max(.1,...P.map(p=>Math.abs(p.x))),low()?.82:9);
const HOME_CY=()=>db.steady&&innerHeight>=500?.5:innerHeight<500?.6:low()?.66:.625;
let homeP=[];
function layHome(c,drop){homeP=courtPlaces(c);big.lay(homeP,drop)}
function homeView(){if(db.steady)big.nerve.jump(0);else big.nerve.to(1);big.pitch.to(db.steady?HOME_PITCH:PATH_PITCH);big.yaw.set(120).to(0);big.scale.to(db.steady?courtFit(homeP):low()?.86:1);big.cy.to(HOME_CY());big.puckR.to(.33);big.puckH.to(.13);big.txt='Start';big.arc=null;big.ring.to(0);$('trstart').style.top=HOME_CY()*100+'dvh';big.wake()}

/* how far your level's fibre has grown towards the next one: half way after one sharp session, connected after two in a row */
const linkNow=()=>{const last=db.hist.filter(e=>e.level===db.level&&(e.test||e.worst!=null)).pop(),a=advice();return a.t==='up'||(db.snooze&&db.snooze.startsWith(db.level+'u')&&last&&sharp(last))?1:db.level<10&&last&&sharp(last)?.5:0};
const here=()=>clamp(Math.round(big.cam.t),0,9)+1;
let shownAt=0;
function renderHome(){renderWeekStack();$('stpick').hidden=!db.steady;$('cells').hidden=$('swipe').inert=!!db.steady;if(db.steady)return steadyHome();big.link.to(linkNow());homeView();renderHere()}
/* the words on top belong to the level under Start */
function renderHere(){if(db.steady)return;const n=here(),t=ready(levelDrill(n)),c=t.run,a=advice(),mine=n===db.level,ask=mine&&a.dir,need=needCones(c),bad=need>db.cones.length;
  const w=$('what');if(shownAt&&shownAt!==n&&!calm())w.animate([{opacity:0,transform:`translateY(${n>shownAt?-10:10}px)`},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.23,1,.32,1)'});shownAt=n;
  big.off=bad;big.ask=!!ask;$('trstart').disabled=bad;$('trstart').setAttribute('aria-label',`Start level ${n}, ${LEVELS[n-1].name}`);
  $('upt').textContent=ask?(a.dir>0?`Level ${n+1} is ready`:`Drop to level ${n-1}?`):LEVELS[n-1].name;
  $('trsetup').hidden=!!ask;$('trmeta').innerHTML=`Level ${n}`+parts([['sets',c.sets],['time',mins(totalSec(c))]]);$('trsetup').setAttribute('aria-label',`Level ${n}, ${c.sets} sets, ${mins(totalSec(c))}. Change`);
  $('upn').textContent=ask?(a.dir>0?'You made the connection':'Your last session was rough. That’s normal.'):!mine?(n<db.level?'Connected':''):n===10?'The last level':linkNow()>=.5?`One more sharp session to level ${n+1}`:`Two sharp sessions to level ${n+1}`;
  $('up').hidden=!ask;if(ask){$('upMove').textContent=a.dir>0?'Move up':'Move down';$('upNot').textContent=a.dir>0?'Not yet':'Stay here'}
  const o=ask?null:alsoDrill();$('again').hidden=!o;if(o){const nm=esc(shortName(o));$('again').innerHTML=(o.kind==='timer'?ICON('timer'):poster(o.cfg))+`<span>${nm}</span>`;$('again').setAttribute('aria-label',`${nm}, your last pick. Open`)}
  $('tohere').hidden=mine;$('tohere').classList.toggle('dn',n>db.level);
  $('trneed').hidden=!bad;if(bad)$('trneed').innerHTML=`Needs ${need} cones, you have ${db.cones.length}. <button data-cones>Add cones</button>`;big.headY=w.getBoundingClientRect().bottom;big.wake()}
/* steady mode has no levels: the drill you picked stands on its court, and the others are one tap away */
function steadyHome(){const d=ready(steadyDrill()),c=d.run,need=needCones(c),bad=need>db.cones.length;shownAt=0;layHome(c);homeView();big.off=bad;big.ask=false;
  $('trstart').disabled=bad;$('trstart').setAttribute('aria-label',`Start ${d.name}`);$('upt').textContent=d.name;$('trsetup').hidden=false;$('trmeta').innerHTML=parts([['sets',c.sets],['time',mins(totalSec(c))]]);
  $('trsetup').setAttribute('aria-label',`${c.sets} sets, ${mins(totalSec(c))}. Change`);$('upn').textContent=seated(c)?'Sitting':'Standing at a worktop';for(const k of['up','again','tohere'])$(k).hidden=true;
  $('trneed').hidden=!bad;if(bad)$('trneed').innerHTML=`Needs ${need} cones, you have ${db.cones.length}. <button data-cones>Add cones</button>`;
  $('stpick').innerHTML=LIB.find(G=>G.slow).items.map(it=>`<button class="key" data-s="${it.id}" aria-pressed="${it.id===d.id}">${esc(it.name)}</button>`).join('');big.headY=$('what').getBoundingClientRect().bottom;big.wake()}
$('stpick').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;setCur(itemDrill({kind:'lib',id:b.dataset.s}));renderHome();$('stpick').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
/* Sharpness is the Reaction test's, or your latest test when you never took that one */
const sharpKey=()=>{const R=db.hist.filter(e=>e.test&&e.done>=1&&e.acc!=null);return R.some(e=>e.key===TESTS[0].id)?TESTS[0].id:R.length?R[R.length-1].key:null};

function walkTo(n){if(db.steady)return;big.cam.set(42).to(clamp(n,1,10)-1);renderHere()}
/* a finger walks you along the path; let go and the nearest level comes under Start */
{const sw=$('swipe');let g=null;
  sw.onpointerdown=e=>{if(db.steady)return;g={y:e.clientY,x:e.clientX,at:big.cam.x,h:[[e.timeStamp,e.clientY]]};grip(sw,e)};
  sw.onpointermove=e=>{if(!g)return;const dy=e.clientY-g.y;if(!g.on&&Math.abs(dy)<6)return;g.on=true;g.h=[...g.h,[e.timeStamp,e.clientY]].slice(-5);const was=here();big.cam.jump(clamp(g.at+dy/big.stepPx(),-.25,9.25));big.wake();if(here()!==was)renderHere()};
  sw.onpointerup=sw.onpointercancel=e=>{if(!g)return;const a=g.h[0],b=g.h[g.h.length-1],v=b[0]>a[0]&&e.timeStamp-b[0]<60?(b[1]-a[1])/(b[0]-a[0]):0,on=g.on;g=null;
    if(!on){const x=e.clientX,y=e.clientY,b=[...$('cells').children].find(o=>{if(+o.style.opacity<.3)return false;const r=o.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom});if(b)return b.click();const n=big.hit(e.clientX-big.cv.offsetLeft,e.clientY);if(n&&n!==here())walkTo(n);return}
    walkTo(Math.round(big.cam.x+clamp(v*1.1,-2.4,2.4))+1)}}
$('swipe').addEventListener('wheel',e=>{if(Math.abs(e.deltaY)<8||big.wheelT>e.timeStamp)return;big.wheelT=e.timeStamp+260;walkTo(here()-Math.sign(e.deltaY))},{passive:true});
addEventListener('keydown',e=>{if(document.body.dataset.tab!=='home'||openPages.length||running||!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();walkTo(here()+(e.key==='ArrowUp'?1:-1))});
/* Start goes down under the finger */
$('trstart').addEventListener('pointerdown',()=>{if($('trstart').disabled)return;big.puckH.to(.02);big.wake()});
for(const t of['pointerup','pointercancel','pointerleave'])$('trstart').addEventListener(t,()=>{if(!running){big.puckH.to(.13);big.wake()}});
$('trstart').onclick=()=>go(db.steady?steadyDrill():levelDrill(here()));
$('trsetup').onclick=()=>openSheet(db.steady?steadyDrill():levelDrill(here()),'home');
$('again').onclick=()=>{const d=alsoDrill();if(d)openSheet(d,'home')};
$('trneed').onclick=e=>{if(e.target.closest('[data-cones]'))openSettings()};
$('wk').onclick=()=>{prView='weeks';tab('progress')};$('tohere').onclick=()=>walkTo(db.level);
$('cells').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.n)walkTo(+b.dataset.n);else openSheet(testDrill(TESTS[0]),'home')};
$('cells').addEventListener('focusin',e=>{const n=+e.target.dataset.n;if(n&&e.target.matches(':focus-visible')&&n!==here())walkTo(n)});
/* the spark jumps the gap, and the next cell lights up */
$('upMove').onclick=()=>{const up=advice().dir>0;setLevel(db.level+advice().dir);big.link.jump(0);if(up)big.spark(db.level-1);walkTo(db.level);renderHome()};
$('upNot').onclick=()=>{db.snooze=advice().key;persist();renderHome()};
addEventListener('resize',()=>{if(document.body.dataset.tab==='home'&&!running)homeView()});

/* ---------- the same court during a run: from above in the countdown, lower and turning in a rest ---------- */
function courtCount(kind,sec,end){const P=homeP;big.off=false;big.ask=false;big.nerve.to(0);big.ring.to(0);big.cy.to(.53);big.puckH.to(.1);
  if(kind==='rest'){big.pitch.to(.72);big.scale.to(courtFit(P)*.97);big.puckR.to(.5);big.yaw.set(2).to(.5)}
  else{big.pitch.to(TOP_PITCH);big.yaw.set(120).to(0);big.scale.to(courtFit(P)*1.1);big.puckR.to(.56)}
  big.arc=()=>(end-rnow())/1000/sec;big.arcEvery=calm()?500:50;big.wake()}
