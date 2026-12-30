const vm=require('vm'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
const root=path.resolve(__dirname,'..'),scope='https://kenny17go.github.io/retro-arcade/preview/block-v2/',legacy='retro-block-18fa820de37077f5',old='retro-block-v2-a27-'+scope,release='ra-block-v2-preview-a41-'+scope;
const cacheMap=new Map(),deleted=[],listeners={};let mode='online';
const html=fs.readFileSync(path.join(root,'launch-v2.html'),'utf8');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest-v2-preview.webmanifest'),'utf8'));
assert(!release.startsWith(legacy.slice(0,-16)));assert(old.startsWith(legacy.slice(0,-16)));
assert.equal(new URL(manifest.start_url,scope).href,scope+'launch-v2.html');
function makeCache(){const mem=new Map();return {mem,addAll:async requests=>{for(const req of requests){let f=new URL(req.url).pathname.split('/preview/block-v2/')[1];mem.set(req.url,new Response(fs.readFileSync(path.join(root,f))))}},put:async(k,v)=>mem.set(k,v.clone()),match:async(k,opts)=>{const u=typeof k==='string'?k:k.url;let hit=mem.get(u);if(!hit&&opts?.ignoreSearch)hit=mem.get(u.split('?')[0]);return hit?.clone()}}}
for(let n of [legacy,old,'tank-release-root','ra-block-v2-preview-old-'+scope])cacheMap.set(n,makeCache());
let ctx={self:{registration:{scope},addEventListener:(k,v)=>listeners[k]=v,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches:{open:async k=>{if(!cacheMap.has(k))cacheMap.set(k,makeCache());return cacheMap.get(k)},keys:async()=>[...cacheMap.keys()],delete:async k=>{deleted.push(k);return cacheMap.delete(k)}},Request,Response,URL,fetch:async()=>{if(mode==='offline')throw Error('offline');return new Response(mode==='wrong'?'<html>V14</html>':html)}};
vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),ctx);
(async()=>{let p;listeners.install({waitUntil:x=>p=x});await p;listeners.activate({waitUntil:x=>p=x});await p;
assert.deepEqual(deleted,['ra-block-v2-preview-old-'+scope]);assert(cacheMap.has(legacy)&&cacheMap.has(old)&&cacheMap.has('tank-release-root'));
for(let m of ['online','wrong','offline']){mode=m;for(let f of ['','index.html','launch-v2.html','launch-v2.html?installed=1']){let p;listeners.fetch({request:{method:'GET',url:scope+f,mode:'navigate'},respondWith:x=>p=x});assert(p);assert((await(await p).text()).includes('v2-preview-a41'))}}
for(let f of ['https://kenny17go.github.io/retro-arcade/preview/block/','https://kenny17go.github.io/retro-arcade/','layout-test-a28.html']){let p;listeners.fetch({request:{method:'GET',url:f.startsWith('https')?f:scope+f,mode:'navigate'},respondWith:x=>p=x});assert(!p)}
console.log('PASS: legacy prefix defect reproduced, three app identities scoped, 12 online/wrong-version/offline launch routes, cache deletion scoped, unrelated paths untouched; '+cacheMap.get(release).mem.size+' cached entries');
})().catch(e=>{console.error(e);process.exitCode=1});
