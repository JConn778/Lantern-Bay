// Lantern Bay's home page. A first visit starts at a buoy far out in the mist,
// and the bay opens only to the right two emoji typed into its blanks. Then you
// come in off the sea, low and fast between the islands, rise up the lantern, and
// become its keeper: turn to look around the bay, and click an island to raise the
// spyglass on it. The open island lives in the URL hash, so
// links, the back button and the Tide log all drive the same thing.
import * as THREE from '../vendor/three.min.js';
import { gsap } from '../vendor/motion.min.js';
import { APPROACH, RAMP } from './terrain.js';
import { rampProfile } from './life.js';
import { makeChart } from './chart.js';
import { makeBuoy, makeBurst } from './buoy.js';
import { makeSound } from './sound.js';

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
// Whether this device has answered the buoy is the server's to say (functions/unlock.js):
// its pass is a cookie the page can't read. A note in local storage only guesses
// it early, to pick which loading screen to show; the server's answer decides.
// The keeper's own computer. A project that runs only there (its `local` address) gets its launch button
// in this browser alone: opening the bay once with ?home marks the browser, ?away unmarks it.
const home = (() => {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('home')) localStorage.setItem('lb-home', '1');
    if (q.has('away')) localStorage.removeItem('lb-home');
    if (q.has('home') || q.has('away')) { q.delete('home'); q.delete('away'); history.replaceState(history.state, '', location.pathname + (q.size ? '?' + q : '') + location.hash); }
    return !!localStorage.getItem('lb-home');
  } catch { return false; }
})();
const passNote = { get: () => { try { return localStorage.getItem('lb-pass'); } catch { return null; } }, set: () => { try { localStorage.setItem('lb-pass', '1'); } catch {} } };
const passCheck = fetch('unlock', { cache: 'no-store' }).then(r => (r.ok ? r.json() : { pass: false })).then(j => j.pass === true).catch(() => false);

const root = document.documentElement;
if (coarse) root.classList.add('is-touch');
if (reduced) root.classList.add('is-still');
// not answered yet, as far as this device knows: the loading screen is only the mist the buoy waits in
const guessLocked = !passNote.get();
if (guessLocked) root.classList.add('is-gate');

// the loading screen's lantern burns as bright as the page is loaded
const loader = $('#loader');
let lamp = null;
try { if (webglOK() && !guessLocked) lamp = (await import('./loader.js')).startLoaderLantern($('#loader-lantern'), { still: reduced }); } catch (err) { console.warn('Lantern Bay: no lantern on the loading screen.', err); }
const load = p => { lamp?.set(p); loader.setAttribute('aria-valuenow', Math.round(p * 100)); };
// once the loading screen has faded out, its lantern is put away
const putAwayLamp = () => setTimeout(() => { lamp?.stop(); lamp = null; }, 1600);

// ---- the buoy's two blanks ----
// A hidden text field takes whatever is typed, pasted or picked from an emoji
// keyboard; only emoji count, two of them, and two send it to the server to check.
const answerEl = $('#answer');
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const graphemes = s => (segmenter ? [...segmenter.segment(s)].map(x => x.segment) : Array.from(s));
const isEmoji = g => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g);
function makeGate({ paint, wrong, right }) {
  const gate = { chars: [], busy: false };
  answerEl.disabled = false;
  answerEl.value = '';
  answerEl.addEventListener('input', () => {
    if (gate.busy) { answerEl.value = gate.chars.join(''); return; }
    const chars = graphemes(answerEl.value).filter(isEmoji).slice(0, 2);
    answerEl.value = chars.join('');
    if (chars.join('') === gate.chars.join('')) return;
    gate.chars = chars;
    paint(chars);
    if (chars.length === 2) submit();
  });
  async function submit() {
    gate.busy = true;
    const [ok] = await Promise.all([
      fetch('unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: gate.chars.join('') }) })
        .then(r => r.ok && r.json()).then(j => !!(j && j.pass === true)).catch(() => false),
      new Promise(r => setTimeout(r, reduced ? 150 : 650)), // a beat with both blanks filled before the buoy answers
    ]);
    if (ok) { passNote.set(); answerEl.disabled = true; right(); return; }
    await wrong();
    gate.chars = []; answerEl.value = ''; paint([]);
    gate.busy = false;
  }
  return gate;
}

async function main() {
  load(0.03);
  const projects = (await fetch('projects.json').then(r => r.json())).sort((a, b) => a.date.localeCompare(b.date));
  const pass = await passCheck;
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
    // why the bay could not start, for whoever opens the page with ?why
    if (new URLSearchParams(location.search).has('why')) {
      const why = document.createElement('pre');
      why.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;margin:0;padding:10px;font:12px/1.4 monospace;white-space:pre-wrap;color:#fff;background:#000';
      why.textContent = `${err?.stack || err}\nwebgl2: ${webglWhy('webgl2')} · webgl: ${webglWhy('webgl')}\n${navigator.userAgent}`;
      document.body.append(why);
    }
    // no bay to look across: the Tide log becomes the page, linking straight to each project
    root.classList.add('no-webgl');
    root.classList.remove('is-loading');
    putAwayLamp();
    if (!pass) {
      // the buoy without the bay: its two blanks, alone on the page
      root.classList.add('is-buoy');
      const slots = [...document.querySelectorAll('#gate-slots span')];
      $('#gate-slots').addEventListener('click', () => answerEl.focus());
      await new Promise(done => makeGate({
        paint: chars => slots.forEach((el, k) => { el.textContent = chars[k] || ''; }),
        wrong: () => new Promise(r => { $('#gate-slots').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 380 }); setTimeout(r, 420); }),
        right: () => { root.classList.remove('is-buoy'); done(); },
      }));
    }
    $('#log').inert = false;
    $('.log-inner').prepend($('#log-title')); // the chart needs the bay: the dated list takes its place
    document.querySelectorAll('#log-list a').forEach((a, i) => { const p = [...projects].reverse()[i]; if (p.href) { a.href = p.app ?? p.href; a.target = '_blank'; a.rel = 'noopener'; } else a.replaceWith(a.textContent); });
    return;
  }
  await run(bay, projects, pass);
}

