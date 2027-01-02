/* ---------- build a drill: four short steps. From the second on, the court plays what you choose. ---------- */
const STEPS=['Pick a cue','Your court','Extra rules?','Time and name'],LAST=STEPS.length-1;
const bCourt=new Court($('bcourt'),{maxw:360,cy:.56});
let bd=null,bstep=0,bEdit=null,bFail=false,bOpts=[];
/* where it was opened from: null = the + on Drills, or {d,from,item} = a drill's page; back on step 1 returns there */
let bOrigin=null;
function closeBuilder(){if(keepDraft())persist();hidePage('builder');const o=bOrigin;bOrigin=null;unstage(bCourt);if(o)openSheet(o.d,o.from,o.item);else redraw()}
/* an unfinished drill is kept at every change, so closing the builder or the app loses nothing. Nothing changed = nothing kept. */
let bBase=null,bDraft=null;
function keepDraft(){const ch={},was=JSON.stringify(db.drafts);for(const k in bd)if(bd[k]!==bBase[k])ch[k]=bd[k];
  const on=Object.keys(ch).length>0,i=db.drafts.findIndex(x=>x.id===bDraft.id);Object.assign(bDraft,{edit:bEdit,base:bBase,ch,step:bstep});
  if(!on){if(i>=0)db.drafts.splice(i,1)}else if(i<0)db.drafts.push(bDraft);else db.drafts[i]=bDraft;
  if(JSON.stringify(db.drafts)!==was)persist(true);return on}
const draftName=x=>({...x.base,...x.ch}.name||'').trim()||'My drill';
/* from Yours: on top of the saved drill as it is now, if it still exists */
function openDraft(x){const s=x.edit&&db.saved.find(y=>y.id===x.edit);openBuilder(s?ready(savedDrill(s)).run:x.base,s?s.name:x.base.name,x.edit,null,x)}
/* a drill's page carries on with its own unfinished changes */
function openBuilder(cfg,name,editId,origin,draft){bOrigin=origin||null;fixDrafts();const src=origin?origin.d.kind+':'+origin.d.id:null,x=draft||(src&&db.drafts.find(y=>y.src===src));bd={...BASE,...cfg,name};if(!bd.layout||!LAYOUTS[bd.layout])bd.layout='';bd.shape=bd.layout?shapeOfKey(bd.layout):bd.shape==='line'?'line':'around';bEdit=editId;bBase={...bd};bDraft=x?{...x}:{id:'d-'+Date.now(),src};if(x)Object.assign(bd,x.ch);bstep=x?Math.min(3,Math.max(0,+x.step||0)):0;bFail=false;bCourt.clear();showPage('builder');renderB()}
const NUMS={sets:['Sets',[1,20,1],v=>v],work:['Work',[5,120,5],v=>v+' s'],reps:['Taps',[4,40,2],v=>v],rest:['Rest',[5,300,5],v=>v+' s'],gmin:['Shortest gap',[.5,10,.1],v=>v+' s'],gmax:['Longest gap',[.5,10,.1],v=>v+' s']};
const EXL={gmin:'Exercise, shortest',gmax:'Exercise, longest'},WAITL={gmin:'Shortest wait',gmax:'Longest wait'};
const numSlider=k=>{const[l0,[mn,mx,st],tx]=NUMS[k],l=hasEx(bd)&&EXL[k]||hasBurst(bd)&&WAITL[k]||l0;return slider(k,l,clamp(+bd[k]||mn,mn,mx),[mn,mx,st],tx)};
/* rule choices: [value, full text for the list, short text for the row] */
const RCH={seqkind:['Cues',[['colour','Colours'],['arrow','Arrows']]],
  cones:['Cones',[['4','4'],['2','2, left and right','2']]],
  numrule:['Number rule',[['parity','Odd left, even right','Odd / even'],['size','Low back, high forward','High / low'],['both','Both rules, four cones','Four cones'],['cones','1 to 4, each its cone','1 to 4']]],
  numrange:['Numbers up to',[['9','9'],['20','20'],['99','99']]],
  letrule:['Letter rule',[['vowel','Vowel left, consonant right','Vowels'],['half','A–M back, N–Z forward','A–M / N–Z'],['both','Both rules, four cones','Four cones']]],
  rulemode:['Rule changes',[['set','After each set','Each set'],['call','During a set','During a set']]],
  ex:['Exercise first',[['','Off'],...Object.entries(EX).map(([k,[n]])=>[k,n])]],
  opp:['Opposite calls',[['0','Off'],['0.25','Sometimes'],['0.5','Often']]]};
