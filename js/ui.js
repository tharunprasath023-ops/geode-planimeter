// DOM UI controller for menus, HUD, modals, and summary screens

import { GAME_STATE } from "./game.js";
import { LEVELS } from "./levels.js";
import { STEALTH_STATE } from "./hazards.js";

export class UIController {
  constructor() {
    this.game = null;
    this.alertTimer = null;

    this.screens = {
      [GAME_STATE.MENU]: document.getElementById("screen-menu"),
      [GAME_STATE.LEVEL_SELECT]: document.getElementById("screen-levels"),
      [GAME_STATE.INSTRUCTIONS]: document.getElementById("screen-instructions"),
      [GAME_STATE.SETTINGS]: document.getElementById("screen-settings"),
      [GAME_STATE.CREDITS]: document.getElementById("screen-credits"),
      [GAME_STATE.PAUSED]: document.getElementById("screen-pause"),
      [GAME_STATE.LEVEL_COMPLETE]: document.getElementById("screen-complete"),
      [GAME_STATE.GAME_OVER]: document.getElementById("screen-gameover"),
      [GAME_STATE.VICTORY]: document.getElementById("screen-victory")
    };

    this.hud = document.getElementById("hud");

    // HUD refs
    this.el = {
      healthBar: document.getElementById("hud-health-bar"),
      healthText: document.getElementById("hud-health-text"),
      level: document.getElementById("hud-level"),
      stealth: document.getElementById("hud-stealth"),
      score: document.getElementById("hud-score"),
      cellsCount: document.getElementById("hud-cells-count"),
      territoryBar: document.getElementById("hud-territory-bar"),
      territoryMarker: document.getElementById("hud-territory-marker"),
      territoryText: document.getElementById("hud-territory-text"),
      traceStatus: document.getElementById("hud-trace-status"),
      soundIcon: document.getElementById("sound-icon"),
      alertBanner: document.getElementById("hud-alert-banner"),

      bluePanel: document.querySelector(".chute-blue"),
      purplePanel: document.querySelector(".chute-purple"),
      blueRate: document.getElementById("hud-blue-rate"),
      blueTankFill: document.getElementById("hud-blue-tank-fill"),
      bluePct: document.getElementById("hud-blue-pct"),
      blueEnergy: document.getElementById("hud-blue-energy"),
      blueTarget: document.getElementById("hud-blue-target"),

      purpleRate: document.getElementById("hud-purple-rate"),
      purpleTankFill: document.getElementById("hud-purple-tank-fill"),
      purplePct: document.getElementById("hud-purple-pct"),
      purpleEnergy: document.getElementById("hud-purple-energy"),
      purpleTarget: document.getElementById("hud-purple-target"),

      availEnergy: document.getElementById("hud-avail-energy"),
      balanceStatus: document.getElementById("hud-balance-status"),
      supplySlider: document.getElementById("supply-slider"),
      objective: document.getElementById("hud-objective"),

      levelGrid: document.getElementById("level-grid"),
      pauseLevelName: document.getElementById("pause-level-name"),

      completeTitle: document.getElementById("complete-title"),
      completeSubtitle: document.getElementById("complete-subtitle"),
      sumTerritory: document.getElementById("sum-territory"),
      sumEnergy: document.getElementById("sum-energy"),
      sumStealth: document.getElementById("sum-stealth"),
      sumTime: document.getElementById("sum-time"),
      sumBonuses: document.getElementById("sum-bonuses"),
      sumScore: document.getElementById("sum-score"),

      gameoverReason: document.getElementById("gameover-reason"),
      victoryLevelsList: document.getElementById("victory-levels-list"),
      victoryTotalScore: document.getElementById("victory-total-score"),

      optSfx: document.getElementById("opt-sfx-enabled"),
      optMusic: document.getElementById("opt-music-enabled"),
      optVolume: document.getElementById("opt-volume")
    };
  }

