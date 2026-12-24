// The Workbench: the same projects as the bay, projected on a bench as holograms.
// Reads ../projects.json, the gallery list the bay reads, so the two never differ.
import * as THREE from '../../vendor/three.min.js';
import { createSound, createVoice } from './sound.js';

const $ = s => document.querySelector(s);
const root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 860px), (pointer: coarse)').matches;
const SITE = new URL('../', document.baseURI);
const site = p => new URL(p, SITE).href;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')); } catch { return false; }
}

// ---------- data: the gallery list, and whether this device has answered the buoy ----------
let [projects, pass] = await Promise.all([
  fetch(site('projects.json'), { cache: 'no-cache' }).then(r => r.json()).then(l => l.sort((a, b) => String(a.date).localeCompare(String(b.date)))).catch(() => []),
  fetch(site('unlock'), { cache: 'no-store' }).then(r => (r.ok ? r.json() : {})).then(j => j.pass === true).catch(() => false),
]);

// what opening a project means: the app itself where there is one, else its page
function launchOf(p) {
  if (!p.href) return null;
  if (!pass) return { href: site(''), label: 'Answer the buoy to open it', locked: true };
  return p.app != null ? { href: site(p.app), label: 'Launch the app' } : { href: site(p.href), label: 'Open the project' };
}

// ---------- the list: every project by name, for keyboards, screen readers and no-WebGL ----------
const indexEl = $('#index'), indexList = $('#index-list'), indexBtn = $('#index-btn');
function renderIndex(where = () => '') {
  indexList.innerHTML = projects.map((p, i) => {
    const go = launchOf(p);
    return `<li><span><button type="button" class="name" data-i="${i}">${esc(p.title)}</button> <span class="where">${esc(where(i))}</span></span>${go && !go.locked ? `<a href="${esc(go.href)}" target="_blank" rel="noopener">${esc(go.label)}<span class="vh">: ${esc(p.title)}</span></a>` : ''}</li>`;
  }).join('');
}
renderIndex();

if (!webglOK() || !projects.length) {
  root.classList.add('no-gl'); root.classList.remove('is-booting');
  indexEl.hidden = false;
  $('#index-title').textContent = projects.length ? 'Projects' : 'The project list did not load. Try again in a moment.';
  indexList.querySelectorAll('.name').forEach(b => b.replaceWith(Object.assign(document.createElement('span'), { className: 'name', textContent: b.textContent })));
  throw new Error('The Workbench: no WebGL here, showing the plain list.');
}

// ---------- the scene ----------
const { createStage, MAX_PADS } = await import('./stage.js');
const { Holo, setLabelFont } = await import('./holo.js');
const { islandModel } = await import('./island.js');
const FONT = '"Chakra Petch", sans-serif';
await Promise.race([Promise.all([document.fonts.load(`500 40px ${FONT}`), document.fonts.load(`600 40px ${FONT}`), document.fonts.load(`300 40px ${FONT}`)]), new Promise(r => setTimeout(r, 2500))]);
setLabelFont(FONT);

const canvas = $('#bench');
const stage = await createStage(canvas, { phone, calm });
const { scene, camera, rig, tableU } = stage;
const sound = createSound(), voice = createVoice();
await stage.resize(innerWidth, innerHeight);

const say = t => { $('#say').textContent = ''; requestAnimationFrame(() => { $('#say').textContent = t; }); };
const firstSentence = s => (String(s).match(/^.*?[.!?](\s|$)/)?.[0] || String(s)).trim();

// every project's hologram is its island from the bay: the model that says what it is, on its own land
const holos = [];
for (const [i, p] of projects.entries()) {
  const h = new Holo(p, islandModel(p, i), { accent: p.table?.accent });
  h.index = i; h.root.visible = false;
  scene.add(h.root); holos.push(h);
  if (i % 3 === 2) await new Promise(r => setTimeout(r));   // let the page breathe while they are made
}

// ---------- where things stand ----------
const STAGE_R = () => tableU.uStage.value;
let mini = 0.5, focusSize = 1.3;
function layout() {
  const { size, portrait } = stage;
  const n = holos.length;
  tableU.uStage.value = portrait ? 1.25 : 1.5;
  focusSize = portrait ? 2.5 : 3.9;
  const rx = size.x / 2 - (portrait ? 0.78 : 1.0), rz = size.y / 2 - (portrait ? 0.95 : 0.9);
  // even steps along the ellipse, by arc length
  const pts = [], STEPS = 720; let total = 0; const acc = [0];
  for (let s = 1; s <= STEPS; s++) {
    const a0 = (s - 1) / STEPS * 6.2832, a1 = s / STEPS * 6.2832;
    total += Math.hypot(Math.sin(a1) * rx - Math.sin(a0) * rx, Math.cos(a1) * rz - Math.cos(a0) * rz); acc.push(total);
  }
  let j = 0;
  for (let i = 0; i < n; i++) {
    const want = ((i + 0.5) / n) * total;
    while (acc[j] < want) j++;
    const a = j / STEPS * 6.2832 + Math.PI; // start at the back, go round
    pts.push(new THREE.Vector2(Math.sin(a) * rx, Math.cos(a) * rz));
  }
  mini = Math.min(portrait ? 0.9 : 1.12, total / n * 0.78);
  // oldest project front and centre-left, running clockwise, newest beside it
  holos.forEach((h, i) => { h.slot = pts[(i + Math.floor(n / 2)) % n]; });
}
layout();

