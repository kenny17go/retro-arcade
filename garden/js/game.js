/* ===========================================================
   game.js — 核心逻辑：狀態机、波次调度、交互、主循环
   =========================================================== */

const STATE = { MENU: 'menu', PLAYING: 'playing', PAUSED: 'paused', RESULT: 'result' };

class Game {
  constructor() {
    this.state = STATE.MENU;
    this.level = null;
    this.levelIndex = 0;

    this.plants = [];
    this.zombies = [];
    this.projectiles = [];
    this.suns = [];
    this.particles = [];
    this.texts = [];
    this.explosions = [];
    this.mowers = Array.from({ length: CFG.ROWS }, (_, row) => ({
      row, x: CFG.HUD_W - 26, used: false, active: false, spin: 0,
    }));

    this.grid = [];
    this.resetGrid();

    this.sun = 50;
    this.selected = null;      // 選中的植物 id
    this.shovelMode = false;
    this.hover = null;

    this.cooldowns = {};       // 植物 id → 冷卻结束時間
    this.waveIndex = 0;
    this.waveTimer = 0;
    this.endlessN = 0;
    this.nextWaveAt = 0;
    this.gameTime = 0;

    this.stats = { killed: 0, planted: 0, sunCollected: 0, score: 0, waves: 0, leaked: 0 };
    this.waveWarnUntil = 0;

    this.lastFrame = 0;
    this.acc = 0;
    this.rafId = null;
    this.skySunTimer = 0;
    this.shakeUntil = 0;
    this.shakeMag = 0;

    this.onStateChange = () => {};
    this.onFinish = () => {};
    this.onPauseRequest = null;

    this.sunBump = 0;
    this.introUntil = 0;
    this.introDuration = 2600;

    // 自動收集陽光（從本地设置读取）
    this.autoCollect = Game.loadAutoCollect();
  }

  resetGrid() {
    this.grid = Array.from({ length: CFG.ROWS }, () => Array(CFG.COLS).fill(null));
  }

  /* ================= 關卡启动 ================= */
  startLevel(idx) {
    GameClock.reset();
    this.levelIndex = idx;
    this.hover = null;
    this.pendingRemovals = [];
    this.level = LEVELS[idx];
    this.diff = ({easy:{sun:50,hp:.8,speed:.9},normal:{sun:0,hp:1,speed:1},hard:{sun:0,hp:1.2,speed:1.05},expert:{sun:0,hp:1.45,speed:1.1}})[this.difficulty] || {sun:0,hp:1,speed:1};

    this.resetGrid();
    this.plants = [];
    this.zombies = [];
    this.projectiles = [];
    this.suns = [];
    this.particles = [];
    this.texts = [];
    this.explosions = [];
    this.mowers = Array.from({ length: CFG.ROWS }, (_, row) => ({
      row, x: CFG.HUD_W - 26, used: !!this.level.activeRows && !this.level.activeRows.includes(row), active: false, spin: 0,
    }));

    this.sun = (this.level.sunStart ?? CFG.SUN_START) + this.diff.sun;
    this.selected = null;
    this.shovelMode = false;
    this.cooldowns = {};
    this.waveIndex = 0;
    this.waveTimer = 0;
    this.endlessN = 0;
    this.gameTime = 0;
    this.stats = { killed: 0, planted: 0, sunCollected: 0, score: 0, waves: 0, leaked: 0 };
    this.waveWarnUntil = 0;
    this.skySunTimer = GameClock.now() + 3500;
    this.shakeUntil = 0;

    // 首個波次時間
    if (this.level.endless) {
      this.nextWaveAt = GameClock.now() + 10000;
    } else {
      this.nextWaveAt = GameClock.now() + (this.level.waves[0]?.at ?? 12000);
    }

    this.state = STATE.PLAYING;
    this.lastFrame = performance.now();
    this.introUntil = GameClock.now() + this.introDuration;
    this.sunBump = 0;
    this.onStateChange();
  }

