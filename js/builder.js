/* ---------- build a drill: five short steps ---------- */
const STEPS=['Pick a cue','Extra rules?','Cones or taps?','','Name it'];
let bd=null,bstep=0,bEdit=null,bFail=false,bOpts=[];
/* where it was opened from: null = Saved's +, or {d,from,item} = a drill's page; back on step 1 returns there */
let bOrigin=null;
function closeBuilder(){if(keepDraft())persist();hidePage('builder');const o=bOrigin;bOrigin=null;if(o)openSheet(o.d,o.from,o.item);else renderSaved()}
/* an unfinished drill is kept at every change, so closing the builder or the app loses nothing. Nothing changed = nothing kept. */
let bBase=null,bDraft=null;
function keepDraft(){const ch={},was=JSON.stringify(db.drafts);for(const k in bd)if(bd[k]!==bBase[k])ch[k]=bd[k];
  const on=Object.keys(ch).length>0,i=db.drafts.findIndex(x=>x.id===bDraft.id);Object.assign(bDraft,{edit:bEdit,base:bBase,ch,step:bstep});
  if(!on){if(i>=0)db.drafts.splice(i,1)}else if(i<0)db.drafts.push(bDraft);else db.drafts[i]=bDraft;
  if(JSON.stringify(db.drafts)!==was)persist(true);return on}
const draftName=x=>({...x.base,...x.ch}.name||'').trim()||'My drill';
/* from Saved: on top of the saved drill as it is now, if it still exists */
function openDraft(x){const s=x.edit&&db.saved.find(y=>y.id===x.edit);openBuilder(s?ready(savedDrill(s)).run:x.base,s?s.name:x.base.name,x.edit,null,x)}
/* a drill's page carries on with its own unfinished changes */
function openBuilder(cfg,name,editId,origin,draft){bOrigin=origin||null;fixDrafts();const src=origin?origin.d.kind+':'+origin.d.id:null,x=draft||(src&&db.drafts.find(y=>y.src===src));bd={...BASE,...cfg,name};if(!bd.layout||!LAYOUTS[bd.layout])bd.layout='';bd.shape=bd.layout?shapeOfKey(bd.layout):bd.shape==='line'?'line':'around';bEdit=editId;bBase={...bd};bDraft=x?{...x}:{id:'d-'+Date.now(),src};if(x)Object.assign(bd,x.ch);bstep=x?Math.min(4,Math.max(0,+x.step||0)):0;bFail=false;renderB();showPage('builder')}
/* steppers: [min, max, step, unit] */
const NUMS={sets:[1,20,1,''],work:[5,120,5,' s'],reps:[4,40,2,''],rest:[5,300,5,' s'],gmin:[.5,10,.5,' s'],gmax:[.5,10,.5,' s']};
const nrow=(k,label)=>{const[mn,mx,,u]=NUMS[k],v=+bd[k];return`<div class="nrow st"><span class="nl">${label}</span><span class="stp"><button class="rbtn" data-st="${k}" data-d="-1" aria-label="${label}: less"${v<=mn?' disabled':''}>${SVGI('M6 12h12')}</button><output id="bn-${k}">${v}${u}</output><button class="rbtn" data-st="${k}" data-d="1" aria-label="${label}: more"${v>=mx?' disabled':''}>${SVGI('M12 6v12M6 12h12')}</button></span></div>`};
const swr=(k,label)=>`<div class="nrow"><label class="nl" for="bsw-${k}">${label}</label><input type="checkbox" role="switch" class="sw" id="bsw-${k}" data-k="${k}"${bd[k]?' checked':''}></div>`;
const radio=(k,v,label,on,dis)=>row(`role="radio" aria-checked="${on}" data-set="${k}" data-v="${v}"`,nl(label),on?`<span class="tick">${TICK}</span>`:'',on?'on':'',dis?' disabled':'');
/* rule choices: [value, full text for the list, short text for the row] */
const RCH={seqkind:['Cues',[['colour','Colours'],['arrow','Arrows']]],
  cones:['Cones',[['4','4'],['2','2, left and right','2']]],
  numrule:['Number rule',[['parity','Odd left, even right','Odd / even'],['size','Low back, high forward','High / low'],['both','Both rules, four cones','Four cones'],['cones','1 to 4, each its cone','1 to 4']]],
  numrange:['Numbers up to',[['9','9'],['20','20'],['99','99']]],
  letrule:['Letter rule',[['vowel','Vowel left, consonant right','Vowels'],['half','A–M back, N–Z forward','A–M / N–Z'],['both','Both rules, four cones','Four cones']]],
  rulemode:['Rule changes',[['set','After each set','Each set'],['call','During a set','During a set']]],
  opp:['Opposite calls',[['0','Off'],['0.25','Sometimes'],['0.5','Often']]]};
