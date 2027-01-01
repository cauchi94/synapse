/* label ink by measured WCAG contrast: white or dark ink, whichever contrasts more with the fill.
   PAL's third slot is an optional manual override (1 = dark ink, 0 = white) that beats the computed value. */
const relLum=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)};
const contrast=(a,b)=>{const x=relLum(a),y=relLum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const labelOn=h=>contrast(h,'#ffffff')>=contrast(h,'#1d1a08')?'#fff':'#1d1a08';
/* db.cones = the cones he owns: an ordered list of 2-8 distinct PAL ids. Old 4-cone saves pass through unchanged.
   T's four slots are the first four owned cones (rule drills use 2 or 4 positions); OWN is every owned cone, in order.
   If fewer than four are owned, T's spare slots borrow unowned colours only so rule-drill maps can draw; those drills
   then need more cones than owned, so their Start is disabled (needCones). */
let OWN=[],T2={};
/* ---- colour difference: OKLab distance x100, the minimum over normal vision and simulated protan and deutan
   (Machado 2009, severity 1, in linear RGB). The SIM and CVD look-alike pairs are capped low so warnings and sorting agree. */
const CVDM={p:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],
  d:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.01182,.04294,.968881]]};
const linRGB=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)})};
const oklab=([r,g,b])=>{const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const simCVD=(c,M)=>M.map(row=>Math.min(1,Math.max(0,row[0]*c[0]+row[1]*c[1]+row[2]*c[2])));
const LOOKALIKE_CAP=5,LOOK_TH=11,dCache={};/* LOOK_TH: custom pairs closer than this get the look-alike warning */
function cdist(a,b){if(a===b)return 0;const key=a<b?a+'|'+b:b+'|'+a;if(dCache[key]!=null)return dCache[key];
  const A=linRGB(PAL[a][1]),B=linRGB(PAL[b][1]),de=(x,y)=>{const p=oklab(x),q=oklab(y);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])*100};
  let d=Math.min(de(A,B),de(simCVD(A,CVDM.p),simCVD(B,CVDM.p)),de(simCVD(A,CVDM.d),simCVD(B,CVDM.d)));
  if([...SIM,...CVD].some(([x,y])=>(x===a&&y===b)||(x===b&&y===a)))d=Math.min(d,LOOKALIKE_CAP);
  return dCache[key]=d}
/* ---- order: drills use the FIRST N cones, so every prefix should be as distinct as possible (greedy max-min).
   Start with the most distinct pair, then keep adding the colour farthest from those chosen. Ties keep the previous order,
   so sorting an already sorted list changes nothing. */
function sortCones(c){if(c.length<2)return c.slice();
  let bi=0,bj=1,bd=-1;for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){const d=cdist(c[i],c[j]);if(d>bd+1e-9){bd=d;bi=i;bj=j}}
  const out=[c[bi],c[bj]],rest=c.filter((_,i)=>i!==bi&&i!==bj);
  while(rest.length){let best=0,bv=-1;rest.forEach((x,i)=>{const v=Math.min(...out.map(y=>cdist(x,y)));if(v>bv+1e-9){bv=v;best=i}});out.push(rest.splice(best,1)[0])}
  return out}
/* ---- placement: which owned colour goes on which position of a layout, so neighbouring cones differ as much as possible.
   Brute force over permutations (8! at most), best = largest minimum neighbour distance, then largest total; ties keep
   the natural order. Cached per colour list + layout. ids = the first N owned cones, in owned order. */
const pCache={};
function placeIds(ids,L){const key=L+':'+ids.join(','),nb=LAYOUTS[L].nb;if(pCache[key])return pCache[key];
  if(ids.length!==LAYOUTS[L].n)return pCache[key]=ids.slice();
  const n=ids.length,cur=[],used=[];let best=ids.slice(),bMin=-1,bSum=-1;
  const rec=()=>{if(cur.length===n){let mn=1e9,sm=0;for(const[a,b]of nb){const d=cdist(cur[a],cur[b]);if(d<mn)mn=d;sm+=d}
      if(mn>bMin+1e-9||(Math.abs(mn-bMin)<=1e-9&&sm>bSum+1e-9)){bMin=mn;bSum=sm;best=cur.slice()}return}
    for(let i=0;i<n;i++)if(!used[i]){used[i]=1;cur.push(ids[i]);rec();cur.pop();used[i]=0}};
  rec();return pCache[key]=best}
