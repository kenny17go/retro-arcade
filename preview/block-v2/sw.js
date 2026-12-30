const BUILD="a41",SCOPE=self.registration.scope,CACHE="ra-block-v2-preview-"+BUILD+"-"+SCOPE;
const url=f=>new URL(f,SCOPE).href;
const ENTRIES=['./','index.html','launch-v2.html'];
const FILES=["LICENSE","cover.svg","icon.svg","lobby.svg","manifest.webmanifest","manifest-v2-preview.webmanifest","block-v2-test-180.png","block-v2-test-192.png","block-v2-test-512.png","css/style.css","retro.css","retro.js","touch-guard.js","v2-a28.css","controls-a41.css","layout-a28.js","home-a41.js","js/board.js","js/controls.js","js/game-a40.js","js/main-a41.js","js/pieces.js","js/storage.js"];
const validPage=async(r,marker='v2-preview')=>r.ok&&!r.redirected&&(await r.clone().text()).includes(marker);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 // Fetch and validate the distinct start path, rather than reusing a cached old game page.
 const page=await fetch(new Request(url('launch-v2.html?build='+BUILD),{cache:'reload'}));
 if(!await validPage(page,'v2-preview-a41'))throw Error('Incomplete Alpha.4.1 entry');
 await c.addAll(FILES.map(f=>new Request(url(f),{cache:"reload"})));
 const m=await (await c.match(url('manifest-v2-preview.webmanifest'))).json();
 if(new URL(m.start_url,SCOPE).href!==url('launch-v2.html')||new URL(m.scope,SCOPE).href!==SCOPE)throw Error('Wrong V2 manifest');
 for(const entry of ENTRIES)await c.put(url(entry),page.clone());
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();
 // No shared retro-block- prefix, and no deletion of other games' caches or saved scores.
 await Promise.all(keys.filter(k=>k.startsWith("ra-block-v2-preview-")&&k.endsWith(SCOPE)&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(SCOPE))return;
 const requested=new URL(e.request.url),path=requested.origin+requested.pathname;
 if(e.request.mode==='navigate'&&ENTRIES.some(f=>url(f)===path)){
  e.respondWith((async()=>{
   try{const live=await fetch(e.request,{cache:'no-cache'});if(await validPage(live))return live;}catch{}
   const c=await caches.open(CACHE);return (await c.match(path))||Response.error();
  })());return;
 }
 if(e.request.mode==='navigate')return; // Never replace an unrelated or diagnostic URL with the game.
 e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(e.request,{ignoreSearch:true}))||fetch(e.request);})());
});
