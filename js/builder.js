/* ---------- builder ---------- */
const STEPS=['Cues','Rules','Timing','Duration','Review'];
let bd=null,bstep=0,bEdit=null;
/* where the builder was opened from: a drill sheet (Customise), Saved (Edit) or Build; Back on step 1, x and Escape return there */
let bOrigin={type:'build'};
function closeBuilder(){$('builder').classList.remove('show');const o=bOrigin;bOrigin={type:'build'};
  if(o.type==='sheet'){openSheet(o.d);if(shTest!==o.test&&(!o.test||canTest(o.d.cfg))){shTest=o.test;renderSheet()}
    const sc=$('sheetbg').querySelector&&$('sheetbg').querySelector('.sheet');if(sc)sc.scrollTop=0;
    const cb=$('shacts').querySelector&&$('shacts').querySelector('[data-a="custom"]');if(cb&&cb.focus)cb.focus()}
  else if(o.type==='saved'){tab('saved');const i=db.saved.findIndex(x=>x.id===o.id),r=i>=0&&$('savedlist').querySelector&&$('savedlist').querySelector(`[data-s="${i}"]`);if(r&&r.focus)r.focus()}}
function openBuilder(cfg,name,editId,origin){bOrigin=origin||{type:'build'};bd={...BASE,...cfg,name};if(!bd.layout||!LAYOUTS[bd.layout])bd.layout='';bd.shape=bd.layout?shapeOfKey(bd.layout):bd.shape==='line'?'line':'around';bEdit=editId;bstep=0;renderB();$('builder').classList.add('show');$('builder').scrollTop=0}
const INFOI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.4"/></svg>';
const tipB=(t,lab)=>`<button class="info" aria-label="${esc(lab)}" aria-expanded="false" data-tip="${esc(t)}">${INFOI}</button>`;
/* builder numbers: [min, max, stepper step]; typing stays free, clean() still enforces the floors */
const NUMS={sets:[1,20,1],work:[5,120,1],reps:[4,40,1],rest:[5,300,5],ready:[0,30,1],gmin:[.5,10,.1],gmax:[.5,10,.1]};
const stpH=(k,name)=>{const[mn,mx,st]=NUMS[k],v=+bd[k];return`<span class="stp"><button class="sb" data-st="${k}" data-d="-1" aria-label="Less: ${esc(name)}" aria-disabled="${v<=mn}">${SVGI('M6 12h12')}</button><input class="sv" type="number" inputmode="decimal" id="bn-${k}" data-k="${k}" aria-label="${esc(name)}" value="${esc(bd[k])}" min="${mn}" max="${mx}" step="${st}"><button class="sb" data-st="${k}" data-d="1" aria-label="More: ${esc(name)}" aria-disabled="${v>=mx}">${SVGI('M12 6v12M6 12h12')}</button></span>`};
const nrow=(k,label,tip)=>`<div class="nrow"><label class="nl" for="bn-${k}">${label}</label>${tip||''}${stpH(k,label)}</div>`;
const swr=(k,label,tip)=>`<div class="swrow"><label for="bsw-${k}">${label}</label>${tipB(tip,'About '+label)}<input type="checkbox" role="switch" class="sw" id="bsw-${k}" data-k="${k}" aria-checked="${!!bd[k]}"${bd[k]?' checked':''}></div>`;
/* rule choices as option chips: opts are [value, full text for the menu, short text for the chip] */
const bchip=(k,lab,title,opts,cur)=>{cur=cur==null?String(bd[k]):String(cur);const o=opts.find(x=>x[0]===cur)||opts[0];
  return{k,html:`${lab?`<span>${lab}</span> `:''}<b>${esc(o[2]||o[1])}</b>`,aria:`${title}: ${o[1]}. Change`,title,cur:o[0],opts:opts.map(x=>[x[0],x[1]])}};
