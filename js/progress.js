/* ---------- Progress: how fast, which side, how often. One at a time. ---------- */
let prView='speed',pKey=null,pWeek=0;
const testRuns=()=>db.hist.filter(e=>e.test&&e.avg!=null);
const runTest=t=>{const d=ready(testDrill(t));launch(()=>start(d,d.run))};
$('prview').onclick=e=>{const b=e.target.closest('[data-v]');if(b&&b.dataset.v!==prView){prView=b.dataset.v;renderProgress()}};
const SIDE=$('side'),sideHome=$('sidehome');
function renderProgress(){const R=testRuns(),keys=[...new Map(R.map(e=>[e.key,showName(e.name)])).entries()];
  sideHome.appendChild(SIDE);/* the court is moved, not made again */
  [...$('prview').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===prView));
  if(prView==='weeks')return renderWeeks();
  if(!keys.some(k=>k[0]===pKey))pKey=keys.length?R[R.length-1].key:null;
  if(!keys.length){$('prog').innerHTML=`<div class="empty">${coneStack(0,84)}<p>Take a tap test to see ${prView==='sides'?'which side is slow':'how fast you are'}</p></div><button class="go" id="ptest">Take your first test</button>`;$('ptest').onclick=()=>openTests();return}
  const s=R.filter(e=>e.key===pKey),last=s[s.length-1],dr=keyDrill(pKey),pick=`<button id="pkey" data-o="pkey" aria-label="${esc(showName(last.name))}. Show another test">${esc(showName(last.name))}${ICON('down')}</button>`,foot=dr?'<button class="go" id="pagain">Test again</button>':'';
  if(prView==='sides'){const m=sideTimes(pKey),slow=m&&Object.keys(m).reduce((a,z)=>m[z]>m[a]?z:a);
    $('prog').innerHTML=pick+(m?`<p class="hero t">${SIDE_NAME[slow]}</p><p>Your slowest side</p>`:`<div class="empty">${coneStack(0,84)}<p>A few more right answers on each side, and your slow one shows here</p></div>`)+foot;
    if(m){SIDE.setAttribute('aria-label',Object.entries(m).map(([z,v])=>`${SIDE_NAME[z]} ${v} ms`).join(', '));$('prog').insertBefore(SIDE,$('pagain')||null);drawSides(m,true)}}
  else{const sh=steady(pKey),was=steady(pKey,Date.now()-30*864e5),rest=s.length<2?'Your first run':sh==null?'Finish a set to get a Sharpness score':`Sharpness ${sh}${was==null?' of 100':sh===was?', same as 30 days ago':`, ${sh>was?'up':'down'} ${Math.abs(sh-was)} in 30 days`}`;
    $('prog').innerHTML=pick+`<p class="hero" id="pnum">${last.avg}<small>ms</small></p><p id="psay">${rest}</p><div class="chart" id="trend"></div>${foot}`;
    const shown=s.slice(-20),c=trendChart($('trend'),s),svg=$('trend').firstChild;
    /* a finger on the line: the big number and the words under it become that run's */
    const read=e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*c.W/r.width;let b=0;shown.forEach((_,i)=>{if(Math.abs(c.X(i)-x)<Math.abs(c.X(b)-x))b=i});
      $('pnum').firstChild.data=shown[b].avg;$('psay').textContent=`${fdate(shown[b].t)}, ${Math.round((shown[b].acc||0)*100)}% right`},off=()=>{if($('pnum')){$('pnum').firstChild.data=last.avg;$('psay').textContent=rest}};
    svg.onpointerdown=svg.onpointermove=read;svg.onpointerleave=svg.onpointercancel=off}
  $('pkey').onclick=()=>openOpt($('pkey'),{k:'pkey',title:'Show',cur:pKey,opts:[...keys.map(([k,n])=>[k,n]),['+','Another tap test']]},(k,v)=>{if(v==='+')openTests();else{pKey=v;renderProgress()}});
  if(dr)$('pagain').onclick=()=>{const x=ready(dr,true);launch(()=>start(x,x.run))}}
