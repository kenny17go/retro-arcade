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
if('serviceWorker' in navigator&&'caches' in window){async function ready(){try{const scope=new URL('./',location.href).href;const reg=await navigator.serviceWorker.getRegistration(scope);const name='retro-block-v2-a27-'+scope;if(reg?.scope===scope&&reg.active&&(await caches.keys()).includes(name)){const c=await caches.open(name);const keys=await c.keys();if(keys.length>=19&&await c.match(new URL('layout-a27.js',scope))&&await c.match(new URL('v2-a27.css',scope))&&(await (await c.match(new URL('index.html',scope))).text()).includes('Alpha.2.2'))$('homeOffline').textContent='● 離線資源已準備';}}catch(e){}}navigator.serviceWorker.ready.then(reg=>{reg.update().catch(()=>{});ready();});window.addEventListener("pageshow",()=>{navigator.serviceWorker.getRegistration(scopeUrl()).then(r=>r?.update()).catch(()=>{});ready();});function scopeUrl(){return new URL("./",location.href).href;}navigator.serviceWorker.addEventListener('controllerchange',ready);ready();setTimeout(ready,1200);}
});
