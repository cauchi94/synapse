/* ---------- the welcome: a brain made of nerve fibres, the way a nerve-tract scan shows one ----------
   x = right, y = front, z = up, about 1 from the middle to the edge. Fibres grow from the stem outwards, signals run along them,
   a finger turns it, and a tap fires the fibres under it. The colours are your cones'. lit = how much of it has colour: your level. */
/* the S of the app's icon: four strands in the cones' colours, each in two halves that stop short of each other. Units: 256 wide. */
const S_RGB=()=>(theme.dark?['#4d8bff','#ff5148','#ffc700','#1fb877']:['#1d5bd1','#e02b26','#ffc700','#0b7f4a']).map(hexRgb),S_END=[10,-6,8,-4];
/* a point on strand i: b = bottom half, u = 0 at the outer end and 1 at the gap, off = beside the middle of the strand, join = 1 closes the gap */
function sAt(i,b,u,off=0,join=0){const o=(i-1.5)*18+off,R=b?47-o:47+o,g=13*47/R*(1-join),a0=b?152+S_END[3-i]:-28-S_END[i],a1=b?-90+g:-270+g,a=(a0+(a1-a0)*u)*Math.PI/180;return[R*Math.cos(a),(b?47:-47)+R*Math.sin(a)]}
const ease=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2;
class Brain{
  constructor(cv){this.cv=cv;this.g=cv.getContext('2d');this.yaw=-1.15;this.vy=0;this.zoom=new Spring(1,14);this.sig=[];this.lit=1;
    let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,R=(a,b)=>a+(b-a)*r(),F=[];
    /* the cortex: where a direction meets the outside */
    const skin=(x,y,z,k=1)=>{const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;let p=[x*.7*k,y*(y>0?.95:.98)*k,z*(z>0?.7:.5)*k+.1];if(p[2]<-.05&&p[1]<-.35)p[2]*=.4;return p};
    const add=(pts,c,d)=>{const P=[];for(let i=0;i<=22;i++){const u=i/22*(pts.length-1),k=Math.min(pts.length-2,Math.floor(u)),t=u-k,a=pts[Math.max(0,k-1)],b=pts[k],e=pts[k+1],h=pts[Math.min(pts.length-1,k+2)];
        P.push([0,1,2].map(j=>.5*(2*b[j]+(e[j]-a[j])*t+(2*a[j]-5*b[j]+4*e[j]-h[j])*t*t+(3*b[j]-a[j]-3*e[j]+h[j])*t*t*t)))}F.push({P,c,d:d+r()*.5,n:r()})};
    for(const k of[-1,1]){
      for(let i=0;i<38;i++){const e=skin(k*R(.1,1),R(-.8,.95),R(.3,1.2));add([[R(-.07,.07),-.47+R(-.06,.06),-.86],[k*R(.02,.11),-.33+R(-.04,.04),-.48],[k*R(.08,.24),-.12+e[1]*.14,-.06],[e[0]*.72,e[1]*.7,e[2]*.62],e],'blue',0)}
      for(let i=0;i<44;i++){const x=k*R(.14,.56),z=R(.26,.56),a=skin(x*1.4,R(-1,-.75),R(-.1,.6)),b=skin(x*1.2,R(.75,1),R(-.35,.5));add([a,[x,-.48,z-.06],[x,.05,z+R(-.03,.06)],[x,.52,z-.12],b],'green',.55)}
      for(let i=0;i<46;i++){const x=k*R(.34,.58),q=R(0,1);add([[x*.8,R(-.97,-.8),R(-.02,.24)],[x,-.5,R(-.12,.02)],[x*1.05,-.05,-.2-q*.17],[x,.3,-.27-q*.16],[x*.9,R(.46,.6),R(-.34,-.2)]],'purple',.6)}
      for(let i=0;i<34;i++){const a=R(-.3,1.7),e=[k*R(.05,.44),-.6-.27*Math.cos(a-.5),-.42-.2*Math.sin(a)];add([[k*.05,-.44,-.6],[k*.1,-.5,-.44],[e[0]*.7,(e[1]-.5)/2,(e[2]-.42)/2],e],'yellow',.35)}
      for(let i=0;i<120;i++){const th=R(-.35,3.4),w=R(.1,.2),x=k*R(.08,.9),q=t=>skin(x,Math.cos(t)*1.05,Math.sin(t)*1.05),a=q(th-w),b=q(th+w),m=q(th).map(v=>v*R(.74,.86));add([a,m,b],r()<.55?'pink':'orange',1)}}
    for(let i=0;i<64;i++){const y=R(-.72,.78),q=()=>skin(R(.12,1),y*1.25+R(-.15,.15),R(.35,1.1)),a=q(),b=q();a[0]*=-1;add([a,[a[0]*.5,y*.7,a[2]*.62],[0,y*.55,.2],[b[0]*.5,y*.7,b[2]*.62],b],'red',.4)}
    /* every fibre has its place in the S: one of four strands, the top or the bottom half */
    F.forEach((f,i)=>{f.s=i%4;f.b=i>>2&1;f.o=(r()-.5)*11});
    this.F=F;new ResizeObserver(()=>this.size()).observe(cv)}
  size(){this.w=this.cv.clientWidth;this.h=this.cv.clientHeight;const d=Math.min(2,devicePixelRatio||1,Math.sqrt(3e6/(this.w*this.h||1)));/* a big screen gets fewer pixels, so it stays smooth */const e=$('hello'),h=e.querySelector('h1');this.aw=this.w;this.ah=this.h;/* the part that is free of words */if(e.classList.contains('first')){if(this.w>this.h&&this.h<=500)this.aw=this.w/2;else this.ah=h.offsetTop}this.cv.width=this.w*d;this.cv.height=this.h*d;this.d=d;if(this.w&&this.t0)this.draw()}
  play(o={}){this.t0=performance.now();this.c=0;this.ev=[];this.sig=[];this.zoom.set(14).jump(calm()?1:.8);this.zoom.to(1);this.fast=o.fast||1;this.m=this.j=this.x=null;this.sOnly=!!o.sOnly;this.lit=o.lit??1;this.live=true;this.size();let last=0;
    const f=t=>{if(!this.live||!this.cv.clientWidth)return;const h=Math.min(.04,(t-(last||t))/1000);this.c+=Math.min(.1,(t-(last||t))/1000);last=t;while(this.ev[0]&&this.ev[0][0]<=this.c)this.ev.shift()[1]();if(!this.live)return;this.zoom.step(h/2);this.zoom.step(h/2);
      if(!this.held){this.yaw+=(calm()?0:.16*h)+this.vy*h;this.vy*=Math.exp(-h*2.4)}this.draw();if(calm()&&!this.held&&Math.abs(this.vy)<.01){setTimeout(()=>requestAnimationFrame(f),200)}else requestAnimationFrame(f)};requestAnimationFrame(f)}
  stop(){this.live=false}
  /* the fibres gather into the S (m), the signal jumps the gap and closes it (j), and the strands run on into the path on Home (x). In seconds from now, each as [start, length].
     The clock (c) counts frames that were drawn, not real time, so a slow computer shows a slower S, never a missing one. */
  gather(m,j,x){const at=k=>k&&[this.c+k[0],k[1]];this.m=at(m);this.j=at(j);this.x=at(x)}
  after(s,f){this.ev.push([this.c+s,f]);this.ev.sort((a,b)=>a[0]-b[0])}
  part(k){return k?clamp((this.c-k[0])/k[1],0,1):0}
  drawS(a,j,x){const g=this.g,C=S_RGB(),U=Math.min(this.aw*.95,this.ah*.62)/256,ox=this.aw/2,oy=this.ah*.47,L=db.level-1,gap=ease(clamp(j*2-1,0,1)),P=(i,b,u)=>{const[X,Y]=sAt(i,b,u,0,gap);return[ox+X*U,oy+Y*U]};
    const dx=x?big.cv.getBoundingClientRect().left-this.cv.getBoundingClientRect().left:0;
    for(let i=0;i<4;i++){const e=x?ease(clamp(x*1.35-i*.09,0,1)):0,pts=[];
      for(const b of[0,1])for(let k=0;k<=26;k++){const p=P(i,b,b?1-k/26:k/26);if(e){const v=(b*27+k)/53,[q0,q1]=big.spot(Math.max(0,L-.1-v*1.25));p[0]+=(q0+dx-p[0])*e;p[1]+=(q1-p[1])*e}pts.push(p)}
      g.strokeStyle=`rgba(${C[i]},${a*(1-clamp(x*3-2,0,1))})`;g.lineWidth=14*U*(1-e)+Math.max(3,big.w?big.f*.05:4)*e;
      for(const[s,n]of gap>.98?[[0,54]]:[[0,27],[27,54]]){g.beginPath();for(let k=s;k<n;k++)g[k===s?'moveTo':'lineTo'](...pts[k]);g.stroke()}}
    /* the spark: across all four strands at once */
    if(j>0&&j<1){const q=Math.sin(Math.PI*j);for(let i=0;i<4;i++){const A=P(i,0,1),B=P(i,1,1),k=clamp(j*2.2-i*.12,0,1),X=A[0]+(B[0]-A[0])*k,Y=A[1]+(B[1]-A[1])*k,r=U*15*q,s=g.createRadialGradient(X,Y,0,X,Y,r+.1);s.addColorStop(0,'#fff');s.addColorStop(.35,`rgba(${theme.acc},.9)`);s.addColorStop(1,`rgba(${theme.acc},0)`);g.fillStyle=s;g.beginPath();g.arc(X,Y,r,0,7);g.fill()}}}
  fire(x,y){const near=this.F.map(f=>{let d=1e9,at=0;if(f.q)f.q.forEach((p,i)=>{const e=Math.hypot(p[0]-x,p[1]-y);if(e<d){d=e;at=i/22}});return[d,at,f]}).sort((a,b)=>a[0]-b[0]).slice(0,26);
    if(near[0][0]<70)near.forEach(([d,at,f],i)=>{this.sig.push({f,u:at,v:1.5,w:i*.012},{f,u:at,v:-1.5,w:i*.012})})}
  draw(){const g=this.g,T=calm()?9:(performance.now()-this.t0)/1000*this.fast,c=Math.cos(this.yaw),s=Math.sin(this.yaw),cp=Math.cos(.16),sp=Math.sin(.16),K=Math.min(this.aw*.44,this.ah*.5)*this.zoom.x,ox=this.aw/2,oy=this.ah*.47;if(!this.w||!theme.bg)return;
    const m=this.sOnly?1:this.part(this.m),j=this.part(this.j),x=this.part(this.x),solid=clamp(m*4-3,0,1),U=Math.min(this.aw*.95,this.ah*.62)/256,SC=S_RGB();
    if(m===1){g.setTransform(this.d,0,0,this.d,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,this.w,this.h);g.lineCap=g.lineJoin='round';this.drawS(1,j,x);return}
    const now=performance.now(),dt=Math.min(.05,(now-(this.ld||now))/1000);this.ld=now;
    for(const f of this.F){let z=0;f.q=f.P.map(([x,y,h])=>{const X=x*c-y*s,Y=x*s+y*c,Z=h*cp-Y*sp,D=Y*cp+h*sp,p=3.4/(3.4+D);z+=D;return[ox+X*K*p,oy-Z*K*p]});f.z=z/23;
      f.k=m?ease(clamp(m*1.75-f.n*.55,0,1)):0;if(f.k)for(let i=0;i<=22;i++){const[X,Y]=sAt(f.s,f.b,i/22,f.o),q=f.q[i];q[0]+=(ox+X*U-q[0])*f.k;q[1]+=(oy+Y*U-q[1])*f.k}}
    this.F.sort((a,b)=>b.z-a.z);g.setTransform(this.d,0,0,this.d,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,this.w,this.h);g.lineCap=g.lineJoin='round';g.globalCompositeOperation=m>.35?'source-over':theme.dark?'lighten':'multiply';
    const grey=theme.line,line=(q,a,b)=>{g.beginPath();const A=a*22,B=b*22,at=u=>{const i=Math.min(21,Math.floor(u)),t=u-i;return[q[i][0]+(q[i+1][0]-q[i][0])*t,q[i][1]+(q[i+1][1]-q[i][1])*t]};g.moveTo(...at(A));for(let i=Math.floor(A)+1;i<B;i++)g.lineTo(...q[i]);g.lineTo(...at(B));g.stroke()};
    for(const f of this.F){const u=clamp((T-f.d)/1.1,0,1);if(!u)continue;const near=clamp(.5-f.z*.75,0,1),on=f.n<this.lit,k=(on?hexRgb(PAL[f.c][1]):grey).map((v,i)=>v+(SC[f.s][i]-v)*f.k);g.strokeStyle=`rgba(${k},${((on?.16:.3)+near*.5)*(1-f.k)+.75*f.k})`;g.lineWidth=(.7+near*1.3)*Math.min(1.5,K/170)*(1-f.k)+2.4*U*f.k;line(f.q,0,1-(1-u)**3)}
    if(solid)this.drawS(solid,0,0);
    if(!calm()&&!m&&T>1.1&&Math.random()<dt*16){const f=pick(this.F);if(f.n<this.lit&&f.P.length&&!/pink|orange/.test(f.c))this.sig.push({f,u:0,v:.9+Math.random()*.6,w:0})}
    g.globalCompositeOperation='source-over';this.sig=this.sig.filter(o=>{if(o.w>0){o.w-=dt;return true}o.u+=o.v*dt;const a=clamp(o.u,0,1),b=clamp(o.u-Math.sign(o.v)*.2,0,1);if(a===b)return Math.abs(o.u-.5)<.75&&(o.v>0?o.u<1:o.u>0);
      g.strokeStyle=`rgba(${theme.acc},.95)`;g.lineWidth=2.4*Math.min(1.6,K/170);line(o.f.q,Math.min(a,b),Math.max(a,b));const e=o.f.q[Math.round(a*22)];g.fillStyle=theme.dark?'#fff':rgbCss(theme.acc);g.beginPath();g.arc(e[0],e[1],2.8*Math.min(1.6,K/170),0,7);g.fill();return true})}
}
const brain=new Brain($('brain'));
{const cv=$('brain');let p=null;
  cv.onpointerdown=e=>{brain.held=true;brain.vy=0;p={x:e.clientX,y:e.clientY,at:brain.yaw,t:e.timeStamp,lx:e.clientX};grip(cv,e)};
  cv.onpointermove=e=>{if(!p)return;brain.yaw=p.at+(e.clientX-p.x)/130;const h=e.timeStamp-p.t;if(h>0)brain.vy=clamp((e.clientX-p.lx)/130/(h/1000),-6,6);p.t=e.timeStamp;p.lx=e.clientX};
  cv.onpointerup=cv.onpointercancel=e=>{if(!p)return;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<8){brain.vy=0;const r=cv.getBoundingClientRect();brain.fire(e.clientX-r.left,e.clientY-r.top)}else if(e.timeStamp-p.t>60)brain.vy=0;p=null;brain.held=false}}
