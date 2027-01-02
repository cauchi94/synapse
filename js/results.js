/* ---------- results ---------- */
function stats(tr){const go=tr.filter(x=>!x.hold),hit=go.filter(x=>x.ok&&x.rt!=null),rts=hit.map(x=>x.rt);
  return{avg:rts.length?Math.round(rts.reduce((a,b)=>a+b,0)/rts.length):null,best:rts.length?Math.round(Math.min(...rts)):null,
    acc:tr.length?tr.filter(x=>x.ok).length/tr.length:null,miss:go.filter(x=>x.rt==null).length,wrong:go.filter(x=>!x.ok&&x.rt!=null).length,holdErr:tr.filter(x=>x.hold&&!x.ok).length,holds:tr.filter(x=>x.hold).length}}
/* Typical range: the middle 80% of your last 20 averages on this test before this run. Runs under 80% right are left out (fast guessing is not speed). */
const TYPN=5;
function typical(rec){const v=db.hist.filter(e=>e.test&&e.key===rec.key&&e.t<rec.t&&e.avg!=null&&e.acc>=.8).slice(-20).map(e=>e.avg).sort((a,b)=>a-b),n=v.length;if(n<TYPN)return{n};
  const q=p=>{const x=p*(n-1),i=Math.floor(x);return v[i]+((v[i+1]??v[i])-v[i])*(x-i)};let lo=q(.1),hi=q(.9);if(hi-lo<20){const m=(lo+hi)/2;lo=m-10;hi=m+10}
  lo=Math.round(lo);hi=Math.round(hi);return{n,lo,hi,pos:rec.avg==null?null:rec.avg<lo?-1:rec.avg>hi?1:0}}
const score=r=>r.avg==null||r.acc==null?null:Math.round(100*r.acc*(.5+.5*Math.min(1,Math.max(0,(900-r.avg)/600))));
/* Steady Sharpness: one value per day trained on this test (the mean of that day's runs), each day moving the score by a fifth of the gap.
   The first five days are a plain average. Days without a test change nothing, and runs stopped before the first set ended are left out. */
function steady(key,to=Infinity){const days=new Map();
  db.hist.forEach(e=>{if(!e.test||e.key!==key||e.t>to||e.acc==null||!(e.done>=1))return;const d=new Date(e.t).toDateString();days.set(d,[...(days.get(d)||[]),score(e)??0])});
  let s=null,n=0;for(const a of days.values()){const v=a.reduce((x,y)=>x+y,0)/a.length;n++;s=s==null?v:s+(v-s)*Math.max(.2,1/n)}return s==null?null:Math.round(s)}
function finish(stopped){const took=Math.round((rnow()-runT0)/1000);halt();
  const rec={t:Date.now(),key:drill.id,name:drill.name,level:drill.level||null,test:!!cfg.test,sets:cfg.sets,done:setsDone};
  if(cfg.test){Object.assign(rec,stats(trials),{tr:trials.map(x=>[x.rt==null?-1:Math.round(x.rt),x.ok?1:0,x.hold?1:0,x.z,x.hex]),early});
    rec.score=score(rec);const prev=db.hist.filter(e=>e.test&&e.key===rec.key&&e.avg!=null&&e.acc>=.8);rec.pb=rec.avg!=null&&rec.acc>=.8&&rec.done>=1&&prev.length>0&&rec.avg<Math.min(...prev.map(e=>e.avg))}
  else if(cfg.mode==='timer')Object.assign(rec,{timer:true,secs:took});else{rec.calls=calls;if(cfg.slow)rec.slow=true}
  db.hist.push(rec);if(db.hist.length>400)db.hist=db.hist.slice(-400);persist();
  if(!ses){showSummary(rec);return}
  ses.recs.push(rec);if(stopped!==true&&ses.i<ses.items.length-1){const o=ses.items[++ses.i];start(o.d,o.c,true)}else showSesSummary()}
