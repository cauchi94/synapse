/* ---------- the trend: one line, the latest run in orange, your usual range shaded; drag along it to read each run ---------- */
function trendChart(el,runs){const W=Math.max(280,el.clientWidth||335),note=typical(runs[runs.length-1]),band=note.lo!=null,H=Math.max(130,(el.clientHeight||260)-(band?28:0));runs=runs.slice(-20);
  const n=runs.length,v=runs.map(e=>e.avg),all=band?[...v,note.lo,note.hi]:v,st=Math.max(...all)-Math.min(...all)>200?100:50;
  let lo=Math.floor(Math.min(...all)/st)*st,hi=Math.ceil(Math.max(...all)/st)*st;if(hi-lo<2*st){if(lo>=st)lo-=st;hi=Math.max(hi,lo+2*st)}
  const X=i=>n<2?W/2:56+i/(n-1)*(W-68),Y=x=>26+(1-(x-lo)/(hi-lo))*(H-40),step=(hi-lo)/st>4?2*st:st;
  let s=band?`<rect class="usual" x="0" width="${W}" y="${Y(note.hi).toFixed(1)}" height="${(Y(note.lo)-Y(note.hi)).toFixed(1)}" rx="6"/>`:'';
  for(let g=lo;g<=hi;g+=step)s+=`<line class="gl" x1="0" x2="${W}" y1="${Y(g).toFixed(1)}" y2="${Y(g).toFixed(1)}"/><text x="0" y="${(Y(g)-7).toFixed(1)}">${g} ms</text>`;
  s+=`<path d="${v.map((a,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(a).toFixed(1)).join('')}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`
    +v.map((a,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(a).toFixed(1)}" r="${i===n-1?9:4.5}" fill="var(--${i===n-1?'acc':'ink'})"/>`).join('');
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average reaction time, last ${n} runs: from ${v[0]} to ${v[n-1]} ms${band?`. Your usual range: ${note.lo} to ${note.hi} ms`:''}">${s}</svg>${band?`<p class="mute small" aria-hidden="true">Shaded: your usual range, ${note.lo}–${note.hi} ms</p>`:''}`;
  return{X,n,W}}
/* ---------- which side is slow: the cones you tap toward, each with its average, the slowest in orange ---------- */
const sideCourt=new Court($('side'),{centre:'',maxw:400,cy:.46});
const SIDES_OF={lr:['L','R'],fb:['F','B'],dir:['F','R','B','L'],quad:['FL','FR','BL','BR'],all:['F','FR','R','BR','B','BL','L','FL']};
const SIDE_NAME={F:'Ahead',B:'Behind',L:'Left',R:'Right',FL:'Front left',FR:'Front right',BL:'Back left',BR:'Back right'};
/* right answers of the last runs of one test, averaged per direction. null until at least two directions have three each. */
const SIDE_RUNS=10,SIDE_MIN=3;
function sideTimes(key){const by={};db.hist.filter(e=>e.test&&e.key===key).slice(-SIDE_RUNS).forEach(e=>unpack(e).forEach(x=>{if(x.ok&&x.rt!=null&&x.z in ZONE_AT)(by[x.z]=by[x.z]||[]).push(x.rt)}));
  const m=Object.fromEntries(Object.entries(by).filter(x=>x[1].length>=SIDE_MIN).map(([z,a])=>[z,Math.round(a.reduce((p,q)=>p+q,0)/a.length)]));return Object.keys(m).length>1?m:null}
function drawSides(m,drop){const Z=Object.keys(m),set=Object.values(SIDES_OF).find(s=>Z.every(z=>s.includes(z))),top=Math.max(...Object.values(m)),spot={FL:0,FR:1,BL:2,BR:3,L:0,R:1};
  const P=set.map(z=>({x:ZONE_AT[z][0]*.92,y:ZONE_AT[z][1]*.92,rgb:set===SIDES_OF.quad||set===SIDES_OF.lr?hexRgb((set===SIDES_OF.lr?[T2.red,T2.blue]:SLOT.map(k=>T[k]))[spot[z]].bg):hexRgb('#8a7d72'),label:m[z]?m[z]+' ms':'',hot:m[z]===top}));
  if(drop)sideCourt.clear();sideCourt.size();sideCourt.lay(P,drop);sideCourt.scale.to(Math.min(.92,sideCourt.h/330));sideCourt.wake()}
