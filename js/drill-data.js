/* "You": a top-down head and shoulders, nose to the front (top) */
const YOU_IN='<ellipse cx="16" cy="18.5" rx="13" ry="6.5" style="fill:currentColor;opacity:.45"/><circle cx="16" cy="16.5" r="6.5" style="fill:currentColor;stroke:var(--card);stroke-width:2"/><path d="M13.6 10.6 16 7.2l2.4 3.4z" style="fill:currentColor"/>';
const youEl=st=>`<span class="you" role="img" aria-label="You"${st?` style="${st}"`:''}><svg viewBox="0 0 32 32" aria-hidden="true">${YOU_IN}</svg></span>`;
const arrowSvgH=r=>`<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(${r} 50 50)"><path d="M50 8 L88 50 L64 50 L64 92 L36 92 L36 50 L12 50 Z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/></g></svg>`;
const arrowSvg=r=>`<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(${r} 50 50)"><path d="M50 8 L88 50 L64 50 L64 92 L36 92 L36 50 L12 50 Z" fill="currentColor"/></g></svg>`;
const T={red:{bg:'#FF7272',col:'Red',num:'1'},blue:{bg:'#489CC1',col:'Blue',num:'2'},green:{bg:'#21A87D',col:'Green',num:'3'},yellow:{bg:'#F2CD5C',col:'Yellow',num:'4',dark:true}};
/* T's keys are cone POSITIONS (front left, front right, back left, back right); the colour of each comes from "Your cones". */
const PAL={red:['Red','#FF7272'],orange:['Orange','#F59A4E'],yellow:['Yellow','#F2CD5C',1],green:['Green','#21A87D'],blue:['Blue','#489CC1'],purple:['Purple','#9479CC'],pink:['Pink','#EC8DC0'],white:['White','#E9EDF0',1],black:['Black','#2B2E34',0,1]};
const PRESETS=Object.keys(PAL);/* 9 presets; custom colours are added to PAL at load as c-<n> */
const SLOT=['red','blue','green','yellow'],POS=['Front left','Front right','Back left','Back right'];
const SIM=[['red','orange'],['red','pink'],['orange','yellow'],['blue','purple'],['purple','pink']],CVD=[['red','green'],['green','orange']];
const HOLD_BG='repeating-linear-gradient(135deg,#0b0c0e 0 40px,#454a52 40px 80px)';
const D={forward:{rot:0,say:'Up'},right:{rot:90,say:'Right'},back:{rot:180,say:'Down'},left:{rot:270,say:'Left'},
 fwdright:{rot:45,say:'Up right'},backright:{rot:135,say:'Down right'},backleft:{rot:225,say:'Down left'},fwdleft:{rot:315,say:'Up left'}};
const D4=['forward','right','back','left'],D8=['forward','fwdright','right','backright','back','backleft','left','fwdleft'];
/* LAYOUTS: one shared table. n cones, label, map aspect ratio, cone centres and the You marker in % of the map (front = top).
   Cone i of a layout is owned cone i (Your cones order); sq4 keeps today's order: front left, front right, back left, back right. */
const LAYOUTS={
 line2:{n:2,label:'2 · around',nb:[[0,1]],ar:1.6,pos:[[28,34],[72,34]],you:[50,74]},
 tri3:{n:3,label:'3 · around',nb:[[0,1],[0,2],[1,2]],ar:1.15,pos:[[50,15],[20,78],[80,78]],you:[50,54]},
 sq4:{n:4,label:'4 · around',nb:[[0,1],[0,2],[1,3],[2,3]],ar:1,pos:[[20,20],[80,20],[20,80],[80,80]],you:[50,50]},
 sq5:{n:5,label:'5 · around',nb:[[0,1],[0,2],[1,3],[2,3],[4,0],[4,1],[4,2],[4,3]],ar:1,pos:[[20,16],[80,16],[20,82],[80,82],[50,44]],you:[50,68]},
 hex6:{n:6,label:'6 · around',nb:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]],ar:1,pos:[[50,13],[82,31],[82,69],[50,87],[18,69],[18,31]],you:[50,50]},
 ring7:{n:7,label:'7 · around',nb:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0]],ar:1,pos:[0,1,2,3,4,5,6].map(i=>[50+38*Math.sin(i*2*Math.PI/7),50-38*Math.cos(i*2*Math.PI/7)].map(v=>+v.toFixed(1))),you:[50,50]},
 star8:{n:8,label:'8 · around',nb:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]],ar:1,pos:[[50,11],[78,22],[88,50],[78,78],[50,89],[22,78],[12,50],[22,22]],you:[50,50]}};
