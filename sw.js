/* Synapse offline: the page is fetched fresh when there is signal, and served from the saved copy when there is not. */
const CACHE='synapse-v1';
const CORE=['./','manifest.webmanifest','synapse-app-icon.svg','synapse-icon-180.png','synapse-icon-512.png'];
const FONTS=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

async function cacheFonts(c){
  const html=await (await c.match('./')).text();
  const css=(html.match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)||[''])[0].replace(/&amp;/g,'&');
  if(!css)return;
  const res=await fetch(css,{mode:'cors'});if(!res.ok)return;
  await c.put(css,res.clone());
  const urls=[...new Set((await res.text()).match(/https:\/\/fonts\.gstatic\.com\/[^)'"]+/g)||[])];
  await Promise.all(urls.map(u=>c.add(new Request(u,{mode:'cors'})).catch(()=>{})));
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(CORE.map(u=>new Request(u,{cache:'no-cache'})));
  try{await cacheFonts(c)}catch(err){/* the app still works with the phone's own font */}
  self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('synapse-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));

async function page(e){
  const c=await caches.open(CACHE);
  const net=fetch('./',{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put('./',r.clone());return r});
  e.waitUntil(net.catch(()=>{}));
  const old=await c.match('./');
  if(!old)return net;
  /* weak signal: after 3 s open the saved copy; the new one is kept for next time */
  const slow=new Promise(r=>setTimeout(()=>r(old),3000));
  return Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),slow]);
}
async function asset(e){
  const c=await caches.open(CACHE),hit=await c.match(e.request,{ignoreVary:true});
  if(hit)return hit;
  const r=await fetch(e.request);if(r.ok)e.waitUntil(c.put(e.request,r.clone()));return r;
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url),scope=new URL(self.registration.scope);
  if(e.request.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html'))e.respondWith(page(e));
  else if(FONTS.test(e.request.url)||(u.origin===scope.origin&&u.pathname.startsWith(scope.pathname)))e.respondWith(asset(e));
});