const rch=k=>{const[title,o]=RCH[k],cur=String(bd[k]==null?o[0][0]:bd[k]),x=o.find(y=>y[0]===cur)||(k==='opp'&&+cur>=1?['1','Always']:o[0]);return{k,title,cur:x[0],val:x[2]||x[1],opts:o.map(y=>[y[0],y[1]])}};
/* the steps this cue needs: memory cues have no extra rules, hands and feet have no court */
const bSteps=()=>bd.mode==='sequence'||bd.mode==='nback'?[0,1,3]:bd.mode==='limbs'?[0,2,3]:[0,1,2,3];
/* what each rule looks like */
const ruleCue=(x,c)=>poster({...BASE,...x,...c});
/* live = a slider is moving: only the court follows */
function playB(drop,live){const c=clean(bd),kinds=bstep===2?[bd.nogo&&'hold','plain',+bd.opp>0&&'opp'].filter(Boolean):null,far=noCones(c)||c.test||bstep!==1?null:farOf(distOf({kind:'built',cfg:c},c));
  stage(bCourt,$('bcard'),c,{drop,far,measure:far!=null&&!drop,kinds,delay:live?900:500})}
function renderB(drop=true){const m=bd.mode,c=clean(bd),S=bSteps();if(!S.includes(bstep))bstep=LAST;const last=bstep===LAST;let h='';
  $('bstepname').textContent=STEPS[bstep];$('bcount').textContent=`${S.indexOf(bstep)+1} of ${S.length}`;
  if(bstep===0)h=`<div class="grid" role="radiogroup" aria-label="Cue">${Object.entries(MODES).map(([k,t])=>posterBtn(`role="radio" aria-checked="${m===k}" data-set="mode" data-v="${k}"`,{...BASE,mode:k},t)).join('')}</div>`;
  if(bstep===1){bOpts=[];
    if(canTest(bd))h+=keys('test','Answer by',!!bd.test,[[false,ICON('run'),'Running to cones'],[true,ICON('tap'),'Tapping the screen']]);
    if(m==='sequence')h+=keys('seqkind','Cues',seqKind(bd),[['colour',dotPicture(SLOT.map((k,i)=>({x:i%2,y:i>1?0:1,rgb:hexRgb(T[k].bg)})),30,26),'Colours'],['arrow',arrowSvg(90),'Arrows']]);
    if(layoutAllowed(bd)){if(!layoutOptions(bd).includes(bd.layout))bd.layout='';if(bd.layout)bd.layout=keyFor(LAYOUTS[bd.layout].n,bd.shape)}
    else if(m==='multi'||m==='mixed'||m==='colour')h+=keys('cones','Cones',bd.cones,[['2','2'],['4','4']]);
    if(!bd.test&&!noCones(bd))h+=slider('dist','To each cone',distOf({kind:'built',cfg:bd},c),[DMIN,DMAX,.5],fmtM);
    h+=courtOpts(bd,true)}
  if(bstep===2){const L=[];if(m==='number'||m==='mixed')L.push(rch('numrule'),rch('numrange'));if(m==='letter'||m==='mixed')L.push(rch('letrule'));if(m==='multi')L.push(rch('rulemode'));L.push({...rch('opp'),pic:ruleCue({mode:m==='colour'||m==='mixed'?'number':m,opp:'1'})});if(!bd.test)L.push({...rch('ex'),pic:ruleCue({ex:'burpee'})});bOpts=L;
    h=optHtml(L)+toggle('nogo','HOLD calls',bd.nogo,ruleCue({nogo:true}))+(m==='colour'||m==='mixed'?toggle('stroop','Misleading words',bd.stroop,ruleCue({stroop:true})):'')+(m==='limbs'?'':toggle('periph','At the edge',bd.periph,ruleCue({periph:true})))
      +(goTo(bd)&&!bd.test?toggle('moves','Move calls',hasMoves(bd),ruleCue({mode:m,moves:true}))+toggle('flip','Change of mind',hasFlip(bd),ruleCue({mode:m,flip:true}))+toggle('burst','First step',hasBurst(bd),ruleCue({mode:m,burst:true})):'')}
  if(last){const need=needCones(c);h=(bd.test?['sets','reps','rest']:['sets','work','rest','gmin','gmax']).map(numSlider).join('')
    +`<label class="f" for="bname">Name</label><input type="text" id="bname" data-k="name" value="${esc(bd.name)}" maxlength="60" autocomplete="off" enterkeyhint="done">${bFail?`<p class="berr" role="alert">${ICON('warn')}<span>${NOSAVE}</span></p>`:''}${need>db.cones.length?`<p class="need">This drill needs ${need} cones, you have ${db.cones.length}.</p>`:''}`;
    $('bstepname').textContent=`About ${mins(totalSec(c))}`}
  $('bbody').innerHTML=h;$('bstage').hidden=bstep===0||last;$('bnext').hidden=last;$('bsave').hidden=!last;$('bsave').textContent=bFail?'Try again':'Save';
  if($('bstage').hidden)unstage(bCourt);else playB(drop);keepDraft()}
