// audio.js — synthesised WebAudio sounds only. No audio files,
// no network. Every sound is a few oscillators / filtered noise.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    const c = ac(); if (!c || muted) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  function noise(dur, vol, filterFreq) {
    const c = ac(); if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = c.createGain();
    g.gain.value = vol || 0.15;
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start();
  }
  return {
    play(name) {
      if (muted) return;
      if (name === 'cast') { noise(0.25, 0.1, 2400); tone(300, 0.18, 'sine', 0.06, 520); }
      else if (name === 'splash') { noise(0.4, 0.18, 900); }
      else if (name === 'bite') { tone(880, 0.12, 'square', 0.08); setTimeout(() => tone(880, 0.12, 'square', 0.08), 130); }
      else if (name === 'hook') { tone(220, 0.15, 'sawtooth', 0.1, 440); }
      else if (name === 'catch') { tone(523, 0.14, 'sine', 0.12); setTimeout(() => tone(659, 0.14, 'sine', 0.12), 120); setTimeout(() => tone(784, 0.3, 'sine', 0.12), 240); }
      else if (name === 'snap') { noise(0.2, 0.2, 3200); tone(180, 0.25, 'sawtooth', 0.1, 60); }
      else if (name === 'buy') { tone(660, 0.1, 'sine', 0.1); setTimeout(() => tone(990, 0.18, 'sine', 0.1), 100); }
      else if (name === 'click') { tone(700, 0.05, 'square', 0.05); }
    },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
  };
}
