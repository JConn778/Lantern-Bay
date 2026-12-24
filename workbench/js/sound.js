// The bench's sounds, all made here with oscillators and filtered noise: nothing is
// sampled. Off until the visitor turns it on.
export function createSound() {
  let ctx = null, master = null, hum = null, noiseBuf = null, on = false, slide = null;

  function start() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // the room tone: two low voices a hair apart, breathing slowly
    hum = ctx.createGain(); hum.gain.value = 0.05; hum.connect(master);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.connect(hum);
    for (const f of [55, 55.4, 110.3]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); }
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 60; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    const air = ctx.createBufferSource(); air.buffer = noiseBuf; air.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.6;
    const ag = ctx.createGain(); ag.gain.value = 0.006; air.connect(bp); bp.connect(ag); ag.connect(master); air.start();

    // a hologram sliding over glass: noise whose brightness follows its speed
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 900; sf.Q.value = 1.4;
    const sg = ctx.createGain(); sg.gain.value = 0; s.connect(sf); sf.connect(sg); sg.connect(master); s.start();
    slide = { f: sf, g: sg };
  }

  function tone(type, f0, f1, dur, vol, delay = 0) {
    if (!on) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(f0, f1, dur, vol, q = 1.2, delay = 0) {
    if (!on) return;
    const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  // A few bars of nothing in particular, loud: fifths through a clipped amp and a kick.
  // Written for the bench; it is not anybody's song.
  function riff() {
    if (!on) return;
    const t0 = ctx.currentTime + 0.05, drive = ctx.createWaveShaper(), out = ctx.createGain(), lp = ctx.createBiquadFilter();
    const curve = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 9); }
    drive.curve = curve; lp.type = 'lowpass'; lp.frequency.value = 3200; out.gain.value = 0.11;
    drive.connect(lp); lp.connect(out); out.connect(master);
    const hit = (f, at, len) => {
      for (const k of [1, 1.498, 2]) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f * k * (1 + (Math.random() - 0.5) * 0.004);
        g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(0.5, t0 + at + 0.012); g.gain.setValueAtTime(0.5, t0 + at + len * 0.7); g.gain.linearRampToValueAtTime(0, t0 + at + len);
        o.connect(g); g.connect(drive); o.start(t0 + at); o.stop(t0 + at + len + 0.05);
      }
    };
    const G = 98, B = 0.34;
    [[G, 0, 0.3], [G, B * 1.5, 0.14], [G * 1.189, B * 2, 0.3], [G * 1.335, B * 3, 0.3], [G, B * 4, 0.3], [G, B * 5.5, 0.14], [G * 0.891, B * 6, 0.3], [G, B * 7, 1.3]].forEach(h => hit(...h));
    for (let i = 0; i < 8; i++) { tone('sine', 150, 42, 0.16, 0.5, 0.05 + i * B); if (i % 2) noise(1800, 900, 0.12, 0.12, 0.8, 0.05 + i * B); }
  }

  const play = {
    hover: () => tone('sine', 2100, 2500, 0.05, 0.035),
    grab: () => { tone('triangle', 420, 900, 0.09, 0.09); tone('sine', 1800, 2600, 0.06, 0.04, 0.02); },
    drop: () => tone('triangle', 520, 260, 0.12, 0.08),
    open: () => { [660, 880, 1320, 1760].forEach((f, i) => tone('sine', f, f * 1.01, 0.5, 0.05, i * 0.07)); noise(600, 5000, 0.7, 0.05); },
    close: () => { tone('sine', 1320, 660, 0.25, 0.05); noise(4000, 500, 0.4, 0.035); },
    apart: () => { noise(300, 6000, 0.55, 0.07, 0.8); for (let i = 0; i < 6; i++) tone('square', 1400 + i * 260, 1500 + i * 260, 0.03, 0.02, i * 0.045); },
    together: () => { noise(5000, 300, 0.45, 0.06, 0.8); tone('sine', 880, 440, 0.2, 0.05, 0.3); },
    bin: () => { noise(3000, 180, 0.7, 0.12, 0.7); tone('sawtooth', 500, 60, 0.6, 0.05); for (let i = 0; i < 8; i++) tone('square', 2400 - i * 240, 2000 - i * 240, 0.025, 0.018, 0.05 + i * 0.05); },
    back: () => { noise(200, 4000, 0.9, 0.06, 0.9); [440, 660, 990].forEach((f, i) => tone('sine', f, f, 0.35, 0.045, 0.3 + i * 0.1)); },
    build: () => noise(400, 3200, 1.2, 0.035, 1.5),
    launch: () => { tone('sine', 880, 880, 0.12, 0.08); tone('sine', 1320, 1320, 0.3, 0.08, 0.11); },
    panel: () => tone('sine', 1500, 1900, 0.07, 0.04),
    tick: () => tone('square', 3000, 3000, 0.012, 0.012),
    // the stereo: a lid, a motor, a record the bench has no use for, and one it does
    clunk: () => { noise(900, 200, 0.07, 0.16, 0.7); tone('square', 140, 70, 0.06, 0.08); },
    whirr: () => { tone('sawtooth', 60, 420, 1.1, 0.025); noise(1800, 5200, 1.1, 0.02, 2); },
    wrong: () => { tone('square', 196, 185, 0.16, 0.05); tone('square', 147, 139, 0.3, 0.05, 0.18); },
    riff: () => riff(),
    power: () => { tone('sawtooth', 40, 220, 1.6, 0.07); noise(200, 6000, 1.8, 0.06, 0.7); [330, 495, 660, 990].forEach((f, i) => tone('sine', f, f, 0.9, 0.04, 0.5 + i * 0.16)); },
    down: () => { tone('sawtooth', 220, 30, 1.2, 0.07); noise(5000, 150, 1.1, 0.05, 0.7); },
  };

  return {
    get on() { return on; },
    set(v) {
      if (v) start();
      on = v;
      if (ctx) { if (v) ctx.resume(); master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(v ? 0.9 : 0, ctx.currentTime + 0.4); }
    },
    play(name) { if (on && play[name]) play[name](); },
    slide(speed) { // call every frame with the fastest moving hologram's speed
      if (!on || !slide) return;
      const k = Math.min(1, speed / 9);
      slide.g.gain.setTargetAtTime(k * 0.09, ctx.currentTime, 0.05);
      slide.f.frequency.setTargetAtTime(500 + k * 2600, ctx.currentTime, 0.05);
    },
  };
}

// The spoken assistant: the browser's own speech voice, with the bench's own words.
export function createVoice() {
  const ok = 'speechSynthesis' in window;
  let on = false, voice = null;
  const choose = () => {
    const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    voice = vs.find(v => /Daniel|Google UK English Male|Arthur|Oliver|Ryan/i.test(v.name)) || vs.find(v => /en-GB/i.test(v.lang)) || vs[0] || null;
  };
  if (ok) { choose(); speechSynthesis.addEventListener?.('voiceschanged', choose); }
  return {
    ok,
    get on() { return on; },
    set(v) { on = v && ok; if (!on && ok) speechSynthesis.cancel(); },
    say(text) {
      if (!on) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.rate = 1.04; u.pitch = 0.92; u.volume = 0.9;
      speechSynthesis.speak(u);
    },
  };
}