let focused = null, hot = null, sel = -1, stageHot = 0;
const TIP = 0.24;   // the open island tips its far side up a little, towards whoever is looking
const binned = [];
const onTable = h => h.state !== 'binned' && h.state !== 'leaving' && h.state !== 'off';

// ---------- the readout ----------
const card = $('#card'), apartBtn = $('#apart-btn');
// with a readout open, the picture eases aside to leave it room
const shiftFor = on => rig.shiftTo.set(on && !stage.portrait && innerWidth > 860 ? 0.035 : 0, on && (stage.portrait || innerWidth <= 860) ? 0.03 : 0);
function showCard(h) {
  shiftFor(true);
  const p = h.project, go = launchOf(p);
  $('#card-title').textContent = p.title;
  $('#card-tags').textContent = (p.tags || []).join(', ');
  $('#card-blurb').textContent = p.blurb || '';
  $('#card-go').innerHTML = !go ? '<span class="locked">Not published yet.</span>'
    : go.locked ? `<span class="locked">This device hasn't answered the buoy, so the app stays shut.</span><a class="go" href="${esc(go.href)}">${esc(go.label)}</a>`
    : `<a class="go" href="${esc(go.href)}" target="_blank" rel="noopener">${esc(go.label)}</a>`;
  apartBtn.setAttribute('aria-pressed', 'false'); apartBtn.textContent = 'Pull apart';
  card.hidden = false; root.classList.add('has-card');
  card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
}
function hideCard() { shiftFor(false); card.hidden = true; root.classList.remove('has-card'); }
card.addEventListener('click', e => { if (e.target.closest('a.go[target]')) sound.play('launch'); });

function renderBin() {
  $('#bin').hidden = !binned.length;
  $('#bin-list').innerHTML = binned.map(h => `<li><button type="button" data-i="${h.index}">Bring back ${esc(h.project.short || h.project.title)}</button></li>`).join('')
    + (binned.length > 1 ? '<li><button type="button" data-all>Bring everything back</button></li>' : '');
  renderIndex(i => (holos[i].state === 'binned' || holos[i].state === 'leaving' ? 'in the bin' : holos[i] === focused ? 'open' : ''));
}

// ---------- verbs ----------
function focus(h, { quiet } = {}) {
  if (!onTable(h)) restore(h, { quiet: true });
  if (focused && focused !== h) sendHome(focused, { quiet: true });
  focused = h; h.state = h.state === 'building' ? 'building' : 'going'; h.after = 'stage'; h.dest = new THREE.Vector2(0, 0); h.destState = 'stage';
  h.explodeTo = 0; h.idle = 0; h.pitchTo = TIP;
  rig.closeTo = 1;
  showCard(h);
  if (!quiet) sound.play('open');
  voice.say(`${h.project.title}. ${firstSentence(h.project.blurb || '')}`);
  say(`${h.project.title} is open at the centre.`);
  renderBin();
}
function unfocus() {
  if (!focused) return;
  focused = null; rig.closeTo = 0;
  hideCard();
}
function sendHome(h, { quiet } = {}) {
  const was = h === focused;
  if (was) unfocus();
  h.state = 'going'; h.dest = h.slot.clone(); h.destState = 'rest'; h.explodeTo = 0; h.pitchTo = 0;
  if (was && !quiet) { sound.play('close'); say(`${h.project.title} is back in its place.`); }
  renderBin();
}
function bin(h, dir = new THREE.Vector2(0, -1)) {
  if (!onTable(h)) return;
  if (h === focused) unfocus();
  if (hot === h) hot = null;
  h.scatter(dir.clone().normalize().multiplyScalar(Math.min(3.2, 1.2 + dir.length() * 0.25)));
  binned.push(h);
  sound.play('bin'); voice.say(`${h.project.title} is in the bin.`);
  say(`${h.project.title} thrown away. Bring it back from the Thrown away list.`);
  renderBin();
}
function restore(h, { quiet } = {}) {
  const i = binned.indexOf(h); if (i < 0) return;
  binned.splice(i, 1);
  h.pos.copy(h.slot); h.vel.set(0, 0); h.sizeTo = h.size = mini; h.explodeTo = 0; h.u.uExplode.value = 0;
  h.assemble('rest');
  if (!quiet) { sound.play('back'); voice.say(`${h.project.title} is back on the bench.`); say(`${h.project.title} is back on the bench.`); }
  renderBin();
}
function setApart(v) {
  if (!focused) return;
  const was = focused.explodeTo > 0.3;
  focused.explodeTo = THREE.MathUtils.clamp(v, 0, 1);
  const now = focused.explodeTo > 0.3;
  if (now !== was) { sound.play(now ? 'apart' : 'together'); apartBtn.setAttribute('aria-pressed', String(now)); apartBtn.textContent = now ? 'Put together' : 'Pull apart'; }
}
apartBtn.addEventListener('click', () => setApart(focused && focused.explodeTo > 0.3 ? 0 : 1));
$('#put-btn').addEventListener('click', () => focused && sendHome(focused));
$('#bin-btn').addEventListener('click', () => focused && bin(focused, new THREE.Vector2(1, -0.4)));
$('#bin-list').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-all')) [...binned].forEach((h, i) => setTimeout(() => restore(h, { quiet: i > 0 }), i * 120));
  else restore(holos[+b.dataset.i]);
});
function reset() {
  unfocus();
  [...binned].forEach(h => restore(h, { quiet: true }));
  holos.forEach(h => { if (h.state !== 'building') { h.state = 'going'; h.dest = h.slot.clone(); h.destState = 'rest'; h.explodeTo = 0; h.pitchTo = 0; } });
  sound.play('back'); say('The bench is back as it was.');
}
$('#reset-btn').addEventListener('click', reset);

