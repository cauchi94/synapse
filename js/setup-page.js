/* ---------- set up page ---------- */
function renderSetup(){const c=sh.run,d=distOf(sh,c),geo=setupGeo(c);$('suname').textContent=sh.name;sh.suopts=optList(c,{two0:sh.two0,len:false}).filter(o=>o.k==='count'||o.k==='shape');$('suopts').innerHTML=optHtml(sh.suopts);
  $('sudiag').innerHTML=setupSvg(geo,d);$('suval').textContent=fmtM(d);
  $('sudown').disabled=d<=DMIN;$('suup').disabled=d>=DMAX;$('suedge').hidden=!c.periph}
function openSetup(){db.setupSeen[sh.id]=1;persist();renderSetup();$('setup').classList.add('show');$('setup').scrollTop=0}
const closeSetup=()=>{$('setup').classList.remove('show');renderSheet()};
$('suopts').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;const o=(sh.suopts||[]).find(x=>x.k===b.dataset.o);if(o)openOpt(b,o,(k,v)=>{OPICK[k](v);renderSetup()})};$('suback').onclick=closeSetup;
$('sudown').onclick=()=>{setDist(distOf(sh,sh.run)-.5);renderSetup()};
$('suup').onclick=()=>{setDist(distOf(sh,sh.run)+.5);renderSetup()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('setup').classList.contains('show'))closeSetup()});
$('shmode').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;shTest=b.dataset.m==='test';db.runAs=shTest?'test':'cones';persist();renderSheet()};
const closeSheet=()=>{hideTip();$('sheetbg').classList.remove('show');if($('sess').classList.contains('show'))renderSes()};
$('sheetbg').onclick=e=>{if(e.target===$('sheetbg'))closeSheet()};
$('shstart').onclick=()=>{if(!sh.cfg.test&&canTest(sh.cfg)){db.runAs=shTest?'test':'cones';persist()}closeSheet();start(sh,sh.run)};
$('shlv').onclick=e=>$('shacts').onclick(e);
$('shacts').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='close')closeSheet();
  if(a==='mylevel'){setLevel(sh.level);b.textContent='Now your level ✓';b.disabled=true}
  if(a==='save'){db.saved.push({id:'u-'+Date.now(),name:sh.name,cfg:{...sh.run}});persist();b.classList.add('on');b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Saved');b.disabled=true}
  if(a==='custom'){const o={type:'sheet',d:sh,test:shTest,name:sh.name};closeSheet();openBuilder(sh.run,sh.name+' (mine)',null,o)}
  if(a==='edit'){const o={type:'saved',id:sh.id};closeSheet();openBuilder(sh.run,sh.name,sh.id,o)}
  if(a==='del'){if(!delArm){delArm=true;b.classList.add('arm');b.setAttribute('aria-label','Tap again to delete');setTimeout(()=>{delArm=false;if(b.isConnected){b.classList.remove('arm');b.setAttribute('aria-label','Delete drill')}},3000);return}
    db.saved=db.saved.filter(x=>x.id!==sh.id);persist();closeSheet();renderSaved()}};
