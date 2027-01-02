/* ---------- interval timers: exercises with sets, seconds or reps, and rest; rounds over all of them; warm-up and cool-down.
   db.timers = [{id,name,warm,cool,rounds,brk,blocks:[{name,by,work,reps,pace,sets,rest}]}]
   by = 'time' | 'reps'; pace = seconds for each rep, counted out loud, or 0 = you tap when the set is done; brk = rest between rounds. ---------- */
const BMAX=12,NEWB={name:'Work',by:'time',work:30,reps:10,pace:0,sets:6,rest:30};
const numIn=(v,d,a,b)=>{const n=Math.round(+v);return v==null||v===''||!isFinite(n)?d:clamp(n,a,b)};
const fixBlock=b=>({name:String(b.name||'').trim().slice(0,24)||'Work',by:b.by==='reps'?'reps':'time',work:numIn(b.work,30,5,600),reps:numIn(b.reps,10,1,100),pace:numIn(b.pace,0,0,10),sets:numIn(b.sets,3,1,20),rest:numIn(b.rest,30,0,600)});
const fixTimer=t=>({id:t.id,name:String(t.name||'Timer').slice(0,40),warm:numIn(t.warm,0,0,1800),cool:numIn(t.cool,0,0,1800),rounds:numIn(t.rounds,1,1,20),brk:numIn(t.brk,60,0,600),blocks:t.blocks.filter(isObj).slice(0,BMAX).map(fixBlock)});
function fixTimers(){db.timers=(Array.isArray(db.timers)?db.timers:[]).filter(t=>isObj(t)&&t.id&&Array.isArray(t.blocks)).map(fixTimer).filter(t=>t.blocks.length)}
fixTimers();
/* seconds on a clock, and in a sentence */
const mmss=s=>`${Math.floor(s/60)}:${String(Math.round(s)%60).padStart(2,'0')}`,clockTx=s=>s<100?String(s):mmss(s),secTx=s=>!s?'None':s<60?s+' s':s%60?mmss(s)+' min':s/60+' min';
const amount=b=>b.by==='reps'?`${b.reps} rep${b.reps===1?'':'s'}`:secTx(b.work);
/* everything that happens, in order. The rest after the very last set is left out. */
function timerSteps(c){const S=[];let n=0;if(c.warm)S.push({k:'warm',sec:c.warm});
  for(let r=1;r<=c.rounds;r++)c.blocks.forEach((b,i)=>{for(let s=1;s<=b.sets;s++){S.push({k:'set',b,s,r,n:++n});
    const end=s===b.sets&&i===c.blocks.length-1,sec=end?(r<c.rounds?c.brk:0):b.rest;if(sec)S.push({k:'rest',sec,round:end?r+1:0})}});
  if(c.cool)S.push({k:'cool',sec:c.cool});return S}
/* reps at your own pace are taken as 3 s each, for the length only */
const stepSec=x=>x.k!=='set'?x.sec:x.b.by==='reps'?x.b.reps*(x.b.pace||3):x.b.work;
const timerSec=c=>timerSteps(c).reduce((t,x)=>t+stepSec(x),c.warm?0:+c.ready||0);
const timerDrill=t=>({kind:'timer',id:t.id,name:t.name,group:'Timer',why:'',cfg:{...fixTimer(t),mode:'timer',ready:5,opp:'0',sets:t.rounds*t.blocks.reduce((a,b)=>a+b.sets,0)}});
const timerLine=c=>(c.rounds>1?c.rounds+' rounds: ':'')+c.blocks.map(b=>b.name).join(', ');

/* ---------- running one. Rests, warm-up and cool-down are on the court; a set fills the screen in ink, so you can tell them apart from far away. ---------- */
let steps=[],runT0=0;
const nextSet=i=>steps.slice(i).find(x=>x.k==='set'),setName=x=>`${x.b.name}, ${amount(x.b)}`;
function timerNext(word,i,round){const x=nextSet(i);$('brktx').textContent=x?`${round?`Round ${round} of ${cfg.rounds}. `:''}${word}: ${setName(x)}`:'';$('run').classList.add('brk');return x}
function timerStart(){steps=timerSteps(cfg)}
function runStep(i){const x=steps[i],r=$('run');if(!running)return;inSet=0;setEnd=0;resumeCue=null;cdSkip=null;
  if(!x){lastDone();return}
  if(x.k==='set'){r.classList.remove('brk','idle');big.arc=null;timerSet(x,i);return}
  stopLabel();const nx=timerNext('Next',i+1,x.round),was=i&&steps[i-1].b,tag={warm:'Warm up',cool:'Cool down',rest:'Rest'}[x.k];
  say(x.k==='rest'&&nx&&(nx.b!==was||x.round)?`Rest. Next, ${nx.b.name}`:tag);
  countdown(x.sec,x.k==='rest'?`Set ${setsDone} of ${cfg.sets} done`:tag,tag,()=>runStep(i+1),'rest',x.k)}
