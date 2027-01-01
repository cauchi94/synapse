/* ---------- one drill: where its cones go, and its options ---------- */
let sh=null,shTest=false,delArm=false;
/* the count, shape, directions and length he picked for a built-in drill */
function applySetup(d){
  if(!ownCfg(d)&&d.cfg.mode==='sequence'){const st=db.setup[d.id];if(st&&+st.seqlen>=2)Object.assign(d.cfg,{seqlen:String(seqLen(st))},SEQT[seqLen(st)])}
  if(!ownCfg(d)&&isArr(d.cfg)){const st=db.setup[d.id];
    if(st&&st.layout&&![2,4,8].includes(+st.dirs)){st.dirs=st.layout==='star8'?8:st.layout==='line2'&&d.cfg.cones==='2'?2:4;delete st.layout;delete st.shape;persist()}
    if(st&&[2,4,8].includes(+st.dirs)){d.cfg.dirs=+st.dirs;d.cfg.cones=+st.dirs===2?'2':'4'}}
  else if(!ownCfg(d)){const st=db.setup[d.id]||{};if(LAYOUTS[st.layout]){d.cfg.layout=st.layout;d.cfg.cones=conesFor(st.layout)}if(st.shape==='line')d.cfg.shape='line'}}
/* a drill as it will run: on cones or as a tap test */
function runCfg(cfg0,test){const c=seqWork({...cfg0,test});if(test&&!cfg0.test){c.sets=Math.min(c.sets,3);c.reps=12;c.rest=Math.min(c.rest,30);c.ready=3}return c}
const asTest=d=>(!!d.cfg.test||db.runAs==='test')&&canTest(d.cfg);
/* ready(d): the drill with his setup applied and d.run = exactly what Start will run */
function ready(d,test=asTest(d)){d.cones0=d.cones0||d.cfg.cones;if(d.two0==null)d.two0=isArr(d.cfg)&&dirsOf(d.cfg)===2;applySetup(d);d.run=runCfg(d.cfg,test);d.run.dist=distOf(d,d.run);return d}
/* Start from a list: a drill that needs more cones than he has opens its page, which says so */
const go=d=>{if(!d.run)ready(d);if(needCones(d.run)>db.cones.length)return openSheet(d,'saved');launch(()=>start(d,d.run))};
/* from: 'train' (no Start here, it is on Train), 'saved', or a session's item (Taps or Cones is then kept for that item) */
let shFrom='train',shItem=null;
function openSheet(d,from,item){sh=d;shFrom=from;shItem=item||null;shTest=item?!!item.test&&canTest(d.cfg):asTest(d);delArm=false;ready(sh,shTest);renderSheet();showPage('setup')}
function renderSheet(){ready(sh,shTest);const c=sh.run,arr=isArr(c),need=needCones(c),have=db.cones.length,bad=need>have,cones=!shTest&&!arr;
  $('shname').textContent=shFrom==='train'?'Set up':shortName(sh);
  $('sucones').hidden=!cones;
  if(cones){putCourt($('sudiag'),c,YOU,true);$('suval').textContent=fmtM(c.dist);$('sudown').disabled=c.dist<=DMIN;$('suup').disabled=c.dist>=DMAX;
    const L=LAYOUTS[setupGeo(c).G];$('sunote').textContent=L&&L.line?`Cones ${fmtM(c.dist/2)} apart. One long step is about 1 m`:'One long step is about 1 m'}
  $('shneed').hidden=!bad;
  /* a saved choice that now needs more cones than owned: colour layouts get a one-tap fix back to the default */
  if(bad){const A=layoutAllowed(c)&&c.mode==='colour'?layoutAuto(c):'';$('shneed').innerHTML=`Needs ${need} cones, you have ${have}. `+(A&&LAYOUTS[A].n<=have?`<button data-fix>Use ${LAYOUTS[A].n}</button>`:'<button data-cones>Add cones</button>')}
  sh.opts=optList(c,{two0:sh.two0});
  if(canTest(sh.cfg)&&!sh.cfg.test)sh.opts.push({k:'runas',title:'Answer by',cur:shTest?'test':'cones',opts:[['cones','Running to cones'],['test','Tapping the screen']],val:shTest?'Tapping':'Running'});
  $('shopts').innerHTML=optHtml(sh.opts)+row('id="gohow"',nl('How it works'),CHEV);
  const ib=(a,l,d,x='')=>`<button class="icbtn" data-a="${a}" aria-label="${l}"${x}>${SVGI(d)}</button>`;
  $('shacts').innerHTML=sh.kind==='saved'?ib('edit','Edit drill','M4 20h4L19 9l-4-4L4 16z')+ib('del','Delete drill','M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13')
    :ib('custom','Change and save as mine','M4 20h4L19 9l-4-4L4 16z')+ib('save','Save drill','M6 3h12v18l-6-4-6 4z',' aria-pressed="false"');
  $('sufoot').hidden=shFrom!=='saved';$('shstart').disabled=bad}
