/* ---------- a drill shows itself: a card gives a cue, and you (a ball, or a person when the drill is about how you move) run it on the court ---------- */
const ZONE_AT={L:[-1,0],R:[1,0],F:[0,1],B:[0,-1],FL:[-.7071,.7071],FR:[.7071,.7071],BL:[-.7071,-.7071],BR:[.7071,-.7071]};
/* the places of a drill for the court: cones in their colours, directions as arrows with a word where the arrow alone is not enough */
function courtPlaces(c){if(c.mode==='timer')return[];const G=setupGeo(c),line=!!(LAYOUTS[G.G]&&LAYOUTS[G.G].line),n=G.pts.length;
  return G.pts.map(({u,t,mark},i)=>{const x=line?(i-(n-1)/2)*Math.min(.5,1.9/(n-1)):u[0],y=line?.8:u[1];
    return mark?{x,y,arrow:true,label:mark in DIR_WORDS?'':mark}:{x,y,rgb:t?hexRgb(t.bg):null,key:t&&t.k}})}
const DIR_WORDS=Object.fromEntries(D8.map(k=>[D[k].say,1]));
const nearestTo=(P,x,y)=>P.reduce((a,p)=>Math.hypot(p.x-x,p.y-y)<Math.hypot(a.x-x,a.y-y)?p:a);
/* where one cue sends you; null = stay still */
function cueTarget(P,c,q,rule){if(q.t==='hold')return null;
  const colour=q.t==='colour'||(q.t==='multi'&&rule==='colour'),hit=colour&&P.find(p=>p.key===q.v);
  if(hit)return q.opp?(p=>[p.x,p.y])(nearestTo(P,-hit.x,-hit.y)):[hit.x,hit.y];
  if(q.t==='arrow'||q.t==='multi'){const d=q.t==='multi'?q.v2:q.v;if(D[d]){const[x,y]=rad(D[d].rot+(q.opp?180:0));return[x,y]}}
  const z=answer(q,rule,c);return z?ZONE_AT[z.z]:null}
/* one cue of a drill, outside a run. as: 'plain', 'hold' or 'opp' asks for that kind */
function sampleCue(c,last,rule,as){if(as==='hold')return HOLD_CUE;
  return makeCall(last,rule,c.mode==='sequence'?seqKind(c):null,prepare(as?{...c,nogo:false,opp:as==='opp'?'1':'0'}:c))}

/* ---------- a cue as a small card, drawn like the full screen ---------- */
/* a word in nerve letters: wide for long words, tall for one sign */
const small=(t,o)=>{const n=[...t.replace(/ /g,'')].length;return sign(t.replace(/ /g,n>6?'|':' '),n>2?100:n>1?84:60,n>2?62:n>1?74:80,o)};
function cardHtml(c,q,rule){if(q.t==='hold')return{cls:'hd',html:`<b>${small('HOLD')}</b>`};
  const ink=q.bg?(q.dark?INK:'#fff'):'',frame=q.opp&&q.t==='colour'&&!c.stroop&&q.bg;
  let body=q.html||`<u${q.ink?` style="color:${q.ink}"`:''}>${small(q.text,{hollow:!!q.opp,low:!!q.lowc})}</u>`;
  if(c.periph){const at=q.t==='arrow'?rad(D[q.v].rot+0):q.t==='colour'?(p=>p||[.7,.7])(EDGE_AT[SLOT.findIndex(k=>T[k].bg===q.bg)]):[.7,.7];
    return{cls:'w',html:`<i class="dot"></i><span class="edge" style="left:${50+at[0]*36}%;top:${50-at[1]*36}%;${q.bg?`background:${q.bg};color:${ink}`:''}">${q.bg?'':q.html||small(q.text)}</span>`}}
  if(rule)body=`<small>${RL[rule].toUpperCase()}</small>`+body;
  if(q.sub&&q.t!=='limbs')body=`<span class="up">${body}</span><b class="sb" style="font-size:min(${Math.min(19,86/(q.sub.length*.72)).toFixed(1)}cqw,26cqh)">${esc(q.sub)}</b>`;
  return frame?{cls:'w',style:`box-shadow:inset 0 0 0 8cqw ${q.bg}`,html:body}:{cls:q.bg?'':'w',style:q.bg?`background:${q.bg};--sb:${q.bg};color:${ink}`:'',html:body}}
