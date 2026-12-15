/* ===========================================================
   main.js — 启动 / UI 绑定 / 輸入事件
   HUD（陽光栏 / 種子槽 / 進度条）已全部畫進畫布，
   這裡只负责弹窗层與輸入。
   =========================================================== */

(function () {
  const canvas = document.getElementById('game');
  Renderer.init(canvas);

  const game = new Game();
  window.__game = game;   // 便于调试

  const $ = id => document.getElementById(id);

  /* ---------------- 主菜单 ---------------- */
  let progress = Game.loadProgress();

  function buildLevelSelect() {
    progress = Game.loadProgress();
    const wrap = $('level-select');
    wrap.innerHTML = '';
    LEVELS.forEach((lv,i)=>{const el=document.createElement('option');el.value=i;el.disabled=lv.endless?(progress.unlocked||1)<5:lv.id>(progress.unlocked||1);el.textContent=(el.disabled?'🔒 ':'')+lv.code+' '+lv.name;wrap.appendChild(el)});wrap.value=String(Math.min(LEVELS.length-1,(progress.unlocked||1)-1));$('level-desc').textContent=LEVELS[Number(wrap.value)].desc;
    $('best-score').textContent = (progress.best || 0) + ' 分';
    $('best-level').textContent = Math.min(progress.unlocked || 1, 50) + ' 關';
  }

  function showMenu() {
    game.state = STATE.MENU;
    buildLevelSelect();
    $('menu-overlay').classList.remove('hidden');
    $('result-overlay').classList.add('hidden');
    $('pause-overlay').classList.add('hidden');
  }

  function startGame(idx) {
    $('menu-overlay').classList.add('hidden');
    $('result-overlay').classList.add('hidden');
    $('pause-overlay').classList.add('hidden');
    Renderer.resize();
    game.difficulty = $('difficulty').value;
    game.startLevel(idx);
  }

  /* ---------------- 暫停 ---------------- */
  function togglePause() {
    if (game.state === STATE.PLAYING) game.state = STATE.PAUSED;
    else if (game.state === STATE.PAUSED) game.state = STATE.PLAYING;
    else return;
    $('pause-overlay').classList.toggle('hidden', game.state !== STATE.PAUSED);
  }
  game.onPauseRequest = () => { Sound.unlock(); togglePause(); };

  /* ---------------- 结算 ---------------- */
  game.onFinish = (win, score) => {
    const title = $('result-title');
    title.textContent = win ? '🎉 關卡通過！' : '💀 殭屍吃掉了你的腦子…';
    title.className = win ? 'win' : 'lose';

    const s = game.stats;
    $('result-stats').innerHTML = `
      <div class="stat"><span>最終得分</span><strong>${score}</strong></div>
      <div class="stat"><span>消滅殭屍</span><strong>${s.killed}</strong></div>
      <div class="stat"><span>種植植物</span><strong>${s.planted}</strong></div>
      <div class="stat"><span>收集陽光</span><strong>${s.sunCollected}</strong></div>
      <div class="stat"><span>抵擋波次</span><strong>${s.waves}</strong></div>
      <div class="stat"><span>用時</span><strong>${Math.floor(game.gameTime)} 秒</strong></div>`;

    const actions = $('result-actions');
    actions.innerHTML = '';
    const mk = (label, cls, fn) => {
      const b = document.createElement('button');
      b.className = 'btn ' + (cls || '');
      b.textContent = label;
      b.addEventListener('click', () => { Sound.unlock(); Sound.click(); fn(); });
      actions.appendChild(b);
    };

    if (win && game.levelIndex + 1 < LEVELS.length) {
      mk('進入下一關 →', 'primary', () => startGame(game.levelIndex + 1));
    }
    mk('重玩本關', win ? '' : 'primary', () => startGame(game.levelIndex));
    mk('返回首頁', '', () => {
      $('result-overlay').classList.add('hidden');
      showMenu();
    });

    $('result-overlay').classList.remove('hidden');
  };

  /* ---------------- 设置：音效 / 自動收集 ---------------- */
  const soundBtn = $('btn-sound');
  const autoBtn = $('btn-auto');
  const autoToggle = $('toggle-autocollect');

  function syncSettingsUI() {
    const sOn = Sound.isEnabled();
    if (soundBtn) {
      soundBtn.textContent = sOn ? '🔊 音效：開' : '🔇 音效：關';
      soundBtn.classList.toggle('muted', !sOn);
    }
    const aOn = game.autoCollect;
    if (autoBtn) {
      autoBtn.textContent = aOn ? '☀️ 自動收集陽光：開' : '☀️ 自動收集陽光：關';
      autoBtn.classList.toggle('active', aOn);
    }
    if (autoToggle) autoToggle.checked = aOn;
  }

  function setAuto(on) {
    game.setAutoCollect(on);
    syncSettingsUI();
    game.toast(on ? '已開啟自動收集陽光' : '已關閉自動收集陽光');
  }

  if (soundBtn) soundBtn.addEventListener('click', () => {
    Sound.unlock();
    Sound.setEnabled(!Sound.isEnabled());
    syncSettingsUI();
  });
  if (autoBtn) autoBtn.addEventListener('click', () => { Sound.unlock(); setAuto(!game.autoCollect); });
  if (autoToggle) autoToggle.addEventListener('change', () => setAuto(autoToggle.checked));
  syncSettingsUI();

  /* ---------------- 弹窗 ---------------- */
  const helpOverlay = $('help-overlay');
  const openHelp = () => { Sound.unlock(); helpOverlay.classList.remove('hidden'); if (game.state === STATE.PLAYING) togglePause(); };
  const closeHelp = () => helpOverlay.classList.add('hidden');

  const helpBtn = $('btn-help');
  const helpBtn2 = $('btn-help2');
  if (helpBtn) helpBtn.addEventListener('click', openHelp);
  if (helpBtn2) helpBtn2.addEventListener('click', openHelp);
  helpOverlay.addEventListener('click', e => {
    if (e.target === helpOverlay || e.target.dataset.act === 'close-help') closeHelp();
  });

  $('pause-overlay').addEventListener('click', e => {
    const act = e.target.dataset.act;
    if (act === 'resume') togglePause();
    else if (act === 'restart') { $('pause-overlay').classList.add('hidden'); startGame(game.levelIndex); }
    else if (act === 'menu') { $('pause-overlay').classList.add('hidden'); showMenu(); }
  });

  /* ---------------- 畫布輸入 ---------------- */
  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {x:(clientX-rect.left)*CFG.W/rect.width,y:(clientY-rect.top)*CFG.H/rect.height};
  }

  let pending=null;
canvas.addEventListener('pointerdown',e=>{if(pending)return;e.preventDefault();Sound.unlock();const {x,y}=toCanvasCoords(e.clientX,e.clientY);game.onPointerMove(x,y);if(e.pointerType!=='mouse'&&game.state===STATE.PLAYING&&game.hover&&(game.selected||game.shovelMode)&&!game.suns.some(s=>!s.collected&&s.hitTest(x,y))){pending={id:e.pointerId,level:game.levelIndex};canvas.setPointerCapture(e.pointerId);return}game.onPointerDown(x,y)});
canvas.addEventListener('pointermove',e=>{if(pending&&pending.id!==e.pointerId)return;const {x,y}=toCanvasCoords(e.clientX,e.clientY);game.onPointerMove(x,y)});
canvas.addEventListener('pointerup',e=>{if(!pending||pending.id!==e.pointerId)return;const p=pending;pending=null;const {x,y}=toCanvasCoords(e.clientX,e.clientY);game.onPointerMove(x,y);if(game.state===STATE.PLAYING&&game.levelIndex===p.level&&game.hover){const {col,row}=game.hover;if(game.shovelMode)game.tryShovel(col,row);else if(game.selected)game.tryPlant(col,row)}game.hover=null});
function cancelPlacement(){pending=null;game.hover=null}
canvas.addEventListener('pointercancel',cancelPlacement);canvas.addEventListener('lostpointercapture',cancelPlacement);canvas.addEventListener('pointerleave',()=>{if(!pending)game.hover=null});document.addEventListener('visibilitychange',cancelPlacement);

  canvas.addEventListener('contextmenu', e => {
    e.preventDefault();
    game.selected = null;
    game.shovelMode = false;
  });

  /* ---------------- 鍵盤 ---------------- */
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();

    if (k === ' ') {
      e.preventDefault();
      if (game.state === STATE.PLAYING || game.state === STATE.PAUSED) togglePause();
      return;
    }
    if (k === 'escape') {
      if (game.state === STATE.PLAYING) { game.selected = null; game.shovelMode = false; }
      return;
    }
    if (k === 's' && game.state === STATE.PLAYING) { game.toggleShovel(); return; }
    if (k === 'g') { setAuto(!game.autoCollect); return; }
    if (k === 'h') { openHelp(); return; }

    if (game.state === STATE.PLAYING && /^[1-9]$/.test(k)) {
      const idx = parseInt(k, 10) - 1;
      const rects = seedRects(game.level.plants);
      if (rects[idx]) game.selectPlant(rects[idx].id);
    }
  });

  /* ---------------- 启动 ---------------- */
  $('level-select').addEventListener('change',()=>{$('level-desc').textContent=LEVELS[Number($('level-select').value)].desc});$('start-game').addEventListener('click',()=>{Sound.unlock();Sound.click();startGame(Number($('level-select').value))});document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.state===STATE.PLAYING)togglePause()});
  const tips={sunflower:'優先種在後方，建立陽光收入。',peashooter:'每1.4秒射出一顆豌豆，守住同一排。',wallnut:'放在前方阻擋敵人，保護後方射手。',snowpea:'攻擊並減速，搭配其他射手。',repeater:'每次射出兩顆豌豆，強化同排火力。',cherrybomb:'敵人聚集時使用，範圍爆炸傷害1800。',jalapeno:'對整排敵人造成1800傷害，適合緊急救援。',potatomine:'種下後需10秒準備，提早放在敵人前方。',chomper:'吞食敵人後需12秒咀嚼，宜搭配防禦。'};
  const guide=$('plant-overlay');function openGuide(){$('guide-title').textContent='植物圖鑑';const list=$('plant-list');list.replaceChildren();for(const d of Object.values(PLANTS)){const card=document.createElement('section');const cv=document.createElement('canvas');cv.width=96;cv.height=96;Sprites.packetIcon(cv.getContext('2d'),d.id,48,48,82,0);const info=document.createElement('div');const h=document.createElement('strong');h.textContent=d.name+' · ☀ '+d.cost;const meta=document.createElement('small');meta.textContent='冷卻 '+d.cd/1000+' 秒';const desc=document.createElement('p');desc.textContent=tips[d.id]||d.desc;info.append(h,meta,desc);card.append(cv,info);list.append(card)}guide.classList.remove('hidden');guide.scrollTop=0}
  const zombieTips={basic:'基礎敵人，豌豆射手即可應付。',cone:'路障提供額外生命值，提早部署火力。',bucket:'生命值高，使用雙發射手或爆炸植物。',pole:'可跳過第一株植物，建議建立第二道防線。',newspaper:'報紙破壞後加速，預留寒冰射手減速。',screen:'生命值高，使用集中火力或爆炸植物。',football:'速度快且耐打，提前部署寒冰與高火力。',dancer:'會召喚其他殭屍，優先消滅或使用範圍攻擊。',gargantuar:'生命值最高，可摧毀植物；需要多重火力與爆炸攻擊。'};
  function openZombieGuide(){$('guide-title').textContent='殭屍圖鑑';const list=$('plant-list');list.replaceChildren();for(const d of Object.values(ZOMBIES)){const card=document.createElement('section');const cv=document.createElement('canvas');cv.width=cv.height=120;const g=cv.getContext('2d');g.translate(60,105);ZombieArt.draw(g,d.id,0,{scale:.85});const info=document.createElement('div');const h=document.createElement('strong');h.textContent=d.name;const meta=document.createElement('small');meta.textContent='生命值 '+d.hp+' · 基礎速度 '+d.speed;const desc=document.createElement('p');desc.textContent=zombieTips[d.id];info.append(h,meta,desc);card.append(cv,info);list.append(card)}guide.classList.remove('hidden');guide.scrollTop=0}
  $('zombie-guide').onclick=openZombieGuide;$('zombie-guide-pause').onclick=openZombieGuide;
  $('plant-guide').onclick=openGuide;$('plant-guide-pause').onclick=openGuide;$('plant-close').onclick=()=>guide.classList.add('hidden');
  try { const saved=localStorage.getItem('garden-difficulty'); if(['easy','normal','hard','expert'].includes(saved)) $('difficulty').value=saved; } catch(e) {}
  $('difficulty').addEventListener('change',()=>{try{localStorage.setItem('garden-difficulty',$('difficulty').value)}catch(e){}});
  showMenu();
  game.lastFrame = performance.now();
  game.rafId = requestAnimationFrame(t => game.loop(t));
  window.addEventListener('resize', () => Renderer.resize());
})();
