const BUILD="a26",SCOPE=self.registration.scope,CACHE="retro-block-v2-"+BUILD+"-"+SCOPE;
const FILES=["./","index.html","LICENSE","cover.svg","icon.svg","lobby.svg","manifest.webmanifest","css/style.css","retro.css","retro.js","touch-guard.js","v2-a26.css","layout-a26.js","home-a26.js","js/board.js","js/controls.js","js/game.js","js/main-a26.js","js/pieces.js","js/storage.js"];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 await c.addAll(FILES.map(f=>new Request(new URL(f,SCOPE),{cache:"reload"})));
 // Do not activate a mixed release if the CDN is still serving old HTML.
 const index=await c.match('index.html'),entry=await c.match('./');
 if(!index||!entry||!(await index.text()).includes('v2-a26.css')||!(await entry.text()).includes('v2-a26.css'))throw Error('Incomplete Alpha.2.2 release');
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith("retro-block-v2-")&&k.endsWith(SCOPE)&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(SCOPE))return;
 if(e.request.mode==='navigate'){
  e.respondWith((async()=>{try{const live=await fetch(e.request,{cache:'no-cache'});if(live.ok)return live;}catch{}
   const c=await caches.open(CACHE);
   return (await c.match(e.request,{ignoreSearch:true}))||(await c.match('index.html'))||Response.error();
  })());return;
 }
 e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(e.request,{ignoreSearch:true}))||fetch(e.request);})());
});
