/* ---------- the path: ten levels as ten nerve cells, one behind the other on the floor, and the fibres that join them ----------
   It is drawn on Home's court, with the same camera and the same Start button. nerve = 1 shows the path, 0 the court: Start melts one into the other.
   cam = the level under Start (0 to 9, in between while you walk). What you have trained is in colour, and signals run along it to where you are. */
const PATH_PITCH=.93,GAP=1.22,PATHX=[0,.5,.12,-.5,-.1,.55,.1,-.55,-.05,.4,0];
const cellRgb=i=>hexRgb(OWN[i%OWN.length].bg);
let TAP_PATH=null;
class Path extends Court{
  constructor(cv,o){super(cv,o);this.nerve=new Spring(1,60);this.cam=new Spring(0,42);this.link=new Spring(0,16);this.grow=new Spring(99,9);this.springs.push(this.nerve,this.cam,this.link,this.grow);
    this.ox=this.oz=0;this.ask=false;this.flash=[];this.born=performance.now();
    let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    /* each cell's branches: [points, thickness], forked, and kept away from where the fibre comes in and goes out */
    this.arms=[...Array(14)].map(()=>{const A=[];for(let k=0;k<8;k++){const side=k<4?1:-1,a=side*(.52+(k%4)*.72+(r()-.5)*.35),l=.3+r()*.2,b=(r()-.5)*.7,at=(a,l,x=0,y=0)=>[x+Math.sin(a)*l,y+Math.cos(a)*l],p=at(a,.13),q=at(a+b*.3,l*.68),e=at(a+b,l,...[0,0]);A.push([[p,q,e],.034]);
        for(const f of[-1,1])if(r()<.8){const t=at(a+b*.3+f*(.5+r()*.4),.1+r()*.12,...q);A.push([[q,[(q[0]+t[0])/2+.01*f,(q[1]+t[1])/2],t],.017])}}return A})}
  flat(x,y,z){return super.flat(x+(this.ox||0),y+(this.oz||0),z)}
  get alive(){return this.nerve.t===1&&document.body.dataset.tab==='home'&&!document.hidden&&!calm()&&!openPages.some(p=>p.id!=='hello')}
  tick(t){super.tick(t);if(!this.on&&this.alive){this.on=true;setTimeout(()=>requestAnimationFrame(n=>this.tick(n)),14)}}
  /* the floor between level i and the next, in court units from the camera */
  px(u){const i=clamp(Math.floor(u),0,9),t=u-i;return PATHX[i]+(PATHX[i+1]-PATHX[i])*(t*t*(3-2*t))}
  at(u,dx=0){return[this.px(clamp(u,0,10))+dx-this.px(clamp(this.cam.x,0,9)),(u-this.cam.x)*GAP]}
  stepPx(){const a=this.proj(0,0),b=this.proj(0,GAP*.5);return Math.max(60,(a[1]-b[1])*2)}
  proj(x,y){this.sp=Math.sin(this.pitch.x);this.cp=Math.cos(this.pitch.x);return super.flat(x,y,0)}
  /* where the fibre runs, on the screen */
  spot(u){const[x,y]=this.at(u,Math.sin(u*9)*.035);return super.flat(x,y,0)}
  /* the S is about to run into the path: stand at your level, with nothing grown yet */
  ready(){this.cam.set(42).jump(db.level-1);this.grow.jump(-.5);this.came=true;this.wake()}
  arrive(){if(calm()){this.grow.jump(99);return}if(this.came){this.came=false;const L=db.level-1;this.grow.jump(L-.45);this.grow.to(L+1.2);this.wake();return}const L=db.level-1;this.cam.set(9).jump(Math.max(0,L-2.6));this.cam.to(L);this.grow.jump(Math.max(-.5,L-2.9));this.grow.to(L+1.2);this.wake()}
  spark(i){if(!calm())this.flash.push({u:i,t:performance.now()+250})}
  hit(x,y){let b=null,d=46;(this.spots||[]).forEach(s=>{const e=Math.hypot(s[0]-x,s[1]-y);if(e<d){d=e;b=s[2]}});return b}
  draw(){if(!this.nerve||!this.w||!theme.bg)return;const n=clamp(this.nerve.x,0,1),g=this.g;
    if(n<.01){super.draw();this.names(0);return}
    this.proj(0,0);this.f=Math.min(this.w,this.maxw)*.415*this.scale.x;this.oy=this.h*this.cy.x;g.setTransform(this.d,0,0,this.d,0,0);g.clearRect(0,0,this.w,this.h);this.web();
    /* it fades out under the words on top, and as a whole when a run starts */
    const e=this.headY||200,gr=g.createLinearGradient(0,e+8,0,e+84);gr.addColorStop(0,'#000');gr.addColorStop(1,'#0000');g.globalCompositeOperation='destination-out';
    if(innerHeight>=500){g.fillStyle=gr;g.fillRect(0,0,this.w,e+84)}
    if(n<.99){g.fillStyle=`rgba(0,0,0,${1-n})`;g.fillRect(0,0,this.w,this.h)}g.globalCompositeOperation='source-over';
    if(n<.99){g.clearRect=()=>{};g.globalAlpha=1-n;super.draw();delete g.clearRect}
    g.globalAlpha=1;const c=clamp(Math.round(this.cam.x),0,9),k=1-n+n*clamp(1-Math.abs(this.cam.x-c)*2.4,0,1),[x,y]=this.at(c);
    const r=this.puckR.x,h=this.puckH.x,tx=this.txt;this.ox=x*n;this.oz=y*n;this.puckR.x=.19+(r-.19)*k;this.puckH.x=.02+(h-.02)*k;if(k<.6)this.txt=String(c+1);this.tint=(c===db.level-1&&!this.ask)||n<.99?null:theme.ink;this.puck();this.tint=null;this.puckR.x=r;this.puckH.x=h;this.txt=tx;this.ox=this.oz=0;this.names(n)}
  puck(){const a=theme.acc,o=theme.onacc;if(this.tint){theme.acc=this.tint;theme.onacc=theme.bg}super.puck();theme.acc=a;theme.onacc=o}
  /* a tapering line along points on the floor */
  strip(P,w0,w1,col){const g=this.g;g.strokeStyle=col;g.lineCap='round';for(let i=1;i<P.length;i++){g.lineWidth=Math.max(.7,(w0+(w1-w0)*i/P.length)*P[i][2]);g.beginPath();g.moveTo(P[i-1][0],P[i-1][1]);g.lineTo(P[i][0],P[i][1]);g.stroke()}}
  web(){const g=this.g,T=theme,now=performance.now(),t=calm()?0:(now-this.born)/1000,L=db.level-1,seen=this.grow.x,lo=Math.max(0,Math.floor(this.cam.x)-2),hi=Math.min(9,Math.ceil(this.cam.x)+5),faint=T.line,mixc=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),pale=mixc(T.bg,T.line,T.dark?.9:.75);
    const P=(u,w=0)=>{const[x,y]=this.at(u,Math.sin(u*9)*.035+w);return super.flat(x,y,0)};
    g.lineJoin='round';
    /* fibres, far ones first */
    for(let i=Math.min(8,hi);i>=lo;i--){const done=i<L,full=done?clamp(seen-i,0,1):i===L?clamp(this.link.x,0,1)*clamp(seen-i,0,1):0,a=.16,b=.84,pts=[];for(let k=0;k<=26;k++)pts.push(P(i+a+(b-a)*k/26));
      if(full<1){g.setLineDash([1,7]);g.lineCap='round';g.lineWidth=Math.max(1.5,.018*pts[13][2]);g.strokeStyle=rgbCss(faint);g.beginPath();pts.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.setLineDash([])}
      if(full>.01||i===L){const c0=i===L?T.acc:cellRgb(i),c1=done&&i+1<L?cellRgb(i+1):T.acc,e=a+(b-a)*(i===L?.1+.9*full:full),S=5,N=Math.ceil((e-a)/(b-a)*S);
        /* the core, then its sheath in short lengths, like a real nerve */
        const core=[];for(let k=0;k<=20;k++)core.push(P(i+a+(e-a)*k/20));this.strip(core,.03,.03,rgbCss(mixc(c0,T.ink,.15)));
        for(let s=0;s<N;s++){const s0=a+(b-a)*(s+.1)/S,s1=Math.min(e,a+(b-a)*(s+.9)/S);if(s1<=s0)continue;const q=[];for(let k=0;k<=6;k++)q.push(P(i+s0+(s1-s0)*k/6));const col=mixc(c0,c1,(s+.5)/S);this.strip(q,.082,.082,rgbCss(mixc(col,[0,0,0],.18)));q.forEach(p=>{p[0]-=.008*p[2];p[1]-=.01*p[2]});this.strip(q,.05,.05,rgbCss(mixc(col,[255,255,255],.12)))}
        if(full<.98){const p=P(i+e+.015),r=.055*p[2]*(1+.08*Math.sin(t*3));g.fillStyle=rgbCss(c0);g.beginPath();g.arc(p[0],p[1],r,0,7);g.fill();/* it reaches for the next cell */
          for(let k=-1;k<2;k++){const q=super.flat(...(([x,y])=>[x+k*.07,y+.09+.012*Math.sin(t*3+k)])(this.at(i+e,Math.sin((i+e)*9)*.035)),0);this.strip([p,q],.02,.012,rgbCss(c0))}}}}
    /* the tap tests hang off the side */
    this.side=[];for(const i of[1,4,7]){if(i<lo-1||i>hi)continue;const u=i+.5,sd=PATHX[i]+PATHX[i+1]>0?-1:1,res=this.tested(i),[x,y]=this.at(u),X=x+sd*.62,c=res?cellRgb(i+2):pale,a=super.flat(x,y,0),m=super.flat(x+sd*.3,y+.05,0),e=super.flat(X,y,0);
      this.strip([a,m,e],.02,.02,rgbCss(res?c:faint));this.soma(X,y,.125,10+i/3|0,c,t,res?labelOn(OWN[(i+2)%OWN.length].bg):rgbCss(T.ink),'⏱',true);this.side.push([e,i,res])}
    /* cells */
    this.spots=[];for(let i=hi;i>=lo;i--){const[x,y]=this.at(i),p=super.flat(x,y,0);this.spots.push([p[0],p[1],i+1]);const k=clamp((seen-i)*3,0,1),done=i<L,c=done?mixc(pale,cellRgb(i),k):i===L?T.acc:pale;this.soma(x,y,.19,i,c,t,done&&k>.5?labelOn(rgbHex(c)):i===L?rgbCss(T.onacc):rgbCss(mixc(T.ink,T.bg,.25)),String(i+1))}
    if(calm())return;
    /* a signal runs along everything you have joined up, to where you are */
    const S=2.3,from=Math.max(0,this.cam.x-2.4),end=L+.16+.68*(.1+.9*clamp(this.link.x,0,1)),T0=(t%((end-from)/S+1.1))*S+from;
    if(end>from&&T0<end+.3&&seen>L){for(let k=10;k>=0;k--){const u=T0-k*.022;if(u<from||u>end)continue;const p=P(u),r=(.075-.006*k)*p[2];g.fillStyle=`rgba(${k?T.acc:T.dark?[255,255,255]:T.acc},${k?.5-.045*k:1})`;g.beginPath();g.arc(p[0],p[1],r,0,7);g.fill()}
      if(T0<end){const p=P(T0),R=.2*p[2],q=g.createRadialGradient(p[0],p[1],0,p[0],p[1],R);q.addColorStop(0,`rgba(${T.acc},.45)`);q.addColorStop(1,`rgba(${T.acc},0)`);g.fillStyle=q;g.beginPath();g.arc(p[0],p[1],R,0,7);g.fill()}
      const b=(T0-L)/.9;if(b>0&&b<1)this.wave(L,b,.3)}
    this.flash=this.flash.filter(o=>{const b=(now-o.t)/900;if(b>1)return false;if(b>0){this.wave(o.u,b,.9);this.wave(o.u,Math.max(0,b*1.3-.3),.9)}return true})}
  wave(i,b,s){const g=this.g,[x,y]=this.at(i);if(b<=0||b>=1)return;g.strokeStyle=`rgba(${theme.acc},${(1-b)*.6})`;g.lineWidth=(1-b)*7;this.path(TURN.slice(0,SIDES).map(([c,q])=>super.flat(x+(.33+b*s)*c,y+(.33+b*s)*q,0)));g.stroke()}
  /* a cell: its branches on the floor and a soft round body with its number */
  soma(x,y,r,i,c,t,ink,txt,small){const g=this.g,k=r/.19,dk=rgbCss(c.map(v=>v*.86));
    this.arms[i%14].forEach(([q,w],j)=>{const sway=Math.sin(t*1.3+j*1.7+i)*.018,pts=[];for(let n=0;n<=6;n++){const u=n/6,a=(1-u)*(1-u),b=2*u*(1-u),e=u*u;pts.push(super.flat(x+k*(q[0][0]*a+q[1][0]*b+q[2][0]*e+sway*e),y+k*(q[0][1]*a+q[1][1]*b+q[2][1]*e+sway*.6*e),0))}this.strip(pts,w*k*1.15,w*k*.4,dk)});
    const p=super.flat(x,y,r*.35),R=r*p[2],sq=.86;g.save();g.translate(p[0],p[1]);g.beginPath();for(let a=0;a<48;a++){const th=a/48*TURN2,q=R*(1+.05*Math.sin(3*th+i*2+t*.8)+.03*Math.sin(5*th-i-t*.6));g[a?'lineTo':'moveTo'](Math.cos(th)*q,Math.sin(th)*q*sq)}g.closePath();
    const h=g.createRadialGradient(-R*.35,-R*.4,R*.1,0,0,R*1.15);h.addColorStop(0,rgbCss(c.map(v=>v+(255-v)*.3)));h.addColorStop(.55,rgbCss(c));h.addColorStop(1,rgbCss(c.map(v=>v*.82)));g.fillStyle=h;g.fill();
    g.fillStyle=g.strokeStyle=ink;if(small){TAP_PATH=TAP_PATH||new Path2D(document.querySelector('#i-tap path').getAttribute('d'));const q=R*1.2/256;g.scale(q,q);g.translate(-128,-128);g.fill(TAP_PATH)}/* a hand, as for taps everywhere */
    else{g.font=`700 ${R*.95}px ${COURT_FONT}`;g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText(txt);g.fillText(txt,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)}g.restore()}
  /* the first tap test after you trained at that level, in ms */
  tested(i){const H=db.hist,a=H.find(e=>e.level>=i+1);if(!a||db.level<i+1)return null;const r=H.find(e=>e.test&&e.avg!=null&&e.t>=a.t);return r?r.avg:null}
  /* real buttons with the names, so they can be read, tapped and reached with a keyboard */
  names(n){const box=$('cells');if(!box)return;if(!box.children.length)box.innerHTML=LEVELS.map((L,i)=>`<button data-n="${i+1}"><span>${esc(L.name)}</span></button>`).join('')+[1,4,7].map(i=>`<button data-t="${i}"><span></span></button>`).join('');
    box.style.left=this.cv.offsetLeft+'px';const top=innerHeight<500?24:(this.headY||200)+44,put=(b,p,left,on,al)=>{b.style.opacity=on&&al>.02?al:0;b.classList.toggle('l',left);b.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(${left?'-100%':'0'},-50%)`;b.style.setProperty('--g',(.42*p[2]).toFixed(0)+'px')};
    for(let i=0;i<10;i++){const[x,y]=this.at(i),p=super.flat(x,y,0),d=Math.abs(i-this.cam.x);const left=p[0]>this.w*.53;put(box.children[i],p,left,n>.9&&d>.5&&p[1]>top&&p[1]<this.h-(left&&!$('again').hidden?160:70),clamp((d-.5)*3,0,1)*clamp((p[1]-top)/30,0,1))}
    [1,4,7].forEach((i,k)=>{const s=(this.side||[]).find(o=>o[1]===i),b=box.children[10+k];if(!s){b.style.opacity=0;return}const tx=s[2]?`${s[2]} ms`:'Tap test';if(b.firstChild.textContent!==tx)b.firstChild.textContent=tx;put(b,s[0],s[0][0]>this.w/2&&s[0][0]>this.w-120,n>.9&&Math.abs(i+.5-this.cam.x)<1.2&&s[0][1]>top&&s[0][1]<this.h-(!$('again').hidden&&s[0][0]<this.w*.8?190:90),clamp((s[0][1]-top)/30,0,1));b.style.setProperty('--g',(.24*s[0][2]).toFixed(0)+'px')})}
}
const TURN2=2*Math.PI,rgbHex=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