  /* ================= 主循环 ================= */
  loop(now) {
    this.rafId = requestAnimationFrame(t => this.loop(t));

    let dt = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    if (dt > 0.05) dt = 0.05;      // 防止切标签後瞬移
    if (dt <= 0) return;

    if (this.state === STATE.PLAYING) {
      GameClock.advance(dt);
      this.update(dt, GameClock.now());
    } else if (this.state === STATE.PAUSED) {
      // 暫停時只更新粒子淡出
    }
    Sound.music(this.state === STATE.PLAYING);
    if(this.state === STATE.PLAYING || this._drawState !== this.state || Renderer.dirty){
      Renderer.draw(this); this._drawState=this.state;
    }
    if(this.onFrame) this.onFrame();
  }

  update(dt, now) {
    this.gameTime += dt;
    for(const r of this.pendingRemovals ?? []) if(now >= r.at && !r.p.dead) this.removePlant(r.p);
    this.pendingRemovals = (this.pendingRemovals ?? []).filter(r=>now < r.at && !r.p.dead);

    this.updateWaves(now);
    this.updateMowers(dt);

    for (const p of this.plants) p.update(dt, this);
    for (const z of this.zombies) z.update(dt, this);
    for (const pr of this.projectiles) pr.update(dt, this);
    for (const s of this.suns) s.update(dt, this);
    for (const pa of this.particles) pa.update(dt);
    for (const t of this.texts) t.update(dt);

    this.checkMines();
    this.updateSkySun(now);
    if (this.autoCollect) this.autoCollectSuns();

    // 清理
    this.plants = this.plants.filter(p => {
      if (p.dead) {
        if (this.grid[p.row] && this.grid[p.row][p.col] === p) this.grid[p.row][p.col] = null;
        this.puff(p.x, p.y, '#a5d6a7', 8);
        return false;
      }
      return true;
    });
    this.zombies = this.zombies.filter(z => {
      if (z.dead && z.dying >= 1) {
        if (!z.reachedHouse && z.hp <= 0) this.onZombieKilled(z);
        return false;
      }
      return true;
    });
    this.projectiles = this.projectiles.filter(p => !p.dead);
    this.suns = this.suns.filter(s => !s.dead);
    this.particles = this.particles.filter(p => !p.dead);
    this.texts = this.texts.filter(t => !t.dead);
    this.explosions = this.explosions.filter(e => now - e.start < e.duration);

    // 所有波次已放出且场上無殭屍 → 勝利（每帧检查，而非只在最後一波生成時检查）
    if (this.level && !this.level.endless &&
        this.waveIndex >= this.level.waves.length &&
        !this.zombies.some(z => !z.dead)) {
      this.finish(true);
    }

    this.syncUI();
  }

  /* ================= 小推车（每行保底防线） ================= */
  mowerFor(row) {
    return this.mowers.find(m => m.row === row && !m.used);
  }

  triggerMower(mower) {
    if (mower.used) return;
    mower.used = true;
    mower.active = true;
    mower.x = CFG.HUD_W - 26;
    this.toast('割草機啟動！');
    Sound.shovel();
    this.shake(300, 8);
  }

  updateMowers(dt) {
    for (const m of this.mowers) {
      if (!m.active) continue;
      m.spin += dt * 30;
      m.x += 560 * dt;
      for (const z of this.zombies) {
        if (z.dead || z.row !== m.row) continue;
        if (Math.abs(z.x - m.x) < 46) {
          z.damage(999999);
          this.showText(z.x, z.y - 30, '💥', '#ffb300', 22);
          this.puff(z.x, z.y, '#ffb300', 8);
        }
      }
      if (m.x > CFG.W + 40) m.active = false;
    }
  }

  /* ================= 波次调度 ================= */
  updateWaves(now) {
    if (this.level.endless) {
      if (now >= this.nextWaveAt) {
        this.endlessN++;
        const w = endlessWave(this.endlessN);
        if (w.big) this.warnWave();
        this.spawnWave(w.types);
        this.stats.waves++;
        this.nextWaveAt = now + w.interval;
        this.showText(CFG.W / 2, 60, `第 ${this.endlessN} 波`, '#ffd54f', 22);
      }
      return;
    }

    const waves = this.level.waves;
    if (this.waveIndex >= waves.length) return;

    const wave = waves[this.waveIndex];
    if (now >= this.nextWaveAt) {
      if (wave.big) this.warnWave();
      this.spawnWave(wave.types, wave.spawns);
      this.stats.waves++;
      this.waveIndex++;
      if (this.waveIndex < waves.length) {
        this.nextWaveAt = now + (waves[this.waveIndex].at - wave.at);
      } else {
        this.nextWaveAt = Infinity;
        this.checkWin();
      }
    }
  }

