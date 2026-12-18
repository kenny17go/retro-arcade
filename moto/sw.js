const prefix='retro-moto-'+self.registration.scope,key=prefix+'v121';
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./?v=121','index.html?v=121','game.js?v=121','manifest.webmanifest','cover.webp','icon.webp'].map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting()));
self.onactivate=e=>e.waitUntil(caches.keys().then(all=>Promise.all(all.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()));
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith((async()=>{
 const cache=await caches.open(key);
 if(e.request.mode==='navigate'){
  try{
   const response=await fetch(e.request,{cache:'no-store'});
   if(response.ok&&(await response.clone().text()).includes('game.js?v=121'))return response
  }catch{}
 }
 return await cache.match(e.request,{ignoreSearch:true})||fetch(e.request)
})())}