function closeSheet(){hidePage('setup');if(shFrom==='ses')renderSes();else if(isOpen('tab-saved'))renderSaved();renderTrain()}
$('suback').onclick=closeSheet;
$('shstart').onclick=()=>{closeSheet();go(sh)};
$('shneed').onclick=e=>{if(e.target.closest('[data-fix]'))setPick(null,curShape());else if(e.target.closest('[data-cones]')){closeSheet();openSettings('cones')}};
$('shacts').onclick=e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
  if(a==='save'){db.saved.push({id:'u-'+Date.now(),name:shortName(sh),cfg:{...sh.run}});if(!persist()){db.saved.pop();return}b.classList.add('on');b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Saved');b.disabled=true}
  if(a==='custom'||a==='edit'){const o={d:sh,from:shFrom,item:shItem};hidePage('setup');openBuilder(sh.run,a==='edit'?sh.name:shortName(sh)+' (mine)',a==='edit'?sh.id:null,o)}
  if(a==='del'){if(!delArm){delArm=true;b.classList.add('arm');b.setAttribute('aria-label','Tap again to delete');setTimeout(()=>{delArm=false;if(b.isConnected){b.classList.remove('arm');b.setAttribute('aria-label','Delete drill')}},3000);return}
    db.saved=db.saved.filter(x=>x.id!==sh.id);db.drafts=db.drafts.filter(x=>x.edit!==sh.id);persist();closeSheet()}};
/* how it works: one example cue in its real colours, and what to do */
$('howback').onclick=()=>hidePage('how');
const openHow=()=>{const t=previewCue(sh.run,$('shphone'));$('shphone').classList.add('big');$('shsee').textContent=t.see;$('shdo').textContent=t.act;showPage('how')};
/* distance, in half metres */
function setDist(v){v=clampD(v);
  if(ownCfg(sh)){sh.cfg.dist=v;const s=sh.kind==='saved'&&db.saved.find(x=>x.id===sh.id);if(s)s.cfg.dist=v}
  else db.setup[sh.id]={...(db.setup[sh.id]||{}),dist:v};
  persist();renderSheet()}
$('sudown').onclick=()=>setDist(sh.run.dist-.5);$('suup').onclick=()=>setDist(sh.run.dist+.5);
const OPICK={count:v=>setCount(v),shape:v=>setShape(v),seq:v=>setSeq(v),dirs:v=>setDirs(v),runas:v=>{shTest=v==='test';if(shItem)shItem.test=shTest;else db.runAs=shTest?'test':'cones';persist();renderSheet()}};
$('shopts').onclick=e=>{if(e.target.closest('#gohow'))return openHow();const b=e.target.closest('[data-o]'),o=b&&sh.opts.find(x=>x.k===b.dataset.o);if(o)openOpt(b,o,(k,v)=>OPICK[k](v))};
/* arrow drills: the directions he picks are kept per drill, like the old layout pick */
function setDirs(n){n=+n;const cf=sh.cfg;cf.dirs=n;cf.cones=n===2?'2':'4';delete cf.layout;delete cf.shape;
  if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s){s.cfg.dirs=n;s.cfg.cones=cf.cones;delete s.cfg.layout;delete s.cfg.shape}}
  else if(!ownCfg(sh)){const st={...(db.setup[sh.id]||{}),dirs:n};delete st.layout;delete st.shape;db.setup[sh.id]=st}
  persist();renderSheet()}
