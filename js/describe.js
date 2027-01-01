/* ---------- describing a drill ---------- */
const NSUB={parity:'Random numbers. Odd: move left. Even: move right.',size:'Random numbers. Low half of the range: step back. High half: step forward.',
 both:'Random numbers pick one of four cones: odd/even picks the side, low/high picks front or back.',cones:'Cones numbered 1–4 (front left, front right, back left, back right). Go to the cone called.'};
const LSUB={vowel:'Random letters. Vowel (A, E, I, O, U): move left. Consonant: move right.',half:'Random letters. A–M: step back. N–Z: step forward.',
 both:'Random letters pick one of four cones: vowel/consonant picks the side, A–M/N–Z picks back or front.'};
const SUB={colour:'A colour is called: go, tap that cone with your foot, get back to the middle.',arrow:'An arrow is shown and spoken: up (forward), down (back), left or right. Move that way and back.',
 maths:'A sum is shown and spoken, like 3 + 4. Odd answer: move left. Even answer: move right.',sequence:'Colours and arrows flash one after another, then GO: do them in order, back to the middle after each.',
 mixed:'Colours, numbers, arrows and letters at random: a colour is that cone, an arrow that direction, numbers and letters follow their rules.',
 multi:'An arrow on a coloured screen. The rule at the top says which counts: COLOUR (go to that cone) or ARROW (move that way).'};
function describe(g){const m=g.mode;let s=m==='number'?NSUB[g.numrule]:m==='letter'?LSUB[g.letrule]:m==='sequence'?(isArr(g)?`${seqLen(g)} arrows flash one after another, then GO: do the moves in that order, back to the middle after each.`:`${seqLen(g)} colours flash one after another, then GO: go to each cone in that order, back to the middle after each.`):SUB[m];
  if(m==='mixed')s+=' Numbers: '+NSUB[g.numrule]+' Letters: '+LSUB[g.letrule];
  const L=layoutOf(g);
  if(m==='multi'?g.cones==='2':(m==='colour'||m==='arrow')&&L==='line2')s+=' Two targets only: left and right.';
  if(m==='colour'&&L==='row2')s+=' Two targets only, side by side in front of you.';
  if(isArr(g)&&L==='star8')s+=' Eight directions: the diagonals too.';
  if(m==='colour'&&!['line2','sq4','row2'].includes(L))s+=` ${LAYOUTS[L].n} cones ${LAYOUTS[L].line?'in a line in front of you':'around you'}: the app calls your first ${LAYOUTS[L].n} colours.`;
  const x=[];if(+g.opp&&m!=='sequence')x.push(+g.opp>=1?'every call: go the opposite way':'a hollow cue = go the other way');if(g.nogo)x.push('striped HOLD = don\'t move');if(g.stroop&&(m==='colour'||m==='mixed'))x.push('Stroop: go to the ink colour, not the word');if(g.periph)x.push('cues appear small in a corner');
  return s+(x.length?' Also: '+x.join('; ')+'.':'')}
