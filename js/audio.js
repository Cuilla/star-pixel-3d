'use strict';

class RetroAudio {
  constructor() {
    this.ctx = null;
    this.boostGain = null;
    this.boostOsc = null;
    this.coinStreak = 0;
    this.lastCoinTime = 0;
    this.hyperTimeoutId = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.boostOsc = this.ctx.createOscillator();
      this.boostGain = this.ctx.createGain();
      this.boostOsc.type = 'sawtooth';
      this.boostOsc.frequency.value = 55;
      this.boostGain.gain.value = 0;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;

      this.boostOsc.connect(filter);
      filter.connect(this.boostGain);
      this.boostGain.connect(this.ctx.destination);
      this.boostOsc.start();
    } catch (e) {}
  }

  setBoost(active) {
    if (!this.ctx || !this.boostGain) return;
    const target = (active && soundEnabled && gameState === 'PLAYING') ? 0.08 : 0;
    this.boostGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    this.boostOsc.frequency.setTargetAtTime(active ? 86 : 52, this.ctx.currentTime, 0.1);
  }

  playLaser(lvl = 1, isAlly = false) {
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isAlly ? 'triangle' : (lvl >= 3 ? 'sawtooth' : 'square');
    osc.frequency.setValueAtTime(isAlly ? 920 : (720 + lvl * 75), now);
    osc.frequency.exponentialRampToValueAtTime(isAlly ? 280 : 140, now + 0.1);
    gain.gain.setValueAtTime(isAlly ? 0.032 : 0.072, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playMissile(isEnemy = false) {
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isEnemy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isEnemy ? 260 : 170, now);
    osc.frequency.exponentialRampToValueAtTime(isEnemy ? 95 : 740, now + 0.25);
    gain.gain.setValueAtTime(isEnemy ? 0.09 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playWarning() {
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    [980, 740].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      gain.gain.setValueAtTime(0.05, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.06);
    });
  }

  playExplosion(big = false) {
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = big ? 0.55 : 0.25;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 520 : 880, now);
    filter.frequency.exponentialRampToValueAtTime(70, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.22 : 0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playHit(isShield = true) {
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isShield ? 'sine' : 'sawtooth';
    osc.frequency.setValueAtTime(isShield ? 420 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(isShield ? 160 : 45, now + 0.14);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playCoin() {
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCoinTime < 0.75) this.coinStreak = Math.min(8, this.coinStreak + 1);
    else this.coinStreak = 0;
    this.lastCoinTime = now;

    const baseFreq = 660 + this.coinStreak * 60;
    [baseFreq, baseFreq * 1.33].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(0.07, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.09);
    });
  }

  playDock() {
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    [262, 330, 392, 523].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      gain.gain.setValueAtTime(0.1, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.18);
    });
  }

  playUpgrade() {
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 554, 659, 880].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      gain.gain.setValueAtTime(0.075, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.12);
    });
  }

  cancelHyperjump() {
    if (this.hyperTimeoutId !== null) {
      clearTimeout(this.hyperTimeoutId);
      this.hyperTimeoutId = null;
    }
  }

  playHyperjump() {
    this.cancelHyperjump();
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, now);
    osc.frequency.exponentialRampToValueAtTime(1100, now + 1.9);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 1.8);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 2.35);

    this.hyperTimeoutId = setTimeout(() => {
      this.hyperTimeoutId = null;
      if (gameState === 'HYPERJUMP') this.playExplosion(true);
    }, 1750);
  }

  playWaveClear() {
    if (!soundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    [392, 523, 659, 784, 1046].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      gain.gain.setValueAtTime(0.11, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.22);
    });
  }
}

const audio = new RetroAudio();