/* pick a tap test: a tap starts it */
function openTests(){$('tests').innerHTML=TESTS.map(t=>row(`data-t="${t.id}"`,poster({...BASE,...t.s}).replace('class="cue','class="tile cue')+nl(t.name,t.line),'')).join('');showPage('testpick')}
$('tpback').onclick=()=>hidePage('testpick');
$('tests').onclick=e=>{const b=e.target.closest('[data-t]');if(b){hidePage('testpick');pKey=b.dataset.t;runTest(TESTS.find(t=>t.id===b.dataset.t))}};

/* ---------- weeks: one stack of cones each, a cone for every day you trained. No streak on purpose: a rest day is nothing to fix. ---------- */
const WD=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],WEEKS=5;
const weekName=w=>w?w===-1?'Last week':`Week of ${fdate(dayStart(w))}`:'This week';
function renderWeeks(){const W=Array.from({length:WEEKS},(_,i)=>weekDays(i-WEEKS+1)),n=W.map(a=>a.filter(Boolean).length),all=n.reduce((a,b)=>a+b,0),d=W[WEEKS-1+pWeek],k=d.filter(Boolean).length;
  const runs=db.hist.length?row('id="phist"',nl('Every run'),CHEV):'';
  if(!all){$('prog').innerHTML=`<div class="empty">${coneStack(0,84)}<p>Every day you train puts a cone on this week’s stack</p></div>${runs}`}
  else{$('prog').innerHTML=`<p class="hero t">${daysTx(k)}</p><p>${weekName(pWeek)}${k?`: ${d.map((on,i)=>on&&WD[i]).filter(Boolean).join(', ')}`:''}</p>
    <div id="five" role="group" aria-label="Last ${WEEKS} weeks: trained on ${all} days">${W.map((_,i)=>{const w=i-WEEKS+1;return`<button data-w="${w}" aria-pressed="${w===pWeek}" aria-label="${weekName(w)}: ${daysTx(n[i])}">${coneStack(n[i],56,{dy:innerHeight<720?11:15})}<b>${n[i]}</b><span>${w?fdate(dayStart(w)):'Now'}</span></button>`}).join('')}</div>${runs}`;
    $('five').classList.toggle('pick',pWeek!==0);$('five').onclick=e=>{const b=e.target.closest('[data-w]');if(b){pWeek=+b.dataset.w;renderWeeks();$('five').querySelector(`[data-w="${pWeek}"]`).focus({preventScroll:true})}}}
  if($('phist'))$('phist').onclick=openHist}

/* ---------- every run: the change on the test you were looking at, then the last runs ---------- */
function openHist(){const s=testRuns().filter(e=>e.key===pKey),DAY=864e5,now=Date.now(),mean=a=>a.reduce((x,y)=>x+y.avg,0)/a.length;
  const chg=[7,14,30].map(N=>{const r=s.filter(e=>e.t>=now-N*DAY),p=s.filter(e=>e.t<now-N*DAY&&e.t>=now-2*N*DAY);if(!r.length||!p.length)return'';const d=Math.round(mean(r)-mean(p));
    return info(`Last ${N} days`,d?`${Math.abs(d)} ms ${d<0?'faster':'slower'}`:'The same')}).join('')+(s.length>1?info('Since your first run',(d=>d?`${Math.abs(d)} ms ${d<0?'faster':'slower'}`:'The same')(s[s.length-1].avg-s[0].avg)):'');
  $('histbody').innerHTML=(chg?`<h2>${esc(showName(s[0].name))}</h2><div class="rows">${chg}</div><h2>Runs</h2>`:'')+`<div class="rows">${db.hist.slice(-25).reverse().map(e=>`<div class="nrow">${nl(showName(e.name),`${fdate(e.t)}, ${e.done} of ${e.sets} sets`)}<span class="nv">${e.timer?mmss(e.secs)+' min':e.slow?e.calls+' moves':e.test?(e.avg!=null?e.avg+' ms':'None right'):e.worst!=null?`${MISS[e.worst]} miss${e.worst===1?'':'es'}`:'Not rated'}</span></div>`).join('')}</div>`;
  showPage('history')}
$('hiback').onclick=()=>hidePage('history');
