// Senja Voyager — tiny synthesized sound effects (WebAudio, no audio files).
// Everything is generated with oscillators, so the game ships no assets.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.thrustGain = null;
    this.thrustOsc = null;
  }

  // Must be called from a user gesture at least once.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      // A low looped sawtooth under the thrust; its gain follows the engine.
      this.thrustOsc = this.ctx.createOscillator();
      this.thrustOsc.type = 'sawtooth';
      this.thrustOsc.frequency.value = 52;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      this.thrustGain = this.ctx.createGain();
      this.thrustGain.gain.value = 0;
      this.thrustOsc.connect(filter);
      filter.connect(this.thrustGain);
      this.thrustGain.connect(this.ctx.destination);
      this.thrustOsc.start();
    } catch {
      this.ctx = null;
    }
  }

  setThrust(on) {
    if (!this.ctx || !this.thrustGain) return;
    const target = on && !this.muted ? 0.05 : 0;
    this.thrustGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  pickup() {
    this.tone(660, 0.12, 'sine', 0.12);
    setTimeout(() => this.tone(990, 0.16, 'sine', 0.1), 70);
  }

  scanTick() {
    this.tone(1180, 0.07, 'sine', 0.06);
  }

  scanDone() {
    [523, 659, 784].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.12), i * 90),
    );
  }

  discovery() {
    [392, 523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.3, 'triangle', 0.11), i * 110),
    );
  }

  thud() {
    this.tone(90, 0.25, 'square', 0.14, 45);
  }

  alarm() {
    this.tone(220, 0.3, 'square', 0.08, 180);
  }

  win() {
    [523, 659, 784, 1046, 1318].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.45, 'triangle', 0.12), i * 140),
    );
  }

  toggleMute() {
    this.muted = !this.muted;
    this.setThrust(false);
    return this.muted;
  }
}
