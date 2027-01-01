/* ---------- the trend: one line, the latest run in orange, your usual range shaded; tap a dot for its date ---------- */
function trendChart(el,ses){ses=ses.slice(-20);const W=335,H=260,n=ses.length,v=ses.map(e=>e.avg),ty=typical(ses[n-1]),band=ty.lo!=null,all=band?[...v,ty.lo,ty.hi]:v;
  const st=Math.max(...all)-Math.min(...all)>200?100:50;let lo=Math.floor(Math.min(...all)/st)*st,hi=Math.ceil(Math.max(...all)/st)*st;if(hi-lo<2*st){if(lo>=st)lo-=st;hi=Math.max(hi,lo+2*st)}
  const X=i=>n<2?W-12:62+i/(n-1)*(W-74),Y=x=>30+(1-(x-lo)/(hi-lo))*(H-42);let s=band?`<rect class="usual" x="0" width="${W}" y="${Y(ty.hi).toFixed(1)}" height="${(Y(ty.lo)-Y(ty.hi)).toFixed(1)}"/>`:'';
  for(let g=lo;g<=hi;g+=st)s+=`<line class="gl" x1="0" x2="${W}" y1="${Y(g)}" y2="${Y(g)}"/><text x="0" y="${Y(g)-8}">${g} ms</text>`;
  s+=`<path d="${v.map((a,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(a).toFixed(1)).join('')}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>`;
  s+=v.map((a,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(a).toFixed(1)}" r="${i===n-1?10:5}" fill="var(--${i===n-1?'acc':'ink'})"/>`).join('');
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average reaction time, last ${n} runs: from ${v[0]} to ${v[n-1]} ms${band?`. Your usual range: ${ty.lo} to ${ty.hi} ms`:''}">${s}</svg>${band?`<p class="mute small" aria-hidden="true">Shaded: your usual range, ${ty.lo}–${ty.hi} ms</p>`:''}<div class="tip"></div>`;
  const svg=el.firstChild,tip=el.lastChild,move=e=>{const r=svg.getBoundingClientRect(),k=r.width/W,x=(e.clientX-r.left)/k;let b=0;v.forEach((_,i)=>{if(Math.abs(X(i)-x)<Math.abs(X(b)-x))b=i});
    tip.textContent=`${fdate(ses[b].t)}: ${v[b]} ms, ${Math.round((ses[b].acc||0)*100)}% right`;tip.style.display='block';const w=tip.offsetWidth/2;tip.style.left=Math.min(Math.max(X(b)*k,w),r.width-w)+'px';tip.style.top=Y(v[b])*k+'px'};
  svg.addEventListener('pointerdown',move);svg.addEventListener('pointermove',move);svg.addEventListener('pointerleave',()=>{tip.style.display='none'})}
