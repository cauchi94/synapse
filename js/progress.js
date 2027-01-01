/* ---------- Progress: one tap test over time ---------- */
let pKey=null;
const meBtn=()=>document.querySelector('#tab-saved [data-me]').outerHTML;
const testRuns=()=>db.hist.filter(e=>e.test&&e.avg!=null);
const runTest=t=>{const d=ready(testDrill(t));launch(()=>start(d,d.run))};
/* the drill behind a line on the chart: a tap test, or a drill he ran by tapping */
function keyDrill(k){const t=TESTS.find(x=>x.id===k);if(t)return testDrill(t);const m=/^prog-(\d+)$/.exec(k);if(m&&LEVELS[m[1]-1])return levelDrill(+m[1]);
  for(const G of LIB){const x=G.items.find(y=>y.id===k);if(x)return libDrill(x,G)}const s=db.saved.find(y=>y.id===k);return s?savedDrill(s):null}
function renderProgress(){const R=testRuns(),keys=[...new Map(R.map(e=>[e.key,showName(e.name)])).entries()];
  if(!keys.some(k=>k[0]===pKey))pKey=keys.length?R[R.length-1].key:null;
  const more=`<div class="rows">${keys.length?row('id="ptests"',nl('Other tap tests'),CHEV):''}${db.hist.length?row('id="phist"',nl('History'),CHEV):''}</div>`;
  if(!keys.length){$('prog').innerHTML=`<header class="top" style="min-height:56px"><h1>Progress</h1>${meBtn()}</header><div class="empty"><svg viewBox="0 0 335 120" aria-hidden="true" style="display:block;width:100%;margin-bottom:12px" stroke="var(--line)" stroke-width="2" stroke-dasharray="8 7"><path d="M0 4H335M0 60H335M0 116H335"/></svg><p>No tap tests yet</p></div><button class="go" id="ptest">Take your first test</button>${more}`}
  else{const s=R.filter(e=>e.key===pKey),last=s[s.length-1],sh=steady(pKey),was=steady(pKey,Date.now()-30*864e5),dr=keyDrill(pKey);
    $('prog').innerHTML=`<header class="top"><button class="tpick" id="pkey" data-o="pkey" aria-label="${esc(showName(last.name))}. Show another test"><span>${esc(showName(last.name))}</span>${SVGI('M6 9.5l6 6 6-6')}</button>${meBtn()}</header><p class="hero">${last.avg} ms</p><p>${s.length<2?'Your first run':sh==null?'Finish a set to get a Sharpness score':`Sharpness ${sh}${was==null?' of 100':sh===was?', same as 30 days ago':`, ${sh>was?'up':'down'} ${Math.abs(sh-was)} in 30 days`}`}</p>
      <div class="chart" id="trend"></div>${dr?'<button class="go" id="pagain">Test again</button>':''}${more}`;
    trendChart($('trend'),s);
    $('pkey').onclick=()=>openOpt($('pkey'),{k:'pkey',title:'Show',cur:pKey,opts:keys.map(([k,n])=>[k,n])},(k,v)=>{pKey=v;renderProgress()});
    if(dr)$('pagain').onclick=()=>{const x=ready(dr,true);launch(()=>start(x,x.run))}}
  if($('ptest'))$('ptest').onclick=openTests;if($('ptests'))$('ptests').onclick=openTests;if($('phist'))$('phist').onclick=openHist}
/* pick a tap test: a tap starts it */
function openTests(){$('tests').innerHTML=TESTS.map(t=>row(`data-t="${t.id}"`,nl(t.name,t.line),CHEV,'two')).join('');showPage('testpick')}
$('tpback').onclick=()=>hidePage('testpick');
$('tests').onclick=e=>{const b=e.target.closest('[data-t]');if(b){hidePage('testpick');pKey=b.dataset.t;runTest(TESTS.find(t=>t.id===b.dataset.t))}};

/* ---------- history: the last weeks, the change, every run ---------- */
/* The last five weeks, Monday to Sunday, this week at the bottom: a square for each day with any drill, session or tap test.
   No streak on purpose: a rest day is only a small dot, never an empty box to fill. */
const WD=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const WEEKS=5;
function renderWeek(){const n=new Date(),td=(n.getDay()+6)%7,at=i=>new Date(n.getFullYear(),n.getMonth(),n.getDate()-td+i).getTime(),from=-7*(WEEKS-1);
  const on=i=>db.hist.some(e=>e.t>=at(i)&&e.t<at(i+1)),days=Array.from({length:7*WEEKS},(_,k)=>({i:from+k,on:on(from+k)})),wk=days.filter(d=>d.i>=0&&d.on).map(d=>WD[d.i]);
  const cell=({i,on})=>`<i class="${on?'on':''}${i===td?' now':''}${i>td?' next':''}"></i>`;
  $('week').innerHTML=`<div class="wk" role="img" aria-label="Last ${WEEKS} weeks: trained on ${days.filter(d=>d.on).length} days. This week: ${wk.join(', ')||'not yet'}"><span></span>${WD.map((d,i)=>`<b class="${i===td?'now':''}">${d[0]}</b>`).join('')}${
    Array.from({length:WEEKS},(_,w)=>`<span>${fdate(at(from+7*w))}</span>${days.slice(7*w,7*w+7).map(cell).join('')}`).join('')}</div>`}
function openHist(){renderWeek();const s=testRuns().filter(e=>e.key===pKey),DAY=864e5,now=Date.now(),mean=a=>a.reduce((x,y)=>x+y.avg,0)/a.length;
  const chg=[7,14,30].map(N=>{const r=s.filter(e=>e.t>=now-N*DAY),p=s.filter(e=>e.t<now-N*DAY&&e.t>=now-2*N*DAY);if(!r.length||!p.length)return'';const d=Math.round(mean(r)-mean(p));
    return info(`Last ${N} days`,d?`${Math.abs(d)} ms ${d<0?'faster':'slower'}`:'The same')}).join('')+(s.length>1?info('Since your first run',(d=>d?`${Math.abs(d)} ms ${d<0?'faster':'slower'}`:'The same')(s[s.length-1].avg-s[0].avg)):'');
  $('histbody').innerHTML=(chg?`<h2>${esc(showName(s[0].name))}</h2><div class="rows">${chg}</div><h2>Runs</h2>`:'')+`<div class="rows">${db.hist.slice(-25).reverse().map(e=>`<div class="nrow two">${nl(showName(e.name),`${fdate(e.t)}, ${e.done} of ${e.sets} sets`)}<span class="nv">${e.test?(e.avg!=null?e.avg+' ms':'None right'):e.worst!=null?`${MISS[e.worst]} miss${e.worst===1?'':'es'}`:'Not rated'}</span></div>`).join('')}</div>`;
  showPage('history')}
$('hiback').onclick=()=>hidePage('history');
