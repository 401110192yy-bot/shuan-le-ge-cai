(function (global) {
  const ns = (global.HotpotGame = global.HotpotGame || {});

  class AudioFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.vibrationEnabled = true;
      this.noiseBuffer = null;
    }

    getNoiseBuffer(ctx) {
      if (!this.noiseBuffer) {
        const len = Math.floor(ctx.sampleRate * 0.35);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      return this.noiseBuffer;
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
      this.vibrate([18, 22, 12]);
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

    playPlateShatter() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const noiseBuf = this.getNoiseBuffer(ctx);

      // Layer 1: 清脆陶瓷断裂噪声瞬态（带通 3400Hz + 高通 4900Hz）
      const crack1 = ctx.createBufferSource();
      crack1.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(3400, now);
      bp.Q.setValueAtTime(1.3, now);
      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(0.24, now + 0.003);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);
      crack1.connect(bp);
      bp.connect(g1);
      g1.connect(ctx.destination);
      crack1.start(now);
      crack1.stop(now + 0.06);

      const crack2 = ctx.createBufferSource();
      crack2.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(4900, now);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.linearRampToValueAtTime(0.16, now + 0.002);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      crack2.connect(hp);
      hp.connect(g2);
      g2.connect(ctx.destination);
      crack2.start(now);
      crack2.stop(now + 0.045);

      // Layer 2: 空心瓷盘断裂闷脆声 + 高频共鸣
      this.playTone({ freq: 460, endFreq: 145, duration: 0.055, type: "triangle", gain: 0.14 });
      this.playTone({ freq: 1380, duration: 0.065, type: "sine", gain: 0.075 });

      // Layer 3: 8 次错落瓷片叮当散落声
      const baseDelays = [0.016, 0.034, 0.056, 0.08, 0.106, 0.135, 0.165, 0.198];
      for (let i = 0; i < baseDelays.length; i++) {
        const delay = baseDelays[i] + Math.random() * 0.009;
        const f = 2200 + Math.random() * 3400;
        const dur = 0.048 + Math.random() * 0.052;
        const peak = 0.075 - (i / (baseDelays.length - 1)) * (0.075 - 0.022);
        this.playTone({ freq: f, duration: dur, type: "sine", gain: peak, delay });
        this.playTone({ freq: f * 1.47, duration: dur * 0.72, type: "sine", gain: peak * 0.45, delay });
      }
    }

    playPlateClear() {
      this.playPlateShatter();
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
