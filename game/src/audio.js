// Synthesised sound: a puttering engine whose pitch follows the throttle,
// wind that rises with airspeed, a chime for a threaded ring, a thud for
// cargo, and a stall horn. No audio files, everything is oscillators.

export function makeAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function start() {
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { return; }
    engine = ctx.createOscillator();
    engine.type = "sawtooth";
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 700;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();
  }

  function update(plane) {
    if (!ctx || muted) return;
    engine.frequency.value = 52 + plane.throttle * 74;
    engineGain.gain.value = 0.028 + plane.throttle * 0.05;
    windGain.gain.value = Math.min(0.09, plane.speed / 1400);
  }

  function tone(freq, seconds, type = "sine", volume = 0.12, delay = 0) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const at = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + seconds);
  }

  return {
    start,
    update,
    ringChime() { tone(880, 0.35); tone(1318, 0.5, "sine", 0.1, 0.09); },
    cargoThud() { tone(96, 0.4, "triangle", 0.2); },
    stallHorn() { tone(392, 0.22, "square", 0.05); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, "triangle", 0.12, i * 0.14)); },
    crash() { tone(64, 0.9, "sawtooth", 0.2); tone(48, 1.2, "triangle", 0.18, 0.1); },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
      return muted;
    },
  };
}
