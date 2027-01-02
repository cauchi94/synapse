/* ---------- storage ---------- */
const KEY='reactionApp';
let db;try{db=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){db=null}
if(!db||typeof db!=='object'){db={level:1,saved:[],hist:[],voice:true,beep:true};
  try{const old=JSON.parse(localStorage.getItem('coneCaller')||'{}');if(+old.level>=1&&+old.level<=10)db.level=+old.level;if(old.voice===false)db.voice=false;if(old.beep===false)db.beep=false}catch(e){}}
db.saved=db.saved||[];db.hist=db.hist||[];db.level=Math.min(10,Math.max(1,+db.level||1));
/* db.setup[drill id] = {layout?, dist?} for built-in levels, library drills and tests (saved drills keep theirs in cfg);
   db.setupSeen[drill id] = 1 once its Set up page was opened. Old saves have neither. */
const isObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
if(!isObj(db.setup))db.setup={};if(!isObj(db.setupSeen))db.setupSeen={};
/* migrations: the two-rows layout became Around 6; "Two colours" became Colours at 2 cones */
{const fixL=o=>{if(o&&o.layout==='rows6')o.layout='hex6'};db.saved.forEach(x=>x&&fixL(x.cfg));Object.values(db.setup).forEach(fixL);delete db.setup['l-col2'];
  const two=n=>typeof n==='string'&&/^Two colours/.test(n)?n.replace(/^Two colours/,'Colours · 2 cones'):n;
  db.saved.forEach(x=>{if(!x||!x.cfg)return;x.name=two(x.name);const c=x.cfg;if((c.mode||'colour')==='colour'&&c.cones==='2'&&!c.layout&&!c.periph&&!c.test)c.layout='line2'});
  db.hist.forEach(e=>{if(e)e.name=two(e.name)});
  /* Memory: Sequence of 2 / 3 became Memory · Colours with that length; old sequences were colours */
  db.saved.forEach(x=>{const c=x&&x.cfg;if(c&&c.mode==='sequence'&&!c.seqkind)c.seqkind='colour'});
  if(!db.setup['l-memcol']){const o=db.setup['l-seq3']?['l-seq3','3']:db.setup['l-seq2']?['l-seq2','2']:null;if(o)db.setup['l-memcol']={...db.setup[o[0]],seqlen:o[1]}}
  delete db.setup['l-seq2'];delete db.setup['l-seq3'];if(db.setupSeen['l-seq2']||db.setupSeen['l-seq3'])db.setupSeen['l-memcol']=1;delete db.setupSeen['l-seq2'];delete db.setupSeen['l-seq3'];
  /* arrows lost their cone layout: star8 = 8 directions, a two-direction drill (cones '2') = 2, anything else 4 */
  db.saved.forEach(x=>{const c=x&&x.cfg;if(!c||c.mode!=='arrow'||[2,4,8].includes(+c.dirs))return;c.dirs=c.layout==='star8'?8:c.cones==='2'?2:4;c.cones=c.dirs===2?'2':'4';delete c.layout;delete c.shape})}
const FLASHES=['0.2','0.35','0.5','0.75','stay'];
function flashKey(){const v=db.flash==='stay'?'stay':String(+db.flash);return FLASHES.includes(v)?v:'0.35'}
function flashMs(){const k=flashKey();return k==='stay'?0:Math.round(+k*1000)}
/* drill renames: history keeps the name it was saved with, the screen shows today's. Levels are named by their number. */
const OLDN=[[/^Colour or arrow/,'Follow the rule'],[/^Mixed(?! cues)/,'Mixed cues'],[/^Multi, switching/,'Follow the rule, switching'],[/^Odd\/even \+ High\/low/,'Four cones'],[/^Stroop(?! )/,'Misleading words']];
function showName(n){if(typeof n!=='string')return n;const l=/^Level (\d+): /.exec(n);if(l&&LEVELS[l[1]-1])return`Level ${+l[1]}: ${LEVELS[l[1]-1].name}`;
  return OLDN.reduce((a,[o,b])=>a.replace(o,b),n)}
/* db.sessions = [{id,name,brk,items:[{kind,id,name,test,sets,cfg?}]}]: items point at their drill, so later changes to the drill follow; cfg is a fallback copy of a saved drill */
function fixSessions(){db.sessions=(Array.isArray(db.sessions)?db.sessions:[]).filter(x=>isObj(x)&&x.id&&Array.isArray(x.items)).map(x=>({...x,name:String(x.name||'Session'),brk:Math.min(300,Math.max(5,+x.brk||60)),items:x.items.filter(isObj).slice(0,6)})).filter(x=>x.items.length)}
fixSessions();
/* db.drafts = [{id,src,edit,base,ch,step}]: drills left unfinished in the builder. ch = the changes, on top of base (the drill it started from);
   src = the drill's page it was opened from ('lib:l-col'), edit = the saved drill it changes */
function fixDrafts(){db.drafts=(Array.isArray(db.drafts)?db.drafts:[]).filter(x=>isObj(x)&&x.id&&isObj(x.base)&&isObj(x.ch)&&MODES[{...x.base,...x.ch}.mode])}
fixDrafts();
/* the recorded voice took over from the phone's: an older pick of a phone voice is dropped once */
if(db.voiceV!==2){delete db.voiceName;db.voiceV=2}
if(db.groupV!==2){db.group=Math.max(0,(+db.group||0)-1);db.groupV=2}
/* saving can fail when the phone's storage is full: say so, and keep what is on screen */
const NOSAVE='Not saved. This phone’s storage is full.';
function persist(quiet){let ok=true;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){ok=false}if(ok||!quiet)$('nosave').hidden=ok;return ok}
