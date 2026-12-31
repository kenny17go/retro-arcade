const vm=require('vm'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
async function test(g){
 const root=path.resolve(__dirname,'../..',g),scope='https://kenny17go.github.io/retro-arcade/preview/'+g+'/',release='ra-'+g+'-release-v20-'+scope,old='ra-'+g+'-release-old-'+scope,foreign='ra-'+g+'-v2-preview-a41-'+scope;
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),cacheMap=new Map(),listeners={},deleted=[];let mode='online';
 const manifest=JSON.stringify({start_url:'./',scope:'./'}); 
 function makeCache(){const mem=new Map();return {mem,addAll:async reqs=>{for(const req of reqs){let f=new URL(req.url).pathname.slice(new URL(scope).pathname.length);mem.set(req.url,new Response(f==='manifest.webmanifest'?manifest:'asset '+f))}},put:async(k,v)=>mem.set(k,v.clone()),match:async(k,o)=>{let u=typeof k==='string'?k:k.url;return (mem.get(u)||o?.ignoreSearch&&mem.get(u.split('?')[0]))?.clone()}}}
 for(const k of [old,foreign,'retro-'+g+'-v14','tank-release-root'])cacheMap.set(k,makeCache());
 vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{self:{registration:{scope},addEventListener:(k,v)=>listeners[k]=v,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches:{open:async k=>{if(!cacheMap.has(k))cacheMap.set(k,makeCache());return cacheMap.get(k)},keys:async()=>[...cacheMap.keys()],delete:async k=>{deleted.push(k);return cacheMap.delete(k)}},Request,Response,URL,fetch:async()=>{if(mode==='offline')throw Error('offline');return new Response(mode==='wrong'?'<html>V14</html>':html)}});
 let p;listeners.install({waitUntil:x=>p=x});await p;listeners.activate({waitUntil:x=>p=x});await p;
 assert.deepEqual(deleted,[old]);assert(cacheMap.has(foreign)&&cacheMap.has('tank-release-root'));
 for(const m of ['online','wrong','offline']){mode=m;for(const f of ['','index.html','?installed=1','index.html?build=v20']){let p;listeners.fetch({request:{method:'GET',url:scope+f,mode:'navigate'},respondWith:x=>p=x});assert(p);assert((await(await p).text()).includes('data-release="v2.0"'))}}
 let unrelated;listeners.fetch({request:{method:'GET',url:scope+'layout-test-v20.html',mode:'navigate'},respondWith:x=>unrelated=x});assert(!unrelated);
 console.log(g+' PASS: 12 online/wrong/offline routes, isolated caches, '+cacheMap.get(release).mem.size+' cache assets');
}
(async()=>{await test('block');await test('maze')})().catch(e=>{console.error(e);process.exitCode=1});
