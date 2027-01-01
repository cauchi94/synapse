/* ---------- results ---------- */
function stats(tr){const go=tr.filter(x=>!x.hold),hit=go.filter(x=>x.ok&&x.rt!=null),rts=hit.map(x=>x.rt);
  return{avg:rts.length?Math.round(rts.reduce((a,b)=>a+b,0)/rts.length):null,best:rts.length?Math.round(Math.min(...rts)):null,
    acc:tr.length?tr.filter(x=>x.ok).length/tr.length:null,miss:go.filter(x=>x.rt==null).length,wrong:go.filter(x=>!x.ok&&x.rt!=null).length,holdErr:tr.filter(x=>x.hold&&!x.ok).length,holds:tr.filter(x=>x.hold).length}}
/* Typical range: the middle 80% of your last 20 averages on this test before this run. Runs under 80% right are left out (fast guessing is not speed). */
const TYPN=5;
function typical(rec){const v=db.hist.filter(e=>e.test&&e.key===rec.key&&e.t<rec.t&&e.avg!=null&&e.acc>=.8).slice(-20).map(e=>e.avg).sort((a,b)=>a-b),n=v.length;if(n<TYPN)return{n};
  const q=p=>{const x=p*(n-1),i=Math.floor(x);return v[i]+((v[i+1]??v[i])-v[i])*(x-i)};let lo=q(.1),hi=q(.9);if(hi-lo<20){const m=(lo+hi)/2;lo=m-10;hi=m+10}
  lo=Math.round(lo);hi=Math.round(hi);return{n,lo,hi,pos:rec.avg==null?null:rec.avg<lo?-1:rec.avg>hi?1:0}}
function typRow(rec){if(rec.avg==null)return'';const t=typical(rec),m=TYPN-t.n+(rec.acc>=.8?0:1);if(t.lo==null)return`<li class="typ"><div class="th"><span>Your typical range</span><i>after ${m} more run${m===1?'':'s'}</i></div></li>`;
  const pad=(t.hi-t.lo)*.5,a=Math.min(t.lo,rec.avg)-pad,b=Math.max(t.hi,rec.avg)+pad,X=v=>((v-a)/(b-a)*100).toFixed(1);
  return`<li class="typ"><div class="th"><span>Typical ${t.lo}–${t.hi} ms</span><i class="${t.pos>0?'dn':t.pos<0&&rec.acc>=.8?'up':''}">${['faster than usual','in your range','slower than usual'][t.pos+1]}</i></div><div class="tb" aria-hidden="true"><s style="left:${X(t.lo)}%;width:${(X(t.hi)-X(t.lo)).toFixed(1)}%"></s><u style="left:${X(rec.avg)}%"></u></div></li>`}
const keyOf=d=>d.kind==='prog'?d.id:d.id;
const score=r=>r.avg==null||r.acc==null?null:Math.round(100*r.acc*(.5+.5*Math.min(1,Math.max(0,(900-r.avg)/600))));
function gauge(v,label){const R=88,c=2*Math.PI*R,arc=c*.75,f=v==null?0:arc*v/100;
  return `<div class="gauge" role="img" aria-label="${label} ${v??'none'} out of 100"><svg viewBox="0 0 220 200"><g transform="rotate(135 110 110)"><circle cx="110" cy="110" r="${R}" fill="none" stroke="var(--line)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${arc} ${c}"/><circle cx="110" cy="110" r="${R}" fill="none" stroke="var(--acc)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${f} ${c}"/></g></svg><div class="v">${v??'–'}</div><div class="l">${label}</div></div>`}
