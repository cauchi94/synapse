/* the cone a colour cue called, for the result picture */
const repHex=c=>{const t=(cfg.cones==='2'?T2:T)[c.v];return t?t.bg:''};
/* tap test: which part of the screen is the right answer */
const QUAD={red:'FL',blue:'FR',green:'BL',yellow:'BR'},OPPZ={L:'R',R:'L',F:'B',B:'F',FL:'BR',BR:'FL',FR:'BL',BL:'FR'};
function answer(c,rule,own){const g=own||cfg;if(c.t==='hold')return null;const two=g.cones==='2';
  const col=k=>two?{k:'lr',z:k==='red'?'L':'R'}:{k:'quad',z:QUAD[k]};
  const DIAG={fwdleft:'FL',fwdright:'FR',backleft:'BL',backright:'BR'},dir=d=>two?{k:'lr',z:d==='left'?'L':'R'}:DIAG[d]?{k:'quad',z:DIAG[d]}:{k:'dir',z:{forward:'F',back:'B',left:'L',right:'R'}[d]};
  let a;
  if(c.t==='colour')a=col(c.v);else if(c.t==='arrow')a=dir(c.v);else if(c.t==='multi')a=rule==='colour'?col(c.v):dir(c.v2);
  else if(c.t==='maths')a={k:'lr',z:c.v%2?'L':'R'};
  else if(c.t==='number'){const odd=c.v%2===1,high=c.v>+g.numrange/2;a=g.numrule==='parity'?{k:'lr',z:odd?'L':'R'}:g.numrule==='size'?{k:'fb',z:high?'F':'B'}:{k:'quad',z:(high?'F':'B')+(odd?'L':'R')}}
  else if(c.t==='letter'){const v='AEIOU'.includes(c.v),late=c.v>='N';a=g.letrule==='vowel'?{k:'lr',z:v?'L':'R'}:g.letrule==='half'?{k:'fb',z:late?'F':'B'}:{k:'quad',z:(late?'F':'B')+(v?'L':'R')}}
  if(c.opp)a={k:a.k,z:OPPZ[a.z]};return a}
function zoneOf(k,x,y){const W=innerWidth,H=innerHeight,dx=(x-W/2)/W,dy=(y-H/2)/H;
  if(k==='lr')return dx<0?'L':'R';if(k==='fb')return dy<0?'F':'B';if(k==='dir')return Math.abs(dx)>Math.abs(dy)?(dx<0?'L':'R'):(dy<0?'F':'B');
  return(dy<0?'F':'B')+(dx<0?'L':'R')}
let phase='',waitT=null,cueT=null,cur=null,rep=0,tset=0,tRule=null,tLast='';
/* Stroop tap test: each quarter (or half) carries a thin band in its cone's colour; tap the one matching the ink */
function stroopBands(){if(!cfg.stroop)return'';const two=cfg.cones==='2',w='10px';
  const Q=two?[[T2.red,'0 50% 0 0'],[T2.blue,'0 0 0 50%']]:[[T.red,'0 50% 50% 0'],[T.blue,'0 0 50% 50%'],[T.green,'50% 50% 0 0'],[T.yellow,'50% 0 0 50%']];
  return Q.map(([t,ins])=>`<i class="band" style="inset:${ins};box-shadow:inset 0 0 0 ${w} ${t.bg}"></i>`).join('')}
function runTestSet(n){tset=n;rep=0;tLast='';$('guides').innerHTML=stroopBands();tRule=cfg.mode==='multi'?(cfg.rulemode==='set'?(n%2?'colour':'arrow'):pick(['colour','arrow'])):null;
  $('guides').style.display='block';beep(990,.2);if(tRule)say('Rule, '+RL[tRule]);nextCue()}
function nextCue(){if(!running)return;if(rep>=cfg.reps){phase='';return endSet(tset)}
  phase='wait';paint();clearCall();$('fb').textContent='';clk('');
  $('meta').textContent=`Set ${tset} of ${cfg.sets}, ${rep+1} of ${cfg.reps}`;$('tag').textContent=tRule?RL[tRule].toUpperCase():'';
  waitT=later(fireCue,800+Math.random()*1200)}
function fireCue(){if(!running)return;let sw=false;
  if(tRule&&cfg.rulemode==='call'&&rep>0&&Math.random()<.3){tRule=tRule==='colour'?'arrow':'colour';sw=true}
  const c=makeCall(tLast,tRule);tLast=c.key;show(c);
  $('tag').textContent=tRule?((sw?'SWITCH: ':'')+RL[tRule].toUpperCase()):'';
  if(sw)say('Switch');else if(c.opp)beep(240,.18);else say(c.speak);cur={c,ans:answer(c,tRule),t0:performance.now()};phase='cue';
  requestAnimationFrame(()=>{if(cur)cur.t0=performance.now()});
  cueT=later(()=>resolve(null),c.t==='hold'?1300:2000)}
function resolve(tap){if(phase!=='cue')return;phase='fb';clearLater(cueT);const{c,ans}=cur;let rt=null,ok,msg;
  if(c.t==='hold'){ok=!tap;msg=ok?'Held':'Moved on HOLD'}
  else if(!tap){ok=false;msg='Too slow'}
  else{rt=tap.t-cur.t0;const z=zoneOf(ans.k,tap.x,tap.y);ok=z===ans.z&&rt>=100;msg=rt<100?'Too early':ok?'Right':'Wrong way'}
  trials.push({rt:c.t==='hold'?null:rt,ok,hold:c.t==='hold',z:ans?ans.z:'',hex:c.t==='colour'?repHex(c):''});
  paint();clearCall();$('word').textContent='';const hasRt=rt!=null&&c.t!=='hold';clk(hasRt?Math.round(rt)+' ms':'',hasRt);
  $('fb').textContent=(ok?'✓ ':'✗ ')+msg;$('fb').className=ok?'good':'bad';beep(ok?880:220,.08);buzz(ok?(tap?40:0):[60,60,60]);
  rep++;arc(1-rep/cfg.reps);later(nextCue,700)}
/* Skipping starts the set, and the Pause button then moves under the finger. So the rest of that tap, and a hurried second one, do nothing. */
let skipAt=0,downEl=null,downAt=0;const justSkipped=()=>Date.now()-skipAt<600;
$('run').addEventListener('pointerdown',e=>{downEl=e.target;downAt=Date.now()},true);
/* a click on the button counts only if its touch began there; keys and screen readers send no touch */
const strayClick=b=>justSkipped()||(downEl&&Date.now()-downAt<1000&&!b.contains(downEl));
$('run').addEventListener('pointerdown',e=>{if(!running||paused)return;const again=justSkipped();if(!again&&(!cdSkip||e.target.closest('button')))return;e.preventDefault();e.stopImmediatePropagation();if(!again){skipAt=Date.now();cdSkip()}});
$('run').addEventListener('pointerdown',e=>{if(e.target.closest('button')||paused||!running||!cfg||!cfg.test)return;e.preventDefault();const now=performance.now();
  if(phase==='cue')resolve({x:e.clientX,y:e.clientY,t:now});
  else if(phase==='wait'){clearLater(waitT);early++;phase='fb';$('fb').textContent='✗ Too early';$('fb').className='bad';beep(220,.08);buzz([60,60,60]);later(nextCue,900)}});
