// Dual competing output chutes & crystal energy distribution system

export class ResourceSystem {
  constructor(levelConfig) {
    this.reset(levelConfig);
  }

  reset(levelConfig) {
    this.chutesActive = Boolean(levelConfig.chutesActive);
    this.blueTarget = levelConfig.blueTarget || 100;
    this.purpleTarget = levelConfig.purpleTarget || 100;

    this.availableEnergy = 0;
    this.totalGenerated = 0;
    this.blueEnergy = 0;
    this.purpleEnergy = 0;

    // Split ratio (0..100% toward Blue, remainder toward Purple)
    this.blueShare = 50;
    this.purpleShare = 50;

    // Animated flow packets for canvas pipes
    this.blueFlowIntensity = 0;
    this.purpleFlowIntensity = 0;
    this.trickleTimer = 0;
  }

  setBlueShare(percent) {
    const clamped = Math.max(0, Math.min(100, Math.round(percent / 5) * 5));
    this.blueShare = clamped;
    this.purpleShare = 100 - clamped;
  }

  shiftBlueShare(delta) {
    this.setBlueShare(this.blueShare + delta);
  }

  addCapturedEnergy(capturedCount, specialsCaptured) {
    const base = capturedCount * 10 + specialsCaptured * 35;
    this.availableEnergy += base;
    this.totalGenerated += base;
    return base;
  }

  update(dt, capturedPercent) {
    if (!this.chutesActive) {
      // Level 1 calibration mode: gently mirror available energy into display tanks
      if (this.availableEnergy > 0) {
        const drain = Math.min(this.availableEnergy, dt * 45);
        this.availableEnergy -= drain;
        this.blueEnergy += drain * 0.5;
        this.purpleEnergy += drain * 0.5;
        this.blueFlowIntensity = 1;
        this.purpleFlowIntensity = 1;
      } else {
        this.blueFlowIntensity = Math.max(0, this.blueFlowIntensity - dt * 2.5);
        this.purpleFlowIntensity = Math.max(0, this.purpleFlowIntensity - dt * 2.5);
      }
      return;
    }

    // Gentle ambient trickle from captured territory so players can never soft-lock
    if (capturedPercent > 0) {
      this.trickleTimer += dt;
      if (this.trickleTimer >= 1.0) {
        this.trickleTimer -= 1.0;
        const trickle = Math.max(1, Math.round(capturedPercent * 0.08));
        this.availableEnergy += trickle;
        this.totalGenerated += trickle;
      }
    }

    if (this.availableEnergy > 0.05) {
      const flowRate = Math.max(75, (this.blueTarget + this.purpleTarget) * 0.22); // energy/sec
      const amount = Math.min(this.availableEnergy, dt * flowRate);
      this.availableEnergy -= amount;

      const toBlue = amount * (this.blueShare / 100);
      const toPurple = amount * (this.purpleShare / 100);

      // Soft cap at 130% target so excess overflows noticeably without infinite numbers
      this.blueEnergy = Math.min(this.blueTarget * 1.3, this.blueEnergy + toBlue);
      this.purpleEnergy = Math.min(this.purpleTarget * 1.3, this.purpleEnergy + toPurple);

      this.blueFlowIntensity = this.blueShare / 100;
      this.purpleFlowIntensity = this.purpleShare / 100;
    } else {
      this.availableEnergy = 0;
      this.blueFlowIntensity = Math.max(0, this.blueFlowIntensity - dt * 3);
      this.purpleFlowIntensity = Math.max(0, this.purpleFlowIntensity - dt * 3);
    }
  }

  getBluePercent() {
    if (!this.chutesActive) return Math.min(100, Math.round((this.blueEnergy / 60) * 100));
    return Math.round((this.blueEnergy / Math.max(1, this.blueTarget)) * 100);
  }

  getPurplePercent() {
    if (!this.chutesActive) return Math.min(100, Math.round((this.purpleEnergy / 60) * 100));
    return Math.round((this.purpleEnergy / Math.max(1, this.purpleTarget)) * 100);
  }

  getBalanceStatus() {
    if (!this.chutesActive) {
      return { label: "CALIBRATING", cls: "balance-ok", balanced: true };
    }

    const bPct = this.getBluePercent();
    const pPct = this.getPurplePercent();

    if (bPct > 115 && pPct < 100) {
      return { label: "BLUE OVERLOAD", cls: "balance-overload", balanced: false };
    }
    if (pPct > 115 && bPct < 100) {
      return { label: "PURPLE OVERLOAD", cls: "balance-overload", balanced: false };
    }
    if (Math.abs(bPct - pPct) > 35 || Math.abs(this.blueShare - 50) > 30) {
      return { label: "SKEWED FLOW", cls: "balance-skew", balanced: false };
    }
    return { label: "BALANCED", cls: "balance-ok", balanced: true };
  }

  areTargetsMet() {
    if (!this.chutesActive) return true;
    return this.blueEnergy >= this.blueTarget && this.purpleEnergy >= this.purpleTarget;
  }

  isPerfectlyBalanced() {
    if (!this.chutesActive) return true;
    const diff = Math.abs(this.getBluePercent() - this.getPurplePercent());
    return this.areTargetsMet() && diff <= 20;
  }
}
