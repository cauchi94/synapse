/* ---------- results ---------- */
function stats(tr){const go=tr.filter(x=>!x.hold),hit=go.filter(x=>x.ok&&x.rt!=null),rts=hit.map(x=>x.rt);
  return{avg:rts.length?Math.round(rts.reduce((a,b)=>a+b,0)/rts.length):null,best:rts.length?Math.round(Math.min(...rts)):null,
    acc:tr.length?tr.filter(x=>x.ok).length/tr.length:null,miss:go.filter(x=>x.rt==null).length,wrong:go.filter(x=>!x.ok&&x.rt!=null).length,holdErr:tr.filter(x=>x.hold&&!x.ok).length,holds:tr.filter(x=>x.hold).length}}
/* Typical range: the middle 80% of your last 20 averages on this test before this run. Runs under 80% right are left out (fast guessing is not speed). */
const TYPN=5;
function typical(rec){const v=db.hist.filter(e=>e.test&&e.key===rec.key&&e.t<rec.t&&e.avg!=null&&e.acc>=.8).slice(-20).map(e=>e.avg).sort((a,b)=>a-b),n=v.length;if(n<TYPN)return{n};
  const q=p=>{const x=p*(n-1),i=Math.floor(x);return v[i]+((v[i+1]??v[i])-v[i])*(x-i)};let lo=q(.1),hi=q(.9);if(hi-lo<20){const m=(lo+hi)/2;lo=m-10;hi=m+10}
  lo=Math.round(lo);hi=Math.round(hi);return{n,lo,hi,pos:rec.avg==null?null:rec.avg<lo?-1:rec.avg>hi?1:0}}
const keyOf=d=>d.kind==='prog'?d.id:d.id;
const score=r=>r.avg==null||r.acc==null?null:Math.round(100*r.acc*(.5+.5*Math.min(1,Math.max(0,(900-r.avg)/600))));
/* Steady Sharpness: one value per day trained on this test (the mean of that day's runs), each day moving the score by a fifth of the gap.
   The first five days are a plain average. Days without a test change nothing, and runs stopped before the first set ended are left out. */
function steady(key,to=Infinity){const days=new Map();
  db.hist.forEach(e=>{if(!e.test||e.key!==key||e.t>to||e.acc==null||!(e.done>=1))return;const d=new Date(e.t).toDateString();days.set(d,[...(days.get(d)||[]),score(e)??0])});
  let s=null,n=0;for(const a of days.values()){const v=a.reduce((x,y)=>x+y,0)/a.length;n++;s=s==null?v:s+(v-s)*Math.max(.2,1/n)}return s==null?null:Math.round(s)}
function finish(stopped){halt();
  const rec={t:Date.now(),key:keyOf(drill),name:drill.name,level:drill.level||null,test:!!cfg.test,sets:cfg.sets,done:setsDone};
  if(cfg.test){Object.assign(rec,stats(trials),{tr:trials.map(x=>[x.rt==null?-1:Math.round(x.rt),x.ok?1:0,x.hold?1:0,x.z,x.hex]),early});
    rec.score=score(rec);const prev=db.hist.filter(e=>e.test&&e.key===rec.key&&e.avg!=null&&e.acc>=.8);rec.pb=rec.avg!=null&&rec.acc>=.8&&rec.done>=1&&prev.length>0&&rec.avg<Math.min(...prev.map(e=>e.avg))}
  else rec.calls=calls;
  db.hist.push(rec);if(db.hist.length>400)db.hist=db.hist.slice(-400);persist();
  if(!ses){showSummary(rec);return}
  ses.recs.push(rec);if(stopped!==true&&ses.i<ses.items.length-1){const o=ses.items[++ses.i];start(o.d,o.c,true)}else showSesSummary()}
const unpack=r=>(r.tr||[]).map(([rt,ok,hold,z,hex])=>({rt:rt<0?null:rt,ok:!!ok,hold:!!hold,z:z||'',hex:hex||''}));
const fdate=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'});
const AGAIN='M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4.5V9H15';
const endRow=`<div class="again"><button class="rbtn" id="again" aria-label="Run it again">${SVGI(AGAIN)}</button><button class="done" id="sumdone" aria-label="Done">${TICK}</button></div>`;
const MISS=['0','1','2','3+'];
function rate(rec,w){rec.worst=w;const r=db.hist.find(x=>x.t===rec.t);if(r)r.worst=w;persist()}
/* after a level: the move-up or move-down question, when there is one */
function askLevel(level){if(!level||db.level!==level)return false;const a=advice();if(!a.dir)return false;
  $('sumadv').innerHTML=checkHtml(a,'sum');wireCheck(a,'sum',()=>{$('sumadv').innerHTML=''});return true}
function openSummary(h,again){$('sumbody').innerHTML=h;showPage('summary');$('again').onclick=()=>{hidePage('summary');launch(again)};
  $('sumdone').onclick=()=>{hidePage('summary');renderTrain();if($('tab-saved').classList.contains('show'))renderSaved();if($('tab-progress').classList.contains('show'))renderProgress()}}
