// The bench's own sounds, all made here with oscillators and filtered noise: clicks,
// slides and the room's hum. There is no music in here; the only music is the record.
// Off until the visitor turns it on.
export function createSound() {
  let ctx = null, master = null, amb = null, noiseBuf = null, on = false, slide = null, ambLevel = 1, musicGain = null, musicLevel = 1;

  function start() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // the table's own noise: everything below goes through one fader, so it can step back for the record and come up after
    amb = ctx.createGain(); amb.gain.value = ambLevel; amb.connect(master);
    // two low voices a hair apart, breathing slowly
    const hum = ctx.createGain(); hum.gain.value = 0.05; hum.connect(amb);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.connect(hum);
    for (const f of [55, 55.4, 110.3]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); }
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 60; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    const air = ctx.createBufferSource(); air.buffer = noiseBuf; air.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.6;
    const ag = ctx.createGain(); ag.gain.value = 0.006; air.connect(bp); bp.connect(ag); ag.connect(amb); air.start();
    // and the projector itself: a thin steady tone with a slow shimmer, only heard once the table's noise is turned up
    const coil = ctx.createGain(); coil.gain.value = 0.0035; coil.connect(amb);
    for (const f of [220.4, 330.9, 441.7]) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(coil); o.start(); }
    const sh = ctx.createOscillator(), shg = ctx.createGain(); sh.frequency.value = 0.37; shg.gain.value = 0.0015; sh.connect(shg); shg.connect(coil.gain); sh.start();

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
    seat: () => { tone('square', 1900, 900, 0.018, 0.05); noise(2600, 1400, 0.035, 0.09, 1.2); },      // a disc pressed home on the spindle
    // the wallet: a plastic page going over, and a disc drawn out of its sleeve
    flip: () => { noise(900, 4200, 0.3, 0.05, 0.7); noise(3200, 1400, 0.12, 0.04, 1.1, 0.26); },
    slip: () => noise(2400, 6200, 0.22, 0.05, 1.6),
    down: () => { tone('sawtooth', 220, 30, 1.2, 0.07); noise(5000, 150, 1.1, 0.05, 0.7); },
  };

  return {
    get on() { return on; },
    set(v) {
      if (v) start();
      on = v;
      if (ctx) { if (v) ctx.resume(); master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(v ? 0.9 : 0, ctx.currentTime + 0.4); }
    },
    prime() { start(); ctx.resume(); },   // from a tap, so the sound can come on later without one
    play(name) { if (on && play[name]) play[name](); },
    // how loud the table's own noise is, against its usual 1: down for the record's opening, up once the record steps back
    ambience(v, secs = 0.5) { ambLevel = v; if (amb) amb.gain.setTargetAtTime(v, ctx.currentTime, Math.max(0.01, secs / 3)); },
    // The record goes through here when it can, so its level can be set on every device (a phone ignores a player's own volume).
    wire(el) {
      if (musicGain) return true;
      if (!ctx || ctx.state !== 'running') return false;
      try { const src = ctx.createMediaElementSource(el); musicGain = ctx.createGain(); musicGain.gain.value = musicLevel; src.connect(musicGain); musicGain.connect(ctx.destination); } catch { musicGain = null; }
      return !!musicGain;
    },
    level(v, secs = 0) {
      musicLevel = v;
      if (!musicGain) return false;
      const t = ctx.currentTime; musicGain.gain.cancelScheduledValues(t); musicGain.gain.setValueAtTime(musicGain.gain.value, t); musicGain.gain.linearRampToValueAtTime(v, t + Math.max(0.02, secs));
      return true;
    },
    // a recorded line: fetched and decoded ahead of time, then spoken on the instant
    load(url) { start(); return fetch(url).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => ctx.decodeAudioData(b)).catch(() => null); },
    // a recorded line, begun `wait` seconds from now by the sound system's own clock (which keeps time however busy the page is)
    speak(buffer, wait = 0, gain = 1.5) {
      if (!on || !buffer) return false;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; g.gain.value = gain; s.connect(g); g.connect(master); s.start(ctx.currentTime + Math.max(0, wait));
      return true;
    },
    get state() { return { ambience: ambLevel, music: musicLevel, wired: !!musicGain, running: ctx?.state === 'running' }; },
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
