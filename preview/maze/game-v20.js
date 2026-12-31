/*!
 * Pac-Man — vanilla HTML5 canvas arcade game.
 * Copyright (c) 2026 hammadshakeelai. MIT License.
 * No dependencies, no build step. Everything is drawn with canvas primitives.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------- maze
  // '#' wall   '.' pellet   'o' power pellet   '-' ghost-house door
  // ' ' empty walkable   'X' void (outside the maze; never walkable, never drawn)
  var MAZE = [
    '############################',
    '#............##............#',
    '#.####.#####.##.#####.####.#',
    '#o####.#####.##.#####.####o#',
    '#.####.#####.##.#####.####.#',
    '#..........................#',
    '#.####.##.########.##.####.#',
    '#.####.##.########.##.####.#',
    '#......##....##....##......#',
    '######.##### ## #####.######',
    'XXXXX#.##### ## #####.#XXXXX',
    'XXXXX#.##          ##.#XXXXX',
    'XXXXX#.##X###--###X##.#XXXXX',
    '######.##X#      #X##.######',
    '      .   #      #   .      ',
    '######.##X#      #X##.######',
    'XXXXX#.##X########X##.#XXXXX',
    'XXXXX#.##XXXXXXXXXX##.#XXXXX',
    'XXXXX#.##XXXXXXXXXX##.#XXXXX',
    '######.##XXXXXXXXXX##.######',
    '#............##............#',
    '#.####.#####.##.#####.####.#',
    '#.####.#####.##.#####.####.#',
    '#o..##.......  .......##..o#',
    '###.##.##.########.##.##.###',
    '###.##.##.########.##.##.###',
    '#......##....##....##......#',
    '#.##########.##.##########.#',
    '#.##########.##.##########.#',
    '#..........................#',
    '############################'
  ];

  var COLS = 28, ROWS = 31, TILE = 16;
  var W = COLS * TILE, H = ROWS * TILE;

  // Tunnel row + ghost-house geometry, derived once from the layout above.
  var TUNNEL_ROW = 14;
  var DOOR_ROW = 12, DOOR_COL_A = 13, DOOR_COL_B = 14;
  var HOUSE_CX = 13.5, HOUSE_CY = 14;      // tile coords of the house centre
  var PAC_START = { col: 13.5, row: 23 };
  // Bonus fruit sits in the corridor above the ghost house. It MUST be a tile
  // Pac-Man can actually stand on, so the pickup test can succeed -- the classic
  // arcade spot below the house is void in this layout. test/logic.test.js
  // flood-fills the board and fails if this tile is ever unreachable.
  var FRUIT_TILE = { col: 13.5, row: 11.5 };

  // ---------------------------------------------------------------- tuning
  var PAC_SPEED = 8.4;        // tiles per second
  var GHOST_SPEED = 7.6;
  var FRIGHT_SPEED = 4.6;
  var EYES_SPEED = 17;
  var FRIGHT_BASE = 7;        // seconds of frightened time at level 1
  const DIFFICULTIES = {
    easy: { player:8.8, enemy:6.25, growth:.12, cap:7.8, fright:9, minFright:3, release:6, hit:.55, scatter:1.35 },
    normal: { player:8.4, enemy:7.15, growth:.18, cap:8.5, fright:7.5, minFright:2.5, release:4.8, hit:.62, scatter:1.15 },
    hard: { player:8.4, enemy:7.75, growth:.20, cap:9.1, fright:6, minFright:1.8, release:4, hit:.66, scatter:1 },
    expert: { player:8.4, enemy:8.15, growth:.22, cap:9.6, fright:5, minFright:1.2, release:3.4, hit:.70, scatter:.85 }
  };
  function tuning(){return DIFFICULTIES[game.difficulty] || DIFFICULTIES.normal;}
  function enemySpeed(){const t=tuning();return Math.min(t.cap,t.enemy+(game.level-1)*t.growth);}
  function phaseDuration(wave){return WAVES[wave]*(wave%2===0?tuning().scatter*Math.max(.72,1-(game.level-1)*.045):1);}
  var STEP = 1 / 120;         // fixed physics timestep

  // Classic scatter/chase alternation (seconds). Ghosts reverse on each switch.
  var WAVES = [7, 20, 7, 20, 5, 20, 5, Infinity];

  var PELLET_PTS = 10, POWER_PTS = 50, FRUIT_PTS = 100;
  var GHOST_PTS = [200, 400, 800, 1600];

  var UP = { x: 0, y: -1, name: 'up' };
  var DOWN = { x: 0, y: 1, name: 'down' };
  var LEFT = { x: -1, y: 0, name: 'left' };
  var RIGHT = { x: 1, y: 0, name: 'right' };
  var NONE = { x: 0, y: 0, name: 'none' };
  // Ghost tie-break order is the arcade's: up, left, down, right.
  var TURN_ORDER = [UP, LEFT, DOWN, RIGHT];
  var DIR_BY_NAME = { up: UP, down: DOWN, left: LEFT, right: RIGHT };

  function opposite(d) {
    if (d === UP) return DOWN;
    if (d === DOWN) return UP;
    if (d === LEFT) return RIGHT;
    if (d === RIGHT) return LEFT;
    return NONE;
  }

  // ---------------------------------------------------------------- grid
  var grid = [];        // mutable copy of MAZE, pellets get cleared from it
  var pelletTotal = 0;
  var pelletsLeft = 0;

  // Original additional shortcuts; level one remains unchanged.
  const ROUTES=[[],[[3,2,4],[24,2,4],[8,27,28],[19,27,28]],[[9,21,22],[18,21,22],[4,27,28],[23,27,28]],[[4,2,4],[23,2,4],[10,21,22],[17,21,22]]];
  const PALETTES=['#2a2ad8','#199f9c','#a05edb','#bc7138'];
  function makeLayout(level){
    const cells=MAZE.map(row=>row.split(''));
    for(const [x,a,b] of ROUTES[(level-1)%ROUTES.length]){
      if(!['.','o',' '].includes(cells[a-1][x])||!['.','o',' '].includes(cells[b+1][x]))continue;
      for(let y=a;y<=b;y++)if(cells[y][x]==='#')cells[y][x]='.';
    }
    return cells;
  }
  function resetGrid() {
    grid=makeLayout(game.level);
    rebuildReturnRoutes();
    pelletTotal = 0;
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var ch = grid[r][c];
        if (ch === '.' || ch === 'o') pelletTotal++;
      }
    }
    pelletsLeft = pelletTotal;
  }

  function tileAt(col, row) {
    if (row < 0 || row >= ROWS) return '#';
    // The tunnel row wraps horizontally; every other row is walled at the edges.
    if (col < 0 || col >= COLS) return row === TUNNEL_ROW ? ' ' : '#';
    return grid[row][col];
  }

  // Solid for drawing purposes: walls and the void behind them.
  function isSolid(col, row) {
    var t = tileAt(col, row);
    return t === '#' || t === 'X';
  }

  // Passable for an entity. Ghosts may cross the house door; Pac-Man may not.
  function passable(col, row, allowDoor) {
    var t = tileAt(col, row);
    if (t === '#' || t === 'X') return false;
    if (t === '-') return !!allowDoor;
    return true;
  }

  let returnRoutes;
  function rebuildReturnRoutes(){
    returnRoutes=new Map();
    const q=[[13,11]];returnRoutes.set('13,11',0);
    for(let i=0;i<q.length;i++){
      const [x,y]=q[i],d=returnRoutes.get(x+','+y);
      for(const v of TURN_ORDER){
        const ny=y+v.y,nx=ny===TUNNEL_ROW?(x+v.x+COLS)%COLS:x+v.x;
        const k=nx+','+ny;
        if(!returnRoutes.has(k)&&passable(nx,ny,false)){returnRoutes.set(k,d+1);q.push([nx,ny]);}
      }
    }
  }
  function returnDirection(g){
    let best=NONE,n=Infinity;
    for(const v of TURN_ORDER){
      const y=g.row+v.y,x=y===TUNNEL_ROW?(g.col+v.x+COLS)%COLS:g.col+v.x;
      const d=returnRoutes.get(x+','+y);
      if(d!==undefined&&d<n){n=d;best=v;}
    }
    return best;
  }
  function wrapX(x) {
    if (x < 0) return x + W;
    if (x >= W) return x - W;
    return x;
  }

  // ---------------------------------------------------------------- movement
  // Entities keep pixel-precise positions but only ever make decisions when
  // sitting exactly on a tile centre. `advance` walks the entity forward in
  // slices that stop on each centre, so a turn is never missed at high speed
  // and floating-point drift is snapped away every tile.

  function makeEntity(col, row) {
    return {
      x: (col + 0.5) * TILE,
      y: (row + 0.5) * TILE,
      dir: NONE,
      next: NONE,
      col: Math.floor(col),
      row: Math.floor(row)
    };
  }

  function cellCentre(x) { return (Math.floor(x / TILE) + 0.5) * TILE; }

  // Distance along `dir` until the next tile centre. 0 means we are on one.
  function distToCentre(e) {
    if (e.dir === RIGHT) { var cx = cellCentre(e.x); return e.x <= cx ? cx - e.x : cx + TILE - e.x; }
    if (e.dir === LEFT)  { var cl = cellCentre(e.x); return e.x >= cl ? e.x - cl : e.x - (cl - TILE); }
    if (e.dir === DOWN)  { var cy = cellCentre(e.y); return e.y <= cy ? cy - e.y : cy + TILE - e.y; }
    if (e.dir === UP)    { var cu = cellCentre(e.y); return e.y >= cu ? e.y - cu : e.y - (cu - TILE); }
    return 0;
  }

  function snapToCentre(e) {
    e.col = Math.floor(wrapX(e.x) / TILE);
    e.row = Math.floor(e.y / TILE);
    e.x = (e.col + 0.5) * TILE;
    e.y = (e.row + 0.5) * TILE;
  }

  function shift(e, dist) {
    e.x = wrapX(e.x + e.dir.x * dist);
    e.y += e.dir.y * dist;
  }

  // `onCentre` decides the next heading; returning nothing leaves dir as-is.
  function advance(e, dist, onCentre) {
    var guard = 0;
    while (dist > 1e-9 && guard++ < 512) {
      var d = e.dir === NONE ? 0 : distToCentre(e);
      if (d <= 1e-9) {
        snapToCentre(e);
        onCentre(e);
        if (e.dir === NONE) return;
        var s1 = Math.min(dist, TILE);
        shift(e, s1);
        dist -= s1;
      } else {
        var s2 = Math.min(dist, d);
        shift(e, s2);
        dist -= s2;
        if (s2 === d) snapToCentre(e);
      }
    }
  }

  // ---------------------------------------------------------------- ghosts
  // Each ghost is the arcade personality: a different target tile, same rules.
  var GHOST_DEFS = [
    { key: 'blinky', colour: '#ff3c3c', scatter: { col: 25, row: 0 },  start: { col: 13.5, row: 11 }, dot: 0,  home: false },
    { key: 'pinky',  colour: '#ffb0dd', scatter: { col: 2,  row: 0 },  start: { col: 13.5, row: 14 }, dot: 0,  home: true },
    { key: 'inky',   colour: '#3ce0ff', scatter: { col: 27, row: 30 }, start: { col: 11.5, row: 14 }, dot: 30, home: true },
    { key: 'clyde',  colour: '#ffab4a', scatter: { col: 0,  row: 30 }, start: { col: 15.5, row: 14 }, dot: 60, home: true }
  ];

  function makeGhost(def) {
    var g = makeEntity(def.start.col, def.start.row);
    g.key = def.key;
    g.colour = def.colour;
    g.scatter = def.scatter;
    g.startAt = def.start;
    g.dotLimit = def.dot;
    g.state = def.home ? 'house' : 'roam';   // house | leaving | roam | eaten
    g.dir = def.home ? UP : LEFT;
    g.frightened = false;
    g.bob = Math.random() * Math.PI * 2;
    return g;
  }

  function ghostTarget(g, game) {
    if (g.state === 'eaten') return { col: HOUSE_CX, row: HOUSE_CY };
    if (g.frightened) return null;                       // frightened = random
    if (game.mode === 'scatter') return g.scatter;

    var pac = game.pac;
    var pc = pac.col, pr = pac.row, pd = pac.dir;

    if (g.key === 'blinky') return { col: pc, row: pr };

    if (g.key === 'pinky') {
      // Four tiles ahead of Pac-Man.
      return { col: pc + pd.x * 4, row: pr + pd.y * 4 };
    }

    if (g.key === 'inky') {
      // Vector from Blinky to two-ahead-of-Pac, doubled.
      var b = game.ghosts[0];
      var ax = pc + pd.x * 2, ay = pr + pd.y * 2;
      return { col: ax + (ax - b.col), row: ay + (ay - b.row) };
    }

    // Clyde: chases while far, retreats to his corner within eight tiles.
    var dx = g.col - pc, dy = g.row - pr;
    if (dx * dx + dy * dy > 64) return { col: pc, row: pr };
    return g.scatter;
  }

  function ghostSpeed(g) {
    if (g.state === 'eaten') return EYES_SPEED;
    if (g.state === 'house' || g.state === 'leaving') return enemySpeed() * 0.6;
    if (g.frightened) return FRIGHT_SPEED;
    // Ghosts crawl through the side tunnel, as in the original.
    if (g.row === TUNNEL_ROW && (g.col <= 5 || g.col >= 22)) return enemySpeed() * 0.55;
    // Late-board pressure is gated to later stages, leaving the accepted first level alone.
    if(g.key==="blinky"&&game.level>=3&&pelletsLeft<=Math.ceil(pelletTotal*.18))return Math.min(tuning().cap,enemySpeed()*1.07);
    return enemySpeed();
  }

  // Decide a heading at a tile centre: never reverse, pick the legal move that
  // lands nearest the target, tie-broken up > left > down > right.
  function ghostDecide(g, game) {
    if(g.state==='eaten'){
      if(g.col===13&&g.row===11){g.state='revive';g.dir=NONE;return;}
      g.dir=returnDirection(g);return;
    }
    var allowDoor = g.state === 'eaten' || g.state === 'leaving' || g.state === 'house';
    var target = ghostTarget(g, game);
    var back = opposite(g.dir);
    var options = [], i, d;

    for (i = 0; i < TURN_ORDER.length; i++) {
      d = TURN_ORDER[i];
      if (d === back) continue;
      if (passable(g.col + d.x, g.row + d.y, allowDoor)) options.push(d);
    }
    if (!options.length) { g.dir = back; return; }

    if (!target) {                                   // frightened: pick at random
      g.dir = options[(Math.random() * options.length) | 0];
      return;
    }

    var best = options[0], bestD = Infinity;
    for (i = 0; i < options.length; i++) {
      d = options[i];
      var nx = g.col + d.x - target.col, ny = g.row + d.y - target.row;
      var dist = nx * nx + ny * ny;
      if (dist < bestD) { bestD = dist; best = d; }
    }
    g.dir = best;
  }

  // ---------------------------------------------------------------- state
  var game = {
    state: 'ready',      // ready | playing | dying | levelclear | over | paused
    pac: null,
    ghosts: [],
    score: 0,
    high: 0,
    lives: 3,
    level: 1,
    difficulty: 'normal',
    mode: 'scatter',
    wave: 0,
    waveTimer: 0,
    frightTimer: 0,
    ghostChain: 0,
    dotsThisLife: 0,
    releaseTimer: 0,
    timer: 0,            // generic phase timer (ready / dying / levelclear)
    fruit: null,
    fruitTimer: 0,
    fruitsShown: 0,
    pops: []             // floating score popups
  };

  function resetActors() {
    game.pac = makeEntity(PAC_START.col, PAC_START.row);
    game.pac.dir = LEFT;
    game.pac.next = LEFT;
    game.pac.mouth = 0;
    game.pac.dead = 0;

    game.ghosts = GHOST_DEFS.map(makeGhost);
    game.mode = 'scatter';
    game.wave = 0;
    game.waveTimer = phaseDuration(0);
    game.frightTimer = 0;
    game.ghostChain = 0;
    game.dotsThisLife = 0;
    game.releaseTimer = 0;
    game.fruit = null;
    game.fruitTimer = 0;
  }

  function startLevel(nextLevel) {
    if (nextLevel) { game.level++; game.fruitsShown = 0; resetGrid(); }
    resetActors();
    game.state = 'ready';
    document.getElementById('arcadePause').hidden=true;
    game.timer = 2;
    game.resumeState = null;
    document.getElementById("arcadePause").hidden=true;
    syncHud();
  }

  function newGame(difficulty) {
    sfx.unlock();
    game.difficulty = DIFFICULTIES[difficulty] ? difficulty : game.difficulty;
    try {game.high=Number(localStorage.getItem("retro.maze.release.high."+game.difficulty))||0;}catch(e){}
    game.score = 0;
    game.lives = 3;
    game.level = 1;
    game.fruitsShown = 0;
    game.pops = [];
    resetGrid();
    resetActors();
    game.state = 'ready';
    game.timer = 2;
    game.resumeState = null;
    document.getElementById("arcadePause").hidden=true;
    syncHud();
    hideOverlay();
  }

  function addScore(n) {
    game.score += n;
    if (game.score > game.high) {
      game.high = game.score;
      try { localStorage.setItem('retro.maze.release.high.'+game.difficulty, String(game.high)); } catch (e) { /* private mode */ }
    }
    syncHud();
  }

  function popup(x, y, text, colour) {
    game.pops.push({ x: x, y: y, text: text, colour: colour || '#fff', life: 1 });
  }

  // ---------------------------------------------------------------- pac-man
  function updatePac(dt) {
    var pac = game.pac;

    // A 180° turn is legal anywhere, so reversing feels instant.
    if (pac.next !== NONE && pac.next === opposite(pac.dir)) {
      pac.dir = pac.next;
    }

    advance(pac, tuning().player * TILE * dt, function (e) {
      if (e.next !== NONE && passable(e.col + e.next.x, e.row + e.next.y, false)) {
        e.dir = e.next;
      }
      if (!passable(e.col + e.dir.x, e.row + e.dir.y, false)) e.dir = NONE;
    });

    if (pac.dir !== NONE) pac.mouth += dt * 11;
    eatAt(pac.col, pac.row);
  }

  function eatAt(col, row) {
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;
    var t = grid[row][col];
    if (t !== '.' && t !== 'o') return;

    grid[row][col] = ' ';
    pelletsLeft--;
    game.dotsThisLife++;
    game.releaseTimer=0;

    if (t === '.') {
      addScore(PELLET_PTS);
      sfx.waka();
    } else {
      addScore(POWER_PTS);
      sfx.power();
      game.ghostChain = 0;
      game.frightTimer = Math.max(tuning().fright - (game.level - 1) * 0.45, tuning().minFright);
      game.ghosts.forEach(function (g) {
        if (g.state === 'roam') { g.frightened = true; g.dir = opposite(g.dir); }
      });
    }

    // Bonus fruit appears twice a level, as pellets run down.
    var eaten = pelletTotal - pelletsLeft;
    if (game.fruitsShown<2 && eaten >= Math.round(pelletTotal * [70/244,170/244][game.fruitsShown]) && !game.fruit) {
      game.fruitsShown++;
      game.fruit = { col: FRUIT_TILE.col, row: FRUIT_TILE.row, points: [100,250,400,650,900,1200][Math.min(game.level-1,5)], kind:(game.level-1)%3 };
      game.fruitTimer = 9.5;
    }

    if (pelletsLeft === 0) {
      game.state = 'levelclear';
      game.timer = 2.2;
      sfx.levelUp();
    }
  }

  // ---------------------------------------------------------------- ghosts
  function updateGhost(g, dt) {
    if (g.state === 'house') {
      // Bob in place until this ghost's dot quota (or the idle timer) frees it.
      g.bob += dt * 3.4;
      g.y = (g.startAt.row + 0.5) * TILE + Math.sin(g.bob) * TILE * 0.36;
      var freed = game.dotsThisLife >= g.dotLimit || game.releaseTimer > tuning().release;
      if (freed) { g.state = 'leaving'; game.releaseTimer = 0; }
      return;
    }

    if (g.state === 'leaving') {
      // Slide to the door column, then rise out of the house.
      var tx = HOUSE_CX * TILE, ty = (DOOR_ROW - 0.5) * TILE;
      var sp = enemySpeed() * 0.72 * TILE * dt;
      if (Math.abs(g.x - tx) > 0.5) {
        g.x += Math.sign(tx - g.x) * Math.min(sp, Math.abs(tx - g.x));
        g.dir = UP;
      } else {
        g.x = tx;
        g.y -= Math.min(sp, g.y - ty);
        g.dir = UP;
        if (g.y <= ty + 0.5) {
          g.y = ty;
          g.x = tx;
          g.state = 'roam';
          g.dir = LEFT;          // set last: the ghost is out and heading off
          g.frightened = game.frightTimer > 0 && !g.recovering;
          g.recovering=false;
          snapToCentre(g);
        }
      }
      return;
    }

    if (g.state === 'revive') {
      var rx = HOUSE_CX * TILE, ry = (HOUSE_CY + 0.5) * TILE;
      var rs = EYES_SPEED * 0.55 * TILE * dt;
      g.x += Math.sign(rx - g.x) * Math.min(rs, Math.abs(rx - g.x));
      g.y += Math.sign(ry - g.y) * Math.min(rs, Math.abs(ry - g.y));
      if (Math.abs(g.x - rx) < 0.5 && Math.abs(g.y - ry) < 0.5) {
        g.x = rx; g.y = ry;
        g.state = 'leaving';
        g.frightened = false;
      }
      return;
    }

    advance(g, ghostSpeed(g) * TILE * dt, function (e) { ghostDecide(e, game); });


  }

  function updateModes(dt) {
    if (game.frightTimer > 0) {
      game.frightTimer -= dt;
      if (game.frightTimer <= 0) {
        game.frightTimer = 0;
        game.ghosts.forEach(function (g) { g.frightened = false; });
      }
      return;   // the scatter/chase clock pauses while ghosts are frightened
    }

    game.waveTimer -= dt;
    if (game.waveTimer <= 0 && game.wave < WAVES.length - 1) {
      game.wave++;
      game.mode = game.mode === 'scatter' ? 'chase' : 'scatter';
      game.waveTimer = phaseDuration(game.wave);
      game.ghosts.forEach(function (g) {
        if (g.state === 'roam') g.dir = opposite(g.dir);
      });
    }
  }

  function checkCollisions() {
    var pac = game.pac;
    for (var i = 0; i < game.ghosts.length; i++) {
      var g = game.ghosts[i];
      if (g.state !== 'roam') continue;

      var dx = Math.abs(g.x - pac.x);
      dx = Math.min(dx, W - dx);              // account for the tunnel wrap
      var dy = Math.abs(g.y - pac.y);
      if (dx * dx + dy * dy > (TILE * tuning().hit) ** 2) continue;

      if (g.frightened) {
        var pts = GHOST_PTS[Math.min(game.ghostChain, GHOST_PTS.length - 1)];
        game.ghostChain++;
        addScore(pts);
        popup(g.x, g.y, String(pts), '#3ce0ff');
        g.frightened = false;
        g.state = 'eaten';
        g.recovering=true;
        sfx.eatGhost(game.ghostChain);
      } else if (g.state === 'roam') {
        game.state = 'dying';
        game.timer = 1.85;
        pac.dead = 0;
        sfx.death();
        return;
      }
    }

    // Bonus fruit pickup.
    if (game.fruit) {
      var fx = Math.abs(game.fruit.col * TILE - pac.x);
      var fy = Math.abs(game.fruit.row * TILE - pac.y);
      if (fx < TILE * 0.8 && fy < TILE * 0.8) {
        var fp = game.fruit.points || FRUIT_PTS * game.level;
        addScore(fp);
        popup(pac.x, pac.y, String(fp), '#ffd54a');
        game.fruit = null;
        sfx.fruit();
      }
    }
  }

  // ---------------------------------------------------------------- loop
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  function update(dt) {
    if(game.state==='paused')return;
    var i;

    for (i = game.pops.length - 1; i >= 0; i--) {
      game.pops[i].life -= dt * 1.1;
      game.pops[i].y -= dt * 14;
      if (game.pops[i].life <= 0) game.pops.splice(i, 1);
    }

    if (game.state === 'ready') {
      game.timer -= dt;
      if (game.timer <= 0) game.state = 'playing';
      return;
    }

    if (game.state === 'dying') {
      game.timer -= dt;
      game.pac.dead = Math.min(1, 1 - game.timer / 1.85);
      if (game.timer <= 0) {
        game.lives--;
        syncHud();
        if (game.lives <= 0) {
          game.state = 'over';
          showOverlay('遊戲結束', '最終分數 ' + game.score, '重新挑戰');
          saveSession();
        } else {
          resetActors();
          game.state = 'ready';
          game.timer = 1.6;
        }
      }
      return;
    }

    if (game.state === 'levelclear') {
      game.timer -= dt;
      if (game.timer <= 0) startLevel(true);
      return;
    }

    if (game.state !== 'playing') return;

    game.releaseTimer += dt;
    updateModes(dt);
    updatePac(dt);
    for (i = 0; i < game.ghosts.length; i++) updateGhost(game.ghosts[i], dt);
    if(game.state==='playing')checkCollisions();

    if (game.fruit) {
      game.fruitTimer -= dt;
      if (game.fruitTimer <= 0) game.fruit = null;
    }
  }

  var acc = 0, last = 0;
  function frame(now) {
    if (!last) last = now;
    var delta = Math.min((now - last) / 1000, 0.25);   // clamp after a tab switch
    last = now;
    acc += delta;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    render(now / 1000);
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- render
  function drawMaze(t) {
    var c, r;

    // Walls are drawn as outlines along every solid/open boundary, which gives
    // the corridors the twin-line look of the arcade board.
    ctx.strokeStyle = PALETTES[(game.level-1)%PALETTES.length];
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(60,60,255,.75)';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        if (!isSolid(c, r)) continue;
        var x = c * TILE, y = r * TILE;
        if (!isSolid(c, r - 1)) { ctx.moveTo(x, y); ctx.lineTo(x + TILE, y); }
        if (!isSolid(c, r + 1)) { ctx.moveTo(x, y + TILE); ctx.lineTo(x + TILE, y + TILE); }
        if (!isSolid(c - 1, r)) { ctx.moveTo(x, y); ctx.lineTo(x, y + TILE); }
        if (!isSolid(c + 1, r)) { ctx.moveTo(x + TILE, y); ctx.lineTo(x + TILE, y + TILE); }
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Ghost-house door.
    ctx.strokeStyle = '#ff9ec4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(DOOR_COL_A * TILE + 1, DOOR_ROW * TILE + TILE / 2);
    ctx.lineTo((DOOR_COL_B + 1) * TILE - 1, DOOR_ROW * TILE + TILE / 2);
    ctx.stroke();

    // Pellets.
    var pulse = 0.5 + 0.5 * Math.sin(t * 6);
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        var tile = grid[r][c];
        if (tile !== '.' && tile !== 'o') continue;
        var px = c * TILE + TILE / 2, py = r * TILE + TILE / 2;
        if (tile === '.') {
          ctx.fillStyle = '#ffe8b0';
          ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
        } else {
          ctx.fillStyle = '#ffd54a';
          ctx.shadowColor = 'rgba(255,213,74,.9)';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(px, py, 3.6 + pulse * 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }
  }

  function drawPac() {
    var pac = game.pac;
    var r = TILE * 0.62;
    ctx.save();
    ctx.translate(pac.x, pac.y);

    if (game.state === 'dying') {
      // Death: the wedge opens until Pac-Man vanishes.
      var open = pac.dead * Math.PI;
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#ffd54a';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * (1 - pac.dead * 0.25), open, Math.PI * 2 - open);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    var ang = pac.dir === LEFT ? Math.PI
            : pac.dir === UP ? -Math.PI / 2
            : pac.dir === DOWN ? Math.PI / 2 : 0;
    ctx.rotate(ang);

    var mouth = (game.state === 'playing' && pac.dir !== NONE)
      ? Math.abs(Math.sin(pac.mouth)) * 0.32 : 0.1;

    ctx.fillStyle = '#ffd54a';
    ctx.shadowColor = 'rgba(255,213,74,.55)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, mouth * Math.PI, Math.PI * 2 - mouth * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGhost(g, t) {
    var r = TILE * 0.6;
    var x = g.x, y = g.y;
    var flashing = g.frightened && game.frightTimer < 2 && Math.floor(t * 8) % 2 === 0;
    var eyesOnly = (g.state === 'eaten'||g.state==='revive');
    var i, k;

    if (!eyesOnly) {
      ctx.fillStyle = g.frightened ? (flashing ? '#ffffff' : '#2438d8') : g.colour;
      ctx.beginPath();
      ctx.arc(x, y - r * 0.12, r, Math.PI, 0);
      // Wavy skirt.
      var base = y + r * 0.85, legs = 4, span = (r * 2) / legs;
      ctx.lineTo(x + r, base);
      for (i = 0; i < legs; i++) {
        var x0 = x + r - i * span;
        var dip = (i % 2 === 0) ? r * 0.26 : 0;
        ctx.quadraticCurveTo(x0 - span / 2, base - dip - r * 0.18, x0 - span, base - dip);
      }
      ctx.lineTo(x - r, y - r * 0.12);
      ctx.closePath();
      ctx.fill();
    }

    if (g.frightened && !eyesOnly) {
      // Frightened face: dot eyes and a zig-zag mouth.
      ctx.fillStyle = flashing ? '#d81919' : '#ffffff';
      ctx.fillRect(x - r * 0.42, y - r * 0.28, 3, 3);
      ctx.fillRect(x + r * 0.24, y - r * 0.28, 3, 3);
      ctx.strokeStyle = flashing ? '#d81919' : '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (k = 0; k <= 4; k++) {
        var zx = x - r * 0.55 + (k * r * 1.1) / 4;
        var zy = y + r * 0.3 + ((k % 2) ? -3 : 0);
        if (k === 0) { ctx.moveTo(zx, zy); } else { ctx.lineTo(zx, zy); }
      }
      ctx.stroke();
      return;
    }

    // Eyes track the direction of travel.
    var dx = g.dir.x * r * 0.22, dy = g.dir.y * r * 0.22;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.34, y - r * 0.18, r * 0.3, r * 0.36, 0, 0, Math.PI * 2);
    ctx.ellipse(x + r * 0.34, y - r * 0.18, r * 0.3, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a4a';
    ctx.beginPath();
    ctx.arc(x - r * 0.34 + dx, y - r * 0.18 + dy, r * 0.16, 0, Math.PI * 2);
    ctx.arc(x + r * 0.34 + dx, y - r * 0.18 + dy, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFruit() {
    if (!game.fruit) return;
    var x = game.fruit.col * TILE, y = game.fruit.row * TILE;
    ctx.fillStyle = ['#ff4d4d','#ffb443','#a46cff'][game.fruit.kind||0];
    ctx.beginPath();
    ctx.arc(x - 3, y + 2, 5, 0, Math.PI * 2);
    ctx.arc(x + 3, y + 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3ddc6b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 1);
    ctx.quadraticCurveTo(x + 4, y - 8, x + 9, y - 9);
    ctx.stroke();
  }

  function centreText(text, y, size, colour) {
    ctx.font = '700 ' + size + 'px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colour;
    ctx.fillText(text, W / 2, y);
  }

  function render(t) {
    var i;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    drawMaze(t);
    drawFruit();

    if (game.state !== 'levelclear') {
      for (i = 0; i < game.ghosts.length; i++) drawGhost(game.ghosts[i], t);
    }
    if (game.state !== 'over') drawPac();

    for (i = 0; i < game.pops.length; i++) {
      var pop = game.pops[i];
      ctx.globalAlpha = Math.max(0, pop.life);
      centreText(pop.text, pop.y, 13, pop.colour);
      ctx.globalAlpha = 1;
    }

    if (game.state === 'ready') {
      centreText('READY!', (PAC_START.row - 3) * TILE + TILE / 2, 17, '#ffd54a');
    } else if (game.state === 'levelclear') {
      centreText('LEVEL ' + game.level + ' CLEAR', H / 2 - 20, 18, '#3ce0ff');
    } else if (game.state === 'paused') {
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(0, 0, W, H);
      centreText('PAUSED', H / 2, 22, '#ffd54a');
      centreText('press P to resume', H / 2 + 26, 12, '#9a9ac0');
    }
  }

  // ---------------------------------------------------------------- audio
  // Tiny synthesised bleeps via WebAudio, so the repo ships no sound assets.
  var sfx = (function () {
    var actx = null, muted = false; try{muted=localStorage.getItem('retro.maze.release.muted')==='1';}catch(e){}

    function ac() {
      if (actx) return actx;
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try { actx = new Ctor(); } catch (e) { actx = null; }
      return actx;
    }

    function tone(freq, dur, type, gain, slideTo) {
      if (muted) return;
      var a = ac();
      if (!a) return;
      if (a.state === 'suspended') a.resume();
      var osc = a.createOscillator();
      var amp = a.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, a.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
      amp.gain.setValueAtTime(gain || 0.05, a.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
      osc.connect(amp);
      amp.connect(a.destination);
      osc.start();
      osc.stop(a.currentTime + dur + 0.02);
    }

    var wakaUp = false; var step=0; setInterval(function(){if(!actx||document.hidden||!game||game.state!=='playing')return;var notes=[220,261.63,329.63,293.66,196,246.94,293.66,261.63];tone(notes[step++%notes.length],.13,'triangle',.009);},320);
    return {
      unlock: function () { var a = ac(); if (a && a.state === 'suspended') a.resume(); },
      isMuted: function () { return muted; },
      toggle: function () { muted = !muted; try{localStorage.setItem('retro.maze.release.muted',muted?'1':'0');}catch(e){} return muted; },
      waka: function () { wakaUp = !wakaUp; tone(wakaUp ? 420 : 300, 0.055, 'square', 0.035); },
      power: function () { tone(180, 0.32, 'sawtooth', 0.05, 520); },
      eatGhost: function (chain) { tone(240+Math.min(4,chain)*100, 0.19, 'triangle', 0.055, 650+Math.min(4,chain)*110); },
      fruit: function () { tone(680, 0.16, 'triangle', 0.06, 1180); },
      death: function () { tone(520, 0.75, 'sawtooth', 0.07, 70); },
      levelUp: function () { tone(520, 0.14, 'square', 0.05, 780); setTimeout(function () { tone(780, 0.22, 'square', 0.05, 1180); }, 150); }
    };
  }());

  // ---------------------------------------------------------------- dom
  var elScore = document.getElementById('score');
  var elHigh = document.getElementById('high');
  var elLevel = document.getElementById('level');
  var elLives = document.getElementById('lives');
  var overlay = document.getElementById('overlay');
  var overlayText = document.getElementById('overlay-text');
  var startBtn = document.getElementById('start-btn');
  var muteBtn = document.getElementById('mute-btn');
  var restartBtn = document.getElementById('restart-btn');

  function syncHud() {
    elScore.textContent = game.score;
    elHigh.textContent = game.high;
    elLevel.textContent = game.level;
    elLives.textContent = game.lives > 0 ? new Array(game.lives + 1).join('●') : '—';
  }

  function showOverlay(title, text, button) {
    // Built as DOM nodes rather than innerHTML so no string ever reaches the parser.
    var titleEl = overlay.querySelector('.title');
    while (titleEl.firstChild) titleEl.removeChild(titleEl.firstChild);
    if (title === 'PACMAN') {
      titleEl.appendChild(document.createTextNode('PAC'));
      var span = document.createElement('span');
      span.textContent = 'MAN';
      titleEl.appendChild(span);
    } else {
      titleEl.textContent = title;
    }
    overlayText.textContent = text;
    startBtn.textContent = button;
    overlay.hidden = false;
  }

  function hideOverlay() { overlay.hidden = true; }

  // ---------------------------------------------------------------- input
  var KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
    W: 'up', S: 'down', A: 'left', D: 'right'
  };

  function steer(name) {
    var d = DIR_BY_NAME[name], p=game.pac;
    if (!d || !p || !['playing','ready'].includes(game.state)) return;
    p.next=d;
    if(p.dir!==NONE && d===opposite(p.dir)){p.dir=d;return;}
    var cx=(p.col+.5)*TILE,cy=(p.row+.5)*TILE;
    var signed=(p.x-cx)*p.dir.x+(p.y-cy)*p.dir.y;
    // Allow a slightly late turn only in a legal intersection already passed.
    if(p.dir!==NONE && p.dir.x*d.x+p.dir.y*d.y===0 &&
       signed>=0 && signed<=TILE*.28 &&
       passable(p.col+d.x,p.row+d.y,false)){
      p.x=cx;p.y=cy;p.dir=d;
    }
    if(p.dir===NONE && passable(p.col+d.x,p.row+d.y,false))p.dir=d;
  }

  function canResume(){return game.timer<1e8 && ['ready','playing','paused','dying','levelclear'].includes(game.state);}
  function togglePause() {
    if (canResume() && game.state !== 'paused') { clearPointer(); game.resumeState=game.state; game.state = 'paused'; }
    else if (game.state === 'paused') { game.state = game.resumeState || 'playing'; game.resumeState=null; }
    document.getElementById('arcadePause').hidden=game.state!=='paused';
  }

  function primaryAction() {
    sfx.unlock();
    if (game.state === 'over' || game.state === 'title') { newGame(); }
    else if (!overlay.hidden) { hideOverlay(); newGame(); }
  }

  window.addEventListener('keydown', function (e) {
    if(document.body?.classList.contains('home-open') || ['BUTTON','SELECT','INPUT'].includes(e.target?.tagName))return;
    var dir = KEYS[e.key];
    if (dir) {
      e.preventDefault();
      sfx.unlock();
      steer(dir);
      return;
    }
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); togglePause(); return; }
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); applyMute(sfx.toggle()); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!overlay.hidden) primaryAction();
      else if (game.state === 'paused') togglePause();
    }
  }, { passive: false });

  startBtn.addEventListener('click', primaryAction);
  restartBtn.addEventListener('click', function () { if(!window.confirm('確定重新開始？本局進度將清除。'))return; sfx.unlock(); newGame(); saveSession(); });

  function applyMute(isMuted) {
    muteBtn.textContent = isMuted ? '🔇 靜音' : '🔊 音效';
    muteBtn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
  }
  muteBtn.addEventListener('click', function () { applyMute(sfx.toggle()); });

  // A single captured steering pointer per surface; ignore secondary fingers.
  var pad=document.getElementById('pad'), padPointer=null, swipe=null;
  function padSteer(e){
    var button=e.target.closest?.('[data-dir]');
    var box=pad.getBoundingClientRect(), dx=e.clientX-(box.left+box.width/2),dy=e.clientY-(box.top+box.height/2);
    if(Math.max(Math.abs(dx),Math.abs(dy))<8){if(button)steer(button.dataset.dir);return;}
    var direction=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
    steer(direction);
    pad.querySelectorAll('[data-dir]').forEach(b=>b.classList.toggle('pressed',b.dataset.dir===direction));
  }
  pad.addEventListener('pointerdown',e=>{if(padPointer!==null||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();sfx.unlock();padPointer=e.pointerId;pad.setPointerCapture(e.pointerId);padSteer(e);});
  pad.addEventListener('pointermove',e=>{if(e.pointerId===padPointer){e.preventDefault();padSteer(e);}});
  canvas.addEventListener('pointerdown',e=>{if(swipe||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);swipe={id:e.pointerId,x:e.clientX,y:e.clientY};sfx.unlock();});
  canvas.addEventListener('pointermove',e=>{if(!swipe||e.pointerId!==swipe.id)return;var dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;if(Math.max(Math.abs(dx),Math.abs(dy))<12)return;steer(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));swipe.x=e.clientX;swipe.y=e.clientY;});
  function clearPointer(e){if(!e||e.pointerId===padPointer){padPointer=null;pad.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'));}if(!e||swipe?.id===e.pointerId)swipe=null;}
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>{pad.addEventListener(n,clearPointer);canvas.addEventListener(n,clearPointer);});
  window.addEventListener('blur',()=>clearPointer());window.addEventListener('orientationchange',()=>clearPointer());
  restartBtn.textContent='重新開始';
  // Pause when the tab loses focus mid-game.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && canResume() && game.state!=='paused') togglePause();
  });

  var sessionKey='retro.maze.session.v2-release';
  function saveSession(){try{if(game.state==='over'){localStorage.removeItem(sessionKey);return;}if(!canResume())return;localStorage.setItem(sessionKey,JSON.stringify({game:game,grid:grid,pelletsLeft:pelletsLeft,pelletTotal:pelletTotal}));}catch(e){}}
  function restoreSession(){try{var d=JSON.parse(localStorage.getItem(sessionKey)||'null');if(!d||!d.game||!['ready','playing','paused','dying','levelclear'].includes(d.game.state)||d.game.timer>=1e8||!d.game.pac||!Array.isArray(d.game.ghosts)||d.game.ghosts.length!==4||!Array.isArray(d.grid)||d.grid.length!==ROWS||!d.grid.every(function(r){return Array.isArray(r)&&r.length===COLS;}))return false;var high=game.high;Object.assign(game,d.game);game.high=Math.max(Number(localStorage.getItem('retro.maze.release.high.'+game.difficulty))||0,game.high||0);grid=d.grid;pelletsLeft=d.pelletsLeft;pelletTotal=Number.isFinite(d.pelletTotal)?d.pelletTotal:MAZE.join('').replace(/[^.o]/g,'').length;rebuildReturnRoutes();[game.pac].concat(game.ghosts).forEach(function(a){['dir','next'].forEach(function(k){if(a[k])a[k]=[UP,DOWN,LEFT,RIGHT,NONE].find(function(v){return v.x===a[k].x&&v.y===a[k].y;})||NONE;});});game.resumeState=game.state==='paused'?(game.resumeState||'playing'):game.state;game.state='paused';if(game.waveTimer===null)game.waveTimer=Infinity;hideOverlay();return true;}catch(e){return false;}}
  setInterval(saveSession,1000);window.addEventListener('pagehide',saveSession);document.addEventListener('visibilitychange',function(){if(document.hidden)saveSession();});
  // ---------------------------------------------------------------- boot
  try { game.high = parseInt(localStorage.getItem('retro.maze.release.high.normal'), 10) || 0; }
  catch (e) { game.high = 0; }

  resetGrid();
  resetActors();
  game.state = 'ready';
  game.timer = 1e9;          // hold the board still behind the title overlay
  if(!restoreSession()){try{localStorage.removeItem(sessionKey);}catch(e){}}
  syncHud();
  applyMute(sfx.isMuted());
  requestAnimationFrame(frame);

  // Expose a tiny handle so the page can be smoke-tested from the console.
  window.PACMAN = {
    canResume:canResume, clearPointer:clearPointer, game: game, steer: steer, newGame: newGame, tuning:tuning, enemySpeed:enemySpeed, togglePause:togglePause, saveSession:saveSession,
    grid: function () { return grid; },
    pellets: function () { return pelletsLeft; },
    fruitTile: function () { return FRUIT_TILE; }
  };
}());
