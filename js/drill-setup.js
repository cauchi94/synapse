/* ---------- one drill, acted out, and its settings: a sheet over Home, Drills or a session ---------- */
let sh=null,shTest=false,delArm=false,shFrom='home',shItem=null;
/* the count, shape, directions and length he picked for a built-in drill */
function applySetup(d){
  if(!ownCfg(d)&&d.cfg.mode==='sequence'){const st=db.setup[d.id];if(st&&+st.seqlen>=2)Object.assign(d.cfg,{seqlen:String(seqLen(st))},SEQT[seqLen(st)])}
  if(!ownCfg(d)&&isArr(d.cfg)){const st=db.setup[d.id];
    if(st&&st.layout&&![2,4,8].includes(+st.dirs)){st.dirs=st.layout==='star8'?8:st.layout==='line2'&&d.cfg.cones==='2'?2:4;delete st.layout;delete st.shape;persist()}
    if(st&&[2,4,8].includes(+st.dirs)){d.cfg.dirs=+st.dirs;d.cfg.cones=+st.dirs===2?'2':'4'}}
  else if(!ownCfg(d)){const st=db.setup[d.id]||{};if(LAYOUTS[st.layout]){d.cfg.layout=st.layout;d.cfg.cones=conesFor(st.layout)}if(st.shape==='line')d.cfg.shape='line'}
  if(!ownCfg(d)&&!d.cfg.test){const st=db.setup[d.id]||{};for(const k of['sets','work','rest'])if(+st[k]>0)d.cfg[k]=+st[k];if(hasEx(d.cfg)&&EX[st.ex])d.cfg.ex=st.ex;
    if(d.cfg.slow){if(st.step)d.cfg.step=clamp(+st.step,...STEP);if(st.stay&&d.cfg.stay)d.cfg.stay=clamp(+st.stay,...STAY)}}}
/* a drill as it will run: on cones or as a tap test */
function runCfg(cfg0,test){const c=seqWork({...cfg0,test});if(test&&!cfg0.test){c.sets=Math.min(c.sets,3);c.reps=12;c.rest=Math.min(c.rest,30);c.ready=3}return c}
const asTest=d=>(!!d.cfg.test||db.runAs==='test')&&canTest(d.cfg);
/* ready(d): the drill with his setup applied and d.run = exactly what Start will run */
function ready(d,test=asTest(d)){d.cones0=d.cones0||d.cfg.cones;if(d.two0==null)d.two0=isArr(d.cfg)&&dirsOf(d.cfg)===2;applySetup(d);d.run=runCfg(d.cfg,test);d.run.dist=distOf(d,d.run);return d}
/* a drill that needs more cones than he has opens its page, which says so */
function go(d){ready(d);if(needCones(d.run)>db.cones.length)return openSheet(d,'list');setCur(d);if(document.body.dataset.tab!=='home')tab('home');careful([d.run],()=>meetMoves([d.run],()=>launch(()=>start(d,d.run))))}
const suCourt=new Court($('sucourt'),{maxw:360,cy:.57});
/* from: 'home', 'list', or a session's item (Taps or Cones is then kept for that item) */
function openSheet(d,from,item){if(d.kind==='timer')return openTimer({...d.cfg,id:d.id,name:d.name},from);sh=d;shFrom=from;shItem=item||null;shTest=item?!!item.test&&canTest(d.cfg):asTest(d);delArm=false;suCourt.clear();showPage('setup');renderSheet(true)}
const farOf=m=>(m-DMIN)/(DMAX-DMIN);
function playSheet(drop,measure){const c=sh.run;stage(suCourt,$('sucard'),c,{drop,far:noCones(c)||c.test||c.slow?null:farOf(c.dist),measure:measure&&!noCones(c)&&!c.test&&!c.slow})}
const setsTx=c=>`${c.sets} set${c.sets>1?'s':''} of ${c.test?c.reps+' taps':c.work+' s'}, rest ${c.rest} s`;
/* live = a slider is moving: only the words and the court follow, so the handle stays under the finger */
function renderSheet(drop,live){ready(sh,shTest);const c=sh.run,need=needCones(c),have=db.cones.length,bad=need>have;
  $('shname').textContent=shortName(sh);$('shline').textContent=ruleLine(c);playSheet(drop,!drop);
  $('shneed').hidden=!bad;
  /* a saved choice that now needs more cones than owned: colour layouts get a one-tap fix back to the default */
  if(bad){const A=layoutAllowed(c)&&c.mode==='colour'?layoutAuto(c):'';$('shneed').innerHTML=`Needs ${need} cones, you have ${have}. `+(A&&LAYOUTS[A].n<=have?`<button data-fix>Use ${LAYOUTS[A].n}</button>`:'<button data-cones>Add cones</button>')}
  $('shstart').disabled=bad;if(live)return;
  const L=[],mv=movesOf(c).length;if(mv)L.push(`<button class="nrow" id="shmoves"><span class="nl">${mv>1?'See the moves':'See the move'}</span>${CHEV}</button>`);
  if(c.slow)L.push(slowOpts(c));else if(!c.test&&!noCones(c))L.push(slider('dist','To each cone',c.dist,[DMIN,DMAX,.5],fmtM));
  if(!c.slow)L.push(courtOpts(c,sh.two0));
  if(canTest(sh.cfg)&&!sh.cfg.test)L.push(keys('runas','Answer by',shTest?'test':'cones',[['cones',ICON('run'),'Running to cones'],['test',ICON('tap'),'Tapping the screen']]));
  if(hasEx(c))L.push(optHtml([exOpt(c)]));
  if(!c.test&&!shItem)L.push(`<button class="nrow" id="shtime" aria-label="${esc(setsTx(c))}. Change">${parts([['sets',c.sets,'Sets'],['work',c.work+' s','Work'],['rest',c.rest+' s','Rest']],'big')}${CHEV}</button>`);
  const focus=document.activeElement&&$('shopts').contains(document.activeElement)?document.activeElement.dataset:null;
  $('shopts').innerHTML=L.join('');
  if(focus&&focus.k){const x=$('shopts').querySelector(`[data-k="${focus.k}"]${focus.v!=null?`[data-v="${focus.v}"]`:''}`);if(x)x.focus({preventScroll:true})}
  const ib=(a,l,i,x='')=>`<button class="icbtn" data-a="${a}" aria-label="${l}"${x}>${ICON(i)}</button>`;
  $('shacts').innerHTML=c.slow?'':sh.kind==='saved'?ib('edit','Edit drill','edit')+ib('del','Delete drill','bin'):ib('custom','Change and save as mine','edit')+ib('save','Save drill','save',' aria-pressed="false"');
  $('shstart').textContent=shFrom==='ses'?'Done':'Start';$('shmine').hidden=!(sh.kind==='prog'&&sh.level!==db.level&&shFrom!=='ses')}
