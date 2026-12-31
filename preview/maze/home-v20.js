document.addEventListener('DOMContentLoaded',()=>{const $=id=>document.getElementById(id);
const m=window.PACMAN;
const leave=()=>{document.body.classList.remove('home-open');$('arcadeHome').hidden=true;window.dispatchEvent(new Event('resize'));};
const home=()=>{m.clearPointer();if(m.canResume()&&m.game.state!=='paused')m.togglePause();m.saveSession();$('arcadePause').hidden=true;document.body.classList.add('home-open');$('arcadeHome').hidden=false;$('homeContinue').hidden=!m.canResume();};
const size=()=>{document.body.dataset.padSize=$('padSize').value;try{localStorage.setItem('retro.maze.release.padSize',$('padSize').value)}catch(e){}};
try{$('padSize').value=localStorage.getItem('retro.maze.release.padSize')||'large';$('difficulty').value=localStorage.getItem('retro.maze.release.difficulty')||'normal'}catch(e){}size();
$('padSize').onchange=size;$('difficulty').onchange=()=>{try{localStorage.setItem('retro.maze.release.difficulty',$('difficulty').value)}catch(e){}};
$('homeContinue').hidden=!m.canResume();$('homeContinue').onclick=()=>{if(!m.canResume())return;leave();if(m.game.state==='paused')m.togglePause();};
$('homePlay').onclick=()=>{leave();m.newGame($('difficulty').value);m.saveSession();};
$('homeHelp').onclick=()=>alert('滑動棋盤或方向鍵移動，吃完豆子即可過關；每關路線變化，能量豆可連續吃鬼，水果依關卡加分。');
$('homeSettings').onclick=()=>{$('mute-btn').click();$('homeSettings').textContent='⚙ '+$('mute-btn').textContent;};
$('arcadeReturn').onclick=$('gameHome').onclick=$('gameOverHome').onclick=home;
$('arcadeResume').onclick=()=>{if(m.game.state==='paused')m.togglePause();};
$('arcadeRestart').onclick=()=>$('restart-btn').click();
$('pause-btn').onclick=()=>m.togglePause();
if('serviceWorker' in navigator&&'caches' in window){async function ready(){try{const scope=new URL('./',location.href).href;const reg=await navigator.serviceWorker.getRegistration(scope);const name='ra-maze-release-v20-'+scope;if(reg?.scope===scope&&reg.active&&(await caches.keys()).includes(name)){const c=await caches.open(name);const keys=await c.keys();if(keys.length>=14)$('homeOffline').textContent='● 離線資源已準備';}}catch(e){}}navigator.serviceWorker.ready.then(ready);navigator.serviceWorker.addEventListener('controllerchange',ready);ready();setTimeout(ready,1200);}
});
