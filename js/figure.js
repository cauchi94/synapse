/* ---------- a 3D person who shows a move ----------
   Drawn with the camera of a Court, so the feet stand on the court's floor.
   The body is one smooth shape made of rounded limbs, worked out in a small WebGL program: no library, no video, works offline.
   Body measures are in body heights: s = to the right, f = forward, z = up, the floor at 0. A Man's tall = one body height in court units. */
const V=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),len3=a=>Math.hypot(...a),ease01=t=>t*t*(3-2*t);
/* two bones from a to b; the joint between them bends towards hint */
function bend(a,b,l1,l2,hint){let d=V(b,a,-1),l=len3(d);const mx=l1+l2-.002;d=d.map(v=>v/(l||1));if(l>mx){l=mx;b=V(a,d,l)}
  const m=(l1*l1-l2*l2+l*l)/(2*l||1),h=Math.sqrt(Math.max(0,l1*l1-m*m)),p=V(hint,d,-hint.reduce((t,v,i)=>t+v*d[i],0)),q=len3(p)||1;return[V(V(a,d,m),p,h/q),b]}
/* a pose -> its joints. hip = middle of the hips; lean = forwards, in radians; L and R = the feet [s,f,z,toes down]; hl and hr = the hands */
function joints(P){const[hs,hf,hz]=P.hip,sl=Math.sin(P.lean),cl=Math.cos(P.lean),ro=P.roll||0,up=[ro,sl,cl],tw=P.twist||0,ax=[Math.cos(tw),Math.sin(tw),-ro],H=[hs,hf,hz],C=V(H,up,.285),
    nl=P.lean*.35,N=V(C,[ro*.5,Math.sin(nl),Math.cos(nl)],.07),T=V(C,[ro*.5,Math.sin(nl*.7),Math.cos(nl*.7)],.165),J={H,C,N,T,face:[0,Math.cos(nl*.5),-Math.sin(nl*.5)]};
  for(const[k,sd,ft,hd]of[['L',-1,P.L,P.hl],['R',1,P.R,P.hr]]){const t=ft[3]||0,ank=[ft[0],ft[1],ft[2]+.042+Math.sin(t)*.09],hip=V(H,[1,0,0],sd*.058),[kn,an]=bend(hip,ank,.25,.245,[sd*(P.open||.15),1,.1]),sh=V(C,ax,sd*.112),[el,ha]=bend(sh,hd.slice(0,3),.165,.145,[sd*.7,-.6,-.55]);
    Object.assign(J,{['hip'+k]:hip,['kn'+k]:kn,['an'+k]:an,['toe'+k]:V(an,[sd*.018,Math.cos(t)*.1,-Math.sin(t)*.1-.02*Math.cos(t)]),['heel'+k]:V(an,[0,-.022*Math.cos(t),-.016+.02*Math.sin(t)]),['sh'+k]:sh,['el'+k]:el,['ha'+k]:ha})}
  return J}
/* the rounded limbs: [from, to, thickness at each end] */
function limbs(J){const up=V(J.C,J.H,-1).map(v=>v/.285),mid=V(J.H,up,.1),o=[
    [V(J.hipL,up,.012),V(J.hipR,up,.012),.066,.066],[J.H,mid,.07,.064],[mid,V(J.H,up,.22),.064,.078],[V(J.C,V(J.shL,J.C,-1),.55),V(J.C,V(J.shR,J.C,-1),.55),.052,.052],
    [J.C,J.N,.036,.03],[V(J.T,J.face,.004),V(J.T,V(J.face,[0,0,-.9]),.034),.064,.045]];
  for(const[k,sd]of[['L',-1],['R',1]]){const g=n=>J[n+k],dir=V(g('ha'),g('el'),-1).map(v=>v/.145),back=V(mix3(g('kn'),g('an'),.28),V(J.face,[0,J.face[1],0],-1).map((v,i)=>i===1?-1:0),.012);
    o.push([V(mid,[sd,0,0],.028),V(g('sh'),[sd,0,0],-.035),.042,.05],[g('hip'),g('kn'),.061,.039],[g('kn'),g('an'),.037,.023],[back,mix3(g('kn'),g('an'),.5),.034,.027],[g('heel'),g('toe'),.025,.019],[g('sh'),g('el'),.038,.027],[g('el'),g('ha'),.028,.018],[g('ha'),V(g('ha'),dir,.045),.021,.016])}
  return o}