const rch=k=>{const[title,o]=RCH[k],cur=String(bd[k]==null?o[0][0]:bd[k]),x=o.find(y=>y[0]===cur)||(k==='opp'&&+cur>=1?['1','Always']:o[0]);return{k,title,cur:x[0],val:x[2]||x[1],opts:o.map(y=>[y[0],y[1]])}};
/* the rules in a few words, for the last step */
function ruleWords(c){const x=[MODES[c.mode][0]];if(c.nogo)x.push('HOLD calls');if(c.stroop&&(c.mode==='colour'||c.mode==='mixed'))x.push('misleading words');if(+c.opp&&c.mode!=='sequence')x.push('opposites');if(c.periph)x.push('at the edge');return x.join(', ')}
function renderB(){const m=bd.mode,c=clean(bd),last=bstep===4;let h='';
  $('bstepname').textContent=bstep===3?`About ${mins(totalSec(c))}`:STEPS[bstep];
  $('bdots').innerHTML=STEPS.map((_,i)=>`<i class="${i<=bstep?'on':''}"></i>`).join('');$('bdots').setAttribute('aria-label',`Step ${bstep+1} of 5`);
  if(bstep===0)h=`<div class="rows" role="radiogroup" aria-label="Cue">${Object.entries(MODES).map(([k,[t]])=>radio('mode',k,t,m===k)).join('')}</div>`;
  if(bstep===1){const L=[];
    if(m==='sequence')L.push(rch('seqkind'));
    if(layoutAllowed(bd)){if(!layoutOptions(bd).includes(bd.layout))bd.layout='';if(bd.layout)bd.layout=keyFor(LAYOUTS[bd.layout].n,bd.shape)}
    else if(m==='multi'||m==='mixed'||(m==='colour'&&!isArr(bd)))L.push(rch('cones'));
    L.push(...optList(bd,{two0:true}));
    if(m==='number'||m==='mixed')L.push(rch('numrule'),rch('numrange'));
    if(m==='letter'||m==='mixed')L.push(rch('letrule'));
    if(m==='multi')L.push(rch('rulemode'));
    if(m!=='sequence')L.push(rch('opp'));bOpts=L;
    h=`<div class="rows">${optHtml(L)}${m==='sequence'?'':swr('nogo','HOLD calls')+(m==='colour'||m==='mixed'?swr('stroop','Misleading words'):'')+swr('periph','At the edge')}</div>`}
  if(bstep===2)h=`<div class="rows" role="radiogroup" aria-label="How you answer">${radio('test','false','Run to cones',!bd.test)}${radio('test','true','Tap the screen',!!bd.test,!canTest(bd))}</div>${bd.test?'':`<div class="rows">${nrow('gmin','Shortest gap')}${nrow('gmax','Longest gap')}</div>`}`;
  if(bstep===3)h=`<div class="rows">${nrow('sets','Sets')}${bd.test?nrow('reps','Taps'):nrow('work','Work')}${nrow('rest','Rest')}</div>`;
  if(last){const need=needCones(c);h=`<label class="f">Name<input type="text" id="bname" data-k="name" value="${esc(bd.name)}" maxlength="60" autocomplete="off"${bFail?' class="bad"':''}></label>${bFail?`<p class="berr" role="alert">${SVGI('M12 4 2.8 20h18.4zM12 10v4.5M12 17.2v.1')}<span>${NOSAVE}</span></p>`:''}
    <div class="rows"><div class="nrow"><span class="nl">${esc(ruleWords(c))}</span></div><div class="nrow"><span class="nl">${c.test?'Tap the screen':isArr(c)?`${dirsOf(c)} directions`:need?`${need} cones`:'No cones'}</span><span class="nv">${mins(totalSec(c))}</span></div></div>${need>db.cones.length?`<p class="need">You have ${db.cones.length} cones.</p>`:''}`}
  $('bbody').innerHTML=h;$('bnext').hidden=last;$('bsave').hidden=!last;$('bsave').textContent=bFail?'Try again':'Save';keepDraft()}