function timerSet(x,i){const b=x.b,reps=b.by==='reps',tap=reps&&!b.pace,pace=b.pace*1000,long=reps?b.reps*b.pace:b.work;let shown=null,over=false;
  inSet=x.n;segOn(x.n);stopLabel();cfg.work=long||1;if(!tap)setEnd=rnow()+long*1000;
  beep(990,.25);if(!reps||tap)say(reps?setName(x):b.name);
  const end=()=>{if(over||!running)return;over=true;cdSkip=null;timers.forEach(e=>clearTimeout(e.id));timers=[];secTick();setsDone=x.n;arc(0);beep(330,.5);runStep(i+1)};
  const draw=v=>{const r=$('run');clearCall();r.style.setProperty('--rb','var(--ink)');r.style.setProperty('--ri','var(--bg)');$('fix').hidden=$('rule').hidden=true;$('fb').textContent='';
    $('meta').textContent=`Set ${x.n} of ${cfg.sets}`;$('tag').innerHTML=`${esc(b.name)}<small>${b.sets>1?`Set ${x.s} of ${b.sets}`:cfg.rounds>1?`Round ${x.r} of ${cfg.rounds}`:''}</small>`;
    const t=reps?String(v):clockTx(v);clk(t);if(reps)$('clock').innerHTML=`${t}<small>${tap?`rep${v===1?'':'s'}`:`of ${b.reps}`}</small>`;$('clock').style.setProperty('--cs',t.length>3?.37:t.length>2?.42:reps?.5:.58);if(tap)$('sub').textContent='Tap when done'};
  const tick=()=>{if(!running||over)return;
    if(tap){arc(1);draw(b.reps);later(()=>{if(!over)cdSkip=end},1000);return}/* not at once: a second tap on "skip" must not end the set */
    const left=setEnd-rnow();if(left<=0)return end();
    const v=reps?Math.min(b.reps,Math.floor((long*1000-left)/pace)+1):Math.ceil(left/1000);
    if(v!==shown){shown=v;draw(v);if(reps){beep(760,.07);say(String(v))}else if(v<=3)beep(660,.12);else if(b.work>=40&&v===Math.floor(b.work/2))say('Half way')}
    later(tick,100)};
  resumeCue=()=>{shown=null;tick()};tick()}
/* fifteen more seconds of rest */
$('more15').onclick=()=>{if(cdMore)cdMore()};

/* ---------- a timer's page: its exercises, rounds and warm-up, Start ---------- */
let iv=null,ivDel=false,ivAt=0,ivFrom='';
const disarmIv=()=>{ivDel=false;$('ivdel').classList.remove('arm');$('ivdel').setAttribute('aria-label','Delete timer')};
function newTimer(){openTimer(fixTimer({id:'i-'+Date.now(),name:'Timer '+(db.timers.length+1),blocks:[{...NEWB}]}))}
/* a new one is kept from its first change or its first start */
function keepTimer(){const i=db.timers.findIndex(x=>x.id===iv.id);if(i<0)db.timers.push(iv);else db.timers[i]=iv;persist()}
function openTimer(t,from){iv=db.timers.find(x=>x.id===t.id)||fixTimer(t);ivFrom=from||'';disarmIv();$('ivname').value=iv.name;renderTimer();showPage('timer')}
const extras=t=>[t.rounds>1?`${t.rounds} rounds`:'1 round',t.warm?`${secTx(t.warm)} warm-up`:'no warm-up',t.cool?`${secTx(t.cool)} cool-down`:''].filter(Boolean).join(', ');
function renderTimer(){const B=iv.blocks;
  $('ivbody').innerHTML=B.map((b,i)=>{const n=esc(b.name);return`<div class="nrow sesrow"><button class="nmb" data-b="${i}" aria-label="${n}, ${b.sets} set${b.sets>1?'s':''} of ${amount(b)}, rest ${secTx(b.rest)}. Change"><span class="nl">${n}<small>${parts([['sets',b.sets],b.by==='reps'?['reps',b.reps]:['work',secTx(b.work)],...(b.rest?[['rest',secTx(b.rest)]]:[])])}</small></span></button><button class="icbtn" data-up="${i}" aria-label="Move ${n} up"${i?'':' disabled'}>${ICON('up')}</button>${B.length>1?`<button class="icbtn" data-rm="${i}" aria-label="Remove ${n}">${ICON('minus')}</button>`:''}</div>`}).join('')
    +(B.length<BMAX?row('id="ivadd"',ICON('plus')+nl('Add an exercise'),''):'')+row('id="ivmore"',parts([['rounds',iv.rounds,iv.rounds>1?'Rounds':'Round'],['warm',secTx(iv.warm),'Warm-up'],['cool',secTx(iv.cool),'Cool-down']],'big'),CHEV,'',` aria-label="${esc(extras(iv))}. Change"`);
  $('ivgo').textContent=ivFrom==='ses'?'Done':`Start, ${mins(timerSec(timerDrill(iv).cfg))}`}