const EDGE_AT=[[-.75,.75],[.75,.75],[-.75,-.75],[.75,-.75]];
const putCard=(el,k)=>{el.className=el.dataset.base+' cue '+k.cls;el.style.cssText=k.style||'';el.innerHTML=k.html};
/* the picture of a drill in a list: the cue that tells it apart from the others */
function poster(c0){const c=prepare(c0),m=c.mode,L=m==='sequence'||m==='colour'||m==='nback'?coneList(LAYOUTS[layoutOf(c)].n):SLOT.map(k=>T[k]),a=L[0],b=L[1]||a;
  const put=k=>`<span class="cue ${k.cls}"${k.style?` style="${k.style}"`:''} aria-hidden="true">${k.html}</span>`,col=t=>({t:'colour',v:t.k,bg:t.bg,dark:t.dark,text:t.col}),text=(t,v)=>({t:'number',text:t,bg:'',opp:+c.opp>0});
  const tint=t=>`background:${t.bg};color:${t.dark?INK:'#fff'}`;
  if(m==='timer')return put({cls:'w',html:ICON('timer')});
  if(hasBurst(c))return put({cls:m==='colour'?'':'w',style:m==='colour'?tint(b):'',html:burstSvg});
  if(hasEx(c))return put({cls:'ban',html:`<u>${ICON('barbell')}</u><u style="${tint(b)}"></u>`});
  if(hasFlip(c)&&m==='colour')return put({cls:'ban',html:`<u style="${tint(b)}"></u><u>${arrowSvg(90)}</u><u style="${tint(a)}"></u>`});
  if(hasFlip(c))return put({cls:'ban',html:`<u>${arrowSvg(270)}</u><u>${arrowSvg(0)}</u>`});
  if(c.nogo&&['colour','arrow','mixed'].includes(m))return put(cardHtml(c,HOLD_CUE));
  if(m==='limbs')return put(cardHtml(c,{t:'limbs',html:limbSvg('L','R',+c.opp>0),bg:''}));
  if(m==='nback')return put(cardHtml(c,{...col(b),text:'−2'}));
  if(m==='colour')return put(cardHtml(c,c.stroop?{t:'colour',v:a.k,bg:'',ink:a.bg,text:b.col,lowc:contrast(a.bg,'#f4f0ec')<1.8}:{...col(b),opp:+c.opp>0,sub:c.slow?(c.stay?'Hold':'Step'):hasMoves(c)?'Shuffle':''}));
  if(m==='arrow')return put(cardHtml(c,{t:'arrow',v:'right',bg:'',html:(+c.opp?arrowSvgH:arrowSvg)(90),sub:c.slow?'Lift':hasMoves(c)?'Shuffle':''}));
  if(m==='number')return put(cardHtml(c,text({parity:'7',size:'9',both:'42',cones:'3'}[c.numrule])));
  if(m==='letter')return put(cardHtml(c,text({vowel:'E',half:'N',both:'O'}[c.letrule])));
  if(m==='maths')return put(cardHtml(c,text('3+4')));
  if(m==='multi')return put(cardHtml(c,{t:'multi',v:b.k,v2:'forward',bg:b.bg,dark:b.dark,html:arrowSvg(0)},'colour'));
  if(m==='mixed')return put({cls:'quad',html:`<u style="${tint(b)}">${small(b.col.slice(0,1))}</u><u>${arrowSvg(90)}</u><u>${small('7')}</u><u>${small('E')}</u>`});
  const n=seqLen(c);return put({cls:'ban',html:isArr(c)?['right','forward','left','back','right'].slice(0,n).map(d=>`<u>${arrowSvg(D[d].rot)}</u>`).join(''):[...Array(n)].map((_,i)=>`<u style="${tint(L[i%L.length])}">${small(String(i+1))}</u>`).join('')})}

