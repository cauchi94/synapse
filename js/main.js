/* first run */
let onbStep=1;const coneCard=$('cpick').parentElement,coneHome=coneCard.parentElement;
function onbShow(n){onbStep=n;[1,2,3].forEach(i=>$('onb'+i).hidden=i!==n);[...$('onbbar').children].forEach((x,i)=>x.classList.toggle('on',i<n));
  $('onbback').style.visibility=n>1?'visible':'hidden';if(n===2){$('onbcones').appendChild(coneCard);renderCones()}if(n===3)$('onbtestlead').textContent=`A short tap test, about ${fmtT(totalSec({...BASE,...TESTS[0].s}))}: a colour shows, you tap its side of the screen. It gives Progress a baseline to compare against.`;$('onb').scrollTop=0}
function onbDone(){db.onboarded=true;persist();coneHome.appendChild(coneCard);$('onb').classList.remove('show');renderTrain()}
$('onbgo1').onclick=()=>onbShow(2);$('onbgo2').onclick=()=>onbShow(3);$('onbnocones').onclick=()=>{db.runAs='test';persist();onbShow(3)};
$('onbback').onclick=()=>onbShow(onbStep-1);$('onbskip').onclick=onbDone;
$('onbgo3').onclick=()=>{onbDone();tab('progress');openSheet(testDrill(TESTS[0]));$('shstart').click()};
if(!db.onboarded){if(db.hist.length){db.onboarded=true;persist()}else{onbShow(1);$('onb').classList.add('show')}}
renderCones();
renderTrain();
