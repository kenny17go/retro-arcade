'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const listeners=new Map(),state={active:false},game={hidden:true},root={classList:{toggle:(name,active)=>{assert.equal(name,'bomb-playing');state.active=active}}};
let sync;
const document={documentElement:root,getElementById:id=>{assert.equal(id,'game');return game},addEventListener:(type,fn,opts)=>{assert.equal(opts.capture,true);assert.equal(opts.passive,false);listeners.set(type,fn)}};
vm.runInNewContext(fs.readFileSync('viewport.js','utf8'),{document,MutationObserver:class{constructor(fn){sync=fn}observe(el,opts){assert.equal(el,game);assert.deepEqual(Array.from(opts.attributeFilter),['hidden'])}}});
const trigger=(type,target='blank',count=1,cancelable=true)=>{let cancelled=false;const el={id:target,closest:s=>s==='#pad,#fire'?(['pad','fire'].includes(target)?el:null):(['fire','pause','continue','retry','back','select','label'].includes(target)?el:null)};listeners.get(type)({target:el,touches:Array(count).fill({}),cancelable,preventDefault(){cancelled=true}});return cancelled};
assert.equal(state.active,false);for(const type of listeners.keys())assert.equal(trigger(type),false);
game.hidden=false;sync();assert.equal(state.active,true);
for(const type of ['touchstart','touchend','touchmove','gesturestart','gesturechange','gestureend','dblclick','contextmenu'])assert.equal(trigger(type),true,type);
for(const target of ['pause','continue','retry','back','select','label'])for(const type of ['touchstart','touchend'])assert.equal(trigger(type,target),false,target+type);
for(const target of ['pad','fire']){assert.equal(trigger('touchstart',target),false);assert.equal(trigger('touchstart',target,2),true);assert.equal(trigger('touchend',target),true)}
assert.equal(trigger('gesturestart','blank',1,false),false);game.hidden=true;sync();assert.equal(state.active,false);assert.equal(trigger('touchmove'),false);
console.log('PASS viewport lock lifecycle, blank-space gestures, dual-touch gesture defaults, native controls, home scroll restoration');