/* the opening. First time: the brain grows, turns into the S by itself, and the S waits for "Get started". Once a day: the brain, lit as far as you have come, gathers into the S.
   Any other time: the S at once, as on the icon. The S stands still, the signal jumps the gap, it stands whole, and then the strands run on into your path. A tap skips it.
   With reduced motion nothing moves: the S takes the brain's place, and its gap closes. */
let helloDone=null,helloT=[],helloOn=false,helloLed=false;
function hello(kind,then){const e=$('hello'),first=kind==='first',short=kind==='short';helloDone=then;helloT=[];helloOn=helloLed=false;e.classList.remove('leave','gone');e.classList.toggle('first',first);showPage('hello');if(first)brain.yaw=-1.15;
  brain.play({lit:first?1:Math.max(.06,(db.level-1+linkNow())/10),fast:first?1:2.4,sOnly:short});
  if(calm()){const s=short?0:first?1500:900;helloT=[setTimeout(helloForm,s)];if(!first)helloT.push(setTimeout(helloEnd,s+(short?1e3:1800)));return}
  if(first){const go=()=>{if(brain.held)brain.after(.5,go);else helloForm(1.6,.6)};brain.after(2.1,go)}
  else if(short)helloLead(helloForm(0,.35)+.35);else brain.after(.8,()=>helloLead(helloForm(1.3,.5)+.5))}
