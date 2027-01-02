/* ---------- a drill in words: one short line on what to do ---------- */
const NUM_LINE={parity:'Odd goes left, even goes right',size:'Low goes back, high goes forward',both:'Odd or even picks the side, low or high picks back or front',cones:'Go to the cone with that number'},
  LET_LINE={vowel:'Vowels go left, other letters right',half:'A to M goes back, N to Z goes forward',both:'Vowel or not picks the side, A to M or N to Z picks back or front'};
function ruleLine(c){if(c.mode==='timer')return timerLine(c);const m=c.mode,cones=!c.test,
  main=hasBurst(c)?`Explode ${c.mode==='arrow'?'2 to 3 metres that way':c.stroop?'to the ink, not the word':'to that colour'}, then get back to the middle. The next cue can come any moment`:{colour:c.stroop?(cones?'Go to the ink, not the word':'Tap the corner that matches the ink, not the word'):cones?'Go to the colour you see':'Tap the side that cone is on',
    arrow:cones?'Move the way the arrow points':'Tap the way the arrow points',number:NUM_LINE[c.numrule],letter:LET_LINE[c.letrule],maths:'Odd answers go left, even answers right',
    sequence:`See ${seqLen(c)} ${isArr(c)?'arrows':'colours'}, then do them in order`,limbs:'On the spot, lift that foot and tap it with that hand',nback:'Watch two colours. From then on, go to the one from two cues ago',mixed:'A colour is its cone, an arrow its direction',multi:'The word on top says what counts: colour or arrow'}[m];
  const more=[];
  if(hasEx(c))more.push(c.ex==='mix'?'Do the exercise until the cue comes':`Do ${EX[c.ex][0].toLowerCase()} until the cue comes`);
  if(hasMoves(c))more.push('The word below says how to get there');
  if(hasFlip(c))more.push('If the cue changes on your way, follow it');
  if(cones&&canRepeat(c)&&m!=='sequence'&&!hasBurst(c))more.push('Back to the middle each time, calls can repeat');
  if(c.periph)more.push('Keep your eyes on the dot');
  if(c.nogo)more.push('Stay still on HOLD');
  if(+c.opp&&m!=='sequence')more.push(+c.opp>=1?m==='limbs'?'Always use the other hand and foot':'Always go the other way':m==='limbs'?'Outlined means the other hand and foot':'Hollow means the other way');
  return[main,...more].join('. ')}