const coneObj=(id,k)=>{const q=PAL[id],ink=q[2]!=null?(q[2]?'#1d1a08':'#fff'):labelOn(q[1]);return{k,id,col:q[0],bg:q[1],dark:ink!=='#fff',blk:!!q[3]}};
function applyCones(){let c=Array.isArray(db.cones)?[...new Set(db.cones.filter(x=>typeof x==='string'&&PAL[x]))].slice(0,8):[];
  if(c.length<2)c=['red','blue','green','yellow'];c=sortCones(c);db.cones=c;
  const spare=Object.keys(PAL).filter(x=>!c.includes(x));
  /* T: the four square positions (front left, front right, back left, back right) hold cones 1-4 as placed by placeIds,
     so rule drills, tap-test quarters and the square map agree. T2: the two-target pair, cone 1 left and cone 2 right. */
  const pl=placeIds(c.length>=4?c.slice(0,4):[...c,...spare].slice(0,4),'sq4');
  SLOT.forEach((k,i)=>Object.assign(T[k],coneObj(pl[i],k)));
  T2={red:coneObj(c[0],'red'),blue:coneObj(c[1],'blue')};
  OWN=c.map((id,i)=>coneObj(id,'c'+i))}
/* the colours a drill calls: its first n owned cones (keys match the position meaning for 2 and 4) */
const coneList=n=>n===2?[T2.red,T2.blue]:n===4?SLOT.map(k=>T[k]):OWN.slice(0,n);
/* a layout's cones in position order (null where a cone is not owned yet) */
const placed=L=>{const n=LAYOUTS[L].n,have=db.cones.length;if(have<n)return OWN.slice(0,n).concat(Array(n-Math.min(n,have)).fill(null));
  const cl=coneList(n);return placeIds(db.cones.slice(0,n),L).map(id=>cl.find(t=>t.id===id))};
/* custom colours: db.custom = [{id:'c-<n>',name,hex}], registered in PAL so sorting, placement, ink, cues, Stroop and voice all treat
   them like presets. A very dark one gets the same light ring as black. Old saves that owned the grey preset get a custom "Grey". */
function regCustom(x){PAL[x.id]=[x.name,x.hex,undefined,contrast(x.hex,'#161616')<1.6?1:0]}
function clearColourCaches(){for(const k in dCache)delete dCache[k];for(const k in pCache)delete pCache[k]}
const newCid=()=>'c-'+(1+Math.max(0,...db.custom.map(x=>+x.id.slice(2)||0)));
function syncCustom(){Object.keys(PAL).forEach(k=>{if(!PRESETS.includes(k))delete PAL[k]});
  db.custom=Array.isArray(db.custom)?db.custom.filter(x=>x&&/^c-\d+$/.test(x.id)&&/^#[0-9a-f]{6}$/i.test(x.hex)&&typeof x.name==='string'&&x.name.trim())
    .map(x=>({id:x.id,name:x.name.trim().slice(0,16),hex:x.hex.toUpperCase()})):[];
  if(Array.isArray(db.cones)&&db.cones.includes('grey')){let g=db.custom.find(x=>x.name==='Grey'&&x.hex==='#ABA9A4');
    if(!g){g={id:newCid(),name:'Grey',hex:'#ABA9A4'};db.custom.push(g)}db.cones=db.cones.map(x=>x==='grey'?g.id:x)}
  db.custom.forEach(regCustom);clearColourCaches()}
syncCustom();
{const before=JSON.stringify(db.cones);applyCones();if(JSON.stringify(db.cones)!==before)persist()}