// ---------- the list panel ----------
function openIndex(v, { focusList } = {}) {
  indexEl.hidden = !v; indexBtn.setAttribute('aria-expanded', String(v));
  if (v && focusList) indexList.querySelector('button')?.focus();
  if (!v && indexEl.contains(document.activeElement)) indexBtn.focus();
}
indexBtn.addEventListener('click', () => openIndex(indexEl.hidden));
$('#index-close').addEventListener('click', () => openIndex(false));
$('#skip').addEventListener('click', e => { e.preventDefault(); if (powered) openIndex(true, { focusList: true }); else openWallet(); });
indexList.addEventListener('click', e => {
  const b = e.target.closest('button.name'); if (!b) return;
  focus(holos[+b.dataset.i]);
  if (phone) openIndex(false);
  $('#card-title').focus({ preventScroll: true });
});
indexList.addEventListener('focusin', e => { const b = e.target.closest('button.name'); if (b) { sel = +b.dataset.i; } });
indexList.addEventListener('focusout', () => { sel = -1; });

// ---------- sound, voice ----------
const soundBtn = $('#sound-btn'), voiceBtn = $('#voice-btn');
// the record itself: the owner's own file, played when the right disc goes in
// The record. It is one ordinary sound file played by one ordinary player, and nothing about it
// passes through the page's sound system: a phone silences that with its ring switch and will not
// let a page turn a player down, so anything cleverer loses the music there. Instead the files in
// record/ already hold everything that has to happen in time with the music (they are made by
// tools/workbench/make-record.sh): a greeting spoken over the count-in, its last word ending as
// the guitar comes in at RIFF_AT, and from SETTLE seconds the music eased down to a quarter.
// There is one file for each part of the day, because the greeting differs.
const music = new Audio(); music.preload = 'none';
const RIFF_AT = 5.755, SETTLE = 20;
const GREETINGS = { morning: 1.4, afternoon: 1.75, evening: 1.59 };       // how long each greeting runs
const partOfDay = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : 'evening'; };
const record = { part: null, greeted: null, settled: false };              // which record is on, and what has happened in it so far
let recordWatch = 0, primed = false;
// A browser only lets sound start from a tap, and the record starts some seconds after the tap that
// chose it. So that tap starts the player and stops it again at once (every record opens on silence),
// after which the page may start it whenever it likes.
const setRecord = () => { const part = partOfDay(); if (record.part !== part) { record.part = part; music.src = new URL(`record/${part}.mp3`, document.baseURI).href; primed = false; } };
function readyMusic() {
  if (!music.paused) return;
  setRecord();
  if (primed) return;
  music.muted = false; music.volume = 1;
  const start = music.play();
  if (start) start.then(() => { if (!record.playing) { music.pause(); music.currentTime = 0; } primed = true; }).catch(() => {});
}
// what the page does alongside the record: the greeting's words for anyone who cannot hear them, and the table's own noise
function followRecord() {
  record.greeted = null; record.settled = false;
  sound.ambience(0.25, 0.4);                                               // it makes way for the opening
  clearInterval(recordWatch);
  recordWatch = setInterval(() => {
    if (music.paused) return;
    const t = music.currentTime;
    if (record.greeted === null && t >= RIFF_AT - GREETINGS[record.part]) { record.greeted = record.part; say(`Good ${record.part}, Sir.`); }
    if (!record.settled && t >= SETTLE) { record.settled = true; sound.ambience(3.2, 3); }    // and comes up as the record steps back
    if (record.settled) clearInterval(recordWatch);
  }, 100);
}
function playRecord() {
  setRecord();
  record.playing = true;
  music.muted = false; music.volume = 1;
  try { music.currentTime = 0; } catch {}
  followRecord();
  return music.play().catch(() => {});
}
// A device that left the right record in comes back to a lit bench with that record still in the stereo.
// A browser will not let it be heard until the visitor has touched the page, so it starts at their first
// tap, click or key (or at once, where the browser allows). The Sound button stops it, as ever.
let waiting = null;
const TOUCHES = ['pointerup', 'touchend', 'click', 'keydown'];
const stopWaiting = () => { if (waiting) { TOUCHES.forEach(ev => removeEventListener(ev, waiting, true)); waiting = null; } };
function resumeRecord() {
  let trying = false;
  waiting = touch => {
    if (!powered || record.playing) return stopWaiting();
    if (trying) return;
    trying = true;
    if (touch) sound.prime();
    setRecord();
    music.muted = false; music.volume = 1;
    const start = music.play();
    if (!start) { trying = false; return; }
    start.then(() => { stopWaiting(); if (!powered) return music.pause(); record.playing = true; setSound(true); followRecord(); }, () => { trying = false; });   // refused: not a touch the browser counts; the next one may be
  };
  TOUCHES.forEach(ev => addEventListener(ev, waiting, true));
  waiting();
}
function stopRecord() { stopWaiting(); clearInterval(recordWatch); record.playing = false; music.pause(); try { music.currentTime = 0; } catch {} sound.ambience(1, 1); }
function setSound(v) { sound.set(v); soundBtn.setAttribute('aria-pressed', String(v)); gate.setKnob(v); if (!v) music.pause(); else if (powered && music.src && !music.ended) music.play().catch(() => {}); }
soundBtn.addEventListener('click', () => { const v = !sound.on; setSound(v); if (v && music.paused) sound.play(powered ? 'open' : 'clunk'); });
if (!voice.ok) voiceBtn.hidden = true;
voiceBtn.addEventListener('click', () => {
  const v = !voice.on; voice.set(v); voiceBtn.setAttribute('aria-pressed', String(v));
  const n = holos.filter(onTable).length;
  if (v) voice.say(focused ? `Voice on. ${focused.project.title} is open.` : `Voice on. ${n} projects on the bench.`);
});

