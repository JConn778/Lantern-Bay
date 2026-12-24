// The house machines: games that fill the floor between the projects, as a real arcade's
// own stock would. They are not projects and open nothing. Each is modelled in Blender and
// gets its pictures, colours and lamps here; every word on every machine is set here too.
import * as THREE from '../../vendor/three.min.js';
import { toTexture, seeded } from './art.js';
import { drawLogo } from './logo.js';
import { tileText } from './tilefont.js';

const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); return c; };
const lamp = (canvas, k = .9) => { const m = new THREE.MeshBasicMaterial({ map: toTexture(canvas), toneMapped: false }); m.color.setScalar(k); return m; };
const GROT = '"Arimo", sans-serif';
const glass = new THREE.MeshStandardMaterial({ color: '#dfeaf0', transparent: true, opacity: .1, roughness: .12, metalness: 0, depthWrite: false });
const cover = (g, img, x, y, w, h) => { const s = Math.max(w / img.width, h / img.height), dw = img.width * s, dh = img.height * s; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); g.restore(); };
// red seven-segment digits behind smoked plastic
function digits(g, str, x, y, h, color = '#ff2a1a') {
  const w = h * .56, t = h * .13, seg = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  for (const ch of String(str)) {
    const on = seg[ch] || ''; const S = { a: [t, 0, w - 2 * t, t], b: [w - t, t, t, h / 2 - 1.5 * t], c: [w - t, h / 2 + t / 2, t, h / 2 - 1.5 * t], d: [t, h - t, w - 2 * t, t], e: [0, h / 2 + t / 2, t, h / 2 - 1.5 * t], f: [0, t, t, h / 2 - 1.5 * t], g: [t, h / 2 - t / 2, w - 2 * t, t] };
    for (const k in S) { g.fillStyle = on.includes(k) ? color : 'rgba(255,60,40,.08)'; g.fillRect(x + S[k][0], y + S[k][1], S[k][2], S[k][3]); }
    x += w * 1.28;
  }
}

