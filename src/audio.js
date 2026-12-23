(function (global) {
  const ns = (global.HotpotGame = global.HotpotGame || {});

  class AudioFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.vibrationEnabled = true;
    }

    vibrate(pattern) {
      if (!this.vibrationEnabled) return;
      try {
        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          navigator.vibrate(pattern);
        }
      } catch (_) {}
    }

    vibrateTap() {
      this.vibrate(14);
    }

    vibratePlate() {
      this.vibrate(22);
    }

    vibrateCombo() {
      this.vibrate([16, 32, 26]);
    }

    vibrateWarn() {
      this.vibrate([28, 42, 28]);
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playTone({ freq, endFreq, duration = 0.14, type = "sine", gain = 0.12, delay = 0 }) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    }

    playSplash() {
      this.playTone({ freq: 520, endFreq: 860, duration: 0.1, type: "sine", gain: 0.1 });
      this.playTone({ freq: 310, endFreq: 600, duration: 0.12, type: "triangle", gain: 0.07, delay: 0.04 });
    }

    playStandby() {
      this.playTone({ freq: 360, endFreq: 240, duration: 0.09, type: "triangle", gain: 0.09 });
    }

    playPotComplete(combo = 1) {
      const mult = Math.pow(1.045, Math.min(10, Math.max(0, combo - 1)));
      this.playTone({ freq: 523.25 * mult, duration: 0.14, type: "triangle", gain: 0.12, delay: 0 });
      this.playTone({ freq: 659.25 * mult, duration: 0.14, type: "triangle", gain: 0.12, delay: 0.07 });
      this.playTone({ freq: 783.99 * mult, duration: 0.22, type: "sine", gain: 0.13, delay: 0.14 });
    }

    playPlateClear() {
      this.playTone({ freq: 680, endFreq: 1180, duration: 0.11, type: "sine", gain: 0.08 });
    }

    playWarning() {
      this.playTone({ freq: 280, endFreq: 220, duration: 0.16, type: "sawtooth", gain: 0.06, delay: 0 });
      this.playTone({ freq: 260, endFreq: 190, duration: 0.2, type: "sawtooth", gain: 0.06, delay: 0.18 });
    }

    playPowerup() {
      this.playTone({ freq: 440, endFreq: 880, duration: 0.16, type: "triangle", gain: 0.1 });
      this.playTone({ freq: 660, endFreq: 1046.5, duration: 0.2, type: "sine", gain: 0.09, delay: 0.08 });
    }

    playUnlock() {
      this.playTone({ freq: 587.33, duration: 0.12, type: "triangle", gain: 0.1 });
      this.playTone({ freq: 880, duration: 0.2, type: "sine", gain: 0.11, delay: 0.08 });
    }

    playWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this.playTone({ freq: f, duration: 0.24, type: "triangle", gain: 0.13, delay: i * 0.09 });
      });
    }

    playLose() {
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((f, i) => {
        this.playTone({ freq: f, duration: 0.22, type: "sawtooth", gain: 0.07, delay: i * 0.11 });
      });
    }
  }

  ns.AudioFX = AudioFX;
})(window);
