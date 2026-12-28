const prefix='retro-arcade-skyflow-'+self.registration.scope;
const CACHE=prefix+'alpha10-metro-monsoon';
const FILES=['./','./index.html','./engine.js?v=alpha10','./game.js?v=alpha10','./home.css?v=alpha10','./cover.webp','./manifest.json','./icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(prefix)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(CACHE).then(async c=>{
   if(e.request.mode==='navigate'){
     try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)return r;}catch{}
     return (await c.match(new URL('./index.html',self.registration.scope)))||Response.error();
   }
   return (await c.match(e.request))||fetch(e.request);
 }));
});