/* how many cones, in what shape, which directions, how many cues in a row. Shared with the builder. */
function courtOpts(c,two0){let h='';
  if(layoutAllowed(c)&&db.cones.length>2)h+=slider('count','Cones',LAYOUTS[layoutOf(c)].n,[minCones(c),Math.max(db.cones.length,LAYOUTS[layoutOf(c)].n)]);
  if(layoutAllowed(c)){const n=Math.min(6,Math.max(3,LAYOUTS[layoutOf(c)].n)),dots=k=>dotPicture(UNIT[k].map(u=>({x:u[0],y:u[1]})),40,26);h+=keys('shape','Shape',shapeOfKey(layoutOf(c)),[['around',dots(AROUND[n]),'Around you'],['line',dots('row'+n),'In a line']])}
  if(isArr(c)){const dn=dirsOf(c);h+=keys('dirs','Directions',dn,(two0||dn===2?[2,4,8]:[4,8]).map(n=>[n,n]))}
  if(c.mode==='sequence')h+=slider('seq','Cues in a row',seqLen(c),[2,5]);
  return h}
function closeSheet(){unstage(suCourt);hidePage('setup');if(shFrom==='ses')renderSes();else redraw()}
$('suback').onclick=closeSheet;$('sustage').onclick=()=>playSheet(false);
$('shstart').onclick=()=>{closeSheet();if(shFrom!=='ses')go(sh)};
$('shmine').onclick=()=>{closeSheet();setLevel(sh.level);fillQuick();tab('home')};
$('shneed').onclick=e=>{if(e.target.closest('[data-fix]'))setPick(null,curShape());else if(e.target.closest('[data-cones]')){closeSheet();openSettings()}};
$('shacts').onclick=e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
  if(a==='save'){db.saved.push({id:'u-'+Date.now(),name:shortName(sh),cfg:{...sh.run}});if(!persist()){db.saved.pop();return}b.innerHTML=ICON('save-on');b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Saved');b.disabled=true}
  if(a==='custom'||a==='edit'){const o={d:sh,from:shFrom,item:shItem};unstage(suCourt);hidePage('setup');openBuilder(sh.run,a==='edit'?sh.name:shortName(sh)+' (mine)',a==='edit'?sh.id:null,o)}
  if(a==='del'){if(!delArm){delArm=true;b.classList.add('arm');b.setAttribute('aria-label','Tap again to delete');setTimeout(()=>{delArm=false;if(b.isConnected){b.classList.remove('arm');b.setAttribute('aria-label','Delete drill')}},3000);return}
    db.saved=db.saved.filter(x=>x.id!==sh.id);db.drafts=db.drafts.filter(x=>x.edit!==sh.id);persist();fillQuick();closeSheet()}};
