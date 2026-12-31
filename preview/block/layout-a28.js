(() => {
  const root=document.documentElement;
  const viewport=window.visualViewport;
  const portrait=matchMedia('(max-width:1000px) and (orientation:portrait)');
  const landscape=matchMedia('(orientation:landscape) and (max-height:600px)');
  const standalone=matchMedia('(display-mode: standalone)');
  let queued=false,fit;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const set=(key,n)=>{const value=n+'px';if(root.style.getPropertyValue(key)!==value)root.style.setProperty(key,value);};
  function measure(){
    queued=false;
    document.body.dataset.displayMode=(standalone.matches||navigator.standalone===true)?'standalone':'browser';
    if(!portrait.matches&&!landscape.matches){root.style.removeProperty('--block-viewport-height');return;}
    // During iOS rotation / app resume visualViewport changes over several frames.
    // Avoid using zoomed dimensions; measured fit excludes safe areas and toolbar.
    const candidates=[innerHeight,root.clientHeight];
    if(viewport&&Math.abs(viewport.scale-1)<.02&&viewport.height>0)candidates.push(viewport.height);
    const h=Math.floor(Math.min(...candidates.filter(x=>Number.isFinite(x)&&x>0)));
    if(h>0)set('--block-viewport-height',h);
    if(document.body.classList.contains('home-open')||!fit)return;
    const w=fit.clientWidth,fh=fit.clientHeight;
    if(w<=0||fh<=0)return;
    const control=parseFloat(getComputedStyle(document.body).getPropertyValue('--control-h'))||52;
    let cell;
    if(portrait.matches){
      const side=Math.round(clamp(w*.26,76,118));
      set('--block-side',side);
      // Stats 42, row gaps 8, buttons 2*control+4, bottom breathing 28, border 2.
      cell=Math.floor(Math.min((w-side-14)/10,(fh-42-8-2*control-4-28-2)/20,34));
    }else{
      // Keep the side control groups clear of the board (3 x 44px targets + gaps).
      cell=Math.floor(Math.min((fh-2)/20,(w-2*140-12)/10));
    }
    set('--block-board-inner',Math.max(10,cell)*10);
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(measure);}}
  function refresh(){measure();schedule();setTimeout(measure,80);setTimeout(measure,260);}
  document.addEventListener('DOMContentLoaded',()=>{
    fit=document.getElementById('gameFit');
    if('ResizeObserver' in window)new ResizeObserver(schedule).observe(fit);
    new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class','data-control-size']});
    [portrait,landscape,standalone].forEach(m=>m.addEventListener?.('change',refresh));
    window.addEventListener('resize',refresh);window.addEventListener('orientationchange',refresh);
    window.addEventListener('pageshow',refresh);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
    viewport?.addEventListener('resize',refresh);
    measure();
  });
})();
