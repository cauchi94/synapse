function setDist(v){v=clampD(v);
  if(ownCfg(sh)){sh.cfg.dist=v;const s=sh.kind==='saved'&&db.saved.find(x=>x.id===sh.id);if(s)s.cfg.dist=v}
  else db.setup[sh.id]={...(db.setup[sh.id]||{}),dist:v};
  persist()}
const OPICK={count:v=>setCount(v),shape:v=>setShape(v),seq:v=>setSeq(v),dirs:v=>setDirs(v)};
$('shopts').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;if(b.dataset.o==='setup')return openSetup();const o=(sh.opts||[]).find(x=>x.k===b.dataset.o);if(o)openOpt(b,o,(k,v)=>OPICK[k](v))};
/* arrow drills: the directions he picks are kept per drill, like the old layout pick */
function setDirs(n){n=+n;const cf=sh.cfg;cf.dirs=n;cf.cones=n===2?'2':'4';delete cf.layout;delete cf.shape;
  if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s){s.cfg.dirs=n;s.cfg.cones=cf.cones;delete s.cfg.layout;delete s.cfg.shape}}
  else if(!ownCfg(sh)){const st={...(db.setup[sh.id]||{}),dirs:n};delete st.layout;delete st.shape;db.setup[sh.id]=st}
  persist();renderSheet()}
/* sequence length, kept per drill: saved drills in cfg.seqlen, library and level drills in db.setup[id].seqlen (their timing follows the length) */
function setSeq(n){n=Math.min(5,Math.max(2,+n));const cf=sh.cfg;cf.seqlen=String(n);
  if(sh.kind==='saved'){const s=db.saved.find(x=>x.id===sh.id);if(s)s.cfg.seqlen=cf.seqlen}
  else if(!ownCfg(sh)){Object.assign(cf,SEQT[n]);db.setup[sh.id]={...(db.setup[sh.id]||{}),seqlen:cf.seqlen}}
  persist();renderSheet()}

$('shneed').onclick=e=>{if(e.target.closest('[data-fix]'))setPick(null,curShape())};
