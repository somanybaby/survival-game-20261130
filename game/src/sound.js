// Emberwild sound: tiny WebAudio synth, no audio files. Every effect is
// a few oscillators; the fire crackle is filtered noise. M toggles mute.
export function createSound() {
  let ctx = null;
  let muted = false;
  let fireNodes = null;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type ?? 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol ?? 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  }

  function noise(dur, vol, freq) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq ?? 900;
    const g = c.createGain();
    g.gain.value = vol ?? 0.15;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  return {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (muted && fireNodes) {
        try { fireNodes.src.stop(); } catch { /* already stopped */ }
        fireNodes = null;
      }
      return muted;
    },
    unlock() { ac(); },
    chop() { noise(0.08, 0.22, 1400); tone(180, 0.07, 'triangle', 0.14, 90); },
    pickup() { tone(660, 0.09, 'sine', 0.12, 990); },
    eat() { tone(420, 0.12, 'sine', 0.12, 300); tone(560, 0.1, 'sine', 0.08, 700); },
    hurt() { tone(220, 0.18, 'sawtooth', 0.14, 110); noise(0.12, 0.12, 500); },
    wolfDown() { tone(320, 0.25, 'square', 0.08, 60); },
    build() { tone(300, 0.08, 'triangle', 0.12); tone(380, 0.1, 'triangle', 0.12); },
    growl() { tone(90, 0.5, 'sawtooth', 0.07, 70); },
    dawn() { tone(523, 0.3, 'sine', 0.1); tone(784, 0.4, 'sine', 0.08); },
    dusk() { tone(392, 0.35, 'sine', 0.1, 262); },
    startFire() {
      if (muted) return;
      const c = ac();
      if (!c || fireNodes) return;
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 420;
      f.Q.value = 0.6;
      const g = c.createGain();
      g.gain.value = 0.045;
      src.connect(f).connect(g).connect(c.destination);
      src.start();
      fireNodes = { src };
    },
  };
}
