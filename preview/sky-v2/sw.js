
const prefix='azure:'+self.registration.scope, key=prefix+'6a159a0e4bb0'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","icon.png","index.html","manifest.webmanifest","small.png","assets/index-Cm4HRJlz.css","assets/index-u2uKpHp5.js"].map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==="navigate"})).then(r=>r||fetch(e.request)))}