/* Line: N cones side by side in one row in front of you, You behind the middle */
for(let n=2;n<=8;n++){const st=Math.min(22,76/(n-1));LAYOUTS['row'+n]={n,label:n+' · line',line:1,cw:Math.min(23,st-1.5),nb:[...Array(n-1)].map((_,i)=>[i,i+1]),ar:1.9,
  pos:[...Array(n)].map((_,i)=>[+(50+(i-(n-1)/2)*st).toFixed(1),30]),you:[50,80]}}
/* a layout = a count and a shape. Around: 2 left/right, 3 triangle, 4 square, 5 square + centre, 6 hexagon, 7 ring, 8 star */
const AROUND={2:'line2',3:'tri3',4:'sq4',5:'sq5',6:'hex6',7:'ring7',8:'star8'};
const keyFor=(n,sh)=>sh==='line'?'row'+n:AROUND[n],shapeOfKey=k=>LAYOUTS[k]&&LAYOUTS[k].line?'line':'around',conesFor=k=>LAYOUTS[k].n===2?'2':'4';
const ARROW_LAYS=['line2','sq4','star8'];
/* a layout is chosen only where the call is "go to that colour" or an arrow direction, on cones; never for Edge drills or tap tests */
/* sequence drills are all colours (on cones, like a colour drill) or all arrows (directions, no cones): cfg.seqkind */
const seqKind=g=>g.seqkind==='arrow'?'arrow':'colour',isArr=g=>g.mode==='arrow'||(g.mode==='sequence'&&seqKind(g)==='arrow'),
  isColLay=g=>g.mode==='colour'||(g.mode==='sequence'&&seqKind(g)==='colour');
const layoutAllowed=g=>isColLay(g)&&!g.periph&&!g.test;
/* arrows need no cones and no distance: just 2, 4 or 8 directions (cfg.dirs; 2 only for two-direction drills, which keep cones '2') */
const dirsOf=g=>[2,4,8].includes(+g.dirs)?+g.dirs:g.cones==='2'?2:4,DIRLAY={2:'line2',4:'sq4',8:'star8'};
const layoutOptions=g=>g.mode==='arrow'?ARROW_LAYS:Object.keys(LAYOUTS);
/* default count = how many cones he owns; default shape Around (cfg.shape 'line' = Line). Arrows: Around only, 8 owned = 8 directions, else 4.
   Two-target drills (cones '2') default to 2. A drill keeps an explicit cfg.layout he picked; without one it follows the default. */
