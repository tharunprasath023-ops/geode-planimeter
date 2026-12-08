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

}