// ---------- pinball: a sloped cabinet on four legs, a playfield under glass, a lit backbox ----------
const TABLES = [
  { title: 'MOON MOTEL', voice: 'fatserif', art: 'moon-motel', year: 1981, body: '#141a4a', ink: ['#e8922a', '#e9e2c8'], field: ['#1c2f7a', '#e8c23a', '#d8562c'], dmd: 'VACANCY' },
  { title: 'GRAVEYARD SHIFT', voice: 'steel', art: 'graveyard-shift', year: 1989, body: '#101014', ink: ['#b81d18', '#2a4fb0'], field: ['#16161c', '#b81d18', '#d9c23a'], dmd: 'CLOCK IN' },
  { title: 'LAST CALL LANES', voice: 'script', art: 'last-call-lanes', year: 1992, body: '#0d3b3f', ink: ['#e8792a', '#f1e6c8'], field: ['#0f6a6e', '#e8792a', '#f1e6c8'], dmd: 'TEN PIN' },
];
// the playfield's print: what is silk-screened on the board. The parts that stand on it are modelled.
function playfield(t) {
  return paint(512, 1160, (g, w, h) => {
    const r = seeded('pf ' + t.title), [a, b, c] = t.field, k = w / 256;
    g.fillStyle = '#d9b25a'; g.fillRect(0, 0, w, h); g.fillStyle = a; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * .6); g.quadraticCurveTo(w / 2, h * .8, 0, h * .6); g.fill();
    g.strokeStyle = '#141414'; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(0, h * .6); g.quadraticCurveTo(w / 2, h * .8, w, h * .6); g.stroke();
    g.fillStyle = '#1b1b1e'; g.fillRect(w - 44 * k, 80 * k, 44 * k, h); // the shooter lane
    g.fillStyle = c; g.beginPath(); g.arc(w * .46, h * .36, 58 * k, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 4 * k; g.stroke(); g.fillStyle = b; g.beginPath(); g.arc(w * .46, h * .36, 30 * k, 0, 7); g.fill(); g.stroke();
    for (let i = 0; i < 8; i++) { g.save(); g.translate(w * .46, h * .36); g.rotate(i * Math.PI / 4); g.fillStyle = i % 2 ? '#f4efe2' : c; g.beginPath(); g.moveTo(0, -34 * k); g.lineTo(9 * k, -54 * k); g.lineTo(-9 * k, -54 * k); g.fill(); g.restore(); }
    // lit inserts: a row of arrows up the middle, rounds by the lanes, a ladder of rectangles
    const insert = (x, y, col, kind) => { g.fillStyle = col; g.strokeStyle = '#111'; g.lineWidth = 2.5 * k; g.beginPath(); if (kind === 0) g.arc(x, y, 11 * k, 0, 7); else if (kind === 1) { g.moveTo(x, y - 15 * k); g.lineTo(x + 12 * k, y + 10 * k); g.lineTo(x - 12 * k, y + 10 * k); g.closePath(); } else g.rect(x - 15 * k, y - 7 * k, 30 * k, 14 * k); g.fill(); g.stroke(); };
    for (let i = 0; i < 5; i++) insert(w * .46, h * (.5 + i * .045), i === 1 ? '#fff6c0' : [b, c][i % 2], 1);
    for (let i = 0; i < 4; i++) { insert(w * (.14 + i * .05), h * (.56 + i * .03), i === 2 ? '#fff6c0' : b, 0); insert(w * (.8 - i * .05), h * (.56 + i * .03), c, 0); }
    for (let i = 0; i < 5; i++) insert(w * (.2 + i * .13), h * .12, i === 3 ? '#fff6c0' : '#f4efe2', 2);
    for (let i = 0; i < 26; i++) { const x = r() * (w - 60 * k), y = r() * h * .56, s = (3 + r() * 5) * k; g.fillStyle = 'rgba(244,239,226,.75)'; g.beginPath(); for (let q = 0; q < 10; q++) { const an = q * Math.PI / 5 - Math.PI / 2, rr = q % 2 ? s * .42 : s; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.fill(); }
    g.fillStyle = '#111'; g.font = `700 ${15 * k}px ${GROT}`; g.textAlign = 'center'; g.fillText('SPECIAL WHEN LIT', w * .46, h * .465); g.fillText('SHOOT AGAIN', w * .46, h * .79);
  });
}
function backglass(t, img) {
  return paint(768, 548, (g, w, h) => {
    g.fillStyle = t.body; g.fillRect(0, 0, w, h); if (img) cover(g, img, 0, 0, w, h);
    drawLogo(g, t.title, { x: 50, y: 16, w: w - 100, h: 160 }, t.voice);
    g.font = `700 11px ${GROT}`; g.fillStyle = '#e9e4d2'; g.textAlign = 'right'; g.fillText(`\u00a9 ${t.year} MIDNITE MFG. CO.  ALL RIGHTS RESERVED`, w - 14, h - 10);
  });
}
function display(t) { // the dot-matrix score display: orange gas-plasma dots
  return paint(372, 104, (g, w, h) => {
    g.fillStyle = '#120600'; g.fillRect(0, 0, w, h);
    const d = paint(92, 25, (q) => { tileText(q, t.dmd, 46, 2, '#fff', 'bold', 1, 'center'); tileText(q, 'CREDITS 0', 46, 14, '#fff', 'plain', 1, 'center'); }), px = d.getContext('2d').getImageData(0, 0, 92, 25).data;
    for (let y = 0; y < 25; y++) for (let x = 0; x < 92; x++) { g.fillStyle = px[(y * 92 + x) * 4 + 3] > 90 ? '#ff8a1a' : '#3a1600'; g.beginPath(); g.arc(4 + x * 4, 4 + y * 4, 1.5, 0, 7); g.fill(); }
  });
}
function stencil(t, w, h) { // cabinet sides: two-colour sprayed stencils on a flat ground
  return paint(w, h, (g) => {
    g.fillStyle = t.body; g.fillRect(0, 0, w, h); const r = seeded('st ' + t.title);
    g.fillStyle = t.ink[0]; g.beginPath(); g.moveTo(0, h * .7); g.lineTo(w, h * .2); g.lineTo(w, h * .42); g.lineTo(0, h * .92); g.fill();
    g.fillStyle = t.ink[1]; g.beginPath(); g.moveTo(0, h * .62); g.lineTo(w, h * .12); g.lineTo(w, h * .17); g.lineTo(0, h * .67); g.fill();
    for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h * .5, s = 8 + r() * 16; g.fillStyle = t.ink[i % 2]; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? s * .42 : s; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  });
}
const upright = c => { const x = toTexture(c); x.flipY = false; return x; }; // a model exported from Blender reads its pictures top-down
const bulb = (c, k = 1) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); m.color.multiplyScalar(k); return m; };
// copy a machine built in Blender, swapping in its pictures and lamps and recolouring its tinted parts
function dress(model, swap, tint = {}) {
  const grp = new THREE.Group(), made = {}; if (!model) return grp;
  const m = model.clone(true);
  m.traverse(o => { if (!o.isMesh) return; const n = o.material.name;
    if (swap[n]) o.material = swap[n];
    else if (tint[n]) { made[n] = made[n] || Object.assign(o.material.clone(), { name: n }); made[n].color.set(tint[n]); o.material = made[n]; } });
  grp.add(m); return grp;
}