  bindGame(game) {
    this.game = game;
    const click = () => game.audio.playClick();

    // Main menu buttons
    document.getElementById("btn-play").addEventListener("click", () => {
      click();
      game.startLevel(1);
    });
    document.getElementById("btn-level-select").addEventListener("click", () => {
      click();
      game.openLevelSelect();
    });
    document.getElementById("btn-how-to-play").addEventListener("click", () => {
      click();
      game.openInstructions(GAME_STATE.MENU);
    });
    document.getElementById("btn-settings").addEventListener("click", () => {
      click();
      game.openSettings();
    });
    document.getElementById("btn-credits").addEventListener("click", () => {
      click();
      game.openCredits();
    });

    // Generic modal back buttons
    document.querySelectorAll("[data-back]").forEach((btn) => {
      btn.addEventListener("click", () => {
        click();
        const mode = btn.getAttribute("data-back");
        if (mode === "smart") {
          game.returnFromModal();
        } else {
          game.returnToMenu();
        }
      });
    });

    // HUD buttons
    document.getElementById("btn-hud-pause").addEventListener("click", () => {
      click();
      game.pauseGame();
    });
    document.getElementById("btn-hud-sound").addEventListener("click", () => {
      game.toggleMute();
    });
    document.getElementById("btn-hud-help").addEventListener("click", () => {
      click();
      game.openInstructions(GAME_STATE.PLAYING);
    });

    // Competing Chute Controls
    document.getElementById("btn-blue-inc").addEventListener("click", () => {
      game.resources?.shiftBlueShare(10);
      game.audio.playEnergyTransfer();
      this.updateHud(game);
    });
    document.getElementById("btn-blue-dec").addEventListener("click", () => {
      game.resources?.shiftBlueShare(-10);
      game.audio.playEnergyTransfer();
      this.updateHud(game);
    });
    document.getElementById("btn-purple-inc").addEventListener("click", () => {
      game.resources?.shiftBlueShare(-10);
      game.audio.playEnergyTransfer();
      this.updateHud(game);
    });
    document.getElementById("btn-purple-dec").addEventListener("click", () => {
      game.resources?.shiftBlueShare(10);
      game.audio.playEnergyTransfer();
      this.updateHud(game);
    });
    document.getElementById("btn-balance-equal").addEventListener("click", () => {
      game.resources?.setBlueShare(50);
      game.audio.playEnergyTransfer();
      this.updateHud(game);
    });
    this.el.supplySlider.addEventListener("input", (e) => {
      // Slider goes left (0 = 100% Blue) to right (100 = 100% Purple)
      const val = Number(e.target.value);
      game.resources?.setBlueShare(100 - val);
      this.updateHud(game);
    });

    // Settings controls
    this.el.optSfx.addEventListener("change", (e) => {
      game.save.settings.sfx = e.target.checked;
      game.audio.setSfxEnabled(e.target.checked);
      game.persistSave();
      click();
    });
    this.el.optMusic.addEventListener("change", (e) => {
      game.save.settings.music = e.target.checked;
      game.audio.setMusicEnabled(e.target.checked);
      game.persistSave();
    });
    this.el.optVolume.addEventListener("input", (e) => {
      const vol = Number(e.target.value);
      game.save.settings.volume = vol;
      game.audio.setVolume(vol / 100);
      game.persistSave();
    });
    document.getElementById("btn-reset-progress").addEventListener("click", () => {
      click();
      game.resetProgress();
    });

    // Pause buttons
    document.getElementById("btn-resume").addEventListener("click", () => {
      click();
      game.resumeGame();
    });
    document.getElementById("btn-pause-restart").addEventListener("click", () => {
      click();
      game.restartLevel();
    });
    document.getElementById("btn-pause-how").addEventListener("click", () => {
      click();
      game.openInstructions(GAME_STATE.PAUSED);
    });
    document.getElementById("btn-pause-menu").addEventListener("click", () => {
      click();
      game.returnToMenu();
    });

    // Level complete buttons
    document.getElementById("btn-next-level").addEventListener("click", () => {
      click();
      game.nextLevel();
    });
    document.getElementById("btn-complete-replay").addEventListener("click", () => {
      click();
      game.restartLevel();
    });
    document.getElementById("btn-complete-menu").addEventListener("click", () => {
      click();
      game.returnToMenu();
    });

    // Game over buttons
    document.getElementById("btn-gameover-restart").addEventListener("click", () => {
      click();
      game.restartLevel();
    });
    document.getElementById("btn-gameover-menu").addEventListener("click", () => {
      click();
      game.returnToMenu();
    });

    // Victory buttons
    document.getElementById("btn-play-again").addEventListener("click", () => {
      click();
      game.startLevel(1);
    });
    document.getElementById("btn-victory-menu").addEventListener("click", () => {
      click();
      game.returnToMenu();
    });
  }

  syncSettings(settings, audio) {
    this.el.optSfx.checked = settings.sfx;
    this.el.optMusic.checked = settings.music;
    this.el.optVolume.value = settings.volume;
    audio.setSfxEnabled(settings.sfx);
    audio.setMusicEnabled(settings.music);
    audio.setVolume(settings.volume / 100);
    this.el.soundIcon.textContent = settings.sfx || settings.music ? "🔊" : "🔇";
  }

