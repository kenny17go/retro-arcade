const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const old=fs.readFileSync(require('node:path').join(__dirname,'assets/alien-v31-alpha4.js'),'utf8'),s=fs.readFileSync(require('node:path').join(__dirname,'assets/alien-v31-alpha5.js'),'utf8');
assert.equal(old.slice(0,old.indexOf('let z=0,q=0')),s.slice(0,s.indexOf('let z=0,q=0')), 'engine/audio changed');
const oldArt=old.slice(old.indexOf('function r(t,i,f,l,o)'),old.indexOf('function ce(t)'));
const newArt=s.slice(s.indexOf('function r(t,i,f,l,o)'),s.indexOf('function ce(t)'));
assert.equal(oldArt.replaceAll('v3.1 Alpha.4','v3.1 Alpha.5'),newArt,'art changed');
const frame=x=>x.slice(x.indexOf('function ce(t)'),x.indexOf('requestAnimationFrame(ce);for(const t of'));
assert.equal(frame(old).replace('xe();O=true;b("message")','xe();O=true;b("pauseSizeRow").hidden=true;b("message")'),frame(s),'frame engine changed');
const clip=s.slice(s.indexOf('let z=0,q=0'),s.indexOf('const $='));
const setup=s.slice(s.indexOf('const controlSizes='),s.indexOf('function ee()'));
const pad=s.slice(s.indexOf('// Independent pointer capture'),s.indexOf('b("game").addEventListener("contextmenu"'));
const el={};function elem(id){if(el[id])return el[id];const listeners={},caps=new Set,classes=new Set;return el[id]={listeners,dataset:{},value:'',classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},addEventListener:(t,fn)=>listeners[t]=fn,setPointerCapture:x=>caps.add(x),hasPointerCapture:x=>caps.has(x),releasePointerCapture:x=>{caps.delete(x);listeners.lostpointercapture?.({pointerId:x})},getBoundingClientRect:()=>({left:0,top:0,width:110,height:110})}}
const events={},ori={},stored={'alien-strike-control-size':'xl'};const sandbox={b:elem,window:{addEventListener:(t,fn)=>events[t]=fn},matchMedia:()=>({addEventListener:(t,fn)=>ori[t]=fn}),A:new Set,E:true,O:false,localStorage:{getItem:k=>stored[k],setItem:(k,v)=>stored[k]=v}};
vm.createContext(sandbox);vm.runInContext(clip+setup+pad+';this.read=()=>[z,q,G,K];this.reset=D;',sandbox);
assert.equal(elem('game').dataset.controlSize,'xl');assert.equal(elem('pauseControlSize').value,'xl');elem('controlSize').listeners.change({target:{value:'large'}});assert.equal(stored['alien-strike-control-size'],'large');assert.equal(elem('pauseControlSize').value,'large');
function down(id,pointerId,clientX=55,clientY=55){elem(id).listeners.pointerdown({pointerId,clientX,clientY,button:0,pointerType:'touch',preventDefault(){}})}
const state=()=>Array.from(sandbox.read());
down('pad',1,104,55);assert.deepEqual(state(),[1,0,false,false]);down('fire',2);down('jump',3);assert.deepEqual(state(),[1,0,true,true]);events.pointerup({pointerId:3});assert.deepEqual(state(),[1,0,true,false]);events.pointercancel({pointerId:2});assert.deepEqual(state(),[1,0,false,false]);elem('pad').listeners.pointermove({pointerId:1,clientX:90,clientY:90,pointerType:'touch'});assert.deepEqual(state(),[1,1,false,false]);events.pointerup({pointerId:1});assert.deepEqual(state(),[0,0,false,false]);down('pad',4,100,55);down('fire',5);ori.change();assert.deepEqual(state(),[0,0,false,false]);down('fire',6);events.pointercancel({pointerId:5});assert.deepEqual(state(),[0,0,true,false]);sandbox.reset();assert.deepEqual(state(),[0,0,false,false]);down('fire',7);assert.deepEqual(state(),[0,0,true,false]);events.pointerup({pointerId:7});assert.deepEqual(state(),[0,0,false,false]);
console.log('PASS engine/audio/art identical, pointer handler multi-finger/cancel/orientation/repointer/storage assertions');
const clamp=(a,x,b)=>Math.max(a,Math.min(x,b));
function geo(w,h,scale,safe){const [l,r,b]=safe, [ps,fs,js]=scale;const pad=Math.min(clamp(82,.25*h,132)*ps,.28*w,.48*h)*1.1,fire=Math.min(clamp(52,.15*h,80)*fs,.17*w,.34*h)*1.1,jump=Math.min(clamp(52,.15*h,80)*js,.17*w,.34*h)*1.1;const left=Math.max(10,l+5),right=Math.max(12,r+6),bottom=Math.max(8,b+4),gap=clamp(10,.024*w,18);return {pad,fire,jump,left,right,bottom,gap,span:left+pad+right+fire+jump+gap}}
let n=0;for(const [w,h] of [[480,270],[568,320],[667,375],[812,375],[844,390],[932,430],[1024,768],[1366,768]])for(const scale of [[1,1,1],[1.25,1.3,1.25],[1.5,1.55,1.5]])for(const safe of [[0,0,0],[44,44,21],[59,59,21]]){const o=geo(w,h,scale,safe);assert(o.span<=w,'horizontal overlap '+JSON.stringify({w,h,scale,safe,o}));assert(o.pad+o.bottom<h&&o.fire+o.bottom+15<h&&o.jump+o.bottom<h);n++}
console.log('PASS '+n+' mathematical landscape layout cases, including safe insets; NOT browser mobile emulation');
