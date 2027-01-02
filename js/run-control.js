function runSession(x){const items=sesRuns(x);if(!items.length)return;ses={x,items,i:0,recs:[],t0:Date.now()};start(items[0].d,items[0].c,true)}
/* break screen: what comes next. When the cones have to move, they glide to their new places on the court behind. */
const setKey=o=>o.c.test||o.c.mode==='timer'||isArr(o.c)?'':setupGeo(o.c).G+'|'+o.c.dist+'|'+(isColLay(o.c)||needCones(o.c)?'c':'m');
function breakInfo(){const o=ses.items[ses.i],k=setKey(o),prev=ses.items.slice(0,ses.i).map(setKey).filter(Boolean).pop();
  $('brktx').textContent=(ses.i&&k&&k!==prev?`Move your cones: ${fmtM(o.c.dist)} away. `:'')+(o.c.test?'On the phone: tap toward where you would go. ':'')+ruleLine(o.c)+'.';$('run').classList.add('brk')}
let startNo=0;
async function start(d,c,inSes){const my=++startNo;if(!inSes)ses=null;const brk=ses&&ses.i>0;drill=d;cfg=prepare(c);setsDone=0;calls=0;trials=[];early=0;phase='';
  if(brk){segInit();stopLabel();document.body.classList.add('away');$('run').classList.add('show','idle');idle('','','')}/* stay on the run screen between drills */
  if(!brk)say(' ');/* iPhone allows the voice only if it first speaks inside the tap itself, so this comes before any await */
  try{if(ac&&ac.state==='closed')ac=null;ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.onstatechange=soundCut;
    await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,400))])}catch(e){ac=null}
  if(my!==startNo)return;/* a second tap on Start took over */
  running=true;runT0=rnow();keepAwake();const tm=cfg.mode==='timer';$('run').classList.toggle('tm',tm);$('run').classList.toggle('slow',!!cfg.slow);if(tm)timerStart();document.body.classList.add('away');big.size();layHome(cfg);$('run').classList.add('show');$('run').classList.toggle('edge',!!cfg.periph);$('fb').textContent='';$('secs').textContent='';
  segInit();stopLabel();secTick();
  cfg.ready=cfg.slow?10:tm&&cfg.warm?0:Math.min(+cfg.ready||0,readyCap());
  if(ses){breakInfo();const m=`Drill ${ses.i+1} of ${ses.items.length}`;if(brk)say('Next: '+shortName(d).replace(/\s*\/\s*/g,' ').replace(/\+/g,'and'));
    countdown(brk?ses.x.brk:Math.max(3,cfg.ready),m,shortName(d),()=>runSet(1),brk?'rest':true);return}
  if(!cfg.ready&&oppRule(cfg)){$('run').classList.add('idle');courtCount('ready',1,rnow()+1000);big.txt='';idle(`Set 1 of ${cfg.sets}`,'','');showRule();later(()=>{if(running)runSet(1)},1000);return}
  if(tm&&cfg.ready)say('First, '+timerNext('First',0).b.name);
  countdown(cfg.ready,`Set 1 of ${cfg.sets}`,'Get ready',()=>runSet(1),true)}
