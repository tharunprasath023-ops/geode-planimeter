// Core game engine, Canvas renderer, input handling, and state progression

import { LEVELS } from "./levels.js";
import { Grid, CELL_STATE } from "./grid.js";
import { TerritorySystem } from "./territory.js";
import { Player } from "./player.js";
import { HazardSystem, STEALTH_STATE } from "./hazards.js";
import { ResourceSystem } from "./resources.js";
import { AudioEngine } from "./audio.js";

export const GAME_STATE = {
  MENU: "MENU",
  LEVEL_SELECT: "LEVEL_SELECT",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_OVER: "GAME_OVER",
  VICTORY: "VICTORY",
  INSTRUCTIONS: "INSTRUCTIONS",
  SETTINGS: "SETTINGS",
  CREDITS: "CREDITS"
};

const SAVE_KEY = "geode_planimeter_save_v1";

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ui = ui;
    this.audio = new AudioEngine();

    this.state = GAME_STATE.MENU;
    this.previousState = GAME_STATE.MENU;

    this.currentLevelIndex = 0;
    this.grid = null;
    this.territory = null;
    this.player = null;
    this.hazards = null;
    this.resources = null;

    // Gameplay telemetry
    this.time = 0;
    this.levelTime = 0;
    this.score = 0;
    this.detections = 0;
    this.successfulTraces = 0;
    this.stealthState = STEALTH_STATE.SAFE;
    this.statusToast = "";
    this.statusToastTimer = 0;
    this.screenShake = 0;

    // Visual particles & floating combat/capture texts
    this.ambientParticles = [];
    this.burstParticles = [];
    this.floatingTexts = [];
    this.bgCrystals = [];

    // Input state
    this.heldKeys = new Set();
    this.lastStepTime = 0;

    // Canvas layout geometry
    this.layout = {
      width: 1280,
      height: 720,
      cellSize: 44,
      originX: 200,
      originY: 120
    };

    // Persistent save
    this.save = this.loadSave();

    this.initBackgroundDecor();
    this.resizeCanvas();
    this.bindEvents();
    this.ui.bindGame(this);
    this.ui.syncSettings(this.save.settings, this.audio);
    this.ui.showScreen(GAME_STATE.MENU);

    this.lastFrameTs = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.max(1, Math.min(LEVELS.length, parsed.unlockedLevel || 1)),
          levelScores: parsed.levelScores || {},
          settings: {
            sfx: parsed.settings?.sfx ?? true,
            music: parsed.settings?.music ?? true,
            volume: parsed.settings?.volume ?? 70
          }
        };
      }
    } catch {
      // Ignore storage failures
    }
    return {
      unlockedLevel: 1,
      levelScores: {},
      settings: { sfx: true, music: true, volume: 70 }
    };
  }

  persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore
    }
  }

  resetProgress() {
    this.save.unlockedLevel = 1;
    this.save.levelScores = {};
    this.persistSave();
    this.ui.renderLevelSelect(LEVELS, this.save);
  }

  initBackgroundDecor() {
    this.ambientParticles = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + Math.random() * 2.6,
      vx: (Math.random() - 0.5) * 0.015,
      vy: -0.008 - Math.random() * 0.018,
      hue: [190, 220, 275, 320][Math.floor(Math.random() * 4)],
      alpha: 0.25 + Math.random() * 0.55
    }));

    this.bgCrystals = Array.from({ length: 18 }, (_, i) => {
      const side = i < 9 ? "left" : "right";
      return {
        side,
        yNorm: 0.08 + ((i % 9) / 9) * 0.85,
        width: 24 + Math.random() * 34,
        height: 45 + Math.random() * 65,
        angle: (side === "left" ? 1 : -1) * (0.25 + Math.random() * 0.5),
        hue: [195, 255, 290, 325][i % 4]
      };
    });
  }

  resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.layout.width = w;
    this.layout.height = h;
    this.recomputeGridLayout();
  }

  recomputeGridLayout() {
    if (!this.grid) return;
    const { width, height } = this.layout;
    // Leave comfortable space for top & bottom HUD panels
    const topMargin = width <= 820 ? 155 : 112;
    const bottomMargin = width <= 820 ? 175 : 124;
    const sideMargin = width <= 900 ? 36 : 95;

    const availW = Math.max(260, width - sideMargin * 2);
    const availH = Math.max(220, height - topMargin - bottomMargin);

    // +2 cells for the outer Planimeter Safe Rim
    const cellW = availW / (this.grid.cols + 2);
    const cellH = availH / (this.grid.rows + 2);
    const cellSize = Math.floor(Math.max(24, Math.min(54, cellW, cellH)));

    const totalGridW = this.grid.cols * cellSize;
    const totalGridH = this.grid.rows * cellSize;

    this.layout.cellSize = cellSize;
    this.layout.originX = Math.floor((width - totalGridW) / 2);
    this.layout.originY = Math.floor(topMargin + (availH - totalGridH) / 2);
  }

  bindEvents() {
    window.addEventListener("resize", () => this.resizeCanvas());

    window.addEventListener("keydown", (e) => {
      const key = e.key.toLowerCase();

      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        if (this.state === GAME_STATE.PLAYING || this.state === GAME_STATE.PAUSED) {
          e.preventDefault();
        }
      }

      if (key === "escape") {
        if (this.state === GAME_STATE.PLAYING) {
          this.pauseGame();
          return;
        } else if (this.state === GAME_STATE.PAUSED) {
          this.resumeGame();
          return;
        } else if (
          this.state === GAME_STATE.INSTRUCTIONS ||
          this.state === GAME_STATE.LEVEL_SELECT ||
          this.state === GAME_STATE.SETTINGS ||
          this.state === GAME_STATE.CREDITS
        ) {
          this.returnFromModal();
          return;
        }
      }

      if (this.state !== GAME_STATE.PLAYING) {
        if (key === "enter" && this.state === GAME_STATE.LEVEL_COMPLETE) {
          this.nextLevel();
        }
        return;
      }

      // Playing state shortcuts
      if (key === " " || key === "enter") {
        if (!e.repeat) {
          this.activateTracing();
        }
        return;
      }

      if (key === "x" || key === "backspace") {
        if (!e.repeat && this.territory.path.length > 0) {
          const anchor = this.territory.cancelTrace();
          if (anchor) this.player.setGridPos(anchor.col, anchor.row);
          this.audio.playTraceCancel();
          this.showToast("Trace cancelled — returned to safe boundary.", 2.0);
        }
        return;
      }

      if (key === "q") {
        this.resources.shiftBlueShare(10);
        this.audio.playEnergyTransfer();
        return;
      }
      if (key === "e") {
        this.resources.shiftBlueShare(-10);
        this.audio.playEnergyTransfer();
        return;
      }
      if (key === "m" && !e.repeat) {
        this.toggleMute();
        return;
      }
      if (key === "h" && !e.repeat) {
        this.openInstructions(GAME_STATE.PLAYING);
        return;
      }

      // Movement keys
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        this.heldKeys.add(key);
        if (!e.repeat) {
          this.tryMoveFromKey(key);
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      this.heldKeys.delete(e.key.toLowerCase());
    });

    window.addEventListener("blur", () => {
      this.heldKeys.clear();
    });
  }

  getDirectionFromHeld() {
    if (this.heldKeys.has("w") || this.heldKeys.has("arrowup")) return [0, -1];
    if (this.heldKeys.has("s") || this.heldKeys.has("arrowdown")) return [0, 1];
    if (this.heldKeys.has("a") || this.heldKeys.has("arrowleft")) return [-1, 0];
    if (this.heldKeys.has("d") || this.heldKeys.has("arrowright")) return [1, 0];
    return null;
  }

  tryMoveFromKey(key) {
    const map = {
      w: [0, -1],
      arrowup: [0, -1],
      s: [0, 1],
      arrowdown: [0, 1],
      a: [-1, 0],
      arrowleft: [-1, 0],
      d: [1, 0],
      arrowright: [1, 0]
    };
    const dir = map[key];
    if (dir) this.attemptStep(dir[0], dir[1]);
  }

  attemptStep(dc, dr) {
    if (this.state !== GAME_STATE.PLAYING) return;
    if (this.player.moveCooldown > 0) return;

    const nextC = this.player.col + dc;
    const nextR = this.player.row + dr;
    if (!this.grid.inPlayableArea(nextC, nextR)) return;

    const res = this.territory.handleStep(this.player.col, this.player.row, nextC, nextR);
    this.player.moveCooldown = 0.095;

    if (!res.allowed) {
      if (res.event === "hazard_touch") {
        this.handlePlayerDetected("Touched a resonant crystal shard!");
      } else if (res.message) {
        this.showToast(res.message, 2.0);
        this.audio.playClick();
      }
      return;
    }

    this.player.setGridPos(nextC, nextR);
    this.audio.playStep(this.territory.path.length > 0);

    if (res.event === "captured") {
      this.successfulTraces++;
      const gainedEnergy = this.resources.addCapturedEnergy(res.capturedCount, res.specialsCaptured);
      const stats = this.grid.getStats();
      this.score += res.capturedCount * 20 + res.specialsCaptured * 80 + 50;

      this.audio.playCapture(res.capturedCount);
      this.spawnCaptureBurst(res.capturedCells);

      const cx = this.layout.originX + (nextC + 0.5) * this.layout.cellSize;
      const cy = this.layout.originY + (nextR + 0.5) * this.layout.cellSize;
      this.addFloatingText(
        cx,
        cy - 12,
        `+${res.capturedCount} CELLS · +${gainedEnergy}⚡`,
        "#67e8f9"
      );

      if (res.specialsCaptured > 0) {
        this.showToast(`Special Crystal captured! +${gainedEnergy} crystal energy!`, 2.6);
      } else {
        this.showToast(`Captured ${res.capturedCount} cells (${stats.percent}% total)!`, 2.2);
      }
    }
  }

  activateTracing() {
    this.audio.init();
    const res = this.territory.toggleArm(this.player.col, this.player.row);
    if (res.action === "armed") {
      this.audio.playTraceStart();
    } else if (res.action === "disarmed") {
      this.audio.playTraceCancel();
    } else {
      this.audio.playClick();
    }
    if (res.message) {
      this.showToast(res.message, 2.5);
    }
  }

  handlePlayerDetected(reason = "Caught in crystal resonance!") {
    const tookHit = this.player.takeDamage(25);
    if (!tookHit) return;

    this.detections++;
    this.screenShake = 0.35;
    this.audio.playDetected();
    this.ui.flashAlertBanner(reason);

    // Reset active trace and return explorer to safe anchor
    if (this.territory.path.length > 0 || this.territory.armed) {
      const anchor = this.territory.cancelTrace();
      if (anchor) {
        this.player.setGridPos(anchor.col, anchor.row);
      }
    }

    const px = this.layout.originX + (this.player.col + 0.5) * this.layout.cellSize;
    const py = this.layout.originY + (this.player.row + 0.5) * this.layout.cellSize;
    this.addFloatingText(px, py - 14, "-25 SUIT HP!", "#f87171");

    if (this.player.health <= 0) {
      this.triggerGameOver(reason);
    }
  }

  startLevel(levelNumber) {
    this.audio.init();
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNumber - 1));
    this.currentLevelIndex = idx;
    const cfg = LEVELS[idx];

    this.grid = new Grid(cfg);
    this.territory = new TerritorySystem(this.grid);
    this.player = new Player(cfg.startPos);
    this.hazards = new HazardSystem(cfg.hazards);
    this.resources = new ResourceSystem(cfg);

    this.levelTime = 0;
    this.detections = 0;
    this.successfulTraces = 0;
    this.stealthState = STEALTH_STATE.SAFE;
    this.burstParticles = [];
    this.floatingTexts = [];
    this.heldKeys.clear();

    if (idx === 0) {
      this.score = 0;
    }

    this.recomputeGridLayout();
    this.state = GAME_STATE.PLAYING;
    this.ui.showScreen(GAME_STATE.PLAYING);
    this.ui.updateHud(this);
    this.showToast(cfg.hint, 5.0);
  }

  restartLevel() {
    this.startLevel(this.currentLevelIndex + 1);
  }

  nextLevel() {
    if (this.currentLevelIndex + 1 < LEVELS.length) {
      this.startLevel(this.currentLevelIndex + 2);
    } else {
      this.showVictory();
    }
  }

  pauseGame() {
    if (this.state !== GAME_STATE.PLAYING) return;
    this.heldKeys.clear();
    this.state = GAME_STATE.PAUSED;
    this.ui.showScreen(GAME_STATE.PAUSED, { level: LEVELS[this.currentLevelIndex] });
  }

  resumeGame() {
    if (this.state !== GAME_STATE.PAUSED) return;
    this.state = GAME_STATE.PLAYING;
    this.ui.showScreen(GAME_STATE.PLAYING);
  }

  openLevelSelect() {
    this.state = GAME_STATE.LEVEL_SELECT;
    this.ui.renderLevelSelect(LEVELS, this.save);
    this.ui.showScreen(GAME_STATE.LEVEL_SELECT);
  }

  openInstructions(fromState = GAME_STATE.MENU) {
    this.previousState = fromState;
    this.state = GAME_STATE.INSTRUCTIONS;
    this.ui.showScreen(GAME_STATE.INSTRUCTIONS);
  }

  openSettings() {
    this.previousState = this.state;
    this.state = GAME_STATE.SETTINGS;
    this.ui.showScreen(GAME_STATE.SETTINGS);
  }

  openCredits() {
    this.previousState = this.state;
    this.state = GAME_STATE.CREDITS;
    this.ui.showScreen(GAME_STATE.CREDITS);
  }

  returnToMenu() {
    this.heldKeys.clear();
    this.state = GAME_STATE.MENU;
    this.ui.showScreen(GAME_STATE.MENU);
  }

  returnFromModal() {
    if (this.previousState === GAME_STATE.PAUSED) {
      this.state = GAME_STATE.PAUSED;
      this.ui.showScreen(GAME_STATE.PAUSED, { level: LEVELS[this.currentLevelIndex] });
    } else if (this.previousState === GAME_STATE.PLAYING) {
      this.state = GAME_STATE.PLAYING;
      this.ui.showScreen(GAME_STATE.PLAYING);
    } else {
      this.returnToMenu();
    }
  }

  toggleMute() {
    this.audio.toggleMuteAll();
    this.save.settings.sfx = this.audio.sfxEnabled;
    this.save.settings.music = this.audio.musicEnabled;
    this.persistSave();
    this.ui.syncSettings(this.save.settings, this.audio);
  }

  completeCurrentLevel() {
    const cfg = LEVELS[this.currentLevelIndex];
    const stats = this.grid.getStats();

    // Score calculation
    const territoryPoints = stats.captured * 25;
    const extraTerritoryBonus = Math.max(0, stats.percent - cfg.targetPercent) * 35;
    const stealthBonus = this.detections === 0 ? 600 : Math.max(0, 300 - this.detections * 100);
    const balanceBonus = cfg.chutesActive && this.resources.isPerfectlyBalanced() ? 500 : 0;
    const speedBonus = Math.max(0, Math.round(400 - this.levelTime * 2));
    const traceBonus = this.successfulTraces * 40;

    const levelScore =
      territoryPoints + extraTerritoryBonus + stealthBonus + balanceBonus + speedBonus + traceBonus;

    this.score += levelScore;

    const bonuses = [];
    if (this.detections === 0) bonuses.push("No-Detection Ghost Bonus (+600)");
    if (extraTerritoryBonus > 0) bonuses.push(`Over-Capture Bonus (+${extraTerritoryBonus})`);
    if (balanceBonus > 0) bonuses.push("Perfect Chute Harmony (+500)");
    if (speedBonus > 150) bonuses.push(`Swift Planimeter Bonus (+${speedBonus})`);

    // Save progression & best score
    const lvlId = cfg.id;
    this.save.levelScores[lvlId] = Math.max(this.save.levelScores[lvlId] || 0, levelScore);
    if (lvlId >= this.save.unlockedLevel && lvlId < LEVELS.length) {
      this.save.unlockedLevel = lvlId + 1;
    }
    this.persistSave();

    this.audio.playLevelComplete();

    if (this.currentLevelIndex === LEVELS.length - 1) {
      this.showVictory();
      return;
    }

    this.state = GAME_STATE.LEVEL_COMPLETE;
    this.ui.showScreen(GAME_STATE.LEVEL_COMPLETE, {
      level: cfg,
      stats,
      energy: Math.round(this.resources.totalGenerated),
      detections: this.detections,
      timeSec: this.levelTime,
      bonuses,
      levelScore
    });
  }

  showVictory() {
    this.state = GAME_STATE.VICTORY;
    const totalScore = Object.values(this.save.levelScores).reduce((a, b) => a + b, 0);
    this.ui.showScreen(GAME_STATE.VICTORY, {
      levels: LEVELS,
      levelScores: this.save.levelScores,
      totalScore: Math.max(totalScore, this.score)
    });
  }

  triggerGameOver(reason) {
    this.heldKeys.clear();
    this.state = GAME_STATE.GAME_OVER;
    this.audio.playGameOver();
    this.ui.showScreen(GAME_STATE.GAME_OVER, { reason });
  }

  showToast(msg, duration = 2.5) {
    this.statusToast = msg;
    this.statusToastTimer = duration;
  }

  addFloatingText(x, y, text, color = "#67e8f9") {
    this.floatingTexts.push({ x, y, text, color, life: 1.4, maxLife: 1.4 });
  }

  spawnCaptureBurst(cells) {
    const { originX, originY, cellSize } = this.layout;
    for (const c of cells.slice(0, 35)) {
      const cx = originX + (c.col + 0.5) * cellSize;
      const cy = originY + (c.row + 0.5) * cellSize;
      for (let i = 0; i < 3; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 28 + Math.random() * 65;
        this.burstParticles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2 + Math.random() * 2.5,
          color: c.wasSpecial ? "#fde047" : Math.random() > 0.4 ? "#c084fc" : "#22d3ee",
          life: 0.65 + Math.random() * 0.4,
          maxLife: 1.0
        });
      }
    }
  }

  loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;
    this.time += dt;

    this.update(dt);
    this.render();

    requestAnimationFrame(this.loop);
  }

  update(dt) {
    // Ambient background particles always animate
    for (const p of this.ambientParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -0.02) {
        p.y = 1.02;
        p.x = Math.random();
      }
      if (p.x < -0.02) p.x = 1.02;
      if (p.x > 1.02) p.x = -0.02;
    }

    if (this.state !== GAME_STATE.PLAYING) return;

    this.levelTime += dt;
    if (this.statusToastTimer > 0) {
      this.statusToastTimer = Math.max(0, this.statusToastTimer - dt);
    }
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt);
    }

    // Continuous movement while key is held
    const heldDir = this.getDirectionFromHeld();
    if (heldDir && this.player.moveCooldown <= 0) {
      this.attemptStep(heldDir[0], heldDir[1]);
    }

    this.player.update(dt);
    this.grid.update(dt, this.territory.armed || this.territory.path.length > 0);

    const cfg = LEVELS[this.currentLevelIndex];
    const stats = this.grid.getStats();

    // Update resources
    this.resources.update(dt, stats.percent);

    // Update hazards
    const hazRes = this.hazards.update(dt, this.player.col, this.player.row, this.audio);
    this.stealthState = hazRes.globalState;
    if (hazRes.triggeredDetection) {
      this.handlePlayerDetected("Resonant crystal wave detected your mining suit!");
      if (this.state !== GAME_STATE.PLAYING) return;
    }

    // Update particles & floating text
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const bp = this.burstParticles[i];
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;
      bp.life -= dt;
      if (bp.life <= 0) this.burstParticles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // Update HUD
    this.ui.updateHud(this);

    // Check level completion
    if (stats.percent >= cfg.targetPercent && this.resources.areTargetsMet()) {
      this.completeCurrentLevel();
    }
  }

  render() {
    const ctx = this.ctx;
    const { width, height } = this.layout;

    ctx.save();
    if (this.screenShake > 0) {
      const mag = this.screenShake * 16;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this.drawCaveBackground(ctx, width, height);

    if (
      this.grid &&
      (this.state === GAME_STATE.PLAYING ||
        this.state === GAME_STATE.PAUSED ||
        this.state === GAME_STATE.LEVEL_COMPLETE ||
        this.state === GAME_STATE.GAME_OVER)
    ) {
      this.drawConduitPipes(ctx);
      this.drawGridAndRim(ctx);
      this.hazards.draw(ctx, this.layout.originX, this.layout.originY, this.layout.cellSize, this.time);
      this.drawTracedLine(ctx);
      this.player.draw(
        ctx,
        this.layout.originX,
        this.layout.originY,
        this.layout.cellSize,
        this.territory.armed,
        this.territory.path.length > 0,
        this.time
      );
      this.drawBurstAndTexts(ctx);
      this.drawToast(ctx);
    }

    ctx.restore();
  }

  drawCaveBackground(ctx, width, height) {
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      40,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    );
    bgGrad.addColorStop(0, "#121d45");
    bgGrad.addColorStop(0.55, "#080e24");
    bgGrad.addColorStop(1, "#030612");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle cavern crystal formations along left & right edges
    for (const c of this.bgCrystals) {
      const baseX = c.side === "left" ? -6 : width + 6;
      const baseY = c.yNorm * height;
      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.rotate(c.angle);

      const grad = ctx.createLinearGradient(0, -c.height, 0, 0);
      grad.addColorStop(0, `hsla(${c.hue}, 90%, 72%, 0.45)`);
      grad.addColorStop(1, `hsla(${c.hue}, 70%, 28%, 0.12)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -c.height);
      ctx.lineTo(c.width * 0.5, -c.height * 0.25);
      ctx.lineTo(c.width * 0.32, 0);
      ctx.lineTo(-c.width * 0.32, 0);
      ctx.lineTo(-c.width * 0.5, -c.height * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Floating crystalline motes
    for (const p of this.ambientParticles) {
      const x = p.x * width;
      const y = p.y * height;
      ctx.fillStyle = `hsla(${p.hue}, 95%, 74%, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawConduitPipes(ctx) {
    const { originX, originY, cellSize, width, height } = this.layout;
    const gridW = this.grid.cols * cellSize;
    const gridH = this.grid.rows * cellSize;
    const midY = originY + gridH * 0.5;

    const leftStartX = originX - cellSize;
    const leftEndX = Math.max(24, originX - cellSize - 110);
    const rightStartX = originX + gridW + cellSize;
    const rightEndX = Math.min(width - 24, rightStartX + 110);
    const bottomY = Math.min(height - 95, originY + gridH + cellSize + 24);

    // Draw Left Blue Pipe
    this.drawSinglePipe(
      ctx,
      [
        { x: leftStartX, y: midY },
        { x: leftEndX, y: midY },
        { x: leftEndX, y: bottomY }
      ],
      "#38bdf8",
      this.resources.blueFlowIntensity
    );

    // Draw Right Purple Pipe
    this.drawSinglePipe(
      ctx,
      [
        { x: rightStartX, y: midY },
        { x: rightEndX, y: midY },
        { x: rightEndX, y: bottomY }
      ],
      "#c084fc",
      this.resources.purpleFlowIntensity
    );
  }

  drawSinglePipe(ctx, pts, color, intensity) {
    ctx.save();
    ctx.strokeStyle = "rgba(30, 41, 59, 0.85)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.25 + intensity * 0.65;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 12]);
    ctx.lineDashOffset = -this.time * (30 + intensity * 95);
    ctx.stroke();
    ctx.restore();
  }

  drawGridAndRim(ctx) {
    const { originX, originY, cellSize } = this.layout;
    const cols = this.grid.cols;
    const rows = this.grid.rows;

    // 1. Safe Planimeter Rim background track
    ctx.save();
    ctx.fillStyle = "rgba(12, 22, 52, 0.72)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(
      originX - cellSize,
      originY - cellSize,
      (cols + 2) * cellSize,
      (rows + 2) * cellSize,
      12
    );
    ctx.fill();
    ctx.stroke();

    // Rim track dashed guide line
    ctx.strokeStyle = "rgba(34, 211, 238, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.strokeRect(
      originX - cellSize * 0.5,
      originY - cellSize * 0.5,
      (cols + 1) * cellSize,
      (rows + 1) * cellSize
    );
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Interior Territory Cells
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = this.grid.cells[r][c];
        const x = originX + c * cellSize;
        const y = originY + r * cellSize;

        if (cell.state === CELL_STATE.CAPTURED) {
          const pulse = 0.08 * Math.sin(this.time * 2.5 + (c + r) * 0.4);
          ctx.fillStyle = `rgba(168, 85, 247, ${0.34 + pulse + cell.captureAnim * 0.35})`;
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);

          // Facet diagonal highlight
          ctx.fillStyle = "rgba(216, 180, 254, 0.14)";
          ctx.beginPath();
          ctx.moveTo(x + 2, y + 2);
          ctx.lineTo(x + cellSize - 2, y + 2);
          ctx.lineTo(x + 2, y + cellSize - 2);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
        } else if (cell.state === CELL_STATE.BOUNDARY) {
          ctx.fillStyle = "rgba(34, 211, 238, 0.28)";
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
          ctx.strokeStyle = "#22d3ee";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
        } else if (cell.state === CELL_STATE.BLOCKED) {
          ctx.fillStyle = "#1e1b4b";
          ctx.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);
          this.drawBlockedCrystal(ctx, x, y, cellSize);
        } else if (cell.state === CELL_STATE.SPECIAL) {
          ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
          ctx.fillRect(x, y, cellSize, cellSize);
          this.drawSpecialCrystal(ctx, x, y, cellSize);
        } else {
          ctx.fillStyle = "rgba(7, 13, 32, 0.82)";
          ctx.fillRect(x, y, cellSize, cellSize);
        }

        // Neon grid border
        ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cellSize, cellSize);
      }
    }

    // Outer bright border of territory grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
    ctx.lineWidth = 2;
    ctx.strokeRect(originX, originY, cols * cellSize, rows * cellSize);

    // 3. Draw Boundary Wheels on the safe rim
    for (const w of this.grid.wheels) {
      const wx = originX + (w.col + 0.5) * cellSize;
      const wy = originY + (w.row + 0.5) * cellSize;
      const isPlayerClose =
        Math.abs(this.player.col - w.col) + Math.abs(this.player.row - w.row) <= 1;
      this.drawBoundaryWheel(ctx, wx, wy, cellSize * 0.36, w.spin, isPlayerClose);
    }
  }

  drawBlockedCrystal(ctx, x, y, size) {
    const cx = x + size * 0.5;
    const cy = y + size * 0.5;
    const r = size * 0.34;
    ctx.save();
    ctx.fillStyle = "#312e81";
    ctx.strokeStyle = "#818cf8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.85, cy - r * 0.2);
    ctx.lineTo(cx + r * 0.65, cy + r * 0.85);
    ctx.lineTo(cx - r * 0.65, cy + r * 0.85);
    ctx.lineTo(cx - r * 0.85, cy - r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawSpecialCrystal(ctx, x, y, size) {
    const cx = x + size * 0.5;
    const cy = y + size * 0.5;
    const pulse = 1 + 0.12 * Math.sin(this.time * 4.5 + x);
    const r = size * 0.28 * pulse;
    ctx.save();
    ctx.shadowColor = "#fde047";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#fef08a";
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.8, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.8, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawBoundaryWheel(ctx, cx, cy, r, spin, highlight) {
    ctx.save();
    ctx.translate(cx, cy);

    if (highlight) {
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.9);
      glow.addColorStop(0, "rgba(34, 211, 238, 0.55)");
      glow.addColorStop(1, "rgba(34, 211, 238, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(spin);
    ctx.strokeStyle = highlight ? "#67e8f9" : "#38bdf8";
    ctx.lineWidth = highlight ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Spokes
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -r, Math.sin(a) * -r);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }

    ctx.fillStyle = highlight ? "#e0f2fe" : "#22d3ee";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawTracedLine(ctx) {
    if (!this.territory || this.territory.path.length === 0) return;
    const { originX, originY, cellSize } = this.layout;

    ctx.save();
    ctx.strokeStyle = "#22d3ee";
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 14;
    ctx.lineWidth = Math.max(3, cellSize * 0.12);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    if (this.territory.startAnchor) {
      ctx.moveTo(
        originX + (this.territory.startAnchor.col + 0.5) * cellSize,
        originY + (this.territory.startAnchor.row + 0.5) * cellSize
      );
    }
    for (const p of this.territory.path) {
      ctx.lineTo(
        originX + (p.col + 0.5) * cellSize,
        originY + (p.row + 0.5) * cellSize
      );
    }
    ctx.stroke();
    ctx.restore();
  }

  drawBurstAndTexts(ctx) {
    for (const bp of this.burstParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, bp.life / bp.maxLife);
      ctx.fillStyle = bp.color;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, bp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life / 0.5);
      ctx.font = "bold 14px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = ft.color;
      ctx.shadowColor = "rgba(0,0,0,0.9)";
      ctx.shadowBlur = 6;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  drawToast(ctx) {
    if (this.statusToastTimer <= 0 || !this.statusToast) return;
    const { width, originY } = this.layout;
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.statusToastTimer * 1.4);
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    const textW = ctx.measureText(this.statusToast).width;
    const boxW = Math.min(width - 40, textW + 34);
    const boxX = (width - boxW) / 2;
    const boxY = Math.max(82, originY - this.layout.cellSize - 34);

    ctx.fillStyle = "rgba(8, 15, 38, 0.9)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, 28, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.statusToast, width / 2, boxY + 14);
    ctx.restore();
  }
}
