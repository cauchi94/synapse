const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/* keep getting a finger's moves when it leaves the element. A pointer that is already gone is no error. */
const grip=(el,e)=>{try{el.setPointerCapture(e.pointerId)}catch(x){}};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/* icons: Phosphor, drawn once in index.html and used by name. One icon for one meaning, everywhere: the list is in README */
const ICON=n=>`<svg class="ph" aria-hidden="true"><use href="#i-${n}"/></svg>`;
/* which icon a number has: by the name it has in a drill, a timer or the settings */
const MEANS={sets:'sets',rounds:'rounds',work:'work',rest:'rest',brk:'rest',reps:'reps',taps:'tap',time:'clock',pace:'voice',warm:'warmup',cool:'cooldown',gmin:'gapmin',gmax:'gapmax',ready:'ready',flash:'flash'};
/* numbers in a row, each with its icon: [meaning, value, word under it]. The button or row around it says it in words. */
const parts=(L,cls='')=>`<span class="parts ${cls}" aria-hidden="true">${L.map(([k,v,l])=>`<span>${ICON(MEANS[k])}<span>${esc(v)}${l?`<small>${esc(l)}</small>`:''}</span></span>`).join('')}</span>`;
const TICK=ICON('check'),CHEV=`<span class="chev">${ICON('right')}</span>`;

/* ---------- pages and sheets open over the tabs. The one on top is the only one that can be reached; focus goes in, and back to where it was. ---------- */
const openPages=[];/* {id,from}: in the order they were opened */
function syncPages(){const top=openPages.length?openPages[openPages.length-1].id:null;
  document.querySelectorAll('.wrap,.tabbar,.full,.sheetbg').forEach(e=>{e.inert=top!=null&&e.id!==top})}
function showPage(id){const e=$(id);e.scrollTop=0;if(isOpen(id))return;
  openPages.push({id,from:document.activeElement});e.classList.add('show');syncPages();
  const box=e.querySelector('.sheet')||e;box.tabIndex=-1;box.focus({preventScroll:true})}
function hidePage(id){const i=openPages.findIndex(p=>p.id===id),p=openPages[i];if(!p)return;
  openPages.splice(i,1);$(id).classList.remove('show');syncPages();
  if(p.from&&p.from.isConnected&&p.from!==document.body)p.from.focus({preventScroll:true})}
const isOpen=id=>$(id).classList.contains('show');
