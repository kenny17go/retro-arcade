'use strict';
// Keep the home page scrollable; the active game fills and locks the viewport.
// Pointer down/move/up handlers remain in game.js; no event propagation is stopped.
(() => {
  const game = document.getElementById('game');
  const root = document.documentElement;
  const active = () => !game.hidden;
  const sync = () => root.classList.toggle('bomb-playing', active());
  new MutationObserver(sync).observe(game, {attributes:true, attributeFilter:['hidden']});
  sync();
  const options = {capture:true, passive:false};
  const cancel = e => { if (active() && e.cancelable) e.preventDefault(); };
  // Leave single native control taps intact (pause, continue, retry and select).
  const nativeControl = e => {
    const el = e.target && e.target.closest?.('button,select,option,label');
    return el && el.id !== 'fire';
  };
  const pointerControl = e => e.target && e.target.closest?.('#pad,#fire');
  const touches = e => {
    if (!active()) return;
    if (e.touches.length > 1 || (!nativeControl(e) && !pointerControl(e))) cancel(e);
  };
  document.addEventListener('touchstart', touches, options);
  // Do not allow a drag to scroll the locked page or invoke pull-to-refresh.
  document.addEventListener('touchmove', cancel, options);
  // Suppress compatibility click/double-tap on empty areas and gameplay controls.
  // Pointer inputs are delivered independently; never cancel native button/select taps.
  document.addEventListener('touchend', e => {
    if (!nativeControl(e)) cancel(e);
  }, options);
  for (const type of ['gesturestart','gesturechange','gestureend','dblclick','contextmenu']) {
    document.addEventListener(type, cancel, options);
  }
})();
