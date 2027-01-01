/* ---------- the cones you own stand on a shelf: tap one to put it down or take it away ---------- */
const rack=new Court($('rack'),{centre:'',maxw:400,cy:.5,feet:true}),MAX_CONES=8,MIN_CONES=2;let shelfIds=[];
/* rows of up to six, the last place is the + */
function shelfSpots(n){const rows=n>12?3:2,per=Math.ceil(n/rows),w=Math.min(.47,2.1/Math.max(1,per-1));
  return Array.from({length:n},(_,i)=>{const r=Math.floor(i/per),m=Math.min(per,n-r*per);return[((i%per)-(m-1)/2)*w,(rows===3?[.62,0,-.62]:[.34,-.34])[r]]})}
function layShelf(drop){shelfIds=[...PRESETS,...db.custom.map(x=>x.id)];const S=shelfSpots(shelfIds.length+1),small=S.length>12;
  rack.pitch.to(.95);rack.size();if(!rack.w)return;rack.slots.length=Math.min(rack.slots.length,shelfIds.length);rack.scale.to(Math.min(.92,rack.h/(small?250:215)));
  rack.lay(shelfIds.map((id,i)=>({x:S[i][0],y:S[i][1],rgb:hexRgb(PAL[id][1]),gone:!db.cones.includes(id)})),drop);
  rack.pitch.x=rack.pitch.t;rack.scale.x=rack.scale.t;rack.draw();rack.wake();
  const at=i=>{const[x,y]=rack.world(S[i][0],S[i][1],.04);return`left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`};
  $('cpick').innerHTML=shelfIds.map((id,i)=>`<button data-c="${id}" aria-pressed="${db.cones.includes(id)}" aria-label="${esc(PAL[id][0])} cone" style="${at(i)}"></button>`).join('')+`<button class="add" data-new aria-label="Add another colour" style="${at(shelfIds.length)}">${ICON('plus')}</button>`;coneWarn()}
function coneWarn(msg){const has=a=>db.cones.includes(a[0])&&db.cones.includes(a[1]),nm=id=>PAL[id][0],close=[];
  /* your own colours: any owned pair closer than LOOK_TH gets the same warning as the preset pairs */
  db.cones.forEach((a,i)=>db.cones.slice(i+1).forEach(b=>{if((!PRESETS.includes(a)||!PRESETS.includes(b))&&cdist(a,b)<LOOK_TH)close.push([a,b])}));
  const look=[...SIM.filter(has),...close].map(a=>`${nm(a[0])} and ${nm(a[1])} look alike in the corner of your eye.`),blind=CVD.filter(has).map(a=>`${nm(a[0])} and ${nm(a[1])} are hard to tell apart if you are colour-blind.`),L=[...look,...blind];
  $('cwarn').textContent=msg||(L.length?L[0]+(L.length>1?` And ${L.length-1} more pair${L.length>2?'s':''}.`:''):`${db.cones.length} cones`)}
function conesChanged(){applyCones();persist();layShelf()}
$('cpick').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('new' in b.dataset)return openCustom(null);
  const id=b.dataset.c,on=db.cones.includes(id);
  if(on&&db.cones.length<=MIN_CONES)return coneWarn(`You need at least ${MIN_CONES} cones.`);if(!on&&db.cones.length>=MAX_CONES)return coneWarn(`${MAX_CONES} cones is the most.`);
  db.cones=on?db.cones.filter(x=>x!==id):[...db.cones,id];applyCones();persist();b.setAttribute('aria-pressed',String(!on));
  const c=rack.slots[shelfIds.indexOf(id)];c.gone=on;c.s.to(on?0:1);if(!on&&!calm()){c.s.x=1;c.z.x=.9;c.z.v=0;c.z.to(0)}rack.wake();coneWarn()};
new ResizeObserver(()=>{if(rack.w&&$('conecard').offsetParent&&Math.abs(rack.cv.clientWidth-rack.w)>1)layShelf()}).observe($('shelf'));
/* a colour of your own: the phone's colour picker, and a name (the nearest common one until you type). Yours are listed on top to change. */
const CNAMES=[['Red','#E53935'],['Orange','#FB8C00'],['Yellow','#FDD835'],['Lime','#B5D334'],['Green','#43A047'],['Mint','#98E2C6'],['Teal','#00897B'],['Cyan','#00BCD4'],['Sky blue','#4FC3F7'],
  ['Blue','#1E88E5'],['Navy','#1A237E'],['Purple','#8E24AA'],['Lavender','#B39DDB'],['Magenta','#D81B60'],['Pink','#F48FB1'],['Coral','#FF7F50'],['Brown','#795548'],['Beige','#D7C9A7'],
  ['Maroon','#800000'],['Olive','#808000'],['Gold','#D4AF37'],['Grey','#9E9E9E'],['White','#F5F5F5'],['Black','#212121']];
function nearestName(hex){const p=oklab(linRGB(hex));let best='Colour',bd2=1e9;CNAMES.forEach(([n,h])=>{const q=oklab(linRGB(h)),d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d<bd2){bd2=d;best=n}});return best}
let ccEdit=null,ccTouched=false;
function openCustom(id){ccEdit=id;const x=id&&db.custom.find(y=>y.id===id);$('cchex').value=(x?x.hex:'#00897B').toLowerCase();$('ccname').value=x?x.name:nearestName($('cchex').value);
  ccTouched=!!x;$('cctitle').textContent=x?'Change colour':'Another colour';$('ccdel').hidden=!x;$('ccmsg').hidden=true;
  $('ccmine').innerHTML=x?'':db.custom.map(y=>`<button class="key" data-id="${y.id}" aria-label="Change ${esc(y.name)}"><i style="background:${y.hex}"></i>${esc(y.name)}</button>`).join('');showPage('ccbg')}
$('ccmine').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openCustom(b.dataset.id)};
const closeCustom=()=>hidePage('ccbg');
$('cchex').addEventListener('input',()=>{if(!ccTouched)$('ccname').value=nearestName($('cchex').value)});
$('ccname').addEventListener('input',()=>{ccTouched=true});
$('cccancel').onclick=closeCustom;
$('ccsave').onclick=()=>{const name=$('ccname').value.trim().replace(/\s+/g,' ').slice(0,16),hex=$('cchex').value.toUpperCase(),msg=t=>{$('ccmsg').textContent=t;$('ccmsg').hidden=false};
  if(!name)return msg('Give it a name: the voice says it.');if(!/^#[0-9A-F]{6}$/.test(hex))return msg('Pick a colour.');
  if(Object.entries(PAL).some(([k,q])=>k!==ccEdit&&q[0].toLowerCase()===name.toLowerCase()))return msg(`Another colour is already called ${name}.`);
  let id=ccEdit;if(id){const x=db.custom.find(y=>y.id===id);x.name=name;x.hex=hex}else{id=newCid();db.custom.push({id,name,hex})}
  syncCustom();closeCustom();if(!ccEdit&&db.cones.length<MAX_CONES)db.cones.push(id);conesChanged()};
$('ccdel').onclick=()=>{const id=ccEdit;if(!id)return;db.custom=db.custom.filter(x=>x.id!==id);
  const j=db.cones.indexOf(id);if(j>=0)db.cones[j]=PRESETS.find(x=>!db.cones.includes(x));syncCustom();closeCustom();conesChanged()};
