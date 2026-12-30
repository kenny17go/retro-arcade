'use strict';
// Adapt the already accepted Bomb Alpha.2.1 viewport guard to Garden's
// pointer-based cards, board, and tools. No stopPropagation or input changes.
(() => {
  const root=document.documentElement, hud=document.getElementById('play-hud');
  const stage=document.getElementById('stage');
  const active=()=>!hud.hidden;
  const overlay=el=>el?.closest?.('.overlay:not(.hidden)');
  const pointerControl=el=>el?.closest?.('#game,.seed-key,#shovel-tool,#pause-tool');
  const nativeControl=el=>!pointerControl(el)&&el?.closest?.('button,select,option,label,input,a');
  const sync=()=>{
    root.classList.toggle('garden-playing',active());
    root.classList.toggle('garden-modal',active()&&!!document.querySelector('.overlay:not(.hidden)'));
  };
  new MutationObserver(sync).observe(hud,{attributes:true,attributeFilter:['hidden']});
  document.querySelectorAll('.overlay').forEach(el=>new MutationObserver(sync).observe(el,{attributes:true,attributeFilter:['class']}));
  sync();
  const options={capture:true,passive:false};
  const cancel=e=>{if(active()&&e.cancelable)e.preventDefault()};
  document.addEventListener('touchstart',e=>{
    if(!active())return;
    if(e.touches.length>1||(!overlay(e.target)&&!nativeControl(e.target)&&!pointerControl(e.target)))cancel(e);
  },options);
  document.addEventListener('touchmove',e=>{
    if(!overlay(e.target)||e.touches.length>1)cancel(e);
  },options);
  document.addEventListener('touchend',e=>{
    if(!overlay(e.target)&&!nativeControl(e.target))cancel(e);
  },options);
  for(const type of ['gesturestart','gesturechange','gestureend','dblclick','contextmenu'])document.addEventListener(type,cancel,options);
})();
