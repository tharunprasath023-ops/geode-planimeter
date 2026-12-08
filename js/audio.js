// Procedural Web Audio API sound effects & ambient crystal drone

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.volume = 0.7;
    this.ambientNodes = null;
    this.masterGain = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      if (this.musicEnabled) {
        this.startAmbient();
      }
    } catch {
      this.ctx = null;
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (!this.ctx) return;
    if (this.musicEnabled) {
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
  }

  toggleMuteAll() {
    const anyOn = this.sfxEnabled || this.musicEnabled;
    this.sfxEnabled = !anyOn;
    this.musicEnabled = !anyOn;
    if (this.musicEnabled) {
      this.init();
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
    return this.sfxEnabled;
  }

  startAmbient() {
    if (!this.ctx || !this.masterGain || this.ambientNodes || !this.musicEnabled) return;
    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const ambGain = this.ctx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(73.42, now); // D2
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(110.0, now); // A2

      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.18, now);
      lfoGain.gain.setValueAtTime(0.018, now);

      ambGain.gain.setValueAtTime(0.045, now);

      lfo.connect(lfoGain);
      lfoGain.connect(ambGain.gain);

      osc1.connect(ambGain);
      osc2.connect(ambGain);
      ambGain.connect(this.masterGain);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);

      this.ambientNodes = { osc1, osc2, lfo, ambGain };
    } catch {
      // Ignore audio errors
    }
  }

  stopAmbient() {
    if (!this.ambientNodes) return;
    try {
      this.ambientNodes.osc1.stop();
      this.ambientNodes.osc2.stop();
      this.ambientNodes.lfo.stop();
      this.ambientNodes.ambGain.disconnect();
    } catch {
      // Ignore
    }
    this.ambientNodes = null;
  }

  playTone(freq, duration = 0.1, type = "sine", gainAmt = 0.18, slideTo = null) {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainAmt, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep(isTracing = false) {
    if (isTracing) {
      this.playTone(540, 0.055, "triangle", 0.09, 680);
    } else {
      this.playTone(210, 0.045, "sine", 0.06, 175);
    }
  }

  playTraceStart() {
    this.playTone(420, 0.12, "sine", 0.14, 720);
    setTimeout(() => this.playTone(760, 0.14, "triangle", 0.1, 980), 55);
  }

  playTraceCancel() {
    this.playTone(360, 0.12, "sawtooth", 0.09, 200);
  }

  playCapture(cellCount = 5) {
    const base = Math.min(800, 380 + cellCount * 6);
    this.playTone(base, 0.14, "triangle", 0.18, base * 1.25);
    setTimeout(() => this.playTone(base * 1.25, 0.18, "sine", 0.16, base * 1.5), 70);
    setTimeout(() => this.playTone(base * 1.5, 0.24, "sine", 0.14), 145);
  }

  playEnergyTransfer() {
    this.playTone(620, 0.06, "sine", 0.05, 740);
  }

  playResonancePulse() {
    this.playTone(155, 0.25, "sawtooth", 0.07, 110);
  }

  playDetected() {
    this.playTone(220, 0.18, "sawtooth", 0.22, 110);
    setTimeout(() => this.playTone(165, 0.28, "square", 0.16, 92), 110);
  }

  playClick() {
    this.playTone(520, 0.05, "sine", 0.1, 640);
  }

  playLevelComplete() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.26, "triangle", 0.18), idx * 95);
    });
  }

  playGameOver() {
    const notes = [330, 293.66, 246.94, 174.61];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.28, "sawtooth", 0.14), idx * 130);
    });
  }
}
