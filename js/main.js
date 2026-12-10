// Lantern Bay's home page. You fly in over the islands, land on top of the
// lantern, and become its keeper: turn to look around the bay, and click an
// island to raise the spyglass on it. The open island lives in the URL hash, so
// links, the back button and the Tide log all drive the same thing.
import * as THREE from '../vendor/three.min.js';
import { gsap } from '../vendor/motion.min.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = t => Math.min(1, Math.max(0, t));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); // shortest signed turn
const ARROW = '<svg viewBox="0 0 20 12" aria-hidden="true"><path d="M1 6h17M13 1l5 5-5 5"/></svg>';
const seen = { get: () => { try { return localStorage.getItem('lb-seen'); } catch { return null; } }, set: () => { try { localStorage.setItem('lb-seen', '1'); } catch {} } };

const root = document.documentElement;
if (coarse) root.classList.add('is-touch');
if (reduced) root.classList.add('is-still');

// the loading screen's lantern burns as bright as the page is loaded
const loader = $('#loader');
let lamp = null;
try { if (webglOK()) lamp = (await import('./loader.js')).startLoaderLantern($('#loader-lantern'), { still: reduced }); } catch (err) { console.warn('Lantern Bay: no lantern on the loading screen.', err); }
const load = p => { lamp?.set(p); loader.setAttribute('aria-valuenow', Math.round(p * 100)); };
// once the loading screen has faded out, its lantern is put away
const putAwayLamp = () => setTimeout(() => { lamp?.stop(); lamp = null; }, 1600);

async function main() {
  load(0.03);
  const projects = (await fetch('projects.json').then(r => r.json())).sort((a, b) => a.date.localeCompare(b.date));
  renderLists(projects);
  load(0.08);

  let bay;
  try {
    if (!webglOK()) throw new Error('no webgl');
    await Promise.all([document.fonts.load('800 64px "Big Shoulders"'), document.fonts.load('400 16px "Public Sans"')]);
    load(0.14);
    const { createBay } = await import('./bay.js');
    load(0.3);
    bay = await createBay($('#bay'), { quality: coarse || innerWidth < 900 ? 'low' : 'high', projects, onProgress: p => load(0.3 + 0.4 * p) });
  } catch (err) {
    console.warn('Lantern Bay: showing the still picture instead.', err);
    // no bay to look across: the Tide log becomes the page, linking straight to each project
    root.classList.add('no-webgl');
    root.classList.remove('is-loading');
    putAwayLamp();
    $('#log').inert = false;
    document.querySelectorAll('#log-list a').forEach((a, i) => { const p = [...projects].reverse()[i]; if (p.href) { a.href = p.app ?? p.href; a.target = '_blank'; a.rel = 'noopener'; } else a.replaceWith(a.textContent); });
    return;
  }
  await run(bay, projects);
}

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

function renderLists(projects) {
  $('#boards').innerHTML = projects.map((p, i) => `
    <a class="board" href="#${esc(p.slug)}" data-index="${i}" tabindex="-1" aria-hidden="true"><span>${esc(p.short || p.title)}</span></a>`).join('');
  $('#log-list').innerHTML = [...projects].reverse().map(p => `
    <li><time datetime="${esc(p.date)}">${fmtDate(p.date)}</time><div><a href="#${esc(p.slug)}">${esc(p.title)}</a><p>${esc(p.blurb)}</p></div></li>`).join('');
}

