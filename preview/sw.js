
const prefix='tank-beta-'+self.registration.scope, key=prefix+'9fa47b55bc36'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","MIT.txt","icon.png","index.html","manifest.webmanifest","small.png","assets/index-CPfhd_vT.js","assets/index-ZwU5Q_U4.css"])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==="navigate"})).then(r=>r||fetch(e.request)))}
