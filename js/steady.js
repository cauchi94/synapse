/* ---------- steady drills: slow calls with time to step, hold and come back, standing at a worktop or sitting. For older adults, or anyone unsure on their feet.
   cfg.slow = true, step = seconds to get there (and back), stay = seconds to hold (none = no hold), sit = a drill that is only done sitting.
   Where the numbers come from: NHS and Otago balance exercises (5 to 10 s holds, about 10 steps to each side, near something solid) and
   stepping studies (a step to a cue takes older adults about 1 s, and slower for people who fall, so 4 s leaves room). Only to the side: no steps backwards. */
const SLOW_MIN={work:30,rest:30},STEP=[3,8],STAY=[5,10];
/* db.seat = false once he picks standing; until then sitting, the safer one */
const seated=c=>!!c.sit||db.seat!==false;
const sTx=v=>v+' s';
const slowLine=c=>c.sit?'Lift the knee the arrow points to, then lower it slowly'
  :seated(c)?(c.stay?'Reach one foot to the colour, hold it there, then bring it back':'Tap the colour with your foot, then bring it back')
  :c.stay?'Step to the colour, hold it there, then step back':'Step to the colour, then step back';
/* the second line under a cue: what to do */
const slowSub=c=>c.sit?'Lift':seated(c)?(c.stay?'Reach':'Tap it'):'Step';
/* what to do now: in a rest there is time to sit down, and 10 s to get back up */
const slowReady=(c,resting)=>resting?(seated(c)?'Breathe easy':'Sit down if you like'):seated(c)?'Sit tall, feet flat':'Both hands on the worktop';
function slowOpts(c){return(c.sit?'':keys('pos','Do it',seated(c)?'sit':'stand',[['sit',ICON('chair'),'Sitting'],['stand',ICON('stand'),'Standing']]))
  +slider('step','Time for each step',c.step,STEP,sTx)+(c.stay?slider('stay','Hold for',c.stay,STAY,sTx):'')}
function setSlow(k,v){db.setup[sh.id]={...(db.setup[sh.id]||{}),[k]:v};persist();redrawSheet()}

/* one set. A step that has begun is always finished, so the set may end a little late. Left and right come equally often, in no order you can guess. */
function slowSet(n,end){const meta=`Set ${n} of ${cfg.sets}`,cycle=(cfg.step*2+(cfg.stay||0))*1000;let bag=[];
  const sub=t=>{$('sub').textContent=t;$('sub').style.setProperty('--sl',Math.max(1,t.length*.72))};
  const next=()=>{if(!running)return;if(end-rnow()<cycle/2)return endSet(n);
    if(!bag.length)bag=isArr(cfg)?['left','right','left','right']:['red','blue','red','blue'];
    const key=bag.splice(Math.floor(Math.random()*bag.length),1)[0];let c;do{c=makeCall('')}while(c.key!==key);
    calls++;show(c);$('meta').textContent=meta;$('tag').textContent='';beep(880,.09);say(c.speak);later(cfg.stay?()=>hold(cfg.stay):back,cfg.step*1000)};
  const hold=s=>{if(!running)return;if(s<=0)return back();if(s===cfg.stay)say('Hold');sub(`Hold ${s}`);later(()=>hold(s-1),1000)};
  const back=()=>{if(!running)return;const t=cfg.sit?'DOWN':'BACK';clearCall();paint();$('word').textContent=t;fit($('word'),t,.7);beep(560,.12);
    say(cfg.sit?'And down':seated(cfg)?'Foot back':'Step back');later(next,cfg.step*1000+Math.random()*2000)};
  resumeCue=next;beep(990,.25);later(next,1000)}

/* ---------- before the first steady drill of the day, and again when sitting becomes standing ---------- */
const SAFE={stand:['Stand facing a worktop or a heavy table, both hands on it, the phone in view.','Put a cone one small step to each side.','Clear the floor, and wear shoes that don’t slip.'],
  sit:['Use a solid chair without wheels.','Sit upright, feet flat on the floor.','Put a cone beside each foot, a short reach away.'],
  march:['Use a solid chair without wheels.','Sit upright, feet flat on the floor.','Hold the sides of the chair.']};
let safeFn=null,safeSit=false;
const safeKey=()=>new Date().toDateString()+(safeSit||db.seat!==false?', sitting':', standing');
function careful(L,fn){const S=L.filter(c=>c.slow);safeSit=S.length>0&&S.every(c=>c.sit);if(!S.length||db.careful===safeKey())return fn();safeFn=fn;renderSafe();showPage('before')}
function renderSafe(){const sit=db.seat!==false;$('bfpos').hidden=safeSit;$('bfpos').innerHTML=[['sit','chair','Sitting',sit],['stand','stand','Standing',!sit]].map(([v,i,t,on])=>`<button class="key" data-v="${v}" aria-pressed="${on}">${ICON(i)}${t}</button>`).join('');
  $('bflist').innerHTML=SAFE[safeSit?'march':sit?'sit':'stand'].map(t=>`<li>${t}</li>`).join('')}
$('bfpos').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;db.seat=v==='sit';persist();renderSafe();$('bfpos').querySelector(`[data-v="${v}"]`).focus({preventScroll:true})};
$('bfback').onclick=()=>{hidePage('before');redraw()};
$('bfgo').onclick=()=>{db.careful=safeKey();persist();hidePage('before');safeFn()};