// ---------- pointing: mouse, touch and hands all come through here ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitV = new THREE.Vector3(), sphere = new THREE.Sphere();
function castTo(x, y) { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); }
function tableAt(x, y) { castTo(x, y); return ray.ray.intersectPlane(plane, hitV) ? new THREE.Vector2(hitV.x, hitV.z) : null; }
function pick(x, y) {
  castTo(x, y);
  // the islands themselves, nearest first: what you see is what you take
  const live = holos.filter(h => onTable(h) && !(h.state === 'building' && h.t < 0.4));
  // (the small ones before the open one, which is big enough to stand in front of half the bench)
  const small = live.filter(h => h !== focused);
  for (const h of live) h.hit.updateWorldMatrix(true, false);
  const hit = ray.intersectObjects(small.map(h => h.hit), false)[0];
  if (hit) return { type: 'body', holo: small.find(h => h.hit === hit.object) };
  if (focused && live.includes(focused) && ray.intersectObject(focused.hit, false)[0]) return { type: 'body', holo: focused };
  // then the rings they stand on (easier to hit on a phone), the small ones before the open one
  const onGlass = ray.ray.intersectPlane(plane, hitV) ? hitV.clone() : null;
  if (onGlass) {
    for (const h of live) if (h !== focused && Math.hypot(onGlass.x - h.pos.x, onGlass.z - h.pos.y) < Math.max(0.32, h.size * h.foot * 1.15)) return { type: 'pad', holo: h };
    if (focused && live.includes(focused) && Math.hypot(onGlass.x - focused.pos.x, onGlass.z - focused.pos.y) < tableU.uStage.value * 1.12) return { type: 'pad', holo: focused };
  }
  return null;
}