const NL=22;

/* ---------- the moves ----------
   On the way (step, sec): pose(c,dir,L) at c steps along, dir = which way in body measures [s,f], L = how long each step really is. A foot on the floor never slides.
   On the spot (sec, no step): pose(t), t from 0 to 1. turn = which way to look: 'go' along the way, 'back' away from it, 'side' across it. */
const TAU=2*Math.PI,frac=c=>c-Math.floor(c),two=(s,f,z,t=0)=>({L:[-s,f,z,t],R:[s,f,z,t]}),hands=(s,f,z)=>({hl:[-s,f,z],hr:[s,f,z]});
const STAND={hip:[0,0,.515],lean:.07,roll:0,open:.1,twist:0,...two(.085,0,0),...hands(.165,.07,.5)},
  LOW={hip:[0,-.1,.24],lean:1.32,roll:0,open:.5,twist:0,...two(.11,0,0,.25),...hands(.13,.24,.02)},
  REACH={hip:[0,-.1,.25],lean:1.25,roll:.16,open:.6,twist:-.15,...two(.14,0,0),hl:[-.24,.12,.3],hr:[.12,.24,.02]},
  PLANK={hip:[0,-.04,.245],lean:1.27,roll:0,open:0,twist:0,...two(.075,-.5,0,.85),...hands(.13,.24,.02)},
  SQUAT={hip:[0,-.14,.28],lean:.78,roll:0,open:.4,twist:0,...two(.13,0,0),...hands(.09,.34,.5)},
  AIR={hip:[0,0,.66],lean:.02,roll:0,open:.05,twist:0,...two(.07,0,.11,.9),...hands(.13,.05,1.16)},
  DIP={hip:[0,-.05,.44],lean:.4,roll:0,open:.3,twist:0,...two(.1,0,0),...hands(.16,.14,.5)};
