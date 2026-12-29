// Procedural WebAudio sound: granite rumble, stone clicks, brush scrub, the ledger
// stamp and end scoring. No audio assets — everything is synthesised, and nothing
// plays until the first user gesture unlocks the context. M mutes.

export function createAudio() {
  let ctx = null;
  let master = null;
  let rumbleGain = null;
  let muted = false;

  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    startStoneRumble();
    return true;
  }

  // A looping filtered-noise bed whose gain follows the running stone's speed.
  function startStoneRumble() {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03; // brown-ish
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0;
    source.connect(filter).connect(rumbleGain).connect(master);
    source.start();
  }

  function setRumble(speedRatio, sweeping) {
    if (!ctx || !rumbleGain) return;
    const target = Math.min(0.5, speedRatio * 0.5) + (sweeping ? 0.05 : 0);
    rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  }

  function tone(freq, duration, type, gainValue, slideTo = null, delay = 0) {
    if (!ensureContext()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function noiseBurst(duration, filterFreq, gainValue, type = 'bandpass') {
    if (!ensureContext()) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    source.connect(filter).connect(gain).connect(master);
    source.start();
  }

  return {
    unlock: ensureContext,
    setRumble,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    stoneClick(strength) {
      noiseBurst(0.07, 2400 + strength * 1600, 0.12 + strength * 0.3);
      tone(1900 + strength * 900, 0.06, 'sine', 0.05 + strength * 0.1);
    },
    release() { noiseBurst(0.18, 700, 0.08, 'lowpass'); },
    chalkMark() { noiseBurst(0.12, 3200, 0.05, 'highpass'); },
    ledgerStamp() {
      tone(140, 0.16, 'sine', 0.32, 70);
      noiseBurst(0.1, 900, 0.16, 'lowpass');
      tone(880, 0.22, 'triangle', 0.1, null, 0.05);
    },
    steadyHand() { [660, 880, 1100].forEach((f, i) => tone(f, 0.24, 'triangle', 0.1, null, i * 0.09)); },
    endScored(points) {
      const base = points > 0 ? 523 : 392;
      [0, 4, 7].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.34, 'triangle', 0.12, null, i * 0.11));
    },
    violation() { tone(220, 0.28, 'square', 0.06, 174); },
    uiClick() { tone(740, 0.06, 'triangle', 0.06); },
  };
}
