// The CD wallet, opened. The picture is a photograph of one; the discs are slid into its
// sleeves, two to a page, and its pages turn. A turning page is a real sheet here: a leaf
// hinged on the spine, with the page you were on printed on its front and the page you are
// turning to on its back, made of a few strips so it bends the way a plastic sleeve page
// does (its free edge peels up first and settles last). It can be turned with the buttons,
// the keys, or by taking hold of the page and pulling it over. Nothing is re-drawn while a
// page is in the air: what it uncovers is already lying underneath.
import { discFace } from './disc.js';

const STRIPS = 10;
const SLOT_X = [34.5, 65.5], SLOT_Y = [33.3, 67.3];   // disc centres, in % of the photograph
const PAGE_W = 0.31, PAGE_H = 0.673;                  // a page, as a share of the photograph
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (cls, tag = 'div') => { const e = document.createElement(tag); e.className = cls; return e; };
const frame = () => new Promise(r => requestAnimationFrame(r));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ready = node => Promise.race([Promise.all([...node.querySelectorAll('img')].map(i => (i.src ? i.decode().catch(() => {}) : null))), sleep(400)]);

export function createWallet({ dialog, discs, sound, calm, pick, touch = () => {}, canOpen = () => true }) {
  const view = dialog.querySelector('.wallet-view'), spread = dialog.querySelector('.wallet-spread');
  const prev = dialog.querySelector('#wallet-prev'), next = dialog.querySelector('#wallet-next'), count = dialog.querySelector('#wallet-count');
  const sideways = matchMedia('(max-width: 860px)');  // on a narrow screen the wallet lies turned a quarter, pages above and below the spine
  const spreads = Math.max(1, Math.ceil(discs.length / 4));
  // the two discs of a page, top sleeve then bottom. Lying on its side the wallet's "top" sleeves are the right-hand ones,
  // so the pair is put in the other way round and the discs still read left to right
  const pair = (n, side) => { const a = discs[n * 4 + side * 2], b = discs[n * 4 + side * 2 + 1]; return sideways.matches ? [b, a] : [a, b]; };
  let page = 0, busy = false, queued = 0, pw = 0, cur = 0, turnNow = null, strips = [], quiet = 0;

  // ---- the parts ----
  const rest = [el('pg pg-l'), el('pg pg-r')], cast = [el('cast cast-l'), el('cast cast-r')], leaf = el('leaf');
  leaf.hidden = true;
  const hits = [0, 1, 2, 3].map(slot => {
    const b = el('sleeve', 'button'); b.type = 'button'; b.dataset.slot = slot;
    b.style.setProperty('--x', SLOT_X[slot >> 1] + '%'); b.style.setProperty('--y', SLOT_Y[slot & 1] + '%');
    return b;
  });
  spread.replaceChildren(...rest, ...cast, leaf, ...hits);
  for (const n of [...rest, ...cast, leaf]) n.setAttribute('aria-hidden', 'true');

  const urls = new Map();
  const warm = ns => Promise.all(ns.filter(n => n >= 0 && n < spreads).flatMap(n => discs.slice(n * 4, n * 4 + 4)).map(d => urls.has(d.id) || discFace(d).then(u => urls.set(d.id, u))));
  const tilt = d => ([...d.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 17 - 8) * 1.1;
  function discEl(d, k) {
    const s = el('disc k' + k, 'span');
    if (!d) { s.hidden = true; return s; }
    s.dataset.id = d.id; s.style.setProperty('--tilt', tilt(d) + 'deg');
    const img = new Image(); img.alt = ''; img.draggable = false;
    if (urls.has(d.id)) img.src = urls.get(d.id); else discFace(d).then(u => { urls.set(d.id, u); img.src = u; });
    s.append(img, el('', 'i'));
    return s;
  }
  // one page of the wallet: its own piece of the photograph, with its two discs in it
  function pageEl(two, side) { const p = el('pgc ' + (side ? 'of-r' : 'of-l')); p.append(discEl(two[0], 0), discEl(two[1], 1)); return p; }
  const setRest = (side, two) => { rest[side].replaceChildren(pageEl(two, side)); return ready(rest[side]); };
  const restDisc = slot => rest[slot >> 1].querySelector('.k' + (slot & 1));

  function label() {
    hits.forEach((b, slot) => {
      const d = pair(page, slot >> 1)[slot & 1];
      b.hidden = !d; if (!d) return;
      b.dataset.id = d.id; b.dataset.name = `${d.title}, ${d.artist}`;
      b.setAttribute('aria-label', `Put in ${d.title} by ${d.artist}`);
    });
    prev.disabled = page === 0; next.disabled = page >= spreads - 1;
    note();
  }
  const note = () => { count.textContent = `Page ${page + 1} of ${spreads}`; };

  function measure() {
    pw = spread.offsetWidth * PAGE_W;
    spread.style.setProperty('--pw', pw + 'px'); spread.style.setProperty('--ph', spread.offsetHeight * PAGE_H + 'px');
  }
  new ResizeObserver(() => { if (dialog.open && !busy) measure(); }).observe(spread);

  // ---- the leaf ----
  function buildLeaf(front, back) {
    const w = pw / STRIPS, grow = `scaleX(${1 + 1.4 / w})`;                    // each strip a hair wide, so no light shows between them
    strips = []; leaf.replaceChildren();
    let into = leaf;
    for (let i = 0; i < STRIPS; i++) {
      const st = el('st'); st.style.left = (i ? w : 0) + 'px'; st.style.width = w + 'px';
      const f = el('face f'), b = el('face b');
      f.style.width = b.style.width = w + 'px';
      f.style.transform = grow; b.style.transform = `rotateY(180deg) ${grow}`;
      const fp = pageEl(front, 1), bp = pageEl(back, 0);
      fp.style.left = -i * w + 'px'; bp.style.left = -(STRIPS - 1 - i) * w + 'px';
      f.append(fp); b.append(bp); st.append(f, b); into.append(st);
      strips.push(st); into = st;
    }
  }
  // t: 0 with the leaf lying on the right-hand page, 1 with it lying on the left
  function pose(t) {
    cur = t;
    const a = Math.PI * t, lead = 0.5 * Math.sin(2 * Math.PI * t);
    const hinge = clamp(a - lead, 0, Math.PI), edge = clamp(a + lead, 0, Math.PI), bend = (edge - hinge) / (STRIPS - 1);
    strips.forEach((st, i) => {
      const phi = hinge + i * bend, lit = Math.sin(phi);
      st.style.transform = `rotateY(${(-(i ? bend : hinge)).toFixed(4)}rad)`;
      st.style.setProperty('--sh', (0.46 * lit).toFixed(3));
      st.style.setProperty('--gl', (0.17 * (Math.exp(-(((phi - 0.6) / 0.34) ** 2)) + Math.exp(-(((Math.PI - phi - 0.6) / 0.34) ** 2)))).toFixed(3));
    });
    // the shadow it throws on the page it is over
    cast[1].style.opacity = (0.75 * Math.max(0, Math.cos(edge)) * Math.min(1, t * 9)).toFixed(3);
    cast[0].style.opacity = (0.75 * Math.max(0, -Math.cos(hinge)) * Math.min(1, (1 - t) * 9)).toFixed(3);
  }
  function run(to, ms) {
    const from = cur, t0 = performance.now();
    return new Promise(res => {
      const step = now => {
        const k = clamp((now - t0) / ms, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
        pose(from + (to - from) * e);
        k < 1 ? requestAnimationFrame(step) : res();
      };
      requestAnimationFrame(step);
    });
  }

  // lift the leaf that lies between this spread and the next one in that direction
  async function begin(dir) {
    const to = page + dir;
    if (busy || to < 0 || to >= spreads) return false;
    busy = true;
    const fwd = dir > 0, a = fwd ? page : to;
    await warm([a, a + 1]);
    measure();
    buildLeaf(pair(a, 1), pair(a + 1, 0));
    pose(fwd ? 0 : 1);
    await ready(leaf);
    leaf.hidden = false;
    await frame();                                         // the leaf is drawn, lying exactly on the page it is
    await setRest(fwd ? 1 : 0, pair(to, fwd ? 1 : 0));    // so the page under it can become the one it will uncover
    turnNow = { fwd, from: page, to };
    return true;
  }
  async function finish(done) {
    const { fwd, from, to } = turnNow;
    if (done) { await setRest(fwd ? 0 : 1, pair(to, fwd ? 0 : 1)); page = to; }
    else await setRest(fwd ? 1 : 0, pair(from, fwd ? 1 : 0));
    await frame();
    leaf.hidden = true; leaf.replaceChildren(); strips = [];
    cast[0].style.opacity = cast[1].style.opacity = 0;
    turnNow = null; busy = false;
    label(); warm([page - 1, page + 1]);
    if (queued) { const q = queued; queued = 0; turn(q); }
  }
  async function turn(dir) {
    if (busy) { if (turnNow) queued = dir; return; }
    const to = page + dir;
    if (to < 0 || to >= spreads) return;
    if (calm) { page = to; await Promise.all([setRest(0, pair(page, 0)), setRest(1, pair(page, 1))]); label(); return; }
    if (!(await begin(dir))) return;
    sound.play('flip');
    await run(dir > 0 ? 1 : 0, queued ? 420 : 760);
    await finish(true);
  }

  // ---- taking hold of a page ----
  let drag = null;
  spread.addEventListener('pointerdown', e => {
    if (busy || calm || e.button) return;
    const r = view.getBoundingClientRect(), side = sideways.matches ? e.clientY - (r.top + r.height / 2) : e.clientX - (r.left + r.width / 2);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dir: side > 0 ? 1 : -1, live: false, at: 0, when: performance.now(), speed: 0 };
  });
  spread.addEventListener('pointermove', e => {
    const r = view.getBoundingClientRect();
    spread.style.setProperty('--glare', ((e.clientX - r.left) / r.width * 70 + (e.clientY - r.top) / r.height * 40 - 30).toFixed(1) + 'deg');
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const pull = -(sideways.matches ? dy : dx) * drag.dir, across = Math.abs(sideways.matches ? dx : dy);   // toward the spine, and along it
    if (!drag.live) {
      if (pull < 10 || pull < across) return;
      const d = drag; d.live = 'lifting';
      try { spread.setPointerCapture(e.pointerId); } catch {}
      begin(d.dir).then(ok => {
        if (!ok) { if (drag === d) drag = null; return; }
        sound.play('flip');
        if (d.let) letGo(d, true); else d.live = true;
      });
      return;
    }
    if (drag.live !== true) return;
    const k = clamp((pull - 10) / (pw * 1.75), 0, 1), now = performance.now();
    drag.speed = (k - drag.at) / Math.max(1, now - drag.when); drag.at = k; drag.when = now;
    pose(drag.dir > 0 ? k : 1 - k);
  });
  async function letGo(d, flick) {
    const k = d.dir > 0 ? cur : 1 - cur, over = flick || k > 0.32 || d.speed > 0.0012;
    await run(over === (d.dir > 0) ? 1 : 0, 160 + 420 * (over ? 1 - k : k));
    await finish(over);
  }
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (d.live) quiet = performance.now() + 350;            // letting go of a page is not a tap on a disc
    if (d.live === true) letGo(d, false); else if (d.live === 'lifting') d.let = true;
  };
  spread.addEventListener('pointerup', release);
  spread.addEventListener('pointercancel', release);

  // ---- the discs ----
  const lift = (b, up) => { const d = restDisc(+b.dataset.slot); if (d) d.classList.toggle('is-up', up); if (up) { count.textContent = b.dataset.name; } else note(); };
  for (const b of hits) {
    b.addEventListener('pointerenter', () => { if (!busy) { lift(b, true); sound.play('hover'); } });
    b.addEventListener('pointerleave', () => lift(b, false));
    b.addEventListener('focus', () => lift(b, true));
    b.addEventListener('blur', () => lift(b, false));
    b.addEventListener('click', async () => {
      if (busy || performance.now() < quiet) return;
      const d = discs.find(x => x.id === b.dataset.id), disc = restDisc(+b.dataset.slot);
      if (!d) return;
      touch();
      busy = true;                                          // out of its sleeve, then the wallet is put down
      sound.play('slip');
      if (disc && !calm) { disc.classList.add('is-out'); await sleep(430); }
      dialog.close(); busy = false;
      pick(d);
    });
  }

  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  dialog.querySelector('#wallet-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    const d = { PageDown: 1, ArrowRight: 1, PageUp: -1, ArrowLeft: -1 }[e.key];
    if (d) { turn(d); e.preventDefault(); }
  });
  const lay = () => {
    measure(); rest.forEach((r, side) => r.replaceChildren(pageEl(pair(page, side), side)));
    spread.append(...(sideways.matches ? [1, 0, 3, 2] : [0, 1, 2, 3]).map(i => hits[i]));   // tabbed through in the order they read
    label();
  };
  sideways.addEventListener('change', () => { if (dialog.open && !busy) lay(); });

  async function open() {
    if (dialog.open || !canOpen()) return;
    await warm([page]);
    dialog.showModal();
    lay(); warm([page - 1, page + 1]);
    sound.play('flip');
  }

  return { open, turn, get isOpen() { return dialog.open; }, get page() { return page; }, get busy() { return busy; }, spreads };
}