function finish(stopped){halt();
  const rec={t:Date.now(),key:keyOf(drill),name:drill.name,level:drill.level||null,test:!!cfg.test,sets:cfg.sets,done:setsDone};
  if(cfg.test){Object.assign(rec,stats(trials),{tr:trials.map(x=>[x.rt==null?-1:Math.round(x.rt),x.ok?1:0,x.hold?1:0]),early});
    rec.score=score(rec);const prev=db.hist.filter(e=>e.test&&e.key===rec.key&&e.avg!=null);rec.pb=rec.avg!=null&&rec.acc>=.8&&rec.done>=1&&prev.length>0&&rec.avg<Math.min(...prev.map(e=>e.avg))}
  else rec.calls=calls;
  db.hist.push(rec);if(db.hist.length>400)db.hist=db.hist.slice(-400);persist();
  if(!ses){showSummary(rec);return}
  ses.recs.push(rec);if(stopped!==true&&ses.i<ses.items.length-1){const o=ses.items[++ses.i];start(o.d,o.c,true)}else showSesSummary()}
/* session summary: one row per drill; cone drills are rated here, all in one place */
function showSesSummary(){const S=ses,n=S.items.length,done=S.recs.filter(x=>x.done>=x.sets).length,lv=db.level,mins=Math.max(1,Math.round((Date.now()-S.t0)/6e4)),cones=S.recs.some(x=>!x.test);
  $('sumbody').innerHTML=`<h1 style="margin:6px 0 4px">${esc(S.x.name)}</h1><div class="eyebrow">${done===n?'Session done':'Stopped'} · ${done} of ${n} drill${n>1?'s':''} · ${mins} min</div>
    ${cones?'<h3 style="font:600 19px/1.3 var(--font);margin:20px 0 0">Wrong moves in your worst set?</h3>':''}
    <div class="list">${S.recs.map((x,i)=>`<div class="srate"><span><b>${esc(x.name)}</b><span class="m">${x.done}/${x.sets} sets${x.test?'':` · ${x.calls} call${x.calls===1?'':'s'}`}</span></span>${x.test?`<span class="res">${x.avg!=null?x.avg+' ms':'–'}<br><span class="m">${Math.round((x.acc||0)*100)}% right${x.pb?' · best yet':''}</span>${x.avg!=null&&!x.pb&&typical(x).pos?`<br><span class="m">${typical(x).pos<0?'faster':'slower'} than usual</span>`:''}</span>`:`<span class="seg" data-r="${i}" role="group" aria-label="Wrong moves in ${esc(x.name)}">${['0','1','2','3+'].map((v,w)=>`<button data-w="${w}">${v}</button>`).join('')}</span>`}</div>`).join('')}</div>
    <div id="sumadv" style="display:none"></div><div class="row" style="margin-top:16px;gap:8px"><button class="btn grow" id="again" style="min-height:48px">Run again</button><button class="icbtn ok" id="sumdone" aria-label="Done"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>`;
  const adv=()=>{if(db.level!==lv||!S.recs.some(x=>x.level===lv&&(x.test||x.worst!=null)))return;const a=advice(),el=$('sumadv');el.style.display='block';el.innerHTML=checkHtml(a,'sum');wireCheck(a,'sum',()=>{el.innerHTML=`<div class="check"><b>Now on level ${db.level}</b></div>`})};
  $('sumbody').querySelectorAll('.srate .seg').forEach(g=>{g.onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;const x=S.recs[+g.dataset.r];x.worst=+b.dataset.w;const h=db.hist.find(y=>y.t===x.t);if(h)h.worst=x.worst;persist();[...g.children].forEach(y=>y.classList.toggle('on',y===b));adv()}});
  adv();$('summary').classList.add('show');$('summary').scrollTop=0;
  $('again').onclick=()=>{$('summary').classList.remove('show');runSession(S.x)};
  $('sumdone').onclick=()=>{$('summary').classList.remove('show');renderTrain();renderSaved();if($('tab-progress').classList.contains('show'))renderProgress()}}
