const prefix='ra-swarm-release-'+self.registration.scope+'-',key=prefix+'300';
const assets=["./", "index.html", "game.js?v=300", "manifest.webmanifest", "cover.svg", "cover.svg?v=300"];
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(assets.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith(prefix)&&k!==key)||k==='ra-swarm-211-release').map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
  const c=await caches.open(key);
  if(e.request.mode==='navigate'){try{const r=await fetch(e.request,{cache:'no-store'});if(r.ok&&(await r.clone().text()).includes('game.js?v=300'))return r}catch{}return await c.match('./')||fetch(e.request)}
  return await c.match(e.request)||await c.match(e.request,{ignoreSearch:true})||fetch(e.request);
 })());
});
