/* ---------- drill sheet ---------- */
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
function openSheet(d){sh=d;shTest=(!!d.cfg.test||db.runAs==='test')&&canTest(d.cfg);delArm=false;sh.cones0=d.cfg.cones;
  sh.two0=isArr(d.cfg)&&dirsOf(d.cfg)===2;
  applySetup(d);
  $('shgroup').textContent=d.kind==='prog'?`Levels · Level ${d.level}`:d.group;$('shname').textContent=d.name;$('shname').title=d.name;$('shinfo').dataset.tip=d.why;renderSheet();$('sheetbg').classList.add('show')}
function renderSheet(){const c=runCfg(sh.cfg,shTest);
  $('shmode').hidden=!canTest(sh.cfg);
  [...$('shmode').children].forEach(b=>{b.classList.toggle('on',(b.dataset.m==='test')===shTest);if(b.dataset.m==='test')b.disabled=!canTest(sh.cfg)});
  previewCue(c);$('shinfo').dataset.tip=sh.why+' '+(shTest?'Tap toward where you would go: left or right half, top for forward, bottom for back, the matching quarter for a cone. ':'')+describe(c);
  const lok=layoutAllowed(c),arr=isArr(c),dd=distOf(sh,c);c.dist=dd;sh.opts=optList(c,{two0:sh.two0});
  $('shopts').innerHTML=optHtml(sh.opts)+(shTest||arr?'':`<button class="ochip" data-o="setup" aria-label="${db.setupSeen[sh.id]?'Set up':'How to set up'}, ${fmtM(dd)}. Open"><span>${db.setupSeen[sh.id]?'Set up':'How to set up'} ·</span><b>${fmtM(dd)}</b><span class="ar" aria-hidden="true">›</span></button>`);
  const fx=shTest?'':(c.mode==='number'&&c.numrule==='both')||(c.mode==='letter'&&c.letrule==='both')?'Always 4 cones in a square: front/back × left/right.':c.mode==='number'&&c.numrule==='cones'?'Always 4 cones in a square, numbered 1–4.':'';
  $('shfixed').hidden=!fx;$('shfixed').textContent=fx;
  $('shflash').hidden=!c.periph;if(c.periph)$('shflash').textContent=flashTxt();$('shmap').hidden=arr;
  const need=needCones(c),have=db.cones.length;$('shneed').hidden=need<=have;$('shstart').disabled=need>have;
  /* safety net: a saved choice that now needs more cones than owned; colour layouts get a one-tap fix back to the default */
  if(need>have){const A=lok&&c.mode==='colour'?layoutAuto(c):'';
    $('shneed').innerHTML=esc(`This ${lok?'layout':'drill'} needs ${need} cones; you have ${have}. `)+(A&&LAYOUTS[A].n<=have?`<button class="btn ghost" data-fix="1" style="display:block;margin:8px auto 0">Use ${LAYOUTS[A].label}</button>`:'Add cones in Settings.')}
  putMap($('shmap'),c);{const mp=$('shmap');if(/\blay\b/.test(mp.className)){const ar=parseFloat(mp.style.aspectRatio)||1,L=layoutOf(c);
    mp.style.maxWidth=Math.min(300,Math.round(140*ar))+'px';mp.setAttribute('role','img');mp.setAttribute('aria-label','Cone layout: '+placed(L).filter(Boolean).map(t=>t.col).join(', '))}
    else{mp.style.maxWidth='';mp.removeAttribute('role');mp.removeAttribute('aria-label')}}
  const T0=Math.round(totalSec(c)),tt=`~${Math.floor(T0/60)}:${String(T0%60).padStart(2,'0')}`,many=c.sets>1;
  const full=`${c.sets} set${many?'s':''}${shTest?' of taps':''}, ${shTest?c.reps+' taps':c.work+' s'} each`+(shTest?'':`, a call every ${c.gmin}–${c.gmax} s`)+(many?`, ${c.rest} s rest between sets`:'')+`. Total about ${fmtT(totalSec(c))}.`;
  $('shkv').innerHTML=`<span class="vh">${esc(full)}</span><span aria-hidden="true"><i>${c.sets} × ${shTest?c.reps:c.work+' s'}</i>${shTest?' taps':''}</span>`+(many?`<span class="sep" aria-hidden="true">·</span><span aria-hidden="true"><i>${c.rest} s</i> rest</span>`:'')+`<span class="sep" aria-hidden="true">·</span><b aria-hidden="true">${tt}</b>`;
  $('shkv').setAttribute('aria-label',full);
  const IC=d=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const acts=sh.kind==='saved'?`<button class="icbtn l" data-a="edit" aria-label="Edit drill">${IC('<path d="M4 20h4L19 9l-4-4L4 16z"/>')}</button><button class="icbtn l" data-a="del" aria-label="Delete drill">${IC('<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>')}</button>`
    :`<button class="icbtn l" data-a="save" aria-label="Save drill" aria-pressed="false">${IC('<path d="M7 4h10v16l-5-4-5 4z"/>')}</button><button class="icbtn l" data-a="custom" aria-label="Customise">${IC('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')}</button>`;
  const lvAct=sh.kind==='prog'&&sh.level!==db.level?`<button class="btn ghost grow" data-a="mylevel">Make level ${sh.level} my level</button>`:'';
  $('shlv').innerHTML=lvAct;$('shlv').hidden=!lvAct;$('shacts').innerHTML=acts;sh.run=c}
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
/* compact option chips (count, shape, sequence length, directions): one wrapping row; each opens a small action sheet with radio rows */
function optList(c,seq){const L=[];
  if(layoutAllowed(c)){const Lk=layoutOf(c),ex=!!(c.layout&&layoutOptions(c).includes(c.layout)),cur=LAYOUTS[Lk].n,ns=countChoices(c);if(ex&&!ns.includes(cur))ns.push(cur);
    L.push({k:'count',html:`<b>${cur}</b> cones${ex?'':' · Auto'}`,aria:`Cones: ${cur}${ex?'':', automatic'}. Change`,title:'Cones',cur:ex?String(cur):'',
      opts:[['',`Auto · ${LAYOUTS[layoutAuto(c)].n}`],...ns.sort((a,b)=>a-b).map(n=>[String(n),String(n),n>db.cones.length?'needs '+n:''])]});
    L.push({k:'shape',html:`<b>${shapeOfKey(Lk)==='line'?'Line':'Around'}</b>`,aria:`Shape: ${shapeOfKey(Lk)==='line'?'Line':'Around'}. Change`,title:'Shape',cur:shapeOfKey(Lk),opts:[['around','Around'],['line','Line']]})}
  if(isArr(c)){const dn=dirsOf(c);L.push({k:'dirs',html:`<b>${dn}</b> directions`,aria:`Directions: ${dn}. Change`,title:'Directions',cur:String(dn),opts:(seq.two0||dn===2?[2,4,8]:[4,8]).map(n=>[String(n),String(n),n===8?'diagonals too':''])})}
  if(c.mode==='sequence'&&seq.len!==false)L.push({k:'seq',html:`Seq <b>${seqLen(c)}</b>`,aria:`Sequence length: ${seqLen(c)}. Change`,title:'Sequence length',cur:String(seqLen(c)),opts:[2,3,4,5].map(n=>[String(n),String(n)])});
  return L}
