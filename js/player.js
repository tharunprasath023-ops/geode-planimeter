// Player explorer state, smooth movement, and Canvas rendering

export class Player {
  constructor(startPos) {
    this.col = startPos.col;
    this.row = startPos.row;
    this.renderCol = startPos.col;
    this.renderRow = startPos.row;

    this.maxHealth = 100;
    this.health = 100;
    this.invulnTimer = 0;
    this.damageFlash = 0;

    this.facing = { dx: 1, dy: 0 };
    this.walkCycle = 0;
    this.isMoving = false;
    this.moveCooldown = 0;
  }

  reset(startPos) {
    this.col = startPos.col;
    this.row = startPos.row;
    this.renderCol = startPos.col;
    this.renderRow = startPos.row;
    this.health = this.maxHealth;
    this.invulnTimer = 0;
    this.damageFlash = 0;
    this.facing = { dx: 1, dy: 0 };
    this.walkCycle = 0;
    this.moveCooldown = 0;
  }

  setGridPos(col, row, snap = false) {
    if (col !== this.col || row !== this.row) {
      this.facing = {
        dx: Math.sign(col - this.col) || this.facing.dx,
        dy: Math.sign(row - this.row) || (col !== this.col ? 0 : this.facing.dy)
      };
    }
    this.col = col;
    this.row = row;
    if (snap) {
      this.renderCol = col;
      this.renderRow = row;
    }
  }

  takeDamage(amount) {
    if (this.invulnTimer > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.invulnTimer = 1.6;
    this.damageFlash = 0.55;
    return true;
  }

  update(dt) {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt);
    }
    if (this.moveCooldown > 0) {
      this.moveCooldown = Math.max(0, this.moveCooldown - dt);
    }

    const diffC = this.col - this.renderCol;
    const diffR = this.row - this.renderRow;
    const dist = Math.hypot(diffC, diffR);

    if (dist > 0.01) {
      const speed = 15;
      const step = Math.min(1, dt * speed);
      this.renderCol += diffC * step;
      this.renderRow += diffR * step;
      this.isMoving = true;
      this.walkCycle += dt * 14;
    } else {
      this.renderCol = this.col;
      this.renderRow = this.row;
      this.isMoving = false;
    }
  }

  draw(ctx, originX, originY, cellSize, isTracingArmed, isDrawingPath, time) {
    const cx = originX + (this.renderCol + 0.5) * cellSize;
    const cy = originY + (this.renderRow + 0.5) * cellSize;

    // Blink during invulnerability
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this.drawBody(ctx, cx, cy, cellSize, isTracingArmed, isDrawingPath, time);
      ctx.restore();
      return;
    }

    this.drawBody(ctx, cx, cy, cellSize, isTracingArmed, isDrawingPath, time);
  }

  drawBody(ctx, cx, cy, cellSize, isTracingArmed, isDrawingPath, time) {
    const r = cellSize * 0.34;
    const bob = this.isMoving ? Math.sin(this.walkCycle) * (cellSize * 0.04) : Math.sin(time * 3) * (cellSize * 0.015);

    ctx.save();
    ctx.translate(cx, cy + bob);

    // Outer suit aura
    const auraColor =
      this.damageFlash > 0
        ? "rgba(248, 113, 113, 0.55)"
        : isDrawingPath
          ? "rgba(34, 211, 238, 0.55)"
          : isTracingArmed
            ? "rgba(103, 232, 249, 0.4)"
            : "rgba(56, 189, 248, 0.25)";

    const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
    aura.addColorStop(0, auraColor);
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Tracing laser ring if armed/active
    if (isTracingArmed || isDrawingPath) {
      ctx.strokeStyle = isDrawingPath ? "#22d3ee" : "#67e8f9";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.32, time * 2.5, time * 2.5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.92, r * 0.72, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated boots
    const legOffset = this.isMoving ? Math.sin(this.walkCycle) * r * 0.22 : 0;
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(-r * 0.46, r * 0.42 + legOffset, r * 0.34, r * 0.4, 3);
    ctx.roundRect(r * 0.12, r * 0.42 - legOffset, r * 0.34, r * 0.4, 3);
    ctx.fill();

    // Mining backpack
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = isDrawingPath ? "#22d3ee" : "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, -r * 0.22, r * 1.44, r * 0.75, 6);
    ctx.fill();
    ctx.stroke();

    // Suit torso
    const suitGrad = ctx.createLinearGradient(-r, -r * 0.3, r, r * 0.6);
    suitGrad.addColorStop(0, this.damageFlash > 0 ? "#ef4444" : "#38bdf8");
    suitGrad.addColorStop(1, this.damageFlash > 0 ? "#991b1b" : "#1e3a8a");
    ctx.fillStyle = suitGrad;
    ctx.beginPath();
    ctx.roundRect(-r * 0.56, -r * 0.28, r * 1.12, r * 0.82, 6);
    ctx.fill();

    // Glowing chest core
    ctx.fillStyle = isDrawingPath ? "#67e8f9" : "#bae6fd";
    ctx.beginPath();
    ctx.arc(0, r * 0.12, r * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Helmet dome
    const helmetGrad = ctx.createRadialGradient(-r * 0.15, -r * 0.55, 2, 0, -r * 0.45, r * 0.7);
    helmetGrad.addColorStop(0, "#f8fafc");
    helmetGrad.addColorStop(0.65, "#94a3b8");
    helmetGrad.addColorStop(1, "#334155");
    ctx.fillStyle = helmetGrad;
    ctx.beginPath();
    ctx.arc(0, -r * 0.44, r * 0.58, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Visor facing direction
    const vx = this.facing.dx * r * 0.14;
    const vy = this.facing.dy * r * 0.1;
    ctx.fillStyle = this.damageFlash > 0 ? "#fca5a5" : "#22d3ee";
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(-r * 0.36 + vx, -r * 0.62 + vy, r * 0.72, r * 0.32, 4);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Headlamp beacon
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(0, -r * 0.94, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