const pointers = new Map();
function gateAt(x, y) { return gate.pick(x, y); }
function pDown(id, x, y) {
  const hit = powered ? pick(x, y) : null;
  const p = { id, x, y, x0: x, y0: y, t0: performance.now(), travel: 0, mode: powered ? 'orbit' : 'gate', holo: null };
  const thing = hit ? null : gateAt(x, y);
  if (thing || !powered) { p.mode = 'gate'; p.what = thing; pointers.set(id, p); return p; }
  const spinning = [...pointers.values()].find(q => q.mode === 'spin' || q.mode === 'pinch');
  if (spinning && focused) { // a second finger or hand on the open project: pull apart and twist
    p.mode = 'pinch'; spinning.mode = 'pinch'; p.holo = spinning.holo = focused;
    const d = Math.hypot(x - spinning.x, y - spinning.y);
    p.pinch = spinning.pinch = { d0: Math.max(30, d), a0: Math.atan2(y - spinning.y, x - spinning.x), e0: focused.explodeTo, yaw0: focused.yaw };
  }
  else if (hit && hit.holo === focused && hit.type === 'body' && focused.state === 'stage') { p.mode = 'spin'; p.holo = focused; focused.yawVel = 0; focused.idle = 0; }
  else if (hit) {
    const h = hit.holo, at = tableAt(x, y) || h.pos.clone();
    p.mode = 'move'; p.holo = h; p.off = h.pos.clone().sub(at); p.target = h.pos.clone(); p.wasFocused = h === focused;
    h.state = 'held';
    sound.play('grab');
  }
  pointers.set(id, p);
  return p;
}
function pMove(id, x, y) {
  const p = pointers.get(id); if (!p) return;
  const dx = x - p.x, dy = y - p.y;
  p.travel += Math.hypot(dx, dy); p.x = x; p.y = y;
  if (p.mode === 'move') {
    if (p.wasFocused && p.travel > 8 && focused === p.holo) unfocus();
    const at = tableAt(x, y);
    if (at) { p.target.copy(at).add(p.off); const lim = Math.max(stage.size.x, stage.size.y); p.target.clampLength(0, lim); }
  } else if (p.mode === 'spin') {
    const h = p.holo; h.yaw += dx * 0.009; h.pitchTo = THREE.MathUtils.clamp(h.pitchTo + dy * 0.004, -0.2, 1.0);
    h.yawVel = h.yawVel * 0.6 + (dx * 0.009 / 0.016) * 0.4; h.idle = 0;
  } else if (p.mode === 'pinch') {
    const o = [...pointers.values()].find(q => q !== p && q.mode === 'pinch');
    if (o && focused) {
      const d = Math.hypot(p.x - o.x, p.y - o.y), a = Math.atan2(p.y - o.y, p.x - o.x) + (p.pinch.flip ? Math.PI : 0);
      setApart(p.pinch.e0 + (d / p.pinch.d0 - 1) * 0.9);
      let da = a - p.pinch.a0; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832;
      if (Math.abs(da) < 1.5) focused.yaw = p.pinch.yaw0 - da;
      focused.idle = 0;
    }
  }
}
function pUp(id) {
  const p = pointers.get(id); if (!p) return;
  pointers.delete(id);
  const click = p.travel < 9 && performance.now() - p.t0 < 500;
  if (p.mode === 'move') {
    const h = p.holo;
    if (click) {
      if (h === focused) { h.state = 'going'; h.dest = new THREE.Vector2(); h.destState = 'stage'; }
      else focus(h);
    } else { h.state = 'free'; h.vel.clampLength(0, 16); sound.play('drop'); }
  }
  else if (p.mode === 'pinch') { for (const q of pointers.values()) if (q.mode === 'pinch') { q.mode = 'spin'; } }
  else if (p.mode === 'gate' && click) {
    if (p.what === 'knob') soundBtn.click();
    else if (p.what === 'wallet' || (p.what === 'stereo' && !powered)) openWallet();
    else if (p.what === 'stereo' && powered) powerOff();
  }
}
function pHover(x, y) {
  const thing = gateAt(x, y);
  gate.hover(thing);
  if (!powered || thing && !pick(x, y)) { if (hot) hot = null; return thing ? { type: 'gate', what: thing } : null; }
  const hit = pick(x, y);
  const h = hit ? hit.holo : null;
  if (h !== hot) { hot = h; if (h) sound.play('hover'); }
  return hit;
}

canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  pDown(e.pointerId, e.clientX, e.clientY);
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pMove(e.pointerId, e.clientX, e.clientY);
  else if (e.pointerType === 'mouse') {
    const hit = pHover(e.clientX, e.clientY);
    canvas.style.cursor = !hit ? 'default' : hit.type === 'gate' ? 'pointer' : hit.holo === focused && hit.type === 'body' ? 'ew-resize' : 'grab';
    rig.sway.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
  }
});
const lift = e => { pUp(e.pointerId); canvas.style.cursor = 'default'; if (e.pointerType !== 'mouse') hot = null; };
canvas.addEventListener('pointerup', lift);
// On a touch screen a tap ends with a 'click' aimed at whatever is under the finger by then. If the tap on the bench
// has just put something there (the wallet opening, an open project's card), that click must not land on it.
let benchTapAt = -1e9;
canvas.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') benchTapAt = performance.now(); });
addEventListener('click', e => { if (e.target !== canvas && e.detail > 0 && performance.now() - benchTapAt < 500) { e.stopPropagation(); e.preventDefault(); benchTapAt = -1e9; } }, true);
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pointers.size) { hot = null; rig.sway.set(0, 0); } });
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  if (!powered) return;
  const hit = pick(e.clientX, e.clientY);
  if (focused && (hit?.holo === focused || focused.explodeTo > 0.02 && !hit)) setApart(focused.explodeTo - e.deltaY * 0.0016);
}, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---------- keys ----------
function step(d) {
  const live = holos.filter(h => onTable(h) && h !== focused);
  if (!live.length) return;
  const cur = live.findIndex(h => h.index === sel);
  const h = live[(cur + d + live.length) % live.length];
  sel = h.index; say(h.project.title);
  sound.play('hover');
}
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const t = e.target, typing = t.closest?.('input, textarea, select');
  if (typing) return;
  const onControl = t.closest?.('button, a');
  if (!powered) return;
  if (e.key === 'Escape') {
    if (!indexEl.hidden) openIndex(false); else if (focused) sendHome(focused);
    return;
  }
  if (indexEl.contains(t)) return; // the list is its own keyboard
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const d = e.key === 'ArrowRight' ? 1 : -1;
    if (focused) { focused.yawVel = d * 2.4; focused.idle = 0; } else step(d);
    e.preventDefault();
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    if (focused) { focused.pitchTo = THREE.MathUtils.clamp(focused.pitchTo + (e.key === 'ArrowDown' ? 0.15 : -0.15), -0.2, 1.0); e.preventDefault(); }
  } else if (e.key === 'Enter' && !onControl) {
    if (!focused && sel >= 0) { focus(holos[sel]); sel = -1; }
  } else if ((e.key === 'x' || e.key === 'X') && focused) setApart(focused.explodeTo > 0.3 ? 0 : 1);
  else if ((e.key === 'Delete' || e.key === 'Backspace') && !onControl) {
    const h = focused || holos[sel]; if (h) { bin(h, new THREE.Vector2(1, -0.4)); sel = -1; }
  }
});

