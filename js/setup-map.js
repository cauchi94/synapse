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
function setupGeo(c){const m=c.mode,n=needCones(c);if(m==='limbs')return{G:'line2',pts:[]};/* on the spot */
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
function defDist(c){if(c.periph)return 4;if(c.mode==='sequence')return 3;if(hasBurst(c))return 2.5;const G=setupGeo(c).G;
  if(G==='line2'||G==='stack2')return 2;if(needCones(c)===4&&['number','letter','mixed'].includes(c.mode))return 2.5;return 3}
/* saved and built drills keep cfg.dist; levels, library drills and tests keep db.setup[id].dist */
const ownCfg=d=>d.kind==='saved'||d.kind==='built'||d.kind==='timer';
function distOf(d,c){if(c.slow)return .5;const v=ownCfg(d)?+d.cfg.dist:+((db.setup[d.id]||{}).dist);return v>0?clampD(v):defDist(c)}
const totalSec=g=>g.mode==='timer'?timerSec(g):g.test?(+g.ready+g.sets*g.reps*2.4+(g.sets-1)*g.rest):(+g.ready+g.sets*g.work+(g.sets-1)*g.rest);
/* a tap on the phone cannot shuffle, do a burpee, touch a foot or turn back half way */
const canTest=g=>!g.slow&&g.mode!=='sequence'&&g.mode!=='timer'&&g.mode!=='limbs'&&g.mode!=='nback'&&!hasBurst(g)&&!hasMoves(g)&&!hasFlip(g)&&!hasEx(g);
/* short time for links and rows: whole minutes */
const mins=s=>Math.max(1,Math.round(s/60))+' min';
