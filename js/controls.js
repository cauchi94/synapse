/* ---------- controls shared by every screen ---------- */
/* a slider whose handle is a cone: name on the left, value on the right. text(v) writes the value. */
function slider(k,label,v,[min,max,step=1],text=x=>x,means=MEANS[k]){const n=Math.round((max-min)/step)+1;
  return`<label class="rl"><span>${means?ICON(means):''}${esc(label)}</span><b>${esc(text(v))}</b><input class="rg${n>12?' many':''}" type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${esc(label)}" aria-valuetext="${esc(text(v))}" style="--n:${n};--p:${(v-min)/(max-min||1)}"></label>`}
/* while it slides: the line fills and the value follows, nothing else is drawn again */
function slid(el,text=x=>x){const v=+el.value,t=String(text(v));el.style.setProperty('--p',(v-el.min)/(el.max-el.min||1));el.parentNode.querySelector('b').textContent=t;el.setAttribute('aria-valuetext',t);return v}
/* a few small pictures to choose from: [value, picture, name] */
const keys=(k,label,cur,opts)=>`<div class="nrow"><span class="nl">${esc(label)}</span><span class="pk" role="group" aria-label="${esc(label)}">${opts.map(([v,pic,name])=>`<button class="key" data-k="${k}" data-v="${esc(v)}" aria-pressed="${String(v)===String(cur)}"${name?` aria-label="${esc(name)}"`:''}>${pic}</button>`).join('')}</span></div>`;
const toggle=(k,label,on,pic='')=>`<div class="nrow"><label class="nl" for="sw-${k}">${pic}<span>${esc(label)}</span></label><input type="checkbox" role="switch" class="sw" id="sw-${k}" data-k="${k}"${on?' checked':''}></div>`;
/* a number that rolls up to its value */
function rollTo(el,v,from=v){const s=String(v),f=String(from).padStart(s.length,'0').slice(-s.length);
  el.innerHTML=`<span class="roll" role="text" aria-label="${s}">${[...s].map((_,i)=>`<span aria-hidden="true" style="transform:translateY(-${f[i]}em);transition-delay:${i*60}ms">${[...'0123456789'].map(d=>`<em>${d}</em>`).join('')}</span>`).join('')}</span>`;
  el.offsetHeight;[...el.firstChild.children].forEach((c,i)=>{c.style.transform=`translateY(-${s[i]}em)`})}
/* sheets follow the finger from their top edge, and close on distance or a flick */
document.querySelectorAll('.sheetbg').forEach(bg=>{const s=bg.firstElementChild;let g=null,moved=false;const shut=()=>$(BACKS.find(b=>b[0]===bg.id)[1]).click();
  bg.addEventListener('click',e=>{if(moved){moved=false;e.stopPropagation();e.preventDefault()}else if(e.target===bg)shut()},true);
  s.addEventListener('pointerdown',e=>{moved=false;if(!e.target.closest('.grab,.top')||e.target.closest('.icbtn'))return;g={y:e.clientY,t:e.timeStamp,d:0,v:0}});
  addEventListener('pointermove',e=>{if(!g)return;const d=e.clientY-g.y,dt=e.timeStamp-g.t;if(dt>0)g.v=(d-g.d)/dt;g.d=d;g.t=e.timeStamp;if(Math.abs(d)>6)moved=true;s.classList.add('drag');s.style.transform=`translateY(${d<0?d*.15:d}px)`});
  for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(!g)return;const{d,v,t:at}=g,flick=e.timeStamp-at<80&&v>.5;g=null;s.classList.remove('drag');s.style.transform='';if(t==='pointerup'&&moved&&(flick||d>s.offsetHeight*.35)){moved=false;shut()}else setTimeout(()=>{moved=false})})});
