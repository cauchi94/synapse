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
/* the court from above, front at the top. mid = what stands in the middle; dist draws the line to the cone that is measured */
const DEG=v=>arrowSvg(v),MARK={Up:0,Right:90,Down:180,Left:270,'Up right':45,'Down right':135,'Down left':225,'Up left':315};
function courtHtml(geo,mid,dist){const P=geo.pts,row=!!(LAYOUTS[geo.G]&&LAYOUTS[geo.G].line),n=P.length,mx=row?50/n:16,my=15;
  const ax=Math.max(.01,...P.map(p=>Math.abs(p.u[0]))),ay=Math.max(.01,...P.map(p=>Math.abs(p.u[1])));
  const at=p=>[50+p.u[0]/ax*(50-mx),50-p.u[1]/ay*(50-my)],f=v=>v.toFixed(1)+'%';
  const far=dist?P.reduce((a,p)=>p.u[1]-Math.abs(p.u[0]-.7)>a.u[1]-Math.abs(a.u[0]-.7)?p:a):null,[fx,fy]=far?at(far):[];
  return(far?`<svg class="dist" aria-hidden="true"><line x1="50%" y1="50%" x2="${f(row?50:fx)}" y2="${f(fy)}"/></svg>`:'')+P.map(p=>{const[x,y]=at(p),s=`left:${f(x)};top:${f(y)}`+(row&&n>4?`;--cs:${Math.floor(88/n)*3}px`:'');
    if(p.mark)return`<span class="mk" style="${s}">${p.mark in MARK&&geo.arrows?DEG(MARK[p.mark]):esc(p.mark)}</span>`;
    return p.t?`<span class="cn" style="${s};background:${p.t.bg}" role="img" aria-label="${esc(p.t.col)}"></span>`:`<span class="cn miss" style="${s}" role="img" aria-label="No cone yet">?</span>`}).join('')+mid}
const YOU='<span class="mid you" role="img" aria-label="You"></span>';
function putCourt(el,c,mid=YOU,dist){const g=setupGeo(c);g.arrows=isArr(c);el.classList.toggle('inrow',!!(LAYOUTS[g.G]&&LAYOUTS[g.G].line));el.classList.toggle('many',g.pts.length>5);el.innerHTML=courtHtml(g,mid,dist)}
const totalSec=g=>g.test?(+g.ready+g.sets*g.reps*2.4+(g.sets-1)*g.rest):(+g.ready+g.sets*g.work+(g.sets-1)*g.rest);
const canTest=g=>g.mode!=='sequence';
/* short time for links and rows: whole minutes */
const mins=s=>Math.max(1,Math.round(s/60))+' min';
