/* ---------- first run: see it work, your cones, your first test ---------- */
let onbStep=1;const coneCard=$('conecard'),coneHome=coneCard.parentElement,onbCourt=new Court($('onbcourt'),{maxw:390,cy:.58}),onbCourt3=new Court($('onbcourt3'),{maxw:380,cy:.6});
function onbShow(n){onbStep=n;[1,2,3].forEach(i=>$('onb'+i).hidden=i!==n);unstage(onbCourt);unstage(onbCourt3);
  if(n===1)stage(onbCourt,$('onbcard'),{...BASE},{drop:true,times:40});
  if(n===2){$('onbcones').appendChild(coneCard);layShelf(true)}
  if(n===3){const c={...BASE,...TESTS[0].s};$('onbtestlead').textContent=`A colour shows, you tap its side of the screen. It takes ${mins(totalSec(c))}.`;stage(onbCourt3,$('onbcard3'),c,{drop:true,times:12})}$('onb').scrollTop=0}
function onbDone(){db.onboarded=true;persist();unstage(onbCourt);unstage(onbCourt3);coneHome.appendChild(coneCard);hidePage('onb');fillQuick();tab('home')}
$('onbgo1').onclick=()=>onbShow(2);$('onbgo2').onclick=()=>onbShow(3);$('onbnocones').onclick=()=>{db.runAs='test';persist();onbShow(3)};
document.querySelectorAll('[data-onbback]').forEach(b=>{b.onclick=()=>onbShow(onbStep-1)});$('onbskip').onclick=onbDone;
$('onbgo3').onclick=()=>{onbDone();runTest(TESTS[0])};
renderSettings();fillQuick();tab('home');
/* the welcome comes before the first steps, and once a day on the way to your path */
if(!db.onboarded&&db.hist.length){db.onboarded=true;persist()}
if(!db.onboarded)hello('first',()=>{showPage('onb');onbShow(1)});
else{const day=new Date().toDateString();if(db.hello!==day){db.hello=day;persist(true);hello('day',()=>big.arrive())}else hello('short',()=>big.arrive())}
