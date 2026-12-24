// The house machines: games that fill the floor between the projects, as a real arcade's
// own stock would. They are not projects and open nothing. Each is built from plain shapes;
// the pinball backglasses are printed pictures, and every word on every machine is set here.
import * as THREE from '../../vendor/three.min.js';
import { toTexture, seeded } from './art.js';
import { drawLogo } from './logo.js';
import { tileText } from './tilefont.js';
import { RoundedBoxGeometry } from '../vendor/fx.min.js';

const std = (color, rough = .7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const block = (w, h, d) => { const s = Math.min(w, h, d); return s < .02 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(.012, s * .22)); };
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(block(w, h, d), mat); m.position.set(x, y, z); return m; };
const cyl = (r, h, mat, x = 0, y = 0, z = 0, r2 = r, seg = 32) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), mat); m.position.set(x, y, z); return m; };
const flat = (w, h, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); return m; };
const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); return c; };
const lamp = (canvas, k = .9) => { const m = new THREE.MeshBasicMaterial({ map: toTexture(canvas), toneMapped: false }); m.color.setScalar(k); return m; };
const GROT = '"Arimo", sans-serif';
const chrome = std('#b4b8bf', .35, { metalness: .9 }), black = std('#0c0c0e', .55), glass = new THREE.MeshStandardMaterial({ color: '#dfeaf0', transparent: true, opacity: .1, roughness: .12, metalness: 0, depthWrite: false });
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
function playfield(t) {
  return paint(256, 600, (g, w, h) => {
    const r = seeded('pf ' + t.title), [a, b, c] = t.field;
    g.fillStyle = '#d9b25a'; g.fillRect(0, 0, w, h); g.fillStyle = a; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * .62); g.quadraticCurveTo(w / 2, h * .82, 0, h * .62); g.fill();
    g.fillStyle = '#1b1b1e'; g.fillRect(w - 22, 60, 22, h - 60); g.fillStyle = '#8c8f96'; g.fillRect(w - 26, 60, 4, h - 60); // the shooter lane
    g.fillStyle = c; g.beginPath(); g.arc(w / 2 - 10, 190, 62, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 4; g.stroke(); g.fillStyle = b; g.beginPath(); g.arc(w / 2 - 10, 190, 34, 0, 7); g.fill();
    for (const [x, y] of [[70, 96], [150, 76], [112, 150]]) { g.fillStyle = '#111'; g.beginPath(); g.arc(x, y, 25, 0, 7); g.fill(); g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(x, y, 21, 0, 7); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
    for (let i = 0; i < 4; i++) { g.fillStyle = '#111'; g.fillRect(36 + i * 44, 22, 26, 34); g.fillStyle = i === 1 ? '#fff6c0' : b; g.fillRect(40 + i * 44, 26, 18, 26); }
    g.strokeStyle = '#c9ccd2'; g.lineWidth = 9; g.beginPath(); g.moveTo(24, 330); g.bezierCurveTo(10, 180, 60, 250, 40, 70); g.stroke(); g.strokeStyle = '#6f7278'; g.lineWidth = 2; g.stroke();
    for (let i = 0; i < 9; i++) { const x = 30 + r() * 180, y = 250 + r() * 190; g.fillStyle = [b, c, '#f4efe2'][i % 3]; g.beginPath(); i % 2 ? g.arc(x, y, 7, 0, 7) : (g.moveTo(x, y - 9), g.lineTo(x + 8, y + 7), g.lineTo(x - 8, y + 7)); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.5; g.stroke(); }
    for (const sx of [-1, 1]) { const m = (w - 22) / 2 + sx * 62; g.fillStyle = '#f4efe2'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(m, 420); g.lineTo(m - sx * 26, 492); g.lineTo(m, 478); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#c8161f'; g.beginPath(); g.moveTo(m - sx * 30, 518); g.lineTo(m - sx * 74 + sx * 30, 548); g.lineTo(m - sx * 70 + sx * 30, 556); g.lineTo(m - sx * 32, 532); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#c9ccd2'; g.lineWidth = 5; g.beginPath(); g.moveTo(m + sx * 26, 400); g.lineTo(m + sx * 26, 500); g.lineTo(m - sx * 26, 520); g.stroke(); }
    g.fillStyle = '#111'; g.fillRect(0, h - 26, w - 22, 26);
  });
}
function backbox(t, img) {
  return paint(768, 760, (g, w, h) => {
    const sp = 520; g.fillStyle = '#050506'; g.fillRect(0, 0, w, h);
    if (img) cover(g, img, 18, 18, w - 36, sp - 30); else { g.fillStyle = t.body; g.fillRect(18, 18, w - 36, sp - 30); }
    drawLogo(g, t.title, { x: 60, y: 30, w: w - 120, h: 150 }, t.voice);
    g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(18, 18, w - 36, sp - 30);
    g.font = `700 11px ${GROT}`; g.fillStyle = '#e9e4d2'; g.textAlign = 'right'; g.fillText(`\u00a9 ${t.year} MIDNITE MFG. CO.  ALL RIGHTS RESERVED`, w - 30, sp - 22);
    // the speaker panel: two grilles and the dot-matrix display
    g.fillStyle = '#0b0b0d'; g.fillRect(0, sp, w, h - sp);
    for (const cx of [96, w - 96]) for (let y = -62; y <= 62; y += 9) for (let x = -62; x <= 62; x += 9) if (x * x + y * y < 62 * 62) { g.fillStyle = '#2a2a2f'; g.beginPath(); g.arc(cx + x, sp + 120 + y, 2.6, 0, 7); g.fill(); }
    const dx = 200, dy = sp + 62, dw = w - 400, dh = 116; g.fillStyle = '#120600'; g.fillRect(dx, dy, dw, dh);
    const d = paint(92, 29, (q) => { tileText(q, t.dmd, 46, 3, '#fff', 'bold', 1, 'center'); tileText(q, 'CREDITS 0', 46, 16, '#fff', 'plain', 1, 'center'); }), px = d.getContext('2d').getImageData(0, 0, 92, 29).data;
    for (let y = 0; y < 29; y++) for (let x = 0; x < 92; x++) { g.fillStyle = px[(y * 92 + x) * 4 + 3] > 90 ? '#ff8a1a' : '#3a1600'; g.beginPath(); g.arc(dx + 2 + x * 4, dy + 2 + y * 4, 1.5, 0, 7); g.fill(); }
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
export function buildPinball(i, tex, img) {
  const t = TABLES[i % TABLES.length], grp = new THREE.Group(), tilt = .105, body = new THREE.Group(); body.rotation.x = tilt; body.position.y = .8; grp.add(body);
  const side = new THREE.MeshStandardMaterial({ map: toTexture(stencil(t, 512, 160)), roughness: .6 }), plain = std(t.body, .6);
  const front = new THREE.MeshStandardMaterial({ map: toTexture(paint(256, 180, (g, w, h) => { g.fillStyle = t.body; g.fillRect(0, 0, w, h); if (tex.coindoor && tex.coindoor.image) g.drawImage(tex.coindoor.image, 68, 30, 120, 132); g.fillStyle = '#f0c22a'; g.beginPath(); g.arc(34, 46, 13, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 3; g.stroke(); })), roughness: .6 });
  body.add(box(.58, .36, 1.32, [side, side, black, black, front, plain], 0, -.03, 0));
  const pf = lamp(playfield(t), .7), field = flat(.5, 1.22, pf, 0, .178, 0); field.rotation.x = -Math.PI / 2; const gl = flat(.52, 1.26, glass, 0, .205, 0); gl.rotation.x = -Math.PI / 2;
  body.add(box(.5, .02, 1.22, black, 0, .165, 0), field, gl, box(.6, .035, .06, chrome, 0, .21, .66), box(.035, .03, 1.3, chrome, -.275, .21, 0), box(.035, .03, 1.3, chrome, .275, .21, 0), cyl(.012, .1, chrome, .22, -.05, .7).rotateX(Math.PI / 2), cyl(.022, .03, black, .22, -.05, .75).rotateX(Math.PI / 2));
  for (const [x, z, hh] of [[-.27, .6, .62], [.27, .6, .62], [-.27, -.6, .76], [.27, -.6, .76]]) grp.add(box(.04, hh, .04, chrome, x, hh / 2, z), cyl(.028, .015, black, x, .008, z));
  const bb = lamp(backbox(t, img), .88);
  grp.add(box(.4, .14, .2, plain, 0, 1.1, -.54), box(.72, .72, .22, [plain, plain, plain, plain, bb, plain], 0, 1.52, -.55), box(.76, .03, .26, black, 0, 1.895, -.55));
  grp.userData.size = { w: .76, front: .78, back: .68 };
  return { group: grp, setArt(im) { bb.map = toTexture(backbox(t, im)); bb.needsUpdate = true; }, art: t.art,
    lights: [{ group: grp, at: [0, 1.56, -.43], n: [0, 0, 1], u: [.34, 0, 0], v: [0, .3, 0], mat: bb, k: 60 }, { group: grp, at: [0, 1.02, 0], n: [0, 1, 0], u: [.24, 0, 0], v: [0, 0, .58], mat: pf, k: 22 }] };
}

// ---------- hoops: a caged lane, a ramp that rolls the balls back, a scoreboard over the hoop ----------
export function buildHoops(i) {
  const grp = new THREE.Group(), lam = std(i % 2 ? '#1d3684' : '#b81d18', .55), tube = std('#8a8e96', .5, { metalness: .6 });
  const net = (w, h, rep) => { const t = toTexture(paint(64, 64, g => { g.strokeStyle = 'rgba(20,20,22,.95)'; g.lineWidth = 3; for (let k = -64; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); g.beginPath(); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); } }), rep); return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: .2, color: '#3a3a3e' }); };
  const face = paint(512, 320, (g, w, h) => { g.fillStyle = i % 2 ? '#1d3684' : '#b81d18'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c22a'; g.fillRect(0, 150, w, 14); g.fillStyle = '#f4efe2'; g.fillRect(0, 168, w, 5); drawLogo(g, 'LAST SECOND SHOT', { x: 40, y: 14, w: w - 80, h: 128 }, 'varsity');
    g.fillStyle = '#f4efe2'; g.font = `700 22px ${GROT}`; g.textAlign = 'center'; g.fillText('1 TOKEN  \u00b7  40 SECONDS  \u00b7  BEAT 30 FOR A BONUS ROUND', w / 2, 220); g.font = `700 15px ${GROT}`; g.fillText('DO NOT CLIMB ON RAMP.  ONE PLAYER PER LANE.', w / 2, 262); });
  grp.add(box(.82, .78, .46, [lam, lam, lam, lam, new THREE.MeshStandardMaterial({ map: toTexture(face), roughness: .6 }), lam], 0, .39, 1.02), box(.84, .04, .5, black, 0, .8, 1.02), box(.82, .1, 2.5, black, 0, .05, 0));
  const ramp = box(.76, .03, 1.95, std('#1a1a1d', .9), 0, 1.0, -.2); ramp.rotation.x = .245; grp.add(ramp, box(.03, .5, 1.95, lam, -.395, .78, -.2).rotateX(.245), box(.03, .5, 1.95, lam, .395, .78, -.2).rotateX(.245));
  for (const sx of [-1, 1]) { grp.add(box(.035, 2.5, .035, tube, sx * .4, 1.25, .78), box(.035, 2.5, .035, tube, sx * .4, 1.25, -1.2), box(.035, .035, 2.0, tube, sx * .4, 2.48, -.21));
    const n = flat(1.98, 1.55, net(1.98, 1.55, [9, 7]), sx * .4, 1.7, -.21); n.rotation.y = Math.PI / 2; grp.add(n); }
  const topNet = flat(.8, 1.98, net(0, 0, [4, 9]), 0, 2.48, -.21); topNet.rotation.x = Math.PI / 2; grp.add(topNet, box(.84, .035, .035, tube, 0, 2.48, .78));
  // the back unit: backboard, rim, net, and the scoreboard
  const board = paint(256, 180, (g, w, h) => { g.fillStyle = '#ece8dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8541c'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.strokeRect(78, 78, 100, 76); });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.17, .011, 8, 28), std('#e0531a', .45, { metalness: .4 })); rim.rotation.x = Math.PI / 2; rim.position.set(0, 1.72, -.96);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.17, .11, .24, 16, 1, true), net(0, 0, [8, 2])); cord.material.color.set('#e9e6dc'); cord.position.set(0, 1.6, -.96);
  const score = paint(512, 150, (g, w, h) => { g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9d5c8'; g.font = `700 20px ${GROT}`; g.textAlign = 'center'; g.fillText('TIME', 96, 30); g.fillText('SCORE', 256, 30); g.fillText('HIGH', 416, 30); digits(g, '00', 60, 46, 76); digits(g, '00', 220, 46, 76); digits(g, ['64', '58'][i % 2], 380, 46, 76, '#f0c22a'); });
  grp.add(box(.82, 2.5, .1, black, 0, 1.25, -1.2), flat(.62, .44, lamp(board, .62), 0, 1.92, -1.145), rim, cord, box(.05, .03, .2, std('#e0531a', .45), 0, 1.72, -1.08), box(.82, .24, .14, [black, black, black, black, lamp(score, .95), black], 0, 2.33, -1.12));
  const ball = new THREE.MeshStandardMaterial({ map: toTexture(paint(128, 64, g => { g.fillStyle = '#c8641c'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#1a1310'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 32); g.lineTo(128, 32); g.moveTo(32, 0); g.lineTo(32, 64); g.moveTo(96, 0); g.lineTo(96, 64); g.stroke(); g.beginPath(); g.ellipse(64, 32, 22, 30, 0, 0, 7); g.stroke(); })), roughness: .85 });
  [[-.25, .2], [0, -.4], [.24, 1.1]].forEach(([x, a], k) => { const b = new THREE.Mesh(new THREE.SphereGeometry(.1, 18, 12), ball); b.position.set(x, .905 + (k === 1 ? .01 : 0), .6 - (k === 1 ? .05 : 0)); b.rotation.set(a, a * 2, a); grp.add(b); });
  grp.add(box(.78, .12, .03, tube, 0, .88, .74));
  return { group: grp };
}

// ---------- stop the light: one lamp runs round a ring; hit the button when it is on the jackpot ----------
export function buildRing() {
  const grp = new THREE.Group(), N = 60, R = .6, purple = std('#3a1f7a', .5), teal = std('#0f6f74', .5);
  const skirt = paint(1024, 256, (g, w, h) => { g.fillStyle = '#3a1f7a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c22a'; g.fillRect(0, 26, w, 10); g.fillStyle = '#0f8f96'; g.fillRect(0, 40, w, 22);
    for (let k = 0; k < 3; k++) { const x = k * w / 3; drawLogo(g, 'ROUND TRIP', { x: x + 40, y: 78, w: w / 3 - 80, h: 104 }, 'fatserif'); g.fillStyle = '#f4efe2'; g.font = `700 17px ${GROT}`; g.textAlign = 'center'; g.fillText('STOP THE LIGHT ON THE JACKPOT', x + w / 6, 214); g.font = `700 12px ${GROT}`; g.fillText('1 TOKEN PER PLAY  \u00b7  TICKETS PAID AT EACH STATION', x + w / 6, 236); } });
  grp.add(cyl(.74, .8, [new THREE.MeshStandardMaterial({ map: toTexture(skirt), roughness: .55 }), purple, purple], 0, .4, 0, .74, 48), cyl(.77, .1, black, 0, .05, 0, .77, 48));
  const VAL = [2, 4, 2, 6, 2, 4, 10, 2, 4, 2, 6, 25], top = paint(1024, 1024, (g, w) => { g.translate(w / 2, w / 2); g.fillStyle = '#0c0c0e'; g.beginPath(); g.arc(0, 0, 512, 0, 7); g.fill();
    for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, jack = k === 0, v = jack ? 100 : VAL[k % 12]; g.save(); g.rotate(a); g.fillStyle = jack ? '#c8161f' : v >= 10 ? '#0f8f96' : k % 2 ? '#2a175c' : '#3a1f7a'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 500, -Math.PI / 2 - Math.PI / N, -Math.PI / 2 + Math.PI / N); g.fill(); g.fillStyle = jack ? '#fff6c0' : '#f4efe2'; g.font = `700 ${jack ? 24 : 26}px ${GROT}`; g.textAlign = 'center'; g.fillText(String(v), 0, -452); g.restore(); }
    g.fillStyle = '#0c0c0e'; g.beginPath(); g.arc(0, 0, 395, 0, 7); g.fill(); g.strokeStyle = '#f0c22a'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 395, 0, 7); g.stroke(); });
  const deck = flat(1.5, 1.5, new THREE.MeshStandardMaterial({ map: toTexture(top), roughness: .5, transparent: true, alphaTest: .5 }), 0, .832, 0); deck.rotation.x = -Math.PI / 2; grp.add(cyl(.76, .03, black, 0, .815, 0, .76, 48), deck);
  // the lamps
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.019, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), N), D = new THREE.Object3D();
  for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2; D.position.set(Math.sin(a) * R, .845, -Math.cos(a) * R); D.updateMatrix(); bulbs.setMatrixAt(k, D.matrix); }
  const dim = new THREE.Color('#6a4410'), hot = new THREE.Color('#fff2c0').multiplyScalar(1.5), jack = new THREE.Color('#ff3a22'), tail = new THREE.Color('#c98a2a');
  const show = at => { for (let k = 0; k < N; k++) { const d = (at - k + N) % N; bulbs.setColorAt(k, d === 0 ? hot : d < 4 ? tail.clone().lerp(dim, d / 4) : k === 0 ? jack : dim); } bulbs.instanceColor.needsUpdate = true; };
  show(7); grp.add(bulbs);
  // three stations: a button, a ticket slot
  const btnCols = ['#e23b2e', '#f0c22a', '#35a968'], buttons = [];
  for (let s = 0; s < 3; s++) { const a = s * Math.PI * 2 / 3 + Math.PI / 3, pod = new THREE.Group(); pod.position.set(Math.sin(a) * .8, 0, -Math.cos(a) * .8); pod.rotation.y = -a + Math.PI;
    const b = new THREE.Mesh(new THREE.SphereGeometry(.055, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: btnCols[s], toneMapped: false })); b.material.color.multiplyScalar(.8); b.position.y = .86; buttons.push(b);
    pod.add(box(.34, .1, .2, teal, 0, .8, 0), cyl(.07, .02, black, 0, .855, 0), b, box(.12, .03, .012, black, 0, .5, .1), box(.1, .05, .004, std('#e8c23a', .7), 0, .47, .104)); grp.add(pod); }
  // the dome and the topper
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.5, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.scale.y = .7; dome.position.y = .84;
  const band = paint(512, 128, (g, w, h) => { g.fillStyle = '#c8161f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c22a'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); g.fillStyle = '#fff6c0'; g.font = `400 54px "Anton", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 0; k < 2; k++) g.fillText('JACKPOT', w / 4 + k * w / 2, h / 2 + 4); });
  const beacon = new THREE.MeshBasicMaterial({ color: '#ff3a22', toneMapped: false });
  grp.add(dome, cyl(.09, .5, purple, 0, 1.08, 0, .06), cyl(.2, .16, [lamp(band, .9), black, black], 0, 1.4, 0, .2, 32), cyl(.21, .02, black, 0, 1.49, 0, .21, 32), cyl(.05, .07, beacon, 0, 1.535, 0, .04));
  grp.userData.radius = .82;
  return { group: grp, lights: [{ group: grp, at: [0, .9, 0], n: [0, 1, 0], u: [.6, 0, 0], v: [0, 0, .6], color: new THREE.Color(.5, .3, .08), k: 14 }, { group: grp, at: [0, 1.4, 0], n: [0, 0, 0], u: [.2, 0, 0], v: [0, .08, 0], color: new THREE.Color(.78, .05, .04), k: 30 }],
    tick(t, calm) { if (calm) return; // the lamp runs, slows now and then as if someone had just missed
      const cyc = t % 9, pos = cyc < 7 ? cyc * 62 : 7 * 62 + (cyc - 7) * 62 * (1 - (cyc - 7) / 4); show(Math.floor(pos) % N); beacon.color.setRGB(1, .23, .13).multiplyScalar(.45 + .55 * (Math.sin(t * 5) > .2 ? 1 : 0)); } };
}
