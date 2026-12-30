document.addEventListener('DOMContentLoaded',()=>{const $=id=>document.getElementById(id);
const {game,clearPointers,openSettings}=window.BLOCK_V2;
const canResume=()=>game.isRunning&&!game.isGameOver&&!game.modeFinished;
const leave=()=>{document.body.classList.remove('home-open');$('arcadeHome').hidden=true;$('modeModal').classList.add('hidden');$('settingsModal').classList.add('hidden');window.dispatchEvent(new Event('resize'));};
const home=()=>{clearPointers();if(canResume()&&!game.isPaused)game.togglePause();window.blockSaveSession();$('arcadePause').hidden=true;$('modeModal').classList.add('hidden');$('settingsModal').classList.add('hidden');document.body.classList.add('home-open');$('arcadeHome').hidden=false;$('homeContinue').hidden=!canResume();};
$('homeContinue').hidden=!canResume();$('homeContinue').onclick=()=>{if(!canResume())return;leave();if(game.isPaused)game.togglePause();};
$('homeMode').onchange=()=>{$('homeModeHint').textContent=({marathon:'經典無限挑戰，突破最高分。',sprint:'以最快速度消除 40 行。',ultra:'兩分鐘內挑戰最高分。'})[$('homeMode').value];};
$('homePlay').onclick=()=>{leave();document.querySelector('.mode-option[data-mode="'+$('homeMode').value+'"]').click();$('playSelectedModeButton').click();window.blockSaveSession();};
$('homeHelp').onclick=()=>alert('左右移動、旋轉、快速落下，填滿一行即可消除。');
$('homeSettings').onclick=()=>{openSettings();};
$('arcadeReturn').onclick=$('gameHome').onclick=$('gameOverHome').onclick=home;
$('arcadeResume').onclick=()=>{if(game.isPaused)game.togglePause();};
$('arcadeRestart').onclick=()=>{if(confirm('確定重新開始？本局進度將清除。')){clearPointers();game.restart();window.blockSaveSession();}};

const scope = new URL('/retro-arcade/preview/block-v2/',location.origin).href;
const launch = new URL('launch-v2.html',scope);
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function identity(){
 const distinct=location.pathname===launch.pathname;
 $('pwaIdentity').textContent=(installed()?'PWA 獨立模式':'瀏覽器模式')+' · '+(distinct?'V2 專用啟動入口':'V2 預覽入口')+' · Alpha.4.1';
 $('pwaInstallLink').hidden=distinct||installed();
}
identity();window.addEventListener('pageshow',identity);
if('serviceWorker' in navigator&&'caches' in window){
 const name='ra-block-v2-preview-a41-'+scope;
 async function ready(){
  try{
   const reg=await navigator.serviceWorker.getRegistration(scope);
   if(reg?.scope!==scope||!reg.active||!reg.active.scriptURL.includes('build=a41')||!(await caches.keys()).includes(name))return;
   const c=await caches.open(name);
   const entry=await c.match(launch.href),manifest=await c.match(new URL('manifest-v2-preview.webmanifest',scope));
   if(!entry||!manifest||!(await entry.text()).includes('v2-preview-a41'))return;
   const m=await manifest.json();if(new URL(m.start_url,scope).href!==launch.href)return;
   for(const f of ['block-v2-test-180.png','v2-a28.css','controls-a41.css','layout-a28.js','js/main-a41.js'])if(!await c.match(new URL(f,scope)))return;
   $('homeOffline').textContent='● V2 離線資源已準備';
  }catch(e){}
 }
 navigator.serviceWorker.ready.then(()=>ready());
 navigator.serviceWorker.addEventListener('controllerchange',ready);
 window.addEventListener('pageshow',()=>{navigator.serviceWorker.getRegistration(scope).then(r=>r?.update()).catch(()=>{});identity();ready();});
 ready();setTimeout(ready,1000);setTimeout(ready,3000);
}
});