/* each rep as a dot where you had to go, in the cone's colour: nearer the middle is faster. A cross is a wrong way or too slow. */
const ZANG={F:0,FR:45,R:90,BR:135,B:180,BL:225,L:270,FL:315};
function repMap(tr){const R=180,C=195,P=tr.filter(x=>!x.hold&&x.z in ZANG),top=Math.max(600,Math.ceil(Math.max(0,...P.map(p=>p.rt||0))/300)*300),r=v=>Math.min(1,v/top)*R,by={};
  P.forEach(p=>(by[p.z]=by[p.z]||[]).push(p));let s='';
  for(const k of[1,2,3])s+=`<circle cx="${C}" cy="${C}" r="${R*k/3}"/>`;
  s=`<g fill="none" stroke="var(--line)" stroke-width="2">${s}<path d="M0 ${C}H390M${C} 0V390"/></g>`;
  for(const k of[1,2,3])s+=`<rect x="${C-20}" y="${C-R*k/3-9}" width="40" height="18" fill="var(--bg)"/><text x="${C}" y="${C-R*k/3+5}" text-anchor="middle">${top*k/3}</text>`;
  for(const z in by){const L=by[z],n=L.length;L.forEach((p,i)=>{const a=(ZANG[z]+(n>1?(i/(n-1)-.5)*62:0))*Math.PI/180,d=p.rt==null?R:r(p.rt),x=(C+d*Math.sin(a)).toFixed(1),y=(C-d*Math.cos(a)).toFixed(1);
    s+=p.ok?`<circle class="rep" cx="${x}" cy="${y}" r="9" fill="${p.hex||'var(--ink)'}" stroke="var(--ink)" stroke-width="2"/>`:`<path class="rep" d="M${x-7} ${y-7}l14 14m0-14l-14 14" stroke="var(--ink)" stroke-width="5"/>`})}
  return`<svg class="radar" viewBox="0 0 390 390" role="img" aria-label="Each rep: where you had to go, and how fast. Nearer the middle is faster.">${s}</svg>`}
const info=(l,v)=>`<div class="nrow"><span class="nl">${l}</span><span class="nv">${v}</span></div>`;
const stoppedTx=rec=>rec.done<rec.sets?`Stopped after ${rec.done} of ${rec.sets} sets`:'';
function showSummary(rec){if(!rec.test){openSummary(`<h1>Most misses in a set?</h1>${stoppedTx(rec)?`<p>${stoppedTx(rec)}</p>`:''}<div id="worst">${MISS.map((v,i)=>`<button data-w="${i}">${v}</button>`).join('')}</div><div id="sumadv"></div>${endRow}`,()=>start(drill,cfg));
    $('worst').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;rate(rec,+b.dataset.w);[...$('worst').children].forEach(x=>x.classList.toggle('on',x===b));
      /* one answer and you are done, unless there is a level to decide on */
      if(askLevel(rec.level)){$('sumadv').scrollIntoView({block:'nearest'})}else $('sumdone').click()};return}
  const tr=unpack(rec),go=tr.filter(x=>!x.hold),right=tr.filter(x=>x.ok).length,pv=db.hist.filter(e=>e.test&&e.key===rec.key&&e.t<rec.t&&e.avg!=null).pop(),d=pv&&rec.avg!=null?rec.avg-pv.avg:null,t=typical(rec),sh=steady(rec.key);
  openSummary(`<p class="hero">${rec.avg!=null?rec.avg+' ms':'No right answers'}</p><p style="margin-top:12px">${right} of ${tr.length} right${rec.pb?', your fastest yet':d?`, ${Math.abs(d)} ms ${d<0?'faster':'slower'} than last time`:''}</p>${stoppedTx(rec)?`<p class="mute small">${stoppedTx(rec)}</p>`:''}
    ${go.length?repMap(tr):''}<div id="sumadv"></div>${endRow}
    <details><summary>More</summary><div class="rows">${info('Sharpness, this run',`${score(rec)??0} of 100`)}${sh!=null?info('Sharpness',`${sh} of 100`):''}${info('Fastest',rec.best!=null?rec.best+' ms':'None')}${t.lo!=null?info('Your usual range',`${t.lo}–${t.hi} ms`):''}${info('Wrong way',rec.wrong)}${info('Too slow',rec.miss)}${rec.holds?info('Moved on HOLD',`${rec.holdErr} of ${rec.holds}`):''}${rec.early?info('Too early',rec.early):''}</div></details>`,()=>start(drill,cfg));
  askLevel(rec.level)}
/* after a session: one row per drill; cone drills are rated here, all in one place */
function showSesSummary(){const S=ses,lv=db.level,cones=S.recs.some(x=>!x.test),nm=i=>shortName(S.items[i].d);
  openSummary(`<h1>${cones?'Most misses in a set?':'Session done'}</h1>${S.recs.length<S.items.length||S.recs.some(x=>x.done<x.sets)?`<p>Stopped after ${S.recs.length} of ${S.items.length} drills</p>`:''}<div class="rows" style="margin-top:20px">${S.recs.map((x,i)=>`<div class="nrow two">${nl(nm(i),`${x.done} of ${x.sets} sets`)}${x.test?`<span class="nv">${x.avg!=null?x.avg+' ms':'None right'}</span>`:`<span class="seg" data-r="${i}" role="group" aria-label="Most misses in ${esc(nm(i))}">${MISS.map((v,w)=>`<button data-w="${w}">${v}</button>`).join('')}</span>`}</div>`).join('')}</div><div id="sumadv"></div>${endRow}`,()=>runSession(S.x));
  const ask=()=>{if(S.recs.some(x=>x.level===lv&&(x.test||x.worst!=null)))askLevel(lv)};
  $('sumbody').querySelectorAll('.seg').forEach(g=>{g.onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;rate(S.recs[+g.dataset.r],+b.dataset.w);[...g.children].forEach(y=>y.classList.toggle('on',y===b));ask()}});ask()}