function closeTimer(){iv=null;hidePage('timer');fillQuick();if(isOpen('sess'))renderSes();else redraw()}
$('ivback').onclick=closeTimer;
$('ivgo').onclick=()=>{const t=iv,ses=ivFrom==='ses';keepTimer();closeTimer();if(!ses)go(timerDrill(t))};
$('ivname').addEventListener('input',()=>{if(iv){iv.name=$('ivname').value.trim()||'Timer';keepTimer()}});
$('ivname').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
$('ivdel').onclick=()=>{if(!ivDel){ivDel=true;$('ivdel').classList.add('arm');$('ivdel').setAttribute('aria-label','Tap again to delete');setTimeout(disarmIv,3000);return}
  disarmIv();db.timers=db.timers.filter(x=>x.id!==iv.id);persist();closeTimer()};
$('ivbody').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled||!iv)return;const d=b.dataset,B=iv.blocks;
  if(b.id==='ivmore')return openExtras();
  if(b.id==='ivadd'){B.push({...B[B.length-1],name:'Exercise '+(B.length+1)});keepTimer();renderTimer();return openBlock(B.length-1)}
  if(d.b!=null)return openBlock(+d.b);
  if(d.up!=null){const i=+d.up;B.splice(i-1,0,B.splice(i,1)[0])}else if(d.rm!=null)B.splice(+d.rm,1);
  keepTimer();renderTimer();if(d.up!=null){const u=$('ivbody').querySelector(`[data-up="${d.up-1}"]`);if(u&&!u.disabled)u.focus()}};

/* one exercise */
const QUICKEX=['Burpees','Squats','High knees','Push-ups','Lunges','Plank'];
const EXF={sets:['Sets',[1,20],v=>v],work:['Work',[5,180,5],secTx],reps:['Reps',[1,50],v=>v],pace:['Count out loud',[0,8],v=>v?`1 rep every ${v} s`:'Off'],rest:['Rest after each set',[0,300,5],secTx]};
const exSlider=(o,k,F)=>{const[l,[mn,mx,st=1],tx]=F[k];return slider(k,l,clamp(o[k],mn,mx),[mn,mx,st],tx)};
function renderBlock(){const b=iv.blocks[ivAt];
  $('exf').innerHTML=keys('by','Count',b.by,[['time',ICON('clock'),'Seconds'],['reps',ICON('reps'),'Reps']])+(b.by==='reps'?['sets','reps','pace','rest']:['sets','work','rest']).map(k=>exSlider(b,k,EXF)).join('')}
function openBlock(i){ivAt=i;$('exname').value=iv.blocks[i].name;$('exq').innerHTML=QUICKEX.map(n=>`<button class="key">${n}</button>`).join('');$('exq').scrollLeft=0;renderBlock();showPage('exbg')}
const nameBlock=n=>{iv.blocks[ivAt].name=n.trim()||'Work';keepTimer()};
$('exname').addEventListener('input',()=>nameBlock($('exname').value));$('exname').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
$('exq').onclick=e=>{const b=e.target.closest('button');if(b){$('exname').value=b.textContent;nameBlock(b.textContent)}};
$('exf').addEventListener('input',e=>{const k=e.target.dataset.k;if(!EXF[k])return;iv.blocks[ivAt][k]=slid(e.target,EXF[k][2]);keepTimer()});
$('exf').addEventListener('click',e=>{const b=e.target.closest('button[data-k="by"]');if(!b)return;iv.blocks[ivAt].by=b.dataset.v;keepTimer();renderBlock();$('exf').querySelector(`[data-v="${b.dataset.v}"]`).focus({preventScroll:true})});
$('exclose').onclick=$('exdone').onclick=()=>{hidePage('exbg');renderTimer()};

/* rounds, warm-up and cool-down */
const IVF={rounds:['Rounds',[1,10],v=>v],brk:['Rest between rounds',[0,300,15],secTx],warm:['Warm-up',[0,900,30],secTx],cool:['Cool-down',[0,900,30],secTx]};
function openExtras(){$('ivxf').innerHTML=Object.keys(IVF).map(k=>exSlider(iv,k,IVF)).join('');showPage('ivxbg')}
$('ivxf').addEventListener('input',e=>{const k=e.target.dataset.k;if(!IVF[k])return;iv[k]=slid(e.target,IVF[k][2]);keepTimer()});
$('ivxclose').onclick=$('ivxdone').onclick=()=>{hidePage('ivxbg');renderTimer()};
/* in Yours, and in search */
const timerRow=(t,right)=>row(`data-iv="${esc(t.id)}"`,`<span class="tile">${ICON('timer')}</span>`+nl(t.name,timerLine(t)),`<span class="nv">${right||mins(timerSec(timerDrill(t).cfg))}</span>`);
