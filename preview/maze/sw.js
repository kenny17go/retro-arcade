const CACHE="retro-maze-1e07f3cd76070319";const FILES=["./", "LICENSE", "cover.svg", "favicon.svg", "game.js", "home.js", "icon.svg", "index.html", "lobby.svg", "manifest.webmanifest", "retro.css", "retro.js", "style.css"];

self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(CACHE.slice(0,-16))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(caches.open(CACHE).then(async c=>await c.match(e.request,{ignoreSearch:true})||await fetch(e.request).catch(()=>e.request.mode==='navigate'?c.match('./'):Response.error())));});