const optHtml=L=>L.map(o=>`<button class="ochip" data-o="${o.k}" aria-haspopup="dialog" aria-label="${esc(o.aria)}">${o.html}<i class="cv" aria-hidden="true"></i></button>`).join('');
let optCtx=null;
function openOpt(btn,o,pick){optCtx={btn,key:o.k,box:btn.parentElement,pick};$('opttitle').textContent=o.title;
  $('optlist').innerHTML=o.opts.map(([v,t,n])=>`<button role="radio" aria-checked="${v===o.cur}" data-v="${esc(v)}"><span>${esc(t)}${n?`<small>${esc(n)}</small>`:''}</span></button>`).join('');
  $('optbg').classList.add('show');const on=$('optlist').querySelector('[aria-checked="true"]')||$('optlist').querySelector('[role=radio]');if(on)on.focus()}
function closeOpt(){const c=optCtx;optCtx=null;$('optbg').classList.remove('show');if(c){const again=c.box&&c.box.querySelector&&c.box.querySelector(`[data-o="${c.key}"]`);try{(again||c.btn).focus()}catch(e){}}}
$('optlist').onclick=e=>{const b=e.target.closest('[data-v]');if(!b||!optCtx)return;const p=optCtx.pick,k=optCtx.key;p(k,b.dataset.v);closeOpt()};
$('optcancel').onclick=closeOpt;$('optbg').onclick=e=>{if(e.target===$('optbg'))closeOpt()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('optbg').classList.contains('show')){e.stopImmediatePropagation();closeOpt()}},true);
/* "What you'll see": one example cue in its real colours, and one line on what to do, for the current mode only */
function previewCue(c,el){const m=c.mode,test=!!c.test,two=c.cones==='2',ph=el||$('shphone');
  const L=layoutOf(c),list=isColLay(c)?coneList(LAYOUTS[L].n):two?[T2.red,T2.blue]:SLOT.map(k=>T[k]),t=list[1]||list[0],w=list[0];
  let bg='#0b0c0e',ink='#fff',body='',tag='',see='',act='';
  if(c.nogo&&(m==='colour'||m==='arrow')){bg=HOLD_BG;body='HOLD'}
  else if(m==='colour'&&c.stroop){body=esc(w.col);ink=t.bg}
  else if(m==='sequence'){const n=seqLen(c);
    if(isArr(c)){const ds=(L==='star8'?['fwdright','left','back','fwdleft','right']:L==='line2'?['left','right','left','right','left']:['right','forward','left','back','right']).slice(0,n);
      body=`<span class="pseq">${ds.map(d=>`<i>${arrowSvg(D[d].rot)}</i>`).join('')}</span><b class="pgo">GO</b>`}
    else{const cl=list.length>1?list:[t,t],seq=[];for(let i=0;i<n;i++)seq.push(cl[(i+1)%cl.length]);
      body=seq.map(x=>`<span class="pcol" style="color:${x.blk?'#f2f3f5':x.bg}">${esc(x.col)}</span>`).join('')+'<b class="pgo">GO</b>'}}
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
  const bands=test&&c.stroop?(two?[[T2.red,'0 50% 0 0'],[T2.blue,'0 0 0 50%']]:[[T.red,'0 50% 50% 0'],[T.blue,'0 0 50% 50%'],[T.green,'50% 50% 0 0'],[T.yellow,'50% 0 0 50%']]).map(([t,ins])=>`<i class="pband" style="inset:${ins};box-shadow:inset 0 0 0 3px ${t.bg}"></i>`).join(''):'';ph.style.background=c.periph?'#0b0c0e':bg;ph.style.color=ink;
  ph.innerHTML=bands+(tag?`<span class="ptag">${tag}</span>`:'')+(c.periph?`<span class="pchip" style="background:${bg};color:${ink}">${m==='colour'&&!c.stroop&&!c.nogo?'':body}</span>`:`<span>${body}</span>`);
  const SEE={colour:c.stroop?'A colour word in another colour\u2019s ink.':'A colour fills the screen.',arrow:'An arrow.',number:c.numrule==='cones'?'A cone number, 1 to 4.':'A number.',letter:'A letter.',maths:'A sum.',
    sequence:isArr(c)?`${seqLen(c)} arrows, then GO.`:`${seqLen(c)} colours, one after another, then GO.`,mixed:'A colour, arrow, number or letter.',multi:'Colour and arrow together. The word says which to follow.'};
  const MXN={parity:'Odd/even \u2192 left/right',size:'Low/high \u2192 back/forward',both:'Odd/even + low/high \u2192 that cone',cones:'Number \u2192 that cone'},
    MXL={vowel:'Vowel/consonant \u2192 left/right',half:'A\u2013M/N\u2013Z \u2192 back/forward',both:'Vowel/consonant + A\u2013M/N\u2013Z \u2192 that cone'};
  const NR={parity:'Odd: left. Even: right.',size:'Low: back. High: forward.',both:'Odd/even picks the side, low/high front or back.',cones:'Go to that cone.'},
    LR={vowel:'Vowel: left. Consonant: right.',half:'A–M: back. N–Z: forward.',both:'Vowel/consonant picks the side, A–M/N–Z back or front.'};
  see=(c.periph?'Eyes on the centre dot. A quick flash at the edge: ':'')+SEE[m]+(c.nogo?' Sometimes striped HOLD.':'');
  if(!test)act={colour:c.stroop?'With your feet: go to the cone of the INK colour, not the word, then back to the middle.':'Go to that cone, tap it with your foot, back to the middle.',arrow:'Move that way, then back.',number:NR[c.numrule],letter:LR[c.letrule],
    maths:'Odd answer: left. Even: right.',sequence:isArr(c)?'Do the moves in that order.':'Go to each cone in that order, back to the middle between them.',mixed:'Colour \u2192 cone · Arrow \u2192 move · '+MXN[c.numrule]+' · '+MXL[c.letrule]+'.',multi:'COLOUR \u2192 go to that cone. ARROW \u2192 move that way.'}[m];
  else{const side='Tap the left or right half.',fb='Tap the top (forward) or bottom (back) half.',q=two?'Tap its half: left or right.':'Tap the matching quarter.';
    act={colour:c.stroop?(two?'Tap the half whose colour band matches the ink, not the word.':'Tap the quarter whose colour band matches the ink, not the word.'):q,arrow:two?side:'Tap toward it from the middle.',number:c.numrule==='parity'?side:c.numrule==='size'?fb:q,letter:c.letrule==='vowel'?side:c.letrule==='half'?fb:q,maths:side,mixed:'Tap where its rule sends you.',multi:'Tap where the rule says.'}[m]||''}
  if(m==='multi'&&c.rulemode==='call')act+=' Watch for SWITCH.';
  if(+c.opp&&m!=='sequence')act+=+c.opp>=1?' Rule: always go the OPPOSITE way.':m==='arrow'||m==='multi'?' Hollow arrow = go the other way.':m==='colour'&&!c.stroop?' A colour frame (not a full colour) = go the other way.':' Hollow (outlined) cue = go the other way.';if(c.nogo)act+=test?' On HOLD, don\u2019t tap.':' On HOLD, don\u2019t move.';
  if(!el){$('shsee').textContent=see;$('shdo').textContent=act}return{see,act}}
