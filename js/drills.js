/* ---------- drills ---------- */
const libDrill=(it,g)=>({kind:'lib',id:it.id,name:it.name,group:g.g,why:g.why,cfg:{...BASE,...it.s}});
const testDrill=t=>({kind:'test',id:t.id,name:t.name,group:'Tap test',why:t.line,cfg:{...BASE,...t.s}});
const levelDrill=n=>({kind:'prog',id:'prog-'+n,level:n,name:`Level ${n}: ${LEVELS[n-1].name}`,group:'Your programme',why:LEVELS[n-1].adds,cfg:{...BASE,...LEVELS[n-1].s}});
const savedDrill=s=>({kind:'saved',id:s.id,name:s.name,group:'Saved',why:'Your drill.',cfg:{...BASE,...s.cfg}});

/* ---------- advice for the programme ---------- */
const sharp=e=>e.test?(e.acc!=null&&e.acc>=.9):(e.worst!=null&&e.worst<=1);
const rough=e=>e.test?(e.acc!=null&&e.acc<.8):(e.worst!=null&&e.worst>=3);
const how=e=>e.test?`${Math.round((e.acc||0)*100)}% right`:`${['0','1','2','3+'][e.worst]} wrong in the worst set`;
function advice(){const n=db.level,at=db.hist.filter(e=>e.level===n&&(e.test||e.worst!=null));
  if(!at.length)return{t:'',head:`No sessions at level ${n} yet`,txt:'Two sharp sessions in a row unlock the next level.'};
  const a=at[at.length-1],b=at[at.length-2],snz=k=>db.snooze===k;
  if(rough(a)&&n>1&&!snz(n+'d'+a.t))return{t:'down',head:`Drop to level ${n-1} for now`,txt:`Your last session (${fdate(a.t)}) was rough: ${how(a)}. Dropping a level is normal.`,dir:-1,key:n+'d'+a.t};
  if(a&&b&&sharp(a)&&sharp(b)&&n<10&&!snz(n+'u'+a.t))return{t:'up',head:`Level ${n+1} is ready`,txt:`Two sharp sessions in a row at level ${n}: ${fdate(b.t)} (${how(b)}) and ${fdate(a.t)} (${how(a)}).`,dir:1,key:n+'u'+a.t};
  return{t:'',head:`${at.length} session${at.length>1?'s':''} at level ${n}`,txt:sharp(a)?`Last one was sharp (${how(a)}). One more sharp session unlocks level ${Math.min(10,n+1)}.`:'Two sharp sessions in a row unlock the next level.'}}

/* the drill on Home. db.cur = {kind,id}; without a pick it is your level. try = a level other than yours, opened from its own page. */
/* db.also = the last drill you picked that is not a level: a button on Home brings it back, whatever level you did since */
const alsoDrill=()=>{const c=db.also||db.cur;return c&&c.kind!=='prog'?itemDrill(c):null};
function curDrill(){const c=db.cur;if(c&&c.kind==='prog')return c.try&&itemDrill(c)||levelDrill(db.level);return(c&&itemDrill(c))||levelDrill(db.level)}
/* in steady mode Home has a drill of its own, so turning the mode off brings the usual ones back */
const steadyDrill=()=>{const c=db.steadyCur,d=c&&itemDrill(c);return d&&d.cfg.slow?d:itemDrill({kind:'lib',id:'l-side'})};
function setCur(d){if(db.steady&&d.cfg&&d.cfg.slow){db.steadyCur={kind:d.kind,id:d.id};persist();return}db.cur={kind:d.kind,id:d.id};if(d.kind!=='prog')db.also=db.cur;if(d.kind==='prog'&&d.level!==db.level)db.cur.try=1;persist()}
function setLevel(n){db.level=clamp(n,1,10);setCur(levelDrill(db.level))}
const shortName=d=>d.kind==='prog'?LEVELS[d.level-1].name:d.name;