const unpack=r=>(r.tr||[]).map(([rt,ok,hold,z,hex])=>({rt:rt<0?null:rt,ok:!!ok,hold:!!hold,z:z||'',hex:hex||''}));
const fdate=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'});
/* run it again on the left, out on the right. skip: nothing is rated yet, so leaving is quiet and the orange button is the answer itself */
const endRow=skip=>`<div class="end"><button class="key" id="sumagain" aria-label="Run it again">${ICON('again')}</button>${skip?'<button class="key w" id="sumdone">Skip</button>':`<button class="go" id="sumdone" aria-label="Done">${TICK}</button>`}</div>`;
const MISS=['0','1','2','3+'];
function rate(rec,w){rec.worst=w;const r=db.hist.find(x=>x.t===rec.t);if(r)r.worst=w;persist()}
function openSummary(h,again){$('sumbody').innerHTML=h;showPage('summary');$('sumagain').onclick=()=>{hidePage('summary');launch(again)};
  /* back to the open tab. On Home the day's cone drops on the stack, and a level that is ready is asked about there. */
  $('sumdone').onclick=()=>{hidePage('summary');fillQuick();redraw()}}
/* each rep as a dot where you had to go, in the cone's colour: nearer the middle is faster. A cross is a wrong way or too slow. They fly out from the middle. */
const ZANG={F:0,FR:45,R:90,BR:135,B:180,BL:225,L:270,FL:315};
function repMap(tr){const R=180,C=195,P=tr.filter(x=>!x.hold&&x.z in ZANG),top=Math.max(600,Math.ceil(Math.max(0,...P.map(p=>p.rt||0))/300)*300),r=v=>Math.min(1,v/top)*R,by={};
  P.forEach(p=>(by[p.z]=by[p.z]||[]).push(p));let s='';
  for(const k of[1,2,3])s+=`<circle cx="${C}" cy="${C}" r="${R*k/3}"/>`;
  s=`<g fill="none" stroke="var(--line)" stroke-width="2">${s}</g>`;
  for(const k of[1,2,3])s+=`<text x="${C}" y="${C-R*k/3+5}" text-anchor="middle">${top*k/3}</text>`;
  let o=0;for(const z in by){const L=by[z],n=L.length;L.forEach((p,i)=>{const a=(ZANG[z]+(n>1?(i/(n-1)-.5)*62:0))*Math.PI/180,d=p.rt==null?R:r(p.rt),dx=d*Math.sin(a),dy=-d*Math.cos(a),x=(C+dx).toFixed(1),y=(C+dy).toFixed(1),
      at=`style="--dx:${(-dx).toFixed(0)}px;--dy:${(-dy).toFixed(0)}px;transform-origin:${x}px ${y}px;animation-delay:${Math.min(600,o++*25)}ms"`;
    s+=p.ok?`<circle class="rep" ${at} cx="${x}" cy="${y}" r="9" fill="${p.hex||'var(--ink)'}" stroke="var(--ink)" stroke-width="2"/>`:`<path class="rep" ${at} d="M${x-7} ${y-7}l14 14m0-14l-14 14" stroke="var(--ink)" stroke-width="5"/>`})}
  return`<svg class="radar" viewBox="0 0 390 390" role="img" aria-label="Each rep: where you had to go, and how fast. Nearer the middle is faster.">${s}</svg>`}