/* sequence length, kept per drill: saved drills in cfg.seqlen, library and level drills in db.setup[id].seqlen (their timing follows the length) */
function setSeq(n){n=Math.min(5,Math.max(2,+n));const cf=sh.cfg;cf.seqlen=String(n);
  if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s)s.cfg.seqlen=cf.seqlen}
  else if(!ownCfg(sh)){Object.assign(cf,SEQT[n]);db.setup[sh.id]={...(db.setup[sh.id]||{}),seqlen:cf.seqlen}}
  persist();renderSheet()}

/* the count and shape he picks are kept per drill (no layout = Auto count, following his cones); the distance shown before stays */
function setPick(layout,shape){const keep=distOf(sh,sh.run||sh.cfg),cf=sh.cfg;
  if(layout){cf.layout=layout;cf.cones=conesFor(layout)}else{delete cf.layout;cf.cones=sh.cones0||'4'}
  if(shape==='line')cf.shape='line';else delete cf.shape;
  const put=o=>{if(layout)o.layout=layout;else delete o.layout;if(shape==='line')o.shape='line';else delete o.shape};
  if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s){put(s.cfg);s.cfg.cones=cf.cones;if(!(+s.cfg.dist>0))s.cfg.dist=keep;cf.dist=s.cfg.dist}}
  else if(!ownCfg(sh)){const st={...(db.setup[sh.id]||{})};put(st);if(!(+st.dist>0))st.dist=keep;db.setup[sh.id]=st}
  persist();renderSheet()}
const curShape=()=>shapeOfKey(layoutOf(sh.run||sh.cfg));
const setCount=v=>{const sp=curShape();setPick(v?keyFor(+v,sp):null,sp)};
const setShape=sp=>{const c=sh.run||sh.cfg,ex=c.layout&&layoutOptions(c).includes(c.layout);setPick(ex?keyFor(LAYOUTS[c.layout].n,sp):null,sp)};
/* options: each is a row with its value; a tap opens the short list of choices. [value, label, note] */
const optVal=o=>o.val||(o.opts.find(x=>x[0]===o.cur)||o.opts[0])[1];
function optList(c,seq){const L=[];
  if(layoutAllowed(c)){const Lk=layoutOf(c),ex=!!(c.layout&&layoutOptions(c).includes(c.layout)),cur=LAYOUTS[Lk].n,ns=countChoices(c);if(ex&&!ns.includes(cur))ns.push(cur);
    L.push({k:'count',title:'Cones',cur:ex?String(cur):'',val:String(cur),opts:[['','Automatic',`${LAYOUTS[layoutAuto(c)].n} cones`],...ns.sort((a,b)=>a-b).map(n=>[String(n),String(n),n>db.cones.length?`You have ${db.cones.length}`:''])]},
      {k:'shape',title:'Shape',cur:shapeOfKey(Lk),opts:[['around','Around you'],['line','In a line']]})}
  if(isArr(c)){const dn=dirsOf(c);L.push({k:'dirs',title:'Directions',cur:String(dn),opts:(seq.two0||dn===2?[2,4,8]:[4,8]).map(n=>[String(n),String(n),n===8?'Diagonals too':''])})}
  if(c.mode==='sequence')L.push({k:'seq',title:'Cues in a row',cur:String(seqLen(c)),opts:[2,3,4,5].map(n=>[String(n),String(n)])});
  return L}
