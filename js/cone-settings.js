let cSel=0;
function renderCones(){applyCones();cSel=Math.max(0,Math.min(cSel,db.cones.length-1));
  $('cpick').innerHTML=OWN.map((t,i)=>`<button class="cone${t.dark?' yel':''}${t.blk?' blk':''}${i===cSel?' sel':''}" style="background:${t.bg}" data-i="${i}" aria-pressed="${i===cSel}"><span class="pos">Cone ${i+1}</span><span>${t.col}</span></button>`).join('')
    +(db.cones.length<8?'<button class="cone cadd" data-add="1"><span class="pos">Add cone</span><span>+</span></button>':'');
  const cu=!PRESETS.includes(db.cones[cSel]);
  $('cacts').innerHTML=`<button class="btn ghost" data-del="1"${db.cones.length<=2?' disabled':''}>Remove cone ${cSel+1}</button>`+(cu?`<button class="btn ghost" data-edit="1">Edit colour</button>`:'');
  $('swatches').innerHTML=Object.entries(PAL).map(([id,q])=>`<button style="background:${q[1]}" data-c="${id}" class="${db.cones[cSel]===id?'on':''}" aria-label="${esc(q[0])}${db.cones.includes(id)?', in use':''}" title="${esc(q[0])}"></button>`).join('')
    +`<button class="addc" data-new="1" aria-label="Custom colour" title="Custom colour">+</button>`;
  const has=a=>db.cones.includes(a[0])&&db.cones.includes(a[1]),nm=id=>PAL[id][0];
  /* custom colours: any owned pair closer than LOOK_TH gets the same look-alike line as the preset pairs */
  const cw=[];db.cones.forEach((a,i)=>db.cones.slice(i+1).forEach(b=>{if((!PRESETS.includes(a)||!PRESETS.includes(b))&&cdist(a,b)<LOOK_TH)cw.push([a,b])}));
  const w=[...[...SIM.filter(has),...cw].map(a=>`${nm(a[0])} and ${nm(a[1])} look alike at the edge of your vision.`),...CVD.filter(has).map(a=>`${nm(a[0])} and ${nm(a[1])} are hard to tell apart with red-green colour blindness.`)];
  $('cwarn').innerHTML=w.map(x=>`<span class="dot"></span>${esc(x)}<br>`).join('')+`<span class="mute">Two-cone drills use cones 1 and 2: ${esc(OWN[0].col)} left, ${esc(OWN[1].col)} right. Four-cone drills use cones 1 to 4.</span>`}
const conesChanged=()=>{persist();renderCones();renderLists();renderTrain()};
const resortKeep=id=>{applyCones();cSel=Math.max(0,db.cones.indexOf(id));conesChanged()};
$('cpick').onclick=e=>{if(e.target.closest('[data-add]')){if(db.cones.length>=8)return;const c=Object.keys(PAL).find(x=>!db.cones.includes(x));db.cones.push(c);resortKeep(c);return}
  const b=e.target.closest('[data-i]');if(b){cSel=+b.dataset.i;renderCones()}};
$('cacts').onclick=e=>{if(e.target.closest('[data-edit]')){openCustom(db.cones[cSel]);return}const b=e.target.closest('[data-del]');if(!b||b.disabled||db.cones.length<=2)return;db.cones.splice(cSel,1);const keep=db.cones[Math.min(cSel,db.cones.length-1)];resortKeep(keep)};
$('swatches').onclick=e=>{if(e.target.closest('[data-new]')){openCustom(null);return}const b=e.target.closest('[data-c]');if(!b)return;const c=b.dataset.c,j=db.cones.indexOf(c);
  if(j>=0){cSel=j;renderCones();return}/* already owned: select that cone (the order is automatic, so a swap would change nothing) */
  db.cones[cSel]=c;resortKeep(c)};
/* custom colour sheet: native colour input, a name (prefilled with the nearest common name until he types one), Save / Cancel / Delete */
const CNAMES=[['Red','#E53935'],['Orange','#FB8C00'],['Yellow','#FDD835'],['Lime','#B5D334'],['Green','#43A047'],['Mint','#98E2C6'],['Teal','#00897B'],['Cyan','#00BCD4'],['Sky blue','#4FC3F7'],
  ['Blue','#1E88E5'],['Navy','#1A237E'],['Purple','#8E24AA'],['Lavender','#B39DDB'],['Magenta','#D81B60'],['Pink','#F48FB1'],['Coral','#FF7F50'],['Brown','#795548'],['Beige','#D7C9A7'],
  ['Maroon','#800000'],['Olive','#808000'],['Gold','#D4AF37'],['Grey','#9E9E9E'],['White','#F5F5F5'],['Black','#212121']];
