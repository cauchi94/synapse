/* first run */
let onbStep=1;const coneCard=$('conecard'),coneHome=coneCard.parentElement;
function onbShow(n){onbStep=n;[1,2,3].forEach(i=>$('onb'+i).hidden=i!==n);
  if(n===2){$('onbcones').appendChild(coneCard);renderCones()}if(n===3)$('onbtestlead').textContent=`A colour shows, you tap its side of the screen. It takes ${mins(totalSec({...BASE,...TESTS[0].s}))}.`;$('onb').scrollTop=0}
function onbDone(){db.onboarded=true;persist();coneHome.appendChild(coneCard);$('onb').classList.remove('show');renderTrain()}
$('onbgo1').onclick=()=>onbShow(2);$('onbgo2').onclick=()=>onbShow(3);$('onbnocones').onclick=()=>{db.runAs='test';persist();onbShow(3)};
document.querySelectorAll('[data-onbback]').forEach(b=>{b.onclick=()=>onbShow(onbStep-1)});$('onbskip').onclick=onbDone;
$('onbgo3').onclick=()=>{onbDone();tab('progress');runTest(TESTS[0])};
if(!db.onboarded){if(db.hist.length){db.onboarded=true;persist()}else{onbShow(1);$('onb').classList.add('show')}}
renderCones();
renderTrain();
