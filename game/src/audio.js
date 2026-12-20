// Small WebAudio layer: rotor wash, winch whine, hook clunk, deck bell.
// Everything is synthesized; no samples, no network. Starts on first input
// so the page stays silent (and error-free) in headless screenshot runs.

export class RescueAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rotorGain = null;
    this.winchOsc = null;
    this.winchGain = null;
  }

  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      const ctx = this.ctx;
      // Rotor wash: looped filtered noise, gain follows collective.
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      this.rotorGain = ctx.createGain();
      this.rotorGain.gain.value = 0;
      src.connect(filter).connect(this.rotorGain).connect(ctx.destination);
      src.start();
      // Winch motor: a soft triangle whine while the cable moves.
      this.winchOsc = ctx.createOscillator();
      this.winchOsc.type = 'triangle';
      this.winchOsc.frequency.value = 310;
      this.winchGain = ctx.createGain();
      this.winchGain.gain.value = 0;
      this.winchOsc.connect(this.winchGain).connect(ctx.destination);
      this.winchOsc.start();
    } catch {
      this.ctx = null;
    }
  }

  update(collective, reelRate) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const base = this.muted ? 0 : 0.05 + collective * 0.16;
    this.rotorGain.gain.setTargetAtTime(base, t, 0.12);
    this.winchGain.gain.setTargetAtTime(this.muted || reelRate === 0 ? 0 : 0.028, t, 0.06);
    this.winchOsc.frequency.setTargetAtTime(reelRate > 0 ? 260 : 380, t, 0.06);
  }

  blip(freq, dur = 0.14, gain = 0.09) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  hook() { this.blip(190, 0.18, 0.14); this.blip(1240, 0.09, 0.05); }
  release() { this.blip(880, 0.16, 0.08); }
  bell() { this.blip(1560, 0.5, 0.07); setTimeout(() => this.blip(1560, 0.5, 0.07), 240); }
  alarm() { this.blip(660, 0.12, 0.08); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
