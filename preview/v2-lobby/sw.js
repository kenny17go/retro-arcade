const SCOPE=self.registration.scope,CACHE='ra-v2-lobby-a41-'+SCOPE,url=f=>new URL(f,SCOPE).href;
const files=['./','index.html','lobby-a41.js','../maze-v2/cover.svg','../block-v2/cover.svg'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(files.map(f=>new Request(url(f),{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k.startsWith('ra-v2-lobby-')&&k.endsWith(SCOPE)&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url),path=u.origin+u.pathname;
if(!files.some(f=>url(f)===path))return;
e.respondWith((async()=>{const c=await caches.open(CACHE);if(e.request.mode==='navigate'){try{const live=await fetch(e.request,{cache:'no-cache'});if(live.ok&&!live.redirected)return live}catch{}return await c.match(path)||Response.error()}return await c.match(path)||fetch(e.request)})())});