  showScreen(state, payload = {}) {
    Object.values(this.screens).forEach((s) => s.classList.add("hidden"));

    const showHud =
      state === GAME_STATE.PLAYING ||
      state === GAME_STATE.PAUSED ||
      state === GAME_STATE.LEVEL_COMPLETE ||
      state === GAME_STATE.GAME_OVER;

    this.hud.classList.toggle("hidden", !showHud);

    if (this.screens[state]) {
      this.screens[state].classList.remove("hidden");
    }

    if (state === GAME_STATE.PAUSED && payload.level) {
      this.el.pauseLevelName.textContent = `LEVEL ${payload.level.id} – ${payload.level.name}`;
    } else if (state === GAME_STATE.LEVEL_COMPLETE) {
      this.populateLevelComplete(payload);
    } else if (state === GAME_STATE.GAME_OVER) {
      this.el.gameoverReason.textContent =
        payload.reason || "Resonant crystal shards shattered your mining suit.";
    } else if (state === GAME_STATE.VICTORY) {
      this.populateVictory(payload);
    }
  }

  renderLevelSelect(levels, save) {
    this.el.levelGrid.innerHTML = "";
    levels.forEach((lvl) => {
      const unlocked = lvl.id <= save.unlockedLevel;
      const best = save.levelScores[lvl.id] || 0;
      const completed = best > 0;

      const card = document.createElement("div");
      card.className = `level-card ${unlocked ? "unlocked" : "locked"}`;

      const tagClass = completed ? "tag-done" : unlocked ? "tag-open" : "tag-locked";
      const tagText = completed ? "CLEARED" : unlocked ? "UNLOCKED" : "LOCKED";

      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-num">SECTOR 0${lvl.id}</span>
          <span class="level-state-tag ${tagClass}">${tagText}</span>
        </div>
        <div class="level-name">${lvl.name}</div>
        <div class="level-meta">${lvl.cols}×${lvl.rows} Grid · Target: ${lvl.targetPercent}% · ${lvl.hazards.length} Shards</div>
        <div class="level-best">${best > 0 ? `Best Score: ${best}` : "No record yet"}</div>
      `;

      const btn = document.createElement("button");
      btn.className = unlocked ? "btn btn-primary" : "btn btn-secondary";
      btn.textContent = unlocked ? "▶ DEPLOY" : "🔒 LOCKED";
      btn.disabled = !unlocked;
      if (unlocked) {
        btn.addEventListener("click", () => {
          this.game.audio.playClick();
          this.game.startLevel(lvl.id);
        });
      }
      card.appendChild(btn);
      this.el.levelGrid.appendChild(card);
    });
  }

  flashAlertBanner(text) {
    this.el.alertBanner.textContent = text;
    this.el.alertBanner.classList.remove("hidden");
    clearTimeout(this.alertTimer);
    this.alertTimer = setTimeout(() => {
      this.el.alertBanner.classList.add("hidden");
    }, 1700);
  }

  updateHud(game) {
    const cfg = LEVELS[game.currentLevelIndex];
    const stats = game.grid.getStats();
    const res = game.resources;

    // Health
    const hpPct = Math.round((game.player.health / game.player.maxHealth) * 100);
    this.el.healthBar.style.width = `${hpPct}%`;
    this.el.healthBar.classList.toggle("low", hpPct <= 35);
    this.el.healthText.textContent = `${game.player.health} / ${game.player.maxHealth}`;

    // Level & Score
    this.el.level.textContent = `LVL ${cfg.id}: ${cfg.name}`;
    this.el.score.textContent = game.score.toLocaleString();

    // Stealth pill
    this.el.stealth.textContent = game.stealthState;
    this.el.stealth.className = "stealth-pill";
    if (game.stealthState === STEALTH_STATE.SAFE) {
      this.el.stealth.classList.add("stealth-safe");
    } else if (game.stealthState === STEALTH_STATE.WARNING) {
      this.el.stealth.classList.add("stealth-warning");
    } else if (game.stealthState === STEALTH_STATE.DANGER) {
      this.el.stealth.classList.add("stealth-danger");
    } else {
      this.el.stealth.classList.add("stealth-detected");
    }

    // Territory
    this.el.cellsCount.textContent = `${stats.captured} / ${stats.totalGrid} CELLS`;
    this.el.territoryBar.style.width = `${Math.min(100, stats.percent)}%`;
    this.el.territoryMarker.style.left = `${cfg.targetPercent}%`;
    this.el.territoryText.textContent = `${stats.percent}% / ${cfg.targetPercent}% TARGET`;

    // Trace status hint
    if (game.territory.path.length > 0) {
      this.el.traceStatus.textContent = `TRACING (${game.territory.path.length} cells) — Return to rim or captured zone to seal!`;
      this.el.traceStatus.classList.add("tracing-active");
    } else if (game.territory.armed) {
      this.el.traceStatus.textContent = "TRACE ARMED — Step into grid cells to draw boundary!";
      this.el.traceStatus.classList.add("tracing-active");
    } else if (game.territory.canActivateAt(game.player.col, game.player.row)) {
      this.el.traceStatus.textContent = "Anchor ready! Press SPACE to start tracing";
      this.el.traceStatus.classList.remove("tracing-active");
    } else {
      this.el.traceStatus.textContent = "Move to a glowing Boundary Wheel & press SPACE";
      this.el.traceStatus.classList.remove("tracing-active");
    }

    // Sound icon
    this.el.soundIcon.textContent =
      game.audio.sfxEnabled || game.audio.musicEnabled ? "🔊" : "🔇";

    // Output Chutes
    this.el.bluePanel.classList.toggle("chute-disabled", !res.chutesActive);
    this.el.purplePanel.classList.toggle("chute-disabled", !res.chutesActive);

    const bPct = res.getBluePercent();
    const pPct = res.getPurplePercent();

    this.el.blueRate.textContent = res.chutesActive ? `${res.blueShare}% FLOW` : "AUTO SYNC";
    this.el.purpleRate.textContent = res.chutesActive ? `${res.purpleShare}% FLOW` : "AUTO SYNC";

    this.el.blueTankFill.style.height = `${Math.min(100, bPct)}%`;
    this.el.purpleTankFill.style.height = `${Math.min(100, pPct)}%`;

    this.el.bluePct.textContent = `${bPct}%`;
    this.el.purplePct.textContent = `${pPct}%`;

    this.el.blueEnergy.textContent = Math.round(res.blueEnergy);
    this.el.blueTarget.textContent = res.chutesActive ? `/ ${res.blueTarget}` : "/ SYNC";

    this.el.purpleEnergy.textContent = Math.round(res.purpleEnergy);
    this.el.purpleTarget.textContent = res.chutesActive ? `/ ${res.purpleTarget}` : "/ SYNC";

    this.el.availEnergy.textContent = Math.round(res.availableEnergy);
    this.el.supplySlider.value = String(100 - res.blueShare);
    this.el.supplySlider.disabled = !res.chutesActive;

    const bal = res.getBalanceStatus();
    this.el.balanceStatus.textContent = bal.label;
    this.el.balanceStatus.className = `balance-pill ${bal.cls}`;

    // Dynamic Objective Text
    const areaDone = stats.percent >= cfg.targetPercent;
    const chutesDone = res.areTargetsMet();
    if (!res.chutesActive) {
      this.el.objective.textContent = `Capture ${cfg.targetPercent}% territory (${stats.percent}% done)`;
    } else if (!areaDone && !chutesDone) {
      this.el.objective.textContent = `Capture ${cfg.targetPercent}% & fill both chutes (${res.blueTarget}⚡ each)`;
    } else if (!areaDone) {
      this.el.objective.textContent = `Chutes filled! Capture ${cfg.targetPercent - stats.percent}% more territory`;
    } else if (!chutesDone) {
      this.el.objective.textContent = `Area secured! Balance & fill both chutes to ${res.blueTarget}⚡`;
    } else {
      this.el.objective.textContent = "All objectives stabilized!";
    }
  }

  populateLevelComplete(data) {
    const { level, stats, energy, detections, timeSec, bonuses, levelScore } = data;
    this.el.completeTitle.textContent = `LEVEL ${level.id} COMPLETE!`;
    this.el.completeSubtitle.textContent = `${level.name} — Planimeter array stabilized.`;
    this.el.sumTerritory.textContent = `${stats.percent}% (${stats.captured} cells)`;
    this.el.sumEnergy.textContent = `${energy} ⚡`;
    this.el.sumStealth.textContent =
      detections === 0 ? "GHOST (0 Hits)" : `${detections} Alert${detections > 1 ? "s" : ""}`;

    const mins = Math.floor(timeSec / 60);
    const secs = Math.floor(timeSec % 60);
    this.el.sumTime.textContent = `${mins}:${secs.toString().padStart(2, "0")}`;

    this.el.sumBonuses.innerHTML = "";
    bonuses.forEach((b) => {
      const chip = document.createElement("div");
      chip.className = "bonus-chip";
      chip.textContent = `★ ${b}`;
      this.el.sumBonuses.appendChild(chip);
    });

    this.el.sumScore.textContent = levelScore.toLocaleString();
  }

  populateVictory(data) {
    const { levels, levelScores, totalScore } = data;
    this.el.victoryLevelsList.innerHTML = "";
    levels.forEach((lvl) => {
      const pill = document.createElement("div");
      pill.className = "victory-level-pill";
      pill.innerHTML = `
        <div class="vl-title">LEVEL ${lvl.id} ✓</div>
        <div class="vl-name">${lvl.name}</div>
        <div class="vl-score">${(levelScores[lvl.id] || 0).toLocaleString()} pts</div>
      `;
      this.el.victoryLevelsList.appendChild(pill);
    });
    this.el.victoryTotalScore.textContent = totalScore.toLocaleString();
  }
}