const info=(l,v)=>`<div class="nrow"><span class="nl">${l}</span><span class="nv">${v}</span></div>`;
const stoppedTx=rec=>rec.done<rec.sets?`Stopped after ${rec.done} of ${rec.sets} sets`:'';
const more=h=>`<details><summary>More details${ICON('down')}</summary>${h}</details>`;
function showSummary(rec){if(rec.timer){openSummary(`<div><h1>${rec.done<rec.sets?'Stopped':'Done'}</h1><p class="hero" style="margin-top:20px" role="text" aria-label="${mmss(rec.secs)} minutes">${mmss(rec.secs)}<small>min</small></p><p style="margin-top:8px">${rec.done<rec.sets?`${rec.done} of ${rec.sets} sets`:`All ${rec.sets} sets`}</p></div>${endRow()}`,()=>start(drill,cfg));return}
  if(rec.slow){openSummary(`<div><h1>${rec.done<rec.sets?'Stopped':'Well done'}</h1><p class="hero" style="margin-top:20px">${rec.calls}<small>${rec.calls===1?'move':'moves'}</small></p><p style="margin-top:8px">${rec.done<rec.sets?`${rec.done} of ${rec.sets} sets`:`All ${rec.sets} sets`}</p></div>${endRow()}`,()=>start(drill,cfg));return}
  if(!rec.test){
    openSummary(`<h1>Most misses in a set?</h1>${stoppedTx(rec)?`<p class="mute">${stoppedTx(rec)}</p>`:''}<div class="rate" id="worst">${MISS.map((v,i)=>`<button data-w="${i}">${v}</button>`).join('')}</div>${endRow(true)}`,()=>start(drill,cfg));
    /* one answer and you are done */
    $('worst').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;rate(rec,+b.dataset.w);$('sumdone').click()};return}
  const tr=unpack(rec),go=tr.filter(x=>!x.hold),right=tr.filter(x=>x.ok).length,pv=db.hist.filter(e=>e.test&&e.key===rec.key&&e.t<rec.t&&e.avg!=null).pop(),d=pv&&rec.avg!=null?rec.avg-pv.avg:null,t=typical(rec),sh=steady(rec.key);
  openSummary(`<div><p class="hero${rec.avg!=null?'':' t'}" id="summs"${rec.avg!=null?` role="text" aria-label="${rec.avg} ms"`:''}>${rec.avg!=null?`<span></span><small>ms</small>`:'No right answers'}</p><p style="margin-top:8px">${right} of ${tr.length} right${rec.pb?', your fastest yet':d?`, ${Math.abs(d)} ms ${d<0?'faster':'slower'} than last time`:''}</p>${stoppedTx(rec)?`<p class="mute small">${stoppedTx(rec)}</p>`:''}</div>
    ${go.length?repMap(tr):''}${more(`${info('Sharpness, this run',`${score(rec)??0} of 100`)}${sh!=null?info('Sharpness',`${sh} of 100`):''}${info('Fastest',rec.best!=null?rec.best+' ms':'None')}${t.lo!=null?info('Your usual range',`${t.lo}–${t.hi} ms`):''}${info('Wrong way',rec.wrong)}${info('Too slow',rec.miss)}${rec.holds?info('Moved on HOLD',`${rec.holdErr} of ${rec.holds}`):''}${rec.early?info('Too early',rec.early):''}`)}${endRow()}`,()=>start(drill,cfg));
  if(rec.avg!=null)rollTo($('summs').firstChild,rec.avg,999)}
/* after a session: one row per drill; cone drills are rated here, all in one place */
function showSesSummary(){const S=ses,cones=S.recs.some(x=>!x.test&&!x.timer&&!x.slow),nm=i=>shortName(S.items[i].d);
  openSummary(`<h1>${cones?'Most misses in a set?':'Session done'}</h1>${S.recs.length<S.items.length||S.recs.some(x=>x.done<x.sets)?`<p class="mute">Stopped after ${S.recs.length} of ${S.items.length} drills</p>`:''}<div class="ses">${S.recs.map((x,i)=>`<div class="nrow">${nl(nm(i),`${x.done} of ${x.sets} sets`)}${x.timer?`<span class="nv">${mmss(x.secs)} min</span>`:x.slow?`<span class="nv">${x.calls} moves</span>`:x.test?`<span class="nv">${x.avg!=null?x.avg+' ms':'None right'}</span>`:`<span class="seg" data-r="${i}" role="group" aria-label="Most misses in ${esc(nm(i))}">${MISS.map((v,w)=>`<button class="key" data-w="${w}" aria-pressed="false">${v}</button>`).join('')}</span>`}</div>`).join('')}</div>${endRow()}`,()=>runSession(S.x));
  $('sumbody').querySelectorAll('.seg').forEach(g=>{g.onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;rate(S.recs[+g.dataset.r],+b.dataset.w);[...g.children].forEach(y=>y.setAttribute('aria-pressed',String(y===b)))}})}
