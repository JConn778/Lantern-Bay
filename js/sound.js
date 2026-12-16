// What the bay sounds like. No music: the sea, the shore, the wind, the lantern's
// fire, crickets on the islands, the tall ship at anchor, gulls now and then, and
// the bell buoy out in the mist.
//
// Each sound sits somewhere in the bay. Every frame the scene says where the eye is
// and which way it faces, and each sound is turned up or down by how near it is
// and panned left or right by its bearing. Browsers only let a page make sound
// after the visitor has done something, so nothing plays until the first key or
// tap; the files are fetched quietly once the bay has loaded. The visitor's choice
// to turn sound off is kept on the device.
//
//   const sound = makeSound({ sources })
//   sound.update({ cam, fwd, speed, lit, buoy, focus })  every frame
//   sound.cue('sink' | 'ignite', { at, cam })            one-off moments
//   sound.toggle(), sound.on                             the switch in the corner

const FILES = ['sea', 'shore', 'bell', 'gulls', 'fire', 'ship', 'sink', 'ignite', 'crickets', 'rush'];
const LOOPS = new Set(['sea', 'shore', 'bell', 'fire', 'ship', 'crickets', 'rush']);
const PREF = 'lb-sound';
const pref = {
  get: () => { try { return localStorage.getItem(PREF) !== 'off'; } catch { return true; } },
  set: on => { try { localStorage.setItem(PREF, on ? 'on' : 'off'); } catch {} },
};
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

