
const prefix='thunder:'+self.registration.scope, key=prefix+'ed226d4865ca'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","icon.png","index.html","manifest.webmanifest","small.png","assets/index-DWRgiYs3.css","assets/index-DtpnYpYt.js"].map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==="navigate"})).then(r=>r||fetch(e.request)))}
