const BUILD="a27",SCOPE=self.registration.scope,CACHE="retro-block-v2-"+BUILD+"-"+SCOPE;
const url=f=>new URL(f,SCOPE).href;
const FILES=["LICENSE","cover.svg","icon.svg","lobby.svg","manifest.webmanifest","css/style.css","retro.css","retro.js","touch-guard.js","v2-a27.css","layout-a27.js","home-a27.js","js/board.js","js/controls.js","js/game.js","js/main-a27.js","js/pieces.js","js/storage.js"];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 // One freshly fetched versioned document serves both offline start paths.
 const page=await fetch(new Request(url('index.html?build='+BUILD),{cache:'reload'}));
 if(!page.ok||!(await page.clone().text()).includes('v2-a27.css'))throw Error('Incomplete Alpha.2.2 release');
 await c.addAll(FILES.map(f=>new Request(url(f),{cache:"reload"})));
 await c.put(url('./'),page.clone());await c.put(url('index.html'),page);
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
   return (await c.match(e.request,{ignoreSearch:true}))||(await c.match(url('index.html')))||Response.error();
  })());return;
 }
 e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(e.request,{ignoreSearch:true}))||fetch(e.request);})());
});
