/* ---------- Train tab ---------- */
function renderTrain(){renderLists()}
function setLevel(n){db.level=Math.min(10,Math.max(1,n));persist();renderTrain()}
function renderLists(){$('tests').innerHTML=TESTS.map(t=>`<button class="tcard" data-t="${t.id}">${icon(t.s,true)}<b>${t.name}</b></button>`).join('');
$('tests').onclick=e=>{const b=e.target.closest('[data-t]');if(b)openSheet(testDrill(TESTS.find(t=>t.id===b.dataset.t)))};
const GROUPS=LIB;
const gi=Math.min(Math.max(0,+(db.group||0)),GROUPS.length-1),g=GROUPS[gi],q=($('q').value||'').trim().toLowerCase();
/* your level row: hidden while searching (search still lists levels) */
const L=LEVELS[db.level-1];$('lvcard').hidden=!!q;$('lvnum').textContent=db.level;$('lvk').textContent=`Level ${db.level} of 10`;$('lvname').textContent=L.name;$('lvfill').style.width=((db.level-1)*10)+'%';
$('lvopen').setAttribute('aria-label',`Your level: ${db.level}, ${L.name}. Open all levels`);$('lvstart').setAttribute('aria-label',`Start level ${db.level}`);
$('chips').innerHTML=GROUPS.map((x,i)=>`<button class="chip${i===gi&&!q?' on':''}" role="tab" aria-selected="${i===gi&&!q}" data-c="${i}">${x.g}</button>`).join('');
const lvRow=n=>{const L=LEVELS[n-1],cur=n===db.level;return `<button class="item${cur?' cur':''}" data-l="${n}"${cur?' aria-current="true"':''}><span class="ic num" aria-hidden="true">${n}</span><span><b>${esc(L.name)}</b>${cur?'<span class="tag">Your level</span>':''}</span><span class="chev">›</span></button>`};
const dRow=(gi2,ii)=>{const it=LIB[gi2].items[ii],c={...BASE,...it.s};return `<button class="item" data-g="${gi2}" data-i="${ii}">${icon(c)}<span><b>${esc(it.name)}</b>${q?`<span class="d">${LIB[gi2].g}</span>`:''}</span><span class="chev">›</span></button>`};
if(q){$('grouphead').hidden=true;const hits=[];
  LEVELS.forEach((L,i)=>{if((`level ${i+1} `+L.name).toLowerCase().includes(q))hits.push(lvRow(i+1))});
  LIB.forEach((G,gi2)=>G.items.forEach((it,ii)=>{const m=MODES[{...BASE,...it.s}.mode];if((it.name+' '+G.g+' '+(m?m[0]:'')+' '+(it.alias||'')).toLowerCase().includes(q))hits.push(dRow(gi2,ii))}));
  $('lib').innerHTML=hits.length?`<div class="list">${hits.join('')}</div>`:`<p class="empty2">Nothing matches “${esc(q)}”.</p>`;return}
$('grouphead').hidden=false;$('gname').textContent=`${LIB[gi].items.length} drills`;$('libinfo').dataset.tip=g.why;
$('lib').innerHTML=`<div class="list">${LIB[gi].items.map((_,ii)=>dRow(gi,ii)).join('')}</div>`;
if($('levels').classList.contains('show'))renderLevels();
}
const lvItem=n=>{const L=LEVELS[n-1],cur=n===db.level,done=n<db.level;return `<button class="lvrow${cur?' cur':''}" data-l="${n}"${cur?' aria-current="true"':''} aria-label="Level ${n}: ${esc(L.name)}${cur?', your level':done?', done':''}. Open"><span class="lvn" aria-hidden="true">${n}</span><b>${esc(L.name)}</b><span class="lvm" aria-hidden="true">${cur?'Now':done?'✓':''}</span></button>`};
/* All levels: the 10 levels, the current one marked, and the move-up/down check-in when there is one */
function renderLevels(){const a=advice();
  $('lvhint').innerHTML=a.dir?`<div class="lvchk"><span class="dot" aria-hidden="true"></span><span class="t" title="${esc(a.txt)}">${esc(a.head)}</span><button class="btn" id="lvMove" aria-label="Move to level ${db.level+a.dir}">Level ${db.level+a.dir}</button><button class="btn" id="lvNot">Not yet</button></div>`:'';if(a.dir)wireCheck(a,'lv');
  $('lvtip').dataset.tip='The 10-step programme. Each level adds one new demand. Two sharp sessions in a row unlock the next.'+(a.dir?' '+a.txt:'');
  /* rows are 52px; drop to 48px if the screen is too short for header + check-in + 10 rows */
  const need=65+12+(a.dir?60:0)+10*52+16;$('lvlist').innerHTML=`<div class="list lvl${innerHeight<need?' tight':''}">${LEVELS.map((_,i)=>lvItem(i+1)).join('')}</div>`}
function openLevels(){renderLevels();$('levels').classList.add('show');$('levels').scrollTop=0;const cr=$('lvlist').querySelector('.lvrow.cur');if(cr&&db.level>5)cr.scrollIntoView({block:'center'});$('lvback').focus()}
function closeLevels(){$('levels').classList.remove('show');$('lvopen').focus()}
$('lvopen').onclick=openLevels;$('lvback').onclick=closeLevels;
$('lvlist').onclick=e=>{const l=e.target.closest('[data-l]');if(l)openSheet(levelDrill(+l.dataset.l))};
$('lvstart').onclick=()=>{openSheet(levelDrill(db.level));try{$('shstart').focus()}catch(e){}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('levels').classList.contains('show')&&!$('sheetbg').classList.contains('show'))closeLevels()});
renderLists();
$('chips').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;db.group=+b.dataset.c;$('q').value='';persist();hideTip();renderLists()};
/* info tips */
const tipEl=document.createElement('div');tipEl.id='tip';tipEl.setAttribute('role','tooltip');document.body.appendChild(tipEl);let tipBtn=null;
function hideTip(){tipEl.classList.remove('show');if(tipBtn)tipBtn.setAttribute('aria-expanded','false');tipBtn=null}
document.addEventListener('click',e=>{const b=e.target.closest('.info');if(!b){if(!e.target.closest('#tip'))hideTip();return}
  if(tipBtn===b){hideTip();return}hideTip();tipBtn=b;b.setAttribute('aria-expanded','true');tipEl.textContent=b.dataset.tip||'';tipEl.classList.add('show');
  const r=b.getBoundingClientRect(),w=tipEl.offsetWidth;tipEl.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left+r.width/2-w/2))+'px';
  const below=r.bottom+8;tipEl.style.top=(below+tipEl.offsetHeight>innerHeight-80?r.top-8-tipEl.offsetHeight:below)+'px'},true);
addEventListener('scroll',hideTip,{passive:true});
$('lib').onclick=e=>{const l=e.target.closest('[data-l]');if(l){openSheet(levelDrill(+l.dataset.l));return}const b=e.target.closest('[data-g]');if(b){const g=LIB[b.dataset.g];openSheet(libDrill(g.items[b.dataset.i],g))}};
$('q').addEventListener('input',()=>{hideTip();renderLists()});
$('ladder').innerHTML=LEVELS.map((l,i)=>`<tr><td>${i+1}</td><td>${l.name}</td><td>${l.adds}</td></tr>`).join('');
