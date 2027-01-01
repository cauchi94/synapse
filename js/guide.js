/* ---------- Guide: visual cards built from the app's own mocks ---------- */
const GDR=[['Reaction','React to what you see.',[[{mode:'colour'},'Colour: go to its cone','Phone filled with a colour'],[{mode:'arrow'},'Arrow: move that way','Phone showing an arrow']],''],
  ['Decision','Work out where, then go.',[[{mode:'number',numrule:'parity',test:true},'7 is odd: go left','Phone showing the number 7, split left and right'],[{mode:'letter',letrule:'vowel',test:true},'Vowel: go left','Phone showing a letter, split left and right']],
    '<p><b>Rules (odd/even, vowel/consonant, low/high)</b>: the call doesn\u2019t tell you where to go; you work it out first. Trains deciding, not just reacting.</p><p><b>Odd/even + High/low</b> (and Vowel/consonant + A–M/N–Z): two yes/no facts combine into one of four cones, always a square: front/back × left/right.</p><p><b>Maths</b>: a sum is shown; the answer\u2019s odd/even decides the side.</p>'],
  ['Inhibition','Hold back, or go against your first instinct.',[[{mode:'colour',nogo:true},'HOLD: don\u2019t move','Phone with grey stripes and the word HOLD'],[{mode:'colour',stroop:true},'Go to the ink, not the word','Phone with a colour word printed in another colour'],[{mode:'arrow',opp:'0.25'},'Hollow: go the other way','Phone with a hollow arrow']],
    '<p><b>Opposite</b>: a hollow arrow (or an outlined cue, or a colour frame instead of a full colour) means go the other way, with a low beep; the rule shows before each set.</p><p><b>No-go (striped HOLD)</b>: stay in stance, don\u2019t move. Trains not biting, as with a feint.</p><p><b>Stroop</b>: the word names one colour but is printed in another; go to the ink.</p>'],
  ['Memory','Hold a plan while you move.',[[{mode:'sequence',seqlen:'2'},'Do them in order after GO','Phone showing two colour names, then GO']],
    '<p><b>Memory</b>: 2–5 colours, or 2–5 arrows, flash one after another, then GO: do them in order.</p>'],
  ['Vision','Pick things up at the edge.',[[{mode:'colour',periph:true},'Eyes on the dot, cue at the edge','Dark phone with a centre dot and a small colour flash in a corner']],
    '<p><b>Peripheral</b>: keep your eyes on the centre dot; the cue flashes briefly at the edge: a colour in its own cone\u2019s corner, an arrow at the edge it points to.</p>'],
  ['Combined','Several cue types in one drill.',[[{mode:'multi'},'COLOUR: go to the colour','Phone with an arrow on a colour and the word COLOUR'],[{mode:'mixed'},'Each cue keeps its rule','Phone with four mixed cues']],
    '<p><b>Follow the rule</b>: an arrow on a coloured screen; the word at the top says which counts, and it can switch.</p><p><b>Mixed cues</b>: colours, arrows, numbers and letters, each with its own rule.</p>']];
function gMock(c,cap,alt){const f=document.createElement('figure'),p=document.createElement('div');p.setAttribute('role','img');p.setAttribute('aria-label',alt);
  previewCue({...BASE,...c},p);if(c.periph)p.insertAdjacentHTML('beforeend','<i class="pdot"></i>');f.appendChild(p);
  const fc=document.createElement('figcaption');fc.textContent=cap;f.appendChild(fc);return f}
function renderGuide(){
  putMap($('gmapA'),{...BASE,mode:'colour',layout:'sq4'});putMap($('gmapL'),{...BASE,mode:'colour',layout:'row4',shape:'line'});
  [['gmapA','Top view: four cones in a square around you'],['gmapL','Top view: four cones in a line in front of you']].forEach(([id,t])=>{const el=$(id),cs=el.querySelectorAll?[...el.querySelectorAll('.lc')].map(x=>x.textContent||x.title).filter(Boolean):[];
    el.setAttribute('aria-label',t+(cs.length?': '+cs.join(', '):''));if(el.querySelectorAll)el.querySelectorAll('.lc').forEach(x=>x.setAttribute('aria-hidden','true'))});
  const d=$('gdrills');d.innerHTML=GDR.map(([n,l,,more],i)=>`<div class="gcard"><h3>${n}</h3><p class="gl" style="margin-top:0">${l}</p><div class="gvis" id="gm${i}"></div>${more?`<details><summary>More</summary>${more}</details>`:''}</div>`).join('');
  GDR.forEach(([, ,ms],i)=>ms.forEach(([c,cap,alt])=>$('gm'+i).appendChild(gMock(c,cap,alt))));
  const w=$('gways');w.innerHTML='';w.appendChild(gMock({mode:'colour'},'Cones: run to the cone','Phone showing a colour, the way it looks in a cones drill'));
  w.appendChild(gMock({mode:'number',numrule:'parity',test:true},'Tap test: tap that side','Phone split into halves for a tap test'));
  $('gladder').innerHTML=LEVELS.map((l,i)=>`<i class="${i+1<db.level?'done':i+1===db.level?'cur':''}" style="height:${18+i*9}%"></i>`).join('');
  $('gladder').setAttribute('aria-label',`Level ladder: you are on level ${db.level} of 10`);
  $('glevel').textContent=`You: level ${db.level}, ${LEVELS[db.level-1].name}. Two sharp sessions in a row move you up.`}
