const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync('index.html','utf8').match(/<script>(const \$=[\s\S]+?)<\/script>/)[1].split('cv.onpointerdown=')[0];
const P='rainbow-bubble-preview-v2-alpha2',V='rainbow-bubble-career-v2',L='rainbow-bubble-career-v1',M='rainbow-bubble-v2-preview-imported';
function load(data){const store=new Map(Object.entries(data)),els=new Map(),ctx=vm.createContext({document:{getElementById(id){if(!els.has(id))els.set(id,{style:{},getContext:()=>({}),value:'free'});return els.get(id)}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});vm.runInContext(src,ctx);return {store,ctx,records:JSON.parse(vm.runInContext('JSON.stringify(records)',ctx))}}
let legacy=JSON.stringify({1:{1:3,2:3,30:2}}),preview=JSON.stringify({1:{1:3,2:2,10:3,31:3},3:{1:1},9:{1:3}}),a=load({[L]:legacy,[P]:preview,[V]:JSON.stringify({1:{2:3,3:1}})});
assert.deepEqual(a.records,{1:{1:3,2:3,3:1,10:3},3:{1:1}});assert.equal(a.store.get(L),legacy);assert.equal(a.store.get(P),preview);assert.equal(a.store.get(M),'1');assert.equal(vm.runInContext('diff=1;progress()',a.ctx),11);
let b=load({[L]:legacy});assert.deepEqual(b.records,{});assert.equal(b.store.get(L),legacy);assert.equal(b.store.has(M),false);
let c=load({[P]:preview,[V]:JSON.stringify({1:{1:1}}),[M]:'1'});assert.deepEqual(c.records,{1:{1:1}});
let d=load({[P]:'{broken',[V]:'{broken'});assert.deepEqual(d.records,{});
console.log('PASS: preview migration, max-star merge, unlock, one-time import, legacy unchanged, missing and malformed data');
