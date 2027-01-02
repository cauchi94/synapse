/* ---------- nerve letters: the words on the cue screens, drawn as nerve fibres that stop just short of each other ---------- */
/* each letter as lines in a box of 1 by 1. g = stop short of what it meets, h = half of that: the gap is the synapse */
const GLYPH={A:['0,1 0,0 1,0 1,1','0,.6 1,.6g'],B:['0,0 0,1 1,1 1,.5 0,.5g','0,0 1,0 1,.5'],C:['1,.22 1,0 0,0 0,1 1,1 1,.78'],D:['0,0 0,1','0,0 1,0 1,1 0,1'],E:['1,0 0,0 0,1 1,1','g0,.5 .9,.5'],F:['1,0 0,0 0,1','g0,.5 .9,.5'],G:['1,.2 1,0 0,0 0,1 1,1 1,.55 .58,.55'],H:['0,0 0,1','1,0 1,1','0,.5 1,.5g'],I:['0,0 1,0','g.5,0 .5,1','0,1 1,1'],J:['1,0 1,1 0,1 0,.7'],K:['0,0 0,1','1,0 0,.54g','g.38,.36 1,1'],L:['0,0 0,1 1,1'],M:['0,1 0,0 1,0 1,1','g.5,0 .5,.75'],N:['0,1 0,0 1,1g','1,1 1,0'],O:['.5,0 1,0 1,1 0,1 0,0 .5,0'],P:['0,1 0,0 1,0 1,.56 0,.56g'],Q:['.5,0 1,0 1,1 0,1 0,0 .5,0','.58,.64 .98,1'],R:['0,1 0,0 1,0 1,.54 0,.54g','g.45,.54 1,1'],S:['1,.16 1,0 0,0 0,.5 .5,.5h','.5,.5h 1,.5 1,1 0,1 0,.84'],T:['0,0 1,0','g.5,0 .5,1'],U:['0,0 0,1 1,1 1,0'],V:['0,0 .5,1 1,0'],W:['0,0 0,1 1,1 1,0','g.5,1 .5,.4'],X:['0,0 1,1','1,0 .5,.5g','g.5,.5 0,1'],Y:['0,0 0,.5 1,.5 1,0','g.5,.5 .5,1'],Z:['0,0 1,0 0,1 1,1'],
0:['.5,0 1,0 1,1 0,1 0,0 .5,0'],1:['.1,.2 .6,0 .6,1'],2:['0,.16 0,0 1,0 1,.5 0,.5 0,1 1,1'],3:['0,0 1,0 1,1 0,1','g1,.5 .25,.5'],4:['0,0 0,.62 1,.62g','1,0 1,1'],5:['1,0 0,0 0,.46 1,.46 1,1 0,1'],6:['1,0 0,0 0,1 1,1 1,.5 0,.5g'],7:['0,0 1,0 .35,1'],8:['.5,0 1,0 1,1 0,1 0,0 .5,0','0,.5 1,.5'],9:['0,1 1,1 1,0 0,0 0,.5 1,.5g'],'−':['.1,.5 .9,.5'],'-':['.1,.5 .9,.5'],'+':['0,.5 1,.5','.5,.33 .5,.67'],'?':['0,.2 0,0 1,0 1,.5 .5,.5 .5,.7','.5,1 .5,1']};
const GLYPH_W={M:1.55,W:2,N:1.25,I:.8,1:.7,'−':.7,'-':.7};
function fibre(ch,x,y,w,h,W,gap){const out=[];for(const s of GLYPH[ch]||[]){let A=s[0]==='g',B=/g$/.test(s),H1=/^[\d.,]+h /.test(s),H2=/h$/.test(s);const P=s.replace(/[gh]/g,'').trim().split(' ').map(p=>{const[a,b]=p.split(',').map(Number);return[x+a*w,y+b*h]});
  const cut=(a,b,d)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,k=Math.min(d,L*.8)/L;a[0]+=(b[0]-a[0])*k;a[1]+=(b[1]-a[1])*k},n=P.length-1;
  if(A)cut(P[0],P[1],W+gap);if(B)cut(P[n],P[n-1],W+gap);if(H1)cut(P[0],P[1],(W+gap)/2);if(H2)cut(P[n],P[n-1],(W+gap)/2);
  let d=`M${P[0].map(v=>v.toFixed(1))}`;for(let i=1;i<n;i++){const p=P[i],a=P[i-1],b=P[i+1],la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),r=Math.min(W*1.15,la*.5,lb*.5),q=(u,l)=>[p[0]+(u[0]-p[0])*r/l,p[1]+(u[1]-p[1])*r/l].map(v=>v.toFixed(1));d+=`L${q(a,la)}Q${p.map(v=>v.toFixed(1))} ${q(b,lb)}`}
  out.push(d+`L${P[n].map(v=>(v+.01).toFixed(2))}`)}return out.join('')}
/* one line of letters in a box; W = how thick a fibre is, gap = the synapse */
function fibres(t,x,y,w,h,W,gap){const L=[...t],u=L.reduce((a,c)=>a+(GLYPH_W[c]||1),0),sp=W*(L.length>3?.72:.6),free=w-W*L.length-sp*(L.length-1);let X=x+W/2,d='';
  for(const c of L){const cw=free*(GLYPH_W[c]||1)/u;d+=fibre(c,X,y+W/2,cw,h-W,W,gap);X+=cw+W+sp}return d}
/* a word as a picture that fills w by h. Few letters are taller, and never wider than they are high.
   hollow = tubes (go the other way), low = a dark edge (a pale word on a pale page), fill = the share of the height to use */
function sign(text,w,h,{hollow=false,low=false}={}){const lines=String(text).toUpperCase().split('|').map(l=>l.replace(/ /g,'')),k=lines.length,n=Math.max(...lines.map(l=>[...l].length));
  const H=k>1?h/(k+.16*(k-1)):h*[1,1,.91,.84][n]||h*.75,bw=Math.min(w*(n>1?1:.8),n*H*(n>1?.74:.66)),W=Math.min(bw/n*(n>2?.29:n>1?.266:.23),H*.17),gap=Math.max(W*.34,w*.02)+(low?W*.2:0),e=low?W*.16:0;
  const top=(h-(k>1?h:H))/2,d=lines.map((l,i)=>{const m=[...l].length,lw=k>1?bw*Math.max(m/n,.55):bw;return fibres(l,(w-lw)/2+e,top+i*H*1.16+e,lw-2*e,H-2*e,W,gap)}).join('');
  const p=(c,s)=>`<path d="${d}" stroke="${c}" stroke-width="${s.toFixed(1)}"/>`;
  return`<svg class="sg" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${low?p('var(--edge-ink,var(--ink))',W+2*e):''}${p('currentColor',W)}${hollow?p('var(--sb,var(--rb))',W*.46):''}</svg>`}
/* the picture, with its word beside it for screen readers */
const signText=(text,...a)=>`<span class="vh">${esc(String(text).replace(/\|/g,' '))}</span>${sign(text,...a)}`;
