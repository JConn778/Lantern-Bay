// Sound. Each cabinet plays its own attract-mode tune (assets/music/, or a project's own
// file) from where it stands: louder as you walk up, panned to its side, and only the
// nearest few at once. Under it all runs the room's hum. Coins and door clunks are made here.
export function makeSound() {
  let ctx = null, master, on = true, tracks = [], focus = null, bed = null, noise = null;
  function el(url, loop = true) { const a = new Audio(); a.src = url; a.loop = loop; a.preload = 'none'; a.crossOrigin = 'anonymous'; return a; }
  function wire(t) {
    if (!ctx || t.out) return;
    t.audio = el(t.url); t.out = ctx.createGain(); t.out.gain.value = 0;
    t.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const src = ctx.createMediaElementSource(t.audio);
    // a small speaker in a wooden box: no deep bass, no air
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 170; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6200;
    src.connect(hp).connect(lp).connect(t.out); if (t.pan) t.out.connect(t.pan).connect(master); else t.out.connect(master);
  }
  function start(roomUrl) {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = on ? .9 : 0; master.connect(comp).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (roomUrl) { bed = { audio: el(roomUrl), gain: ctx.createGain() }; bed.gain.gain.value = .5; ctx.createMediaElementSource(bed.audio).connect(bed.gain).connect(master); bed.audio.play().catch(() => {}); }
    tracks.forEach(wire);
  }
  function tone(type, freq, t, dur, vol, slide) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02); }
  function hit(t, dur, vol, freq, q = 1, type = 'highpass') { const s = ctx.createBufferSource(); s.buffer = noise; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }
  return {
    start, get started() { return !!ctx; }, get on() { return on; },
    addTrack(url, x, z) { const t = { url, x, z, out: null, playing: false }; tracks.push(t); wire(t); return t; },
    setOn(v) { on = v; if (master) master.gain.setTargetAtTime(v ? .9 : 0, ctx.currentTime, .05); },
    setFocus(t) { focus = t; },
    listen(x, z, yaw, inside) {
      if (!ctx) return;
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const near = tracks.map(t => ({ t, d: Math.hypot(t.x - x, t.z - z) })).sort((a, b) => a.d - b.d);
      near.forEach(({ t, d }, i) => {
        if (!t.out) return;
        const can = inside && i < 3 && d < 7;
        let v = can ? .7 / (1 + Math.pow(d / 1.4, 2.2)) : 0; if (focus) v = t === focus ? .85 : v * .2;
        t.out.gain.setTargetAtTime(v, ctx.currentTime, .15);
        if (t.pan) t.pan.pan.setTargetAtTime(d < .3 ? 0 : Math.max(-.85, Math.min(.85, ((t.x - x) * rx + (t.z - z) * rz) / d)), ctx.currentTime, .1);
        if (can && !t.playing) { t.playing = true; t.audio.play().catch(() => { t.playing = false; }); }
        else if (!can && t.playing && d > 9) { t.playing = false; t.audio.pause(); }
      });
      if (bed) bed.gain.gain.setTargetAtTime(inside ? (focus ? .3 : .55) : .12, ctx.currentTime, .4);
    },
    blip(n) { if (ctx) tone('square', 330 * Math.pow(2, n / 12), ctx.currentTime, .09, .1); },
    buzz() { if (ctx) tone('sawtooth', 110, ctx.currentTime, .28, .14, 70); },
    fanfare() { if (ctx) [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone('square', 523 * Math.pow(2, n / 12), ctx.currentTime + i * .09, i === 6 ? .5 : .1, .1)); },
    coin() { if (!ctx) return; const t = ctx.currentTime; hit(t, .03, .25, 5000); tone('sine', 2100, t + .02, .12, .1); hit(t + .16, .05, .2, 2400, 3, 'bandpass'); tone('square', 988, t + .3, .07, .1); tone('square', 1319, t + .37, .35, .1); },
    token() { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 4; i++) { hit(t + i * .11, .03, .18, 6000, 4, 'bandpass'); tone('sine', 3100 + i * 180, t + i * .11, .12, .05); } },
    servo() { if (ctx) tone('sawtooth', 90, ctx.currentTime, 2.6, .04, 140); },
    // the grille going up: a lock clunk, then the motor and the rattle of the links
    gate() { if (!ctx) return; const t = ctx.currentTime; hit(t, .08, .3, 900, 2, 'bandpass'); tone('sine', 90, t, .12, .25, 50); tone('sawtooth', 58, t + .25, 2.7, .05, 62); for (let i = 0; i < 46; i++) hit(t + .3 + i * .058, .03, .05 + (i % 3) * .02, 2600 + (i % 5) * 300, 5, 'bandpass'); hit(t + 3.0, .12, .28, 500, 1.5, 'bandpass'); },
    suspend() { if (ctx) ctx.suspend(); }, resume() { if (ctx) ctx.resume(); },
  };
}