/* every change is kept at once. redrawSheet = after a slider only its words follow */
let liveSheet=false;const redrawSheet=()=>renderSheet(false,liveSheet);
const SHEET_SET={dist:v=>setDist(v),count:v=>setCount(v),seq:v=>setSeq(v),shape:v=>setShape(v),dirs:v=>setDirs(v),step:v=>setSlow('step',v),stay:v=>setSlow('stay',v),pos:v=>{db.seat=v==='sit';persist();redrawSheet()},
  runas:v=>{shTest=v==='test';if(shItem)shItem.test=shTest;else db.runAs=shTest?'test':'cones';persist();redrawSheet()}};
$('shopts').addEventListener('input',e=>{const k=e.target.dataset.k;if(!SHEET_SET[k])return;const v=slid(e.target,{dist:fmtM,step:sTx,stay:sTx}[k]);liveSheet=true;SHEET_SET[k](v);liveSheet=false});
$('shopts').addEventListener('change',e=>{if(e.target.dataset.k&&e.target.dataset.k!=='dist')redrawSheet()});
/* which exercise comes before the cue */
const exOpt=c=>({k:'ex',title:'Exercise',cur:c.ex,opts:Object.entries(EX).map(([k,[n]])=>[k,n])});
function setEx(v){sh.cfg.ex=v;if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s)s.cfg.ex=v}else if(!ownCfg(sh))db.setup[sh.id]={...(db.setup[sh.id]||{}),ex:v};persist();redrawSheet()}
$('shopts').onclick=e=>{if(e.target.closest('#shtime'))return openTime();if(e.target.closest('#shmoves'))return openMoves(movesOf(sh.run));const o=e.target.closest('[data-o]');if(o)return openOpt(o,exOpt(sh.cfg),(k,v)=>setEx(v));const b=e.target.closest('button[data-k]');if(b)SHEET_SET[b.dataset.k](b.dataset.v)};
/* distance, in half metres */
function setDist(v){v=clampD(v);
  if(ownCfg(sh)){sh.cfg.dist=v;const s=sh.kind==='saved'&&db.saved.find(x=>x.id===sh.id);if(s)s.cfg.dist=v}
  else db.setup[sh.id]={...(db.setup[sh.id]||{}),dist:v};
  persist();redrawSheet()}
/* sets, work and rest, for mid-workout changes without opening the builder */
const TIME={sets:['Sets',[1,20,1],v=>v],work:['Work',[5,120,5],v=>v+' s'],rest:['Rest',[5,300,5],v=>v+' s']};
const timeMin=k=>sh.cfg.slow&&SLOW_MIN[k]?SLOW_MIN[k]:k==='work'&&sh.cfg.mode==='sequence'&&seqLen(sh.cfg)>=4?SEQT[seqLen(sh.cfg)].work:TIME[k][1][0];
function openTime(){const keep=sh.cfg;$('tmbody').innerHTML=Object.entries(TIME).map(([k,[l,[,mx,st],tx]])=>{const mn=timeMin(k);return slider(k,l,clamp(+keep[k],mn,mx),[mn,mx,st],tx)}).join('');$('tmtitle').textContent=mins(totalSec(sh.run));showPage('timebg')}
$('tmbody').addEventListener('input',e=>{const k=e.target.dataset.k;if(!TIME[k])return;const v=slid(e.target,TIME[k][2]);sh.cfg[k]=v;
  if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s)s.cfg[k]=v}else if(!ownCfg(sh))db.setup[sh.id]={...(db.setup[sh.id]||{}),[k]:v};
  persist();sh.run=runCfg(sh.cfg,shTest);$('tmtitle').textContent=mins(totalSec(sh.run))});