const layoutAuto=g=>{const n=g.cones==='2'?2:g.mode==='arrow'?(db.cones.length>=8?8:4):Math.min(8,Math.max(2,db.cones.length));return keyFor(n,g.mode!=='arrow'&&g.shape==='line'?'line':'around')};
const layoutFits=k=>LAYOUTS[k].n<=db.cones.length;
/* counts the control offers: colour drills only counts that fit the owned cones; arrows use zones, so 2, 4 and 8 */
const countChoices=g=>g.mode==='arrow'?[2,4,8]:[2,3,4,5,6,7,8].filter(n=>n<=db.cones.length);
const layoutOf=g=>isArr(g)?DIRLAY[dirsOf(g)]:layoutAllowed(g)?(g.layout&&layoutOptions(g).includes(g.layout)?g.layout:layoutAuto(g)):(g.cones==='2'?'line2':'sq4');
/* how many owned cones a drill needs on the ground (tap tests need none; arrows and side/front-back rules use zones, not cones) */
function needCones(g){const m=g.mode;if(g.test)return 0;
  if(m==='colour')return LAYOUTS[layoutOf(g)].n;
  if(m==='number')return g.numrule==='both'||g.numrule==='cones'?4:0;
  if(m==='letter')return g.letrule==='both'?4:0;
  if(m==='mixed')return g.cones==='2'&&!['both','cones'].includes(g.numrule)&&g.letrule!=='both'?2:4;
  if(m==='sequence')return isArr(g)?0:LAYOUTS[layoutOf(g)].n;
  if(m==='multi')return g.cones==='2'?2:4;
  return 0}
/* sequence timing by length: 2 and 3 keep the old library values; 4 and 5 get a longer set so there is time to do the moves */
const SEQT={2:{work:15,rest:60,gmin:1.2,gmax:1.8},3:{work:20,rest:45,gmin:1.0,gmax:1.5},4:{work:28,rest:45,gmin:1.2,gmax:1.8},5:{work:35,rest:50,gmin:1.2,gmax:1.8}};
const seqLen=g=>Math.min(5,Math.max(2,Math.round(+g.seqlen||2)));
const seqWork=g=>g.mode==='sequence'&&!g.test?{...g,seqlen:String(seqLen(g)),work:Math.max(+g.work||0,seqLen(g)>=4?SEQT[seqLen(g)].work:0)}:g;
const BASE={mode:'colour',sets:6,work:15,rest:60,ready:5,gmin:2.2,gmax:3.2,opp:'0',cones:'4',numrule:'parity',numrange:'20',letrule:'vowel',seqlen:'2',rulemode:'set',nogo:false,stroop:false,periph:false,test:false,reps:10};
const LEVELS=[
 {name:'Colours',adds:'Pure reaction: see it, go. The baseline.',s:{mode:'colour'}},
 {name:'Arrows',adds:'Reacting in a direction, like stepping off a line.',s:{mode:'arrow',gmin:2.0,gmax:3.0}},
 {name:'Numbers: odd left, even right (1–20)',adds:'Deciding before you move.',s:{mode:'number',numrule:'parity',numrange:'20',work:20,rest:50,gmin:2.2,gmax:3.0}},
 {name:'Letters: vowel left, consonant right + Opposite',adds:'A new rule, plus overriding your first instinct.',s:{mode:'letter',letrule:'vowel',opp:'0.25',work:20,rest:50,gmin:2.0,gmax:2.8}},
 {name:'Numbers 4-cone rule (1–99) + Peripheral',adds:'Combining two facts into one cone; picking up the call at the edge of vision.',s:{mode:'number',numrule:'both',numrange:'99',periph:true,work:20,rest:50,gmin:2.4,gmax:3.2}},
 {name:'Mixed cues + No-go',adds:'Working out what kind of cue it is, and holding still on HOLD.',s:{mode:'mixed',nogo:true,work:20,rest:50,gmin:1.8,gmax:2.6}},
 {name:'Stroop colours + Opposite',adds:'Ignoring a misleading word, then sometimes reversing it.',s:{mode:'colour',stroop:true,opp:'0.25',work:20,rest:45,gmin:1.6,gmax:2.4}},
 {name:'Maths (sum odd/even) + No-go',adds:'Hard thinking right before a quick move.',s:{mode:'maths',nogo:true,work:20,rest:45,gmin:2.6,gmax:3.4}},
 {name:'Sequence memory: 3 cues',adds:'Holding a plan of three moves while moving.',s:{mode:'sequence',seqkind:'colour',seqlen:'3',work:20,rest:45,gmin:1.0,gmax:1.5}},
 {name:'Follow the rule, switching mid-set + Opposite + No-go + Peripheral',adds:'Everything at once, fast. The top of the ladder.',s:{mode:'multi',rulemode:'call',opp:'0.25',nogo:true,periph:true,work:20,rest:40,gmin:1.4,gmax:2.0}}];
