
const prefix='tank-release-'+self.registration.scope, key=prefix+'b6ad1683fe2c'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","MIT.txt","icon.png","index.html","manifest.webmanifest","small.png","tank.html","assets/art-CH7MWhoS.js","assets/index-DBhsQuWG.js","assets/index-DSmpZhAV.css","assets/tank-CTjTO_zj.css","assets/tank-DhlVnqP5.js"].map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope)&&!e.request.url.startsWith(self.registration.scope+'preview/'))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==="navigate"})).then(r=>r||fetch(e.request)))}
