const arrowSvgH=r=>`<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(${r} 50 50)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M10 50L50 10 90 50M50 90V48" stroke="currentColor" stroke-width="20"/><path d="M10 50L50 10 90 50M50 90V48" stroke="var(--sb,var(--rb))" stroke-width="11"/></g></svg>`;
const arrowSvg=r=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path transform="rotate(${r} 50 50)" d="M10 50L50 10 90 50M50 90V48" fill="none" stroke="currentColor" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const T={red:{num:'1'},blue:{num:'2'},green:{num:'3'},yellow:{num:'4'}};/* colours are filled in by applyCones */
/* T's keys are cone POSITIONS (front left, front right, back left, back right); the colour of each comes from "Your cones". */
const PAL={red:['Red','#E02B26'],orange:['Orange','#F57C00'],yellow:['Yellow','#FFC700',1],green:['Green','#0B7F4A'],blue:['Blue','#1D5BD1'],purple:['Purple','#7B3FC4'],pink:['Pink','#EC5FA8'],white:['White','#F4F4F2',1],black:['Black','#1F1F1F',0,1]};
const PRESETS=Object.keys(PAL);/* 9 presets; custom colours are added to PAL at load as c-<n> */
const SLOT=['red','blue','green','yellow'],POS=['Front left','Front right','Back left','Back right'];
const SIM=[['red','orange'],['red','pink'],['orange','yellow'],['blue','purple'],['purple','pink']],CVD=[['red','green'],['green','orange']];
const HOLD_BG='hold';/* not a colour: the page turns to its opposite, inside a closed frame */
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
  isColLay=g=>g.mode==='colour'||g.mode==='nback'||(g.mode==='sequence'&&seqKind(g)==='colour');
const layoutAllowed=g=>isColLay(g)&&!g.periph&&!g.test;
/* arrows need no cones and no distance: just 2, 4 or 8 directions (cfg.dirs; 2 only for two-direction drills, which keep cones '2') */
const dirsOf=g=>[2,4,8].includes(+g.dirs)?+g.dirs:g.cones==='2'?2:4,DIRLAY={2:'line2',4:'sq4',8:'star8'};
/* two cones would give Two back away: with so few, the cue two ago is nearly always the one you see */
const minCones=g=>g.mode==='nback'?3:2;
const layoutOptions=g=>g.mode==='arrow'?ARROW_LAYS:Object.keys(LAYOUTS).filter(k=>LAYOUTS[k].n>=minCones(g));
/* default count = how many cones he owns; default shape Around (cfg.shape 'line' = Line). Arrows: Around only, 8 owned = 8 directions, else 4.
   Two-target drills (cones '2') default to 2. A drill keeps an explicit cfg.layout he picked; without one it follows the default. */
