/* ---------- the court: one small 3D drawing of a floor, your cones, and what stands in the middle ----------
   Used on Home, a drill's page, the builder, the guide, Settings and Progress. Distances on the floor are in units of
   "one cone away": x = right, y = ahead, z = up, you at 0,0. Everything that moves is a spring, so a touch can catch it half way.
   The drawing stops as soon as nothing moves. */
class Spring{
  /* k = how stiff; z = damping, 1 = no bounce */
  constructor(x,k=170,z=1){this.x=this.t=x;this.v=0;this.set(k,z)}
  set(k,z=1){this.k=k;this.c=2*z*Math.sqrt(k);return this}
  to(t){this.t=t;if(calm()){this.x=t;this.v=0}}
  jump(x){this.x=this.t=x;this.v=0}
  step(h){this.v+=((this.t-this.x)*this.k-this.v*this.c)*h;this.x+=this.v*h}
  get rest(){return Math.abs(this.t-this.x)<.0006&&Math.abs(this.v)<.004}
}
const hexRgb=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]},rgbCss=c=>`rgb(${c.map(v=>Math.round(v))})`;

/* the page's colours, for the canvas; read again when the phone turns dark or light */
let theme={};
const courts=[];
function readTheme(){const d=document.createElement('i'),g=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true});
  d.style.setProperty('transition','none','important');/* with reduced motion everything fades for 10 ms, and the colour read would be the one before */
  document.body.append(d);
  for(const k of['bg','ink','line','acc','onacc']){d.style.color=`var(--${k})`;g.fillStyle=getComputedStyle(d).color;g.fillRect(0,0,1,1);theme[k]=[...g.getImageData(0,0,1,1).data].slice(0,3)}
  d.remove();theme.dark=theme.bg[0]<90;courts.forEach(c=>c.wake())}

/* a disc cone from the floor up: [radius, height], and the way each band of it faces */
const CONE=[[1,0],[1,.03],[.955,.065],[.88,.12],[.79,.2],[.71,.3],[.635,.405],[.565,.49],[.5,.54],[.44,.55],[.385,.52]],RIM=CONE.length-1,
  BAND=CONE.slice(1).map(([a,b],i)=>{const[c,d]=CONE[i],l=Math.hypot(c-a,b-d);return[(b-d)/l,(c-a)/l]}),
  SIDES=56,TURN=[...Array(SIDES+1)].map((_,i)=>[Math.cos(i*2*Math.PI/SIDES),Math.sin(i*2*Math.PI/SIDES)]),
  LIGHT=(v=>{const l=Math.hypot(...v);return v.map(a=>a/l)})([-.55,.25,.9]),
  EYE=3.3,HOME_PITCH=.86,TOP_PITCH=1.5;
const COURT_FONT="'Stack Sans Notch',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,system-ui,sans-serif";

