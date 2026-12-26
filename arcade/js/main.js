// Quarter Past Midnight: an arcade where every cabinet is one of the projects.
// Reads the same projects.json the bay does, so a new project gets a cabinet with no work
// here, and a changed project shows its current name, blurb, tags, link and captured screens.
import * as THREE from '../../vendor/three.min.js';
import { fuse } from './fuse.js';
import { mirrorBall } from './ball.js';
import { buildRoom } from './room.js';
import { buildCabinet, cabinetWidth, FORM_NAMES } from './cabinet.js';
import { presetFor } from './presets.js';
import { makeSound } from './music.js';
import { loadTexture, loadImage, loadManifest, loadModel, houseFiles, assetUrl } from './assets.js';
import { GTAOPass } from '../vendor/fx.min.js';
import { makeLightField } from './glow.js';
import { W as ROOM_W, H as ROOM_H } from './room.js';

const $ = s => document.querySelector(s);
const root = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const coarse = matchMedia('(pointer: coarse)').matches;
const ask = new URLSearchParams(location.search).get('q'); // ?q=high or ?q=low pins the picture quality
const low = ask === 'low' || ask !== 'high' && (coarse || Math.min(innerWidth, innerHeight) < 600 || (navigator.deviceMemory && navigator.deviceMemory <= 4));
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const sound = makeSound();
// motion starts as the visitor's system asks, and can be turned off or on in the floor guide
const fewer = matchMedia('(prefers-reduced-motion: reduce)'), setting = () => (store.get('qpm-calm') === null ? fewer.matches : store.get('qpm-calm') === '1');
let calm = setting(); root.classList.toggle('calm', calm); fewer.addEventListener?.('change', () => showSettings());
let letters = store.get('qpm-letters') !== '0'; // single-letter keys can be switched off, for people who talk to their computer
// what a sighted visitor sees happen, said for one who cannot
const say = text => { const el = $('#say'); el.textContent = ''; setTimeout(() => { el.textContent = text; }, 60); };

