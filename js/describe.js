/* ---------- describing a drill ---------- */
const NSUB={parity:'Random numbers. Odd: move left. Even: move right.',size:'Random numbers. Low half of the range: step back. High half: step forward.',
 both:'Random numbers pick one of four cones: odd/even picks the side, low/high picks front or back.',cones:'Cones numbered 1–4 (front left, front right, back left, back right). Go to the cone called.'};
const LSUB={vowel:'Random letters. Vowel (A, E, I, O, U): move left. Consonant: move right.',half:'Random letters. A–M: step back. N–Z: step forward.',
 both:'Random letters pick one of four cones: vowel/consonant picks the side, A–M/N–Z picks back or front.'};
const SUB={colour:'A colour is called: go, tap that cone with your foot, get back to the middle.',arrow:'An arrow is shown and spoken: up (forward), down (back), left or right. Move that way and back.',
 maths:'A sum is shown and spoken, like 3 + 4. Odd answer: move left. Even answer: move right.',sequence:'Colours and arrows flash one after another, then GO: do them in order, back to the middle after each.',
 mixed:'Colours, numbers, arrows and letters at random: a colour is that cone, an arrow that direction, numbers and letters follow their rules.',
 multi:'An arrow on a coloured screen. The rule at the top says which counts: COLOUR (go to that cone) or ARROW (move that way).'};
const BOTHN={red:'Odd · high',blue:'Even · high',green:'Odd · low',yellow:'Even · low'},BOTHL={red:'Vowel · N–Z',blue:'Consonant · N–Z',green:'Vowel · A–M',yellow:'Consonant · A–M'};
function describe(g){const m=g.mode;let s=m==='number'?NSUB[g.numrule]:m==='letter'?LSUB[g.letrule]:m==='sequence'?(isArr(g)?`${seqLen(g)} arrows flash one after another, then GO: do the moves in that order, back to the middle after each.`:`${seqLen(g)} colours flash one after another, then GO: go to each cone in that order, back to the middle after each.`):SUB[m];
  if(m==='mixed')s+=' Numbers: '+NSUB[g.numrule]+' Letters: '+LSUB[g.letrule];
  const L=layoutOf(g);
  if(m==='multi'?g.cones==='2':(m==='colour'||m==='arrow')&&L==='line2')s+=' Two targets only: left and right.';
  if(m==='colour'&&L==='row2')s+=' Two targets only, side by side in front of you.';
  if(isArr(g)&&L==='star8')s+=' Eight directions: the diagonals too.';
  if(m==='colour'&&!['line2','sq4','row2'].includes(L))s+=` ${LAYOUTS[L].n} cones ${LAYOUTS[L].line?'in a line in front of you':'around you'}: the app calls your first ${LAYOUTS[L].n} colours.`;
  const x=[];if(+g.opp&&m!=='sequence')x.push(+g.opp>=1?'every call: go the opposite way':'a hollow cue = go the other way');if(g.nogo)x.push('striped HOLD = don\'t move');if(g.stroop&&(m==='colour'||m==='mixed'))x.push('Stroop: go to the ink colour, not the word');if(g.periph)x.push('cues appear small in a corner');
  return s+(x.length?' Also: '+x.join('; ')+'.':'')}
function mapHtml(g){const m=g.mode,zone=(a,b,r1,r2)=>`<div class="zone">${r1!=null?arrowSvg(r1):''} ${a}</div><div class="zone">${b} ${r2!=null?arrowSvg(r2):''}</div>`;
  const sq=lab=>['sq',Object.entries(T).map(([k,t])=>`<div class="cone${t.dark?' yel':''}${t.blk?' blk':''}" style="background:${t.bg}">${lab(k,t)}</div>`).join('')+youEl()];
  const two=g.cones==='2';
  if(isColLay(g)){const L=layoutOf(g),Y=LAYOUTS[L],cl=placed(L);
    return['lay',Y.pos.map((p,i)=>{const at=`left:${p[0]}%;top:${p[1]}%${Y.cw?`;width:${Y.cw}%`:''}`,t=cl[i],sm=Y.cw&&Y.cw<16?' sm':'';if(!t)return `<div class="lc miss${sm}" style="${at}">${i+1}</div>`;
      return `<div class="lc${sm}${t.dark?' yel':''}${t.blk?' blk':''}" style="${at};background:${t.bg}"${Y.cw&&Y.cw<12?` title="${esc(t.col)}" aria-label="${esc(t.col)}"`:''}>${Y.cw&&Y.cw<12?'':esc(t.col)}</div>`}).join('')+`${youEl(`left:${Y.you[0]}%;top:${Y.you[1]}%`)}`,Y.ar]}
  if(isArr(g)){const L=layoutOf(g);if(L==='line2')return['duo',zone('Left','Right',270,90)];
    return['cross',[L==='star8'?'fwdleft':null,'forward',L==='star8'?'fwdright':null,'left',null,'right',L==='star8'?'backleft':null,'back',L==='star8'?'backright':null].map(d=>d?`<div class="dir">${arrowSvg(D[d].rot)}</div>`:'<div></div>').join('')+youEl()]}
  if(two&&m==='multi')return['duo',`<div class="cone${T2.red.dark?' yel':''}${T2.red.blk?' blk':''}" style="background:${T2.red.bg}"><span>${T2.red.col}</span></div><div class="cone${T2.blue.dark?' yel':''}${T2.blue.blk?' blk':''}" style="background:${T2.blue.bg}"><span>${T2.blue.col}</span></div>${youEl()}`];
  if(m==='maths')return['duo',zone('Odd sum','Even sum',270,90)];
  if(m==='number'&&g.numrule==='parity')return['duo',zone('Odd','Even',270,90)];
  if(m==='letter'&&g.letrule==='vowel')return['duo',zone('Vowel','Consonant',270,90)];
  if(m==='number'&&g.numrule==='size')return['stack',`<div class="zone">${arrowSvg(0)} High</div><div class="zone">${arrowSvg(180)} Low</div>`];
  if(m==='letter'&&g.letrule==='half')return['stack',`<div class="zone">${arrowSvg(0)} N–Z</div><div class="zone">${arrowSvg(180)} A–M</div>`];
  if(m==='number'&&g.numrule==='both')return sq(k=>`<span>${BOTHN[k]}</span>`);
  if(m==='letter'&&g.letrule==='both')return sq(k=>`<span>${BOTHL[k]}</span>`);
  if(m==='number')return sq((k,t)=>`<b>${t.num}</b><span>${t.col}</span>`);
  return sq((k,t)=>`<span>${t.col}</span>`)}