  warnWave() {
    this.waveWarnUntil = GameClock.now() + 2600;
    Sound.waveWarn();
  }

  spawnEnemy(id,row,offset=0,x=null) {
    const z = new Zombie(id,row,offset);
    z.maxHp = z.hp = Math.round(z.maxHp * this.diff.hp);
    z.helmetHp *= this.diff.hp;
    z.speed *= this.diff.speed;
    if(x!==null)z.x=x;
    this.zombies.push(z);
    return z;
  }
  spawnWave(typesExpr,spawns) {
    const rows=this.level.activeRows||[0,1,2,3,4];
    const plan=spawns||parseTypes(typesExpr).map(id=>({id,row:rows[Math.floor(Math.random()*rows.length)]}));
    plan.forEach((z,i)=>this.spawnEnemy(z.id,z.row,i*26+Math.random()*30));
  }
  summonBackup(z) {
    const rows=this.level.activeRows||[0,1,2,3,4];
    for(const row of [z.row-1,z.row+1])if(rows.includes(row))this.spawnEnemy('basic',row,0,Math.min(CFG.W+15,z.x+55));
  }
  isPlantable(col,row){
    return (!this.level.activeRows||this.level.activeRows.includes(row))&&!(this.level.blocked||[]).some(([c,r])=>c===col&&r===row);
  }

  checkWin() {
    if (this.level.endless) return;
    const wavesLeft = this.waveIndex < this.level.waves.length;
    if (wavesLeft) return;
    // 所有波次已放出，等场上殭屍清空
    const alive = this.zombies.some(z => !z.dead && !z.reachedHouse);
    if (!alive) this.finish(true);
  }

  /* ---------------- 自動收集陽光 ---------------- */
  setAutoCollect(on) {
    this.autoCollect = !!on;
    try { localStorage.setItem('garden-v2-release-autocollect', this.autoCollect ? '1' : '0'); } catch (e) {}
    return this.autoCollect;
  }

  static loadAutoCollect() {
    try {
      const v = localStorage.getItem('garden-v2-release-autocollect') ?? localStorage.getItem('garden-v2-preview-autocollect') ?? localStorage.getItem('pvz-web-autocollect');
      return v === null ? false : v === '1';   // 預設關閉
    } catch (e) { return false; }
  }

  /** 自动收集已落地（或下落中）的陽光，帶少量延迟更自然 */
  autoCollectSuns() {
    for (const s of this.suns) {
      if (s.collected) continue;
      if (s.age < 0.35) continue;              // 刚出现時給玩家看清的机會
      if (s.falling && s.y < s.targetY - 120) continue;  // 快落地再收
      this.collectSun(s);
    }
  }

  /* ================= 陽光 ================= */
  updateSkySun(now) {
    if (!this.level.skySun) return;
    if (now < this.skySunTimer) return;
    const [min,max]=this.level.skyRange||[CFG.SKY_SUN_MIN,CFG.SKY_SUN_MAX];
    this.skySunTimer = now + min + Math.random() * (max-min);

    const x = CFG.HUD_W + 40 + Math.random() * (CFG.COLS * CFG.CELL_W - 80);
    const targetY = CFG.TOP_OFFSET + 20 + Math.random() * (CFG.ROWS * CFG.CELL_H - 60);
    this.suns.push(new Sun(x, CFG.TOP_OFFSET + 6, targetY, 'sky'));
  }

  spawnSun(x, y, source) {
    const targetY = Math.min(CFG.H - 40, Math.max(CFG.TOP_OFFSET + 20, y + 10));
    const s = new Sun(x, y, targetY, source);
    s.falling = false;
    this.suns.push(s);
  }

  spawnProjectile(plant, x, y) {
    this.projectiles.push(new Projectile(plant, x, y));
  }