const mixPose=(a,b,t)=>{const o={};for(const k in a)o[k]=Array.isArray(a[k])?mix3([...a[k],0].slice(0,4),[...b[k],0].slice(0,4),t):a[k]+(b[k]-a[k])*t;return o};
/* through a list of poses: [time, pose] */
const through=(K,t)=>{const i=Math.max(1,K.findIndex(k=>k[0]>=t)),[t0,a]=K[i-1],[t1,b]=K[i];return mixPose(a,b,ease01(clamp((t-t0)/(t1-t0),0,1)))};
/* one foot of a walk or run: on the floor for the first part d of a step, then through the air. [how far ahead of the hips, height, part of the air] */
const foot=(c,L,d)=>{const p=frac(c);if(p<d)return[(.5-p/d)*d*L,0,0];const q=(p-d)/(1-d);return[(ease01(q)-.5)*d*L,Math.sin(Math.PI*q),q]};
/* arms swing against the legs */
const swing=(c,a)=>{const s=Math.cos(TAU*c)*a,arm=(k,v)=>[k*(.145-.03*Math.max(0,v)),.09+.2*v,.6+.1*v];return{hl:arm(-1,s),hr:arm(1,-s)}};
const MOVE3D={
  sprint:{name:'Sprint',line:'Run to the cone as fast as you can. Lean in and drive your arms.',step:.78,sec:.56,turn:'go',
    pose(c,[s,f],L){const d=.38,A=foot(c,L,d),B=foot(c+.5,L,d),at=(k,[r,z,q])=>[k*.055+s*r,f*r,z*(.2-.06*q),z?1.15*(1-q)*Math.sin(Math.PI*Math.min(1,q*1.6))+.1:0];
      return{hip:[0,0,.485-.016*Math.cos(2*TAU*(c-d/2))],lean:.3,roll:0,open:.05,twist:.16*Math.cos(TAU*c),L:at(-1,B),R:at(1,A),...swing(c,1)}}},
  shuffle:{name:'Shuffle',line:'Move sideways in quick steps, without turning. Stay low, and never cross your feet.',step:.4,sec:.42,turn:'side',
    pose(c,[s],L){const k=s<0?-1:1,q=frac(c),lead=.17+L*(ease01(Math.min(1,q*2))-q),trail=-.17+L*(ease01(Math.max(0,q*2-1))-q),air=Math.sin(TAU*q),
        a=[k*lead,0,.05*Math.sin(Math.PI*Math.min(1,q*2)),0],b=[k*trail,0,.045*Math.sin(Math.PI*Math.max(0,q*2-1)),0];
      return{hip:[k*.012*air,-.075,.405+.012*Math.cos(2*TAU*q)],lean:.5,roll:-k*.03*air,open:.55,twist:.05*k*air,L:k>0?b:a,R:k>0?a:b,hl:[-.16,.2+.015*air,.5],hr:[.16,.2-.015*air,.5]}}},
  back:{name:'Backpedal',line:'Run backwards to the cone. Lean forward a little and take short steps.',step:.5,sec:.44,turn:'back',
    pose(c,[s,f],L){const A=foot(c,L,.52),B=foot(c+.5,L,.52),at=(k,[r,z])=>[k*.085+s*r,f*r-.02,z*.085,.22+.35*z];
      return{hip:[0,-.05,.45+.008*Math.cos(2*TAU*c)],lean:.38,roll:0,open:.25,twist:.08*Math.cos(TAU*c),L:at(-1,B),R:at(1,A),...swing(c+.5,.5)}}},
  hop:{name:'Hop',line:'Jump to the cone with both feet together. Land softly with bent knees, then go again.',step:.5,sec:.62,turn:'go',
    /* the body waits while the feet are on the floor */
    at:c=>{const q=frac(c),i=c-q;return i+(q<.42?q/.42*.14:.14+(q-.42)/.58*.86)},
    pose(c,[s,f],L){const q=frac(c),p=this.at(q),u=Math.max(0,(q-.42)/.58),up=4*u*(1-u),dip=q<.42?Math.sin(Math.PI*q/.42):0,r=L*(ease01(u)-p);
      return{hip:[0,-.05*dip,.5-.11*dip+.12*up],lean:.2+.3*dip,roll:0,open:.2,twist:0,...two(.075,f*r,.1*up,.5*Math.sin(Math.PI*u)),...hands(.17,.1-.2*dip+.16*up,.5+.02*dip+.16*up)}}},
  touch:{name:'Touch floor',line:'Sprint to the cone, bend your knees and touch the floor next to it with one hand.',sec:1.05,still:.5,pose:t=>through([[0,STAND],[.4,REACH],[.58,REACH],[1,STAND]],t)},
  squat:{name:'Squats',line:'Bend your knees and sit back with your heels down, then stand all the way up.',sec:1.7,still:.5,pose:t=>mixPose(STAND,SQUAT,.5-.5*Math.cos(TAU*t))},
  knees:{name:'High knees',line:'Run on the spot. Bring each knee up to hip height.',sec:.56,still:.25,
    pose(t){const at=(k,v)=>{const u=Math.max(0,v)**.8;return[k*.065,.12*u,.27*u,.55*u]},v=Math.sin(TAU*t);return{hip:[0,-.01,.5+.012*Math.cos(2*TAU*t)],lean:.06,roll:0,open:.08,twist:0,L:at(-1,-v),R:at(1,v),...swing(t+.25,.9)}}},
  burpee:{name:'Burpees',line:'Hands down, jump your feet back, jump them in again, then jump up.',sec:2.7,still:.3,
    pose:t=>through([[0,STAND],[.15,LOW],[.19,LOW],[.29,PLANK],[.42,PLANK],[.53,LOW],[.57,LOW],[.72,AIR],[.84,DIP],[1,STAND]],t)},
  /* Hands and feet: v = the hand, then the foot. The same side meets at the side, the other side crosses in front. */
  tap:{name:'Hand to foot',line:'Standing toe taps: lift one foot in front of you and tap it with one hand. Shown as in a mirror.',sec:1.15,still:.5,
    pose(t,v='RL'){const h=v[0]==='L'?-1:1,f=v[1]==='L'?-1:1,same=h===f,x=same?f*.15:f*-.05,o={hip:[-f*.045,-.03,.495],lean:.58,roll:same?f*.06:h*-.04,open:same?.5:.75,twist:same?0:h*.3,...two(.07,0,0),...hands(.24,.05,.56)};
      o[f<0?'L':'R']=[x,.2,same?.35:.37,-.25];o[h<0?'hl':'hr']=[x+h*.01,.3,same?.37:.39];return through([[0,STAND],[.38,o],[.56,o],[1,STAND]],t)}},
  /* the planted step of a change of direction; side = where it goes next: -1 left, 1 right */
  plant:{sec:.3,pose(t,k=1){const u=Math.sin(Math.PI*Math.min(1,t*1.15)),p=mixPose(STAND,{hip:[k*.07,-.06,.38],lean:.42,roll:k*.2,open:.4,twist:0,...two(.1,0,0),...hands(.19,.17,.52)},.35+.65*u);p[k>0?'L':'R']=[-k*.24,.17,0,0];p[k>0?'R':'L']=[k*.1,-.1,.02,.3];return p}},
  change:{name:'Change of mind',line:'The colour can change while you run. Push off your outside foot and go to the new cone.'}};