class Court{
  /* centre: 'puck' (the Start button), 'ball' (you) or none; maxw = widest the court is drawn for; feet = a ring under every place */
  constructor(cv,o={}){Object.assign(this,{centre:'ball',maxw:380,feet:false},o);this.cv=cv;this.g=cv.getContext('2d');this.slots=[];
    this.pitch=new Spring(HOME_PITCH,90);this.yaw=new Spring(0,120);this.scale=new Spring(1,90);this.cy=new Spring(o.cy||.5,90);
    this.far=new Spring(1,200,.7);this.puckR=new Spring(.33,120);this.puckH=new Spring(.13,500,.6);this.youX=new Spring(0,150,.9);this.youZ=new Spring(0,260,.7);this.youY=new Spring(0,150,.9);this.ring=new Spring(0,60);
    this.springs=[this.pitch,this.yaw,this.scale,this.cy,this.far,this.puckR,this.puckH,this.youX,this.youY,this.youZ,this.ring];
    this.txt='';this.arc=null;this.arcEvery=0;this.measure=false;this.off=false;courts.push(this);
    new ResizeObserver(()=>this.size()).observe(cv);this.size()}
  size(){const d=Math.min(2.5,devicePixelRatio||1),w=this.cv.clientWidth,h=this.cv.clientHeight;if(!w||!h)return;
    this.w=w;this.h=h;this.cv.width=w*d;this.cv.height=h*d;this.d=d;this.refit();this.draw();this.wake()}
  /* fit = how far the widest place is: the court follows when its picture gets lower or higher */
  refit(){if(this.fit)this.scale.to(Math.min(1,.86/this.fit,this.h/265))}
  /* P = places: {x,y, rgb = its cone's colour or null, arrow = a direction rather than a cone, label, hot = its label in orange, gone = only its foot shows}. drop: the cones fall in. */
  lay(P,drop){const still=calm();
    while(this.slots.length<P.length){const p=P[this.slots.length];this.slots.push({x:new Spring(p.x,110,.82),y:new Spring(p.y,110,.82),z:new Spring(still?0:1.6,150,.55),s:new Spring(p.gone?0:1,160),col:null,wait:0})}
    this.size1=Math.min(1,P.length>1?Math.min(...P.slice(1).map((p,i)=>Math.hypot(p.x-P[i].x,p.y-P[i].y)))/.46:1);/* cones close together are drawn smaller */
    this.slots.forEach((c,i)=>{const p=P[i];c.gone=!!(p&&p.gone);c.s.to(p&&!p.gone?1:0);if(!p)return;if(c.s.x<.05){c.x.x=p.x;c.y.x=p.y}
      c.x.to(p.x);c.y.to(p.y);c.arrow=!!p.arrow;c.label=p.label||'';c.hot=!!p.hot;c.to=p.rgb||null;c.col=p.rgb?c.col||[...p.rgb]:null;
      if(drop&&!still){c.z.x=1.7;c.z.v=0;c.wait=.09*i+.15}else if(!still)c.z.v=2.2+i*.1;c.z.to(0)});
    this.P=P;this.wake()}
  clear(){this.slots=[]}
  wake(){if(!this.on){this.on=true;this.last=0;requestAnimationFrame(t=>this.tick(t))}}
  tick(t){if(!this.cv.clientWidth||!this.w){this.on=false;return}
    const raw=this.last?(t-this.last)/1000:.016,h=Math.min(.032,raw);this.last=t;
    for(let s=0;s<4;s++){this.springs.forEach(a=>a.step(h/4));
      this.slots.forEach(c=>{if(c.wait>0){c.wait-=h/4;return}for(const a of[c.x,c.y,c.z,c.s])a.step(h/4);if(c.z.x<0){c.z.x=0;c.z.v*=-.32}})}
    if(this.man){if(this.man.busy)FIG.pace(raw);this.man.step(h)}
    let busy=this.springs.some(a=>!a.rest)||!!(this.man&&this.man.busy);
    this.slots.forEach(c=>{if(c.to&&c.col)c.col=c.col.map((v,i)=>v+(c.to[i]-v)*(calm()?1:Math.min(1,h*9)));
      if(c.wait>0||![c.x,c.y,c.z,c.s].every(a=>a.rest)||(c.to&&c.col&&c.to.some((v,i)=>Math.abs(v-c.col[i])>.6)))busy=true});
    this.draw();
    if(busy)requestAnimationFrame(n=>this.tick(n));
    else if(this.arc&&this.arcEvery)setTimeout(()=>{this.last=0;requestAnimationFrame(n=>this.tick(n))},this.arcEvery);
    else this.on=false}
  /* floor to screen: world() turns with the court, flat() does not */
  world(x,y,z){const c=Math.cos(this.yaw.x),s=Math.sin(this.yaw.x);return this.flat(x*c-y*s,x*s+y*c,z)}
  flat(x,y,z){const f=this.f*EYE/(EYE+y*this.cp-z*this.sp);return[this.w/2+x*f,this.oy-(y*this.sp+z*this.cp)*f,f]}
  path(p){const g=this.g;g.beginPath();p.forEach((a,i)=>i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.closePath()}
  disc(x,y,r,z){return TURN.slice(0,SIDES).map(([c,s])=>this.flat(x+r*c,y+r*s,z))}
  draw(){if(!this.w||!theme.bg)return;const g=this.g,T=theme;this.sp=Math.sin(this.pitch.x);this.cp=Math.cos(this.pitch.x);
    this.f=Math.min(this.w,this.maxw)*.415*this.scale.x;this.oy=this.h*this.cy.x;
    g.setTransform(this.d,0,0,this.d,0,0);g.clearRect(0,0,this.w,this.h);this.lines();
    const c=Math.cos(this.yaw.x),s=Math.sin(this.yaw.x),k=this.far.x,at=(x,y)=>({X:x*c-y*s,Y:x*s+y*c});
    const m=this.man,you={...(m?at(m.x,m.y):at(this.youX.x,this.youY.x)),you:true},L=this.slots.filter(o=>o.s.x>.01||o.gone).map(o=>({o,...at(o.x.x*k,o.y.x*k)}));
    if(this.measure&&L.length)this.ruler(L);
    L.forEach(p=>{if(p.o.arrow)this.arrow(p);else if(this.feet||!p.o.col)this.foot(p)});
    L.forEach(p=>{if(p.o.label&&p.o.arrow)this.label(p,p.o.label,T.ink,.2)});
    const R=.2*(this.size1||1),stand=L.filter(p=>p.o.col&&!p.o.arrow);
    stand.forEach(p=>this.shadow(p.X,p.Y,R*p.o.s.x,p.o.z.x));
    if(this.centre)stand.push(you);
    stand.sort((a,b)=>(b.you&&this.centre==='puck'?0:b.Y)-(a.you&&this.centre==='puck'?0:a.Y));
    stand.forEach(p=>p.you?(this.centre==='puck'?this.puck():m&&FIG.ok?FIG.draw(this):this.ball(p)):this.cone(p.X,p.Y,R*p.o.s.x,p.o));
    L.forEach(p=>{if(p.o.label&&!p.o.arrow)this.label(p,p.o.label,p.o.hot?T.acc:T.ink,-.3,p.o.hot)})}
  /* the floor's lines fade into the distance */
  lines(){const g=this.g,T=theme,top=this.flat(0,1.7,0)[1],bot=Math.max(this.oy+1,this.flat(0,-1.3,0)[1]),gr=g.createLinearGradient(0,top,0,bot),ln=a=>`rgba(${T.line},${a})`;
    gr.addColorStop(0,ln(0));gr.addColorStop(.3,ln(1));gr.addColorStop(.72,ln(1));gr.addColorStop(1,ln(0));g.strokeStyle=gr;g.lineWidth=2;g.lineJoin='round';
    const run=p=>{g.beginPath();p.forEach((a,i)=>{const b=this.world(a[0],a[1],0);i?g.lineTo(b[0],b[1]):g.moveTo(b[0],b[1])});g.stroke()};
    run([[-1.35,-1.6],[-1.35,1.6],[1.35,1.6],[1.35,-1.6],[-1.35,-1.6]]);run([[-1.35,0],[1.35,0]]);this.path(this.disc(0,0,.6,0));g.stroke();
    if(this.ring.x>.004){const a1=Math.min(1,this.ring.x)*2*Math.PI,n=Math.max(2,Math.ceil(64*this.ring.x));g.beginPath();
      for(let i=0;i<=n;i++){const a=i/n*a1,p=this.world(.6*Math.sin(a),.6*Math.cos(a),0);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}
      g.strokeStyle=rgbCss(T.acc);g.lineWidth=5;g.lineCap='round';g.stroke()}}
  /* a dotted line to the cone the distance is measured to: the nearest one on screen, a little to the left */
  ruler(L){const g=this.g,b=L.reduce((a,p)=>p.Y+p.X*.3<a.Y+a.X*.3?p:a),len=Math.hypot(b.X,b.Y);if(len<.5)return;
    const u=b.X/len,v=b.Y/len,p=this.flat(u*.2,v*.2,0),q=this.flat(u*(len-.26),v*(len-.26),0);
    g.strokeStyle=rgbCss(theme.ink);g.lineWidth=4;g.lineCap='round';g.setLineDash([.1,10]);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();g.setLineDash([])}
  /* where a direction is, rather than a cone */
  arrow({X,Y,o}){const a=Math.atan2(X,Y),c=Math.cos(a),s=Math.sin(a),z=o.z.x*.25,n=.27*o.s.x*(this.P&&this.P.length>6?.8:1);
    this.path([[-.28,-1],[.28,-1],[.28,.05],[.8,.05],[0,1],[-.8,.05],[-.28,.05]].map(([x,y])=>{x*=n;y*=n;return this.flat(X*.84+x*c+y*s,Y*.84-x*s+y*c,z)}));
    this.g.fillStyle=rgbCss(theme.ink);this.g.fill()}
  /* an empty place: no cone there yet */
  foot({X,Y,o}){const g=this.g,c=o.to;this.path(this.disc(X,Y,.165*(this.size1||1),0));g.lineWidth=3;
    g.strokeStyle=c?`rgba(${c.every(v=>v>225)||(theme.dark&&c.every(v=>v<60))?theme.line.map(v=>theme.dark?v*1.4:v*.9):c},.6)`:rgbCss(theme.line.map(v=>theme.dark?v*1.4:v*.85));
    if(!c)g.setLineDash([6,6]);g.stroke();g.setLineDash([])}
  label({X,Y},t,c,dy,bold){const g=this.g,p=this.flat(X*(dy>0?.84:1),Y*(dy>0?.84:1)+(dy>0?-.34:dy),0);g.textAlign='center';g.textBaseline='alphabetic';g.font=`${bold?700:500} 17px ${COURT_FONT}`;g.fillStyle=rgbCss(c);g.fillText(t,p[0],p[1]+14)}
  shadow(x,y,r,z){if(r<.01)return;const g=this.g,o=.08+z*.5,p=this.flat(x+o*r*5,y-o*.45*r*5,0),R=r*(1.35+z*.5)*p[2],a=(theme.dark?.55:.3)/(1+z*3);
    g.save();g.translate(p[0],p[1]);g.scale(1,Math.max(.2,this.sp));const s=g.createRadialGradient(0,0,R*.35,0,0,R*1.15);
    s.addColorStop(0,`rgba(30,24,18,${a})`);s.addColorStop(1,'rgba(30,24,18,0)');g.fillStyle=s;g.beginPath();g.arc(0,0,R*1.2,0,7);g.fill();g.restore()}
  cone(x,y,r,o){if(r<.01)return;o.at=this.flat(x,y,.05);const g=this.g,z=o.z.x,col=o.col,eye=[0,-EYE*this.cp,EYE*this.sp],R=CONE.map(([a,b])=>TURN.map(([u,v])=>this.flat(x+r*a*u,y+r*a*v,z+r*b)));
    g.lineWidth=.8;g.lineJoin='round';this.path(R[RIM]);g.fillStyle=rgbCss(col.map(v=>v*.34));g.fill();
    g.save();this.path(R[RIM]);g.clip();this.path(this.disc(x,y,r*.5,z));g.fillStyle=rgbCss(theme.bg.map(v=>v*(theme.dark?1:.72)));g.fill();g.restore();/* a glimpse of floor through the hole */
    for(let b=0;b<RIM;b++){const[a,hh]=CONE[b],[nr,nz]=BAND[b],ao=.8+.2*Math.min(1,hh*4);
      for(let i=0;i<SIDES;i++){const u=(TURN[i][0]+TURN[i+1][0])/2,v=(TURN[i][1]+TURN[i+1][1])/2,nx=nr*u,ny=nr*v,vx=eye[0]-x-r*a*u,vy=eye[1]-y-r*a*v,vz=eye[2]-z-r*hh;
        if(nx*vx+ny*vy+nz*vz<=0)continue;
        const vl=Math.hypot(vx,vy,vz),lit=Math.max(0,nx*LIGHT[0]+ny*LIGHT[1]+nz*LIGHT[2]),hx=LIGHT[0]+vx/vl,hy=LIGHT[1]+vy/vl,hz=LIGHT[2]+vz/vl,
          shine=Math.pow(Math.max(0,(nx*hx+ny*hy+nz*hz)/Math.hypot(hx,hy,hz)),30)*110,m=(.56+.56*lit)*ao;
        g.fillStyle=g.strokeStyle=`rgb(${col.map(q=>Math.min(255,q*m+shine)|0)})`;
        const A=R[b][i],B=R[b][i+1],C=R[b+1][i+1],E=R[b+1][i];g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.lineTo(C[0],C[1]);g.lineTo(E[0],E[1]);g.closePath();g.fill();g.stroke()}}
    if(theme.dark&&col.every(v=>v<70)){this.path(R[1]);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1.5;g.stroke()}}/* a black cone on the dark page */
  ball({X,Y}){const g=this.g;this.shadow(X,Y,.09,0);const p=this.flat(X,Y,.1+Math.max(0,this.youZ.x)),r=.1*p[2],D=theme.dark,b=g.createRadialGradient(p[0]-r*.35,p[1]-r*.45,r*.08,p[0],p[1],r);
    b.addColorStop(0,D?'#fff':'#8a817a');b.addColorStop(.35,D?'#eee6df':'#3a322d');b.addColorStop(1,D?'#9a9089':'#120d0a');g.fillStyle=b;g.beginPath();g.arc(p[0],p[1],r,0,7);g.fill()}
  /* the Start button. In a countdown the same puck carries the number and a ring of the time left. */
  puck(){const g=this.g,r=this.puckR.x,h=Math.max(.01,this.puckH.x),A=this.off?theme.line.map(v=>theme.dark?v*1.1:v*.92):theme.acc,s0=this.flat(.06,-.05,0),Q=r*1.3*s0[2];
    g.save();g.translate(s0[0],s0[1]);g.scale(1,Math.max(.2,this.sp));const s=g.createRadialGradient(0,0,Q*.6,0,0,Q);
    s.addColorStop(0,`rgba(40,20,8,${theme.dark?.6:.34})`);s.addColorStop(1,'rgba(40,20,8,0)');g.fillStyle=s;g.beginPath();g.arc(0,0,Q,0,7);g.fill();g.restore();
    const lo=this.disc(0,0,r,0),hi=this.disc(0,0,r,h);
    for(let i=0;i<SIDES;i++){const n=(i+1)%SIDES;if(TURN[i][1]>.15)continue;this.path([lo[i],lo[n],hi[n],hi[i]]);g.fillStyle=g.strokeStyle=rgbCss(A.map(v=>v*(.55+.25*Math.max(0,-TURN[i][0]))));g.lineWidth=.8;g.fill();g.stroke()}
    const c=this.flat(0,0,h),R=r*c[2];this.path(hi);const t=g.createLinearGradient(c[0]-R,c[1]-R*this.sp,c[0]+R,c[1]+R*this.sp);
    t.addColorStop(0,rgbCss(A.map(v=>Math.min(255,v*1.06+8))));t.addColorStop(1,rgbCss(A));g.fillStyle=rgbCss(A.map(v=>v+(255-v)*.3));g.fill();this.path(this.disc(0,0,r*.955,h));g.fillStyle=t;g.fill();
    g.save();g.translate(c[0],c[1]);g.scale(1,.35+.65*this.sp);g.fillStyle=g.strokeStyle=rgbCss(this.off?theme.ink:theme.onacc);g.lineCap=g.lineJoin='round';
    if(this.txt==='✓'){g.lineWidth=R*.13;g.beginPath();g.moveTo(-R*.34,R*.02);g.lineTo(-R*.08,R*.27);g.lineTo(R*.36,-R*.24);g.stroke()}
    else if(this.txt){const num=/^\d/.test(this.txt);g.font=`${num?800:700} ${num?R*(this.txt.length>3?.56:this.txt.length>2?.68:this.txt.length>1?.96:1.1):R*.5}px ${COURT_FONT}`;g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText(this.txt);
      g.fillText(this.txt,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)}
    if(this.arc){g.lineWidth=R*.07;g.beginPath();g.arc(0,0,R*.86,-Math.PI/2,-Math.PI/2+2*Math.PI*clamp(this.arc(),0,1));g.stroke()}g.restore()}
  /* you run to a place and stop just short of its cone; home() is the middle. With a person (js/figure.js) instead of the ball, how = the move, and both give the seconds it takes. */
  run(x,y,how){const k=this.far.x,l=Math.hypot(x,y),q=l?(l*k-.25)/l:0;if(this.man){const s=this.man.go(x*q,y*q,how);this.wake();return s}this.youX.to(x*q);this.youY.to(y*q);this.wake()}
  /* something on the spot; gives the seconds it takes */
  act(move,n,side){const s=this.man.act(move,n,side);this.wake();return s}
  /* the ball's exercise on the spot, and standing still where you are */
  bob(){if(!calm()){this.youZ.v=5;this.wake()}}
  stop(){if(this.man)return void this.act('plant',1,1);this.youX.to(this.youX.x);this.youY.to(this.youY.x);this.wake()}
  home(){if(this.man){const s=this.man.go(0,0,'sprint',this.front||0);this.wake();return s}this.youX.to(0);this.youY.to(0);this.wake()}
  /* a cone that is tapped hops */
  hop(px,py){const c=this.slots.find(o=>o.at&&o.s.x>.5&&Math.hypot(o.at[0]-px,o.at[1]-py)<34);if(c&&!calm()){c.z.v=3.4;this.wake()}return!!c}
}
readTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',readTheme);

/* ---------- small pictures made of the same cones ---------- */
/* a stack of n cones, as they stand at the side of a court. drop = the top one has just landed */
function coneStack(n,w=48,{drop=false,dy=w*.17}={}){const q=w/2,e=q*.27,h=w*.27,H=h+e*1.5+dy*(Math.max(1,n)-1)+2;let o='';
  for(let i=0;i<Math.max(1,n);i++){const y=H-e-1-i*dy,side=`M0 ${y}A${q} ${e} 0 0 0 ${w} ${y}C${w*.9} ${y-h*.2} ${w*.76} ${y-h*.55} ${w*.71} ${y-h}H${w*.29}C${w*.24} ${y-h*.55} ${w*.1} ${y-h*.2} 0 ${y}Z`;
    if(!n){o=`<path d="${side}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="4 4"/>`;break}
    const c=hexRgb(OWN[i%OWN.length].bg),mix=(t,a)=>rgbCss(c.map(v=>v+(t-v)*a));
    o+=`<g${drop&&i===n-1?' class="new"':''}><path d="${side}" fill="${mix(0,0)}"/><path d="M${w*.1} ${y-h*.1}C${w*.22} ${y-h*.45} ${w*.29} ${y-h*.7} ${w*.33} ${y-h}H${w*.44}C${w*.42} ${y-h*.6} ${w*.36} ${y-h*.1} ${w*.33} ${y+e*.6}Q${w*.18} ${y+e*.35} ${w*.1} ${y-h*.1}Z" fill="${mix(255,.28)}"/><path d="M0 ${y}A${q} ${e} 0 0 0 ${w} ${y}" fill="none" stroke="${mix(0,.35)}" stroke-width="1.5"/><ellipse cx="${q}" cy="${y-h}" rx="${w*.21}" ry="${e*.42}" fill="${mix(0,.55)}" stroke="${mix(255,.35)}" stroke-width="1.5"/></g>`}
  return`<svg class="stk" width="${w}" height="${H.toFixed(1)}" viewBox="0 0 ${w} ${H.toFixed(1)}" aria-hidden="true">${o}</svg>`}
/* the places of a drill as dots, seen from above */
function dotPicture(P,w=46,h=34){const Y=P.map(p=>p.y),my=(Math.max(...Y)+Math.min(...Y))/2,K=Math.min((w/2-5)/Math.max(.1,...P.map(p=>Math.abs(p.x))),(h/2-5)/Math.max(.1,...Y.map(y=>Math.abs(y-my))));
  return`<svg class="dotp" width="${w}" height="${h}" aria-hidden="true">${P.map(p=>`<circle cx="${(w/2+p.x*K).toFixed(1)}" cy="${(h/2-(p.y-my)*K).toFixed(1)}" r="4" stroke="#8886" fill="${p.rgb?rgbCss(p.rgb):'currentColor'}"/>`).join('')}</svg>`}
