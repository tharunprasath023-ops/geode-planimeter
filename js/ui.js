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

}