// ---------- hands (opt-in; the camera picture never leaves the page) ----------
const handsBtn = $('#hands-btn'), handsNote = $('#hands-note');
let hands = null;
if (!navigator.mediaDevices?.getUserMedia) handsBtn.hidden = true;
handsBtn.addEventListener('click', async () => {
  if (hands) { hands.stop(); hands = null; handsBtn.setAttribute('aria-pressed', 'false'); handsNote.hidden = true; return; }
  handsBtn.disabled = true; handsNote.hidden = false; handsNote.textContent = 'Starting the camera. The picture stays on this device.';
  try {
    const { startHands } = await import('./hands.js');
    hands = await startHands($('#hands-view'), {
      down: (id, x, y) => pDown(id, x, y), move: (id, x, y) => pMove(id, x, y), up: id => pUp(id),
      hover: (x, y) => { pHover(x, y); rig.sway.set(x / innerWidth * 2 - 1, y / innerHeight * 2 - 1); },
      lost: () => { handsNote.hidden = false; handsNote.textContent = 'Hold a hand up where the camera can see it.'; },
      found: () => { handsNote.textContent = 'Pinch finger and thumb to grab. Let go to release. Two hands pull a project apart.'; setTimeout(() => { if (hands) handsNote.hidden = true; }, 6000); },
    });
    handsBtn.setAttribute('aria-pressed', 'true');
    handsNote.textContent = 'Hold a hand up where the camera can see it.';
  } catch (err) {
    console.warn('The Workbench: hands not available.', err);
    handsNote.textContent = err?.name === 'NotAllowedError' ? 'The camera was not allowed, so hands are off. Mouse and touch still work.' : 'Hand tracking could not start on this device. Mouse and touch still work.';
    setTimeout(() => { if (!hands) handsNote.hidden = true; }, 7000);
  }
  handsBtn.disabled = false;
});

