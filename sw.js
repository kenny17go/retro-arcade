
const prefix='tank-release-'+self.registration.scope, key=prefix+'7ae441fae725'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","MIT.txt","icon.png","index.html","manifest.webmanifest","small.png","tank.html","assets/art-otk_td4Z.js","assets/index-BjXGfBru.js","assets/index-DSmpZhAV.css","assets/tank-B01UtoAD.js","assets/tank-DtxE6b4u.css"].map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope)&&!e.request.url.startsWith(self.registration.scope+'preview/'))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==="navigate"})).then(r=>r||fetch(e.request)))}
