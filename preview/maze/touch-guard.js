// Game-only touch guards. Menus retain normal scrolling.
(() => {
  const playing=()=>!document.body.classList.contains('home-open')&&!document.querySelector('.modal:not(.hidden)');
  let lastTap=0;
  document.addEventListener('touchmove',e=>{if(playing()&&e.cancelable)e.preventDefault()},{passive:false});
  document.addEventListener('touchend',e=>{if(!playing())return;const now=performance.now();if(now-lastTap<300&&e.cancelable&&!e.target.closest('button,input,select,a'))e.preventDefault();lastTap=now},{passive:false});
  ['gesturestart','gesturechange','gestureend','dblclick'].forEach(type=>document.addEventListener(type,e=>{if(playing()&&e.cancelable)e.preventDefault()},{passive:false}));
  document.addEventListener('contextmenu',e=>{if(playing())e.preventDefault()});
})();