/* which hand and foot a cue really asks for; an opposite one means the other two */
const mirror=v=>v.replace(/./g,x=>x==='L'?'R':'L'),limbOf=q=>q.opp?mirror(q.v):q.v;/* the person faces you and does it as in a mirror, so left stays on the left, as in the picture */
const exKey=(c,k=0)=>c.ex==='mix'?['burpee','squat','knees'][k%3]:c.ex,exName=(c,k)=>EX[exKey(c,k)][1].split(' ').pop();
/* ---------- acting it out. Each court plays one drill at a time; starting another, or stop(), ends the one before. ---------- */
const playing=new Map(),wait=ms=>new Promise(r=>setTimeout(r,ms));
const stopActing=court=>{playing.delete(court);court.home()};
async function actOut(court,card,c0,{kinds=null,times=4,delay=700}={}){const me={},live=()=>playing.get(court)===me&&court.cv.clientWidth>0;playing.set(court,me);
  card.dataset.base=card.dataset.base||card.className;court.home();card.style.visibility='hidden';
  const c=prepare(c0),P=courtPlaces(c),go=(p,q)=>p&&court.run(p[0],p[1],q&&q.move&&q.move!=='floor'?q.move:'sprint')||0,man=court.man;let last='';const seen=[];if(c.mode==='nback')times=6;
  await wait(calm()?0:delay);
  for(let k=0;k<times;k++){if(!live())return;
    const rule=c.mode==='multi'?(k%2?'arrow':'colour'):null,as=kinds&&kinds[k%kinds.length];
    if(c.mode==='sequence'){const L=[];for(let i=0;i<seqLen(c);i++){const q=sampleCue(c,last);last=q.key;L.push(q)}
      for(const q of L){if(!live())return;putCard(card,cardHtml(c,q));await wait(650)}
      if(!live())return;putCard(card,cardHtml(c,{text:'GO',bg:''}));for(const q of L){if(!live())return;go(cueTarget(P,c,q));await wait(560)}}
    /* Two back: nobody moves for the first two cues; after that, to the cone from two cues ago */
    else if(c.mode==='nback'){const q=backCue(seen,c);seen.push(q);putCard(card,cardHtml(c,q));await wait(900);if(!live())return;if(seen.length<3)continue;go(cueTarget(P,c,seen[seen.length-3]));await wait(700)}
    /* First step: quick off the mark, back to the middle, and the next cue comes when it likes */
    else if(hasBurst(c)){const q=sampleCue(c,last,null,as);last=q.key;putCard(card,cardHtml(c,q));await wait(200);if(!live())return;go(cueTarget(P,c,q));await wait(900);if(!live())return;card.style.visibility='hidden';court.home();await wait(700+Math.random()*1300);continue}
    else{
      if(hasEx(c)){putCard(card,{cls:'w',html:`<u>${small(exName(c,k))}</u>`});if(man)await wait(court.act(exKey(c,k),exKey(c,k)==='knees'?3:1)*1000);else for(let i=0;i<3;i++){if(!live())return;court.bob();await wait(430)}if(!live())return}
      const q=sampleCue(c,last,rule,as);last=q.key;putCard(card,cardHtml(c,q,rule));await wait(520);if(!live())return;
      if(q.t==='limbs'){if(man)await wait(court.act('tap',1,mirror(limbOf(q)))*1000+250);else{court.bob();await wait(1100)}continue}
      const p=cueTarget(P,c,q,rule);let s=go(p,q),at=q;
      /* half way there the cue changes, every other time, as in a run */
      const q2=p&&k%2===0&&hasFlip(c)&&flipCue(q,c);if(q2){await wait(Math.max(300,s*450));if(!live())return;last=q2.key;putCard(card,cardHtml(c,q2));await wait(160);if(!live())return;const p2=cueTarget(P,c,q2);at=q2;
        if(man&&p2){const a=p2[0]-man.x,b=p2[1]-man.y;await wait(court.act('plant',1,a*Math.cos(man.face)-b*Math.sin(man.face)<0?-1:1)*1000);if(!live())return}
        if(p2)s=go(p2,q2);else{s=0;court.stop()}}
      if(man&&at.move==='floor'){await wait(s*1000);if(!live())return;s=court.act('touch')}
      await wait(p?Math.max(640,s*1000+150):1100);
      if(c.slow){if(c.stay){if(!live())return;putCard(card,cardHtml(c,{...q,sub:'Hold'}))}await wait(c.stay?1500:500)}}
    if(!live())return;await wait(Math.max(640,(court.home()||0)*1000+150))}}
/* a court with its card: show a drill and play it. size = how far the cones stand, from 0 (near) to 1 (far) */
function stage(court,card,c,{drop=false,far=null,measure=false,delay=700,...opt}={}){const P=courtPlaces(c),x=Math.max(.1,...P.map(p=>Math.abs(p.x))),k=far==null?1:.66+.34*far;
  const person=(hasMoves(c)||hasEx(c)||hasFlip(c)||c.mode==='limbs')&&!c.test&&FIG.ready();if(!person)court.man=null;else{if(!court.man)court.man=new Man;const spot=c.mode==='limbs';court.man.tall=spot?.78:.56;court.front=spot?2.7:0}/* on the spot: bigger, and facing you */
  court.size();court.lay(P,drop);court.far.to(k);court.fit=person?x*k:0;if(person)court.refit();else court.scale.to(Math.min(1,.86/(x*k),court.h/330));court.measure=measure;
  clearTimeout(court.soon);stopActing(court);card.dataset.base=card.dataset.base||card.className;card.style.visibility='hidden';
  court.soon=setTimeout(()=>{court.measure=false;actOut(court,card,c,{...opt,delay:measure?0:delay})},measure?1100:0)}
const unstage=court=>{clearTimeout(court.soon);stopActing(court)};