// what the browser says when asked for a 3D context: "ok", "refused", or its own reason
function webglWhy(kind) {
  try {
    const c = document.createElement('canvas');
    let said = '';
    c.addEventListener('webglcontextcreationerror', e => { said = e.statusMessage; });
    return c.getContext(kind) ? 'ok' : said || 'refused';
  } catch (e) { return String(e); }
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

async function run(bay, projects, pass) {
  const { rig, islands, keeper } = bay;
  const canvas = $('#bay'), sign = $('#sign'), log = $('#log'), hint = $('#hint');
  const n = islands.length;
  // the bay in polar terms: bearing 0 is north, clockwise, measured from the lantern.
  // The lantern stands in the bay's south-east corner, so the keeper first faces
  // north-west, across the islands toward the mouth of the bay.
  const P = (b, r, y, out = new THREE.Vector3()) => out.set(Math.sin(b) * r, y, -Math.cos(b) * r);
  const MID = bay.centre; // the middle of the water
  const EYE = keeper.eyeY, EYE_R = 2.4, PITCH = 0.3, FAR = 100, YAW0 = -52 * DEG, GLASS_R = 3;
  const NIGHT = 0.82; // how far into the night the keeper keeps watch: moonlit, the islands lit
  const CLEAR = { fogNear: 70, fogFar: 560, mist: 0, far: 2000, roll: 0 }; // the air once you have arrived: a thin evening haze that greys the far shore
  const ZOOM_MAX = 3; // how far the scroll wheel brings the far islands in
  const view = { mode: 'load', yaw: YAW0, vel: 0, g: 0, open: -1, hot: -1, key: -1, zoom: 1, zoomTo: 1, pitch: PITCH, pvel: 0, ax: 0, ay: 0 };
  const T = s => reduced ? 0 : s;

  // ---- how the spyglass frames each island: along the angle its model was composed for ----
  const frames = islands.map(isl => {
    const f = isl.focusPoint, off = isl.view?.off || [11.5, 10, 18.5];
    return { b: Math.atan2(f.x, -f.z), r: Math.hypot(f.x, f.z), ty: f.y, tan: off[1] / Math.hypot(off[0], off[2]), span: 2 * Math.hypot(...off) * Math.tan(18 * DEG) };
  });
  const G = { ...frames[0] }; // the frame the spyglass is on, tweened between islands

  const cam = new THREE.Vector3(), tgt = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), sun = new THREE.Vector3();
  const keeperFov = () => bay.size.w / bay.size.h > 1.25 ? 40 : 62;
  const halfTan = () => Math.tan(keeperFov() * DEG / 2);
  function compose() {
    const g = view.g, aspect = bay.size.w / bay.size.h, wide = aspect > 1.25;
    const b = view.yaw + wrap(G.b - view.yaw) * g;
    // through the glass the camera climbs to the island's own angle; the frame leaves room for the sign.
    // A near island's angle would put it inside the lantern, so there it stands off beside it instead.
    const gr = lerp(9, GLASS_R, smooth(27, 31, G.ty + (G.r - GLASS_R) * G.tan));
    const gy = G.ty + (G.r - gr) * G.tan, dist = Math.hypot(G.r - gr, gy - G.ty);
    const span = wide ? G.span * 1.34 : Math.max(G.span * 1.05, G.span * 1.45 / aspect);
    P(b, lerp(EYE_R, gr, g), lerp(EYE, gy, g), cam);
    P(b, lerp(EYE_R + FAR * Math.cos(view.pitch), G.r, g), lerp(EYE - FAR * Math.sin(view.pitch), G.ty, g), tgt);
    fwd.subVectors(tgt, cam).normalize(); right.crossVectors(fwd, UP).normalize(); up.crossVectors(right, fwd);
    if (wide) tgt.addScaledVector(right, -0.09 * span * aspect * g); else tgt.addScaledVector(up, -0.15 * span * g);
    P(G.b, G.r, 0, sun);
    Object.assign(rig, CLEAR, {
      px: cam.x, py: cam.y, pz: cam.z, tx: tgt.x, ty: tgt.y, tz: tgt.z,
      fov: Math.exp(lerp(Math.log(2 * Math.atan(halfTan() / view.zoom) / DEG), Math.log(2 * Math.atan(span / 2 / dist) / DEG), g)),
      focus: lerp(0.44, wide ? 0.5 : 0.65, g), range: lerp(0.44, 0.34, g), blur: lerp(lerp(1.0, 0.5, smooth(1, ZOOM_MAX, view.zoom)), 1.8, g), dusk: lerp(NIGHT, NIGHT - 0.15, g),
      fogNear: lerp(CLEAR.fogNear, 200, g), fogFar: lerp(CLEAR.fogFar, 640, g), // the spyglass sees through the haze
      glass: g, sx: lerp(MID.x, sun.x, g), sz: lerp(MID.z, sun.z, g), sr: lerp(140, 15, g), cx: MID.x, cz: MID.z, cr0: 150, ck: 0.0042,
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
      ${p.app != null && p.href ? `<a class="go" href="${esc(p.app)}" target="_blank" rel="noopener">Launch the app${ARROW}</a>` : p.href ? `<a class="go" href="${esc(p.href)}" target="_blank" rel="noopener">Open the project${ARROW}</a>` : p.local && home ? `<a class="go" href="${esc(p.local)}" target="_blank" rel="noopener">Launch the app${ARROW}</a>` : ''}
      <div class="sign-nav">
        <a href="#${esc(prev.slug)}" aria-label="Earlier island: ${esc(prev.title)}">${ARROW}</a>
        <a href="#${esc(next.slug)}" aria-label="Later island: ${esc(next.title)}">${ARROW}</a>
      </div>`;
    $('#lower').addEventListener('click', () => go(-1));
    if (!reduced) gsap.fromTo(sign.children, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05, delay: 0.25 });
  }

  // ---- the Tide log: the keeper's chart of the bay, for anyone who would rather read a map than look for an island ----
  const logToggle = $('#log-toggle'), chartEl = $('#chart'), logInner = $('.log-inner');
  const chart = makeChart(chartEl, {
    isles: islands.map(isl => ({ slug: isl.project.slug, name: isl.project.short || isl.project.title, date: isl.project.date, note: isl.project.note, x: isl.slot.x, z: isl.slot.z, r: isl.slot.r })),
    spare: bay.slots.filter(s => !islands.some(isl => isl.slot === s)),
    houses: bay.houses,
    // the lantern's light on the chart lies where the keeper is looking
    heading: () => ({ yaw: view.g > 0.5 ? G.b : view.yaw, half: Math.atan(halfTan() / view.zoom * bay.size.w / bay.size.h) }),
  });
  function toggleLog(on = !root.classList.contains('is-log')) {
    if (on === root.classList.contains('is-log')) return;
    root.classList.toggle('is-log', on);
    log.inert = !on;
    logToggle.setAttribute('aria-expanded', on);
    if (!on) return;
    chart.open();
    // on a small screen the chart is wider than the window: start over the islands and the lantern
    logInner.scrollTop = 0; logInner.scrollLeft = (logInner.scrollWidth - logInner.clientWidth) * 0.7;
    if (reduced) return;
    // it unrolls from the middle, its two rolls running out to the edges
    const half = chartEl.offsetWidth / 2, rolls = chartEl.querySelectorAll('.chart-roll'), unroll = { duration: 0.85, ease: 'expo.out' };
    gsap.fromTo(chartEl.querySelector('.chart-sheet'), { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', clearProps: 'clipPath', ...unroll });
    gsap.fromTo(rolls[0], { x: half }, { x: 0, ...unroll });
    gsap.fromTo(rolls[1], { x: -half }, { x: 0, ...unroll });
  }
  logToggle.addEventListener('click', () => toggleLog());
  // the sound of the bay, and the switch for it
  const LAMP_AT = new THREE.Vector3(0, 19, 0);
  const sound = makeSound({ islands: islands.map(k => k.slot), ship: bay.ship, lamp: LAMP_AT });
  const soundBtn = $('#sound-toggle');
  sound.onChange(on => { soundBtn.setAttribute('aria-pressed', on); soundBtn.classList.toggle('is-off', !on); });
  soundBtn.addEventListener('click', () => sound.toggle());
  // where the ear is, which way it faces and how fast it is going: set each frame after the render
  const ear = { pos: new THREE.Vector3(), prev: new THREE.Vector3(), fwd: new THREE.Vector3(), speed: 0, at: 0, primed: false };
  $('#log-close').addEventListener('click', () => { toggleLog(false); logToggle.focus(); });
  log.addEventListener('click', e => {
    const isle = e.target.closest('.isle');
    if (isle) { e.preventDefault(); toggleLog(false); go(indexOf(isle.dataset.slug)); }
    else if (e.target === log || e.target === logInner) toggleLog(false); // a click on the bay behind rolls it up
  });
  new ResizeObserver(() => { if (root.classList.contains('is-log')) chart.open(); }).observe(chartEl);
  $('#replay').addEventListener('click', () => { toggleLog(false); fly(); });

  // ---- looking around ----
  // The view turns toward the pointer: whatever it rests on drifts to the middle
  // of the screen. Dragging turns it by hand, which is also how touch works.
  const pointer = { x: 0, y: 0, inside: false, mouse: false, down: false, moved: 0, lx: 0, ly: 0, travel: 0 };
  // The hint is for someone who has done nothing for ten seconds. Anyone who moves has
  // worked it out, and is never shown it; if it is already up, it stays a few seconds more.
  let acted = false, hintTimer = 0;
  function act() {
    if (acted || view.mode !== 'keeper') return;
    acted = true;
    clearTimeout(hintTimer);
    if (root.classList.contains('is-idle')) setTimeout(() => root.classList.remove('is-idle'), 6000);
  }
  const free = () => view.mode === 'keeper' && view.open < 0 && !root.classList.contains('is-log');
  const overCanvas = () => document.elementFromPoint(pointer.x, pointer.y) === canvas;
  // On touch, two fingers pinch to zoom, as the scroll wheel does, and move together to look about.
  const fingers = new Map(); // pointerId -> where it is
  let pinch = null; // { d, mx, my } while two fingers are down
  const spread = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
  // how far the view turns for a pixel dragged across, and tips for a pixel dragged up or down
  const perPx = () => 2 * Math.atan(Math.tan(rig.fov * DEG / 2) * bay.size.w / bay.size.h) / bay.size.w;
  const perPy = () => rig.fov * DEG / bay.size.h;
  function drag(dx, dy) {
    if (!(free() || view.mode === 'buoy')) return;
    gsap.killTweensOf(view, 'yaw');
    view.yaw -= dx * perPx();
    if (free()) view.pitch -= dy * perPy(); // only has room to tip once zoomed in
  }
  canvas.addEventListener('pointerdown', e => {
    act();
    if (e.pointerType !== 'mouse') fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) { pinch = spread(); pointer.moved = 99; } // a pinch is never a tap
    else { pointer.down = true; pointer.moved = 0; }
    pointer.lx = e.clientX; pointer.ly = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  addEventListener('pointermove', e => {
    if (pointer.inside && (pointer.travel += Math.abs(e.clientX - pointer.x) + Math.abs(e.clientY - pointer.y)) > 8) act();
    Object.assign(pointer, { x: e.clientX, y: e.clientY, inside: true, mouse: e.pointerType === 'mouse' });
    view.key = -1;
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && fingers.size === 2) {
      const now = spread();
      if (free() && pinch.d > 0) zoomBy(now.d / pinch.d, now.mx, now.my);
      drag(now.mx - pinch.mx, now.my - pinch.my);
      pinch = now;
      return;
    }
    if (!pointer.down) return;
    const dx = e.clientX - pointer.lx, dy = e.clientY - pointer.ly;
    pointer.lx = e.clientX; pointer.ly = e.clientY; pointer.moved += Math.abs(dx) + Math.abs(dy);
    drag(dx, dy);
  }, { passive: true });
  // a finger lifting out of a pinch leaves the other to drag on from where it is, without a jump
  const lift = e => {
    fingers.delete(e.pointerId);
    if (pinch && fingers.size < 2) {
      pinch = null;
      const [rest] = fingers.values();
      if (rest) { pointer.down = true; pointer.lx = rest.x; pointer.ly = rest.y; }
    }
  };
  // iOS Safari would otherwise zoom the whole page on a pinch
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('pointerup', e => {
    const pinching = !!pinch || fingers.size > 1;
    lift(e);
    if (pinching) return;
    const tap = pointer.down && pointer.moved < 6;
    pointer.down = false;
    if (tap && view.mode === 'buoy') return answerEl.focus({ preventScroll: true }); // a tap anywhere brings up the keyboard
    if (!tap || view.mode !== 'keeper') return;
    if (view.open >= 0) return go(-1); // a click anywhere on the bay lowers the glass
    const i = bay.pick(e.clientX, e.clientY);
    if (i >= 0) go(i);
  });
  canvas.addEventListener('pointercancel', e => { lift(e); if (!fingers.size) pointer.down = false; });
  // The scroll wheel zooms, toward whatever the pointer is on, to bring the far islands
  // in. A trackpad pinch arrives as a wheel with ctrlKey, and zooms the same way; on a
  // touch screen two fingers pinch (above).
  const zoomBy = (factor, x = bay.size.w / 2, y = bay.size.h / 2) => {
    view.zoomTo = Math.min(ZOOM_MAX, Math.max(1, view.zoomTo * factor));
    view.ax = x / bay.size.w * 2 - 1; view.ay = y / bay.size.h * 2 - 1;
  };
  canvas.addEventListener('wheel', e => {
    if (!free()) return;
    e.preventDefault();
    act();
    zoomBy(Math.exp(-(e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY) * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX, e.clientY);
  }, { passive: false });
  function zoom(dt) {
    const z0 = view.zoom;
    if (z0 !== view.zoomTo) {
      view.zoom = reduced || Math.abs(view.zoomTo - z0) < 0.002 ? view.zoomTo : z0 + (view.zoomTo - z0) * Math.min(1, dt * 9);
      // what the pointer is on stays under the pointer
      const t0 = halfTan() / z0, t1 = halfTan() / view.zoom, aspect = bay.size.w / bay.size.h;
      if (!gsap.isTweening(view)) view.yaw += Math.atan(view.ax * aspect * t0) - Math.atan(view.ax * aspect * t1);
      view.pitch += Math.atan(view.ay * t0) - Math.atan(view.ay * t1);
    }
    // zoomed in, the view tips up and down too, but never past the top or bottom of the whole view
    const room = keeperFov() * DEG / 2 - Math.atan(halfTan() / view.zoom);
    view.pitch = Math.min(PITCH + room, Math.max(PITCH - room, view.pitch));
  }
  function turn(dt) {
    let want = 0, tip = 0;
    if (free() && pointer.inside && pointer.mouse && !pointer.down && !reduced && overCanvas()) {
      const dead = 0.14, pull = v => Math.sign(v) * Math.pow(Math.max(0, Math.abs(v) - dead) / (1 - dead), 1.7);
      want = pull(pointer.x / bay.size.w * 2 - 1) * 1.05 / view.zoom;
      tip = pull(pointer.y / bay.size.h * 2 - 1) * 0.5 / view.zoom;
    }
    view.vel += (want - view.vel) * Math.min(1, dt * 5);
    view.pvel += (tip - view.pvel) * Math.min(1, dt * 5);
    if (Math.abs(view.vel) > 0.0005 && !gsap.isTweening(view)) view.yaw += view.vel * dt;
    view.pitch += view.pvel * dt;
    zoom(dt);
  }
  function hover() {
    if (!free()) return -1;
    if (view.key >= 0) return view.key;
    if (coarse || !pointer.inside || pointer.down || !overCanvas()) return -1;
    return bay.pick(pointer.x, pointer.y);
  }

  // keyboard: arrows step round the islands in date order, Enter raises the glass, Escape lowers it
  addEventListener('keydown', e => {
    act();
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
    else if ((e.key === '+' || e.key === '=' || e.key === '-') && free()) zoomBy(e.key === '-' ? 1 / 1.35 : 1.35);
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
  // Far out at sea in a mist, low on the water and fast, heading straight for the
  // mouth of the bay. The headlands and then the islands come out of the mist either
  // side: you run down the channel between them and swing in close under the tribal
  // council, then turn southeast between the lower islands. Only there does the mist
  // lift, on the lantern, the letters and the ramp dead ahead. Up the ramp, off its
  // lip, and the jump carries you up to the top of the lantern, face to face with its
  // keeper.
  const K = new THREE.Vector3(0, EYE - 0.55, 0); // the keeper, about chest height
  const LAMP = new THREE.Vector3(0, 19, 0);
  const SEA = 1.25; // how high the eye rides above the water
  const run = APPROACH.map(([x, z]) => new THREE.Vector3(x, SEA, z));
  // up the deck, which lies on the keeper's line of sight (RAMP.a is YAW0)
  const deck = [0.45, 0.78, 1].map(u => P(RAMP.a, RAMP.r0 - (RAMP.r0 - RAMP.r1) * u, SEA + rampProfile(u) - 0.45 * (1 - u)));
  // and off the lip, in an arc that tops out face to face with the keeper
  const FACE = P(YAW0, 6.8, K.y + 1), lipY = SEA + RAMP.h;
  const air = [31, 24.5, 18, 12].map(r => P(YAW0, r, FACE.y - (FACE.y - lipY) * ((r - 6.8) / (RAMP.r1 - 6.8)) ** 2));
  const ctrl = [...run, ...deck, ...air, FACE];
  const path = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  path.arcLengthDivisions = 2400;
  const LEN = path.getLength();
  // how far along the path (in its own units of length) it comes nearest a point
  const NP = 800, samples = path.getSpacedPoints(NP);
  const nearest = (x, z) => { let best = Infinity, k = 0; samples.forEach((q, i) => { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < best) { best = d; k = i; } }); return k / NP * LEN; };
  const S_UP = nearest(run.at(-1).x, run.at(-1).z); // the foot of the ramp: the run ends and the climb begins
  const S_TURN = nearest(-68, -43); // the last turn, onto the leg down to the ramp
  // Speed by how far along you are, in units a second. The eye rides 1.25 above the
  // water, so a unit reads as about a metre and these are a jet ski's speeds: near
  // 90 km/h across open water, 65 through the bay, 35 under the tribal council.
  // Only the rise up the lantern, which is no longer a ride, goes quicker.
  const tribal = islands.find(isl => isl.project.island?.kind === 'tribal');
  const S_TRIBAL = tribal ? nearest(tribal.slot.x, tribal.slot.z) : -1e3;
  const SPEED = [[0, 25], [50, 24], [95, 19], [S_TRIBAL - 30, 18], [S_TRIBAL - 8, 9.5], [S_TRIBAL + 6, 10], [S_TRIBAL + 30, 18], [S_UP - 24, 18], [S_UP + 6, 24], [LEN, 22]].filter(([d]) => d >= 0).sort((a, b) => a[0] - b[0]);
  const speedAt = d => { let k = 1; while (k < SPEED.length - 1 && SPEED[k][0] < d) k++; const [d0, v0] = SPEED[k - 1], [d1, v1] = SPEED[k]; return lerp(v0, v1, smooth(d0, d1, d)); };
  const pace = d => speedAt(d) * lerp(0.3, 1, smooth(0, 18, LEN - d)) * lerp(0.3, 1, smooth(0, 26, d)); // away from a standstill, and slowing to meet the keeper
  const NT = 1200, clock = new Float32Array(NT + 1);
  for (let i = 1; i <= NT; i++) clock[i] = clock[i - 1] + LEN / NT / pace((i - 0.5) / NT * LEN);
  const FLY = clock[NT];
  const uAt = t => { let lo = 0, hi = NT; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (clock[m] <= t) lo = m; else hi = m; } return Math.min(1, (lo + (t - clock[lo]) / (clock[hi] - clock[lo])) / NT); };
  // The islands the eye goes to on the way in, by date-order slot, and how far it
  // turns to each. It finds one as it comes out of the mist ahead, holds it until
  // it is abeam, and comes back to the water in front. The last is passed in the
  // final turn, so the eye comes off it onto the lantern and the ramp ahead.
  const glances = [[1, 0.8, 40, 14], [5, 0.96, 40, 24], [9, 0.74, 26, 14]].map(([slot, turn, lead, tail]) => {
    const isl = islands.find(k => k.slot === bay.slots[slot]);
    return isl && { at: isl.focusPoint, turn, from: nearest(isl.slot.x, isl.slot.z) - lead, to: nearest(isl.slot.x, isl.slot.z) + tail };
  }).filter(Boolean);

  const ahead = new THREE.Vector3(), far = new THREE.Vector3(), back = new THREE.Vector3();
  const flight = { t: 0, th: 0, c: 0, r: 0, from: null };
  let tl = null;
  function flightFrame() {
    const { th, c } = flight, u = uAt(flight.t), d = u * LEN;
    const wide = bay.size.w / bay.size.h > 1.25;
    // the mist thins a little inside the bay, and lifts for good on the last leg
    const lift = smooth(S_TURN - 18, S_TURN + 46, d);
    const rise = smooth(S_UP - 12, LEN - 6, d), settle = smooth(78, 158, d);
    let roll = 0, near = 0;
    if (th <= 0) {
      path.getPointAt(u, cam);
      // the eye rests on the water a second or so ahead
      const look = Math.min(46, Math.max(16, pace(d) * 1.1));
      path.getPointAt(Math.min(1, u + look / LEN), ahead);
      tgt.set(ahead.x, lerp(cam.y - 0.035 * look, ahead.y, rise), ahead.z);
      for (const g of glances) {
        const w = g.turn * smooth(g.from, g.from + 20, d) * (1 - smooth(g.to - 18, g.to, d));
        if (w > 0) { tgt.lerp(g.at, w); near = Math.max(near, w); }
      }
      // up the ramp and into the air, the eye goes to the lantern's flame and then to its keeper
      tgt.lerp(far.copy(LAMP).lerp(K, smooth(S_UP + 16, LEN - 8, d)), smooth(S_UP - 4, S_UP + 22, d));
      // lean into the turns, and ride a light chop
      path.getTangentAt(Math.max(0, u - 5 / LEN), back); path.getTangentAt(Math.min(1, u + 5 / LEN), far);
      roll = Math.max(-0.085, Math.min(0.085, (back.z * far.x - back.x * far.z) * 0.3)) * (1 - rise);
      cam.y += (0.05 * Math.sin(flight.t * 8.3) + 0.03 * Math.sin(flight.t * 13.1 + 1)) * (1 - rise) * !reduced;
    } else {
      // circle the keeper from face to face round to over the shoulder, then step into their place
      P(YAW0 - th * Math.PI, lerp(6.8, 4.4, th), K.y + lerp(1.0, 0.8, th), cam);
      cam.lerp(P(YAW0, EYE_R, EYE, far), c);
      tgt.copy(K).lerp(P(YAW0, EYE_R + FAR * Math.cos(PITCH), EYE - FAR * Math.sin(PITCH), far), c);
    }
    keeper.raise(flight.r);
    keeper.show(c < 0.4);
    const fogFar = lerp(lerp(92, 138, smooth(48, 128, d)), CLEAR.fogFar, lift * lift);
    Object.assign(rig, {
      px: cam.x, py: cam.y, pz: cam.z, tx: tgt.x, ty: tgt.y, tz: tgt.z, roll,
      fov: lerp(lerp(lerp((wide ? 62 : 80) - 12 * near, wide ? 46 : 60, rise), 38, th), keeperFov(), c), focus: lerp(0.5, 0.44, c), range: lerp(0.42, 0.44, c), blur: lerp(lerp(lerp(0.9, 1.2, rise), 2.0, th), 1.0, c),
      shadowEvery: th > 0 ? 1 : 6, // on the run in the sun stands still and little moves: its shadows keep
      dusk: lerp(0.16, NIGHT, smooth(S_TURN - 60, S_UP, d)), ignite: 1, glass: 0, sx: MID.x, sz: MID.z, sr: 140, lift: -1,
      fogNear: lerp(6, CLEAR.fogNear, lift * lift), fogFar, mist: 1 - lift, far: Math.min(CLEAR.far, fogFar * 1.04),
      // out at sea the horizon curves round the camera; inside the bay it settles on the middle of the water
      cx: lerp(cam.x, MID.x, settle), cz: lerp(cam.z, MID.z, settle), cr0: lerp(220, 150, settle), ck: lerp(0.0012, 0.0042, settle),
    });
    // leaving the buoy, the eye comes round from wherever it was looking onto the water ahead
    const w = flight.from ? 1 - smooth(0, 1.8, flight.t) : 0;
    if (w > 0) {
      const f = flight.from;
      rig.tx = lerp(rig.tx, f.tx, w); rig.ty = lerp(rig.ty, f.ty, w); rig.tz = lerp(rig.tz, f.tz, w); rig.fov = lerp(rig.fov, f.fov, w);
    }
  }
  function fly(from = null) {
    tl?.kill();
    gsap.killTweensOf(view); gsap.killTweensOf(G);
    if (view.open >= 0) { islands[view.open].focus(false); history.replaceState('', '', location.pathname + location.search); }
    Object.assign(view, { mode: 'fly', yaw: YAW0, vel: 0, g: 0, open: -1, hot: -1, key: -1, zoom: 1, zoomTo: 1, pitch: PITCH, pvel: 0 });
    clearTimeout(hintTimer); root.classList.remove('is-idle');
    Object.assign(flight, { t: 0, th: 0, c: 0, r: 0, from });
    sign.inert = true;
    root.classList.remove('is-glass', 'is-keeper');
    root.classList.add('is-flying');
    keeper.group.rotation.y = Math.PI - YAW0;
    tl = gsap.timeline({ onUpdate: flightFrame, onComplete: land })
      .to(flight, { t: FLY, duration: FLY, ease: 'none' })
      // face to face, the keeper reaches for the spyglass on their belt; it comes up to their eye as the view circles behind
      .to(flight, { r: 1, duration: 2.5, ease: 'none' }, '+=0.15')
      .to(flight, { th: 1, duration: 2.7, ease: 'sine.inOut' }, '<0.35')
      .to(flight, { c: 1, duration: 1.25, ease: 'power2.inOut' });
    flightFrame();
  }
  const skip = () => tl?.progress(1); // Escape
  function land() {
    tl = null;
    seen.set();
    keeper.show(false);
    Object.assign(rig, CLEAR, { ignite: 1, lift: -1, shadowEvery: 1 });
    view.mode = 'keeper';
    root.classList.remove('is-flying');
    root.classList.add('is-keeper');
    hint.textContent = coarse ? 'You keep the lantern. Drag to look around the bay, pinch to see further, and tap an island to raise your spyglass.' : 'You keep the lantern. Move the pointer to look around the bay, and click an island to raise your spyglass.';
    pointer.travel = 0;
    chart.prepare();
    if (!acted) hintTimer = setTimeout(() => root.classList.add('is-idle'), 10000);
    sync();
  }

  // ---- the buoy ----
  // Out past the start of the run in, in the thick of the mist, the eye low on the
  // water with the buoy a few lengths ahead. It can turn all the way round, but not
  // look up or down. The right answer lights the buoy's lamp and sinks it; far off
  // through the mist the lantern flares as it is lit, and the run in begins.
  const buoy = makeBuoy(), burst = makeBurst();
  path.getPointAt(5.8 / LEN, buoy.group.position).setY(0);
  bay.scene.add(buoy.group, burst);
  const BUOY_YAW = Math.atan2(run[1].x - run[0].x, -(run[1].z - run[0].z)); // straight down the run in
  const BUOY_PITCH = 0.1, buoyFov = () => bay.size.w / bay.size.h > 1.25 ? 46 : 62;
  const look = new THREE.Vector3(), lamp = { k: 0 }; // the lantern stays dark until the buoy is answered
  function buoyFrame(t) {
    flight.t = 0; flightFrame();
    cam.set(rig.px, rig.py + (reduced ? 0 : 0.05 * Math.sin(t * 0.9 - 0.6)), rig.pz);
    P(view.yaw, 100 * Math.cos(BUOY_PITCH), -100 * Math.sin(BUOY_PITCH), look).add(cam);
    Object.assign(rig, { py: cam.y, tx: look.x, ty: look.y, tz: look.z, roll: 0, fov: buoyFov(), ignite: lamp.k });
  }
  function lookAround(dt) {
    let want = 0;
    if (view.mode === 'buoy' && pointer.inside && pointer.mouse && !pointer.down && !reduced && overCanvas()) {
      const dead = 0.2, v = pointer.x / bay.size.w * 2 - 1;
      want = Math.sign(v) * Math.pow(Math.max(0, Math.abs(v) - dead) / (1 - dead), 1.7) * 0.8;
    }
    view.vel += (want - view.vel) * Math.min(1, dt * 5);
    if (Math.abs(view.vel) > 0.0005 && !gsap.isTweening(view)) view.yaw += view.vel * dt;
  }
  function toBuoy() {
    Object.assign(view, { mode: 'buoy', yaw: BUOY_YAW, vel: 0, g: 0, open: -1, hot: -1, key: -1 });
    root.classList.add('is-buoy');
    buoyFrame(0);
    makeGate({
      paint: chars => buoy.paint(chars),
      wrong: () => new Promise(r => gsap.timeline({ onComplete: r }).to(buoy.state, { shake: 1, duration: 0.06 }).to(buoy.state, { shake: 0, duration: 0.55, ease: 'power2.out' }).to({}, { duration: 0.15 })),
      right: openBay,
    });
    // with a keyboard to hand the blanks take typing straight away; on touch a tap brings the keyboard up
    if (!coarse) answerEl.focus({ preventScroll: true });
    answerEl.addEventListener('blur', () => { if (view.mode === 'buoy' && !coarse) setTimeout(() => { if (view.mode === 'buoy' && !root.classList.contains('is-log')) answerEl.focus({ preventScroll: true }); }, 0); });
  }
  let opening = null;
  function openBay() {
    view.mode = 'sinking';
    answerEl.blur();
    if (reduced) { gsap.to(buoy.state, { lit: 1, duration: 0.3, onComplete: () => { root.classList.remove('is-buoy'); buoy.group.visible = false; land(); } }); return; }
    // where the lantern stands, seen from here: the flare goes up in the mist that way
    const toLamp = new THREE.Vector3().subVectors(LAMP, cam).normalize();
    burst.position.copy(cam).addScaledVector(toLamp, 0.85 * rig.far); // inside the little the mist lets the eye see
    burst.scale.setScalar(0.85 * rig.far * 0.42);
    opening = gsap.timeline()
      .to(buoy.state, { lit: 1, duration: 1.1, ease: 'power2.out' })
      .to(view, { yaw: view.yaw + wrap(BUOY_YAW - view.yaw), duration: 1.8, ease: 'power2.inOut' }, 0)
      .to(buoy.state, { sink: 1, duration: 2.6, ease: 'power2.in' }, 1.6)
      .call(() => sound.cue('sink', { at: buoy.group.position, cam, fwd: ear.fwd, gain: 0.7 }), null, 1.7)
      .call(() => sound.cue('ignite', { at: LAMP, cam, fwd: ear.fwd, gain: 0.55 }), null, 3.95)
      .to(buoy.state, { lit: 0, duration: 1.0, ease: 'power1.in' }, 3.7)
      .to(burst.material, { opacity: 0.85, duration: 0.3, ease: 'power2.out' }, 4.0)
      .to(lamp, { k: 1, duration: 0.3 }, 4.0)
      .call(() => {
        root.classList.remove('is-buoy');
        buoy.group.visible = false;
        fly({ tx: rig.tx, ty: rig.ty, tz: rig.tz, fov: rig.fov });
      }, null, 4.7)
      .to(burst.material, { opacity: 0, duration: 1.8, ease: 'power1.in' }, 4.3);
  }

  // ---- loop ----
  // a device that hasn't answered the buoy always comes in by sea, wherever its link points
  const arrive = !reduced && (!pass || (!location.hash && (!seen.get() || new URLSearchParams(location.search).has('fly'))));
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
  if (!pass) buoyFrame(0);
  bay.render(0, 0, true);
  load(1);
  gsap.delayedCall(0.7, () => { root.classList.remove('is-loading'); sound.prefetch().then(ok => { soundBtn.hidden = !ok; }); putAwayLamp(); if (!pass) toBuoy(); else if (arrive) fly(); else land(); });
  if (new URLSearchParams(location.search).has('debug')) window.lb = { bay, view, path, flight, uAt, FLY, LEN, flightFrame, compose, fly, tl: () => tl, buoy, opening: () => opening, gsap, sound, ear };

  function listen() {
    // speed over the real time between frames, not the capped step the animation takes
    const now = performance.now(), dt = ear.primed ? (now - ear.at) / 1000 : 0;
    ear.at = now;
    bay.camera.getWorldPosition(ear.pos);
    bay.camera.getWorldDirection(ear.fwd);
    ear.fwd.y = 0; ear.fwd.normalize();
    if (ear.primed && dt > 0 && dt < 1) ear.speed += (ear.pos.distanceTo(ear.prev) / dt - ear.speed) * Math.min(1, dt * 4);
    ear.prev.copy(ear.pos); ear.primed = true;
    const atBuoy = view.mode === 'buoy' || view.mode === 'sinking';
    sound.update({
      cam: ear.pos, fwd: ear.fwd, speed: view.mode === 'fly' ? ear.speed : 0,
      lit: atBuoy ? lamp.k : 1,
      buoy: buoy.group.visible ? { x: buoy.group.position.x, z: buoy.group.position.z, ring: 1 - smooth(0, 0.25, buoy.state.sink) } : null,
      focus: view.open >= 0 && view.g > 0.5 ? islands[view.open].slot : null,
    });
  }
  let last = performance.now(), visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = performance.now(); });
  gsap.ticker.add(() => {
    if (!visible) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (view.mode === 'buoy' || view.mode === 'sinking') {
      lookAround(dt);
      buoyFrame(now / 1000);
    }
    if (buoy.group.visible) buoy.update(now / 1000, reduced);
    if (view.mode === 'keeper') {
      turn(dt);
      const h = hover();
      if (h !== view.hot) { view.hot = h; canvas.style.cursor = h >= 0 ? 'pointer' : ''; }
      rig.lift = view.g < 0.5 ? view.hot : -1;
      compose();
    }
    bay.render(now / 1000, dt, reduced);
    placeBoards();
    listen();
  });

  addEventListener('resize', () => bay.resize());
}

main();