// ---------- the loop ----------
const tmp = new THREE.Vector2();
let last = performance.now(), time = 0, slow = 0, frames = 0, lowered = 0;
function tick(now) {
  const raw = (now - last) / 1000; last = now;
  advance(Math.min(0.05, raw), raw, !walletEl.open);   // nothing behind the open wallet changes, so nothing is drawn there
  requestAnimationFrame(tick);
}
function advance(dt, raw = dt, draw = true) {
  time += dt;
  const ease = k => 1 - Math.exp(-k * dt);
  const hx = stage.size.x / 2, hz = stage.size.y / 2, R = STAGE_R();
  let nearStage = 0, fastest = 0;

  for (const p of pointers.values()) {
    if (p.mode !== 'move') continue;
    const h = p.holo;
    // a spring between the hand and the thing: it lags, then catches up
    h.vel.x += ((p.target.x - h.pos.x) * 170 - h.vel.x * 22) * dt;
    h.vel.y += ((p.target.y - h.pos.y) * 170 - h.vel.y * 22) * dt;
    h.pos.addScaledVector(h.vel, dt);
    if (h.pos.length() < R * 1.05) nearStage = 1;
  }

  for (const h of holos) {
    if (h.state === 'off' || h.state === 'binned') continue;
    const isSel = h.index === sel, isHot = h === hot || isSel;
    h.hot = isHot || h.state === 'held' ? 1 : h === focused ? 0.35 : 0;
    h.open = h === focused;
    if (h.state === 'free') {
      h.pos.addScaledVector(h.vel, dt);
      h.vel.multiplyScalar(Math.exp(-2.3 * dt));
      const sp = h.vel.length(); fastest = Math.max(fastest, sp);
      const out = Math.abs(h.pos.x) > hx + 0.1 || Math.abs(h.pos.y) > hz + 0.1;
      if (out && sp > 1.4) { bin(h, h.vel); continue; }
      // the lip of the bench turns back anything not thrown hard enough
      if (Math.abs(h.pos.x) > hx - h.size * 0.6) h.vel.x -= Math.sign(h.pos.x) * (Math.abs(h.pos.x) - hx + h.size * 0.6) * 60 * dt;
      if (Math.abs(h.pos.y) > hz - h.size * 0.6) h.vel.y -= Math.sign(h.pos.y) * (Math.abs(h.pos.y) - hz + h.size * 0.6) * 60 * dt;
      // the centre draws in whatever drifts over it
      const d = h.pos.length();
      if (d < R && sp < 6) { h.vel.addScaledVector(h.pos, -14 * dt); if (sp < 2.2 || d < R * 0.35) { focus(h); continue; } }
      if (sp < 0.07 && !out) { h.state = 'rest'; h.slot = h.pos.clone(); }
    } else if (h.state === 'going') {
      h.pos.lerp(h.dest, ease(5.5)); h.vel.set(0, 0);
      if (h.pos.distanceTo(h.dest) < 0.01) { h.pos.copy(h.dest); h.state = h.destState; }
    } else if (h.state === 'building' && h === focused) h.pos.lerp(tmp.set(0, 0), ease(5.5));

    const st = h === focused && h.state !== 'held';
    const back = focused && !st && h.state !== 'held' ? 0.7 : 1; // with a project open, the others step back
    h.sizeTo = st ? focusSize : h.state === 'held' ? mini * 1.18 : mini * (isHot ? 1.12 : 1) * back;
    h.dimTo = back < 1 && !isHot ? 0.42 : 1;
    h.hoverTo = st ? (stage.portrait ? 0.5 : 0.72) : h.state === 'held' ? 0.4 : isHot ? 0.22 : 0.1;
    h.lean.lerp(tmp.set(THREE.MathUtils.clamp(h.vel.x * 0.05, -0.4, 0.4), THREE.MathUtils.clamp(h.vel.y * 0.05, -0.4, 0.4)), ease(10));
    // a slab turned edge-on can't be read, so left alone it only sways; one you have spun keeps its spin a while, then comes back to face you
    h.idle += dt;
    const spun = pointers.size && [...pointers.values()].some(p => p.holo === h && (p.mode === 'spin' || p.mode === 'pinch'));
    if (spun) h.yawVel *= Math.exp(-12 * dt);
    else {
      h.yawVel *= Math.exp(-(st ? 1.3 : 3) * dt);
      if (!st || h.idle > 6) {
        const want = st || calm ? 0 : Math.sin(time * 0.45 + h.index * 1.7) * 0.22 - Math.atan2(h.pos.x, 9) * 0.7;
        let d = (want - h.yaw) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832;
        h.yaw += d * ease(st ? 1.2 : 2.2);
      }
    }
    h.update(dt, time, { calm });
  }

  // things at rest make room for each other
  for (let i = 0; i < holos.length; i++) for (let j = i + 1; j < holos.length; j++) {
    const a = holos[i], b = holos[j];
    if ((a.state !== 'rest' && a.state !== 'free') || (b.state !== 'rest' && b.state !== 'free')) continue;
    tmp.copy(b.pos).sub(a.pos); const d = tmp.length(), min = (a.size * a.foot + b.size * b.foot) * 1.05;
    if (d < min && d > 1e-4) { tmp.multiplyScalar((min - d) / d * 0.5 * Math.min(1, dt * 10)); a.pos.sub(tmp); b.pos.add(tmp); if (a.state === 'rest') a.slot.copy(a.pos); if (b.state === 'rest') b.slot.copy(b.pos); }
  }
  // nothing but the open project rests on the centre ring
  for (const h of holos) if (h.state === 'rest' && focused && h !== focused) { const d = h.pos.length(), min = R + h.size * h.foot * 1.1; if (d < min) { h.pos.multiplyScalar(1 + (min - d) / Math.max(d, 0.01) * Math.min(1, dt * 6)); h.slot.copy(h.pos); } }

  stageHot += ((nearStage ? 1 : 0) - stageHot) * ease(8);
  tableU.uStageHot.value = stageHot;
  const pads = tableU.uPads.value; let n = 0;
  for (const h of holos) if (h.root.visible && n < MAX_PADS) pads[n++].set(h.pos.x, h.pos.y, h.light, h.size * h.foot);
  for (; n < MAX_PADS; n++) pads[n].z = 0;
  sound.slide(fastest);

  gate.update(dt);
  if (calm) rig.sway.set(0, 0);
  stage.frame(dt, time, draw);

  // a machine that can't keep up gets a lighter picture rather than a slow one
  if (draw && time > 4 && lowered < 3) { frames++; slow += raw; if (frames === 90) { if (slow / 90 > 0.03 && stage.lowerQuality()) lowered++; frames = 0; slow = 0; } }
}