const RCH={seqkind:['Kind','Kind',[['colour','Colours'],['arrow','Arrows']]],
  cones:['Targets','Targets',[['4','4 cones','4 cones'],['2','2 cones: left and right only','2 cones']]],
  numrule:['Number','Number rule',[['parity','Odd = left, even = right','Odd/even'],['size','Low = back, high = forward','Low/high'],['both','Odd/even + High/low (4 cones in a square)','Odd/even + High/low'],['cones','1–4 = that cone','1–4']]],
  numrange:['From','Numbers from',[['9','1–9'],['20','1–20'],['99','1–99']]],
  letrule:['Letter','Letter rule',[['vowel','Vowel = left, consonant = right','Vowel/consonant'],['half','A–M = back, N–Z = forward','A–M/N–Z'],['both','Vowel/consonant + A–M/N–Z (4 cones in a square)','Both']]],
  rulemode:['Rule switches','The rule switches',[['set','Every set','every set'],['call','Within a set, without warning','within a set']]],
  opp:['','Opposite calls',[['0','Off'],['0.25','Sometimes (25%)','25%'],['0.5','Often (50%)','50%']]]};
const rch=(k,cur)=>{const[l,t,o]=RCH[k];return bchip(k,l,t,o,cur)};
function renderB(){const m=bd.mode;$('bstepname').textContent=(bEdit?'Edit · ':'')+STEPS[bstep];
  $('bdots').innerHTML=STEPS.map((s,i)=>`<i class="${i<=bstep?'on':''}"></i>`).join('');$('bdots').setAttribute('aria-label',`Step ${bstep+1} of 5`);
  let h='';bOpts=null;
  if(bstep===0)h=`<div class="mtiles" role="radiogroup" aria-label="What should the app call out?">${Object.entries(MODES).map(([k,[t,l]])=>`<button class="mtile${m===k?' on':''}" role="radio" aria-checked="${m===k}" aria-label="${esc(t+': '+l)}" data-set="mode" data-v="${k}">${icon(k)}<span>${t}</span></button>`).join('')}</div><p class="mute bline">${esc(MODES[m][1])}</p>`;
  if(bstep===1){h=`<p class="mute bline" style="margin-top:0">${esc(describe(bd))}</p>`;const L=[];
    if(m==='sequence')L.push(rch('seqkind',seqKind(bd)));
    let tip='';
    if(layoutAllowed(bd)){if(m==='arrow')bd.shape='around';if(!layoutOptions(bd).includes(bd.layout))bd.layout='';if(bd.layout)bd.layout=keyFor(LAYOUTS[bd.layout].n,bd.shape);
      bd.lcount=bd.layout?String(LAYOUTS[bd.layout].n):'';
      if(m==='colour')tip=tipB(`You own ${db.cones.length} cones. Tap tests always use halves and quarters.`,'About cones')}
    else if(isArr(bd)){h+=`<p class="mute small" style="margin:0 0 6px">No cones needed: move the arrow\u2019s way${dirsOf(bd)===8?', diagonals too':''}.</p>`}
    const lo=optList(bd,{two0:false});
    if(!layoutAllowed(bd)&&!isArr(bd)&&['colour','multi'].includes(m))L.push(rch('cones'));
    L.push(...lo);
    if(m==='number'||m==='mixed')L.push(rch('numrule'),rch('numrange'));
    if(m==='letter'||m==='mixed')L.push(rch('letrule'));
    if(m==='multi')L.push(rch('rulemode'));
    const oppO=m!=='sequence'?rch('opp'):null;bOpts=oppO?[...L,oppO]:L;
    if(L.length||tip)h+=`<div class="optrow" id="bopts" style="justify-content:flex-start;align-items:center">${optHtml(L)}${tip}</div>`;
    if(oppO){h+=`<div class="lcard"><div class="lchead">Make it harder</div><div class="nrow"><span class="nl">Opposite calls</span>${tipB('An opposite call is marked hollow or outlined: go the other way.','About opposite calls')}${optHtml([oppO])}</div>`+
      swr('nogo','No-go calls','Striped HOLD: don\'t move.');
      if(m==='colour'||m==='mixed')h+=swr('stroop','Stroop colours','The word says one colour in another colour\'s ink; go to the ink.');
      h+=swr('periph','Peripheral','The cue shows small at the edge: a colour in its cone\'s corner, an arrow where it points.')+'</div>'}
    if(!isArr(bd))h+=`<div class="map" id="bmap"></div>`}
  if(bstep===2){const ct=canTest(bd);
    h=`<div class="seg" role="radiogroup" aria-label="How does the next cue come?" style="margin:0 0 6px"><button role="radio" aria-checked="${!bd.test}" class="${bd.test?'':'on'}" data-set="test" data-v="false">On cones</button><button role="radio" aria-checked="${!!bd.test}" class="${bd.test?'on':''}" data-set="test" data-v="true"${ct?'':' disabled'}>Tap test</button></div>
    <p class="mute bline">${bd.test?'Each cue waits for your tap on the screen.':ct?'Cues come on a timer, a random gap apart.':'Cues come on a timer. Tap test: not for sequence drills.'}</p>
    <div class="lcard">${bd.test?'':`<div class="nrow"><label class="nl" for="bn-gmin">Gap (s)</label>${stpH('gmin','Fastest gap (s)')}<span class="dash" aria-hidden="true">–</span>${stpH('gmax','Slowest gap (s)')}</div>`}${nrow('ready','Get ready (s)')}</div>`}
  if(bstep===3)h=`<div class="lcard">${nrow('sets','Sets')}${bd.test?nrow('reps','Taps per set'):nrow('work','Work (s)',tipB('Short sharp sets beat long tired ones: 15–20 s of work is plenty for reaction drills.','About work time'))}${nrow('rest','Rest (s)')}<div class="nrow"><span class="nl">Total</span><span class="nv">about <b id="btot">${fmtT(totalSec(bd))}</b></span></div></div>`;
  if(bstep===4){const need=needCones(clean(bd));
    h=`<label class="f" style="margin-top:0">Name<input type="text" data-k="name" value="${esc(bd.name)}" maxlength="60"></label>
    <div class="lcard"><div class="srow"><span>Cues</span><span>${MODES[m][0]}</span></div><div class="srow"><span>Rules</span><span>${esc(describe(bd))}</span></div><div class="srow"><span>Run as</span><span>${bd.test?'Tap test':'Timed calls, on cones'}</span></div>${layoutAllowed(bd)?`<div class="srow"><span>Layout</span><span>${LAYOUTS[layoutOf(bd)].label}${bd.layout?'':' (auto)'}</span></div>`:''}${isArr(bd)?`<div class="srow"><span>Directions</span><span>${dirsOf(bd)}</span></div>`:''}${bd.test||isArr(bd)?'':`<div class="srow"><span>Distance</span><span>${fmtM(+bd.dist>0?clampD(+bd.dist):defDist(clean(bd)))}</span></div>`}<div class="srow"><span>Dose</span><span>${dose(bd)}</span></div><div class="srow"><span>Time</span><span>about ${fmtT(totalSec(bd))}</span></div></div>
    ${isArr(bd)?'':'<div class="map" id="bmap"></div>'}${need>db.cones.length?`<p class="small need">This ${layoutAllowed(bd)?'layout':'drill'} needs ${need} cones; you have ${db.cones.length}. Add cones in Settings.</p>`:''}`}
  $('bbody').innerHTML=h;if($('bmap'))putMap($('bmap'),bd);
  const last=bstep===4,isX=!bstep&&bOrigin.type==='build';
  $('bclose').setAttribute('aria-label',bstep?'Back':bOrigin.type==='sheet'?`Back to ${bOrigin.name}`:bOrigin.type==='saved'?'Back to Saved':'Close');
  $('bnavp').setAttribute('d',isX?'M6.5 6.5l11 11M17.5 6.5l-11 11':'M19 12H5.5M11 5.5 4.5 12l6.5 6.5');$('bnext').hidden=last;$('bsave').hidden=!last;$('bstart').hidden=!last;
  $('bsave').textContent=bEdit?'Save changes':'Save drill';$('bstart').disabled=last&&needCones(clean(bd))>db.cones.length}
