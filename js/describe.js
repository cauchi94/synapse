/* ---------- a drill in words: one short line on what to do ---------- */
const NUM_LINE={parity:'Odd goes left, even goes right',size:'Low goes back, high goes forward',both:'Odd or even picks the side, low or high picks back or front',cones:'Go to the cone with that number'},
  LET_LINE={vowel:'Vowels go left, other letters right',half:'A to M goes back, N to Z goes forward',both:'Vowel or not picks the side, A to M or N to Z picks back or front'};
function ruleLine(c){const m=c.mode,cones=!c.test,
  main={colour:c.stroop?(cones?'Go to the ink, not the word':'Tap the corner that matches the ink, not the word'):cones?'Go to the colour you see':'Tap the side that cone is on',
    arrow:cones?'Move the way the arrow points':'Tap the way the arrow points',number:NUM_LINE[c.numrule],letter:LET_LINE[c.letrule],maths:'Odd answers go left, even answers right',
    sequence:`See ${seqLen(c)} ${isArr(c)?'arrows':'colours'}, then do them in order`,mixed:'A colour is its cone, an arrow its direction',multi:'The word on top says what counts: colour or arrow'}[m];
  const more=[];
  if(c.periph)more.push('Keep your eyes on the dot');
  if(c.nogo)more.push('Stay still on HOLD');
  if(+c.opp&&m!=='sequence')more.push(+c.opp>=1?'Always go the other way':'Hollow means the other way');
  return[main,...more].join('. ')}