const optHtml=L=>L.map(o=>`<div class="nrow"><span class="nl">${esc(o.title)}</span><span class="nopt">${optBtn(o.k,optVal(o),o.title)}</span></div>`).join('');
const optBtn=(k,v,title)=>`<button data-o="${k}" aria-haspopup="dialog" aria-label="${esc(title)}: ${esc(v)}. Change"><span class="nv">${esc(v)}</span>${CHEV}</button>`;
let optCtx=null;
function openOpt(btn,o,pick){optCtx={btn,key:o.k,box:btn.closest('.rows,.tab,.full')||document,pick};$('opttitle').textContent=o.title;
  $('optlist').innerHTML=o.opts.map(([v,t,n])=>{const on=v===o.cur;return`<button class="nrow${on?' on':''}" role="radio" aria-checked="${on}" data-v="${esc(v)}">${nl(t,n)}${on?`<span class="tick">${TICK}</span>`:''}</button>`}).join('');
  $('optbg').classList.add('show');($('optlist').querySelector('[aria-checked="true"]')||$('optlist').firstChild).focus()}
function closeOpt(){const c=optCtx;optCtx=null;hidePage('optbg');if(c){const again=c.box.querySelector(`[data-o="${c.key}"]`)||c.btn;if(again.isConnected)again.focus()}}
$('optlist').onclick=e=>{const b=e.target.closest('[data-v]');if(!b||!optCtx)return;const{pick,key}=optCtx;closeOpt();pick(key,b.dataset.v)};
$('optcancel').onclick=closeOpt;$('optbg').onclick=e=>{if(e.target===$('optbg'))closeOpt()};
/* "What you'll see": one example cue in its real colours, and one line on what to do, for the current mode only */
function previewCue(c,el){const m=c.mode,test=!!c.test,two=c.cones==='2',ph=el;
  const L=layoutOf(c),list=isColLay(c)?coneList(LAYOUTS[L].n):two?[T2.red,T2.blue]:SLOT.map(k=>T[k]),t=list[1]||list[0],w=list[0];
  let bg='var(--bg)',ink='var(--ink)',body='',tag='',see='',act='';
  if(c.nogo&&(m==='colour'||m==='arrow')){bg=HOLD_BG;body='<b class="hold">HOLD</b>'}
  else if(m==='colour'&&c.stroop){body=`<span class="${contrast(t.bg,'#ffffff')<2.2?'lowc':''}" style="color:${t.bg}">${esc(w.col)}</span>`}
  else if(m==='sequence'){const n=seqLen(c);
    if(isArr(c)){const ds=(L==='star8'?['fwdright','left','back','fwdleft','right']:L==='line2'?['left','right','left','right','left']:['right','forward','left','back','right']).slice(0,n);
      body=`<span class="pseq">${ds.map(d=>`<i>${arrowSvg(D[d].rot)}</i>`).join('')}</span><b class="pgo">GO</b>`}
    else{const cl=list.length>1?list:[t,t],seq=[];for(let i=0;i<n;i++)seq.push(cl[(i+1)%cl.length]);
      body=seq.map(x=>`<span class="pcol" style="background:${x.bg};color:${x.dark?'#1d1a08':'#fff'}">${esc(x.col)}</span>`).join('')+'<b class="pgo">GO</b>'}}
  else if(m==='colour'){bg=t.bg;ink=t.dark?'#1d1a08':'#fff';body=esc(t.col)}
  else if(m==='arrow')body=arrowSvg(90);
  else if(m==='multi'){bg=t.bg;ink=t.dark?'#1d1a08':'#fff';body=arrowSvg(0);tag='COLOUR'}
  else if(m==='mixed'){const a=list[1]||list[0];body=`<span class="pgrid"><i style="background:${a.bg};color:${a.dark?'#1d1a08':'#fff'}">${esc(a.col).slice(0,1)}</i><i>${arrowSvg(90)}</i><i>7</i><i>E</i></span>`}
  else if(m==='maths')body='3 + 4';
  else if(m==='letter')body='E';
  else if(m==='number')body=c.numrule==='cones'?t.num:c.numrule==='both'?'42':'7';
  else body='7';
  if(+c.opp&&m!=='sequence'){if(m==='arrow')body=arrowSvgH(90);else if(m==='multi')body=arrowSvgH(0)}/* the mock shows an opposite (hollow) call */
  ph.className='phone'+(test?' guides':'');
  const bands=test&&c.stroop?(two?[[T2.red,'0 50% 0 0'],[T2.blue,'0 0 0 50%']]:[[T.red,'0 50% 50% 0'],[T.blue,'0 0 50% 50%'],[T.green,'50% 50% 0 0'],[T.yellow,'50% 0 0 50%']]).map(([t,ins])=>`<i class="pband" style="inset:${ins};box-shadow:inset 0 0 0 3px ${t.bg}"></i>`).join(''):'';ph.style.background=c.periph?'var(--bg)':bg;ph.style.color=ink;
  ph.innerHTML=bands+(tag?`<span class="ptag">${tag}</span>`:'')+(c.periph?`<span class="pchip" style="background:${bg};color:${ink}">${m==='colour'&&!c.stroop&&!c.nogo?'':body}</span>`:`<span>${body}</span>`);
  const SEE={colour:c.stroop?'A colour word in another colour\u2019s ink.':'A colour fills the screen.',arrow:'An arrow.',number:c.numrule==='cones'?'A cone number, 1 to 4.':'A number.',letter:'A letter.',maths:'A sum.',
    sequence:isArr(c)?`${seqLen(c)} arrows, then GO.`:`${seqLen(c)} colours, one after another, then GO.`,mixed:'A colour, arrow, number or letter.',multi:'Colour and arrow together. The word says which to follow.'};
  const MXN={parity:'Odd/even \u2192 left/right',size:'Low/high \u2192 back/forward',both:'Odd/even + low/high \u2192 that cone',cones:'Number \u2192 that cone'},
    MXL={vowel:'Vowel/consonant \u2192 left/right',half:'A\u2013M/N\u2013Z \u2192 back/forward',both:'Vowel/consonant + A\u2013M/N\u2013Z \u2192 that cone'};
  const NR={parity:'Odd: left. Even: right.',size:'Low: back. High: forward.',both:'Odd/even picks the side, low/high front or back.',cones:'Go to that cone.'},
    LR={vowel:'Vowel: left. Consonant: right.',half:'A–M: back. N–Z: forward.',both:'Vowel/consonant picks the side, A–M/N–Z back or front.'};
  see=(c.periph?'Eyes on the centre dot. A quick flash at the edge: ':'')+SEE[m]+(c.nogo?' Sometimes HOLD.':'');
  if(!test)act={colour:c.stroop?'With your feet: go to the cone of the INK colour, not the word, then back to the middle.':'Go to that cone, tap it with your foot, back to the middle.',arrow:'Move that way, then back.',number:NR[c.numrule],letter:LR[c.letrule],
    maths:'Odd answer: left. Even: right.',sequence:isArr(c)?'Do the moves in that order.':'Go to each cone in that order, back to the middle between them.',mixed:'Colour \u2192 cone · Arrow \u2192 move · '+MXN[c.numrule]+' · '+MXL[c.letrule]+'.',multi:'COLOUR \u2192 go to that cone. ARROW \u2192 move that way.'}[m];
  else{const side='Tap the left or right half.',fb='Tap the top (forward) or bottom (back) half.',q=two?'Tap its half: left or right.':'Tap the matching quarter.';
    act={colour:c.stroop?(two?'Tap the half whose colour band matches the ink, not the word.':'Tap the quarter whose colour band matches the ink, not the word.'):q,arrow:two?side:'Tap toward it from the middle.',number:c.numrule==='parity'?side:c.numrule==='size'?fb:q,letter:c.letrule==='vowel'?side:c.letrule==='half'?fb:q,maths:side,mixed:'Tap where its rule sends you.',multi:'Tap where the rule says.'}[m]||''}
  if(m==='multi'&&c.rulemode==='call')act+=' Watch for SWITCH.';
  if(+c.opp&&m!=='sequence')act+=+c.opp>=1?' Rule: always go the OPPOSITE way.':m==='arrow'||m==='multi'?' Hollow arrow = go the other way.':m==='colour'&&!c.stroop?' A colour frame (not a full colour) = go the other way.':' Hollow cue = go the other way.';if(c.nogo)act+=test?' On HOLD, don\u2019t tap.':' On HOLD, don\u2019t move.';
  return{see,act}}