/* a person on the court: where they stand, which way they face, and what they do. go() and act() start something, step() is one frame. */
class Man{
  constructor(tall=.56){this.tall=tall;this.x=this.y=this.face=this.look=0;this.way=this.spot=null;this.mix=1;this.pose=STAND}
  begin(){this.from=this.pose;this.mix=calm()?1:0}
  /* to a place, in the way of a move; end = where to look once there. Gives the seconds it takes. */
  go(x,y,move='sprint',end=null){const M=MOVE3D[move],dx=x-this.x,dy=y-this.y,d=Math.hypot(dx,dy);this.spot=null;if(d<.03){this.way=null;this.begin();if(end!=null)this.look=end;return 0}
    const a=Math.atan2(dx,dy),n=Math.max(1,Math.round(d/this.tall/M.step)),sides=[a-Math.PI/2,a+Math.PI/2];
    this.look=M.turn==='go'?a:M.turn==='back'?a+Math.PI:sides.reduce((p,q)=>Math.cos(q)>Math.cos(p)+.01?q:p);
    if(calm()){this.x=x;this.y=y;this.face=this.look=end??this.look;this.way=null;this.pose=STAND;return 0}
    this.begin();this.way={M,x0:this.x,y0:this.y,dx,dy,n,L:d/this.tall/n,t:0,sec:n*M.sec,end};return this.way.sec}
  /* something on the spot, n times */
  act(move,n=1,side){const M=MOVE3D[move];this.way=null;this.begin();this.spot={M,n,side,t:0};if(calm()){this.pose=M.pose(M.still||.5,side);this.spot=null;return n*M.sec}return n*M.sec}
  get turn(){return Math.atan2(Math.sin(this.look-this.face),Math.cos(this.look-this.face))}
  get busy(){return!!(this.way||this.spot)||this.mix<1||Math.abs(this.turn)>.01}
  step(h){if(!this.busy)return;const w=this.way,o=this.spot;let p=STAND;this.face+=this.turn*Math.min(1,h*14);
    if(w){w.t=Math.min(w.sec,w.t+h);const u=w.t/w.sec,e=w.M.at?u:.55*u+.45*ease01(u),c=e*w.n,k=(w.M.at?w.M.at(c):c)/w.n,d=Math.hypot(w.dx,w.dy),C=Math.cos(this.face),S=Math.sin(this.face);this.x=w.x0+w.dx*k;this.y=w.y0+w.dy*k;
      p=w.M.pose(c,[(w.dx*C-w.dy*S)/d,(w.dx*S+w.dy*C)/d],w.L);if(u>=1){this.way=null;if(w.end!=null)this.look=w.end;this.pose=p;this.begin();p=STAND}}
    else if(o){o.t+=h/o.M.sec;if(o.t>=o.n){this.spot=null;this.pose=o.M.pose(1,o.side);this.begin()}else p=o.M.pose(frac(o.t),o.side)}
    if(this.mix<1){this.mix=Math.min(1,this.mix+h/.16);p=mixPose(this.from,p,ease01(this.mix))}this.pose=p}
  /* limbs in court units */
  limbs(){const T=this.tall,c=Math.cos(this.face),s=Math.sin(this.face),at=([a,b,z])=>[this.x+(a*c+b*s)*T,this.y+(-a*s+b*c)*T,z*T];return limbs(joints(this.pose)).map(([a,b,r,q])=>[at(a),at(b),r*T,q*T])}
}