/* the brain becomes the S. m = how long the fibres take to gather, still = how long the S stands before the signal. Gives back when the S is whole, in seconds from now */
function helloForm(m,still){if(helloOn||!helloDone)return 0;helloOn=true;
  if(calm()){const s=brain.sOnly?500:900;brain.sOnly=true;brain.draw();helloT.push(setTimeout(()=>{brain.j=[-1,1];brain.draw()},s));return 0}
  brain.gather([0,m||.01],[m+still,.45]);return m+still+.45}
/* the S leads on, s seconds from now: into the path on Home, or to the next page of the first run */
function helloLead(s){if(helloLed||!helloDone)return;helloLed=true;const home=db.onboarded,e=$('hello');
  if(home){brain.x=[brain.c+s,.75];brain.after(s,()=>{e.classList.add('clear');big.ready()})}brain.after(s+(home?.55:.1),helloEnd);helloT.push(setTimeout(helloEnd,15e3))}
function helloEnd(){if(!helloDone)return;const f=helloDone,e=$('hello');helloDone=null;helloT.forEach(clearTimeout);e.classList.remove('clear');const end=()=>{brain.stop();hidePage('hello')};if(calm()){end();f();return}
  e.classList.add('leave');f();setTimeout(end,320)}
$('hellogo').onclick=()=>{$('hello').classList.add('gone');if(calm()){if(helloOn)return helloEnd();helloForm();helloT.push(setTimeout(helloEnd,1200));return}
  helloLead(helloOn?Math.max(.15,brain.j[0]+brain.j[1]+.3-brain.c):helloForm(1.3,.5)+.4)};
$('hello').addEventListener('click',()=>{if(!$('hello').classList.contains('first'))helloEnd()});
