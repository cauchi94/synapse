/* ---------- set up: distances (a setup aid only: timing and scoring never read it) ---------- */
const DMIN=1,DMAX=6,r05=v=>Math.round(v*2)/2,clampD=v=>Math.min(DMAX,Math.max(DMIN,r05(v)));
const fmtM=v=>String(r05(v))+' m';
/* cone positions in units of the distance, x = right, y = ahead, You at 0,0; same order as LAYOUTS pos */
const rad=a=>[Math.sin(a*Math.PI/180),Math.cos(a*Math.PI/180)];
const UNIT={line2:[[-1,0],[1,0]],tri3:[[0,1],rad(240),rad(120)],sq4:[[-.7071,.7071],[.7071,.7071],[-.7071,-.7071],[.7071,-.7071]],
 sq5:[[-.7071,.7071],[.7071,.7071],[-.7071,-.7071],[.7071,-.7071],[0,.5]],ring7:[0,1,2,3,4,5,6].map(i=>rad(i*360/7)),
 hex6:[0,60,120,180,240,300].map(rad),star8:[0,45,90,135,180,225,270,315].map(rad),cross4:[[0,1],[1,0],[0,-1],[-1,0]],stack2:[[0,1],[0,-1]]};
/* Line: the row is one distance ahead; cones half a distance apart */
for(let n=2;n<=8;n++)UNIT['row'+n]=[...Array(n)].map((_,i)=>[(i-(n-1)/2)*.5,1]);
const DIRW=['straight ahead','ahead-right','to the right','behind-right','straight behind','behind-left','to the left','ahead-left'];
const dirWord=(x,y)=>DIRW[((Math.round(Math.atan2(x,y)*180/Math.PI/45))%8+8)%8];
/* what to lay out for a drill: its layout's cones in their placed colours, the fixed 2- or 4-cone shape of rule drills,
   or plain markers where the drill uses directions or zones rather than cones */
function setupGeo(c){const m=c.mode,n=needCones(c);
  const cones=(G,list)=>({G,pts:UNIT[G].map((u,i)=>({u,t:list[i]||null}))}),marks=(G,names)=>({G,pts:UNIT[G].map((u,i)=>({u,mark:names[i]}))});
  if(isColLay(c)){const L=layoutOf(c);return cones(L,placed(L))}
  if(isArr(c)){const L=layoutOf(c);return L==='line2'?marks('line2',['Left','Right']):L==='star8'?marks('star8',D8.map(k=>D[k].say)):marks('cross4',D4.map(k=>D[k].say))}
  if(n===2)return cones('line2',[T2.red,T2.blue]);
  if(n===4)return cones('sq4',SLOT.map(k=>T[k]));
  if(m==='number'&&c.numrule==='size')return marks('stack2',['High','Low']);
  if(m==='letter'&&c.letrule==='half')return marks('stack2',['N–Z','A–M']);
  if(m==='maths')return marks('line2',['Odd sum','Even sum']);
  if(m==='number')return marks('line2',['Odd','Even']);
  if(m==='letter')return marks('line2',['Vowel','Consonant']);
  return marks('line2',['Left','Right'])}
/* default distance: Edge drills 4 m (cones at the edge of vision), sequence 3 m, two-target and two-zone drills 2 m to each side,
   rule drills on 4 cones 2.5 m, everything else (colours, arrows, Stroop, HOLD) 3 m */
function defDist(c){if(c.periph)return 4;if(c.mode==='sequence')return 3;const G=setupGeo(c).G;
  if(G==='line2'||G==='stack2')return 2;if(needCones(c)===4&&['number','letter','mixed'].includes(c.mode))return 2.5;return 3}