const LIB=[
 {g:'Reaction',why:'See it, go.',items:[
  {id:'l-col',name:'Colours',alias:'two colours 2 colours two cones 2 cones',s:{mode:'colour'}},
  {id:'l-arr',name:'Arrows',s:{mode:'arrow',gmin:2.0,gmax:3.0}}]},
 {g:'Decision',why:'Work out where before you move.',items:[
  {id:'l-odd',name:'Odd / even',s:{mode:'number',numrule:'parity',numrange:'20',work:20,rest:50}},
  {id:'l-hilo',name:'High / low',s:{mode:'number',numrule:'size',numrange:'20',work:20,rest:50}},
  {id:'l-vow',name:'Vowels',s:{mode:'letter',letrule:'vowel',work:20,rest:50}},
  {id:'l-n4',name:'Odd/even + High/low',alias:'four cones 4 cones quadrants',s:{mode:'number',numrule:'both',numrange:'99',work:20,rest:50,gmin:2.4,gmax:3.2}},
  {id:'l-math',name:'Maths',s:{mode:'maths',work:20,rest:45,gmin:2.6,gmax:3.4}}]},
 {g:'Inhibition',why:'Hold back, or override your first instinct.',items:[
  {id:'l-nogo',name:'Hold',s:{mode:'colour',nogo:true}},
  {id:'l-stroop',name:'Stroop',s:{mode:'colour',stroop:true,work:20,rest:45,gmin:1.8,gmax:2.6}},
  {id:'l-opp',name:'Opposite',s:{mode:'arrow',opp:'0.5',gmin:1.8,gmax:2.6}}]},
 {g:'Memory',why:'Hold a plan while you move.',items:[
  {id:'l-memcol',name:'Colours',alias:'sequence memory sequence of 2 sequence of 3',s:{mode:'sequence',seqkind:'colour',seqlen:'2',gmin:1.2,gmax:1.8}},
  {id:'l-memarr',name:'Arrows',alias:'sequence memory sequence of 2 sequence of 3',s:{mode:'sequence',seqkind:'arrow',seqlen:'2',gmin:1.2,gmax:1.8}}]},
 {g:'Vision',why:'Pick up the cue at the edge of your view.',items:[
  {id:'l-per',name:'Edge colours',s:{mode:'colour',periph:true}},
  {id:'l-perarr',name:'Edge arrows',s:{mode:'arrow',periph:true}}]},
 {g:'Combined',why:'Several rules at once.',items:[
  {id:'l-mix',name:'Mixed cues',alias:'mixed',s:{mode:'mixed',work:20,rest:50,gmin:2.0,gmax:2.8}},
  {id:'l-multi',name:'Follow the rule',alias:'colour or arrow multi',s:{mode:'multi',rulemode:'set',work:20,rest:45,gmin:1.8,gmax:2.6}}]}];
const TESTS=[
 {id:'t-react',name:'Reaction',line:'Colours. 2 sets of 12 taps.',s:{mode:'colour',test:true,sets:2,reps:12,rest:20,ready:3}},
 {id:'t-decide',name:'Decision',line:'Odd left, even right. 2 × 12.',s:{mode:'number',numrule:'parity',numrange:'20',test:true,sets:2,reps:12,rest:20,ready:3}},
 {id:'t-hold',name:'Hold',line:'Tap fast, but never on HOLD.',s:{mode:'colour',nogo:true,test:true,sets:2,reps:12,rest:20,ready:3}}];
