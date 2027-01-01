function runSession(x){const items=sesRuns(x);if(!items.length)return;ses={x,items,i:0,recs:[],t0:Date.now()};start(items[0].d,items[0].c,true)}
/* break screen: what comes next, and a map when the cones have to move */
const setKey=o=>o.c.test||isArr(o.c)?'':setupGeo(o.c).G+'|'+o.c.dist+'|'+(isColLay(o.c)||needCones(o.c)?'c':'m');
const tapSay=c=>c.test?'On the phone: tap toward where you would go. ':'';
function breakInfo(){const o=ses.items[ses.i],k=setKey(o),prev=ses.items.slice(0,ses.i).map(setKey).filter(Boolean).pop();
  $('brkmap').innerHTML=ses.i&&k&&k!==prev?setupSvg(setupGeo(o.c),o.c.dist):'';$('brktx').textContent=tapSay(o.c)+(o.c.test?describe(o.c).replace(SUB.colour,'').trim():describe(o.c));$('run').classList.add('brk')}
async function start(d,c,inSes){if(!inSes)ses=null;const brk=ses&&ses.i>0;drill=d;cfg={...c};if(cfg.gmax<cfg.gmin)cfg.gmax=cfg.gmin;cfg=seqWork(cfg);if(isArr(cfg))cfg.cones=dirsOf(cfg)===2?'2':'4';runLay=layoutOf(cfg);if(layoutAllowed(cfg))cfg.cones=conesFor(runLay);setsDone=0;calls=0;trials=[];early=0;phase='';
  if(brk){segInit();stopLabel();idle('','','');$('run').classList.add('show')}/* stay on the run screen between drills */
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();await ac.resume()}catch(e){ac=null}
  if(!brk)say(' ');try{wake=await navigator.wakeLock?.request('screen')}catch(e){wake=null}
  running=true;$('run').classList.add('show');$('run').classList.toggle('multi',cfg.mode==='multi');$('fb').textContent='';$('secs').textContent='';
  segInit();stopLabel();secTick();
  cfg.ready=Math.min(+cfg.ready||0,readyCap());
  if(ses){breakInfo();const m=`Drill ${ses.i+1} of ${ses.items.length}`;if(brk)say('Next: '+d.name.replace(/\s*\/\s*/g,' ').replace(/\+/g,'and'));
    countdown(brk?ses.x.brk:Math.max(3,cfg.ready),m,d.name,()=>runSet(1),brk?'rest':true);return}
  if(!cfg.ready&&oppRule(cfg)){idle(`Set 1 of ${cfg.sets}`,'','');showRule();later(()=>{if(running)runSet(1)},1000);return}
  countdown(cfg.ready,`Set 1 of ${cfg.sets}`,cfg.test?'Tap test: get ready':'Get ready',()=>runSet(1),true)}
function secTick(){if(!running)return;if(inSet&&setEnd)segTo(inSet,Math.min(100,Math.max(0,100-(setEnd-rnow())/cfg.work/10)),true);$('secs').textContent=setEnd?Math.max(0,Math.ceil((setEnd-rnow())/1000)):'';later(secTick,200)}
/* Pause. A tap-test set is timed to the millisecond, so it can only be stopped; its get ready and rest can be paused. */
const canPause=()=>running&&!paused&&!(cfg.test&&inSet);
const RUN_I={pause:'<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>',stop:'<path d="M6 6h12v12H6z"/>',play:'<path d="M8 4.5v15L20 12z"/>'};
const runIcon=(b,i,label)=>{b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${RUN_I[i]}</svg>`;b.setAttribute('aria-label',label)};
runIcon($('pend'),'stop','End session');
function stopLabel(){if(cfg.test&&inSet)runIcon($('stop'),'stop','Stop');else runIcon($('stop'),'pause','Pause')}
const endRun=()=>{if(setsDone>0||trials.length>=3)finish(true);else if(ses&&ses.recs.length){halt();showSesSummary()}else halt()};
function pausedView(){clearTimeout(cinT);cinT=0;$('pword').className='';$('pword').textContent='Paused';runIcon($('presume'),'play','Resume');
  const s=setEnd?Math.max(0,Math.ceil((setEnd-rnow())/1000)):0;$('pinfo').textContent=inSet&&s?`${s} s left in this set`:''}
function pauseRun(){if(!canPause())return;pauseAt=Date.now();paused=true;timers.forEach(e=>clearTimeout(e.id));
  try{speechSynthesis.cancel()}catch(e){}pausedView();$('paused').hidden=false;$('run').classList.add('paused');$('presume').focus({preventScroll:true})}
function goOn(){cinT=0;skew+=Date.now()-pauseAt;paused=false;$('paused').hidden=true;$('run').classList.remove('paused');
  if(inSet&&resumeCue){/* mid-set: drop the half-shown cue and start with a fresh one */timers=[];clearCall();paint('#0b0c0e');$('fix').hidden=true;$('tag').textContent='';
    beep(990,.25);secTick();later(resumeCue,400)}
  else timers.forEach(arm)}
function resumeRun(){if(!paused)return;if(cinT){pausedView();return}
  try{ac&&ac.resume()}catch(e){}keepAwake();
  if(!(inSet&&resumeCue)){goOn();return}/* get ready and rest carry on at once */
  let s=3;$('pinfo').textContent='Back to the middle';runIcon($('presume'),'pause','Pause');$('pword').className='num';
  const t=()=>{if(s<=0){goOn();return}$('pword').textContent=s;beep(660,.12);s--;cinT=setTimeout(t,1000)};t()}
async function keepAwake(){if(wake&&!wake.released)return;try{const w=await navigator.wakeLock?.request('screen');if(running)wake=w||null;else w?.release()}catch(e){}}
$('stop').onclick=()=>{if(canPause())pauseRun();else if(running)endRun()};
$('pend').onclick=endRun;$('presume').onclick=resumeRun;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&running){if(paused)resumeRun();else $('stop').click()}});
/* a phone call or a locked screen pauses the drill instead of losing it */
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(cinT)pausedView();else pauseRun()}else if(running&&!paused)keepAwake()});
/* offline: only on the app's own site, where a service worker can run */
if('serviceWorker' in navigator&&/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)){
  $('offrow').hidden=false;navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offstate').textContent='✓ Ready'}).catch(()=>{$('offstate').textContent='Not available'})}
