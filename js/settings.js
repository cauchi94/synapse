/* settings: the list, and two pages under it (cones, backup). Each setting with choices opens the short list. */
const setChip=(k,val,title)=>optBtn(k,val,title);
const shortVoice=n=>String(n||'').replace(/^(Microsoft|Google|Apple)\s+/i,'').split(/[\s(-]/)[0]||String(n);
function voiceOpt(){const vs=enVoices(),cur=bestVoice();return{k:'voice',title:'Voice',cur:db.voiceName&&vs.some(v=>v.name===db.voiceName)?db.voiceName:'',
  opts:[['',`Automatic${cur?' · '+cur.name:''}`],...vs.map(v=>[v.name,v.name,v.lang])]}}
function renderVoices(){const vs=enVoices(),cur=bestVoice(),nm=db.voiceName&&vs.some(v=>v.name===db.voiceName)?db.voiceName:'';
  $('pvname').innerHTML=setChip('voice',nm?shortVoice(nm):'Automatic','Voice');
  if(db.voiceName&&!vs.some(v=>v.name===db.voiceName))$('pvmsg').textContent=vs.length?'Your voice is not on this device: using the best available.':'';
  else $('pvmsg').textContent=vs.length?'':'No English voices found: the device default is used.'}
renderVoices();try{if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',renderVoices)}catch(e){}
$('pvname').onclick=e=>{const b=e.target.closest('[data-o]');if(b)openOpt(b,voiceOpt(),(k,v)=>{db.voiceName=v||undefined;if(!db.voiceName)delete db.voiceName;persist();renderVoices();speak('Blue. Up right. Seven.')})};
/* edge flash: db.flash = 0.2 / 0.35 / 0.5 / 0.75 (seconds) or 'stay' (until the next cue); old saves get 0.35 */
const flashLab=k=>k==='stay'?'Stay':k+' s';
const renderFlash=()=>{$('pflash').innerHTML=setChip('flash',flashLab(flashKey()),'Edge flash')};
$('pflash').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;openOpt(b,{k:'flash',title:'Edge flash',cur:flashKey(),opts:FLASHES.map(f=>[f,f==='stay'?'Stay until the next cue':f+' s'])},
  (k,v)=>{db.flash=v==='stay'?'stay':+v;persist();renderFlash()})};renderFlash();
/* get ready: db.ready = 0 (off), 3 or 5 seconds at most; old saves get 5 */
const readyCap=()=>[0,3,5].includes(+db.ready)&&db.ready!==null&&db.ready!==undefined?+db.ready:5;
const readyLab=r=>r?r+' s':'Off';
const renderReady=()=>{$('pready').innerHTML=setChip('ready',readyLab(readyCap()),'Get ready')};
$('pready').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;openOpt(b,{k:'ready',title:'Get ready',cur:String(readyCap()),opts:[['0','Off'],['3','3 s'],['5','5 s']]},(k,v)=>{db.ready=+v;persist();renderReady()})};renderReady();
['voice','beep','vib'].forEach(k=>{const el=$('p'+k);el.checked=db[k]!==false;el.setAttribute('aria-checked',String(el.checked));el.addEventListener('change',()=>{db[k]=el.checked;el.setAttribute('aria-checked',String(el.checked));persist()})});
$('vibrow').hidden=!navigator.vibrate;
let setSub='main',setTop='main';
function setPage(p){setSub=p;for(const k of['main','cones','backup'])$('set-'+k).hidden=p!==k;$('settitle').textContent={main:'Settings',cones:'Your cones',backup:'Back up'}[p];
  $('conedots').innerHTML=OWN.slice(0,6).map(t=>`<i style="background:${t.bg}"></i>`).join('');$('go-cones').setAttribute('aria-label',`Cones: ${OWN.map(t=>t.col).join(', ')}. Change`);
  if(p==='cones')renderCones();if(p==='backup')$('bmsg').textContent='';$('settings').scrollTop=0}
/* opened straight on Cones from a drill that needs more of them: back then closes it */
function openSettings(p){setTop=p;setPage(p);showPage('settings')}
$('setback').onclick=()=>{if(setSub!==setTop)setPage(setTop);else{hidePage('settings');renderTrain();if($('tab-progress').classList.contains('show'))renderProgress();if($('tab-saved').classList.contains('show'))renderSaved()}};
$('go-cones').onclick=()=>setPage('cones');$('go-backup').onclick=()=>setPage('backup');$('go-guide').onclick=()=>openGuide();
/* backup */
let clearArm=false;
$('bcopy').onclick=async()=>{const t=JSON.stringify(db);try{await navigator.clipboard.writeText(t);$('bmsg').textContent='Copied'}catch(e){$('bpaste').value=t;$('bpaste').select();$('bmsg').textContent='This phone blocked the copy. Your backup is in the box: select and copy it.'}};
$('brest').onclick=()=>{try{const d=JSON.parse($('bpaste').value);if(!d||!Array.isArray(d.hist)||!Array.isArray(d.saved))throw 0;db={...db,...d};fixSessions();syncCustom();applyCones();$('bmsg').textContent=persist()?'Restored':NOSAVE;renderTrain()}catch(e){$('bmsg').textContent='That is not a backup. Nothing changed.'}};
$('bclear').onclick=()=>{if(!clearArm){clearArm=true;$('bclear').textContent='Tap again to delete all';setTimeout(()=>{clearArm=false;$('bclear').textContent='Clear history'},3000);return}
  db.hist=[];persist();clearArm=false;$('bclear').textContent='Clear history';$('bmsg').textContent='History deleted'};