  collectSun(s) {
    if(s.collected || s.dead || this.state !== STATE.PLAYING) return false;
    s.collected = true;
    this.sun = Math.min(CFG.SUNBANK_MAX, this.sun + s.value);
    this.stats.sunCollected += s.value;
    this.stats.score += 2;
    Sound.sunCollect();
    this.bumpSunBox();
    return true;
  }

  bumpSunBox() {
    this.sunBump = GameClock.now();   // 由畫布 HUD 读取做缩放动畫
  }

  /* ================= 種植 / 铲除 ================= */
  plantAt(x, row) {
    // 找到覆盖 x 的植物（殭屍從右往左，取最靠近的）
    let best = null;
    for (const p of this.plants) {
      if (p.row !== row) continue;
      if (x >= p.x - 30 && x <= p.x + 30) {
        if (!best || p.x > best.x) best = p;
      }
    }
    return best;
  }

  plantStatus(id,col,row) {
    const def=PLANTS[id];
    if(!def || !this.level?.plants.includes(id) || !this.grid[row] || col<0 || col>=CFG.COLS) return "invalid";
    if(!this.isPlantable(col,row)) return "invalid";
    if(this.grid[row][col]) return "occupied";
    if(this.sun<def.cost) return "sun";
    if((this.cooldowns[id]||0)>GameClock.now()) return "cooldown";
    return "ready";
  }

  tryPlant(col, row, id=this.selected) {
    if (this.state !== STATE.PLAYING) return;
    const def = PLANTS[id];
    if (!def || !this.level?.plants.includes(id) || !this.grid[row] || col<0 || col>=CFG.COLS) return false;

    if (!this.isPlantable(col,row)) { this.toast('此格無法種植'); return false; }
    if (this.grid[row][col]) { this.toast('這裡已經有植物了'); Sound.error(); return; }
    if (this.sun < def.cost) { this.toast('陽光不足'); Sound.error(); return; }
    const cdLeft = (this.cooldowns[def.id] || 0) - GameClock.now();
    if (cdLeft > 0) { this.toast('此植物冷卻中'); Sound.error(); return; }

    const p = new Plant(def.id, col, row);
    this.plants.push(p);
    this.grid[row][col] = p;
    this.sun -= def.cost;
    this.cooldowns[def.id] = GameClock.now() + def.cd;
    this.stats.planted++;
    Sound.plant();
    this.puff(p.x, p.y + 24, '#8d6e63', 6);

    // 一次性植物立即触发
    if (p.isInstant) this.triggerInstant(p);

    // 選中态保留（方便连续種植），但若陽光不够则取消
    if (this.selected===id && this.sun < def.cost) this.selected = null;
    this.syncUI();
    return true;
  }

  tryShovel(col, row) {
    if(this.state!==STATE.PLAYING || !this.grid[row] || col<0 || col>=CFG.COLS) return false;
    const p = this.grid[row][col];
    if (!p) { this.toast('這裡沒有植物'); Sound.error(); return; }
    this.removePlant(p);
    this.shovelMode = false;
    this.toast('已移除植物');
    Sound.shovel();
    return true;
  }

  removePlant(p) {
    p.dead = true;
    if (this.grid[p.row] && this.grid[p.row][p.col] === p) this.grid[p.row][p.col] = null;
    this.plants = this.plants.filter(x => x !== p);
    this.puff(p.x, p.y, '#a5d6a7', 10);
  }

  /* ================= 一次性植物 ================= */
  triggerInstant(p) {
    const now = GameClock.now();
    if (p.def.tags.includes('explode')) {
      const r = p.def.blastRadius * CFG.CELL_W;
      this.explosions.push({ type: 'circle', x: p.x, y: p.y, radius: r, start: now, duration: 620 });
      this.zombies.forEach(z => {
        if (z.dead) return;
        if (Math.hypot(z.x - p.x, z.y - p.y) < r + 20) {
          z.damage(p.def.blastDamage);
          this.showText(z.x, z.y - 30, '💥', '#ff7043', 22);
        }
      });
      this.shake(500, 12);
      Sound.explode();
      this.pendingRemovals.push({p, at:GameClock.now()+60});
    } else if (p.def.tags.includes('laneBurn')) {
      this.explosions.push({
        type: 'lane', y: Grid.cellCY(p.row), start: now, duration: 900,
      });
      this.zombies.forEach(z => {
        if (z.dead || z.row !== p.row) return;
        z.damage(p.def.burnDamage);
      });
      this.shake(420, 8);
      Sound.explode();
      this.pendingRemovals.push({p, at:GameClock.now()+60});
    }
  }

