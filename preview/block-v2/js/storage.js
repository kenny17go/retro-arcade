const TetrisStorage = {
  keys: {
    highScore: "retro_block_v2_preview_high_score",
    settings: "retro_block_v2_preview_settings",
    modeRecords: "retro_block_v2_preview_mode_records"
  },

  defaultSettings: {
    sound: true,
    ghost: true,
    effects: true
  },

  getHighScore() {
    const value = Number(localStorage.getItem(this.keys.highScore) || 0);
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
  },

  setHighScore(score) {
    const safeScore = Math.max(0, Math.floor(Number(score) || 0));
    localStorage.setItem(this.keys.highScore, String(safeScore));
    return safeScore;
  },

  resetHighScore() {
    localStorage.removeItem(this.keys.highScore);
    return 0;
  },


  getModeRecords() {
    const defaults = {
      marathon: {
        bestScore: 0
      },
      sprint: {
        bestTimeMs: null,
        bestScore: 0
      },
      ultra: {
        bestScore: 0
      }
    };

    try {
      const saved = JSON.parse(
        localStorage.getItem(this.keys.modeRecords) || "{}"
      );

      return {
        marathon: {
          ...defaults.marathon,
          ...(saved.marathon || {})
        },
        sprint: {
          ...defaults.sprint,
          ...(saved.sprint || {})
        },
        ultra: {
          ...defaults.ultra,
          ...(saved.ultra || {})
        }
      };
    } catch {
      return defaults;
    }
  },

  setModeRecords(records) {
    localStorage.setItem(
      this.keys.modeRecords,
      JSON.stringify(records)
    );

    return records;
  },

  updateModeRecord(mode, data) {
    const records = this.getModeRecords();

    if (!records[mode]) {
      records[mode] = {};
    }

    records[mode] = {
      ...records[mode],
      ...data
    };

    this.setModeRecords(records);
    return records[mode];
  },

  resetModeRecords() {
    localStorage.removeItem(this.keys.modeRecords);
    return this.getModeRecords();
  },

  getSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.keys.settings) || localStorage.getItem("tetris_web_settings") || "{}");
      return {
        ...this.defaultSettings,
        ...saved
      };
    } catch {
      return { ...this.defaultSettings };
    }
  },

  setSettings(settings) {
    const safe = {
      ...this.defaultSettings,
      ...settings
    };

    localStorage.setItem(this.keys.settings, JSON.stringify(safe));
    return safe;
  }
};