$('bsave').onclick=()=>{const c=clean(bd),name=(bd.name||'').trim()||'My drill',was=db.saved,drafts=db.drafts;delete c.name;
  db.saved=was.some(x=>x.id===bEdit)?was.map(x=>x.id===bEdit?{...x,name,cfg:c}:x):[...was,{id:bEdit||'u-'+Date.now(),name,cfg:c}];db.drafts=drafts.filter(x=>x.id!==bDraft.id);
  if(!persist(true)){db.saved=was;db.drafts=drafts;bFail=true;renderB();return}
  bOrigin=null;unstage(bCourt);hidePage('builder');fillQuick();showDrills('yours')};
function clean(b){const c={...b};['sets','work','rest','ready','reps'].forEach(k=>c[k]=Math.max(k==='ready'?0:1,Math.round(+c[k]||0)));
  c.gmin=Math.max(.5,+c.gmin||1);c.gmax=Math.max(c.gmin,+c.gmax||c.gmin);if(c.mode==='nback')Object.assign(c,{nogo:false,opp:'0'});if(c.mode==='nback'||c.mode==='limbs')Object.assign(c,{stroop:false,periph:false});if(!hasBurst(c))c.burst=false;if(!hasMoves(c))c.moves=false;if(!hasFlip(c))c.flip=false;if(!hasEx(c))c.ex='';if(!canTest(c))c.test=false;
  if(c.shape!=='line')delete c.shape;if(!c.layout)delete c.layout;if('dist' in c){if(+c.dist>0)c.dist=clampD(+c.dist);else delete c.dist}
  if(c.mode==='sequence'){c.seqkind=seqKind(c);c.seqlen=String(seqLen(c))}
  if(isArr(c)){c.dirs=dirsOf(c);c.cones=c.dirs===2?'2':'4';delete c.layout;delete c.shape}else delete c.dirs;
  if(isColLay(c)&&!c.periph&&c.layout){const L=layoutOf({...c,test:false});c.layout=L;c.cones=conesFor(L)}return c}