/* ---------- drawing ---------- */
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS=`precision highp float;
uniform vec4 A[${NL}],B[${NL}];uniform vec2 o;uniform float q,sc,eye;uniform vec3 up,sun,skin,shoe,cc;uniform float cr,sh;
float limb(vec3 p,vec4 a,vec4 b){vec3 ba=b.xyz-a.xyz;float l2=dot(ba,ba),rr=a.w-b.w,a2=l2-rr*rr,il=1./l2;vec3 pa=p-a.xyz;float y=dot(pa,ba),z=y-l2;vec3 w=pa*l2-ba*y;float x2=dot(w,w),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;
  if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il-b.w;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il-a.w;return(sqrt(x2*a2*il)+y*rr)*il-a.w;}
float j(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float body(vec3 p){float d=1e3,l;
  for(int i=0;i<4;i++)d=j(d,limb(p,A[i],B[i]),.05*sc);
  d=j(d,limb(p,A[4],B[4]),.03*sc);d=j(d,limb(p,A[5],B[5]),.018*sc);
  for(int s=0;s<2;s++){
    d=j(d,limb(p,A[6+s*8],B[6+s*8]),.05*sc);
    l=limb(p,A[7+s*8],B[7+s*8]);l=j(l,limb(p,A[8+s*8],B[8+s*8]),.025*sc);l=j(l,limb(p,A[9+s*8],B[9+s*8]),.03*sc);l=j(l,limb(p,A[10+s*8],B[10+s*8]),.025*sc);d=j(d,l,.03*sc);
    l=limb(p,A[11+s*8],B[11+s*8]);l=j(l,limb(p,A[12+s*8],B[12+s*8]),.02*sc);l=j(l,limb(p,A[13+s*8],B[13+s*8]),.018*sc);d=j(d,l,.028*sc);}
  return d;}
void main(){vec2 s=(gl_FragCoord.xy-o)*q;vec3 ro=vec3(0.,0.,-eye),rd=normalize(vec3(s,1.));
  float fl=-dot(ro,up)/dot(rd,up);vec4 g=vec4(0.);
  if(fl>0.){vec3 p=ro+rd*fl,e=p-cc;if(length(e)<cr*2.2){float t=.02*sc,m=1.;for(int i=0;i<22;i++){float d=body(p+sun*t);m=min(m,.5+.5*d/(.09*t+.006*sc));if(m<.01||t>1.5*sc)break;t+=clamp(d,.012*sc,.15*sc);}
    float ao=clamp(body(p+up*.03*sc)/(.05*sc),0.,1.);g.a=sh*(.62*(1.-m*m*(3.-2.*m))+.45*(1.-ao))*smoothstep(2.2*cr,1.2*cr,length(e));}}
  vec3 oc=ro-cc;float b=dot(oc,rd),h=b*b-dot(oc,oc)+cr*cr;
  if(h>0.){h=sqrt(h);float t=-b-h,end=-b+h,near=1e3,nt=t;
    for(int i=0;i<56;i++){float d=body(ro+rd*t),r=d/(t*q);if(r<near){near=r;nt=t;}if(r<.25||t>end)break;t+=d*.95;}
    float a=1.-smoothstep(.25,1.1,near);
    if(a>0.){vec3 p=ro+rd*nt;vec2 e=vec2(1.,-1.)*.004*sc;vec3 n=normalize(e.xyy*body(p+e.xyy)+e.yyx*body(p+e.yyx)+e.yxy*body(p+e.yxy)+e.xxx*body(p+e.xxx));
      float df=clamp(dot(n,sun)*.62+.38,0.,1.),sky=.5+.5*dot(n,up),oc1=clamp(body(p+n*.03*sc)/(.03*sc),0.,1.),oc2=clamp(body(p+n*.09*sc)/(.09*sc),0.,1.),rim=pow(1.-max(0.,-dot(n,rd)),3.),sp=pow(max(0.,dot(n,normalize(sun-rd))),28.);
      float f=min(limb(p,A[10],B[10]),limb(p,A[18],B[18]))/sc;vec3 c=mix(shoe,skin,smoothstep(.006,.011,f))*(.42+.5*df*df+.26*sky)*mix(.62,1.,oc1*.5+oc2*.5)+rim*.08+sp*.05;
      g=vec4(c*a,a+g.a*(1.-a));}}
  gl_FragColor=g;}`;