/* saved and built drills keep cfg.dist; levels, library drills and tests keep db.setup[id].dist */
const ownCfg=d=>d.kind==='saved'||d.kind==='built';
function distOf(d,c){const v=ownCfg(d)?+d.cfg.dist:+((db.setup[d.id]||{}).dist);return v>0?clampD(v):defDist(c)}
function setupName(geo,p,i){if(p.mark)return p.mark;const nm=p.t?p.t.col:`Cone ${i+1} (not owned yet)`;return geo.G==='sq5'&&i===4?'Centre cone'+(p.t?' · '+nm:''):nm}
function setupSvg(geo,d){const P=geo.pts.map((p,i)=>({...p,i,x:p.u[0]*d,y:p.u[1]*d}));
  const xs=[0,...P.map(p=>p.x)],ys=[0,...P.map(p=>p.y)],x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const row=!!LAYOUTS[geo.G]&&!!LAYOUTS[geo.G].line,line=geo.G==='line2',W=340,px=48,pt=50,pb=line?74:row?40:44;
  const s=Math.min((W-2*px)/Math.max(x1-x0,.5),230/Math.max(y1-y0,.5)),H=Math.round((y1-y0)*s+pt+pb);
  const X=x=>W/2+(x-(x0+x1)/2)*s,Y=y=>pt+(y1-y)*s,f=v=>v.toFixed(1);
  /* cones shrink when they sit close together (long lines), and then show their number instead of the name */
  let gap=1e9;P.forEach(p=>P.forEach(q=>{if(p!==q)gap=Math.min(gap,Math.hypot(p.x-q.x,p.y-q.y)*s)}));const r=Math.max(10,Math.min(19,gap/2-2));
  const txt=(x,y,t,st)=>`<text x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central" style="${st}">${esc(t)}</text>`;
  const lab=(x,y,t)=>{const w=t.length*6.6+12;return `<rect x="${f(x-w/2)}" y="${f(y-9)}" width="${f(w)}" height="18" rx="9" style="fill:var(--card)"/>`+txt(x,y,t,'font:500 11px var(--mono);fill:var(--ink)')};
  const ln='fill:none;stroke:var(--mute);stroke-width:1.2';
  let h=`<path d="M${f(W/2-30)} 17 l4 -5 l4 5" style="${ln}"/>`+txt(W/2+4,14,'Front','font:500 11px var(--mono);fill:var(--mute)');
  if(row){h+=`<line x1="${f(X(0))}" y1="${f(Y(0))}" x2="${f(X(0))}" y2="${f(Y(d))}" style="${ln};stroke-dasharray:3 4;opacity:.8"/>`+lab(X(0),(Y(0)+Y(d))/2,fmtM(d));
    const yb=Y(d)+r+14;h+=`<path d="M${f(X(P[0].x))} ${f(yb-5)} v5 H${f(X(P[1].x))} v-5" style="${ln}"/>`+lab((X(P[0].x)+X(P[1].x))/2,yb+12,fmtM(d/2))}
  else{h+=P.map(p=>`<line x1="${f(X(0))}" y1="${f(Y(0))}" x2="${f(X(p.x))}" y2="${f(Y(p.y))}" style="${ln};stroke-dasharray:3 4;opacity:.8"/>`).join('');
    h+=P.map(p=>{let t=.58;const at=k=>[p.x*k,p.y*k];if(P.some(q=>q!==p&&Math.hypot(q.x-at(t)[0],q.y-at(t)[1])<.25*d))t=.75;const[lx,ly]=at(t);return lab(X(lx),Y(ly),fmtM(Math.hypot(p.x,p.y)))}).join('')}
  if(line){const yb=Y(0)+46;h+=`<path d="M${f(X(-d))} ${f(yb-5)} v5 H${f(X(d))} v-5" style="${ln}"/>`+lab(W/2,yb,fmtM(2*d)+' apart')}
  h+=P.map(p=>{const x=X(p.x),y=Y(p.y);
    if(p.mark){const w=Math.max(40,p.mark.length*6.6+18);return `<rect x="${f(x-w/2)}" y="${f(y-13)}" width="${f(w)}" height="26" rx="13" style="fill:var(--card2);stroke:var(--line)"/>`+txt(x,y,p.mark,'font:500 11px var(--font);fill:var(--ink)')}
    if(!p.t)return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" style="fill:none;stroke:var(--mute);stroke-dasharray:3 3"/>`+txt(x,y,String(p.i+1),'font:500 11px var(--mono);fill:var(--mute)');
    const nm=r<16?String(p.i+1):geo.G==='sq5'&&p.i===4?'Centre':p.t.col;
    return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" style="fill:${p.t.bg};stroke:${p.t.blk?'#f2f3f5':'var(--line)'};stroke-width:${p.t.blk?3:1}"/>`+txt(x,y,nm,`font:600 ${r<16?11:9.5}px var(--font);fill:${p.t.dark?'#1d1a08':'#fff'}`)}).join('');
  h+=`<g role="img" aria-label="You" transform="translate(${f(X(0)-18)} ${f(Y(0)-18)}) scale(1.125)" style="color:var(--ink)"><title>You</title>${YOU_IN}</g>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Top-down cone layout, front at the top">${h}</svg>`}
function putMap(el,g){const[c,h,ar]=mapHtml(g);el.className='map '+c;el.innerHTML=h;el.style.aspectRatio=ar?String(ar):''}
const dose=g=>g.test?`${g.sets} × ${g.reps} taps, ${g.rest} s rest`:`${g.sets} × ${g.work} s, ${g.rest} s rest`;
const totalSec=g=>g.test?(+g.ready+g.sets*g.reps*2.4+(g.sets-1)*g.rest):(+g.ready+g.sets*g.work+(g.sets-1)*g.rest);
const fmtT=s=>{s=Math.round(s);const m=Math.floor(s/60),r=s%60;return m?`${m} min${r?' '+r+' s':''}`:`${r} s`};
const canTest=g=>g.mode!=='sequence';
