/* ---------- charts (one series; hover/tap tooltip) ---------- */
function tipOn(wrap,W,pts,cross){const tip=document.createElement('div');tip.className='tip';wrap.appendChild(tip);const svg=wrap.querySelector('svg'),line=cross?svg.querySelector('.xh'):null;
  const move=e=>{const r=svg.getBoundingClientRect(),sx=r.width/W,x=(e.clientX-r.left)/sx;let p=pts[0],d=1e9;pts.forEach(q=>{const dd=Math.abs(q.x-x);if(dd<d){d=dd;p=q}});
    tip.innerHTML=p.html;tip.style.display='block';tip.style.left=Math.min(Math.max(p.x*sx,60),r.width-60)+'px';tip.style.top=(p.y*sx)+'px';if(line){line.setAttribute('x1',p.x);line.setAttribute('x2',p.x);line.style.display='block'}};
  svg.addEventListener('pointermove',move);svg.addEventListener('pointerdown',move);svg.addEventListener('pointerleave',()=>{tip.style.display='none';if(line)line.style.display='none'})}
function repChart(el,tr,avg){const all=tr.map((x,i)=>({...x,i:i+1})),pts=all.filter(x=>!x.hold);if(!pts.length){el.innerHTML='<p class="mute small">No reps to show.</p>';return}
  const W=340,H=180,L=40,R=12,Tp=16,B=24,n=all.length,rts=pts.filter(p=>p.rt!=null).map(p=>p.rt);
  const top=Math.max(600,Math.ceil((Math.max(0,...rts)+60)/200)*200);const X=i=>L+(n<=1?.5:(i-1)/(n-1))*(W-L-R),Y=v=>Tp+(1-v/top)*(H-Tp-B);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Reaction time for each rep">`;
  for(let v=0;v<=top;v+=200)s+=`<line class="gl" x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${L-6}" y="${Y(v)+3.5}" text-anchor="end">${v}</text>`;
  s+=`<text class="ax" x="${L}" y="${H-6}">Rep 1</text><text class="ax" x="${W-R}" y="${H-6}" text-anchor="end">Rep ${n}</text>`;
  if(avg!=null)s+=`<line x1="${L}" x2="${W-R}" y1="${Y(avg)}" y2="${Y(avg)}" stroke="var(--mute)" stroke-dasharray="4 4"/><text class="ax" x="${W-R}" y="${Y(avg)-5}" text-anchor="end">avg ${avg} ms</text>`;
  const tp=[];pts.forEach(p=>{const x=X(p.i);if(p.rt!=null&&p.ok){s+=`<circle cx="${x}" cy="${Y(p.rt)}" r="4.5" fill="var(--series)" stroke="var(--surf)" stroke-width="2"/>`;tp.push({x,y:Y(p.rt),html:`Rep ${p.i} · ${Math.round(p.rt)} ms · right`})}
    else{const y=p.rt!=null?Y(Math.min(p.rt,top)):Tp;s+=`<path d="M${x-4} ${y-4}L${x+4} ${y+4}M${x+4} ${y-4}L${x-4} ${y+4}" stroke="var(--bad)" stroke-width="2.4" stroke-linecap="round"/>`;
      tp.push({x,y,html:`Rep ${p.i} · ${p.rt!=null?Math.round(p.rt)+' ms · wrong way':'too slow'}`})}});
  el.innerHTML=s+'</svg><div class="legend"><span><i></i>Right</span><span><em>✗</em>Wrong way or too slow</span></div>';tipOn(el,W,tp)}
function trendChart(el,ses){const W=340,H=190,L=44,R=14,Tp=18,B=24,n=ses.length,v=ses.map(e=>e.avg),ty=typical(ses[n-1]);
  let lo=Math.floor((Math.min(...v)-40)/50)*50,hi=Math.ceil((Math.max(...v)+40)/50)*50;lo=Math.max(0,lo);if(hi-lo<150)hi=lo+150;
  const X=i=>L+(n<=1?.5:i/(n-1))*(W-L-R),Y=x=>Tp+(1-(x-lo)/(hi-lo))*(H-Tp-B),step=(hi-lo)>300?100:50;
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average reaction time per session${ty.lo!=null?`. Typical range ${ty.lo} to ${ty.hi} ms`:''}">`;
  if(ty.lo!=null)s+=`<rect x="${L}" width="${W-L-R}" y="${Y(Math.min(hi,ty.hi))}" height="${Y(Math.max(lo,ty.lo))-Y(Math.min(hi,ty.hi))}" rx="3" fill="var(--mute)" opacity=".2"/>`;
  for(let g=lo;g<=hi;g+=step)s+=`<line class="gl" x1="${L}" x2="${W-R}" y1="${Y(g)}" y2="${Y(g)}"/><text class="ax" x="${L-6}" y="${Y(g)+3.5}" text-anchor="end">${g}</text>`;
  s+=`<text class="ax" x="${L}" y="${H-6}">${fdate(ses[0].t)}</text>${n>1?`<text class="ax" x="${W-R}" y="${H-6}" text-anchor="end">${fdate(ses[n-1].t)}</text>`:''}`;
  s+=`<line class="xh" x1="0" x2="0" y1="${Tp}" y2="${H-B}" stroke="var(--mute)" stroke-width="1" style="display:none"/>`;
  const sm=v.map((_,i)=>{const w=v.slice(Math.max(0,i-2),i+1);return w.reduce((a,b)=>a+b,0)/w.length});
  ses.forEach((e,i)=>{s+=`<circle cx="${X(i)}" cy="${Y(e.avg)}" r="3.5" fill="var(--series)" opacity=".35"/>`});
  if(n>1)s+=`<path d="${sm.map((y,i)=>(i?'L':'M')+X(i)+' '+Y(y)).join('')}" fill="none" stroke="var(--series)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  const bi=v.indexOf(Math.min(...v)),tp=[];
  ses.forEach((e,i)=>{tp.push({x:X(i),y:Y(e.avg),html:`${fdate(e.t)} · ${e.avg} ms · ${Math.round((e.acc||0)*100)}% right · trend ${Math.round(sm[i])}`})});
  s+=`<circle cx="${X(n-1)}" cy="${Y(sm[n-1])}" r="5" fill="var(--series)" stroke="var(--surf)" stroke-width="2"/>`;
  s+=`<text class="ax" x="${X(bi)}" y="${Y(v[bi])+16}" text-anchor="middle" style="fill:var(--ink);font-weight:700">Best ${v[bi]}</text>`;
  el.innerHTML=s+'</svg><div class="legend"><span><i class="ln"></i>Trend (last 3 sessions)</span><span><i class="f"></i>Each session</span>'+(ty.lo!=null?`<span><i class="bd"></i>Typical ${ty.lo}–${ty.hi}</span>`:'')+'</div>';tipOn(el,W,tp,true)}
