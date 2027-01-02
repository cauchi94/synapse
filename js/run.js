/* ---------- run engine ---------- */
let setEnd=0,ac=null,timers=[],running=false,wake=null,cfg=null,drill=null,setsDone=0,calls=0,trials=[],early=0;
/* iPhone: resume() can wait for ever while a call holds the sound, so nothing may depend on it finishing */
const wakeAudio=()=>{try{const p=ac&&ac.resume();if(p)p.catch(()=>{});return p}catch(e){}};
/* a beep while the sound is off is dropped, not saved up to sound late */
function beep(f,d){if(db.beep===false||!ac)return;if(ac.state!=='running'){wakeAudio();return}try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.25,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function buzz(p){if(db.vib===false||!p||!navigator.vibrate)return;try{navigator.vibrate(p)}catch(e){}}
/* voice: the recorded one (voice.js) unless a phone voice is picked in Settings. The phone's: the pick (db.voiceName) if still installed, else the most natural English voice available, else the default */
function enVoices(){try{return('speechSynthesis' in window?speechSynthesis.getVoices():[]).filter(v=>/^en([-_]|$)/i.test(v.lang))}catch(e){return[]}}
function bestVoice(){const vs=enVoices();if(!vs.length)return null;const mine=db.voiceName&&vs.find(v=>v.name===db.voiceName);if(mine)return mine;
  /* iPhones also list joke and robot voices: only when there is nothing else */
  const sc=v=>(/^(albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i.test(v.name)?-9:0)+(/natural|neural|enhanced|premium|siri/i.test(v.name)?4:0)+(/google/i.test(v.name)&&/en[-_](gb|us)/i.test(v.lang)?3:0)+(/en[-_]gb/i.test(v.lang)?1:0)+(v.default?.5:0)+(v.localService?.2:0);
  return vs.slice().sort((a,b)=>sc(b)-sc(a))[0]}
/* no voice on this phone: asked once before a drill, never in the middle of one */
let voiceErr=false,voiceOk=false,nvFn=null;const noVoice=()=>(!calls1||db.voiceName)&&(!('speechSynthesis' in window)||voiceErr);
/* stop talking at once */
function hush(){hushClip();try{speechSynthesis.cancel()}catch(e){}}
function launch(fn){if(db.voice!==false&&!voiceOk&&noVoice()){nvFn=fn;showPage('novoice')}else fn()}
$('nvback').onclick=()=>hidePage('novoice');$('nvtry').onclick=()=>{voiceErr=false;if(noVoice())return;hidePage('novoice');nvFn()};$('nvgo').onclick=()=>{voiceOk=true;hidePage('novoice');nvFn()};
let spoken=null,spokeAt=0,mute=false;/* the call being said, and a voice that never reports back */
function speak(t){if(!t)return;if(playClip(t,running&&cfg&&cfg.slow)){try{speechSynthesis.cancel()}catch(e){}return}hushClip();if(!('speechSynthesis' in window))return;try{const S=speechSynthesis;if(S.speaking||S.pending)S.cancel();if(S.paused)S.resume();const u=new SpeechSynthesisUtterance(t),v=bestVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang='en-GB';
  u.rate=1.05;u.pitch=1;spoken=u;spokeAt=Date.now();u.onend=()=>{if(u===spoken)mute=false};u.onerror=e=>{if(/unavailable|synthesis-failed|not-supported/.test(e.error||''))voiceErr=true};S.speak(u)}catch(e){}}
function say(t){if(db.voice===false)return;speak(t)}
/* is a call still being said? A phone that never says it is done is not waited for again until it does. */
function talking(){if(clipTalking())return true;const S=window.speechSynthesis;if(db.voice===false||mute||!S||voiceErr||!(S.speaking||S.pending))return false;if(Date.now()-spokeAt>3500){mute=true;return false}return true}
/* run clock: rnow() stands still while paused, and every later() timer can be held and re-armed */
let paused=false,pauseAt=0,skew=0,inSet=0,resumeCue=null,cinT=0;
const rnow=()=>(paused?pauseAt:Date.now())-skew;
/* a timer more than 2 s late means the phone froze the page (locked, or a call): pause at the moment it froze */
const arm=e=>{e.id=setTimeout(()=>{if(rnow()-e.due>2000&&canPause()){pauseRun(Math.min(...timers.map(x=>x.due))+skew);return}timers=timers.filter(x=>x!==e);e.fn()},Math.max(0,e.due-rnow()))};
const later=(fn,ms)=>{const e={fn,due:rnow()+ms,id:0};timers.push(e);if(!paused)arm(e);return e};
/* the next call: after ms, but never over a call that is still being said; if it had to wait, there is half a second to act on that call first */
const laterCall=(fn,ms)=>later(()=>{if(!talking())return fn();const hold=()=>later(()=>talking()?hold():later(fn,500),150);hold()},ms);
const clearLater=e=>{if(!e)return;clearTimeout(e.id);timers=timers.filter(x=>x!==e)};
/* the screen's colour and its ink; no colour = the page's own (white, or near black in the dark) */
const INK='#1d1a08';
function paint(bg,dark,blk){const r=$('run');if(bg&&bg!==HOLD_BG){r.style.setProperty('--rb',bg);r.style.setProperty('--ri',dark?INK:'#fff')}else{r.style.removeProperty('--rb');r.style.removeProperty('--ri')}
  r.classList.toggle('hold',bg===HOLD_BG);r.classList.toggle('blk',!!blk)}
function clearCall(){const r=$('run'),w=$('word');r.style.boxShadow='';r.classList.remove('framed');w.textContent='';w.className='';w.style.color='';$('sub').textContent='';const c=$('chip');c.style.display='none';c.style.boxShadow='';c.className=''}
/* a word in nerve letters, as large as the box allows ("|" starts a new line) */
function write(t,o){const b=$('ring'),h=$('run').classList.contains('hold'),k=h?.8:1;$('word').innerHTML=signText(t,(b.clientWidth>99?b.clientWidth:346)*k,(b.clientHeight>99?b.clientHeight:440)*(h?.62:1),o)}
/* one dot per set, filled from the set you are in; the dashes at the bottom show how much of the set is left, one for each second of a short one */
/* in a session the dots cover every drill, with a wider gap between drills; segOff = dots of the drills before this one */
let ses=null,segOff=0;
function segInit(){const G=ses?ses.items.map(o=>o.c.sets):[cfg.sets],i0=ses?ses.i:0,n=G.reduce((a,b)=>a+b,0);segOff=G.slice(0,i0).reduce((a,b)=>a+b,0);
  $('segs').classList.toggle('many',n>7);$('segs').innerHTML=n>20?'':G.map((k,g)=>[...Array(k)].map((_,j)=>`<i class="${g&&!j?'gs ':''}${g<i0?'on':''}"></i>`).join('')).join('')}
function segOn(n){const d=$('segs').children[segOff+n-1];if(d)d.classList.add('on')}
const arc=f=>{const el=$('left'),s=Math.round(cfg&&cfg.test?cfg.reps:cfg&&cfg.work)||15,n=s>=5&&s<=20?s:15,on=Math.ceil(Math.max(0,Math.min(1,f))*n-.001);if(el.children.length!==n)el.innerHTML='<i></i>'.repeat(n);[...el.children].forEach((d,i)=>d.classList.toggle('on',i<on))};
const clk=(t,res)=>{const c=$('clock');c.textContent=t;c.hidden=t==='';c.classList.toggle('res',!!res)};
function idle(meta,tag,clock){paint();clearCall();$('fix').hidden=true;$('meta').textContent=meta;$('tag').textContent=tag;clk(clock);$('fb').textContent=''}
/* countdown; the get-ready one (skip=true) ends early on a tap anywhere */
let cdSkip=null,cdMore=null;/* cdMore: 15 s more, in a timer's rests */
/* the Opposite rule, shown once before each set (get ready, rest), never per call.
   In a countdown the page is see-through: the number stands on the big button of the court behind it. */
const oppRule=g=>+g.opp>0&&g.mode!=='sequence'?(+g.opp>=1?g.mode==='limbs'?'Always use the other hand and foot':'Always go the other way':g.mode==='limbs'?'Outlined means the other hand and foot':'Hollow means the other way'):'';
function showRule(){const r=cfg?oppRule(cfg):'';$('rule').textContent=r;$('rule').hidden=!r}
function countdown(sec,meta,tag,done,skip,means=skip==='rest'&&tag==='Rest'?'rest':''){let s=sec,live=true,end=rnow()+sec*1000;const draw=()=>courtCount(skip==='rest'?'rest':'ready',sec,end),show=n=>{const t=n>0?clockTx(n):'';big.txt=t;clk(t)};draw();
  cdMore=skip==='rest'&&cfg.mode==='timer'?()=>{if(!live)return;s+=15;end+=15000;sec=Math.max(sec,(end-rnow())/1000);draw();show(s+1)}:null;$('more15').hidden=!cdMore;
  const fin=()=>{if(!live)return;live=false;cdMore=null;$('more15').hidden=true;big.arc=null;if(cdSkip===fin)cdSkip=null;$('skiphint').hidden=true;done()};
  if(skip==='rest')later(()=>{if(live){cdSkip=fin;$('skiphint').hidden=false}},1500);/* so the last taps of a set cannot skip the rest */
  else if(skip)cdSkip=fin;
  const tick=()=>{if(!running||!live)return;$('run').classList.add('idle');arc(0);idle(meta,tag,'');if(means)$('tag').insertAdjacentHTML('afterbegin',ICON(MEANS[means]));show(s);big.wake();showRule();$('skiphint').hidden=cdSkip!==fin||s<=0;if(s<=3&&s>0)beep(660,.12);if(s<=0){fin();return}s--;later(tick,1000)};tick()}
function halt(){$('rule').hidden=true;cdMore=null;$('more15').hidden=true;$('run').style.boxShadow='';$('fix').hidden=true;cdSkip=null;$('skiphint').hidden=true;clearTimeout(cinT);cinT=0;paused=false;skew=0;inSet=0;resumeCue=null;$('paused').hidden=true;$('run').classList.remove('paused','brk','idle','tm');clearCall();setEnd=0;$('secs').textContent='';running=false;timers.forEach(e=>clearTimeout(e.id));timers=[];hush();$('run').classList.remove('show');$('guides').style.display='none';if(wake){wake.release().catch(()=>{});wake=null}
  document.body.classList.remove('away');big.off=false;if(document.body.dataset.tab==='home')renderHome();else homeView()}
/* the last screen of a run: a tick on the button */
function doneView(meta){idle(meta,'Done','');$('run').classList.add('idle');courtCount('ready',1,rnow());big.arc=null;big.txt='✓'}
const CORNERS=[['max(12%,110px)',null,'5%',null],['max(12%,110px)',null,null,'5%'],[null,'15%','5%',null],[null,'15%',null,'5%']];
let flashT=null;/* hides the cue at the edge; a second cue starts it again */
function show(c){clk('');clearCall();$('rule').hidden=true;$('fb').textContent='';const edge=cfg.periph,w=edge?$('chip'):$('word'),hold=c.t==='hold';
  if(edge){paint();$('fix').hidden=false;const si=SLOT.findIndex(k=>T[k].bg===c.bg),p=CORNERS[si>=0?si:Math.floor(Math.random()*4)];/* each colour shows in its own cone's corner */
    if(c.t==='arrow'&&D[c.v]){/* arrows show at the edge they point to */const r=D[c.v].rot*Math.PI/180;w.style.top=(50-32*Math.cos(r)).toFixed(1)+'%';w.style.left=(50+33*Math.sin(r)).toFixed(1)+'%';w.style.bottom='auto';w.style.right='auto';w.style.transform='translate(-50%,-50%)'}
    else{w.style.transform='';w.style.top=p[0]||'auto';w.style.bottom=p[1]||'auto';w.style.left=p[2]||'auto';w.style.right=p[3]||'auto'}
    w.style.display='flex';const fm=flashMs();clearLater(flashT);flashT=fm?later(()=>{w.style.display='none'},fm):null;
    w.style.background=hold?'var(--ink)':c.bg||'none';w.className=hold?'hd':c.bg?(c.dark?'yel':''):'neu';if(c.blk)w.style.boxShadow='inset 0 0 0 6px #f2f3f5'}
  else paint(c.bg,c.dark,c.blk);
  $('sub').textContent=c.sub||'';$('sub').style.setProperty('--sl',Math.max(1,(c.sub||'').length*.72));/* a second line under the cue: how to get there */
  if(c.ink)w.style.color=c.ink;
  /* an opposite call is hollow: letters and arrows like tubes, or a frame in the cone's colour instead of a full screen */
  if(c.opp){const fill=c.t==='colour'&&!cfg.stroop&&c.bg;
    if(edge){w.style.background='none';w.classList.remove('yel');w.classList.add('neu');w.style.boxShadow=fill?`inset 0 0 0 9px ${c.bg},inset 0 0 0 11px var(--ink)`:'inset 0 0 0 5px var(--ink)'}
    else if(fill){paint();$('run').style.boxShadow=`inset 0 0 0 28px ${c.bg},inset 0 0 0 31px var(--ink)`;$('run').classList.add('framed')}}
  const o={hollow:!!c.opp,low:!!c.lowc},one=[...c.text||''].length<2;/* drawn last, when the box has its size */
  if(c.html)w.innerHTML=c.html;else if(edge)w.innerHTML=signText(c.text,one?60:80,one?70:44,o);else write(c.text,o)}
/* an exercise or an instruction, one word to a line */
function showWords(t){clk('');clearCall();paint();$('fix').hidden=true;$('rule').hidden=true;$('tag').textContent='';write(t.replace(/ /g,'|'))}
const pageBg=()=>matchMedia('(prefers-color-scheme: dark)').matches?'#1b1512':'#ffffff';
const HOLD_CUE={key:'hold',t:'hold',bg:HOLD_BG,text:'HOLD',speak:'Hold'};
/* a drill as it runs: gaps in order, and the cone count its layout asks for */
function prepare(c){c=seqWork({...c});if(c.gmax<c.gmin)c.gmax=c.gmin;if(isArr(c))c.cones=dirsOf(c)===2?'2':'4';if(layoutAllowed(c))c.cones=conesFor(layoutOf(c));return c}
/* how to get there: only what the way allows. Backpedal needs a place behind you, shuffle one to the side. Never the same move twice in a row. */
let lastMove='';
function wayOf(q,g){let p;if(q.t==='arrow')p=rad(D[q.v].rot);else{const at=setupGeo(g).pts.find(x=>x.t&&x.t.k===q.v);p=at?at.u:[1,0]}return q.opp?[-p[0],-p[1]]:p}
function addMove(q,g){if(!hasMoves(g)||(q.t!=='colour'&&q.t!=='arrow'))return q;const[x,y]=wayOf(q,g);
  lastMove=pick(Object.keys(MOVES).filter(k=>k!==lastMove&&(k!=='back'||y<-.3)&&(k!=='shuffle'||Math.abs(x)>.3)));const[t,s]=MOVES[lastMove];
  return{...q,sub:t,move:lastMove,speak:q.speak&&!q.opp?`${q.speak}, ${s}`:s}}
const makeCall=(lastKey,rule,forceKind,own)=>addMove(makeCue(lastKey,rule,forceKind,own),own||cfg);
/* the second cue of Change of mind: another place for sure, or HOLD. An opposite first cue gets an opposite second one. */
function flipCue(q,g){let n,i=0;const bad=()=>n.t!=='hold'&&(n.key===q.key||!!n.opp!==!!q.opp);do{n=makeCue(q.key,null,null,g)}while(bad()&&++i<200);return bad()?null:addMove(n,g)}
/* Two back: h = the cues so far. One in five repeats the cue from two ago, so going to the colour you see is wrong most of the time. Too few cones for that: any but the last. */
function backCue(h,g){const last=h[h.length-1],two=h[h.length-2],want=two&&LAYOUTS[layoutOf(g)].n>3?Math.random()<.2:null;
  let q,i=0;do{q=makeCue(last?last.key:'',null,null,g)}while(want!=null&&(q.key===two.key)!==want&&++i<200);return q}
/* one of a list, never the last one again. With only two that would give the next one away, so then it is a coin toss. */
const fresh=(L,isLast)=>{let x;do{x=pick(L)}while(L.length>2&&isLast(x));return x};
function makeCue(lastKey,rule,forceKind,own){const g=own||cfg,
    two=g.cones==='2',oppOn=Math.random()<+g.opp,runLay=layoutOf(g);
  if(!forceKind&&g.nogo&&lastKey&&lastKey!=='hold'&&Math.random()<.2)return HOLD_CUE;
  if(g.mode==='multi'&&!forceKind){const MT=two?T2:T;let k,d;do{k=pick(Object.keys(MT));d=pick(two?['left','right']:D4)}while(!two&&k+d===lastKey);
    return{key:k+d,t:'multi',v:k,v2:d,bg:MT[k].bg,dark:MT[k].dark,blk:MT[k].blk,html:(oppOn?arrowSvgH:arrowSvg)(D[d].rot),speak:'',opp:oppOn}}
  const kind=forceKind||(g.mode==='mixed'?pick(['colour','number','arrow','letter']):g.mode);
  const opp=forceKind?false:oppOn,pre='';/* speech never says "Opposite": the rule shows before the set, and an opposite call is drawn hollow */
  if(kind==='maths'){let a,b;do{a=1+Math.floor(Math.random()*9);b=1+Math.floor(Math.random()*9)}while(`m${a}+${b}`===lastKey);
    return{key:`m${a}+${b}`,t:'maths',v:a+b,bg:'',text:`${a} + ${b}`,speak:`${pre}${a} plus ${b}`,opp}}
  if(kind==='limbs'){let h,f;do{h=pick(['L','R']);f=pick(['L','R'])}while(h+f===lastKey);const S={L:'left',R:'right'},t=`${S[h]} hand, ${S[f]} foot`;
    return{key:h+f,t:'limbs',v:h+f,bg:'',html:limbSvg(h,f,opp),sub:t,speak:t,opp}}
  if(kind==='letter'){const V='AEIOU',C='BCDFGHJKLMNPQRSTVWXYZ';let L;do{L=pick((Math.random()<(g.letrule==='half'?5/26:.5)?V:C).split(''))}while('l'+L===lastKey);
    return{key:'l'+L,t:'letter',v:L,bg:'',text:L,speak:pre+L,opp}}
  if(kind==='number'&&g.numrule!=='cones'){const max=+g.numrange;let n;do{n=1+Math.floor(Math.random()*max)}while('n'+n===lastKey);
    return{key:'n'+n,t:'number',v:n,bg:'',text:String(n),speak:pre+n,opp}}
  if(kind==='arrow'){const dirs=runLay==='star8'?D8:runLay==='line2'?['left','right']:D4,k=fresh(dirs,x=>x===lastKey);return{key:k,t:'arrow',v:k,bg:'',html:(opp?arrowSvgH:arrowSvg)(D[k].rot),speak:D[k].say,opp}}/* arrows: never "Opposite" in speech; the OPPOSITE tag shows it */
  /* colour calls: among the first N owned cones of the layout (N = 2 or 4 for rule, mixed, multi and sequence drills) */
  const pool=coneList(kind==='number'?(two?2:4):LAYOUTS[runLay].n),t=fresh(pool,x=>x.k===lastKey),k=t.k;
  if(kind==='number')return{key:k,t:'colour',v:k,bg:'',text:t.num,speak:pre+t.num,opp};
  if(g.stroop){const w=pick(pool.filter(x=>x!==t));return{key:k,t:'colour',v:k,bg:'',text:w.col,ink:t.bg,lowc:contrast(t.bg,pageBg())<2.2,speak:'',opp}}
  return{key:k,t:'colour',v:k,bg:t.bg,dark:t.dark,blk:t.blk,text:t.col,speak:pre+t.col,opp}}
const RL={colour:'Colour',arrow:'Arrow'};
function endSet(n){setEnd=0;$('secs').textContent='';inSet=0;resumeCue=null;arc(0);stopLabel();beep(330,.5);say('Stop');setsDone=n;$('guides').style.display='none';
  if(n<cfg.sets)countdown(cfg.rest,`Set ${n} of ${cfg.sets} done`,'Rest',()=>runSet(n+1),'rest');else lastDone()}
/* after the last set of a drill or timer */
function lastDone(){$('run').classList.remove('brk');if(ses&&ses.i<ses.items.length-1){doneView(`Drill ${ses.i+1} of ${ses.items.length} done`);later(finish,1000)}
  else{doneView('All sets done');say('Done');later(finish,1200)}}
function runSet(n){if(cfg.mode==='timer')return runStep(0);$('run').classList.remove('brk','idle');big.arc=null;inSet=n;segOn(n);arc(1);stopLabel();if(cfg.test)return runTestSet(n);
  const meta=`Set ${n} of ${cfg.sets}`,end=rnow()+cfg.work*1000;let last='';setEnd=end;
  const gap=()=>(cfg.gmin+Math.random()*Math.max(0,cfg.gmax-cfg.gmin))*1000;
  /* when the same cue can come again, every cue leaves the screen before the next one, so each is seen to be new. Every cue, or an empty screen would give a repeat away. */
  const rep=canRepeat(cfg),wipe=ms=>{if(rep)later(()=>{if(running){clearCall();paint();$('fix').hidden=!cfg.periph}},ms)};
  if(cfg.mode==='sequence'){const len=seqLen(cfg),kind=seqKind(cfg);/* one kind per drill */
    const seq=()=>{if(!running)return;if(rnow()>=end)return endSet(n);
      const cues=[];let lk='';for(let i=0;i<len;i++){const c=makeCall(lk,null,kind);cues.push(c);lk=c.key}calls++;
      const cue=i=>{if(!running)return;if(i===len){idle(meta,'','');write('GO');beep(990,.3);say('Go');later(seq,len*1700+gap());return}
        const c=cues[i];show(c);$('meta').textContent=meta;$('tag').textContent=`Cue ${i+1} of ${len}`;beep(760,.08);say(c.speak);wipe(750);laterCall(()=>cue(i+1),1000)};
      cue(0)};
    resumeCue=seq;beep(990,.25);later(seq,400);return}
  if(cfg.mode==='nback'){let h=[];
    const next=()=>{if(!running)return;const left=end-rnow();if(left<=0)return endSet(n);if(h.length&&left<1500)return later(next,left);
      const c=backCue(h,cfg),watch=h.length<2;h.push(c);if(!watch)calls++;show(c);$('meta').textContent=meta;$('tag').textContent=watch?'Remember':'Two back';beep(watch?660:880,.09);say(c.speak);
      laterCall(next,Math.min(watch?2000:gap(),Math.max(300,left)))};
    /* after a pause nobody remembers the last two: start again with two to watch */
    resumeCue=()=>{h=[];next()};beep(990,.25);later(resumeCue,400);return}
  /* First step: a cue, a burst, and back to the middle by yourself. The cue goes after 1.5 s, so the next one is always new. None comes when there is no time left to run. */
  if(hasBurst(cfg)){const far=600*Math.max(0,cfg.dist-3),run=2000;
    const cue=()=>{if(!running)return;const left=end-rnow();if(left<=0)return endSet(n);if(last&&left<run)return later(cue,left);
      const c=makeCall(last);last=c.key;calls++;show(c);$('meta').textContent=meta;if(c.opp)beep(240,.18);else{beep(c.key==='hold'?300:990,.15);say(c.speak)}
      later(()=>{if(running){clearCall();paint();$('fix').hidden=true}},1500);laterCall(cue,Math.min(gap()+far,left))};
    resumeCue=cue;beep(990,.25);later(cue,600+Math.random()*1500);return}
  const multi=cfg.mode==='multi';let rule=multi?(cfg.rulemode==='set'?(n%2?'colour':'arrow'):pick(['colour','arrow'])):null;
  /* Work, then react: the exercise fills the gap, then the cue stays up while you run there and back */
  const ex=hasEx(cfg),back=2000+400*cfg.dist;let did='';
  const work=()=>{if(!running)return;if(end-rnow()<=0)return endSet(n);
    did=cfg.ex==='mix'?pick(Object.keys(EX).filter(k=>k!=='mix'&&k!==did)):cfg.ex;showWords(EX[did][0]);$('meta').textContent=meta;beep(520,.12);say(EX[did][0]);
    laterCall(call,Math.min(gap(),Math.max(300,end-rnow())))};
  const flip=q=>{if(!running)return;const c=flipCue(q,cfg);if(!c)return;last=c.key;show(c);$('tag').textContent='Change';beep(560,.1);later(()=>beep(c.t==='hold'?300:1040,.14),110);say(c.speak)};
  const call=()=>{if(!running)return;const left=Math.ceil((end-rnow())/1000);if(left<=0)return endSet(n);
    let sw=false;if(multi&&cfg.rulemode==='call'&&last&&Math.random()<.3){rule=rule==='colour'?'arrow':'colour';sw=true}
    const c=makeCall(last,rule);last=c.key;calls++;show(c);$('meta').textContent=meta;
    $('tag').textContent=multi?((sw?'SWITCH: ':'')+RL[rule].toUpperCase()):'';
    if(sw){beep(440,.25);say('Switch, '+RL[rule])}else{if(c.opp){beep(240,.18);if(c.sub)say(c.speak)}else{beep(c.key==='hold'?300:880,.09);say(c.speak)}}
    /* the second cue comes when you are about half way there */
    const turn=600+90*cfg.dist+Math.random()*300,two=hasFlip(cfg)&&c.t!=='hold'&&Math.random()<.5&&end-rnow()>turn+1500;if(two)later(()=>flip(c),turn);
    const g=ex?back:gap(),t=two?turn:0,ms=Math.min(g+t,Math.max(300,end-rnow()));
    if(!ex)wipe(Math.min(t+Math.min(1500,Math.max(g/2,g-400)),ms-50));/* an exercise between two cues already parts them */
    laterCall(ex?work:call,ms)};
  const first=ex?work:call;
  resumeCue=first;beep(990,.25);if(multi){$('tag').textContent=RL[rule].toUpperCase();say('Rule, '+RL[rule]);laterCall(first,1400)}else later(first,400)}