async function run(bay, projects) {
  const { rig, islands, keeper } = bay;
  const canvas = $('#bay'), sign = $('#sign'), log = $('#log'), hint = $('#hint');
  const n = islands.length;
  // the bay in polar terms: bearing 0 is north, clockwise, measured from the lantern
  const P = (b, r, y, out = new THREE.Vector3()) => out.set(Math.sin(b) * r, y, -Math.cos(b) * r);
  const EYE = keeper.eyeY, EYE_R = 2.4, PITCH = 0.3, FAR = 100, YAW0 = 75 * DEG, GLASS_R = 3;
  const view = { mode: 'load', yaw: YAW0, vel: 0, g: 0, open: -1, hot: -1, key: -1 };
  const T = s => reduced ? 0 : s;

  // ---- how the spyglass frames each island: along the angle its model was composed for ----
  const frames = islands.map(isl => {
    const f = isl.focusPoint, off = isl.view?.off || [11.5, 10, 18.5];
    return { b: Math.atan2(f.x, -f.z), r: Math.hypot(f.x, f.z), ty: f.y, tan: off[1] / Math.hypot(off[0], off[2]), span: 2 * Math.hypot(...off) * Math.tan(18 * DEG) };
  });
  const G = { ...frames[0] }; // the frame the spyglass is on, tweened between islands

  const cam = new THREE.Vector3(), tgt = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), sun = new THREE.Vector3();
  const keeperFov = () => bay.size.w / bay.size.h > 1.25 ? 40 : 62;
  function compose() {
    const g = view.g, aspect = bay.size.w / bay.size.h, wide = aspect > 1.25;
    const b = view.yaw + wrap(G.b - view.yaw) * g;
    // through the glass the camera climbs to the island's own angle; the frame leaves room for the sign
    const gy = G.ty + (G.r - GLASS_R) * G.tan, dist = Math.hypot(G.r - GLASS_R, gy - G.ty);
    const span = wide ? G.span * 1.34 : Math.max(G.span * 1.05, G.span * 1.45 / aspect);
    P(b, lerp(EYE_R, GLASS_R, g), lerp(EYE, gy, g), cam);
    P(b, lerp(EYE_R + FAR * Math.cos(PITCH), G.r, g), lerp(EYE - FAR * Math.sin(PITCH), G.ty, g), tgt);
    fwd.subVectors(tgt, cam).normalize(); right.crossVectors(fwd, UP).normalize(); up.crossVectors(right, fwd);
    if (wide) tgt.addScaledVector(right, -0.09 * span * aspect * g); else tgt.addScaledVector(up, -0.15 * span * g);
    P(G.b, G.r * g, 0, sun);
    Object.assign(rig, {
      px: cam.x, py: cam.y, pz: cam.z, tx: tgt.x, ty: tgt.y, tz: tgt.z,
      fov: Math.exp(lerp(Math.log(keeperFov()), Math.log(2 * Math.atan(span / 2 / dist) / DEG), g)),
      focus: lerp(0.44, wide ? 0.5 : 0.65, g), range: lerp(0.44, 0.34, g), blur: lerp(1.0, 1.8, g), dusk: lerp(0.5, 0.4, g),
      glass: g, sx: sun.x, sz: sun.z, sr: lerp(125, 15, g), cx: 0, cz: 0, cr0: 128, ck: 0.0042,
    });
  }

  // ---- the open island follows the URL hash ----
  const indexOf = slug => projects.findIndex(p => p.slug === slug);
  function go(i) {
    if (i >= 0) { if (location.hash.slice(1) === projects[i].slug) sync(); else location.hash = projects[i].slug; }
    else { history.pushState('', '', location.pathname + location.search); sync(); }
  }
  function sync() {
    toggleLog(false);
    if (view.mode !== 'keeper') return;
    const i = indexOf(decodeURIComponent(location.hash.slice(1)));
    if (i === view.open) return;
    if (view.open >= 0) islands[view.open].focus(false);
    if (i >= 0) raise(i); else lower();
  }
  addEventListener('hashchange', sync);

  function raise(i) {
    const f = frames[i], fresh = view.g < 0.02, from = fresh ? view.yaw : G.b;
    const to = { ...f, b: from + wrap(f.b - from) };
    gsap.killTweensOf(G);
    if (fresh) Object.assign(G, to); else gsap.to(G, { ...to, duration: T(1.3), ease: 'power2.inOut' });
    view.open = i; view.key = i;
    islands[i].focus(true);
    fillSign(i);
    root.classList.add('is-glass', 'has-looked');
    sign.inert = false;
    gsap.to(view, { yaw: view.yaw + wrap(f.b - view.yaw), duration: T(1.1), ease: 'power2.inOut', overwrite: 'auto' });
    gsap.to(view, { g: 1, duration: T(1.5), ease: 'power3.inOut', overwrite: 'auto' });
    sign.focus({ preventScroll: true });
  }
  function lower() {
    view.open = -1;
    root.classList.remove('is-glass');
    sign.inert = true;
    gsap.to(view, { g: 0, duration: T(1.2), ease: 'power3.inOut', overwrite: 'auto' });
  }
  function fillSign(i) {
    const p = projects[i], prev = projects[(i + n - 1) % n], next = projects[(i + 1) % n];
    sign.innerHTML = `
      <button type="button" class="sign-close" id="lower" aria-label="Lower the spyglass"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
      <p class="sign-date">${fmtDate(p.date)}</p>
      <h2>${esc(p.title)}</h2>
      <p class="sign-blurb">${esc(p.blurb)}</p>
      <p class="sign-tags">${p.tags.map(esc).join(' <span aria-hidden="true">·</span> ')}</p>
      ${p.app != null && p.href ? `<a class="go" href="${esc(p.app)}" target="_blank" rel="noopener">Launch the app${ARROW}</a>` : p.href ? `<a class="go" href="${esc(p.href)}" target="_blank" rel="noopener">Open the project${ARROW}</a>` : ''}
      <div class="sign-nav">
        <a href="#${esc(prev.slug)}" aria-label="Earlier island: ${esc(prev.title)}">${ARROW}</a>
        <a href="#${esc(next.slug)}" aria-label="Later island: ${esc(next.title)}">${ARROW}</a>
      </div>`;
    $('#lower').addEventListener('click', () => go(-1));
    if (!reduced) gsap.fromTo(sign.children, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05, delay: 0.25 });
  }

  // ---- the Tide log: every island by date, for anyone who would rather read than look ----
  const logToggle = $('#log-toggle');
  function toggleLog(on = !root.classList.contains('is-log')) {
    if (on === root.classList.contains('is-log')) return;
    root.classList.toggle('is-log', on);
    log.inert = !on;
    logToggle.setAttribute('aria-expanded', on);
    if (on) $('#log-title').closest('.log-inner').scrollTop = 0;
  }
  logToggle.addEventListener('click', () => toggleLog());
  $('#replay').addEventListener('click', () => { toggleLog(false); fly(); });

  // ---- looking around ----
  // The view turns toward the pointer: whatever it rests on drifts to the middle
  // of the screen. Dragging turns it by hand, which is also how touch works.
  const pointer = { x: 0, y: 0, inside: false, mouse: false, down: false, moved: 0, lx: 0 };
  const free = () => view.mode === 'keeper' && view.open < 0 && !root.classList.contains('is-log');
  const overCanvas = () => document.elementFromPoint(pointer.x, pointer.y) === canvas;
  canvas.addEventListener('pointerdown', e => { pointer.down = true; pointer.moved = 0; pointer.lx = e.clientX; canvas.setPointerCapture(e.pointerId); });
  addEventListener('pointermove', e => {
    Object.assign(pointer, { x: e.clientX, y: e.clientY, inside: true, mouse: e.pointerType === 'mouse' });
    view.key = -1;
    if (!pointer.down) return;
    const dx = e.clientX - pointer.lx; pointer.lx = e.clientX; pointer.moved += Math.abs(dx);
    if (free()) { gsap.killTweensOf(view, 'yaw'); view.yaw -= dx * 2 * Math.atan(Math.tan(rig.fov * DEG / 2) * bay.size.w / bay.size.h) / bay.size.w; }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('pointerup', e => {
    const tap = pointer.down && pointer.moved < 6;
    pointer.down = false;
    if (!tap || view.mode !== 'keeper') return;
    if (view.open >= 0) return go(-1); // a click anywhere on the bay lowers the glass
    const i = bay.pick(e.clientX, e.clientY);
    if (i >= 0) go(i);
  });
  canvas.addEventListener('pointercancel', () => { pointer.down = false; });
  function turn(dt) {
    let want = 0;
    if (free() && pointer.inside && pointer.mouse && !pointer.down && !reduced && overCanvas()) {
      const nx = pointer.x / bay.size.w * 2 - 1, dead = 0.14, k = Math.max(0, Math.abs(nx) - dead) / (1 - dead);
      want = Math.sign(nx) * Math.pow(k, 1.7) * 1.05;
    }
    view.vel += (want - view.vel) * Math.min(1, dt * 5);
    if (Math.abs(view.vel) > 0.0005 && !gsap.isTweening(view)) view.yaw += view.vel * dt;
  }
  function hover() {
    if (!free()) return -1;
    if (view.key >= 0) return view.key;
    if (coarse || !pointer.inside || pointer.down || !overCanvas()) return -1;
    return bay.pick(pointer.x, pointer.y);
  }

  // keyboard: arrows step round the islands in date order, Enter raises the glass, Escape lowers it
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (root.classList.contains('is-log')) { toggleLog(false); logToggle.focus(); } else if (view.mode === 'fly') skip(); else if (view.open >= 0) go(-1); return; }
    if (view.mode !== 'keeper' || root.classList.contains('is-log') || e.metaKey || e.ctrlKey || e.altKey) return;
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (dir) {
      e.preventDefault();
      if (view.open >= 0) return go((view.open + dir + n) % n);
      // from a standing start, take the nearest island on that side
      let i = view.key >= 0 ? (view.key + dir + n) % n : -1;
      if (i < 0) { let best = 9; frames.forEach((f, k) => { const d = wrap(f.b - view.yaw) * dir; const turnBy = d > 0.03 ? d : d + Math.PI * 2; if (turnBy < best) { best = turnBy; i = k; } }); }
      view.key = i;
      gsap.to(view, { yaw: view.yaw + wrap(frames[i].b - view.yaw), duration: T(0.7), ease: 'power2.out', overwrite: 'auto' });
    } else if ((e.key === 'Enter' || e.key === ' ') && view.open < 0 && view.key >= 0 && !e.target.closest('a, button')) { e.preventDefault(); go(view.key); }
  });

  // ---- name boards: the hovered island's on a pointer, every island in view on touch ----
  const boards = [...document.querySelectorAll('.board')];
  function placeBoards() {
    const show = view.mode === 'keeper' && view.g < 0.04;
    boards.forEach((b, i) => {
      const hot = i === view.hot;
      b.classList.toggle('is-hot', hot);
      if (!show || !(coarse || hot)) { b.style.visibility = 'hidden'; return; }
      const p = bay.project(islands[i].anchor);
      b.style.visibility = p.visible && p.x > -40 && p.x < bay.size.w + 40 ? 'visible' : 'hidden';
      b.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
    });
  }

  // ---- arrival ----
  // High over the open sea east of the bay, heading south with nothing but water
  // ahead. Bank right and dive to the water, then run south under the cliffs. Round
  // their tip and the letters stand across the bay for the first time. Then one lap of the bay, drawing in from the outer islands to the inner,
  // one more climbing round the lantern, and face to face with the keeper.
  const K = new THREE.Vector3(0, EYE - 0.55, 0); // the keeper, about chest height
  const LETTERS = P(0, 174, 15), LAMP = new THREE.Vector3(0, 17, 0);
  const BAY = 1, TURNS = BAY + 1, B0 = 112 * DEG, SWEEP = B0 - YAW0 + TURNS * Math.PI * 2, LAPS = SWEEP / (Math.PI * 2), NS = Math.ceil(SWEEP / (12 * DEG));
  const entry = [[540, -250, 190], [535, -150, 184], [470, -70, 140], [360, -40, 70], [280, -22, 24], [234, 20, 9], [222, 70, 7], [203, 122, 7], [168, 150, 10], [132, 142, 15], [112, 104, 19]].map(([x, z, y]) => new THREE.Vector3(x, y, z)); // x east, z south
  const spiral = Array.from({ length: NS + 1 }, (_, i) => {
    const lap = i / NS * LAPS, t = clamp01((lap - BAY) / (LAPS - BAY)); // t: 0 to 1 over the lap round the lantern
    const r = lap < BAY ? lerp(118, 80, smooth(0.35, 0.9, lap)) : 80 * Math.pow(6.8 / 80, t);
    const y = lap < BAY ? lerp(22, 19, smooth(0.35, 0.9, lap)) : lerp(19, K.y + 1, smooth(0, 1, t));
    return P(B0 - i / NS * SWEEP, r, y); // bearing falls: anticlockwise, the way you turn in round the cape
  });
  const ctrl = [...entry, ...spiral];
  const path = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  path.arcLengthDivisions = 3000;
  const LEN = path.getLength();
  // where along the path each lap begins, as a fraction of its length
  const chord = [0]; for (let i = 1; i < ctrl.length; i++) chord.push(chord[i - 1] + ctrl[i].distanceTo(ctrl[i - 1]));
  const atLap = lap => chord[Math.round(entry.length + lap / LAPS * NS)] / chord.at(-1);
  const atEntry = i => lerp(chord[Math.floor(i)], chord[Math.ceil(i)], i % 1) / chord.at(-1);
  // speed depends on how far out you are: fast over open water, slower the tighter the turn
  const SPEED = [[0, 6], [22, 38], [60, 68], [80, 80], [118, 96], [150, 62], [260, 66], [330, 100], [460, 125]];
  const speedAt = r => { let k = 1; while (k < SPEED.length - 1 && SPEED[k][0] < r) k++; const [r0, v0] = SPEED[k - 1], [r1, v1] = SPEED[k]; return lerp(v0, v1, clamp01((r - r0) / (r1 - r0))); };
  const FAST = 1.4; // overall flying speed
  const pace = (u, r) => FAST * speedAt(r) * lerp(0.3, 1, smooth(0, 70, u * LEN)) * lerp(0.22, 1, smooth(0, 26, (1 - u) * LEN)); // eases away, and settles in front of the keeper
  const NT = 1500, clock = new Float32Array(NT + 1);
  for (let i = 1; i <= NT; i++) { const u = (i - 0.5) / NT; path.getPointAt(u, cam); clock[i] = clock[i - 1] + LEN / NT / pace(u, Math.hypot(cam.x, cam.z)); }
  const FLY = clock[NT];
  const uAt = t => { let lo = 0, hi = NT; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (clock[m] <= t) lo = m; else hi = m; } return Math.min(1, (lo + (t - clock[lo]) / (clock[hi] - clock[lo])) / NT); };

  const ahead = new THREE.Vector3(), far = new THREE.Vector3();
  const flight = { t: 0, th: 0, c: 0 };
  let tl = null;
  function flightFrame() {
    const { th, c } = flight, u = uAt(flight.t);
    let high = 0;
    const turnIn = smooth(atLap(0.95), atLap(1.3), u), settle = smooth(atLap(0.95), atLap(1.75), u);
    const reveal = smooth(atEntry(6.4), atEntry(8.4), u) * (1 - smooth(atLap(0.16), atLap(0.3), u));
    if (th <= 0) {
      path.getPointAt(u, cam);
      const r = Math.hypot(cam.x, cam.z);
      high = smooth(30, 120, cam.y);
      // look down the path, steeply from high up and nearly level when skimming
      const look = Math.min(75, Math.max(10, pace(u, r) / FAST * 0.85));
      path.getPointAt(Math.min(1, u + look / LEN), ahead);
      // up high the eye follows the flight, a little below it; skimming, it rests on the water ahead
      tgt.set(ahead.x, lerp(ahead.y * 0.15, ahead.y - 0.45 * look, high), ahead.z);
      // on the laps of the bay the eye leans in toward the islands
      const lean = 1 - 0.22 * smooth(atLap(0.3), atLap(0.5), u);
      tgt.x *= lean; tgt.z *= lean;
      // rounding the cape, the eye goes to the letters; nearing the lantern, to it and then its keeper
      tgt.lerp(LETTERS, 0.8 * reveal);
      tgt.lerp(far.copy(LAMP).lerp(K, smooth(atLap(1.55), atLap(1.95), u)), turnIn);
    } else {
      // circle the keeper from face to face round to over the shoulder, then step into their place
      P(YAW0 - th * Math.PI, lerp(6.8, 4.4, th), K.y + lerp(1.0, 0.8, th), cam);
      cam.lerp(P(YAW0, EYE_R, EYE, far), c);
      tgt.copy(K).lerp(P(YAW0, EYE_R + FAR * Math.cos(PITCH), EYE - FAR * Math.sin(PITCH), far), c);
    }
    keeper.raise(smooth(0.55, 1, th));
    keeper.show(c < 0.4);
    Object.assign(rig, {
      px: cam.x, py: cam.y, pz: cam.z, tx: tgt.x, ty: tgt.y, tz: tgt.z,
      fov: lerp(lerp(lerp(50, 42, turnIn) - 15 * reveal, 38, th), keeperFov(), c), focus: lerp(0.5, 0.44, c), range: lerp(0.4, 0.44, c), blur: lerp(lerp(1.2, 2.0, th), 1.0, c),
      shadowEvery: th > 0 ? 1 : 2,
      dusk: lerp(0.1, 0.5, smooth(0.04, 0.8, u)), ignite: 1, glass: 0, sx: 0, sz: 0, sr: 125, lift: -1,
      // out at sea the horizon curves round the camera, and gently (from high up, hardly at all); it tightens onto the lantern as you close in
      cx: cam.x * (1 - settle), cz: cam.z * (1 - settle), cr0: lerp(260, 128, settle), ck: lerp(lerp(0.0012, 0.0042, settle), 0.0001, high),
    });
  }
  function fly() {
    tl?.kill();
    gsap.killTweensOf(view); gsap.killTweensOf(G);
    if (view.open >= 0) { islands[view.open].focus(false); history.replaceState('', '', location.pathname + location.search); }
    Object.assign(view, { mode: 'fly', yaw: YAW0, vel: 0, g: 0, open: -1, hot: -1, key: -1 });
    Object.assign(flight, { t: 0, th: 0, c: 0 });
    sign.inert = true;
    root.classList.remove('is-glass', 'is-keeper');
    root.classList.add('is-flying');
    keeper.group.rotation.y = Math.PI - YAW0;
    tl = gsap.timeline({ onUpdate: flightFrame, onComplete: land })
      .to(flight, { t: FLY, duration: FLY, ease: 'none' })
      .to(flight, { th: 1, duration: 3.2, ease: 'sine.inOut' }, '+=0.7')
      .to(flight, { c: 1, duration: 1.5, ease: 'power2.inOut' });
    flightFrame();
  }
  const skip = () => tl?.progress(1);
  $('#skip').addEventListener('click', skip);
  function land() {
    tl = null;
    seen.set();
    keeper.show(false);
    rig.ignite = 1; rig.lift = -1; rig.shadowEvery = 1;
    view.mode = 'keeper';
    root.classList.remove('is-flying');
    root.classList.add('is-keeper');
    hint.textContent = coarse ? 'You keep the lantern. Drag to look around the bay, and tap an island to raise your spyglass.' : 'You keep the lantern. Move the pointer to look around the bay, and click an island to raise your spyglass.';
    sync();
  }

  // ---- loop ----
  const arrive = !reduced && !location.hash && (!seen.get() || new URLSearchParams(location.search).has('fly'));
  // the loading screen stays up until the GPU holds everything the flight will show
  await bay.warm(p => load(0.7 + 0.2 * p));
  if (arrive) {
    // rehearse the flight at a few points, so whatever depends on where you are is ready too
    const N = 12;
    for (let i = 1; i <= N; i++) {
      flight.t = FLY * i / N; flightFrame();
      bay.render(i, 1 / 60, true);
      load(0.9 + 0.1 * i / N);
      await new Promise(r => requestAnimationFrame(r));
    }
    flight.t = 0; flightFrame();
  } else compose();
  bay.render(0, 0, true);
  load(1);
  gsap.delayedCall(0.7, () => { root.classList.remove('is-loading'); putAwayLamp(); if (arrive) fly(); else land(); });
  if (new URLSearchParams(location.search).has('debug')) window.lb = { bay, view, path, flight, uAt, FLY, flightFrame, tl: () => tl };

  let last = performance.now(), visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = performance.now(); });
  gsap.ticker.add(() => {
    if (!visible) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (view.mode === 'keeper') {
      turn(dt);
      const h = hover();
      if (h !== view.hot) { view.hot = h; canvas.style.cursor = h >= 0 ? 'pointer' : ''; }
      rig.lift = view.g < 0.5 ? view.hot : -1;
      compose();
    }
    bay.render(now / 1000, dt, reduced);
    placeBoards();
  });

  addEventListener('resize', () => bay.resize());
}

main();