$('bstart').onclick=()=>{const c=clean(bd);bOrigin={type:'build'};$('builder').classList.remove('show');start({kind:bEdit?'saved':'built',id:bEdit||'built',name:bd.name},c)};
$('bsave').onclick=()=>{const c=clean(bd),name=(bd.name||'My drill').trim()||'My drill';delete c.name;
  if(bEdit){const s=db.saved.find(x=>x.id===bEdit);if(s){s.name=name;s.cfg=c}}else db.saved.push({id:'u-'+Date.now(),name,cfg:c});
  persist();bOrigin={type:'build'};$('builder').classList.remove('show');tab('saved')};
function clean(b){const c={...b};['sets','work','rest','ready','reps'].forEach(k=>c[k]=Math.max(k==='ready'?0:1,Math.round(+c[k]||0)));
  c.gmin=Math.max(.5,+c.gmin||1);c.gmax=Math.max(c.gmin,+c.gmax||c.gmin);if(!canTest(c))c.test=false;
  delete c.lcount;if(c.shape!=='line')delete c.shape;if(!c.layout)delete c.layout;if('dist' in c){if(+c.dist>0)c.dist=clampD(+c.dist);else delete c.dist}
  if(c.mode==='sequence'){c.seqkind=seqKind(c);c.seqlen=String(seqLen(c))}
  if(isArr(c)){c.dirs=dirsOf(c);c.cones=c.dirs===2?'2':'4';delete c.layout;delete c.shape}else delete c.dirs;
  if(isColLay(c)&&!c.periph&&c.layout){const L=layoutOf({...c,test:false});c.layout=L;c.cones=conesFor(L)}return c}
