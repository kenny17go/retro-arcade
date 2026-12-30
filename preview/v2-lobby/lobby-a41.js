if('serviceWorker' in navigator&&'caches' in window){
 const scope=new URL('./',location.href).href;
 (async()=>{try{
 const reg=await navigator.serviceWorker.register('sw.js?build=a41',{scope,updateViaCache:'none'});
 const ready=async()=>{if((await caches.keys()).includes('ra-v2-lobby-a41-'+scope)&&reg.active)document.getElementById('ready').textContent='● 大廳離線資源已準備（遊戲需各自載入一次）'};
 navigator.serviceWorker.addEventListener('controllerchange',ready);await navigator.serviceWorker.ready;await ready();
 }catch(e){document.getElementById('ready').textContent='大廳離線資源尚未準備';}})();
}
