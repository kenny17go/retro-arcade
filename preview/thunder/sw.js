
const prefix='thunder:'+self.registration.scope, key=prefix+'f1de60ba02dd'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","icon.png","index.html","manifest.webmanifest","small.png","thunder-city.webp","thunder-stage-02.webp","thunder-stage-03.webp","thunder-stage-04.webp","thunder-stage-05.webp","thunder-stage-06.webp","thunder-stage-07.webp","thunder-stage-08.webp","thunder-stage-09.webp","thunder-stage-10.webp","assets/index-Cu7X4Mrp.js","assets/index-DWRgiYs3.css"].map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==="navigate"})).then(r=>r||fetch(e.request)))}
