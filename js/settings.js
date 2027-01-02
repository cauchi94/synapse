/* ---------- settings: one screen, and a page for the backup ---------- */
const shortVoice=n=>String(n||'').replace(/^(Microsoft|Google|Apple)\s+/i,'').split(/[\s(-]/)[0]||String(n);
const ownVoice=vs=>db.voiceName&&vs.some(v=>v.name===db.voiceName)?db.voiceName:'';
function voiceOpt(){const vs=enVoices(),cur=bestVoice();return{k:'voice',title:'Voice',cur:ownVoice(vs)||(db.voiceName?'phone':''),opts:[['','Heart','Natural, made for Synapse'],['phone','Phone’s voice',cur?cur.name:''],...vs.map(v=>[v.name,v.name,v.lang])]}}
function renderVoices(){const vs=enVoices(),nm=ownVoice(vs);$('pvname').innerHTML=optBtn('voice',nm?shortVoice(nm):db.voiceName?'Phone’s voice':'Heart','Voice');
  $('pvmsg').textContent=db.voiceName&&!vs.length?'No English voice here, so the phone’s own is used.':db.voiceName&&db.voiceName!=='phone'&&!nm?'Your voice is not on this phone. The best one here is used.':''}
renderVoices();try{if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',renderVoices)}catch(e){}
$('pvname').onclick=e=>{const b=e.target.closest('[data-o]');if(b)openOpt(b,voiceOpt(),(k,v)=>{db.voiceName=v||undefined;if(!db.voiceName)delete db.voiceName;persist();renderVoices();sample()})};
/* inside the tap, so an iPhone lets it be heard */
async function sample(){if(!db.voiceName)try{if(!ac||ac.state==='closed')ac=new (window.AudioContext||window.webkitAudioContext)();await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,400))])}catch(e){}speak('Blue. Up right. 7.')}
/* get ready: db.ready = 0 (off), 3 or 5 seconds at most; old saves get 5 */
const READIES=[0,3,5],readyLab=i=>READIES[i]?READIES[i]+' s':'Off';
const readyCap=()=>READIES.includes(+db.ready)&&db.ready!==null&&db.ready!==undefined?+db.ready:5;
/* edge flash: db.flash = 0.2 / 0.35 / 0.5 / 0.75 (seconds) or 'stay' (until the next cue); old saves get 0.35 */
const flashLab=i=>FLASHES[i]==='stay'?'Stays':FLASHES[i]+' s';
function renderSettings(){$('pready').innerHTML=slider('ready','Get ready',READIES.indexOf(readyCap()),[0,READIES.length-1],readyLab);
  $('pflash').innerHTML=slider('flash','Edge flash',FLASHES.indexOf(flashKey()),[0,FLASHES.length-1],flashLab);
  for(const k of['voice','beep','vib'])$('p'+k).checked=db[k]!==false;$('psteady').checked=!!db.steady;renderVoices()}
$('pready').addEventListener('input',e=>{db.ready=READIES[slid(e.target,readyLab)];persist()});
$('pflash').addEventListener('input',e=>{const f=FLASHES[slid(e.target,flashLab)];db.flash=f==='stay'?'stay':+f;persist()});
for(const k of['voice','beep','vib'])$('p'+k).addEventListener('change',e=>{db[k]=e.target.checked;persist();if(k==='vib')buzz(40)});
$('psteady').addEventListener('change',e=>{db.steady=e.target.checked;persist()});
$('vibrow').hidden=!navigator.vibrate;
let setSub='main';
function setPage(p){setSub=p;for(const k of['main','backup'])$('set-'+k).hidden=p!==k;$('settitle').textContent=p==='main'?'Settings':'Back up';if(p==='backup')$('bmsg').textContent='';$('settings').scrollTop=0}
function openSettings(){setPage('main');showPage('settings');renderSettings();layShelf(true)}
$('setback').onclick=()=>{if(setSub!=='main')return setPage('main');hidePage('settings');fillQuick();if(isOpen('setup'))renderSheet();else redraw()};
$('go-backup').onclick=()=>setPage('backup');$('go-guide').onclick=()=>openGuide();
/* backup */
let clearArm=false;
$('bcopy').onclick=async()=>{const t=JSON.stringify(db);try{await navigator.clipboard.writeText(t);$('bmsg').textContent='Copied'}catch(e){$('bpaste').value=t;$('bpaste').select();$('bmsg').textContent='This phone blocked the copy. Your backup is in the box: select and copy it.'}};
$('brest').onclick=()=>{try{const d=JSON.parse($('bpaste').value);if(!d||!Array.isArray(d.hist)||!Array.isArray(d.saved))throw 0;db={...db,...d};fixSessions();fixDrafts();fixTimers();syncCustom();applyCones();$('bmsg').textContent=persist()?'Restored':NOSAVE;fillQuick();renderSettings();layShelf()}catch(e){$('bmsg').textContent='That is not a backup. Nothing changed.'}};
$('bclear').onclick=()=>{if(!clearArm){clearArm=true;$('bclear').textContent='Tap again to delete all';setTimeout(()=>{clearArm=false;$('bclear').textContent='Clear history'},3000);return}
  db.hist=[];persist();clearArm=false;$('bclear').textContent='Clear history';$('bmsg').textContent='History deleted'};