// The table itself is built in Blender (tools/arcade/models/pinball.py): cabinet, legs, rails,
// the parts on the playfield, the backbox. Here it gets its pictures and its colours.
export function buildPinball(i, tex, img) {
  const t = TABLES[i % TABLES.length];
  const bb = lamp(backglass(t, img), .9), dmd = lamp(display(t), 1), pfTex = upright(playfield(t)); bb.map.flipY = dmd.map.flipY = false;
  const pf = new THREE.MeshStandardMaterial({ map: pfTex, roughness: .28, emissive: '#ffffff', emissiveMap: pfTex, emissiveIntensity: .3 });
  const side = new THREE.MeshStandardMaterial({ map: upright(stencil(t, 512, 160)), roughness: .5 });
  const grp = dress(tex.models.pinball, { art_backglass: bb, art_dmd: dmd, art_playfield: pf, art_sideL: side, art_sideR: side, glass, lamp_red: bulb('#ff3018'), lamp_start: bulb('#ffd870') }, { tint_body: t.body, tint_cap: t.ink[1], tint_plastic: t.ink[0] });
  return { group: grp, setArt(im) { bb.map = upright(backglass(t, im)); bb.needsUpdate = true; }, art: t.art,
    lights: [{ group: grp, at: [0, 1.6, -.42], n: [0, 0, 1], u: [.33, 0, 0], v: [0, .25, 0], mat: bb, k: 60 }, { group: grp, at: [0, 1.0, 0], n: [0, 1, 0], u: [.24, 0, 0], v: [0, 0, .58], mat: pf, k: 14 }] };
}

// ---------- hoops: a caged lane, a ramp that rolls the balls back, a scoreboard over the hoop ----------
// Built in Blender (tools/arcade/models/hoops.py).
export function buildHoops(i, tex) {
  const col = i % 2 ? '#1d3684' : '#b81d18';
  const face = paint(1024, 400, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c22a'; g.fillRect(0, 262, w, 16); g.fillStyle = '#f4efe2'; g.fillRect(0, 284, w, 5); drawLogo(g, 'LAST SECOND SHOT', { x: 90, y: 12, w: w - 180, h: 236 }, 'varsity');
    g.fillStyle = '#f4efe2'; g.font = `700 32px ${GROT}`; g.textAlign = 'center'; g.fillText('1 TOKEN  \u00b7  40 SECONDS  \u00b7  BEAT 30 FOR A BONUS ROUND', w / 2, 334); g.font = `700 20px ${GROT}`; g.fillText('DO NOT CLIMB ON RAMP.  ONE PLAYER PER LANE.', w / 2, 374); });
  const board = paint(512, 360, (g, w, h) => { g.fillStyle = '#ece8dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8541c'; g.lineWidth = 13; g.strokeRect(160, 128, 192, 142); g.fillStyle = '#1d3684'; g.font = `700 20px ${GROT}`; g.textAlign = 'center'; g.fillText('QPM AMUSEMENTS INC.', w / 2, 330); });
  const score = paint(768, 216, (g, w, h) => { g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9d5c8'; g.font = `700 28px ${GROT}`; g.textAlign = 'center'; ['TIME', 'SCORE', 'HIGH'].forEach((s, k) => g.fillText(s, 144 + k * 240, 42)); digits(g, '00', 78, 66, 116); digits(g, '00', 318, 66, 116); digits(g, ['64', '58'][i % 2], 558, 66, 116, '#f0c22a'); });
  const cord = toTexture(paint(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 3.4; for (let k = -64; k < 128; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); g.beginPath(); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); } }), [16, 11]);
  const net = new THREE.MeshBasicMaterial({ map: cord, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: '#2c2c30' }), brd = lamp(board, .62), sc = lamp(score, .95); brd.map.flipY = sc.map.flipY = false;
  const grp = dress(tex.models.hoops, { net, art_board: brd, art_score: sc, art_face: new THREE.MeshStandardMaterial({ map: upright(face), roughness: .45 }), lamp_red: bulb('#ff3018'), lamp_start: bulb('#ffd870'), lamp_flood: bulb('#fff1d6') }, { tint_lam: col });
  return { group: grp, lights: [{ group: grp, at: [0, 2.3, -.95], n: [0, 0, 1], u: [.34, 0, 0], v: [0, .1, 0], mat: sc, k: 30 }, { group: grp, at: [0, 2.1, -1.0], n: [0, -.8, .6], u: [.27, 0, 0], v: [0, 0, .04], color: new THREE.Color(.9, .8, .6), k: 34 }] };
}