/* one drawing program for every court: it draws the person in a small square, and the court copies that in between its cones */
const FIG={cv:null,ok:null,res:2,slow:0,
  /* a slow phone gets a coarser person rather than a jerky one */
  pace(s){this.slow=s>.3?this.slow:this.slow*.9+(s>.03?.1:0);if(this.slow>.7&&this.res>.8){this.res=Math.max(.8,Math.min(this.res,devicePixelRatio||1)*.8);this.slow=0}},
  ready(){if(this.ok==null){this.cv=document.createElement('canvas');this.g=this.cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});this.ok=!!this.g&&this.build();
      this.cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=false});this.cv.addEventListener('webglcontextrestored',()=>{this.ok=this.build();courts.forEach(c=>c.wake())})}return this.ok},
  build(){const g=this.g,P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);g.attachShader(P,o)}
    g.bindAttribLocation(P,0,'p');g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))return false;g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
    this.u={};for(const n of['A','B','o','q','sc','eye','up','sun','skin','shoe','cc','cr','sh'])this.u[n]=g.getUniformLocation(P,n);return true},
  draw(c){const m=c.man;if(!this.ok)return;const g=this.g,u=this.u,d=Math.min(this.res,devicePixelRatio||1),cy=Math.cos(c.yaw.x),sy=Math.sin(c.yaw.x),turn=([x,y,z])=>{const X=x*cy-y*sy,Y=x*sy+y*cy;return[X,Y*c.sp+z*c.cp,Y*c.cp-z*c.sp]},A=[],B=[];
    m.limbs().forEach(([a,b,r,s])=>{A.push(...turn(a),r);B.push(...turn(b),s)});
    const mid=turn([m.x,m.y,m.tall*.52]),R=m.tall*.7,k=c.f*EYE/(EYE+mid[2]),half=Math.ceil(R*k*1.7),x0=Math.round(c.w/2+mid[0]*k-half),y0=Math.round(c.oy-mid[1]*k-half),N=Math.round(half*2*d);
    if(this.cv.width!==N){this.cv.width=this.cv.height=N}
    g.viewport(0,0,N,N);g.uniform4fv(u.A,A);g.uniform4fv(u.B,B);g.uniform2f(u.o,(c.w/2-x0)*d,N-(c.oy-y0)*d);g.uniform1f(u.q,1/(c.f*EYE*d));g.uniform1f(u.sc,m.tall);g.uniform1f(u.eye,EYE);g.uniform3f(u.up,0,c.cp,-c.sp);
    g.uniform3f(u.sun,LIGHT[0],LIGHT[1]*c.sp+LIGHT[2]*c.cp,LIGHT[1]*c.cp-LIGHT[2]*c.sp);g.uniform3f(u.skin,...(theme.dark?[.88,.84,.8]:[.96,.93,.9]));g.uniform3f(u.shoe,...(theme.dark?[.42,.37,.33]:[.2,.165,.14]));
    g.uniform3f(u.cc,...mid);g.uniform1f(u.cr,R);g.uniform1f(u.sh,theme.dark?.75:.42);g.drawArrays(g.TRIANGLES,0,3);c.g.drawImage(this.cv,x0,y0,half*2,half*2)}};