$('tmclose').onclick=$('tmdone').onclick=()=>{hidePage('timebg');renderSheet()};
/* arrow drills: the directions he picks are kept per drill, like the old layout pick */
function setDirs(n){n=+n;const cf=sh.cfg;cf.dirs=n;cf.cones=n===2?'2':'4';delete cf.layout;delete cf.shape;
  if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s){s.cfg.dirs=n;s.cfg.cones=cf.cones;delete s.cfg.layout;delete s.cfg.shape}}
  else if(!ownCfg(sh)){const st={...(db.setup[sh.id]||{}),dirs:n};delete st.layout;delete st.shape;db.setup[sh.id]=st}
  persist();redrawSheet()}
/* sequence length, kept per drill: saved drills in cfg.seqlen, library and level drills in db.setup[id].seqlen (their timing follows the length) */
function setSeq(n){n=Math.min(5,Math.max(2,+n));const cf=sh.cfg;cf.seqlen=String(n);
  if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s)s.cfg.seqlen=cf.seqlen}
  else if(!ownCfg(sh)){Object.assign(cf,SEQT[n]);db.setup[sh.id]={...(db.setup[sh.id]||{}),seqlen:cf.seqlen}}
  persist();redrawSheet()}

/* the count and shape he picks are kept per drill (no layout = Auto count, following his cones); the distance shown before stays */
function setPick(layout,shape){const keep=distOf(sh,sh.run||sh.cfg),cf=sh.cfg;
  if(layout){cf.layout=layout;cf.cones=conesFor(layout)}else{delete cf.layout;cf.cones=sh.cones0||'4'}
  if(shape==='line')cf.shape='line';else delete cf.shape;
  const put=o=>{if(layout)o.layout=layout;else delete o.layout;if(shape==='line')o.shape='line';else delete o.shape};
  if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s){put(s.cfg);s.cfg.cones=cf.cones;if(!(+s.cfg.dist>0))s.cfg.dist=keep;cf.dist=s.cfg.dist}}
  else if(!ownCfg(sh)){const st={...(db.setup[sh.id]||{})};put(st);if(!(+st.dist>0))st.dist=keep;db.setup[sh.id]=st}
  persist();redrawSheet()}
const curShape=()=>shapeOfKey(layoutOf(sh.run||sh.cfg));
/* picking the number the drill would use anyway means automatic: it then follows his cones */
const setCount=v=>{const sp=curShape(),c={...(sh.run||sh.cfg),cones:sh.cones0||'4'};delete c.layout;setPick(+v===LAYOUTS[layoutAuto(c)].n?null:keyFor(+v,sp),sp)};
const setShape=sp=>{const c=sh.run||sh.cfg,ex=c.layout&&layoutOptions(c).includes(c.layout);setPick(ex?keyFor(LAYOUTS[c.layout].n,sp):null,sp)};
/* options: each is a row with its value; a tap opens the short list of choices. [value, label, note] */
const optVal=o=>o.val||(o.opts.find(x=>x[0]===o.cur)||o.opts[0])[1];
const optHtml=L=>L.map(o=>`<div class="nrow">${o.pic||''}<span class="nl">${esc(o.title)}</span><span class="nopt">${optBtn(o.k,optVal(o),o.title)}</span></div>`).join('');
const optBtn=(k,v,title)=>`<button data-o="${k}" aria-haspopup="dialog" aria-label="${esc(title)}: ${esc(v)}. Change"><span class="nv">${esc(v)}</span>${CHEV}</button>`;
let optCtx=null;
function openOpt(btn,o,pick){optCtx={btn,key:o.k,box:btn.closest('.rows,.tab,.full')||document,pick};$('opttitle').textContent=o.title;
  $('optlist').innerHTML=o.opts.map(([v,t,n])=>{const on=v===o.cur;return`<button class="nrow${on?' on':''}" role="radio" aria-checked="${on}" data-v="${esc(v)}">${nl(t,n)}${on?`<span class="tick">${TICK}</span>`:''}</button>`}).join('');
  showPage('optbg');($('optlist').querySelector('[aria-checked="true"]')||$('optlist').firstChild).focus()}
function closeOpt(){const c=optCtx;optCtx=null;hidePage('optbg');if(c){const again=c.box.querySelector(`[data-o="${c.key}"]`)||c.btn;if(again.isConnected)again.focus()}}
$('optlist').onclick=e=>{const b=e.target.closest('[data-v]');if(!b||!optCtx)return;const{pick,key}=optCtx;closeOpt();pick(key,b.dataset.v)};
$('optcancel').onclick=closeOpt;
