/* ---------- how it works: each idea acted out on the court, one at a time ---------- */
const GUIDE=[
  ['You stand in the middle','Lay the cones around you. Prop the phone up where you can see it.',{}],
  ['A colour: run to its cone','Touch the cone with your foot, then back to the middle.',{}],
  ['An arrow: go that way','No cones needed.',{mode:'arrow'}],
  ['A number or a letter has a rule','Here odd goes left and even goes right.',{mode:'number'}],
  ['Hollow: go the other way','A cue drawn as an outline means the opposite.',{mode:'arrow'},['opp']],
  ['HOLD: stay still','It trains you not to jump at everything.',{},['plain','hold']],
  ['The word can lie','Go to the colour of the ink, not the word.',{stroop:true}],
  ['At the edge: eyes on the dot','The cue flashes at the side for a moment.',{periph:true}],
  ['A row of cues: remember the order','Wait for GO, then run them all.',{mode:'sequence',seqkind:'colour'}],
  ['Follow the rule','The word on top says what counts: the colour or the arrow.',{mode:'multi'}],
  ['Tap tests','Tap where you would run. Your phone adds a little delay, so compare with your own times.',{test:true}],
  ['Ten levels','After a drill, say how many you got wrong. Two sharp sessions in a row open the next level.',{mode:'mixed'}],
  ['Sharpness, 0 to 100','How right and how fast your tap tests are. One bad day barely moves it, and a day off never does.',{test:true}]];
const gCourt=new Court($('gcourt'),{maxw:380,cy:.6});let gAt=0;
function guideTo(i){gAt=i;const[t,l,x,kinds]=GUIDE[i],c={...BASE,...x};$('gtitle').textContent=t;$('gline').textContent=l;$('gcount').textContent=`${i+1} of ${GUIDE.length}`;$('gnext').textContent=i===GUIDE.length-1?'Done':'Next';
  if(!x.stroop&&isColLay(c)&&db.cones.length>=4)c.layout='sq4';stage(gCourt,$('gcard'),c,{kinds,drop:!i,times:5})}
function openGuide(){gCourt.clear();showPage('guide');guideTo(0)}
const closeGuide=()=>{unstage(gCourt);hidePage('guide')};
$('guback').onclick=()=>gAt?guideTo(gAt-1):closeGuide();$('gnext').onclick=()=>gAt<GUIDE.length-1?guideTo(gAt+1):closeGuide();
{let x0=null;const g=$('gstage');g.style.touchAction='pan-y';g.onpointerdown=e=>{x0=e.clientX;grip(g,e)};
  g.onpointermove=e=>{if(x0!=null){gCourt.yaw.jump((x0-e.clientX)/210);gCourt.wake()}};
  g.onpointerup=g.onpointercancel=e=>{if(x0==null)return;const dx=e.clientX-x0,n=gAt+(dx<-60?1:dx>60?-1:0);x0=null;gCourt.yaw.to(0);gCourt.wake();if(e.type==='pointerup'&&n!==gAt&&GUIDE[n])guideTo(n)}}