const bFocus=sel=>{const x=$('bbody').querySelector(sel);if(x&&!x.disabled)x.focus({preventScroll:true})};
function bStep(d){const S=bSteps();bstep=S[S.indexOf(bstep)+d];bFail=false;renderB();$('builder').scrollTop=0}
$('bbody').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if(d.set==='mode'){if(d.v==='nback'&&bd.mode!=='nback')Object.assign(bd,BACK);bd.mode=d.v;if(!canTest(bd))bd.test=false;bStep(1);$('bnext').focus({preventScroll:true})}
  else if(d.k){const k=d.k,v=d.v;if(k==='dirs'){bd.dirs=+v;bd.cones=+v===2?'2':'4'}else if(k==='shape'){bd.shape=v;if(bd.layout)bd.layout=keyFor(LAYOUTS[bd.layout].n,v)}else if(k==='test')bd.test=v==='true';else bd[k]=v;
    if(k==='test'&&bd.test){bd.sets=Math.min(bd.sets,3);bd.rest=Math.min(bd.rest,30);bd.reps=bd.reps||12}
    renderB(false);bFocus(`[data-k="${k}"][data-v="${v}"]`)}
  else if(d.o){const o=bOpts.find(x=>x.k===d.o);if(o)openOpt(b,o,(k,v)=>{if(k==='ex'&&!v!==!bd.ex)Object.assign(bd,v?EXT:{sets:BASE.sets,work:BASE.work,gmin:BASE.gmin,gmax:BASE.gmax});bd[k]=v;if(k==='ex'&&v)bd.burst=false;renderB(false);bFocus(`[data-o="${k}"]`)})}});
/* a slider keeps its handle: only its words and the court follow */
$('bbody').addEventListener('input',e=>{const el=e.target,k=el.dataset.k;if(!k)return;
  if(el.type==='checkbox'){bd[k]=el.checked;
    /* a move is read at the middle, an edge cue is not, and a first step is one plain burst: one turns the others off */
    const off={moves:['periph','burst'],periph:['moves','burst'],flip:['burst'],burst:['moves','periph','flip']}[k]||[];if(k==='burst'||(el.checked&&bd.burst&&off.includes('burst')))Object.assign(bd,k==='burst'&&el.checked?BURST:{sets:BASE.sets,work:BASE.work,rest:BASE.rest,gmin:BASE.gmin,gmax:BASE.gmax});
    if(el.checked)for(const o of off)if(bd[o]){bd[o]=false;const x=$('sw-'+o);if(x)x.checked=false}
    if(k==='burst'&&el.checked&&bd.ex){bd.ex='';renderB(false);bFocus('#sw-burst')}
    if((k==='moves'||k==='flip')&&el.checked&&bd.gmin<3&&!bd.ex){bd.gmin=3;bd.gmax=Math.max(4,bd.gmax)}playB(false)}
  else if(el.type==='range'){const v=slid(el,k==='dist'?fmtM:NUMS[k]&&NUMS[k][2]);
    if(k==='count'){const a={...bd,cones:'4'};delete a.layout;bd.layout=v===LAYOUTS[layoutAuto(a)].n?'':keyFor(v,bd.shape);bd.cones=v===2?'2':'4'}else if(k==='seq')bd.seqlen=String(v);else bd[k]=v;
    const pull=(o,x)=>{bd[o]=x;const r=$('bbody').querySelector(`[data-k="${o}"]`);r.value=x;slid(r,NUMS[o][2])};if(k==='gmin'&&bd.gmax<v)pull('gmax',v);if(k==='gmax'&&bd.gmin>v)pull('gmin',v);
    if(bstep===LAST)$('bstepname').textContent=`About ${mins(totalSec(clean(bd)))}`;else playB(false,true)}
  else bd[k]=el.value;
  keepDraft()});
$('bbody').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='bname')e.target.blur()});
$('bnext').onclick=()=>bStep(1);$('bclose').onclick=()=>bstep?bStep(-1):closeBuilder();
$('bstage').onclick=()=>playB(false);