$('bsave').onclick=()=>{const c=clean(bd),name=(bd.name||'').trim()||'My drill',was=db.saved,drafts=db.drafts;delete c.name;
  db.saved=was.some(x=>x.id===bEdit)?was.map(x=>x.id===bEdit?{...x,name,cfg:c}:x):[...was,{id:bEdit||'u-'+Date.now(),name,cfg:c}];db.drafts=drafts.filter(x=>x.id!==bDraft.id);
  if(!persist(true)){db.saved=was;db.drafts=drafts;bFail=true;renderB();return}
  bOrigin=null;hidePage('builder');tab('saved')};
function clean(b){const c={...b};['sets','work','rest','ready','reps'].forEach(k=>c[k]=Math.max(k==='ready'?0:1,Math.round(+c[k]||0)));
  c.gmin=Math.max(.5,+c.gmin||1);c.gmax=Math.max(c.gmin,+c.gmax||c.gmin);if(!canTest(c))c.test=false;
  if(c.shape!=='line')delete c.shape;if(!c.layout)delete c.layout;if('dist' in c){if(+c.dist>0)c.dist=clampD(+c.dist);else delete c.dist}
  if(c.mode==='sequence'){c.seqkind=seqKind(c);c.seqlen=String(seqLen(c))}
  if(isArr(c)){c.dirs=dirsOf(c);c.cones=c.dirs===2?'2':'4';delete c.layout;delete c.shape}else delete c.dirs;
  if(isColLay(c)&&!c.periph&&c.layout){const L=layoutOf({...c,test:false});c.layout=L;c.cones=conesFor(L)}return c}
const bFocus=sel=>{const x=$('bbody').querySelector(sel);if(x&&!x.disabled)x.focus()};
$('bbody').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if(d.set){bd[d.set]=d.v==='true'?true:d.v==='false'?false:d.v;if(!canTest(bd))bd.test=false;
    if(d.set==='test'&&bd.test){bd.sets=Math.min(bd.sets,3);bd.rest=Math.min(bd.rest,30);bd.reps=bd.reps||12}
    renderB();bFocus(`[data-set="${d.set}"][data-v="${d.v}"]`)}
  else if(d.st){const[mn,mx,st]=NUMS[d.st],dir=+d.d,v=+bd[d.st]||0;/* the next whole step, also from an in-between value */
    const n=dir>0?Math.floor(v/st+1e-6)*st+st:Math.ceil(v/st-1e-6)*st-st;bd[d.st]=Math.min(mx,Math.max(mn,Math.round(n*10)/10));
    if(d.st==='gmin')bd.gmax=Math.max(bd.gmax,bd.gmin);if(d.st==='gmax')bd.gmin=Math.min(bd.gmin,bd.gmax);renderB();bFocus(`[data-st="${d.st}"][data-d="${d.d}"]`)}
  else if(d.o){const o=bOpts.find(x=>x.k===d.o);if(o)openOpt(b,o,(k,v)=>{
    if(k==='count'){bd.layout=v?keyFor(+v,bd.shape||'around'):'';bd.cones=v==='2'?'2':'4'}
    else if(k==='dirs'){bd.dirs=+v;bd.cones=+v===2?'2':'4'}else if(k==='seq')bd.seqlen=v;else bd[k]=v;renderB();bFocus(`[data-o="${k}"]`)})}});
$('bbody').addEventListener('input',e=>{const el=e.target,k=el.dataset.k;if(!k)return;bd[k]=el.type==='checkbox'?el.checked:el.value;if(el.type==='checkbox'){renderB();bFocus('#'+el.id)}else keepDraft()});
$('bnext').onclick=()=>{bstep++;renderB();$('builder').scrollTop=0};
$('bclose').onclick=()=>{if(bstep){bstep--;bFail=false;renderB();$('builder').scrollTop=0}else closeBuilder()};