export function makeSound({ base = 'assets/sound/', islands = [], ship, lamp }) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, seaTone = null, on = pref.get(), started = false, hidden = false;
  const raw = {}, buf = {}, ch = {};
  let meta = null, fetched = null;
  const listeners = new Set();

  // fetch the files once the bay is up; decoding waits for the audio context
  // resolves true once there is something to play
  function prefetch() {
    if (!Ctx) return Promise.resolve(false);
    if (fetched) return fetched;
    fetched = fetch(base + 'index.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(m => {
      return Promise.all(FILES.map(n => fetch(base + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => { raw[n] = b; }).catch(() => {})))
        .then(() => {
          meta = m;
          // someone who has already tapped or typed needn't do it again (where the browser allows)
          if (navigator.userActivation?.hasBeenActive) wake();
          return true;
        });
    }).catch(() => false);
    return fetched;
  }

  function decode(n) {
    if (buf[n] || !raw[n]) return Promise.resolve(buf[n]);
    const data = raw[n]; raw[n] = null;
    return new Promise(res => ctx.decodeAudioData(data, b => { buf[n] = b; res(b); }, () => res(null)));
  }

  // a channel: a source that loops, through its own level and pan, into the master
  function channel(n, { filter } = {}) {
    const gain = ctx.createGain(); gain.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    let head = gain;
    if (filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; f.Q.value = 0.5; f.connect(gain); head = f; ch[n + 'Tone'] = f; }
    if (pan) { gain.connect(pan); pan.connect(master); } else gain.connect(master);
    const c = { gain, pan, head, src: null };
    ch[n] = c;
    decode(n).then(b => {
      if (!b) return;
      const src = ctx.createBufferSource();
      src.buffer = b; src.loop = true;
      const m = meta?.[n];
      if (m) { src.loopStart = m.pad; src.loopEnd = m.pad + m.loop; }
      src.connect(head);
      // start each loop somewhere different, so the bay doesn't breathe in step
      src.start(0, m ? m.pad + Math.random() * m.loop : 0);
      c.src = src;
    });
    return c;
  }

  // a little wind, made here: a few seconds of soft noise, filtered, that rises with height
  function wind() {
    const len = ctx.sampleRate * 6, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const fade = ctx.sampleRate * 0.5; // the seam: the tail blended into the head
    for (let i = 0; i < fade; i++) { const t = i / fade; d[i] = d[i] * t + d[len - fade + i] * (1 - t); }
    const src = ctx.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = 0; src.loopEnd = (len - fade) / ctx.sampleRate;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.value = 0;
    // gusts: a slow wobble on the level
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 0.07; depth.gain.value = 0.35;
    const level = ctx.createGain(); level.gain.value = 1;
    lfo.connect(depth); depth.connect(level.gain);
    src.connect(f); f.connect(level); level.connect(g); g.connect(master);
    src.start(); lfo.start();
    ch.wind = { gain: g, pan: null };
  }

  function start() {
    if (started || !Ctx || !on || !meta) return; // nothing plays until the files are in
    started = true;
    ctx = new Ctx();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp); comp.connect(ctx.destination);
    master.gain.setTargetAtTime(0.9, ctx.currentTime + 0.1, 1.2);
    prefetch().then(() => {
      channel('sea', { filter: 9000 }); channel('shore'); channel('crickets'); channel('fire');
      channel('ship'); channel('bell'); channel('rush', { filter: 6000 });
      wind();
      ['gulls', 'sink', 'ignite'].forEach(decode);
      gullsLater(4 + Math.random() * 6);
    });
  }

  // the first key or tap anywhere lets the page make sound
  const wake = () => {
    if (!on) return;
    start();
    if (ctx && ctx.state === 'suspended' && !hidden) ctx.resume();
  };
  ['pointerdown', 'keydown', 'touchend'].forEach(e => addEventListener(e, wake, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (!ctx) return;
    if (hidden) ctx.suspend(); else if (on) ctx.resume();
  });

  // ---- placing things ----
  // how loud and from which side, for a sound at (x, z) heard from cam facing fwd
  const place = (c, x, z, level, cam, fwd, k = 0.25) => {
    if (!c) return;
    const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz) || 1;
    const right = (dx * -fwd.z + dz * fwd.x) / d, ahead = (dx * fwd.x + dz * fwd.z) / d;
    const behind = 0.72 + 0.28 * Math.max(0, ahead); // what's behind the head is a little quieter
    c.gain.gain.setTargetAtTime(level * behind, ctx.currentTime, k);
    if (c.pan) c.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, right * 0.85)), ctx.currentTime, k);
  };
  const level = (c, v, k = 0.3) => c && c.gain.gain.setTargetAtTime(v, ctx.currentTime, k);

  // the place nearest the eye, by distance from its edge; for waves, only places in the water
  const nearest = (cam, water = false) => {
    let best = null, bd = Infinity;
    for (const s of islands) { if (water && s.land) continue; const d = Math.hypot(s.x - cam.x, s.z - cam.z) - s.r; if (d < bd) { bd = d; best = s; } }
    return { s: best, d: bd };
  };

  function update({ cam, fwd, speed = 0, lit = 1, buoy = null, focus = null }) {
    if (!ctx || !master || ctx.state !== 'running') return;
    const high = smooth(2, 18, cam.y);
    // the open sea is all round; from up the lantern it is further off and duller
    level(ch.sea, lerp(0.55, 0.26, high));
    if (ch.seaTone) ch.seaTone.frequency.setTargetAtTime(lerp(9000, 2200, high), ctx.currentTime, 0.4);
    level(ch.wind, lerp(0.05, 0.16, high) + 0.08 * smooth(6, 22, speed), 0.5);
    // skimming the water: the rush of air and spray comes with speed
    level(ch.rush, 0.5 * smooth(3, 20, speed) * (1 - high * 0.6), 0.15);

    // the nearest shore, and the crickets on it; through the spyglass, the island in view comes closer
    const n = nearest(cam), w = nearest(cam, true);
    if (focus) {
      place(ch.shore, focus.x, focus.z, focus.land ? 0 : 0.42, cam, fwd, 0.4);
      place(ch.crickets, focus.x, focus.z, 0.34, cam, fwd, 0.4);
    } else if (n.s) {
      // up the lantern, the waves on the rocks at its foot are the nearest shore
      const near = w.s ? 0.5 * (1 - smooth(3, 38, w.d)) * (1 - high * 0.5) : 0, foot = lamp ? 0.24 * high : 0;
      if (foot > near) place(ch.shore, lamp.x, lamp.z, foot, cam, fwd);
      else place(ch.shore, w.s.x, w.s.z, near, cam, fwd);
      // from the lantern the crickets of the whole bay come across the water, softly
      place(ch.crickets, n.s.x, n.s.z, Math.max(0.26 * (1 - smooth(8, 70, n.d)), 0.13 * high), cam, fwd);
    }
    // the lantern's fire, once it is lit
    if (lamp) {
      const d = Math.hypot(lamp.x - cam.x, lamp.y - cam.y, lamp.z - cam.z);
      place(ch.fire, lamp.x, lamp.z, 0.34 * lit * (1 - smooth(3, 26, d)), cam, fwd);
    }
    // the tall ship at anchor
    if (ship) place(ch.ship, ship.x, ship.z, 0.36 * (1 - smooth(25, 120, Math.hypot(ship.x - cam.x, ship.z - cam.z))), cam, fwd);
    // the bell buoy, until it goes under
    if (buoy) place(ch.bell, buoy.x, buoy.z, buoy.ring * 0.5 * (1 - smooth(4, 45, Math.hypot(buoy.x - cam.x, buoy.z - cam.z))), cam, fwd, 0.2);
    else level(ch.bell, 0, 0.6);
    last.cam = cam; last.fwd = fwd;
  }
  const last = { cam: null, fwd: null };

  // a gull or two somewhere off to the side, now and then
  function gullsLater(s) {
    setTimeout(() => {
      if (ctx && on && !hidden && buf.gulls && last.cam) {
        const src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        src.buffer = buf.gulls; src.playbackRate.value = 0.92 + Math.random() * 0.16;
        g.gain.value = 0.16 + Math.random() * 0.12;
        src.connect(g);
        if (p) { p.pan.value = (Math.random() * 2 - 1) * 0.8; g.connect(p); p.connect(master); } else g.connect(master);
        src.start(); src.onended = () => { src.disconnect(); g.disconnect(); p?.disconnect(); };
      }
      gullsLater(14 + Math.random() * 26);
    }, s * 1000);
  }

  // one-off moments: the buoy going under, the lantern flaring far off in the mist
  function cue(name, { at, cam, fwd, gain = 0.6 } = {}) {
    if (!ctx || !on || !buf[name]) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    src.buffer = buf[name]; g.gain.value = gain;
    src.connect(g);
    if (p) {
      if (at && cam && fwd) { const dx = at.x - cam.x, dz = at.z - cam.z, d = Math.hypot(dx, dz) || 1; p.pan.value = Math.max(-1, Math.min(1, (dx * -fwd.z + dz * fwd.x) / d * 0.85)); }
      g.connect(p); p.connect(master);
    } else g.connect(master);
    src.start(); src.onended = () => { src.disconnect(); g.disconnect(); p?.disconnect(); };
  }

  function set(v) {
    on = v; pref.set(v);
    listeners.forEach(f => f(on));
    if (on) { start(); if (ctx) { ctx.resume(); master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.4); } }
    else if (ctx) { master.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => { if (!on) ctx.suspend(); }, 700); }
  }

  return {
    prefetch, update, cue,
    get on() { return on; },
    // for checking by eye: the audio clock's state and each sound's current level
    levels: () => ({ state: ctx?.state ?? 'none', ...Object.fromEntries(Object.entries(ch).filter(([, c]) => c?.gain?.gain).map(([k, c]) => [k, +c.gain.gain.value.toFixed(3)])) }),
    toggle: () => set(!on),
    onChange: f => { listeners.add(f); f(on); },
  };
}