const MODES={colour:['Colours','A colour: go to that cone.'],arrow:['Arrows','Up, down, left or right.'],number:['Numbers','Random numbers with a rule.'],letter:['Letters','Random letters with a rule.'],
 maths:['Maths','A sum: odd answer left, even right.'],sequence:['Sequence','2–5 colours or arrows, then GO in order.'],mixed:['Mixed cues','Colours, numbers, arrows, letters.'],multi:['Follow the rule','Arrow on a colour; a rule says which counts.']};
/* list icon = the cue type (base glyph) + a small group badge: Memory (sequence dots), Inhibition (stop slash), Vision (dot in a ring).
   The badge is read from the drill itself (sequence; opposite, HOLD or Stroop; edge), so library, saved and built drills all follow one rule; tests pass bare=true. */
function iconGlyph(c){const m=c.mode==='sequence'?(c.seqkind==='arrow'?'arrow':'colour'):c.mode,sq=()=>`<span class="ic4">${SLOT.map(k=>`<i style="background:${T[k].bg}"></i>`).join('')}</span>`;
  if(c.stroop&&m==='colour')return['stroop',`<span class="icw" style="color:${T.blue.blk?'#f2f3f5':T.blue.bg}">${esc(T.red.col.slice(0,6))}</span>`];
  if(c.nogo&&m==='colour')return['hold','<span class="ich"></span>'];
  if(m==='colour')return['colour',sq()];
  if(m==='arrow')return['arrow',arrowSvg(90)];
  /* Decision glyphs show the rule's shape: a | split = left/right, a stacked pair = front/back, a 2×2 = quadrants */
  const lr=(a,b)=>`<span class="icd lr"><i>${a}</i><b></b><i>${b}</i></span>`,fb=(a,b)=>`<span class="icd fb"><i>${a}</i><b></b><i>${b}</i></span>`,q4=x=>`<span class="icd q4">${x.map(v=>`<i>${v}</i>`).join('')}</span>`;
  if(m==='number')return c.numrule==='parity'?['parity',lr(1,2)]:c.numrule==='size'?['size',fb(9,1)]:c.numrule==='both'?['quad',q4([3,8,1,6])]:['number','7'];
  if(m==='letter')return c.letrule==='vowel'?['vowel',lr('A','B')]:c.letrule==='half'?['half',fb('N','A')]:c.letrule==='both'?['lquad',q4(['A','B','O','T'])]:['letter','A'];
  if(m==='maths')return['maths','<span class="icp">+</span>'];
  if(m==='mixed')return['mixed',`<span class="icm"><i style="background:${T.red.bg}"></i><i>${arrowSvg(90)}</i><i>7</i><i>E</i></span>`];
  if(m==='multi')return['multi',`<span class="ict" style="background:${T.red.bg};color:${T.red.dark?'#1d1a08':'#fff'}">${arrowSvg(0)}</span>`];
  return['',''];}
const iconBadge=c=>c.mode==='sequence'?'seq':(+c.opp>0||c.nogo||c.stroop)?'inh':c.periph?'vis':['number','letter','maths'].includes(c.mode)?'dec':'';
const BADGE={seq:'<svg viewBox="0 0 12 12"><circle cx="2.5" cy="6" r="1.4"/><circle cx="6" cy="6" r="1.4"/><circle cx="9.5" cy="6" r="1.4"/></svg>',
  inh:'<svg viewBox="0 0 12 12"><path d="M3 9 L9 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>',
  dec:'<svg viewBox="0 0 12 12"><path d="M6 10.5 V6.5 M6 6.5 L2.8 2 M6 6.5 L9.2 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
  vis:'<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="6" cy="6" r="1.5"/></svg>'};
function icon(g,bare){const c=typeof g==='string'?{...BASE,mode:g}:{...BASE,...g},[k,h]=iconGlyph(c),b=bare?'':iconBadge(c);
  return `<span class="ic" aria-hidden="true" data-glyph="${k}" data-badge="${b}">${h}${b?`<span class="icb">${BADGE[b]}</span>`:''}</span>`}