$('bbody').addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(!b||b.disabled)return;let v=b.dataset.v;v=v==='true'?true:v==='false'?false:v;if(b.dataset.set==='dirs'){v=+v;bd.cones=v===2?'2':'4'}
  bd[b.dataset.set]=v;if(b.dataset.set==='mode'&&!canTest(bd))bd.test=false;if(b.dataset.set==='test'&&v===true){bd.sets=Math.min(bd.sets,3);bd.rest=Math.min(bd.rest,30);bd.reps=bd.reps||12;bd.ready=Math.min(bd.ready,3)}
  const sel=`[data-set="${b.dataset.set}"][data-v="${b.dataset.v}"]`;renderB();const again=$('bbody').querySelector&&$('bbody').querySelector(sel);if(again&&again.focus)again.focus()});
let bOpts=null;
$('bbody').addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(!b||!bOpts)return;const o=bOpts.find(x=>x.k===b.dataset.o);if(!o)return;
  openOpt(b,o,(k,v)=>{if(k==='count'){bd.lcount=v;bd.layout=v?keyFor(+v,bd.shape||'around'):'';bd.cones=v==='2'?'2':'4'}
    else if(k==='shape')bd.shape=v;else if(k==='dirs'){bd.dirs=+v;bd.cones=+v===2?'2':'4'}else if(k==='seq')bd.seqlen=v;else bd[k]=v;renderB()});
  if(optCtx)optCtx.box=$('bbody')});
/* steppers: change by one step, clamp, and update in place so focus stays on the button */
function stpSync(k,setVal){const[mn,mx]=NUMS[k],v=+bd[k];if(setVal&&$('bn-'+k))$('bn-'+k).value=bd[k];
  const bb=$('bbody');if(bb.querySelectorAll)bb.querySelectorAll(`[data-st="${k}"]`).forEach(x=>x.setAttribute('aria-disabled',String(+x.dataset.d<0?v<=mn:v>=mx)));
  if($('btot'))$('btot').textContent=fmtT(totalSec(clean(bd)))}
$('bbody').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;const k=b.dataset.st,[mn,mx,st]=NUMS[k];
  let v=(+bd[k]||0)+(+b.dataset.d)*st;v=Math.round(Math.min(mx,Math.max(mn,v))*10)/10;bd[k]=v;stpSync(k,true)});
$('bbody').addEventListener('input',e=>{const el=e.target,k=el.dataset.k;if(!k)return;bd[k]=el.type==='checkbox'?el.checked:el.type==='number'?+el.value:el.value;if(k==='lcount'){bd.layout=bd.lcount?keyFor(+bd.lcount,bd.shape||'around'):'';bd.cones=bd.lcount==='2'?'2':'4'}
  if(NUMS[k])stpSync(k,false);else if($('btot'))$('btot').textContent=fmtT(totalSec(clean(bd)));
  if(el.tagName==='SELECT'||el.type==='checkbox'){const fid=el.id;renderB();if(fid&&$(fid)&&$(fid).focus)$(fid).focus()}});
$('bnext').onclick=()=>{if(bstep<4){bstep++;renderB();$('builder').scrollTop=0}};
/* the one header icon: back a step, or on step 1 leave to where the builder came from */
function bNav(){if(bstep){bstep--;renderB();$('builder').scrollTop=0;$('bclose').focus()}else closeBuilder()}
$('bclose').onclick=bNav;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('builder').classList.contains('show')&&!$('optbg').classList.contains('show'))bNav()});