// ---------- the door ----------
// Ten presses every child of the 90s knows. Until they are made, nothing past the doors loads.
// Nothing on the page says so: no prompt, no progress lights. You know it or you were told.
// A phone has no keys, so it shows an unlabelled pad. With a keyboard the pad stays out of sight unless
// somebody tabs to it: a screen reader keeps the arrow and letter keys for itself and needs the buttons.
const CODE = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a'];
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', b: 'b', B: 'b', a: 'a', A: 'a' };
const door = { at: 0, open: false, waiters: [] };
$('#pad').hidden = false; $('#pad').classList.toggle('tucked', !coarse);
function press(k) {
  if (door.open) return;
  sound.start(assetUrl('music/room.mp3')); root.classList.add('noisy');
  const btn = document.querySelector(`#pad [data-k="${k}"]`); if (btn) { btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 120); }
  if (k === CODE[door.at]) { door.at++; sound.blip(door.at); }
  else { // a wrong press starts the count again (a run of ups is forgiven)
    const was = door.at; door.at = k === 'up' ? (was === 2 ? 2 : 1) : 0;
    if (was > 0 || k !== 'up') sound.buzz(); else sound.blip(1);
  }
  if (door.at === CODE.length) unlock(true);
}
function unlock(fresh) {
  if (door.open) return; door.open = true;
  store.set('qpm-door', '1');
  // projects' own cabinet files are only served to a browser that has been through the door
  document.cookie = `qpm_door=open; Max-Age=31536000; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  sound.start(assetUrl('music/room.mp3')); root.classList.add('noisy');
  $('#pad').hidden = true; const walk = $('#walk-in'), wait = !root.classList.contains('ready') && !root.classList.contains('no-gl');
  walk.hidden = !wait; walk.disabled = true; walk.textContent = 'Unlocking'; if (wait) say('Unlocking. One moment.'); // the room may still be on its way: say so, and go in when it is here
  door.waiters.forEach(f => f());
}
addEventListener('keydown', e => { if (!door.open && KEYS[e.key] && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); press(KEYS[e.key]); } });
$('#pad').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
if (store.get('qpm-door')) { // someone who has the code already just walks in (sound needs the press)
  $('#pad').hidden = true;
  const walk = $('#walk-in'); walk.hidden = false; walk.addEventListener('click', () => unlock(false));
}
const doorOpened = new Promise(res => door.waiters.push(res));

// the room's photographs: carpet, ceiling tile, mural, mall floor and ceiling, coin door, speaker grille
const names = ['carpet', 'wallcarpet', 'mallfloor', 'mallceil', 'coindoor', 'coindoor-glow', 'grille', 'paint', 'shutter', 'wood'];
// each surface also has a relief map (its "-n" file), so light rakes across pile, ribs, fissures and grout
const reliefs = ['carpet', 'wallcarpet', 'mallfloor', 'mallceil', 'grain', 'paint', 'shutter', 'wood'], packs = ['carpet', 'mallfloor', 'paint']; // a pack ("-arm") holds occlusion, roughness and metalness in one picture
const machines = ['pinball', 'ring', 'hoops', 'crane', 'racer', 'alley', 'plush', 'counter', 'prizewall', 'trinkets', 'change', 'hockey', 'controls', ...FORM_NAMES.map(f => 'cab-' + f)];
// everything the room is made of is asked for at once, up front; nothing waits for anything else
const plain = new URLSearchParams(location.search).has('plain');
const files = plain ? null : Promise.all([Promise.all(names.map(n => loadTexture(`room/${n}.jpg`))), Promise.all(reliefs.map(n => loadTexture(`room/${n}-n.jpg`, null, false))), Promise.all(packs.map(n => loadTexture(`room/${n}-arm.jpg`, null, false))), Promise.all(machines.map(loadModel)), loadManifest()])
  .then(([loaded, relief, pack, ms]) => ({ loaded, relief, pack, models: Object.fromEntries(ms.map((g, i) => [machines[i], g])) }));
const type = plain ? null : Promise.all(['900 italic 24px "Libre Franklin"', '900 24px "Libre Franklin"', '24px "Anton"', '24px "Michroma"', '24px "Mr Dafoe"', '24px "Alfa Slab One"', '24px "Luckiest Guy"', '900 24px "Cinzel"', '700 24px "UnifrakturCook"', '700 24px "Arimo"', '700 24px "Courier Prime"'].map(f => document.fonts.load(f).catch(() => {})));

// ---------- projects ----------
const projects = await fetch('../projects.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => []);
projects.sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))); // oldest by the door, as in the bay
const link = p => { const u = p.app ?? p.href; return u ? (/^https?:/.test(u) ? u : '../' + u) : null; };

// The floor guide: every project as a plain list. It is the keyboard and screen-reader
// way round the room, and the whole page when there is no WebGL.
$('#guide-list').innerHTML = projects.map((p, i) => `<li><h4>${esc(p.title)}</h4><p>${esc(p.blurb)}</p><div class="acts">
  <button type="button" data-walk="${i}">Walk to it<span class="vh">: ${esc(p.title)}</span></button>${link(p) ? `<a href="${esc(link(p))}" target="_blank" rel="noopener">Press start<span class="vh"> on ${esc(p.title)} (opens in a new tab)</span></a>` : ''}</div></li>`).join('');
const guide = $('#guide'), guideBtn = $('#guide-toggle');
function setGuide(open) { guide.hidden = !open; root.classList.toggle('guide-open', open); guideBtn.setAttribute('aria-expanded', String(open)); if (open) { document.exitPointerLock?.(); guide.scrollTop = 0; $('#guide-title').focus(); } }
guideBtn.addEventListener('click', () => setGuide(guide.hidden));
addEventListener('keydown', e => { if (e.key === 'Escape' && !guide.hidden) { setGuide(false); guideBtn.focus(); } });
const soundBtn = $('#sound'), setSound = on => { sound.setOn(on); store.set('qpm-sound', on ? '1' : '0'); soundBtn.classList.toggle('off', !on); soundBtn.textContent = on ? 'Sound on' : 'Sound off'; };
if (store.get('qpm-sound') === '0') setSound(false); soundBtn.addEventListener('click', () => setSound(!sound.on));
$('#how').textContent = coarse ? 'Drag from the lower left to walk. Drag anywhere else to look. Tap a cabinet to walk up to it, and tap it again to press start.' : 'Up and down arrows walk. Left and right arrows step from cabinet to cabinet. Enter presses start. W, A, S and D also walk, Q and E turn. Drag, or click, to look with the mouse. Escape closes this guide.';
function showSettings() { calm = setting(); root.classList.toggle('calm', calm); for (const [id, name, on] of [['#motion', 'Motion', !calm], ['#letters', 'Letter keys', letters]]) { $(id).textContent = `${name} ${on ? 'on' : 'off'}`; $(id).classList.toggle('off', !on); } }
$('#motion').addEventListener('click', () => { store.set('qpm-calm', calm ? '0' : '1'); showSettings(); });
$('#letters').addEventListener('click', () => { letters = !letters; store.set('qpm-letters', letters ? '1' : '0'); showSettings(); }); showSettings();

// ---------- WebGL, or not ----------
const canvas = $('#room');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' }); } catch { renderer = null; }
if (!renderer || plain) {
  root.classList.add('no-gl');
  await doorOpened; listOnly();
} else {
  await type;
  run().catch(e => { console.error(e); root.classList.add('no-gl'); doorOpened.then(listOnly); });
}

// no 3D: the floor guide is the page
function listOnly() { root.classList.remove('at-door'); $('#walk-in').hidden = true; guide.hidden = false; $('#guide-title').focus(); }

async function run() {
  let isShown; const shown = new Promise(res => { isShown = res; });
  const { loaded, relief, pack, models } = await files;
  const tex = Object.fromEntries(names.map((n, i) => [n, loaded[i]])); tex.coin = tex.coindoor; tex.coinGlow = tex['coindoor-glow'];
  tex.n = Object.fromEntries(reliefs.map((n, i) => [n, relief[i]])); tex.arm = Object.fromEntries(packs.map((n, i) => [n, pack[i]])); tex.low = low; tex.models = models;
  for (const t of [...loaded, ...relief, ...pack]) if (t) t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (!tex.carpet || !tex.wallcarpet || !tex.mallfloor || !tex.mallceil) throw new Error('room textures missing');
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  // real shadows from the track spots. Nothing in the room moves, so they are drawn once and kept
  renderer.shadowMap.enabled = !low; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  // A lit edge thinner than a pixel is caught by some pixels and missed by the next, and shows as a row of
  // white dots. Where a surface turns sharply within one pixel, hold its light down so the row does not show.
  // Lamps and screens are not touched
  THREE.ShaderChunk.opaque_fragment = `#ifdef STANDARD
    vec3 turn = fwidth(nonPerturbedNormal);
    float thin = smoothstep(0.12, 0.6, max(turn.x, max(turn.y, turn.z)));
    outgoingLight = min(outgoingLight - totalEmissiveRadiance, vec3(mix(1.1, 0.07, thin))) + totalEmissiveRadiance;
  #endif
  ` + THREE.ShaderChunk.opaque_fragment;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#050506'); scene.fog = new THREE.FogExp2('#08080a', .014);
  const camera = new THREE.PerspectiveCamera(58, 1, .08, 80); camera.rotation.order = 'YXZ';
  const presets = projects.map(presetFor);
  const room = buildRoom(scene, presets.map(cabinetWidth), low, tex);

  // ----- cabinets -----
  const shots = { list: {}, loaded: new Set() };
  const cabs = projects.map((p, i) => {
    const slot = room.slots[i], preset = presets[i], cab = buildCabinet(p, preset, tex), house = houseFiles(p.slug);
    if (house.art) loadImage(assetUrl(house.art)).then(img => { cab.houseSide = img; cab.setArt(img); }); else cab.setArt(null);
    cab.group.position.set(slot.x, 0, slot.z); cab.group.rotation.y = slot.rot; scene.add(cab.group);
    cab.index = i; cab.slot = slot;
    cab.view = { x: slot.x + slot.face * (cab.depthFront + cab.eye.dist), z: slot.z, yaw: slot.face * Math.PI / 2, pitch: Math.atan2(cab.eye.lookY - cab.eye.y, cab.eye.dist) * .8, y: cab.eye.y };
    cab.track = sound.addTrack(house.music ? assetUrl(house.music) : '', slot.x, slot.z);
    cab.hit.userData.cab = cab;
    return cab;
  });
  const targets = () => [...cabs.map(c => c.hit), ...room.clickable];

  // the house's own machines, between and beside the projects: made-up games playing themselves. They open
  // nothing, so they have no card and the arrow keys pass them by
  const owns = room.owns.map((o, i) => { const c = buildCabinet(o.project, o.preset, tex); c.setArt(null); c.group.position.set(o.x, 0, o.z); c.group.rotation.y = o.rot; scene.add(c.group); c.index = i + 3; c.slot = o; c.offset = i * 11.3; return c; });
  for (const v of room.voices) sound.addLoop(assetUrl(v.url), v.x, v.z, v.v);
  // everything still is joined up by material, so a full room costs no more to draw than a bare one did
  for (const c of [...cabs, ...owns]) fuse(c.group); fuse(room.group, room.loose);

  // art or a tune a project supplies for its own cabinet, once the door is open and only for cabinets you get near
  doorOpened.then(() => fetch('shots/index.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).then(j => { shots.list = j || {}; }).catch(() => {}));
  function wantShots(cab) {
    const slug = cab.project.slug; if (shots.loaded.has(slug)) return; const entry = shots.list[slug];
    if (!entry && !Object.keys(shots.list).length) return; // manifest not in yet
    shots.loaded.add(slug);
    // a project's own art and tune, if its repo supplies them, replace the house ones
    if (entry && (entry.sideArt || entry.marqueeArt)) Promise.all([entry.sideArt ? loadImage(`shots/${slug}/${entry.sideArt}`) : null, entry.marqueeArt ? loadImage(`shots/${slug}/${entry.marqueeArt}`) : null]).then(([s, m]) => cab.setArt(s || cab.houseSide, m));
    if (entry && entry.music && cab.track.audio && !cab.track.playing) cab.track.audio.src = `shots/${slug}/${entry.music}`;
  }

  // reflections: the furnished room, captured once into an environment map, so glass and
  // laminate pick up the tubes and screens around them
  const pmrem = new THREE.PMREMGenerator(renderer);
  const probeRT = new THREE.WebGLCubeRenderTarget(low ? 128 : 256, { type: THREE.HalfFloatType }), probe = new THREE.CubeCamera(.1, 60, probeRT);
  probe.position.set(2.15, 1.45, room.zFront - 5); // head height in the right-hand aisle, among the machines
  // a blank stand-in the same size as the real reflections. Without it every surface would need two programs on
  // the graphics card, one with reflections and one without, and those programs are most of the loading time
  const blank = pmrem.fromScene(new THREE.Scene(), 0, .1, 100, { size: low ? 128 : 256 }).texture; scene.environment = blank;
  const reflect = () => { const old = scene.environment; scene.environment = blank; probe.update(renderer, scene); const rt = pmrem.fromCubemap(probeRT.texture); scene.environment = rt.texture; scene.environmentIntensity = .7; if (old !== blank) old.dispose(); renderer.shadowMap.needsUpdate = true; };
  // everything solid throws and takes a shadow
  scene.traverse(o => { if (!o.isMesh) return; const mt = Array.isArray(o.material) ? o.material[0] : o.material, solid = !!mt && mt.isMeshStandardMaterial && !mt.transparent; o.castShadow = solid && !o.userData.flat; o.receiveShadow = solid && !o.userData.unshaded; });
  const ball = mirrorBall(scene, new THREE.Vector3(0, 2.52, room.island.z + room.island.hd - 2.9), () => room.power, () => calm);
  const gtao = low ? null : new GTAOPass(scene, camera, 4, 4);
  if (!low) {
    gtao.updateGtaoMaterial({ radius: .4, distanceExponent: 1.3, thickness: 1.4, scale: 1.25, samples: 16, distanceFallOff: 1, screenSpaceRadius: false });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
  }
  // the light the machines themselves throw on the room
  const field = makeLightField(renderer, scene, room, [...cabs.flatMap(c => c.lights), ...room.sources, ...owns.flatMap(c => c.lights)], ROOM_W, ROOM_H, low); field.gain = 1.9;
  // have the card prepare them all side by side while the door stands there, instead of one by one in the first frame
  const extras = new THREE.Scene(), sheetGeo = new THREE.PlaneGeometry(1, 1); for (const m of [field.material, gtao && gtao.gtaoMaterial, gtao && gtao.pdMaterial]) if (m) extras.add(new THREE.Mesh(sheetGeo, m));
  renderer.setRenderTarget(probeRT); const preparing = [renderer.compileAsync(scene, camera), renderer.compileAsync(extras, camera)]; renderer.setRenderTarget(null); await Promise.all(preparing);
  field.bake(room.power); reflect(); setTimeout(() => { field.bake(room.power, clock.elapsedTime); reflect(); }, 4500);

  // ----- post -----
  // drawn at four samples a pixel so edges are clean, then contact shading where surfaces meet
  const composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType }));
  composer.addPass(new THREE.RenderPass(scene, camera));
  if (!low) {
    // glass, nets and light cones are not solid: keep them out of the shading pass
    const draw = gtao.render.bind(gtao); let ghosts = null;
    gtao.render = (...a) => { ghosts = ghosts || []; if (!ghosts.done) { ghosts.length = 0; scene.traverse(o => { const mt = o.material; if (o.isMesh && mt && !Array.isArray(mt) && mt.transparent) ghosts.push(o); }); ghosts.done = performance.now() > settled; }
      const was = ghosts.map(o => o.visible); for (const o of ghosts) o.visible = false; draw(...a); ghosts.forEach((o, i) => { o.visible = was[i]; }); };
    composer.addPass(gtao);
  }
  const settled = performance.now() + 9000;
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), low ? .22 : .3, .5, .9); composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 80 : 58; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ----- you -----
  const tallView = innerWidth < innerHeight; // a phone held upright stands further back to take in the sign
  const me = { x: room.outside.x, y: room.outside.y, z: room.outside.z + (tallView ? 2.5 : 0), yaw: 0, pitch: tallView ? .1 : .06 };
  let glide = null, phase = 'door', focused = null, moved = false, tokens = 0;
  const keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0, sx: 0, sy: 0, t: 0 };
  const ease = t => 1 - Math.pow(1 - t, 3);
  function glideTo(to, dur, then) {
    let dy = to.yaw - me.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    glide = { from: { ...me }, to: { ...to, yaw: me.yaw + dy }, t: 0, dur: calm ? .001 : dur, then };
  }
  // walking to a cabinet goes round the island of machines in the middle, not through it
  function goTo(cab, then) {
    const to = cab.view, b = room.island, hw = b.hw + .45, z1 = b.z + b.hd + .95, z2 = b.z - b.hd - .95, pts = [];
    let hit = false; for (let k = 1; k < 16 && !hit; k++) { const x = me.x + (to.x - me.x) * k / 16, z = me.z + (to.z - me.z) * k / 16; hit = Math.abs(x) < hw && z < z1 - .4 && z > z2 + .4; }
    if (hit) {
      const ze = Math.abs(me.z - z1) + Math.abs(to.z - z1) < Math.abs(me.z - z2) + Math.abs(to.z - z2) ? z1 : z2;
      if (me.z < z1 && me.z > z2) pts.push({ x: me.x, z: ze }); // out of this aisle first
      pts.push({ x: Math.sign(to.x || 1) * Math.max(hw + .2, Math.abs(to.x)), z: ze });
    }
    const leg = k => {
      if (k === pts.length) return glideTo(to, Math.min(1.6, .5 + Math.hypot(to.x - me.x, to.z - me.z) * .11), then);
      const p = pts[k], d = Math.hypot(p.x - me.x, p.z - me.z);
      glideTo({ x: p.x, y: 1.62, z: p.z, yaw: Math.atan2(me.x - p.x, me.z - p.z), pitch: -.03 }, .3 + d * .2, () => leg(k + 1));
    };
    leg(0);
  }

  // ----- the instruction card -----
  const card = $('#card'), help = $('#help'), floor = $('#floor');
  let cardHadFocus = false; // stepping to the next cabinet from a card's button lands on the next card's button
  function setFocus(cab) {
    if (cab === focused) return; if (cab) cab.attract.cue(clock.elapsedTime); focused = cab; sound.setFocus(cab ? cab.track : null);
    if (card.contains(document.activeElement)) { cardHadFocus = true; floor.focus({ preventScroll: true }); }
    root.classList.toggle('has-card', !!cab);
    if (!cab) { card.hidden = true; return; }
    const p = cab.project, url = link(p);
    card.innerHTML = `<h2>${esc(p.title)}</h2><p class="blurb">${esc(p.blurb)}</p><p class="tags">${esc((p.tags || []).join('  /  '))}</p>
      <div class="row">${url ? `<a class="start" href="${esc(url)}" target="_blank" rel="noopener">Press start<span class="vh"> on ${esc(p.title)} (opens in a new tab)</span></a><span class="key" aria-hidden="true">${coarse ? 'Opens the app in a new tab' : 'or press Enter. Opens in a new tab'}</span>` : '<p class="closed">Out of order: this one has no page yet.</p>'}</div>`;
    card.hidden = false; card.scrollTop = 0; card.toggleAttribute('tabindex', false); if (!url && card.scrollHeight > card.clientHeight + 1) card.tabIndex = 0;
    say(`${p.title}. ${p.blurb} ${url ? (coarse ? 'Press start opens it in a new tab.' : 'Press Enter to start. It opens in a new tab.') : 'Out of order: this one has no page yet.'}`);
    const start = card.querySelector('.start'); start?.addEventListener('click', () => coinDrop(cab)); if (cardHadFocus) { cardHadFocus = false; start?.focus({ preventScroll: true }); }
  }
  function coinDrop(cab) { sound.coin(); cab.attract.insertCoin(clock.elapsedTime); cab.flash = clock.elapsedTime; }
  function startGame(cab) { const url = link(cab.project); if (!url) return; coinDrop(cab); window.open(url, '_blank', 'noopener'); }

  function giveTokens() { tokens += 4; sound.token(); sound.once(assetUrl('sound/tokens.mp3'), .5); const t = $('#tokens'); t.hidden = false; t.textContent = `TOKENS ${String(tokens).padStart(2, '0')}`; say(`Four tokens. You have ${tokens}.`); }
  const changeStop = { view: { x: room.change.x, z: room.change.z + 1.95, y: 1.62, yaw: 0, pitch: -.16 } }, atChange = () => Math.hypot(me.x - changeStop.view.x, me.z - changeStop.view.z) < 1.1 && Math.cos(me.yaw) > .6;

  // ----- input -----
  function interactAt(nx, ny) {
    ray.setFromCamera({ x: nx, y: ny }, camera);
    const h = ray.intersectObjects(targets(), false)[0]; if (!h || h.distance > 14) return false;
    const { cab, prop } = h.object.userData;
    if (cab) { if (focused === cab) startGame(cab); else goTo(cab); return true; }
    if (prop && h.distance < 6) {
      if (prop.kind === 'change') giveTokens();
      else if (prop.kind === 'claw') sound.servo();
      return true;
    }
    return false;
  }
  const ray = new THREE.Raycaster();
  addEventListener('keydown', e => {
    if (phase !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('.guide')) return; // the guide scrolls and tabs like any page
    const letter = e.key.length === 1 && e.key !== ' '; if (letter && !letters) return;
    const onButton = e.target.closest?.('button, a'), go = e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e';
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { // step from cabinet to cabinet
      e.preventDefault();
      const cur = focused ? focused.index : nearest().index - (e.key === 'ArrowRight' ? 1 : 0);
      goTo(cabs[(cur + (e.key === 'ArrowRight' ? 1 : -1) + cabs.length * 2) % cabs.length]);
    } else if (go && focused && !onButton) { e.preventDefault(); startGame(focused); }
    else if (go && !focused && !onButton && atChange()) { e.preventDefault(); giveTokens(); }
    else if (!(onButton && (e.key === ' ' || e.key === 'Enter'))) keys.add(e.key.toLowerCase());
    if (['ArrowUp', 'ArrowDown', ' '].includes(e.key) && !onButton) e.preventDefault();
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  const nearest = () => cabs.reduce((a, b) => (Math.hypot(b.view.x - me.x, b.view.z - me.z) < Math.hypot(a.view.x - me.x, a.view.z - me.z) ? b : a));

  canvas.addEventListener('pointerdown', e => {
    if (phase !== 'play') return;
    if (e.pointerType === 'touch' && e.clientX < innerWidth * .45 && e.clientY > innerHeight * .4 && stick.id === null) {
      stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0;
      const el = $('#stick'); el.style.left = e.clientX + 'px'; el.style.top = e.clientY + 'px'; el.classList.add('on'); el.firstElementChild.style.transform = '';
    } else if (look.id === null) { look.id = e.pointerId; look.x = look.sx = e.clientX; look.y = look.sy = e.clientY; look.t = performance.now(); }
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (document.pointerLockElement === canvas) { me.yaw -= e.movementX * .0022; me.pitch = Math.max(-1.1, Math.min(1.1, me.pitch - e.movementY * .0022)); glide = null; return; }
    if (e.pointerId === stick.id) {
      let dx = (e.clientX - stick.ox) / 46, dy = (e.clientY - stick.oy) / 46; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      stick.x = dx; stick.y = dy; $('#stick').firstElementChild.style.transform = `translate(${dx * 30}px, ${dy * 30}px)`;
    } else if (e.pointerId === look.id) {
      const k = e.pointerType === 'touch' ? .0052 : .0034;
      if (Math.hypot(e.clientX - look.sx, e.clientY - look.sy) > 6) { me.yaw -= (e.clientX - look.x) * k; me.pitch = Math.max(-1.1, Math.min(1.1, me.pitch - (e.clientY - look.y) * k)); glide = null; }
      look.x = e.clientX; look.y = e.clientY;
    }
  });
  const release = e => {
    if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('#stick').classList.remove('on'); }
    else if (e.pointerId === look.id) {
      look.id = null;
      if (e.type === 'pointerup' && Math.hypot(e.clientX - look.sx, e.clientY - look.sy) < 7 && performance.now() - look.t < 450) { // a tap or click
        const locked = document.pointerLockElement === canvas;
        const hit = locked ? interactAt(0, 0) : interactAt((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
        if (!hit && !locked && e.pointerType === 'mouse') canvas.requestPointerLock?.();
      }
    }
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  document.addEventListener('pointerlockchange', () => root.classList.toggle('locked', document.pointerLockElement === canvas));
  $('#guide-list').addEventListener('click', e => {
    const b = e.target.closest('[data-walk]'); if (!b) return;
    const cab = cabs[+b.dataset.walk]; setGuide(false);
    floor.focus({ preventScroll: true }); goTo(cab, () => { setFocus(cab); (card.querySelector('.start') || floor).focus({ preventScroll: true }); });
  });
  $('#walk-change').addEventListener('click', () => { setGuide(false); floor.focus({ preventScroll: true }); goTo(changeStop, () => say('At the change machine. ' + (coarse ? 'Tap it for four tokens.' : 'Press Enter for four tokens.'))); });

  // ----- through the doors -----
  Promise.all([doorOpened, shown]).then(() => {
    room.openDoors(1); sound.gate(); $('#walk-in').hidden = true;
    setTimeout(reflect, calm ? 300 : 2800); // the house lights are up by then: take the reflections again
    setTimeout(() => glideTo({ ...room.inside, yaw: 0, pitch: -.03 }, 3.6, () => {
      const lost = document.activeElement === document.body || document.activeElement.closest('.door'); phase = 'play'; root.classList.remove('at-door'); if (lost) floor.focus({ preventScroll: true });
      canvas.setAttribute('aria-label', 'Inside a 1990s arcade: cabinets along both walls and down the middle, a prize counter at the back. The floor guide lists everything here.');
      say('The door is open and you are inside the arcade. ' + (coarse ? 'The floor guide button lists every cabinet.' : 'Left and right arrows step from cabinet to cabinet. The floor guide button lists them all.'));
      help.hidden = false;
      help.textContent = coarse ? 'Left thumb walks. Drag to look. Tap a cabinet to walk up to it.' : 'W A S D walks. Drag or click to look. Left and right arrows step from cabinet to cabinet.';
      setTimeout(() => help.classList.add('gone'), 14000);
    }), calm ? 0 : 2300); // wait for the grille to clear head height
  });

  // ----- every frame -----
  const clock = new THREE.Clock(); let frame = 0, running = true, slow = 1 / 60, steppedAt = 0, step = low ? 2 : 0, bad = 0, crawl = 0;
  const steps = [
    () => { if (gtao) gtao.enabled = false; },                                   // contact shading
    () => { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.isLight) o.castShadow = false; if (o.material) [].concat(o.material).forEach(mt => { mt.needsUpdate = true; }); }); }, // shadows
    () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); resize(); }, // sharpness
    () => { room.cheap(); },                                                       // the mall floor's reflection, the light beams
    () => { renderer.setPixelRatio(1); resize(); bloom.enabled = false; },
  ];
  function stepDown() { if (step < steps.length) steps[step++](); }
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { clock.getDelta(); sound.resume(); requestAnimationFrame(tick); } else sound.suspend(); });
  const fwd = new THREE.Vector3(), machinesLit = [...cabs, ...owns];
  function tick() {
    if (!running) return; requestAnimationFrame(tick);
    const raw = clock.getDelta(), dt = Math.min(.05, raw), t = clock.elapsedTime; frame++;
    // if the machine cannot hold a steady picture, give up the costliest effect, one step at a time
    // a machine that takes a third of a second a frame, twice running, is not having a loading hitch: act at once
    if (!ask && frame > 4) { crawl = raw > .35 ? crawl + 1 : 0; if (crawl >= 2) { crawl = 0; steppedAt = t; stepDown(); } }
    if (!ask && frame > 20) {
      if (raw < .25) slow = slow * .96 + raw * .04;             // a steady low frame rate
      bad = raw > .08 ? bad + 1 : 0;                           // or several very long frames in a row, which is not a loading hitch
      if ((slow > 1 / 26 && t - steppedAt > 3) || bad >= 5) { steppedAt = t; slow = 1 / 60; bad = 0; stepDown(); }
    }

    if (glide) {
      glide.t += dt / glide.dur; const k = ease(Math.min(1, glide.t)), a = glide.from, b = glide.to;
      me.x = a.x + (b.x - a.x) * k; me.z = a.z + (b.z - a.z) * k; me.y = a.y + ((b.y ?? 1.62) - a.y) * k; me.yaw = a.yaw + (b.yaw - a.yaw) * k; me.pitch = a.pitch + (b.pitch - a.pitch) * k;
      if (glide.t >= 1) { const then = glide.then; glide = null; then && then(); }
    }
    if (phase === 'play') {
      let mx = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + stick.x, mz = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - stick.y;
      const turn = (keys.has('q') ? 1 : 0) - (keys.has('e') && !focused ? 1 : 0); if (turn) { me.yaw += turn * dt * 1.9; glide = null; }
      const m = Math.hypot(mx, mz);
      if (m > .05) {
        glide = null; if (m > 1) { mx /= m; mz /= m; }
        const sp = 2.7 * dt, s = Math.sin(me.yaw), c = Math.cos(me.yaw);
        me.x += (c * mx - s * mz) * sp; me.z += (-s * mx - c * mz) * sp; me.y += (1.62 - me.y) * Math.min(1, dt * 6);
        if (!moved) { moved = true; setTimeout(() => help.classList.add('gone'), 2500); }
      }
      if (!glide) {
        me.x = Math.max(-room.bounds.x, Math.min(room.bounds.x, me.x)); me.z = Math.max(room.bounds.zMin, Math.min(room.bounds.zMax, me.z));
        for (const b of room.blocks) { // walk round the island and the big games, not through them
          const dx = me.x - b.x, dz = me.z - b.z, px = b.hw + .35 - Math.abs(dx), pz = b.hd + .35 - Math.abs(dz);
          if (px > 0 && pz > 0) { if (px < pz) me.x += Math.sign(dx || 1) * px; else me.z += Math.sign(dz || 1) * pz; }
        }
      }
      // standing in front of a cabinet and facing it: its card comes up
      let best = null, bd = 1.05; fwd.set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw));
      for (const cab of cabs) { const d = Math.hypot(cab.view.x - me.x, cab.view.z - me.z); if (d < bd && fwd.x * -cab.slot.face > .55) { bd = d; best = cab; } }
      if (!glide || best) setFocus(best);
    }
    const bob = phase === 'door' && !calm && !glide ? Math.sin(t * .8) * .012 : 0;
    camera.position.set(me.x, me.y + bob, me.z); camera.rotation.set(me.pitch, me.yaw, 0);
    sound.listen(me.x, me.z, me.yaw, phase === 'play');

    // screens: only the ones you could be looking at are redrawn, a few times a second
    fwd.set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw));
    let drawn = 0; // a couple of screens a frame at most
    for (const cab of machinesLit) {
      const dx = cab.slot.x - me.x, dz = cab.slot.z - me.z, d = Math.hypot(dx, dz), ahead = (dx * fwd.x + dz * fwd.z) / (d || 1);
      const vis = d < (low ? 8 : 12) && (ahead > .15 || d < 2.5);
      if (vis && phase === 'play' && !cab.offset && cab.offset !== 0) wantShots(cab);
      const every = cab === focused ? 2 : d < 5 ? 4 : 8;
      if (vis && (frame + cab.index) % every === 0 && (cab === focused || drawn++ < 2)) { cab.attract.draw(calm ? cab.attract.poster(cab.index) : t + (cab.offset || 0), false); cab.screenTex.needsUpdate = true; }
      cab.screenMat.uniforms.time.value = t; cab.screenMat.uniforms.calm.value = calm ? 1 : 0;
      const fl = t - (cab.flash ?? -9); if (cab.slotMat.emissiveMap) cab.slotMat.emissiveIntensity = !calm && fl < .8 && Math.floor(fl * 5) % 2 ? 5 : 1.6;
    }
    room.tick(t, calm, dt); ball.tick(t);
    if (frame > 5 && field.due(t, room.power, phase === 'play' && step === 0)) field.bake(room.power, t);
    composer.render(dt);
  }
  requestAnimationFrame(tick); root.classList.add('ready'); isShown();
  // for the capture script and tests
  window.__arcade = { owns, get quality() { return step; }, field, scene, me, cabs, room, goTo, renderer, get phase() { return phase; }, get focused() { return focused; } };
}
