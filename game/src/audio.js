// Shard Salvage — sound, synthesized live with WebAudio.
// No audio files: every effect is an oscillator or a burst of filtered noise,
// built when it is needed and thrown away after it plays.

function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  }

  // A short tone that slides from one pitch to another.
  function tone(freqFrom, freqTo, dur, type, vol, delay) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freqFrom), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // A burst of noise through a low-pass filter — the explosion's body.
  function noiseBurst(dur, vol, cutoff) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff || 900;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // A caught shard: a bright blip that climbs with the combo, so a hot
    // streak literally sounds higher.
    catchShard(combo) {
      const step = Math.min(combo, 12);
      const base = 520 * Math.pow(1.0595, step);
      tone(base, base * 1.6, 0.12, 'triangle', 0.32);
      tone(base * 2, base * 2.4, 0.08, 'sine', 0.12, 0.02);
    },
    nearMiss() {
      tone(1180, 1760, 0.14, 'sine', 0.22);
      tone(1760, 2350, 0.12, 'sine', 0.14, 0.06);
    },
    mineHit() {
      noiseBurst(0.5, 0.5, 700);
      tone(220, 42, 0.45, 'sawtooth', 0.3);
    },
    dash() {
      noiseBurst(0.16, 0.22, 2600);
      tone(300, 900, 0.14, 'sine', 0.14);
    },
    waveClear(wave) {
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.22, i * 0.07));
      void wave;
    },
    waveStart() {
      tone(392, 392, 0.1, 'triangle', 0.18);
      tone(523, 523, 0.12, 'triangle', 0.18, 0.09);
    },
    gameOver() {
      const notes = [392, 330, 262, 196];
      notes.forEach((f, i) => tone(f, f * 0.94, 0.28, 'triangle', 0.24, i * 0.16));
      noiseBurst(0.7, 0.18, 500);
    },
    start() {
      tone(262, 523, 0.18, 'triangle', 0.22);
      tone(523, 784, 0.18, 'triangle', 0.2, 0.1);
    },
  };
}