const unpack=r=>(r.tr||[]).map(([rt,ok,hold])=>({rt:rt<0?null:rt,ok:!!ok,hold:!!hold}));
const fdate=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'});
function showSummary(rec){const sw=n=>`set${n===1?'':'s'}`,stopped=rec.done<rec.sets?`Stopped after ${rec.done} of ${rec.sets} ${sw(rec.sets)}`:'';
  let h=rec.test?`<div class="eyebrow">${stopped||'Session done'}</div><h1 style="margin-top:4px">${esc(rec.name)}</h1>`
    :`<h1 style="margin:6px 0 4px">${esc(rec.name)}</h1><div class="eyebrow">${stopped||`Session done · ${rec.sets} of ${rec.sets} ${sw(rec.sets)}`} · ${rec.calls} call${rec.calls===1?'':'s'}</div>`;
  if(rec.test){const tr=unpack(rec);
    const pv=db.hist.filter(e=>e.test&&e.key===rec.key&&e.t<rec.t&&e.avg!=null).pop();
    const vs=(d,unit,better)=>d==null||!pv?'<i></i>':`<i class="${d===0?'':(better(d)?'up':'dn')}">${d>0?'+':d<0?'−':'±'}${Math.abs(d)}${unit}</i>`;
    h+=gauge(score(rec),'Sharpness')+(rec.pb?'<span class="badge">Personal best average for this test</span>':'')+
    `<ul class="rows" aria-label="What made the score"><li>Average reaction<b>${rec.avg??'–'} ms</b>${vs(pv&&rec.avg!=null?rec.avg-pv.avg:null,' ms',d=>d<0)}</li>${typRow(rec)}
    <li>Right<b>${Math.round((rec.acc||0)*100)}%</b>${vs(pv?Math.round((rec.acc-pv.acc)*100):null,' pts',d=>d>0)}</li>
    <li>Fastest<b>${rec.best??'–'} ms</b><i></i></li><li>Wrong way<b>${rec.wrong}</b><i></i></li><li>Too slow<b>${rec.miss}</b><i></i></li>
    ${rec.holds?`<li>Moved on HOLD<b>${rec.holdErr} of ${rec.holds}</b><i></i></li>`:''}${rec.early?`<li>Too early<b>${rec.early}</b><i></i></li>`:''}</ul>
    <p class="mute small" style="margin-top:-4px">${pv?'Right-hand column: change since your last '+esc(rec.name)+' on '+fdate(pv.t)+'.':'Your first run of this test: next time you will see the change.'}</p>
    <h2>Each rep</h2><div class="chart" id="repchart"></div>
    <p class="mute small">Lower is faster. Phone screens and touch add about 30–80 ms, so compare with your own past scores.</p>`}
  else h+=`<div style="margin-top:24px"><h3 style="font:600 22px/1.25 var(--font)">Wrong moves in your worst set?</h3>
    <div class="seg" id="worst">${['0','1','2','3+'].map((v,i)=>`<button data-w="${i}">${v}</button>`).join('')}</div></div>`;
  h+=`<div id="sumadv" style="display:none"></div><div class="row" style="margin-top:16px;gap:8px"><button class="btn grow" id="again" style="min-height:48px">Run again</button><button class="icbtn ok" id="sumdone" aria-label="Done"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>`;
  $('sumbody').innerHTML=h;$('summary').classList.add('show');$('summary').scrollTop=0;
  if(rec.test)repChart($('repchart'),unpack(rec),rec.avg);
  const showAdv=()=>{if(!rec.level||db.level!==rec.level)return;const a=advice();const el=$('sumadv');el.style.display='block';
    el.innerHTML=checkHtml(a,'sum');wireCheck(a,'sum',()=>{el.innerHTML=`<div class="check"><b>Now on level ${db.level}</b></div>`})};
  if(rec.test)showAdv();
  if($('worst'))$('worst').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;rec.worst=+b.dataset.w;const r=db.hist.find(x=>x.t===rec.t);if(r)r.worst=rec.worst;persist();$('sumdone').classList.add('ok');
    [...$('worst').children].forEach(x=>x.classList.toggle('on',x===b));showAdv()};
  $('again').onclick=()=>{$('summary').classList.remove('show');start(drill,cfg)};
  $('sumdone').onclick=()=>{$('summary').classList.remove('show');renderTrain();if($('tab-progress').classList.contains('show'))renderProgress()}}
