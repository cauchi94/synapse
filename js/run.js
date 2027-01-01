/* ---------- run engine ---------- */
let runLay='sq4',setEnd=0,ac=null,timers=[],running=false,wake=null,cfg=null,drill=null,setsDone=0,calls=0,trials=[],early=0;
function beep(f,d){if(db.beep===false||!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.25,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function buzz(p){if(db.vib===false||!p||!navigator.vibrate)return;try{navigator.vibrate(p)}catch(e){}}
/* voice: his pick (db.voiceName) if still installed, else the most natural English voice available, else the default */
function enVoices(){try{return('speechSynthesis' in window?speechSynthesis.getVoices():[]).filter(v=>/^en([-_]|$)/i.test(v.lang))}catch(e){return[]}}
function bestVoice(){const vs=enVoices();if(!vs.length)return null;const mine=db.voiceName&&vs.find(v=>v.name===db.voiceName);if(mine)return mine;
  const sc=v=>(/natural|neural|enhanced|premium|siri/i.test(v.name)?4:0)+(/google/i.test(v.name)&&/en[-_](gb|us)/i.test(v.lang)?3:0)+(/en[-_]gb/i.test(v.lang)?1:0)+(v.default?.5:0)+(v.localService?.2:0);
  return vs.slice().sort((a,b)=>sc(b)-sc(a))[0]}
function speak(t){if(!t||!('speechSynthesis' in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t),v=bestVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang='en-GB';
  u.rate=1.05;u.pitch=1;speechSynthesis.speak(u)}catch(e){}}
function say(t){if(db.voice===false)return;speak(t)}
/* run clock: rnow() stands still while paused, and every later() timer can be held and re-armed */
let paused=false,pauseAt=0,skew=0,inSet=0,resumeCue=null,cinT=0;
const rnow=()=>(paused?pauseAt:Date.now())-skew;
const arm=e=>{e.id=setTimeout(()=>{timers=timers.filter(x=>x!==e);e.fn()},Math.max(0,e.due-rnow()))};
const later=(fn,ms)=>{const e={fn,due:rnow()+ms,id:0};timers.push(e);if(!paused)arm(e);return e};
const clearLater=e=>{if(!e)return;clearTimeout(e.id);timers=timers.filter(x=>x!==e)};
function paint(bg,dark,blk){$('run').style.background=bg;$('run').classList.toggle('yel',!!dark);$('run').classList.toggle('blk',!!blk)}
function clearCall(){$('run').style.boxShadow='';$('run').classList.remove('cue');$('word').textContent='';$('word').style.color='';$('word').style.webkitTextStroke='';$('chip').style.display='none';$('chip').style.boxShadow=''}
/* one segment per set: fills with time (or with reps in a tap test), full once the set is done */
/* in a session the bars cover every drill, with a wider gap between drills; segOff = bars of the drills before this one */
let ses=null,segOff=0;
function segInit(){const G=ses?ses.items.map(o=>o.c.sets):[cfg.sets],i0=ses?ses.i:0;segOff=G.slice(0,i0).reduce((a,b)=>a+b,0);
  $('segs').classList.toggle('many',G.reduce((a,b)=>a+b,0)>10);$('segs').innerHTML=G.map((n,g)=>[...Array(n)].map((_,j)=>`<span${g&&!j?' class="gs"':''}><b${g<i0?' style="width:100%"':''}></b></span>`).join('')).join('')}
const segEl=n=>$('segs').children[segOff+n-1]?.firstChild;
function segTo(n,pct,ease){const b=segEl(n);if(!b)return;b.style.transition=ease?'width .2s linear':'none';b.style.width=pct+'%'}
const clk=(t,res)=>{const c=$('clock');c.textContent=t;c.classList.toggle('res',!!res)};
function idle(meta,tag,clock){paint('#0b0c0e');clearCall();$('fix').hidden=true;$('meta').textContent=meta;$('tag').textContent=tag;clk(clock);$('fb').textContent=''}
/* countdown; the get-ready one (skip=true) ends early on a tap anywhere */
let cdSkip=null;
/* the Opposite rule, shown once before each set (get ready, rest), never per call */
const oppRule=g=>+g.opp>0&&g.mode!=='sequence'?(+g.opp>=1?'Rule: go the OPPOSITE way':`Rule: ${g.mode==='arrow'||g.mode==='multi'?'hollow arrow':'hollow cue'} = go the OPPOSITE way`):'';
function showRule(){const r=cfg?oppRule(cfg):'';$('rule').textContent=r;$('rule').hidden=!r}
function countdown(sec,meta,tag,done,skip){let s=sec,live=true;const fin=()=>{if(!live)return;live=false;if(cdSkip===fin)cdSkip=null;$('skiphint').hidden=true;done()};
  if(skip==='rest')later(()=>{if(live){cdSkip=fin;$('skiphint').hidden=false}},1500);/* so the last taps of a set cannot skip the rest */
  else if(skip)cdSkip=fin;
  const tick=()=>{if(!running||!live)return;idle(meta,tag,s>0?s:'');showRule();$('skiphint').hidden=cdSkip!==fin||s<=0;if(s<=3&&s>0)beep(660,.12);if(s<=0){fin();return}s--;later(tick,1000)};tick()}
function halt(){$('rule').hidden=true;$('run').style.boxShadow='';$('fix').hidden=true;cdSkip=null;$('skiphint').hidden=true;clearTimeout(cinT);cinT=0;paused=false;skew=0;inSet=0;resumeCue=null;$('paused').hidden=true;$('run').classList.remove('paused','brk');clearCall();setEnd=0;$('secs').textContent='';running=false;timers.forEach(e=>clearTimeout(e.id));timers=[];try{speechSynthesis.cancel()}catch(e){}$('run').classList.remove('show');$('guides').style.display='none';if(wake){wake.release().catch(()=>{});wake=null}}
const CORNERS=[['max(12%,110px)',null,'5%',null],['max(12%,110px)',null,null,'5%'],[null,'15%','5%',null],[null,'15%',null,'5%']];
function show(c){clk('');$('run').style.boxShadow='';$('rule').hidden=true;$('fb').textContent='';$('run').classList.add('cue');const tgt=cfg.periph?$('chip'):$('word');
  if(cfg.periph){paint('#0b0c0e');$('word').textContent='';$('fix').hidden=false;const ch=$('chip'),si=SLOT.findIndex(k=>T[k].bg===c.bg),p=CORNERS[si>=0?si:Math.floor(Math.random()*4)];/* each colour shows in its own cone's corner */
    if(c.t==='arrow'&&D[c.v]){/* arrows show at the edge they point to */const r=D[c.v].rot*Math.PI/180;ch.style.top=(50-32*Math.cos(r)).toFixed(1)+'%';ch.style.left=(50+33*Math.sin(r)).toFixed(1)+'%';ch.style.bottom='auto';ch.style.right='auto';ch.style.transform='translate(-50%,-50%)'}
    else{ch.style.transform='';ch.style.top=p[0]||'auto';ch.style.bottom=p[1]||'auto';ch.style.left=p[2]||'auto';ch.style.right=p[3]||'auto'}ch.style.display='flex';const fm=flashMs();if(fm)later(()=>{ch.style.display='none'},fm);ch.style.background=c.bg;ch.classList.toggle('yel',!!c.dark);ch.style.boxShadow=c.blk?'inset 0 0 0 6px #f2f3f5':'';
    /* K08: big text, but a long word (a colour name, a sum) is capped so it stays inside the unchanged box */
    ch.style.fontSize=!c.html&&c.text&&c.text.length>2?`min(clamp(44px,14vw,80px),calc(${(1.6/c.text.length).toFixed(3)} * min(26vw,26vh)))`:''}
  else{$('chip').style.display='none';paint(c.bg,c.dark,c.blk)}
  tgt.style.color=c.ink||'';tgt.style.webkitTextStroke=c.stroke?'3px #f2f3f5':'';if(c.html)tgt.innerHTML=c.html;else tgt.textContent=c.text;
  if(c.opp){const fill=c.t==='colour'&&!cfg.stroop&&c.bg!=='#0b0c0e',edge=c.blk?'#f2f3f5':c.bg;
    if(!c.html){tgt.style.color='transparent';tgt.style.webkitTextStroke='3px '+(c.ink||(fill?edge:'#fff'))}
    if(cfg.periph){const ch=$('chip');ch.style.boxShadow='inset 0 0 0 5px '+(fill?edge:'#f2f3f5');ch.style.background='#0b0c0e';ch.classList.remove('yel')}
    else if(fill){paint('#0b0c0e');$('run').style.boxShadow='inset 0 0 0 28px '+edge}}}
function makeCall(lastKey,rule,forceKind){
  const two=cfg.cones==='2',oppOn=Math.random()<+cfg.opp;
  if(!forceKind&&cfg.nogo&&lastKey&&lastKey!=='hold'&&Math.random()<.2)return{key:'hold',t:'hold',bg:HOLD_BG,text:'HOLD',speak:'Hold'};
  if(cfg.mode==='multi'&&!forceKind){const MT=two?T2:T;let k,d;do{k=pick(Object.keys(MT));d=pick(two?['left','right']:D4)}while(k+d===lastKey);
    return{key:k+d,t:'multi',v:k,v2:d,bg:MT[k].bg,dark:MT[k].dark,blk:MT[k].blk,html:(oppOn?arrowSvgH:arrowSvg)(D[d].rot),speak:'',opp:oppOn}}
  const kind=forceKind||(cfg.mode==='mixed'?pick(['colour','number','arrow','letter']):cfg.mode);
  const opp=forceKind?false:oppOn,pre='';/* speech never says "Opposite": the rule shows before the set, and an opposite call is drawn hollow */
  if(kind==='maths'){let a,b;do{a=1+Math.floor(Math.random()*9);b=1+Math.floor(Math.random()*9)}while(`m${a}+${b}`===lastKey);
    return{key:`m${a}+${b}`,t:'maths',v:a+b,bg:'#0b0c0e',text:`${a} + ${b}`,speak:`${pre}${a} plus ${b}`,opp}}
  if(kind==='letter'){const V='AEIOU',C='BCDFGHJKLMNPQRSTVWXYZ';let L;do{L=pick((Math.random()<(cfg.letrule==='half'?5/26:.5)?V:C).split(''))}while('l'+L===lastKey);
    return{key:'l'+L,t:'letter',v:L,bg:'#0b0c0e',text:L,speak:pre+L,opp}}
  if(kind==='number'&&cfg.numrule!=='cones'){const max=+cfg.numrange;let n;do{n=1+Math.floor(Math.random()*max)}while('n'+n===lastKey);
    return{key:'n'+n,t:'number',v:n,bg:'#0b0c0e',text:String(n),speak:pre+n,opp}}
  if(kind==='arrow'){const dirs=runLay==='star8'?D8:runLay==='line2'?['left','right']:D4;let k;do{k=pick(dirs)}while(k===lastKey);return{key:k,t:'arrow',v:k,bg:'#0b0c0e',html:(opp?arrowSvgH:arrowSvg)(D[k].rot),speak:D[k].say,opp}}/* arrows: never "Opposite" in speech; the OPPOSITE tag shows it */
  /* colour calls: among the first N owned cones of the layout (N = 2 or 4 for rule, mixed, multi and sequence drills) */
  const pool=coneList(kind==='number'?(two?2:4):LAYOUTS[runLay].n);let t;do{t=pick(pool)}while(t.k===lastKey);const k=t.k;
  if(kind==='number')return{key:k,t:'colour',v:k,bg:'#0b0c0e',text:t.num,speak:pre+t.num,opp};
  if(cfg.stroop){const w=pick(pool.filter(x=>x!==t));return{key:k,t:'colour',v:k,bg:'#0b0c0e',text:w.col,ink:t.bg,stroke:t.blk,speak:'',opp}}
  return{key:k,t:'colour',v:k,bg:t.bg,dark:t.dark,blk:t.blk,text:t.col,speak:pre+t.col,opp}}
const RL={colour:'Colour',arrow:'Arrow'};
function endSet(n){setEnd=0;$('secs').textContent='';inSet=0;resumeCue=null;segTo(n,100);stopLabel();beep(330,.5);say('Stop');setsDone=n;$('guides').style.display='none';
  if(n<cfg.sets)countdown(cfg.rest,`Set ${n} of ${cfg.sets} done`,'Rest',()=>runSet(n+1),'rest');else if(ses&&ses.i<ses.items.length-1){idle(`Drill ${ses.i+1} of ${ses.items.length} done`,'Done','');later(finish,1000)}
  else{idle('All sets done','Done','');say('Done');later(finish,1200)}}
function runSet(n){$('run').classList.remove('brk');inSet=n;stopLabel();if(cfg.test)return runTestSet(n);
  const meta=`Set ${n} of ${cfg.sets}`,end=rnow()+cfg.work*1000;let last='';setEnd=end;
  const gap=()=>(cfg.gmin+Math.random()*Math.max(0,cfg.gmax-cfg.gmin))*1000;
  if(cfg.mode==='sequence'){const len=seqLen(cfg),kind=seqKind(cfg);/* one kind per drill; never the same cue twice in a row */
    const seq=()=>{if(!running)return;if(rnow()>=end)return endSet(n);
      const cues=[];let lk='';for(let i=0;i<len;i++){const c=makeCall(lk,null,kind);cues.push(c);lk=c.key}calls++;
      cues.forEach((c,i)=>later(()=>{if(!running)return;show(c);$('meta').textContent=meta;$('tag').textContent=`Cue ${i+1} of ${len}`;beep(760,.08);say(c.speak)},i*1000));
      later(()=>{if(!running)return;idle(meta,'','');$('word').textContent='GO';beep(990,.3);say('Go')},len*1000);
      later(seq,len*1000+len*1700+gap())};
    resumeCue=seq;beep(990,.25);later(seq,400);return}
  const multi=cfg.mode==='multi';let rule=multi?(cfg.rulemode==='set'?(n%2?'colour':'arrow'):pick(['colour','arrow'])):null;
  const call=()=>{if(!running)return;const left=Math.ceil((end-rnow())/1000);if(left<=0)return endSet(n);
    let sw=false;if(multi&&cfg.rulemode==='call'&&last&&Math.random()<.3){rule=rule==='colour'?'arrow':'colour';sw=true}
    const c=makeCall(last,rule);last=c.key;calls++;show(c);$('meta').textContent=meta;
    $('tag').textContent=multi?((sw?'SWITCH → ':'')+RL[rule].toUpperCase()):'';
    if(sw){beep(440,.25);say('Switch, '+RL[rule])}else{if(c.opp)beep(240,.18);else{beep(c.key==='hold'?300:880,.09);say(c.speak)}}
    later(call,Math.min(gap(),Math.max(300,end-rnow())))};
  resumeCue=call;beep(990,.25);if(multi){$('tag').textContent=RL[rule].toUpperCase();say('Rule, '+RL[rule]);later(call,1400)}else later(call,400)}
