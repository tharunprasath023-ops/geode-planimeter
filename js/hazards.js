// Resonant Crystal Shard stealth hazards

export const STEALTH_STATE = {
  SAFE: "SAFE",
  WARNING: "WARNING",
  DANGER: "DANGER",
  DETECTED: "DETECTED"
};

export class HazardSystem {
  constructor(hazardConfigs = []) {
    this.shards = hazardConfigs.map((h) => ({
      col: h.col,
      row: h.row,
      radius: h.radius, // in grid cells
      safeDur: h.safeDur,
      warnDur: h.warnDur,
      dangerDur: h.dangerDur,
      cycleDur: h.safeDur + h.warnDur + h.dangerDur,
      timer: h.phase % (h.safeDur + h.warnDur + h.dangerDur),
      state: STEALTH_STATE.SAFE,
      phaseProgress: 0,
      wavePhase: 0,
      pulseTriggered: false
    }));
    this.detectedFlashTimer = 0;
  }

  reset(hazardConfigs = []) {
    this.shards = hazardConfigs.map((h) => ({
      col: h.col,
      row: h.row,
      radius: h.radius,
      safeDur: h.safeDur,
      warnDur: h.warnDur,
      dangerDur: h.dangerDur,
      cycleDur: h.safeDur + h.warnDur + h.dangerDur,
      timer: h.phase % (h.safeDur + h.warnDur + h.dangerDur),
      state: STEALTH_STATE.SAFE,
      phaseProgress: 0,
      wavePhase: 0,
      pulseTriggered: false
    }));
    this.detectedFlashTimer = 0;
  }

  update(dt, playerCol, playerRow, audio) {
    if (this.detectedFlashTimer > 0) {
      this.detectedFlashTimer = Math.max(0, this.detectedFlashTimer - dt);
    }

    let triggeredDetection = false;
    let playerNearWarning = false;
    let playerNearDanger = false;

    for (const s of this.shards) {
      s.timer = (s.timer + dt) % s.cycleDur;
      s.wavePhase += dt * 2.6;

      if (s.timer < s.safeDur) {
        s.state = STEALTH_STATE.SAFE;
        s.phaseProgress = s.timer / s.safeDur;
        s.pulseTriggered = false;
      } else if (s.timer < s.safeDur + s.warnDur) {
        s.state = STEALTH_STATE.WARNING;
        s.phaseProgress = (s.timer - s.safeDur) / s.warnDur;
        s.pulseTriggered = false;
      } else {
        if (s.state !== STEALTH_STATE.DANGER && !s.pulseTriggered) {
          s.pulseTriggered = true;
          if (audio) audio.playResonancePulse();
        }
        s.state = STEALTH_STATE.DANGER;
        s.phaseProgress = (s.timer - s.safeDur - s.warnDur) / s.dangerDur;
      }

      const dist = Math.hypot(playerCol - s.col, playerRow - s.row);

      if (s.state === STEALTH_STATE.WARNING && dist <= s.radius + 1.4) {
        playerNearWarning = true;
      }
      if (s.state === STEALTH_STATE.DANGER) {
        if (dist <= s.radius) {
          triggeredDetection = true;
          playerNearDanger = true;
        } else if (dist <= s.radius + 1.5) {
          playerNearDanger = true;
        }
      }
    }

    if (triggeredDetection) {
      this.detectedFlashTimer = 1.25;
    }

    let globalState = STEALTH_STATE.SAFE;
    if (this.detectedFlashTimer > 0) {
      globalState = STEALTH_STATE.DETECTED;
    } else if (playerNearDanger) {
      globalState = STEALTH_STATE.DANGER;
    } else if (playerNearWarning) {
      globalState = STEALTH_STATE.WARNING;
    }

    return { triggeredDetection, globalState };
  }

  draw(ctx, originX, originY, cellSize, time) {
    for (const s of this.shards) {
      const cx = originX + (s.col + 0.5) * cellSize;
      const cy = originY + (s.row + 0.5) * cellSize;
      const radPx = s.radius * cellSize;

      ctx.save();

      // Detection radius ring
      if (s.state === STEALTH_STATE.SAFE) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, radPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (s.state === STEALTH_STATE.WARNING) {
        const pulse = 0.4 + 0.4 * Math.sin(time * 12);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.06 + s.phaseProgress * 0.08})`;
        ctx.beginPath();
        ctx.arc(cx, cy, radPx, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(251, 191, 36, ${0.45 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, radPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Charging arc
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, cellSize * 0.48, -Math.PI / 2, -Math.PI / 2 + s.phaseProgress * Math.PI * 2);
        ctx.stroke();
      } else if (s.state === STEALTH_STATE.DANGER) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.14)";
        ctx.beginPath();
        ctx.arc(cx, cy, radPx, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(248, 113, 113, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, radPx, 0, Math.PI * 2);
        ctx.stroke();

        // Expanding sonic waves
        for (let i = 0; i < 2; i++) {
          const wFrac = (s.wavePhase + i * 0.5) % 1;
          const wr = Math.max(cellSize * 0.25, wFrac * radPx);
          ctx.strokeStyle = `rgba(244, 114, 182, ${(1 - wFrac) * 0.75})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, wr, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Shard crystal body
      const r = cellSize * 0.34;
      const bodyGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      if (s.state === STEALTH_STATE.DANGER) {
        bodyGrad.addColorStop(0, "#fda4af");
        bodyGrad.addColorStop(1, "#e11d48");
      } else if (s.state === STEALTH_STATE.WARNING) {
        bodyGrad.addColorStop(0, "#fde68a");
        bodyGrad.addColorStop(1, "#d97706");
      } else {
        bodyGrad.addColorStop(0, "#f472b6");
        bodyGrad.addColorStop(1, "#7e22ce");
      }

      ctx.fillStyle = bodyGrad;
      ctx.shadowColor =
        s.state === STEALTH_STATE.DANGER
          ? "#f43f5e"
          : s.state === STEALTH_STATE.WARNING
            ? "#fbbf24"
            : "#d946ef";
      ctx.shadowBlur = s.state === STEALTH_STATE.SAFE ? 8 : 16;

      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 1.15);
      ctx.lineTo(cx + r * 0.8, cy - r * 0.15);
      ctx.lineTo(cx + r * 0.45, cy + r);
      ctx.lineTo(cx - r * 0.45, cy + r);
      ctx.lineTo(cx - r * 0.8, cy - r * 0.15);
      ctx.closePath();
      ctx.fill();

      // Inner crystal facet highlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 1.05);
      ctx.lineTo(cx + r * 0.35, cy - r * 0.1);
      ctx.lineTo(cx, cy + r * 0.35);
      ctx.lineTo(cx - r * 0.35, cy - r * 0.1);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }
}