function secTick(){if(!running)return;if(document.hidden)pauseRun();if(inSet&&setEnd)arc((setEnd-rnow())/cfg.work/1000);$('secs').textContent=setEnd?Math.max(0,Math.ceil((setEnd-rnow())/1000)):'';later(secTick,200)}
/* Pause. A tap-test set is timed to the millisecond, so it can only be stopped; its get ready and rest can be paused. */
const canPause=()=>running&&!paused&&!(cfg.test&&inSet);
/* play and pause are the same two shapes, four corners each, so one can turn into the other */
const TWO={pause:[[7,5],[10.5,5],[10.5,19],[7,19],[13.5,5],[17,5],[17,19],[13.5,19]],play:[[8,4.5],[14,8.25],[14,15.75],[8,19.5],[14,8.25],[20,12],[20,12],[14,15.75]]};
const twoD=(a,b,k)=>{const p=a.map((q,i)=>q.map((v,j)=>+(v+(b[i][j]-v)*k).toFixed(2)).join(' '));return`M${p.slice(0,4).join('L')}zM${p.slice(4).join('L')}z`};
const RUN_I={pause:`<path d="${twoD(TWO.pause,TWO.pause,1)}"/>`,stop:'<path d="M6 6h12v12H6z"/>',play:`<path d="${twoD(TWO.play,TWO.play,1)}"/>`};
const runIcon=(b,i,label)=>{b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${RUN_I[i]}</svg>`;b.setAttribute('aria-label',label)};
function turnIcon(b,from,to,label){runIcon(b,to,label);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const p=b.querySelector('path'),t0=performance.now(),step=()=>{if(!p.isConnected)return;const k=Math.min(1,(performance.now()-t0)/200);p.setAttribute('d',twoD(TWO[from],TWO[to],1-(1-k)**3));if(k<1)requestAnimationFrame(step)};step()}
function stopLabel(){if(cfg.test&&inSet)runIcon($('stop'),'stop','Stop');else runIcon($('stop'),'pause','Pause')}
const endRun=()=>{if(setsDone>0||trials.length>=3)finish(true);else if(ses&&ses.recs.length){halt();showSesSummary()}else halt()};
function pausedView(){clearTimeout(cinT);cinT=0;$('pword').className='';$('pword').textContent='Paused';turnIcon($('presume'),'pause','play','Resume');
  const s=setEnd?Math.max(0,Math.ceil((setEnd-rnow())/1000)):0;$('pinfo').textContent=inSet?`Set ${inSet} of ${cfg.sets}${s?`, ${s} s left`:''}`:''}
function pauseRun(at){if(!canPause())return;pauseAt=at||Date.now();paused=true;timers.forEach(e=>clearTimeout(e.id));
  try{speechSynthesis.cancel()}catch(e){}pausedView();$('paused').hidden=false;$('run').classList.add('paused');$('presume').focus({preventScroll:true})}
function goOn(){cinT=0;skew+=Date.now()-pauseAt;paused=false;$('paused').hidden=true;$('run').classList.remove('paused');
  if(inSet&&resumeCue){/* mid-set: drop the half-shown cue and start with a fresh one */timers=[];clearCall();paint();$('fix').hidden=true;$('tag').textContent='';
    beep(990,.25);secTick();later(resumeCue,400)}
  else timers.forEach(arm)}
function resumeRun(){if(!paused)return;if(cinT){pausedView();return}
  wakeAudio();keepAwake();
  if(!(inSet&&resumeCue)){goOn();return}/* get ready and rest carry on at once */
  let s=cfg.slow?5:3;$('pinfo').textContent=cfg.slow?slowReady(cfg):'Back to the middle';turnIcon($('presume'),'play','pause','Pause');$('pword').className='num';
  const t=()=>{if(s<=0){goOn();return}$('pword').textContent=s;beep(660,.12);s--;cinT=setTimeout(t,1000)};t()}
async function keepAwake(){if(wake&&!wake.released)return;try{const w=await navigator.wakeLock?.request('screen');if(running&&!(wake&&!wake.released))wake=w||null;else w?.release()}catch(e){}}
$('stop').onclick=()=>{if(strayClick($('stop')))return;if(canPause())pauseRun();else if(running)endRun()};
$('pend').onclick=endRun;$('presume').onclick=resumeRun;
/* a call can take the sound while the page stays on screen: pause, unless the sound is back within a second. Our own voice never counts. */
function soundCut(){const look=()=>{if(!ac||ac.state!=='interrupted'||!canPause())return;if(window.speechSynthesis?.speaking)setTimeout(look,500);else pauseRun()};
  if(ac&&ac.state==='interrupted')setTimeout(look,1000)}
/* a phone call or a locked screen pauses the drill instead of losing it */
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(cinT)pausedView();else pauseRun()}else if(running&&!paused)keepAwake()});
/* offline: only on the app's own site, where a service worker can run */
if('serviceWorker' in navigator&&/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)){
  $('offrow').hidden=false;navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offstate').textContent='Ready'}).catch(()=>{$('offstate').textContent='Not available'})}