  /* ================= 馬鈴薯地雷 ================= */
  checkMines() {
    for (const p of this.plants) {
      if (!p.isMine) continue;
      if (!p.armed && now_() >= p.armedAt) {
        p.armed = true;
        this.puff(p.x, p.y, '#ffd54f', 6);
      }
      if (!p.armed) continue;

      const hit = this.zombies.find(z =>
        !z.dead && z.row === p.row && Math.abs(z.x - p.x) < 40);
      if (hit) {
        this.explosions.push({
          type: 'circle', x: p.x, y: p.y, radius: CFG.CELL_W * 1.2,
          start: now_(), duration: 600,
        });
        this.zombies.forEach(z => {
          if (!z.dead && Math.hypot(z.x - p.x, z.y - p.y) < CFG.CELL_W * 1.3) {
            z.damage(p.def.blastDamage);
          }
        });
        this.shake(360, 7);
        Sound.explode();
        this.removePlant(p);
      }
    }
  }

  /* ================= 大嘴花 ================= */
  doChomp(plant, zombie) {
    zombie.damage(999999);
    plant.chewingUntil = GameClock.now() + plant.def.chewTime;
    this.showText(plant.x, plant.y - 34, '😋', '#aed581', 22);
    this.puff(plant.x, plant.y, '#c5e1a5', 8);
    Sound.chomp();
    this.stats.score += 3;
  }

  /* ================= 殭屍事件 ================= */
  onZombieKilled(z) {
    this.stats.killed++;
    this.stats.score += z.def.score;
    this.puff(z.x, z.y, '#7cb342', 10);
    Sound.zombieDie();
    if (z.def.id === 'gargantuar') this.shake(400, 10);
  }

  onZombieReachedHouse(z) {
    this.stats.leaked = (this.stats.leaked || 0) + 1;
    this.puff(z.x, z.y, '#e53935', 14);
    this.shake(600, 16);
    this.finish(false);
  }

  /* ================= 特效辅助 ================= */
  puff(x, y, color, n = 6) {
    for (let i = 0; i < n; i++) {
      this.particles.push(new Particle(x, y, color, {
        vx: (Math.random() * 2 - 1) * 110,
        vy: (Math.random() * -1.2 - 0.2) * 80,
        size: 2 + Math.random() * 3,
        decay: 1.8 + Math.random(),
      }));
    }
  }

  showText(x, y, text, color, size) {
    this.texts.push(new FloatText(x, y, text, color, size));
  }

  shake(duration, magnitude) {
    this.shakeUntil = GameClock.now() + duration;
    this.shakeMag = magnitude;
  }

  toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), 1400);
  }

  /* ================= 结算 ================= */
  finish(win) {
    if (this.state === STATE.RESULT) return;
    this.state = STATE.RESULT;

    const score = this.stats.score + (win ? 200 + this.level.id * 100 : 0);
    this.stats.score = score;
    if(!this.practice)this.saveProgress(win, score);

    if (win) Sound.win(this.level.id); else Sound.lose();

    this.onFinish(win, score);
    this.onStateChange();
  }

  saveProgress(win, score) {
    try {
      const data = Game.loadProgress();
      data.best = Math.max(data.best || 0, score);
      if (win) {
        const next = this.level.id + 1;
        data.unlocked = Math.max(data.unlocked || 1, Math.min(next, LEVELS.length));
        data.stars = data.stars || {};
        data.stars[this.level.id] = Math.max(data.stars[this.level.id] || 0, this.computeStars());
      }
      localStorage.setItem('garden-v2-release-progress', JSON.stringify(data));
    } catch (e) { /* 隐私模式下忽略 */ }
  }

  computeStars() {
    const lost = this.stats.leaked || 0;
    if (lost === 0) return 3;
    if (lost <= 1) return 2;
    return 1;
  }

  static loadProgress() {
    const data = { unlocked: 1, best: 0, stars: {} };
    const read = key => {
      try {
        const p = JSON.parse(localStorage.getItem(key));
        if (!p || !Number.isFinite(p.unlocked)) return false;
        data.unlocked = Math.max(data.unlocked, Math.min(51, Math.floor(p.unlocked)));
        if (Number.isFinite(Number(p.best))) data.best = Math.max(data.best, Number(p.best));
        for (const [id, stars] of Object.entries(p.stars || {})) {
          if (/^[1-9]\d*$/.test(id) && Number(id) <= 50 && Number.isFinite(Number(stars))) {
            data.stars[id] = Math.max(data.stars[id] || 0, Math.min(3, Math.max(0, Math.floor(Number(stars)))));
          }
        }
        return true;
      } catch (e) { return false; }
    };
    if (read('garden-v2-release-progress')) return data;
    const old = read('pvz-web-progress');
    const preview = read('garden-v2-preview-progress');
    if (old || preview) {
      try { localStorage.setItem('garden-v2-release-progress', JSON.stringify(data)); } catch (e) {}
    }
    return data;
  }

  /* ================= 輸入 ================= */
  selectPlant(id, toggle=true) {
    if(this.state!==STATE.PLAYING || !this.level?.plants.includes(id)) return false;
    if (this.shovelMode) this.shovelMode = false;
    if (this.selected === id && toggle) { this.selected = null; this.syncUI(); return false; }
    else {
      const cdLeft = (this.cooldowns[id] || 0) - GameClock.now();
      if (cdLeft > 0) { this.toast('此植物冷卻中'); Sound.error(); return; }
      if (this.sun < PLANTS[id].cost) { this.toast('陽光不足'); Sound.error(); return; }
      this.selected = id;
      Sound.click();
    }
    this.syncUI();
    return this.selected===id;
  }

  toggleShovel() {
    this.shovelMode = !this.shovelMode;
    if (this.shovelMode) this.selected = null;
    Sound.click();
    this.syncUI();
  }

  onPointerMove(x, y) {
    this.hover = Grid.pick(x, y);
  }

  onPointerDown(x, y) {
    if (this.state !== STATE.PLAYING && this.state !== STATE.PAUSED) return;

    // 1) 暫停按鈕（任何狀態下都可點）
    if (hitRect(pauseRect(), x, y)) { if (this.onPauseRequest) this.onPauseRequest(); return; }
    if (this.state !== STATE.PLAYING) return;

    // 2) 陽光（優先级高于 HUD，因为陽光可能飘到面板区域）
    for (let i = this.suns.length - 1; i >= 0; i--) {
      const s = this.suns[i];
      if (!s.collected && s.hitTest(x, y)) { this.collectSun(s); return; }
    }

    // 3) 頂部 HUD：種子卡 / 鏟子
    if (y <= UI.panel.y + UI.panel.h) {
      const rects = seedRects(this.level.plants);
      for (const r of rects) {
        if (hitRect(r, x, y)) { this.selectPlant(r.id); return; }
      }
      if (hitRect(shovelRect(this.level.plants), x, y)) { this.toggleShovel(); return; }
      return;
    }

    // 4) 草坪格子
    const cell = Grid.pick(x, y);
    if (!cell) return;
    if (this.shovelMode) { this.tryShovel(cell.col, cell.row); return; }
    if (this.selected) { this.tryPlant(cell.col, cell.row); return; }
  }

  /* ================= UI 同步（HUD 已畫進畫布，此处仅保留钩子） ================= */
  syncUI() {
    if(this.onFrame) this.onFrame();
  }

  /* ================= 渲染入口（含震屏） ================= */
  get shakeOffset() {
    const now = GameClock.now();
    if (now > this.shakeUntil) return { x: 0, y: 0 };
    const k = (this.shakeUntil - now) / 500;
    return {
      x: (Math.random() * 2 - 1) * this.shakeMag * k,
      y: (Math.random() * 2 - 1) * this.shakeMag * k,
    };
  }

  static now() { return GameClock.now(); }
}

function now_() { return GameClock.now(); }

