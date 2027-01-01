const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick=a=>a[Math.floor(Math.random()*a.length)];
/* line icons, 24 x 24 */
const SVGI=(d,w=2)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const TICK=SVGI('M5 12.5l4.5 4.5L19 7.5',2.4),CHEV=`<span class="chev" aria-hidden="true">${SVGI('M9.5 6l6 6-6 6')}</span>`,
  PLAYI='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M9 6v12l9.5-6z"/></svg>';
/* full pages open over the tabs */
const showPage=id=>{$(id).classList.add('show');$(id).scrollTop=0},hidePage=id=>$(id).classList.remove('show'),isOpen=id=>$(id).classList.contains('show');
