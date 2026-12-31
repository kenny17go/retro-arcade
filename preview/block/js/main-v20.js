document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("gameCanvas");
  const nextCanvas = document.getElementById("nextCanvas");
  const holdCanvas = document.getElementById("holdCanvas");

  const gameFit = document.getElementById("gameFit");
  const gameLayout = document.getElementById("gameLayout");
  const boardWrap = document.getElementById("boardWrap");

  const scoreElement = document.getElementById("score");
  const highScoreElement = document.getElementById("highScore");
  const linesElement = document.getElementById("lines");
  const levelElement = document.getElementById("level");
  const comboElement = document.getElementById("combo");
  const b2bElement = document.getElementById("b2b");
  const statusElement = document.getElementById("status");
  const modeNameElement = document.getElementById("modeName");
  const modeTimeElement = document.getElementById("modeTime");
  const timeLabelElement = document.getElementById("timeLabel");
  const modeRecordElement = document.getElementById("modeRecord");
  const recordLabelElement = document.getElementById("recordLabel");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayText = document.getElementById("overlayText");
  const eventBanner = document.getElementById("eventBanner");
  const lockMeter = document.getElementById("lockMeter");
  const lockMeterFill = document.getElementById("lockMeterFill");

  const startButton = document.getElementById("startButton");
  const pauseButton = document.getElementById("pauseButton");
  const restartButton = document.getElementById("restartButton");

  const installButton = document.getElementById("installButton");
  const modeButton = document.getElementById("modeButton");
  const fullscreenButton = document.getElementById("fullscreenButton");
  const connectionStatus = document.getElementById("connectionStatus");
  const modeModal = document.getElementById("modeModal");
  const closeModeButton = document.getElementById("closeModeButton");
  const playSelectedModeButton = document.getElementById("playSelectedModeButton");
  const modeOptions = [...document.querySelectorAll(".mode-option")];

  const settingsButton = document.getElementById("settingsButton");
  const settingsModal = document.getElementById("settingsModal");
  const closeSettingsButton = document.getElementById("closeSettingsButton");
  const soundToggle = document.getElementById("soundToggle");
  const ghostToggle = document.getElementById("ghostToggle");
  const effectsToggle = document.getElementById("effectsToggle");
  const resetHighScoreButton = document.getElementById("resetHighScoreButton");

  const mobileControls = document.getElementById("mobileControls");

  const game = new TetrisGame(canvas, nextCanvas, holdCanvas);
  const controls = new Controls(game);
  game.controls=controls;
  const profile=document.getElementById('inputProfile'),controlSize=document.getElementById('controlSize');
  const controlLayout=document.getElementById('controlLayout'),settingsLayout=document.getElementById('settingsLayout'),holdButton=document.getElementById('holdButton');
  const layoutValues=['dual','mirror','classic'];
  function setLayout(value){const chosen=layoutValues.includes(value)?value:'dual';controlLayout.value=settingsLayout.value=chosen;document.body.dataset.controlLayout=chosen;try{localStorage.setItem('retro.block.release.layout',chosen)}catch(e){}window.dispatchEvent(new Event('resize'));}
  let storedLayout;try{storedLayout=localStorage.getItem('retro.block.release.layout')}catch(e){}setLayout(storedLayout);
  controlLayout.addEventListener('change',()=>{clearPointers();setLayout(controlLayout.value)});settingsLayout.addEventListener('change',()=>{clearPointers();setLayout(settingsLayout.value)});
  function applyInputPrefs(){controls.clear();controls.profile=profile.value;document.body.dataset.controlSize=controlSize.value;try{localStorage.setItem('retro.block.release.input',profile.value);localStorage.setItem('retro.block.release.size',controlSize.value);}catch(e){}}
  try{profile.value=localStorage.getItem('retro.block.release.input')||'standard';controlSize.value=localStorage.getItem('retro.block.release.size')||'large';}catch(e){}
  profile.addEventListener('change',applyInputPrefs);controlSize.addEventListener('change',applyInputPrefs);applyInputPrefs();

  let bannerTimer = null;
  let audioContext = null;
  let selectedMode = "marathon";
  let deferredInstallPrompt = null;


  function updateConnectionStatus() {
    const online = navigator.onLine;
    connectionStatus.textContent = online ? "ONLINE" : "OFFLINE";
    connectionStatus.classList.toggle("offline", !online);
    if (!online) showBanner("OFFLINE MODE", 650);
  }

  async function installApp() {
    if (!deferredInstallPrompt) {
      showBanner("INSTALL NOT AVAILABLE", 800);
      return;
    }

    deferredInstallPrompt.prompt();

    try {
      await deferredInstallPrompt.userChoice;
    } catch {}

    deferredInstallPrompt = null;
    installButton.classList.add("hidden");
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || location.protocol === "file:") return;

    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/retro-arcade/preview/block/sw.js",{scope:"/retro-arcade/preview/block/",updateViaCache:"none"}).catch(() => {});
    });
  }

  const modeLabels = {
    marathon: "馬拉松",
    sprint: "40 行競速",
    ultra: "兩分鐘挑戰"
  };

  function formatTime(ms, includeMilliseconds = false) {
    const safe = Math.max(0, Number(ms) || 0);
    const totalSeconds = Math.floor(safe / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (!includeMilliseconds) {
      return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    const centiseconds = Math.floor((safe % 1000) / 10);

    return (
      `${String(minutes).padStart(2, "0")}:` +
      `${String(seconds).padStart(2, "0")}.` +
      `${String(centiseconds).padStart(2, "0")}`
    );
  }

  function openModeModal() {
    if (game.isRunning && !game.isPaused && !game.isGameOver) {
      game.togglePause();
    }

    selectedMode = game.mode || "marathon";
    syncModeSelection();
    modeModal.classList.remove("hidden");
  }

  function closeModeModal() {
    modeModal.classList.add("hidden");
  }

  function syncModeSelection() {
    modeOptions.forEach(option => {
      const active = option.dataset.mode === selectedMode;
      option.classList.toggle("active", active);
    });

    playSelectedModeButton.textContent = "開始遊戲";
  }

  function playSelectedMode() {
    getAudioContext();
    closeModeModal();
    game.start(selectedMode);
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showBanner("FULLSCREEN NOT AVAILABLE", 800);
    }
  }

  function fitGameToScreen() {
    if (!gameFit || !gameLayout) return;

    const touchLayout = window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 640;
    document.body.classList.toggle("touch-ui", touchLayout);

    if(window.innerWidth<=640 && window.innerHeight>window.innerWidth){document.documentElement.style.setProperty("--game-scale","1");return;}
    const baseWidth = 760;
    const baseHeight = touchLayout ? 720 : 602;

    const availableWidth = Math.max(1, gameFit.clientWidth - 4);
    const availableHeight = Math.max(1, gameFit.clientHeight - 4);

    const scaleX = availableWidth / baseWidth;
    const scaleY = availableHeight / baseHeight;
    const scale = Math.min(1, scaleX, scaleY);

    document.documentElement.style.setProperty(
      "--game-scale",
      String(Math.max(0.24, scale))
    );
  }

  function syncSettingsUI() {
    soundToggle.checked = Boolean(game.settings.sound);
    ghostToggle.checked = Boolean(game.settings.ghost);
    effectsToggle.checked = Boolean(game.settings.effects);
  }

  function saveSettingsFromUI() {
    game.setSettings({
      sound: soundToggle.checked,
      ghost: ghostToggle.checked,
      effects: effectsToggle.checked
    });
  }

  function showBanner(text, duration = 650) {
    if (!text) return;

    eventBanner.textContent = text;
    eventBanner.classList.remove("show");
    void eventBanner.offsetWidth;
    eventBanner.classList.add("show");

    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      eventBanner.classList.remove("show");
    }, duration);
  }

  function getAudioContext() {
    if (!game.settings.sound) return null;

    if (!audioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      audioContext = new AudioCtx();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }

    return audioContext;
  }

  function beep(frequency = 220, duration = 0.045, volume = 0.025, type = "square") {
    const ctx = getAudioContext();
    if (!ctx) return;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  function soundForEvent(type, details = {}) {
    if (!game.settings.sound) return;

    switch (type) {
      case "rotate":
        beep(330, 0.035, 0.018);
        break;

      case "hold":
        beep(250, 0.05, 0.02, "triangle");
        break;

      case "hardDrop":
        beep(105, 0.06, 0.035, "square");
        break;

      case "lineClear":
        if (details.cleared === 4) {
          beep(440, 0.08, 0.035, "square");
          setTimeout(() => beep(660, 0.10, 0.03, "square"), 55);
        } else {
          beep(523, 0.09, 0.028, "triangle"); setTimeout(()=>beep(659,0.10,0.025,"triangle"),65);
        }
        break;

      case "tSpin":
        beep(540, 0.07, 0.035, "triangle");
        setTimeout(() => beep(810, 0.10, 0.03, "triangle"), 55);
        break;

      case "modeComplete":
        beep(520, 0.08, 0.035, "triangle");
        setTimeout(() => beep(780, 0.10, 0.03, "triangle"), 70);
        setTimeout(() => beep(1040, 0.12, 0.025, "triangle"), 140);
        break;

      case "gameOver":
        beep(180, 0.14, 0.03, "sawtooth");
        setTimeout(() => beep(120, 0.18, 0.025, "sawtooth"), 110);
        break;
    }
  }

  let musicStep=0;
  setInterval(()=>{if(!game.settings.sound||!game.isRunning||game.isPaused||game.isGameOver||document.hidden)return;const notes=[261.63,329.63,392,440,293.66,349.23,392,329.63];beep(notes[musicStep++%notes.length],.18,.009,"triangle");},300);
  function openSettings() {
    if (game.isRunning && !game.isPaused && !game.isGameOver) {
      game.togglePause();
    }

    syncSettingsUI();
    settingsModal.classList.remove("hidden");
  }

  function closeSettings() {
    saveSettingsFromUI();
    settingsModal.classList.add("hidden");
  }

  const saveKey="retro.block.session.v2-release";
  function saveSession(){try{if(!game.isRunning||game.isGameOver||game.modeFinished){localStorage.removeItem(saveKey);return;}const fields=["currentPiece","holdName","canHold","score","lines","level","combo","backToBack","tSpins","mode","modeElapsedMs","modeRemainingMs","dropCounter","lockTimer","lockResetCount","grounded","lastActionWasRotation","lastRotationKickIndex"];const data={grid:game.board.grid,queue:game.bag.queue};fields.forEach(k=>data[k]=game[k]);localStorage.setItem(saveKey,JSON.stringify(data));}catch(e){}}
  window.blockSaveSession=saveSession;
  function restoreSession(){try{const d=JSON.parse(localStorage.getItem(saveKey)||"null");if(!d||!Array.isArray(d.grid)||d.grid.length!==20||!d.grid.every(r=>Array.isArray(r)&&r.length===10)||!d.currentPiece||!PIECE_NAMES.includes(d.currentPiece.name)||!Array.isArray(d.queue)||!d.queue.every(n=>PIECE_NAMES.includes(n)))return false;game.board.grid=d.grid;game.bag.queue=d.queue;for(const k of ["currentPiece","holdName","canHold","score","lines","level","combo","backToBack","tSpins","mode","modeElapsedMs","modeRemainingMs","dropCounter","lockTimer","lockResetCount","grounded","lastActionWasRotation","lastRotationKickIndex"])game[k]=d[k];game.isRunning=true;game.isPaused=true;game.isGameOver=false;game.modeFinished=false;game.emitStats();game.emitModeUpdate();game.drawAll();game.emitState("PAUSED");return true;}catch(e){return false;}}
  setInterval(saveSession,1000);window.addEventListener("pagehide",saveSession);document.addEventListener("visibilitychange",()=>{if(document.hidden)saveSession();});
  controls.bind();
  registerServiceWorker();
  updateConnectionStatus();
  syncSettingsUI();
  game.drawAll();
  game.emitStats();
  game.emitModeUpdate();
  fitGameToScreen();
  syncModeSelection();
  overlay.classList.add("hidden");


  window.addEventListener("resize", fitGameToScreen);
  window.addEventListener("orientationchange",()=>{controls.clear();fitGameToScreen();});

  game.onStatsChange = ({
    score,
    highScore,
    lines,
    level,
    combo,
    backToBack
  }) => {
    scoreElement.textContent = String(score).padStart(6, "0");
    highScoreElement.textContent = String(highScore).padStart(6, "0");
    linesElement.textContent = String(lines).padStart(3, "0");
    levelElement.textContent = String(level).padStart(2, "0");
    comboElement.textContent = combo >= 0 ? String(combo) : "—";
    b2bElement.textContent = backToBack ? "ON" : "OFF";

    if (score === highScore && score > 0) {
      highScoreElement.classList.add("active-high-score");
    } else {
      highScoreElement.classList.remove("active-high-score");
    }
  };

  game.onStateChange = state => {
    document.getElementById("arcadePause").hidden=state!=="PAUSED";
    if(state!=="PLAYING")clearPointers();
    if(state==="GAME OVER"||state==="MODE COMPLETE")saveSession();
    syncHold();
    statusElement.textContent = ({PLAYING:"遊戲中",PAUSED:"暫停","GAME OVER":"結束","MODE COMPLETE":"完成"})[state] || state;

    if (state === "PLAYING") {
      overlay.classList.add("hidden");
      pauseButton.textContent = "暫停";pauseButton.setAttribute("aria-label","暫停");
    }

    if (state === "PAUSED") {
      overlayTitle.textContent = "遊戲暫停";
      overlayText.textContent = "按下繼續遊戲";
      startButton.textContent = "繼續遊戲";
      overlay.classList.add("hidden");
      pauseButton.textContent = "繼續";pauseButton.setAttribute("aria-label","繼續遊戲");
    }

    if (state === "GAME OVER") {
      overlayTitle.textContent = "遊戲結束";
      overlayText.textContent =
        `Score ${String(game.score).padStart(6, "0")} · ` +
        `High ${String(game.highScore).padStart(6, "0")}`;
      startButton.textContent = "重新開始";
      overlay.classList.remove("hidden");
      pauseButton.textContent = "暫停";pauseButton.setAttribute("aria-label","暫停");
    }

    if (state === "MODE COMPLETE") {
      overlayTitle.textContent =
        game.mode === "sprint" ? "SPRINT COMPLETE" : "TIME UP";

      overlayText.textContent =
        game.mode === "sprint"
          ? `40 Lines · ${formatTime(game.modeElapsedMs, true)} · Score ${String(game.score).padStart(6, "0")}`
          : `Score ${String(game.score).padStart(6, "0")} · Lines ${game.lines}`;

      startButton.textContent = "再玩一次";
      overlay.classList.remove("hidden");
      pauseButton.textContent = "暫停";pauseButton.setAttribute("aria-label","暫停");
    }
  };

  game.onGameEvent = (type, details) => {
    soundForEvent(type, details);
    if ((type==="lineClear"||type==="tSpin") && details.combo>0) beep(700+Math.min(8,details.combo)*55,0.075,0.018,"triangle");

    if (type === "lineClear") {
      let text = details.label || "";

      if (details.combo > 0) {
        text += ` · COMBO x${details.combo}`;
      }

      if (details.cleared === 4 && details.backToBack) {
        text += " · B2B";
      }

      showBanner(text+" · +"+details.points, details.cleared === 4 ? 950 : 700);
    }

    if (type === "tSpin") {
      let text = details.label || "T-SPIN";

      if (details.combo > 0) {
        text += ` · COMBO x${details.combo}`;
      }

      if (details.backToBack && details.cleared > 0) {
        text += " · B2B";
      }

      showBanner(text+" · +"+details.points, 1100);
    }

    if (type === "modeComplete") {
      showBanner(
        details.mode === "sprint"
          ? "SPRINT COMPLETE!"
          : "TIME UP!",
        1200
      );
    }

    if (type === "hold") {
      showBanner("HOLD", 350);
    }
  };

  game.onVisualEffect = type => {
    if (!game.settings.effects) return;

    if (type === "tetris" || type === "tspin") {
      boardWrap.classList.remove("tetris-impact", "tspin-impact");
      if (type === "tspin") {
        void boardWrap.offsetWidth;
        boardWrap.classList.add("tspin-impact");
        setTimeout(() => boardWrap.classList.remove("tspin-impact"), 420);
        return;
      }

      boardWrap.classList.remove("tetris-impact");
      void boardWrap.offsetWidth;
      boardWrap.classList.add("tetris-impact");

      setTimeout(() => {
        boardWrap.classList.remove("tetris-impact");
      }, 360);
    }
  };



  game.onModeUpdate = ({
    mode,
    elapsedMs,
    remainingMs,
    record
  }) => {
    modeNameElement.textContent = modeLabels[mode] || mode.toUpperCase();

    if (mode === "ultra") {
      timeLabelElement.textContent = "TIME LEFT";
      modeTimeElement.textContent = formatTime(remainingMs, false);
      recordLabelElement.textContent = "BEST SCORE";
      modeRecordElement.textContent = String(record.bestScore || 0).padStart(6, "0");
    } else if (mode === "sprint") {
      timeLabelElement.textContent = "TIME";
      modeTimeElement.textContent = formatTime(elapsedMs, true);
      recordLabelElement.textContent = "BEST TIME";
      modeRecordElement.textContent = record.bestTimeMs == null
        ? "--:--.--"
        : formatTime(record.bestTimeMs, true);
    } else {
      timeLabelElement.textContent = "TIME";
      modeTimeElement.textContent = formatTime(elapsedMs, false);
      recordLabelElement.textContent = "BEST SCORE";
      modeRecordElement.textContent = String(record.bestScore || 0).padStart(6, "0");
    }
  };

  game.onLockProgress = ({ grounded, progress }) => {
    if (!lockMeter || !lockMeterFill) return;

    lockMeter.classList.toggle("active", grounded);
    lockMeterFill.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;
  };

  startButton.addEventListener("click", () => {
    getAudioContext();

    if (game.isGameOver || !game.isRunning) {
      startButton.textContent = "START GAME";
      game.start(game.mode);
      return;
    }

    if (game.isPaused) {
      game.togglePause();
    }
  });

  pauseButton.addEventListener("click", () => {
    clearPointers();game.togglePause();
  });
  holdButton.addEventListener("click",()=>{if(!game.canControl()||!game.canHold)return;getAudioContext();controls.action("hold");saveSession();});
  function syncHold(){const available=Boolean(game.canControl()&&game.canHold);holdButton.setAttribute("aria-disabled",String(!available));holdButton.classList.toggle("hold-unavailable",!available);document.getElementById("holdLabel").textContent=game.isRunning&&!game.isPaused&&!game.canHold?"暫存・鎖定":"暫存・點擊";}
  const previousDrawPreviews=game.drawPreviews.bind(game);game.drawPreviews=()=>{previousDrawPreviews();syncHold();};

  restartButton.addEventListener("click", () => {
    if(game.isRunning&&!confirm("確定重新開始？本局進度將清除。"))return;
    getAudioContext();
    clearPointers();game.restart();saveSession();
  });


  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installButton.classList.remove("hidden");
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installButton.classList.add("hidden");
    showBanner("APP INSTALLED", 900);
  });

  window.addEventListener("online", updateConnectionStatus);
  window.addEventListener("offline", updateConnectionStatus);
  installButton.addEventListener("click", installApp);

  modeButton.addEventListener("click", openModeModal);
  fullscreenButton.addEventListener("click", toggleFullscreen);

  modeOptions.forEach(option => {
    option.addEventListener("click", () => {
      selectedMode = option.dataset.mode;
      syncModeSelection();
    });
  });

  playSelectedModeButton.addEventListener("click", playSelectedMode);
  closeModeButton.addEventListener("click", closeModeModal);

  modeModal.addEventListener("click", event => {
    if (event.target === modeModal) {
      closeModeModal();
    }
  });

  document.addEventListener("fullscreenchange", () => {
    fullscreenButton.textContent = document.fullscreenElement ? "EXIT" : "FULL";
    fitGameToScreen();
  });

  settingsButton.addEventListener("click", openSettings);
  closeSettingsButton.addEventListener("click", closeSettings);

  settingsModal.addEventListener("click", event => {
    if (event.target === settingsModal) {
      closeSettings();
    }
  });

  soundToggle.addEventListener("change", saveSettingsFromUI);
  ghostToggle.addEventListener("change", saveSettingsFromUI);
  effectsToggle.addEventListener("change", saveSettingsFromUI);

  resetHighScoreButton.addEventListener("click", () => {
    game.resetHighScore();
    showBanner("HIGH SCORE RESET", 700);
  });

  const activePointers=new Map();
  function endPointer(e){const b=activePointers.get(e.pointerId);if(!b)return;activePointers.delete(e.pointerId);controls.release('pointer:'+e.pointerId);if(![...activePointers.values()].includes(b))b.classList.remove('pressed');}
  function clearPointers(){for(const b of activePointers.values())b.classList.remove('pressed');activePointers.clear();controls.clear();}
  mobileControls.addEventListener('pointerdown',event=>{
    const b=event.target.closest('button[data-action]');
    if(!b||event.pointerType==='mouse'&&event.button!==0||activePointers.has(event.pointerId))return;
    event.preventDefault();getAudioContext();
    activePointers.set(event.pointerId,b);b.setPointerCapture(event.pointerId);
    b.classList.add('pressed');controls.press('pointer:'+event.pointerId,b.dataset.action);
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>mobileControls.addEventListener(type,endPointer));
  window.addEventListener('blur',clearPointers);window.addEventListener('orientationchange',clearPointers);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearPointers();if(game.isRunning&&!game.isPaused)game.togglePause();}});
  document.getElementById('arcadeReturn').addEventListener('click',clearPointers);
  window.BLOCK_V2={game,controls,clearPointers,openSettings};
  if(!restoreSession()){try{localStorage.removeItem(saveKey)}catch(e){}overlay.classList.remove('hidden');}
});
