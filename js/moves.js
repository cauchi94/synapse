/* ---------- how a move is done: one move close up, over and over, on a sheet over a drill's page ----------
   The moves themselves are in js/figure.js (MOVE3D). Drag turns the floor, a tap starts the move again. */
/* the moves someone needs for a drill */
const movesOf=c=>c.test?[]:[...(hasEx(c)?(c.ex==='mix'?['burpee','squat','knees']:[c.ex]):[]),...(hasMoves(c)?['sprint','shuffle','back','hop','touch']:[]),...(hasFlip(c)?['change']:[]),...(c.mode==='limbs'?['tap']:[])];
/* where it is shown: cones, start [x,y,facing], how the floor is turned, and ways to go */
const SIDE2=[{x:-.76,y:0,c:2},{x:.76,y:0,c:1}],SPOT={cones:[],at:[0,0,2.35],yaw:.1},ACROSS={cones:SIDE2,at:[-.47,0,Math.PI/2],yaw:-.3};
const SHOW={sprint:ACROSS,back:{...ACROSS,at:[-.47,0,-Math.PI/2]},hop:ACROSS,shuffle:{...ACROSS,at:[-.44,0,0],yaw:Math.PI-.3},touch:{...ACROSS,at:[-.44,0,Math.PI/2]},change:{cones:[{x:-.66,y:.45,c:2},{x:.66,y:.45,c:1}],at:[0,-.6,0],yaw:Math.PI-.35},burpee:{...SPOT,at:[0,0,2]},squat:SPOT,tap:{...SPOT,at:[0,0,2.7]},knees:SPOT};
const mvCourt=new Court($('mvcourt'),{maxw:400,cy:.74});mvCourt.pitch.jump(.36);
/* then = what starts once the moves are known; without it the sheet is only for looking */
let mvNow=null,mvL=[],mvThen=null;
/* before the first go at a drill: every move that was never shown, one at a time. db.seen = the moves someone has looked at */
const meetMoves=(C,then)=>{const L=[...new Set(C.flatMap(movesOf))].filter(k=>!(db.seen||{})[k]);if(L.length)openMoves(L,then);else then()};
const sawMoves=L=>{db.seen={...db.seen,...Object.fromEntries(L.map(k=>[k,1]))};persist()};
function openMoves(L,then=null){if(!L.length)return;mvL=L;mvThen=then;$('mvstage').hidden=!FIG.ready();$('mvlist').hidden=L.length<2;$('mvlist').innerHTML=L.map(k=>`<button class="key" data-v="${k}">${esc(MOVE3D[k].name)}</button>`).join('');
  unstage(suCourt);showPage('mvbg');showMove(L[0],true)}
function showMove(k,first){const S=SHOW[k],M=MOVE3D[k],ct=mvCourt,more=mvThen&&k!==mvL[mvL.length-1];if(!(db.seen||{})[k])sawMoves([k]);
  $('mvdone').textContent=more?'Next':mvThen?'Start':'Done';$('mvskip').hidden=!more;
  $('mvtitle').textContent=M.name;$('mvline').textContent=M.line;for(const b of $('mvlist').children)b.setAttribute('aria-pressed',b.dataset.v===k);
  const on=$('mvlist').querySelector('[aria-pressed=true]');$('mvlist').scrollLeft=on.offsetLeft-$('mvlist').offsetLeft-20;if($('mvstage').hidden){mvNow={k};return}
  ct.man=new Man(.92);ct.man.x=S.at[0];ct.man.y=S.at[1];ct.man.face=ct.man.look=S.at[2];
  if(first)ct.clear();ct.size();ct.lay(S.cones.map(p=>({x:p.x,y:p.y,rgb:hexRgb(mvCol(p.c).bg)})),first);ct.size1=.62;
  ct.scale.to(Math.min(1.12,ct.h/300));ct.yaw.to(S.yaw);if(first)ct.yaw.jump(S.yaw);$('mvcard').style.visibility='hidden';playMove(k)}
/* two of the cones someone owns, in their own colours */
const mvCol=i=>{const L=coneList(2);return L[(i-1)%L.length]};
async function playMove(k){const me=mvNow={k},S=SHOW[k],M=MOVE3D[k],ct=mvCourt,man=ct.man,live=()=>mvNow===me&&ct.cv.clientWidth>0,card=$('mvcard'),
    go=(x,y,m,end)=>{const s=man.go(x,y,m,end);ct.wake();return wait(s*1000)},act=(m,n,side)=>{const s=man.act(m,n,side);ct.wake();return wait(s*1000)},cue=i=>{card.dataset.base='card';const t=mvCol(i);putCard(card,{cls:'',style:`background:${t.bg}`,html:''})};
  /* reduced motion: one still picture of the move */
  if(calm()){const c=k==='hop'?.72:.2;man.x=0;man.y=0;if(k==='change')man.pose=MOVE3D.plant.pose(.45,1);else man.pose=M.step?M.pose(c,k==='shuffle'?[1,0]:k==='back'?[0,-1]:[0,1],M.step):M.pose(M.still||.5);ct.wake();return}
  await wait(450);
  for(let i=0;live();i++){const d=i%2?-1:1;
    if(k==='change'){cue(i%2?1:2);await wait(620);if(!live())return;go(-d*.42,.2,'sprint');await wait(600);if(!live())return;cue(i%2?2:1);await wait(130);if(!live())return;
      await act('plant',1,d);if(!live())return;await go(d*.42,.24,'sprint');await wait(450);if(!live())return;card.style.visibility='hidden';await go(0,-.6,'sprint',0);await wait(500)}
    else if(k==='touch'){await go(d*.44,0,'sprint');if(!live())return;await act('touch');await wait(250)}
    /* Hands and feet: the cue as it looks in the drill, then the tap */
    else if(k==='tap'){const v=['LL','RL','RR','LR'][i%4];card.dataset.base='card';putCard(card,{cls:'w',html:limbSvg(v[0],v[1])});await wait(500);if(!live())return;await act('tap',1,mirror(v));await wait(350)}
    else if(M.step){await go(-d*S.at[0],0,k);await wait(k==='hop'?400:550)}
    else{await act(k,{burpee:1,squat:2,knees:5}[k]);await wait(600)}}}
function closeMoves(){mvNow=null;hidePage('mvbg');if(isOpen('setup'))playSheet(false)}
/* Start and Skip begin the drill inside the same tap, so the phone lets it speak */
const movesDone=()=>{const f=mvThen;sawMoves(mvL);closeMoves();if(f)f()};
$('mvclose').onclick=closeMoves;$('mvskip').onclick=movesDone;
$('mvdone').onclick=()=>{const i=mvL.indexOf(mvNow.k);if(mvThen&&i<mvL.length-1)showMove(mvL[i+1]);else movesDone()};
$('mvlist').onclick=e=>{const b=e.target.closest('[data-v]');if(b)showMove(b.dataset.v)};
{const el=$('mvstage');let g=null;
  el.addEventListener('pointerdown',e=>{g={x:e.clientX,y:mvCourt.yaw.x,moved:false};el.setPointerCapture(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(!g)return;const d=e.clientX-g.x;if(Math.abs(d)>6)g.moved=true;if(g.moved){mvCourt.yaw.jump(g.y-d/150);mvCourt.wake()}});
  for(const t of['pointerup','pointercancel'])el.addEventListener(t,()=>{const o=g;g=null;if(o&&!o.moved&&t==='pointerup'&&mvNow)showMove(mvNow.k)})}
