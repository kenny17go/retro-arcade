class TetrisGame {
  constructor(canvas, nextCanvas, holdCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.nextCanvas = nextCanvas;
    this.nextCtx = nextCanvas.getContext("2d");
    this.holdCanvas = holdCanvas;
    this.holdCtx = holdCanvas.getContext("2d");

    this.columns = 10;
    this.rows = 20;
    this.cellSize = this.canvas.width / this.columns;

    this.board = new Board(this.columns, this.rows);
    this.bag = new SevenBag();

    this.currentPiece = null;
    this.holdName = null;
    this.canHold = true;

    this.score = 0;
    this.highScore = TetrisStorage.getHighScore();
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.tSpins = 0;

    this.settings = TetrisStorage.getSettings();
    this.modeRecords = TetrisStorage.getModeRecords();

    this.mode = "marathon";
    this.modeElapsedMs = 0;
    this.modeRemainingMs = 120000;
    this.modeFinished = false;

    this.isRunning = false;
    this.isPaused = false;
    this.isGameOver = false;

    this.dropCounter = 0;
    this.lastTime = 0;

    // Modern lock behavior.
    this.lockDelay = 500;
    this.lockTimer = 0;
    this.lockResetCount = 0;
    this.maxLockResets = 15;
    this.grounded = false;

    // Used for T-Spin detection.
    this.lastActionWasRotation = false;
    this.lastRotationKickIndex = -1;

    this.clearFlash = 0;
    this.flashRows = [];

    // Prevent duplicate animation loops after restart.
    this.loopToken = 0;

    this.onStatsChange = null;
    this.onStateChange = null;
    this.onGameEvent = null;
    this.onVisualEffect = null;
    this.onLockProgress = null;
    this.onModeUpdate = null;
  }

  get dropInterval() {
    // Faster progression while keeping Level 1 comfortable.
    return Math.max(70, 850 * Math.pow(0.87, this.level - 1));
  }

  setSettings(settings) {
    this.settings = TetrisStorage.setSettings(settings);
    this.drawAll();
  }

  start(mode = this.mode) {
    this.controls?.clear();
    this.loopToken++;
    const token = this.loopToken;

    this.board.reset();
    this.bag.reset();

    this.currentPiece = null;
    this.holdName = null;
    this.canHold = true;

    this.mode = ["marathon", "sprint", "ultra"].includes(mode)
      ? mode
      : "marathon";

    this.modeElapsedMs = 0;
    this.modeRemainingMs = 120000;
    this.modeFinished = false;

    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.tSpins = 0;

    this.isRunning = true;
    this.isPaused = false;
    this.isGameOver = false;

    this.dropCounter = 0;
    this.lastTime = performance.now();

    this.clearFlash=0;this.flashRows=[];
    this.resetLockState();
    this.bag.ensure(7);
    this.spawnFromBag();

    this.emitStats();
    this.emitState("PLAYING");
    this.emitModeUpdate();
    this.emitLockProgress();
    this.drawAll();

    requestAnimationFrame(time => this.update(time, token));
  }

  restart() {
    this.start(this.mode);
  }

  togglePause() {
    if (!this.isRunning || this.isGameOver) return;

    this.controls?.clear();
    this.loopToken++;
    this.isPaused = !this.isPaused;
    this.lastTime = performance.now();

    this.emitState(this.isPaused ? "PAUSED" : "PLAYING");

    if (!this.isPaused) {
      const token = this.loopToken;
      requestAnimationFrame(time => this.update(time, token));
    }
  }

  spawnFromBag() {
    const name = this.bag.nextName();
    this.spawnPiece(createPiece(name));
  }

  spawnPiece(piece) {
    this.currentPiece = piece;
    this.currentPiece.x = Math.floor(
      (this.columns - this.currentPiece.matrix[0].length) / 2
    );
    this.currentPiece.y = -this.getTopPadding(this.currentPiece.matrix);

    this.resetLockState();
    this.lastActionWasRotation = false;
    this.lastRotationKickIndex = -1;

    if (this.board.collides(this.currentPiece)) {
      this.gameOver();
      return;
    }

    this.drawPreviews();
  }

  resetLockState() {
    this.lockTimer = 0;
    this.lockResetCount = 0;
    this.grounded = false;
    this.emitLockProgress();
  }

  getTopPadding(matrix) {
    let emptyRows = 0;

    for (const row of matrix) {
      if (row.every(value => value === 0)) {
        emptyRows++;
      } else {
        break;
      }
    }

    return emptyRows;
  }

  update(time = 0, token = this.loopToken) {
    if (token !== this.loopToken) return;
    if (!this.isRunning || this.isPaused || this.isGameOver) return;

    const elapsed = Math.max(0, time - this.lastTime);
    const delta = Math.min(100, elapsed);
    this.lastTime = time;

    this.controls?.update(delta);
    this.updateModeClock(elapsed);

    if (!this.isRunning || this.modeFinished) {
      return;
    }

    this.dropCounter += delta;

    while (this.dropCounter >= this.dropInterval) {
      this.dropCounter -= this.dropInterval;

      if (!this.board.collides(this.currentPiece, 0, 1)) {
        this.currentPiece.y++;
        this.lastActionWasRotation = false;

        if (this.grounded) {
          this.grounded = false;
          if(this.lockResetCount < this.maxLockResets)this.lockTimer = 0;
        }
      } else {
        break;
      }
    }

    this.updateLockDelay(delta);

    if (this.clearFlash > 0) {
      this.clearFlash = Math.max(0, this.clearFlash - delta);
    }

    this.draw();

    if (this.isRunning && !this.isPaused && !this.isGameOver && token === this.loopToken) {
      requestAnimationFrame(nextTime => this.update(nextTime, token));
    }
  }

  updateLockDelay(delta) {
    if (!this.canControl()) {
      this.lockTimer = 0;
      this.grounded = false;
      this.emitLockProgress();
      return;
    }

    const isGroundedNow = this.board.collides(this.currentPiece, 0, 1);

    if (!isGroundedNow) {
      if (this.grounded || this.lockTimer > 0) {
        this.grounded = false;
        if(this.lockResetCount < this.maxLockResets)this.lockTimer = 0;
        this.emitLockProgress();
      }
      return;
    }

    this.grounded = true;
    this.lockTimer += delta;
    this.emitLockProgress();

    if (
      this.lockTimer >= this.lockDelay
    ) {
      this.lockPiece();
    }
  }

  tryResetLockDelay() {
    if (!this.currentPiece) return;

    const touchingGround = this.board.collides(this.currentPiece, 0, 1);

    if ((this.grounded || touchingGround) && this.lockResetCount < this.maxLockResets) {
      this.lockTimer = 0;
      this.lockResetCount++;
      this.grounded = touchingGround;
      this.emitLockProgress();
    } else if (!touchingGround) {
      if(this.lockResetCount < this.maxLockResets)this.lockTimer = 0;
      this.grounded = false;
      this.emitLockProgress();
    }
  }

  move(direction) {
    if (!this.canControl()) return;

    if (!this.board.collides(this.currentPiece, direction, 0)) {
      this.currentPiece.x += direction;
      this.lastActionWasRotation = false;
      this.tryResetLockDelay();
      this.draw();
      this.emitGameEvent("move");
    }
  }

  softDrop(addScore = true) {
    if (!this.canControl()) return false;

    if (!this.board.collides(this.currentPiece, 0, 1)) {
      this.currentPiece.y++;
      this.lastActionWasRotation = false;

      if(this.lockResetCount < this.maxLockResets)this.lockTimer = 0;
      this.grounded = false;
      this.emitLockProgress();

      if (addScore) {
        this.score += 1;
        this.updateHighScore();
        this.emitStats();
        this.emitGameEvent("softDrop");
      }

      this.draw();
      return true;
    }

    // Stage 4: touching the floor starts lock delay instead of instant lock.
    this.grounded = true;
    this.emitLockProgress();
    return false;
  }

  hardDrop() {
    if (!this.canControl()) return;

    let distance = 0;

    while (!this.board.collides(this.currentPiece, 0, 1)) {
      this.currentPiece.y++;
      distance++;
    }

    if(distance>0)this.lastActionWasRotation=false;
    this.score += distance * 2;
    this.updateHighScore();
    this.emitGameEvent("hardDrop", { distance });

    // Hard Drop locks immediately by design.
    this.lockPiece();
  }

  rotate(direction = 1) {
    if (!this.canControl()) return;
    if (this.currentPiece.name === "O") {
      this.lastActionWasRotation = true;
      this.lastRotationKickIndex = 0;
      this.emitGameEvent("rotate");
      return;
    }

    const fromState = this.currentPiece.rotation;
    const toState = (
      fromState + (direction > 0 ? 1 : 3)
    ) % 4;

    const rotated = rotateMatrix(this.currentPiece.matrix, direction);
    const kickTests = getSRSKickTests(
      this.currentPiece.name,
      fromState,
      toState
    );

    for (let i = 0; i < kickTests.length; i++) {
      const [offsetX, offsetY] = kickTests[i];

      if (
        !this.board.collides(
          this.currentPiece,
          offsetX,
          offsetY,
          rotated
        )
      ) {
        this.currentPiece.matrix = rotated;
        this.currentPiece.x += offsetX;
        this.currentPiece.y += offsetY;
        this.currentPiece.rotation = toState;

        this.lastActionWasRotation = true;
        this.lastRotationKickIndex = i;

        this.tryResetLockDelay();
        this.draw();
        this.emitGameEvent("rotate");
        return;
      }
    }
  }

  hold() {
    if (!this.canControl() || !this.canHold) return;

    const currentName = this.currentPiece.name;

    if (this.holdName === null) {
      this.holdName = currentName;
      this.spawnFromBag();
    } else {
      const swapName = this.holdName;
      this.holdName = currentName;
      this.spawnPiece(createPiece(swapName));
    }

    this.canHold = false;
    this.dropCounter = 0;

    this.emitGameEvent("hold");
    this.drawAll();
  }

  getGhostY() {
    if (!this.currentPiece) return 0;

    let ghostOffset = 0;

    while (!this.board.collides(this.currentPiece, 0, ghostOffset + 1)) {
      ghostOffset++;
    }

    return this.currentPiece.y + ghostOffset;
  }

  getCompletedRows() {
    const rows = [];

    for (let y = 0; y < this.board.rows; y++) {
      if (this.board.grid[y].every(cell => cell !== null)) {
        rows.push(y);
      }
    }

    return rows;
  }

  isOccupiedOrWall(x, y) {
    if (x < 0 || x >= this.columns || y >= this.rows || y < 0) {
      return true;
    }

    return this.board.grid[y][x] !== null;
  }

  detectTSpin() {
    if (
      !this.currentPiece ||
      this.currentPiece.name !== "T" ||
      !this.lastActionWasRotation
    ) {
      return false;
    }

    // T pivot for the 3x3 matrix is always the center cell.
    const pivotX = this.currentPiece.x + 1;
    const pivotY = this.currentPiece.y + 1;

    const corners = [
      [pivotX - 1, pivotY - 1],
      [pivotX + 1, pivotY - 1],
      [pivotX - 1, pivotY + 1],
      [pivotX + 1, pivotY + 1]
    ];

    const occupiedCorners = corners.reduce(
      (count, [x, y]) => count + (this.isOccupiedOrWall(x, y) ? 1 : 0),
      0
    );

    if(occupiedCorners<3)return false;
    const front=[[0,1],[1,3],[2,3],[0,2]][this.currentPiece.rotation];
    const frontCount=front.filter(i=>this.isOccupiedOrWall(...corners[i])).length;
    return frontCount===2 || this.lastRotationKickIndex===4 ? 'full':'mini';
  }

  lockPiece() {
    if (!this.currentPiece || !this.isRunning) return;

    const lockedPieceName = this.currentPiece.name;
    const wasTSpin = this.detectTSpin();

    const lockedAboveTop = this.board.merge(this.currentPiece);

    if (lockedAboveTop) {
      this.gameOver();
      return;
    }

    const completedRows = this.getCompletedRows();
    const cleared = this.board.clearCompletedLines();

    if (cleared > 0 && this.settings.effects) {
      this.flashRows = completedRows;
      this.clearFlash = 320;
    } else {
      this.flashRows = [];
      this.clearFlash = 0;
    }

    const scoring = this.applyScoring(cleared, wasTSpin);
    this.updateHighScore();
    this.updateModeRecordLive();
    this.checkModeGoal();

    if (!this.isRunning || this.modeFinished) {
      this.emitStats();
      this.emitModeUpdate();
      this.drawAll();
      return;
    }

    this.canHold = true;
    this.spawnFromBag();

    this.emitStats();
    this.emitLockProgress();
    this.drawAll();

    if (scoring.eventType === "tspin") {
      this.emitGameEvent("tSpin", {
        cleared,
        label: scoring.label,
        combo: this.combo,
        backToBack: scoring.b2bBonus,
        points: scoring.points
      });

      if (this.settings.effects) {
        this.emitVisualEffect("tspin");
      }
    } else if (cleared > 0) {
      this.emitGameEvent("lineClear", {
        cleared,
        label: scoring.label,
        combo: this.combo,
        backToBack: scoring.b2bBonus,
        points: scoring.points
      });

      if (cleared === 4 && this.settings.effects) {
        this.emitVisualEffect("tetris");
      }
    } else {
      this.emitGameEvent("lock", {
        piece: lockedPieceName
      });
    }
  }

  applyScoring(cleared, isTSpin) {
    const normalScores = [0, 100, 300, 500, 800];
    const tSpinScores = [400, 800, 1200, 1600];

    let base = 0;
    let label = "";
    let difficultClear = false;
    let eventType = "normal";

    if (isTSpin) {
      const mini=isTSpin==='mini' && cleared<3;
      base = (mini?[100,200,400]:tSpinScores)[Math.min(cleared,3)] || 0;
      this.tSpins++;
      eventType = "tspin";
      difficultClear = cleared > 0;

      if (cleared === 0) label = "T-SPIN";
      if (cleared === 1) label = "T-SPIN SINGLE";
      if (cleared === 2) label = "T-SPIN DOUBLE";
      if (cleared === 3) label = "T-SPIN TRIPLE";
      if(mini)label=label.replace("T-SPIN","MINI T-SPIN");
    } else {
      base = normalScores[cleared] || 0;

      if (cleared === 1) label = "SINGLE";
      if (cleared === 2) label = "DOUBLE";
      if (cleared === 3) label = "TRIPLE";
      if (cleared === 4) label = "TETRIS!";

      difficultClear = cleared === 4;
    }

    let points = base * this.level;

    const b2bBonus=difficultClear && this.backToBack;
    if (b2bBonus) {
      points = Math.floor(points * 1.5);
    }

    if (cleared > 0) {
      this.combo++;

      if (this.combo > 0) {
        points += 50 * this.combo * this.level;
      }

      this.lines += cleared;
      this.level = Math.floor(this.lines / 10) + 1;

      // Difficult line clears continue/start B2B.
      // Ordinary line clears break it.
      this.backToBack = difficultClear;
    } else {
      this.combo = -1;
      // A no-line placement does NOT break B2B.
    }

    this.score += points;

    return {
      points,
      label,
      difficultClear,
      eventType, b2bBonus
    };
  }

  updateHighScore() {
    if (this.score > this.highScore) {
      this.highScore = TetrisStorage.setHighScore(this.score);
    }
  }

  resetHighScore() {
    this.highScore = TetrisStorage.resetHighScore();

    if (this.score > 0) {
      this.highScore = TetrisStorage.setHighScore(this.score);
    }

    this.emitStats();
  }

  gameOver() {
    this.loopToken++;
    this.isGameOver = true;
    this.isRunning = false;
    this.lockTimer = 0;
    this.grounded = false;

    this.updateHighScore();
    this.updateModeRecordFinal(false);

    this.emitState("GAME OVER");
    this.emitStats();
    this.emitLockProgress();
    this.emitGameEvent("gameOver");
    this.drawAll();
  }


  setMode(mode) {
    if (!["marathon", "sprint", "ultra"].includes(mode)) {
      return;
    }

    this.mode = mode;
    this.emitModeUpdate();
  }

  updateModeClock(delta) {
    if (!this.isRunning || this.isPaused || this.isGameOver || this.modeFinished) {
      return;
    }

    this.modeElapsedMs += delta;

    if (this.mode === "ultra") {
      this.modeRemainingMs = Math.max(0, 120000 - this.modeElapsedMs);

      if (this.modeRemainingMs <= 0) {
        this.finishMode("TIME UP");
        return;
      }
    }

    if(Math.floor((this.modeElapsedMs-delta)/100)!==Math.floor(this.modeElapsedMs/100))this.emitModeUpdate();
  }

  checkModeGoal() {
    if (this.mode === "sprint" && this.lines >= 40) {
      this.finishMode("SPRINT COMPLETE");
    }
  }

  finishMode(reason) {
    if (this.modeFinished) return;

    this.modeFinished = true;
    this.isRunning = false;
    this.loopToken++;
    this.lockTimer = 0;
    this.grounded = false;

    this.updateHighScore();
    this.updateModeRecordFinal(true);

    this.emitStats();
    this.emitModeUpdate();
    this.emitLockProgress();
    this.emitState("MODE COMPLETE");
    this.emitGameEvent("modeComplete", {
      mode: this.mode,
      reason,
      score: this.score,
      lines: this.lines,
      elapsedMs: this.modeElapsedMs,
      remainingMs: this.modeRemainingMs
    });
    this.drawAll();
  }

  updateModeRecordLive() {
    if (this.mode === "marathon") {
      const current = this.modeRecords.marathon.bestScore || 0;

      if (this.score > current) {
        this.modeRecords.marathon.bestScore = this.score;
        TetrisStorage.setModeRecords(this.modeRecords);
      }
    }

    if (this.mode === "ultra") {
      const current = this.modeRecords.ultra.bestScore || 0;

      if (this.score > current) {
        this.modeRecords.ultra.bestScore = this.score;
        TetrisStorage.setModeRecords(this.modeRecords);
      }
    }
  }

  updateModeRecordFinal(completed) {
    if (this.mode === "marathon") {
      if (this.score > (this.modeRecords.marathon.bestScore || 0)) {
        this.modeRecords.marathon.bestScore = this.score;
      }
    }

    if (this.mode === "ultra") {
      if (this.score > (this.modeRecords.ultra.bestScore || 0)) {
        this.modeRecords.ultra.bestScore = this.score;
      }
    }

    if (this.mode === "sprint" && completed && this.lines >= 40) {
      const currentBest = this.modeRecords.sprint.bestTimeMs;

      if (
        currentBest === null ||
        this.modeElapsedMs < currentBest
      ) {
        this.modeRecords.sprint.bestTimeMs = Math.round(this.modeElapsedMs);
      }

      if (this.score > (this.modeRecords.sprint.bestScore || 0)) {
        this.modeRecords.sprint.bestScore = this.score;
      }
    }

    TetrisStorage.setModeRecords(this.modeRecords);
  }

  resetModeRecords() {
    this.modeRecords = TetrisStorage.resetModeRecords();
    this.emitModeUpdate();
  }

  getModeRecord() {
    return this.modeRecords[this.mode] || {};
  }

  emitModeUpdate() {
    if (typeof this.onModeUpdate === "function") {
      this.onModeUpdate({
        mode: this.mode,
        elapsedMs: this.modeElapsedMs,
        remainingMs: this.modeRemainingMs,
        lines: this.lines,
        score: this.score,
        record: this.getModeRecord(),
        finished: this.modeFinished
      });
    }
  }

  canControl() {
    return (
      this.isRunning &&
      !this.isPaused &&
      !this.isGameOver &&
      this.currentPiece
    );
  }

  drawAll() {
    this.draw();
    this.drawPreviews();
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawBoardBackground();
    this.drawLockedCells();

    if (this.currentPiece) {
      if (this.settings.ghost) {
        this.drawGhostPiece();
      }

      this.drawPiece(this.currentPiece);
    }

    if (this.clearFlash > 0 && this.settings.effects) {
      this.drawClearFlash();
    }
  }

  drawBoardBackground() {
    this.ctx.fillStyle = "#080c14";
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.strokeStyle = "rgba(255,255,255,0.045)";
    this.ctx.lineWidth = 1;

    for (let x = 0; x <= this.columns; x++) {
      this.ctx.beginPath();
      this.ctx.moveTo(x * this.cellSize + 0.5, 0);
      this.ctx.lineTo(x * this.cellSize + 0.5, this.canvas.height);
      this.ctx.stroke();
    }

    for (let y = 0; y <= this.rows; y++) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y * this.cellSize + 0.5);
      this.ctx.lineTo(this.canvas.width, y * this.cellSize + 0.5);
      this.ctx.stroke();
    }
  }

  drawLockedCells() {
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.columns; x++) {
        const color = this.board.grid[y][x];

        if (color) {
          this.drawCell(this.ctx, x, y, color, this.cellSize);
        }
      }
    }
  }

  drawGhostPiece() {
    const ghostY = this.getGhostY();

    for (let y = 0; y < this.currentPiece.matrix.length; y++) {
      for (let x = 0; x < this.currentPiece.matrix[y].length; x++) {
        if (!this.currentPiece.matrix[y][x]) continue;

        const drawX = this.currentPiece.x + x;
        const drawY = ghostY + y;

        if (drawY < 0) continue;

        const px = drawX * this.cellSize;
        const py = drawY * this.cellSize;

        this.ctx.fillStyle = "rgba(255,255,255,0.045)";
        this.ctx.fillRect(
          px + 4,
          py + 4,
          this.cellSize - 8,
          this.cellSize - 8
        );

        this.ctx.strokeStyle = "rgba(255,255,255,0.30)";
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(
          px + 4.5,
          py + 4.5,
          this.cellSize - 9,
          this.cellSize - 9
        );
      }
    }
  }

  drawClearFlash() {
    const alpha = Math.min(0.74, this.clearFlash / 320);

    for (const row of this.flashRows) {
      const g=this.ctx.createLinearGradient(0,0,this.canvas.width,0);g.addColorStop(0,`rgba(64,220,255,${alpha})`);g.addColorStop(.5,`rgba(255,255,255,${alpha})`);g.addColorStop(1,`rgba(180,90,255,${alpha})`);this.ctx.fillStyle=g;
      this.ctx.fillRect(
        0,
        row * this.cellSize,
        this.canvas.width,
        this.cellSize
      );
      this.ctx.save();this.ctx.fillStyle=`rgba(180,240,255,${alpha})`;for(let i=0;i<16;i++){let x=(i*71+row*13)%this.canvas.width;let y=row*this.cellSize+(i%2?1:-1)*(1-alpha)*(12+i%5*6);this.ctx.fillRect(x,y,2+i%3,2+i%3);}this.ctx.restore();
    }
  }

  drawPiece(piece) {
    for (let y = 0; y < piece.matrix.length; y++) {
      for (let x = 0; x < piece.matrix[y].length; x++) {
        if (!piece.matrix[y][x]) continue;

        const drawX = piece.x + x;
        const drawY = piece.y + y;

        if (drawY >= 0) {
          this.drawCell(
            this.ctx,
            drawX,
            drawY,
            piece.color,
            this.cellSize
          );
        }
      }
    }
  }

  drawCell(context, x, y, color, size) {
    this.paintCrystal(context,x*size,y*size,color,size);
  }
  paintCrystal(ctx,px,py,color,size){
    ctx.save();
    const g=ctx.createLinearGradient(px,py,px+size,py+size);
    g.addColorStop(0,"#ffffff");g.addColorStop(.22,color);g.addColorStop(.65,color);g.addColorStop(1,"#172039");
    ctx.fillStyle=g;ctx.fillRect(px+1,py+1,size-2,size-2);
    ctx.strokeStyle=color;ctx.lineWidth=1;ctx.strokeRect(px+2,py+2,size-4,size-4);
    ctx.fillStyle="rgba(255,255,255,.22)";ctx.fillRect(px+4,py+4,size-8,Math.max(2,size*.12));
    ctx.restore();
  }

  drawPreviews() {
    this.drawHoldPiece();
    this.drawNextQueue();
  }

  clearPreview(context, canvas) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#0a0f18";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  drawHoldPiece() {
    const ctx = this.holdCtx;
    const canvas = this.holdCanvas;

    this.clearPreview(ctx, canvas);

    if (!this.holdName) return;

    const piece = createPiece(this.holdName);
    this.drawPreviewPiece(ctx, canvas, piece, 27, canvas.height / 2);

    if (!this.canHold) {
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  drawNextQueue() {
    const ctx = this.nextCtx;
    const canvas = this.nextCanvas;

    this.clearPreview(ctx, canvas);

    const names = this.bag.peek(4);
    const slotHeight = canvas.height / 4;

    names.forEach((name, index) => {
      const piece = createPiece(name);
      const centerY = slotHeight * index + slotHeight / 2;
      this.drawPreviewPiece(ctx, canvas, piece, 22, centerY);

      if (index < names.length - 1) {
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.beginPath();
        ctx.moveTo(22, slotHeight * (index + 1));
        ctx.lineTo(canvas.width - 22, slotHeight * (index + 1));
        ctx.stroke();
      }
    });
  }

  drawPreviewPiece(ctx, canvas, piece, size, centerY) {
    const occupied = [];

    for (let y = 0; y < piece.matrix.length; y++) {
      for (let x = 0; x < piece.matrix[y].length; x++) {
        if (piece.matrix[y][x]) occupied.push({ x, y });
      }
    }

    if (!occupied.length) return;

    const minX = Math.min(...occupied.map(cell => cell.x));
    const maxX = Math.max(...occupied.map(cell => cell.x));
    const minY = Math.min(...occupied.map(cell => cell.y));
    const maxY = Math.max(...occupied.map(cell => cell.y));

    const width = (maxX - minX + 1) * size;
    const height = (maxY - minY + 1) * size;
    const originX = (canvas.width - width) / 2 - minX * size;
    const originY = centerY - height / 2 - minY * size;

    for (let y = 0; y < piece.matrix.length; y++) {
      for (let x = 0; x < piece.matrix[y].length; x++) {
        if (!piece.matrix[y][x]) continue;

        const px = originX + x * size;
        const py = originY + y * size;

        this.paintCrystal(ctx,px,py,piece.color,size);
      }
    }
  }

  emitStats() {
    if (typeof this.onStatsChange === "function") {
      this.onStatsChange({
        score: this.score,
        highScore: this.highScore,
        lines: this.lines,
        level: this.level,
        combo: this.combo,
        backToBack: this.backToBack,
        tSpins: this.tSpins
      });
    }
  }

  emitState(state) {
    if (typeof this.onStateChange === "function") {
      this.onStateChange(state);
    }
  }

  emitGameEvent(type, details = {}) {
    if (typeof this.onGameEvent === "function") {
      this.onGameEvent(type, details);
    }
  }

  emitVisualEffect(type) {
    if (typeof this.onVisualEffect === "function") {
      this.onVisualEffect(type);
    }
  }

  emitLockProgress() {
    if (typeof this.onLockProgress === "function") {
      const progress = this.grounded
        ? Math.min(1, this.lockTimer / this.lockDelay)
        : 0;

      this.onLockProgress({
        grounded: this.grounded,
        progress,
        resets: this.lockResetCount,
        maxResets: this.maxLockResets
      });
    }
  }
}