// ---------- the stereo: nothing comes on until the right record goes in ----------
const { createGate, loadDiscs } = await import('./gate.js');
const discs = await loadDiscs().catch(() => []);
const gate = await createGate(stage, discs, { sound, calm });
const gatebar = $('#gatebar'), gateLine = $('#gate-line'), walletEl = $('#wallet');
// which record this device left playing; whether it is the right one is the server's to say
const memory = { get: () => { try { return localStorage.getItem('wb-on'); } catch { return null; } }, set: v => { try { v ? localStorage.setItem('wb-on', v) : localStorage.removeItem('wb-on'); } catch {} } };
const askRecord = disc => fetch(new URL('record', document.baseURI), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ disc: disc.id }) })
  .then(r => (r.ok ? r.json() : {})).then(j => j.on === true).catch(() => false);

let powered = false, misses = 0;

function powerOn({ instant } = {}) {
  powered = true;
  root.classList.remove('is-gate'); gatebar.hidden = true;
  rig.gateTo = 0; if (instant) rig.gate = 0;
  stage.setPower(1, instant); gate.setLamp(0.3);
  holos.forEach((h, i) => {
    h.pos.copy(h.slot); h.vel.set(0, 0); h.size = h.sizeTo = mini; h.explodeTo = 0; h.u.uExplode.value = 0;
    setTimeout(() => { if (powered) { h.assemble('rest'); if (i % 4 === 0) sound.play('build'); } }, calm || instant ? 250 + i * 60 : 1500 + i * 120);
  });
  renderBin();
  if (!instant) { say(`The bench is on. ${holos.length} projects are on it.`); setTimeout(() => voice.say(`The bench is on. ${holos.length} projects.`), 1800); }
}
async function powerOff() {
  if (!powered || gate.busy) return;
  powered = false; memory.set(null); misses = 0;
  stopRecord();
  unfocus(); openIndex(false); hot = null; sel = -1;
  binned.length = 0;
  for (const h of holos) { if (h.root.visible && h.state !== 'leaving') h.scatter(new THREE.Vector2((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6)); }
  setTimeout(() => { if (!powered) holos.forEach(h => { h.state = 'off'; h.root.visible = false; }); }, 1200);
  renderBin();
  sound.play('down');
  stage.setPower(0); rig.gateTo = 1;
  root.classList.add('is-gate'); gatebar.hidden = false;
  gateLine.textContent = 'The bench is off.';
  await gate.eject();
}
$('#eject-btn').addEventListener('click', powerOff);

// the wallet (js/wallet.js), and what happens to the disc taken out of it
const { createWallet } = await import('./wallet.js');
async function putIn(disc) {
  if (powered) { // a different record while the bench is on: the stereo takes it, and the bench goes dark unless it is the one
    if (disc.id === gate.loaded?.id) return;
    await powerOff();
  }
  gateLine.textContent = `${disc.title} goes in.`;
  const ok = await gate.insert(disc, askRecord(disc));
  if (ok === null) return;
  if (ok) {
    pass = true; memory.set(disc.id);
    gateLine.textContent = `${disc.title} is playing. The bench is coming on.`;
    setSound(true); // the right record is heard, whatever the sound switch said; the switch now turns it off
    playRecord();
    setTimeout(() => powerOn(), calm ? 0 : 900);
  } else {
    misses++;
    gateLine.textContent = `${disc.title} played. The bench stays dark.`;
  }
}
// browsers only let sound start from a tap, and the record starts long after the tap that chose it: so the tap readies both
const wallet = createWallet({ dialog: walletEl, discs, sound, calm, pick: putIn, touch: () => { readyMusic(); sound.prime(); }, canOpen: () => !gate.busy });
function openWallet() { gate.warm(); wallet.open(); }
$('#wallet-btn').addEventListener('click', openWallet);

addEventListener('resize', () => {
  const was = stage.portrait;
  stage.resize(innerWidth, innerHeight);
  if (was !== stage.portrait) { layout(); holos.forEach(h => { if (h.state === 'rest') { h.state = 'going'; h.dest = h.slot.clone(); h.destState = 'rest'; } }); }
});

// ---------- lights up ----------
root.classList.remove('is-booting');
// a device that left the right record playing, and still holds the pass it earned, comes straight back to a lit bench
const left = discs.find(d => d.id === memory.get());
if (left && pass) { await gate.preload(left); powerOn({ instant: true }); resumeRecord(); }
else { rig.gate = rig.gateTo = 1; gatebar.hidden = false; gate.setLamp(1); }
requestAnimationFrame(t => { last = t; tick(t); });

// for the browser tests, and for anyone curious in the console
window.__bench = { wallet, music, sound, record, RIFF_AT, warp(sec) { for (let i = 0; i < sec * 30; i++) advance(1 / 30, 1 / 30, false); }, holos, focus, bin, restore, sendHome, setApart, reset, stage, gate, discs, powerOn, powerOff, openWallet, pDown, pMove, pUp, get focused() { return focused; }, get powered() { return powered; }, get pass() { return pass; } };
