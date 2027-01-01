/* settings chips (built here, before the shared optHtml exists); each opens the option sheet */
const setChip=(k,val,aria)=>`<button class="ochip" data-o="${k}" aria-haspopup="dialog" aria-label="${esc(aria)}"><b>${esc(val)}</b><i class="cv" aria-hidden="true"></i></button>`;
const shortVoice=n=>String(n||'').replace(/^(Microsoft|Google|Apple)\s+/i,'').split(/[\s(-]/)[0]||String(n);
function voiceOpt(){const vs=enVoices(),cur=bestVoice();return{k:'voice',title:'Voice',cur:db.voiceName&&vs.some(v=>v.name===db.voiceName)?db.voiceName:'',
  opts:[['',`Automatic${cur?' · '+cur.name:''}`],...vs.map(v=>[v.name,v.name,v.lang])]}}
function renderVoices(){const vs=enVoices(),cur=bestVoice(),nm=db.voiceName&&vs.some(v=>v.name===db.voiceName)?db.voiceName:'';
  $('pvname').innerHTML=setChip('voice',nm?shortVoice(nm):cur?'Auto · '+shortVoice(cur.name):'Automatic',`Voice: ${nm||'Automatic'+(cur?', '+cur.name:'')}. Change`);
  if(db.voiceName&&!vs.some(v=>v.name===db.voiceName))$('pvmsg').textContent=vs.length?'Your voice is not on this device: using the best available.':'';
  else $('pvmsg').textContent=vs.length?'':'No English voices found: the device default is used.'}
renderVoices();try{if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',renderVoices)}catch(e){}
$('pvname').onclick=e=>{const b=e.target.closest('[data-o]');if(b)openOpt(b,voiceOpt(),(k,v)=>{db.voiceName=v||undefined;if(!db.voiceName)delete db.voiceName;persist();renderVoices()})};
$('pvtest').onclick=()=>speak('Blue. Up right. Seven.');
/* edge flash: db.flash = 0.2 / 0.35 / 0.5 / 0.75 (seconds) or 'stay' (until the next cue); old saves get 0.35 */
const flashLab=k=>k==='stay'?'Stay':k+' s';
const renderFlash=()=>{$('pflash').innerHTML=setChip('flash',flashLab(flashKey()),`Edge flash: ${flashLab(flashKey())}. Change`)};
$('pflash').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;openOpt(b,{k:'flash',title:'Edge flash',cur:flashKey(),opts:FLASHES.map(f=>[f,f==='stay'?'Stay until the next cue':f+' s'])},
  (k,v)=>{db.flash=v==='stay'?'stay':+v;persist();renderFlash();if(sh&&$('sheetbg').classList.contains('show'))renderSheet()})};renderFlash();
/* get ready: db.ready = 0 (off), 3 or 5 seconds at most; old saves get 5 */
const readyCap=()=>[0,3,5].includes(+db.ready)&&db.ready!==null&&db.ready!==undefined?+db.ready:5;
const readyLab=r=>r?r+' s':'Off';
const renderReady=()=>{$('pready').innerHTML=setChip('ready',readyLab(readyCap()),`Get ready: ${readyLab(readyCap())}. Change`)};
$('pready').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;openOpt(b,{k:'ready',title:'Get ready',cur:String(readyCap()),opts:[['0','Off'],['3','3 s'],['5','5 s']]},(k,v)=>{db.ready=+v;persist();renderReady()})};renderReady();
['voice','beep','vib'].forEach(k=>{const el=$('p'+k);el.checked=db[k]!==false;el.setAttribute('aria-checked',String(el.checked));el.addEventListener('change',()=>{db[k]=el.checked;el.setAttribute('aria-checked',String(el.checked));persist()})});
