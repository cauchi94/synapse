/* ---------- Progress tab ---------- */
let pKey=null,clearArm=false;
const pkOpt=keys=>{const cur=keys.find(k=>k[0]===pKey)||keys[0];return{k:'pkey',html:`<span>Test</span> <b>${esc(cur[1])}</b>`,aria:`Test: ${cur[1]}. Change`,title:'Test',cur:cur[0],opts:keys.map(([k,n])=>[k,n])}};
/* This week (Monday to Sunday): which days had any drill, session or tap test. No streak on purpose: rest days are fine. */
const WD=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
function renderWeek(){const n=new Date(),td=(n.getDay()+6)%7,at=i=>new Date(n.getFullYear(),n.getMonth(),n.getDate()-td+i).getTime();
  const on=WD.map((_,i)=>db.hist.some(e=>e.t>=at(i)&&e.t<at(i+1))),c=on.filter(Boolean).length;
  $('week').innerHTML=`<div class="card week"><div class="hd">This week<span>${c} day${c===1?'':'s'}</span></div><ul class="wk">${WD.map((d,i)=>`<li class="${on[i]?'on':i>td?'fut':''}${i===td?' now':''}"><i aria-hidden="true">${on[i]?SVGI('M5 12.5l4.5 4.5L19 7.5'):''}</i><span aria-hidden="true">${d[0]}</span><span class="vh">${d}${i===td?', today':''}${on[i]?': trained':''}</span></li>`).join('')}</ul></div>`}
function renderProgress(){renderWeek();const H=db.hist,tests=H.filter(e=>e.test&&e.avg!=null);
  const keys=[...new Map(tests.map(e=>[e.key,showName(e.name)])).entries()];if(!keys.some(k=>k[0]===pKey))pKey=keys.length?(keys.find(k=>k[0]==='t-react')||keys[keys.length-1])[0]:null;
  const a=advice();let h=`<div class="card psec"><div class="hhead"><div class="eyebrow" style="flex:1">Programme · level ${db.level}/10</div>${a.dir?'':tipB(a.txt,'About moving up a level')}</div><h3 style="margin:2px 0 0">${esc(LEVELS[db.level-1].name)}</h3>${a.dir?checkHtml(a,'pg'):`<p class="mute small" style="margin:2px 0 0">${esc(a.head)}</p>`}</div>`;
  h+=`<div class="hhead psec"><h2 style="margin:0;flex:1">Reaction time</h2>${keys.length?`<span class="optrow" id="pkrow" style="margin:0">${optHtml([pkOpt(keys)])}</span>`:''}</div>`;
  if(!keys.length)h+=`<div class="empty">No tap tests yet.<br><button class="btn pri" id="ptest" style="margin-top:10px">Start the reaction test</button></div>`;
  else{const ses=tests.filter(e=>e.key===pKey),first=ses[0],last=ses[ses.length-1],best=Math.min(...ses.map(e=>e.avg)),ch=last.avg-first.avg;
    const DAY=864e5,now=Date.now(),mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
    const chg=N=>{const r=ses.filter(e=>e.t>=now-N*DAY).map(e=>e.avg),p=ses.filter(e=>e.t<now-N*DAY&&e.t>=now-2*N*DAY).map(e=>e.avg);if(!r.length||!p.length)return'<b>–</b><i>not enough yet</i>';const d=Math.round(mean(r)-mean(p));return `<b>${d>0?'+':d<0?'−':'±'}${Math.abs(d)} ms</b><i class="${d<0?'up':d>0?'dn':''}">${d<0?'faster':d>0?'slower':'same'}</i>`};
    h+=`<div class="tiles"><div class="tile"><span>Sharpness, latest</span><b>${score(last)??'–'}</b></div><div class="tile"><span>Average, latest</span><b>${last.avg}<small>ms</small></b></div><div class="tile"><span>Best average</span><b>${best}<small>ms</small></b></div><div class="tile"><span>Sessions</span><b>${ses.length}</b></div></div>
    <div class="card"><div class="eyebrow">Average reaction time per session · ms · lower is faster</div><div class="chart" id="trend"></div></div>
    <div class="hhead psec"><h2 style="margin:0">Change</h2>${tipB('Your average in each window against the window before it.','About change')}</div>
    <ul class="rows">${[7,14,30].map(N=>`<li>Last ${N} days${chg(N)}</li>`).join('')}<li>Since your first session<b>${ses.length>1?(ch<=0?'−':'+')+Math.abs(ch)+' ms':'–'}</b><i class="${ch<0?'up':ch>0?'dn':''}">${ses.length>1?(ch<0?'faster':ch>0?'slower':'same'):''}</i></li></ul>`}
  h+=`<h2 class="psec" style="margin-bottom:8px">Recent sessions</h2>`;
  const rec=H.slice(-25).reverse();
  h+=rec.length?`<div class="hist">${rec.map(e=>`<div class="hrow"><span><b>${esc(showName(e.name))}</b><span class="m">${fdate(e.t)} · ${e.test?'tap test':'cones'} · ${e.done}/${e.sets} sets</span></span><span class="r">${e.test?(e.avg!=null?e.avg+' ms<br><span class="m">score '+(score(e)??'–')+'</span>':'–'):(e.worst!=null?['0','1','2','3+'][e.worst]+' wrong<br><span class="m">worst set</span>':'<span class="m">not rated</span>')}</span></div>`).join('')}</div>`:'<div class="empty">No sessions yet.</div>';
  h+=`<details><summary>Back up or restore</summary><p class="small mute">Drills and history live on this phone only.</p>
    <div class="row"><button class="btn pri" id="bcopy">Copy backup</button><span class="mute small" id="bmsg"></span></div>
    <label class="f">Paste a backup<textarea id="bpaste"></textarea></label><div class="row" style="margin-top:8px"><button class="btn" id="brest">Restore</button><button class="btn warn" id="bclear">Clear history</button></div></details>`;
  $('prog').innerHTML=h;wireCheck(a,'pg',renderProgress);
  if($('ptest'))$('ptest').onclick=()=>openSheet(testDrill(TESTS[0]));
  if($('pkrow'))$('pkrow').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;openOpt(b,pkOpt(keys),(k,v)=>{pKey=v;renderProgress()});if(optCtx)optCtx.box=$('prog')};
  if($('trend'))trendChart($('trend'),tests.filter(e=>e.key===pKey));
  $('bcopy').onclick=async()=>{const t=JSON.stringify(db);try{await navigator.clipboard.writeText(t);$('bmsg').textContent='Copied.'}catch(e){$('bpaste').value=t;$('bpaste').select();$('bmsg').textContent='Copy blocked here: the backup is in the box, select and copy it.'}};
  $('brest').onclick=()=>{try{const d=JSON.parse($('bpaste').value);if(!d||!Array.isArray(d.hist)||!Array.isArray(d.saved))throw 0;db={...db,...d};fixSessions();syncCustom();applyCones();persist();renderProgress();renderTrain();$('bmsg').textContent='Restored.'}catch(e){$('bmsg').textContent='That is not a valid backup. Nothing changed.'}};
  $('bclear').onclick=()=>{if(!clearArm){clearArm=true;$('bclear').textContent='Tap again: deletes all history';setTimeout(()=>{clearArm=false;if($('bclear'))$('bclear').textContent='Clear history'},3000);return}
    db.hist=[];persist();clearArm=false;renderProgress()}}