const layoutAuto=g=>{const n=g.mode!=='nback'&&g.cones==='2'?2:g.mode==='arrow'?(db.cones.length>=8?8:4):Math.min(8,Math.max(minCones(g),db.cones.length));return keyFor(n,g.mode!=='arrow'&&g.shape==='line'?'line':'around')};
/* counts the control offers: colour drills only counts that fit the owned cones; arrows use zones, so 2, 4 and 8 */
const layoutOf=g=>isArr(g)?DIRLAY[dirsOf(g)]:layoutAllowed(g)?(g.layout&&layoutOptions(g).includes(g.layout)?g.layout:layoutAuto(g)):(g.cones==='2'?'line2':'sq4');
/* how many owned cones a drill needs on the ground (tap tests need none; arrows and side/front-back rules use zones, not cones) */
function needCones(g){const m=g.mode;if(g.test)return 0;
  if(m==='colour'||m==='nback')return LAYOUTS[layoutOf(g)].n;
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
const BASE={mode:'colour',sets:6,work:15,rest:60,ready:5,gmin:2.2,gmax:3.2,opp:'0',cones:'4',numrule:'parity',numrange:'20',letrule:'vowel',seqlen:'2',rulemode:'set',nogo:false,stroop:false,periph:false,moves:false,flip:false,burst:false,ex:'',test:false,reps:10};
/* four extras on top of a cue, each only where it makes sense:
   moves = the call adds how to get there; flip = half the time a second cue sends you elsewhere on the way; ex = an exercise until the cue comes;
   burst = First step: explode on the cue, come back by yourself, and the next cue can come any moment. It sets its own pace, so it goes with none of the others */
const MOVES={sprint:['Sprint','sprint'],shuffle:['Shuffle','shuffle'],back:['Backpedal','backpedal'],hop:['Hop','hop'],floor:['Touch floor','touch the floor']};
const EX={burpee:['Burpees','Burpee'],squat:['Squats','Squat'],knees:['High knees','High knees'],mix:['Mixed','']};
const EXT={sets:5,work:40,rest:60,gmin:5,gmax:9};/* with an exercise, the gap is the exercise: it needs longer sets */
const BURST={sets:5,work:30,rest:60,gmin:3,gmax:5.5};/* from one cue to the next: time to burst and come back, and wide, so the next one cannot be guessed */
const goTo=g=>g.mode==='colour'||g.mode==='arrow',hasBurst=g=>!!g.burst&&goTo(g)&&!g.periph,hasMoves=g=>!!g.moves&&goTo(g)&&!g.periph&&!hasBurst(g),hasFlip=g=>!!g.flip&&goTo(g)&&!hasBurst(g),
  hasEx=g=>!!EX[g.ex]&&g.mode!=='sequence'&&g.mode!=='nback'&&!hasBurst(g);
/* drills without cones and without a distance */
const noCones=g=>isArr(g)||g.mode==='limbs';
/* Hands and feet: your own body seen from behind, two hands above two feet. The two that are called are solid, the others faint; outlined = opposite. */
const HAND='M216,104v48a88,88,0,0,1-176,0V64a16,16,0,0,1,32,0v56a8,8,0,0,0,16,0V32a16,16,0,0,1,32,0v80a8,8,0,0,0,16,0V48a16,16,0,0,1,32,0v80.67A48.08,48.08,0,0,0,128,176a8,8,0,0,0,16,0,32,32,0,0,1,32-32,8,8,0,0,0,8-8V104a16,16,0,0,1,32,0Z',
  FOOT='M104,160h-56a8,8,0,0,0-8,8v12A36,36,0,0,0,112,180V168A8,8,0,0,0,104,160ZM76,16C64.36,16,53.07,26.31,44.2,45c-13.93,29.38-18.56,73,.29,96a8,8,0,0,0,6.2,2.93h50.55a8,8,0,0,0,6.2-2.93c18.85-23,14.22-66.65.29-96C98.85,26.31,87.57,16,76,16Z';
/* an arrow that shoots off */
const burstSvg='<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M36 50H88M58 20l30 30-30 30" fill="none" stroke="currentColor" stroke-width="14"/><path d="M10 50h14M22 27h18M22 73h18" fill="none" stroke="currentColor" stroke-width="8" opacity=".45"/></svg>';
const limbSvg=(h,f,hollow)=>{const one=(d,cx,cy,x,y,k,flip,on)=>`<path d="${d}" transform="translate(${x} ${y}) scale(${flip?-k:k} ${k}) translate(${-cx} ${-cy})"${on?hollow?` fill="none" stroke="currentColor" stroke-width="${(3/k).toFixed(1)}"`:'':' opacity=".16"'}/>`;
  return`<svg class="limbs" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">${one(HAND,128,128,25,24,.2,0,h==='L')+one(HAND,128,128,75,24,.2,1,h==='R')+one(FOOT,76,116,25,76,.23,0,f==='L')+one(FOOT,76,116,75,76,.23,1,f==='R')}</svg>`};
const BACK={work:30,rest:45,gmin:3,gmax:4};/* Two back: the first two cues of a set are only watched, so sets are longer */
/* steady drills: see steady.js */
const SLOW={slow:true,cones:'2',sets:3,work:60,rest:60,ready:10,step:4};
const LEVELS=[
 {name:'Colours',adds:'Pure reaction: see it, go. The baseline.',s:{mode:'colour'}},
 {name:'Arrows',adds:'Reacting in a direction, like stepping off a line.',s:{mode:'arrow',gmin:2.0,gmax:3.0}},
 {name:'Odd or even',adds:'Deciding before you move.',s:{mode:'number',numrule:'parity',numrange:'20',work:20,rest:50,gmin:2.2,gmax:3.0}},
 {name:'Opposite vowels',adds:'A new rule, plus overriding your first instinct.',s:{mode:'letter',letrule:'vowel',opp:'0.25',work:20,rest:50,gmin:2.0,gmax:2.8}},
 {name:'Edge, four cones',adds:'Combining two facts into one cone; picking up the call at the edge of vision.',s:{mode:'number',numrule:'both',numrange:'99',periph:true,work:20,rest:50,gmin:2.4,gmax:3.2}},
 {name:'Mixed, with HOLD',adds:'Working out what kind of cue it is, and holding still on HOLD.',s:{mode:'mixed',nogo:true,work:20,rest:50,gmin:1.8,gmax:2.6}},
 {name:'Misleading words',adds:'Ignoring a misleading word, then sometimes reversing it.',s:{mode:'colour',stroop:true,opp:'0.25',work:20,rest:45,gmin:1.6,gmax:2.4}},
 {name:'Maths, with HOLD',adds:'Hard thinking right before a quick move.',s:{mode:'maths',nogo:true,work:20,rest:45,gmin:2.6,gmax:3.4}},
 {name:'Remember three',adds:'Holding a plan of three moves while moving.',s:{mode:'sequence',seqkind:'colour',seqlen:'3',work:20,rest:45,gmin:1.0,gmax:1.5}},
 {name:'All at once',adds:'Everything at once, fast. The top of the ladder.',s:{mode:'multi',rulemode:'call',opp:'0.25',nogo:true,periph:true,work:20,rest:40,gmin:1.4,gmax:2.0}}];
const LIB=[
 {g:'Reaction',why:'See it, go.',items:[
  {id:'l-col',name:'Colours',alias:'two colours 2 colours two cones 2 cones',s:{mode:'colour'}},
  {id:'l-arr',name:'Arrows',s:{mode:'arrow',gmin:2.0,gmax:3.0}},
  {id:'l-first',name:'First step',alias:'explosive burst sprint start acceleration quick no cones',s:{mode:'arrow',burst:true,...BURST}},
  {id:'l-limbs',name:'Hands and feet',alias:'left hand right foot taps toe touch no cones no space indoors',s:{mode:'limbs',work:30,rest:30,gmin:3,gmax:4}}]},
 {g:'On the move',why:'Decide on your feet, when you are already moving or tired.',items:[
  {id:'l-move',name:'Move calls',alias:'shuffle sprint backpedal hop touch the floor footwork',s:{mode:'colour',moves:true,work:20,gmin:3,gmax:4}},
  {id:'l-ex',name:'Work, then react',alias:'burpees squats high knees tired fatigue conditioning',s:{mode:'colour',ex:'burpee',...EXT}},
  {id:'l-flip',name:'Change of mind',alias:'switch second cue change direction',s:{mode:'colour',flip:true,work:20,gmin:3,gmax:4}}]},
 {g:'Decision',why:'Work out where before you move.',items:[
  {id:'l-odd',name:'Odd / even',s:{mode:'number',numrule:'parity',numrange:'20',work:20,rest:50}},
  {id:'l-hilo',name:'High / low',s:{mode:'number',numrule:'size',numrange:'20',work:20,rest:50}},
  {id:'l-vow',name:'Vowels',s:{mode:'letter',letrule:'vowel',work:20,rest:50}},
  {id:'l-n4',name:'Four cones',alias:'odd/even high/low four cones 4 cones quadrants',s:{mode:'number',numrule:'both',numrange:'99',work:20,rest:50,gmin:2.4,gmax:3.2}},
  {id:'l-math',name:'Maths',s:{mode:'maths',work:20,rest:45,gmin:2.6,gmax:3.4}}]},
 {g:'Self-control',why:'Hold back, or override your first instinct.',items:[
  {id:'l-nogo',name:'Hold',s:{mode:'colour',nogo:true}},
  {id:'l-stroop',name:'Misleading words',alias:'stroop',s:{mode:'colour',stroop:true,work:20,rest:45,gmin:1.8,gmax:2.6}},
  {id:'l-opp',name:'Opposite',s:{mode:'arrow',opp:'0.5',gmin:1.8,gmax:2.6}}]},
 {g:'Memory',why:'Hold a plan while you move.',items:[
  {id:'l-memcol',name:'Colours',alias:'sequence memory sequence of 2 sequence of 3',s:{mode:'sequence',seqkind:'colour',seqlen:'2',gmin:1.2,gmax:1.8}},
  {id:'l-memarr',name:'Arrows',alias:'sequence memory sequence of 2 sequence of 3',s:{mode:'sequence',seqkind:'arrow',seqlen:'2',gmin:1.2,gmax:1.8}},
  {id:'l-back',name:'Two back',alias:'n-back 2 back two cues ago working memory',s:{mode:'nback',...BACK}}]},
 {g:'Vision',why:'Pick up the cue at the edge of your view.',items:[
  {id:'l-per',name:'Edge colours',s:{mode:'colour',periph:true}},
  {id:'l-perarr',name:'Edge arrows',s:{mode:'arrow',periph:true}}]},
 {g:'Combined',why:'Several rules at once.',items:[
  {id:'l-mix',name:'Mixed cues',alias:'mixed',s:{mode:'mixed',work:20,rest:50,gmin:2.0,gmax:2.8}},
  {id:'l-multi',name:'Follow the rule',alias:'colour or arrow multi',s:{mode:'multi',rulemode:'set',work:20,rest:45,gmin:1.8,gmax:2.6}}]},
 {g:'Steady',slow:true,why:'Slow calls, standing or sitting.',items:[
  {id:'l-side',name:'Left or right',alias:'steady slow older adults seniors balance seated sitting chair side steps',s:{...SLOW,mode:'colour',layout:'line2'}},
  {id:'l-stay',name:'Step and hold',alias:'steady slow older adults seniors balance seated sitting chair',s:{...SLOW,mode:'colour',layout:'line2',stay:5}},
  {id:'l-march',name:'Seated march',alias:'steady slow older adults seniors sitting chair knees',s:{...SLOW,mode:'arrow',dirs:2,sit:true}}]}];
const TESTS=[
 {id:'t-react',name:'Reaction',line:'Tap the colour you see',s:{mode:'colour',test:true,sets:2,reps:12,rest:20,ready:3}},
 {id:'t-decide',name:'Decision',line:'Odd left, even right',s:{mode:'number',numrule:'parity',numrange:'20',test:true,sets:2,reps:12,rest:20,ready:3}},
 {id:'t-hold',name:'Hold',line:'Tap fast, but never on HOLD',s:{mode:'colour',nogo:true,test:true,sets:2,reps:12,rest:20,ready:3}}];
const MODES={colour:'Colours',arrow:'Arrows',number:'Numbers',letter:'Letters',maths:'Maths',sequence:'Sequence',limbs:'Hands and feet',nback:'Two back',mixed:'Mixed cues',multi:'Follow the rule'};