// ---------- stop the light: one lamp runs round a ring; hit the button when it is on the jackpot ----------
// Built in Blender (tools/arcade/models/ring.py); the sixty lamps are added here because they run.
export function buildRing(tex) {
  const N = 60, R = .6;
  const skirt = paint(3072, 512, (g, w, h) => { g.fillStyle = '#3a1f7a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c22a'; g.fillRect(0, 40, w, 18); g.fillStyle = '#0f8f96'; g.fillRect(0, 66, w, 40);
    for (let k = 0; k < 3; k++) { const x = (k + .5) * w / 3; drawLogo(g, 'ROUND TRIP', { x: x - 330, y: 130, w: 660, h: 200 }, 'fatserif'); // one title between each pair of stations
      g.fillStyle = '#f4efe2'; g.font = `700 35px ${GROT}`; g.textAlign = 'center'; g.fillText('STOP THE LIGHT ON THE JACKPOT', x, 396); g.font = `700 21px ${GROT}`; g.fillText('1 TOKEN PER PLAY  \u00b7  TICKETS PAID AT EACH STATION', x, 440); } });
  const VAL = [2, 4, 2, 6, 2, 4, 10, 2, 4, 2, 6, 25], top = paint(1024, 1024, (g, w) => { g.translate(w / 2, w / 2); g.fillStyle = '#0c0c0e'; g.beginPath(); g.arc(0, 0, 512, 0, 7); g.fill();
    for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, jack = k === 0, v = jack ? 100 : VAL[k % 12]; g.save(); g.rotate(a); g.fillStyle = jack ? '#c8161f' : v >= 10 ? '#0f8f96' : k % 2 ? '#2a175c' : '#3a1f7a'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 500, -Math.PI / 2 - Math.PI / N, -Math.PI / 2 + Math.PI / N); g.fill(); g.fillStyle = jack ? '#fff6c0' : '#f4efe2'; g.font = `700 ${jack ? 24 : 26}px ${GROT}`; g.textAlign = 'center'; g.fillText(String(v), 0, -452); g.restore(); }
    g.fillStyle = '#0c0c0e'; g.beginPath(); g.arc(0, 0, 395, 0, 7); g.fill(); g.strokeStyle = '#f0c22a'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 395, 0, 7); g.stroke(); });
  const band = paint(512, 128, (g, w, h) => { g.fillStyle = '#c8161f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c22a'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); g.fillStyle = '#fff6c0'; g.font = `400 54px "Anton", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 0; k < 2; k++) g.fillText('JACKPOT', w / 4 + k * w / 2, h / 2 + 4); });
  const beacon = bulb('#ff3a22'), sign = lamp(band, .9); sign.map.flipY = false;
  const grp = dress(tex.models.ring, { glass, art_band: sign, art_skirt: new THREE.MeshStandardMaterial({ map: upright(skirt), roughness: .45 }), art_deck: new THREE.MeshStandardMaterial({ map: upright(top), roughness: .3 }),
    lamp_a: bulb('#e23b2e', .85), lamp_b: bulb('#f0c22a', .85), lamp_c: bulb('#35a968', .85), lamp_beacon: beacon });
  // the lamps
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.019, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), N), D = new THREE.Object3D();
  for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2; D.position.set(Math.sin(a) * R, .845, -Math.cos(a) * R); D.updateMatrix(); bulbs.setMatrixAt(k, D.matrix); }
  const dim = new THREE.Color('#6a4410'), hot = new THREE.Color('#fff2c0').multiplyScalar(1.5), jack = new THREE.Color('#ff3a22'), tail = new THREE.Color('#c98a2a');
  const show = at => { for (let k = 0; k < N; k++) { const d = (at - k + N) % N; bulbs.setColorAt(k, d === 0 ? hot : d < 4 ? tail.clone().lerp(dim, d / 4) : k === 0 ? jack : dim); } bulbs.instanceColor.needsUpdate = true; };
  show(7); grp.add(bulbs);
  return { group: grp, lights: [{ group: grp, at: [0, .9, 0], n: [0, 1, 0], u: [.6, 0, 0], v: [0, 0, .6], color: new THREE.Color(.5, .3, .08), k: 14 }, { group: grp, at: [0, 1.4, 0], n: [0, 0, 0], u: [.2, 0, 0], v: [0, .08, 0], color: new THREE.Color(.78, .05, .04), k: 30 }],
    tick(t, calm) { if (calm) return; // the lamp runs, slows now and then as if someone had just missed
      const cyc = t % 9, pos = cyc < 7 ? cyc * 62 : 7 * 62 + (cyc - 7) * 62 * (1 - (cyc - 7) / 4); show(Math.floor(pos) % N); beacon.color.setRGB(1, .23, .13).multiplyScalar(.45 + .55 * (Math.sin(t * 5) > .2 ? 1 : 0)); } };
}

// ---------- the floor-fillers, built in Blender (tools/arcade/models/floor.py) ----------
const sheet = (c, k) => { const m = lamp(c, k); m.map.flipY = false; return m; }, card = (c, r = .5) => new THREE.MeshStandardMaterial({ map: upright(c), roughness: r });
const stripes = (g, w, h, cols, k = 60, slant = .5) => { let x = -h; for (let i = 0; x < w + h; i++, x += k) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(x + h * slant, 0); g.lineTo(x + h * slant + k, 0); g.lineTo(x + k - h * slant, h); g.lineTo(x - h * slant, h); g.fill(); } };
const TOYS = ['bear', 'rabbit', 'squid', 'chick'], FUR = ['#e8368c', '#ffd21a', '#2ac0d8', '#8a4ad8', '#ff7a1a', '#4ac85a', '#d8241c', '#f0ece0', '#3a6ae0', '#a86a3a'];
// a heap or a shelf of toys: one instanced mesh per part, so a hundred cost next to nothing
export function toys(tex, spots) {
  const grp = new THREE.Group(), src = tex.models.plush; if (!src) return grp; const D = new THREE.Object3D(), col = new THREE.Color();
  TOYS.forEach((name, k) => { const mine = spots.filter(s => s.kind % 4 === k), node = src.getObjectByName(name); if (!mine.length || !node) return;
    node.traverse(o => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material.name === 'tint_fur' ? Object.assign(o.material.clone(), { color: new THREE.Color('#fff') }) : o.material, mine.length);
      mine.forEach((s, i) => { D.position.set(s.x, s.y, s.z); D.rotation.set(s.rx || 0, s.ry || 0, s.rz || 0); D.scale.setScalar(s.s || 1); D.updateMatrix(); im.setMatrixAt(i, D.matrix); if (o.material.name === 'tint_fur') im.setColorAt(i, col.set(FUR[s.c % FUR.length])); }); im.castShadow = im.receiveShadow = true; grp.add(im); }); });
  return grp;
}
const CRANES = [{ title: 'TREASURE TUG', col: '#e8368c', inks: ['#ffd21a', '#e8368c', '#fff'], voice: 'toon' }, { title: 'LUCKY GRAB', col: '#1f9aa8', inks: ['#ffe23a', '#1f9aa8', '#ff5a3a'], voice: 'fatserif' }, { title: 'TREASURE TUG', col: '#f0a41a', inks: ['#e8241c', '#f0a41a', '#fff'], voice: 'toon' }];
export function buildCrane(i, tex) {
  const c = CRANES[i % CRANES.length], r = seeded('crane' + i);
  const head = sheet(paint(768, 192, (g, w, h) => { stripes(g, w, h, [c.inks[0], c.inks[2]], 64); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, w, h); drawLogo(g, c.title, { x: 40, y: 14, w: w - 80, h: h - 28 }, c.voice); }), 1);
  const front = card(paint(768, 256, (g, w, h) => { g.fillStyle = c.col; g.fillRect(0, 0, w, h); stripes(g, w, h * .3, [c.inks[0], c.inks[1]], 40); g.fillStyle = '#fff'; g.font = `700 54px ${GROT}`; g.textAlign = 'center'; g.fillText('WIN A PRIZE!', w / 2, 144); g.font = `700 30px ${GROT}`; g.fillText('2 TOKENS  \u00b7  30 SECONDS  \u00b7  ONE GRAB', w / 2, 200); }));
  const side = card(paint(384, 320, (g, w, h) => { stripes(g, w, h, [c.col, c.inks[0], c.col, c.inks[2]], 54); drawLogo(g, c.title.split(' ')[0], { x: 30, y: 90, w: w - 60, h: 140 }, c.voice); })), warm = bulb('#fff1d0', 1.1), a = bulb('#ff4a9a'), b = bulb('#ffe2a0');
  const grp = dress(tex.models.crane, { glass, art_marquee: head, art_front: front, art_side: side, lamp_warm: warm, lamp_a: a, lamp_b: new THREE.MeshBasicMaterial({ color: '#7ad0e8', toneMapped: false }), lamp_red: bulb('#ff3018') }, { tint_lam: c.col });
  const spots = []; for (let k = 0; k < 46; k++) { const x = (r() * 2 - 1) * .36, z = (r() * 2 - 1) * .34, y = .88 + .16 * r() * (1 - .5 * Math.hypot(x, z)); if (x < -.12 && z > .12) continue; spots.push({ kind: Math.floor(r() * 4), x, y, z, rx: (r() - .5) * 2.4, ry: r() * 6.3, rz: (r() - .5) * 2, s: .72 + r() * .3, c: Math.floor(r() * 10) }); }
  grp.add(toys(tex, spots)); const claw = []; grp.traverse(o => { if (o.name.startsWith('move')) claw.push(o); }); const ph = i * 7.3; let x = 0;
  return { group: grp, lights: [{ group: grp, at: [0, 1.85, .46], n: [0, 0, 1], u: [.4, 0, 0], v: [0, .1, 0], mat: head, k: 70 }, { group: grp, at: [0, 1.3, .44], n: [0, 0, 1], u: [.38, 0, 0], v: [0, .36, 0], color: new THREE.Color(.5, .62, .62), k: 34 }],
    tick(t, calm) { const q = Math.floor(t * 5) % 2; a.color.set(q ? '#ff4a9a' : '#5a1030'); b.color.set(q ? '#5a4a20' : '#ffe2a0'); if (calm) return; const s = (t + ph) % 16, d = s > 10 && s < 14 ? Math.sin((s - 10) / 4 * Math.PI) * .26 : 0; if (!d) x = Math.sin((t + ph) * .5) * .2 - .05; for (const o of claw) { o.position.set(x, -1.66 * d, 0); o.scale.y = 1 + d; } } };
}
const RACERS = [{ col: '#1c4fc8', seat: '#d8241c' }, { col: '#d8241c', seat: '#1c4fc8' }];
export function buildRacer(i, tex, play) {
  const c = RACERS[i % 2], cv = document.createElement('canvas'); cv.width = 320; cv.height = 224; const g2 = cv.getContext('2d'); g2.imageSmoothingEnabled = false; play(g2, 320, 224, i * 9); const scr = sheet(cv, 1.35); scr.map.generateMipmaps = false; scr.map.minFilter = THREE.LinearFilter;
  const head = sheet(paint(768, 192, (g, w, h) => { for (let y = 0; y < 3; y++) for (let x = 0; x < 26; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x * 32, y * 64, 32, 64); } g.fillStyle = c.col; g.fillRect(0, 26, w, 140); drawLogo(g, 'TURBO DETOUR', { x: 40, y: 22, w: w - 80, h: 148 }, 'speed'); }), 1);
  const side = card(paint(384, 768, (g, w, h) => { g.fillStyle = c.col; g.fillRect(0, 0, w, h); g.save(); g.translate(0, h * .62); g.rotate(-.35); [['#ffd21a', 0, 50], ['#f4f4f4', 62, 20], ['#ffd21a', 94, 14]].forEach(([k, y, q]) => { g.fillStyle = k; g.fillRect(-200, y, w * 2.4, q); }); g.restore(); g.save(); g.translate(w / 2, h * .42); g.rotate(-.35); drawLogo(g, 'TURBO DETOUR', { x: -180, y: -70, w: 360, h: 140 }, 'speed'); g.restore(); })), a = bulb('#ff4a3a'), b = bulb('#ffe2a0');
  const grp = dress(tex.models.racer, { art_marquee: head, art_screen: scr, art_side: side, lamp_a: a, lamp_warm: b, lamp_red: bulb('#ff3018') }, { tint_lam: c.col, tint_seat: c.seat }); let n = 0;
  return { group: grp, lights: [{ group: grp, at: [0, 1.66, .08], n: [0, 0, 1], u: [.38, 0, 0], v: [0, .1, 0], mat: head, k: 70 }, { group: grp, at: [0, 1.2, -.09], n: [0, .22, .97], u: [.32, 0, 0], v: [0, .23, 0], canvas: cv, k: 40 }],
    tick(t, calm) { const q = Math.floor(t * 6) % 2; a.color.set(q ? '#ff4a3a' : '#4a1008'); b.color.set(q ? '#5a4a20' : '#ffe2a0'); if (!calm && n++ % 3 === i % 3) { play(g2, 320, 224, t + i * 9); scr.map.needsUpdate = true; } } };
}
export function buildAlley(i, tex) {
  const col = ['#6a2a9a', '#d8241c', '#1f7a5a'][i % 3];
  const head = sheet(paint(768, 170, (g, w, h) => { g.fillStyle = '#ffd21a'; g.fillRect(0, 0, w, h); stripes(g, w, 24, ['#d8241c', '#fff'], 36); g.save(); g.translate(0, h - 24); stripes(g, w, 24, ['#d8241c', '#fff'], 36); g.restore(); drawLogo(g, 'HILLTOP ROLL', { x: 40, y: 16, w: w - 80, h: h - 32 }, 'fatserif'); }), 1);
  const score = sheet(paint(768, 104, (g, w, h) => { g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, w, h); digits(g, ['120', '340', '070'][i % 3], 250, 14, 76); g.fillStyle = '#d9d5c8'; g.font = `700 26px ${GROT}`; g.textAlign = 'center'; g.fillText('SCORE', 130, 62); g.fillText('BALLS', 560, 62); digits(g, ['4', '2', '7'][i % 3], 640, 14, 76, '#f0c22a'); }), 1);
  const front = card(paint(768, 260, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd21a'; g.fillRect(0, 200, w, 16); drawLogo(g, 'HILLTOP ROLL', { x: 60, y: 14, w: w - 120, h: 130 }, 'fatserif'); g.fillStyle = '#fff'; g.font = `700 30px ${GROT}`; g.textAlign = 'center'; g.fillText('9 BALLS  \u00b7  1 TOKEN  \u00b7  TICKETS OVER 200', w / 2, 180); }));
  const cord = toTexture(paint(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 3.4; for (let k = -64; k < 128; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); g.beginPath(); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); } }), [8, 7]), a = bulb('#ffd21a'), b = bulb('#fff1d0'), red = bulb('#ff3018');
  const grp = dress(tex.models.alley, { net: new THREE.MeshBasicMaterial({ map: cord, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: '#4a4a50' }), art_marquee: head, art_score: score, art_front: front, lamp_a: a, lamp_warm: b, lamp_red: red }, { tint_lam: col });
  return { group: grp, lights: [{ group: grp, at: [0, 2.08, -.70], n: [0, 0, 1], u: [.34, 0, 0], v: [0, .1, 0], mat: head, k: 70 }, { group: grp, at: [0, 1.8, -1.0], n: [0, -1, 0], u: [.3, 0, 0], v: [0, 0, .14], color: new THREE.Color(1, .9, .7), k: 40 }], tick(t) { const q = Math.floor(t * 4 + i) % 2; a.color.set(q ? '#ffd21a' : '#5a4208'); red.color.setRGB(1, .19, .09).multiplyScalar(Math.sin(t * 6 + i * 2) > .4 ? 1.3 : .35); } };
}