function nearestName(hex){const p=oklab(linRGB(hex));let best='Colour',bd2=1e9;CNAMES.forEach(([n,h])=>{const q=oklab(linRGB(h)),d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d<bd2){bd2=d;best=n}});return best}
let ccEdit=null,ccTouched=false;
function openCustom(id){ccEdit=id;const x=id&&db.custom.find(y=>y.id===id);$('cchex').value=(x?x.hex:'#00897B').toLowerCase();$('ccname').value=x?x.name:nearestName($('cchex').value);
  ccTouched=!!x;$('cctitle').textContent=x?'Edit colour':'Custom colour';$('ccdel').hidden=!x;$('ccmsg').hidden=true;$('ccbg').classList.add('show')}
const closeCustom=()=>$('ccbg').classList.remove('show');
$('cchex').addEventListener('input',()=>{if(!ccTouched)$('ccname').value=nearestName($('cchex').value)});
$('ccname').addEventListener('input',()=>{ccTouched=true});
$('cccancel').onclick=closeCustom;$('shclose').onclick=()=>closeSheet();$('ccbg').onclick=e=>{if(e.target===$('ccbg'))closeCustom()};
$('ccsave').onclick=()=>{const name=$('ccname').value.trim().replace(/\s+/g,' ').slice(0,16),hex=$('cchex').value.toUpperCase(),msg=t=>{$('ccmsg').textContent=t;$('ccmsg').hidden=false};
  if(!name)return msg('Give it a name: the voice says it.');if(!/^#[0-9A-F]{6}$/.test(hex))return msg('Pick a colour.');
  if(Object.entries(PAL).some(([k,q])=>k!==ccEdit&&q[0].toLowerCase()===name.toLowerCase()))return msg(`Another colour is already called ${name}.`);
  let id=ccEdit;if(id){const x=db.custom.find(y=>y.id===id);x.name=name;x.hex=hex}else{id=newCid();db.custom.push({id,name,hex})}
  syncCustom();closeCustom();if(!db.cones.includes(id))db.cones[cSel]=id;resortKeep(id)};
$('ccdel').onclick=()=>{const id=ccEdit;if(!id)return;db.custom=db.custom.filter(x=>x.id!==id);
  const j=db.cones.indexOf(id);if(j>=0)db.cones[j]=PRESETS.find(x=>!db.cones.includes(x));syncCustom();closeCustom();resortKeep(db.cones[Math.max(0,j)]||db.cones[0])};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('ccbg').classList.contains('show')){e.stopImmediatePropagation();closeCustom()}});
function setPage(p){$('set-main').hidden=p!=='main';$('set-cones').hidden=p!=='cones';$('settitle').textContent=p==='main'?'Settings':'Your cones';
  $('setback').style.visibility=p==='main'?'hidden':'visible';$('conesum').textContent=db.cones.length;
  $('conedots').innerHTML=OWN.map(t=>`<i class="${t.blk?'blk':''}" style="background:${t.bg}"></i>`).join('');
  $('go-cones').setAttribute('aria-label',`Your cones: ${db.cones.length}, `+db.cones.map(c=>PAL[c][0]).join(', '));if(p==='cones')renderCones();$('settings').scrollTop=0}
const closeSettings=()=>{$('settings').classList.remove('show');renderTrain()};
$('gear').onclick=()=>{setPage('main');$('settings').classList.add('show')};
$('setdone').onclick=closeSettings;$('setback').onclick=()=>setPage('main');$('go-cones').onclick=()=>setPage('cones');
$('go-backup').onclick=()=>{closeSettings();tab('progress');const d=document.querySelector('#prog details');if(d){d.open=true;d.scrollIntoView({block:'start'})}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('settings').classList.contains('show')&&!$('ccbg').classList.contains('show')){if(!$('set-cones').hidden)setPage('main');else closeSettings()}});
