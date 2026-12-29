const CACHE='retro-bomb-v2-preview-alpha2-1-1';
const FILES=['./','./index.html','./engine.js','./game.js','./viewport.js','./cover.svg','./icon.svg','./manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(FILES.map(x=>new Request(x,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('retro-bomb-v2-preview-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;e.respondWith((async()=>{const c=await caches.open(CACHE);if(e.request.mode==='navigate'){try{const r=await fetch(e.request);if(r.ok)return r}catch{}return await c.match('./index.html')||Response.error()}return await c.match(e.request,{ignoreSearch:true})||fetch(e.request)})())});
