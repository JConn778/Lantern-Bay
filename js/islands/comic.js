// Comic Create: one trap, many ways out. Two inked panels land a character in
// trouble, then the strip forks into three escapes: finished, half drawn, blank.
import { THREE, mat, glow, mesh, beam, canvasTex, lathe, person, pier, pool, height, island } from './kit.js';

const INK = '#1b1b22', PAPER = '#f6f0e1';

// a little round-headed character, inked at (x, y) with arms and legs as given
function hero(c, x, y, s, { arms = [[-1, 0.4], [1, 0.4]], legs = [[-0.5, 1], [0.5, 1]] } = {}) {
  c.lineWidth = 5 * s; c.lineCap = 'round'; c.strokeStyle = INK; c.fillStyle = PAPER;
  c.beginPath(); c.arc(x, y, 14 * s, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x, y + 14 * s); c.lineTo(x, y + 50 * s);
  for (const [ax, ay] of arms) { c.moveTo(x, y + 26 * s); c.lineTo(x + ax * 22 * s, y + 26 * s - ay * 22 * s); }
  for (const [lx, ly] of legs) { c.moveTo(x, y + 50 * s); c.lineTo(x + lx * 20 * s, y + 50 * s + ly * 24 * s); }
  c.stroke();
}
const bubble = (c, x, y, w, txt) => {
  c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.ellipse(x, y, w, 26, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - 8, y + 24); c.lineTo(x - 22, y + 46); c.lineTo(x + 6, y + 25); c.fill(); c.stroke();
  c.fillStyle = INK; c.font = '900 30px "Big Shoulders", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 1);
};
const PANELS = {
  walk: c => {
    c.fillStyle = '#ffd36a'; c.beginPath(); c.arc(220, 60, 30, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 190); c.lineTo(170, 190); c.lineTo(200, 256); c.stroke();
    hero(c, 90, 118, 1, { legs: [[-0.7, 1], [0.6, 0.9]] });
  },
  trap: c => {
    c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 40); c.quadraticCurveTo(120, 30, 170, 70); c.stroke();
    hero(c, 160, 82, 1, { arms: [[0.2, 1], [-0.2, 1]], legs: [[-0.6, 0.9], [0.8, 0.7]] });
    c.fillStyle = '#5f8f4a'; c.beginPath(); c.moveTo(60, 256); c.lineTo(130, 200); c.lineTo(230, 210); c.lineTo(250, 256); c.fill();
    c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(130 + i * 17, 203); c.lineTo(138 + i * 17, 222); c.lineTo(146 + i * 17, 205); c.fill(); }
    bubble(c, 70, 110, 34, '!!');
  },
  fly: c => {
    c.strokeStyle = INK; c.lineWidth = 5; c.fillStyle = '#c9433a';
    c.beginPath(); c.arc(128, 70, 62, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(128, 70); c.lineTo(128, 120); c.stroke();
    hero(c, 128, 118, 0.9, { arms: [[0, 1.1], [0.9, 0.2]], legs: [[-0.4, 1], [0.6, 0.8]] });
    for (const [x, y] of [[40, 200], [60, 185], [210, 210]]) { c.beginPath(); c.moveTo(x - 10, y); c.quadraticCurveTo(x, y - 8, x + 10, y); c.stroke(); }
    bubble(c, 205, 150, 40, 'WHEE');
  },
  half: c => {
    c.strokeStyle = '#7e8aa8'; c.lineWidth = 3; c.setLineDash([6, 6]);
    c.beginPath(); c.moveTo(150, 0); c.bezierCurveTo(120, 80, 190, 150, 150, 256); c.stroke(); c.setLineDash([]);
    c.globalAlpha = 0.55; hero(c, 150, 110, 1, { arms: [[0, 1], [0.3, 1]] }); c.globalAlpha = 1;
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(150, 0); c.bezierCurveTo(125, 50, 150, 70, 150, 90); c.stroke();
  },
  blank: c => {
    c.strokeStyle = 'rgba(80,120,190,0.35)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(30, 170); c.lineTo(226, 170); c.moveTo(128, 30); c.lineTo(128, 226); c.stroke();
  },
};

function panel(kind) {
  const g = new THREE.Group();
  const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); PANELS[kind](c); c.strokeStyle = INK; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12); });
  g.add(mesh(new THREE.BoxGeometry(1.16, 1.16, 0.05), mat(INK, { roughness: 0.6 }), 0, 1.0, -0.03));
  g.add(mesh(new THREE.PlaneGeometry(1.08, 1.08), mat('#ffffff', { map: tex, roughness: 0.9 }), 0, 1.0, 0.002));
  const leg = mat('#6b5238', { roughness: 0.9 });
  for (const x of [-0.45, 0.45]) g.add(beam([x, 0, -0.08], [x, 0.44, -0.06], 0.03, leg));
  // clamp lamp over the panel
  g.add(beam([0, 1.58, -0.06], [0, 1.66, 0.22], 0.012, mat('#2b2b2b')));
  g.add(mesh(new THREE.ConeGeometry(0.07, 0.08, 10, 1, true), mat('#2b2b2b', { side: THREE.DoubleSide }), 0, 1.64, 0.24));
  g.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), glow('#fff1cf', 3), 0, 1.62, 0.24));
  return g;
}

export function comic(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const ground = (lx, lz) => height(slot.x + lx, slot.z + lz) - base;
  const put = (o, x, z, ry = 0) => { o.position.set(x, ground(x, z) - 0.03, z); o.rotation.y = ry; g.add(o); return o; };

  // the trunk: two inked panels, then three escapes fanning out from the trap
  put(panel('walk'), -2.7, -1.6, 0.5);
  put(panel('trap'), -1.45, -1.0, 0.5);
  put(panel('fly'), 0.15, -1.7, 0.2);
  put(panel('half'), 0.6, -0.35, 0.55);
  const blank = put(panel('blank'), 0.3, 1.05, 0.95);

  // ink trails on the ground: the fork from the trap to each escape
  const dash = mat(INK, { roughness: 0.4 });
  for (const [x, z] of [[0.15, -1.7], [0.6, -0.35], [0.3, 1.05]]) {
    const a = new THREE.Vector3(-1.2, 0, -0.75), b = new THREE.Vector3(x - 0.25, 0, z + 0.2);
    for (let u = 0.1; u < 0.95; u += 0.16) { const p = a.clone().lerp(b, u); const d = mesh(new THREE.BoxGeometry(0.16, 0.01, 0.05), dash, p.x, ground(p.x, p.z) + 0.01, p.z); d.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); d.userData.noCast = true; g.add(d); }
  }

  // the giant pencil at the blank panel, and the artist up a ladder
  const pencil = new THREE.Group();
  pencil.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 6), mat('#f2b544', { roughness: 0.6 }), 0, 0.6, 0));
  pencil.add(mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.1, 12), mat('#c7ccd2', { metalness: 0.7, roughness: 0.3 }), 0, 1.25, 0));
  pencil.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12), mat('#e58a9a', { roughness: 0.8 }), 0, 1.36, 0));
  pencil.add(mesh(new THREE.ConeGeometry(0.07, 0.2, 6), mat('#e8c99a', { roughness: 0.8 }), 0, -0.1, 0).rotateX(Math.PI));
  pencil.add(mesh(new THREE.ConeGeometry(0.025, 0.07, 6), mat('#2b2b2b'), 0, -0.175, 0).rotateX(Math.PI));
  pencil.userData.live = true;
  blank.add(pencil);
  // the line the pencil is drawing
  const stroke = mesh(new THREE.BoxGeometry(1, 0.022, 0.004), mat(INK), -0.3, 0.75, 0.006);
  stroke.userData.live = true; blank.add(stroke);
  const ladder = new THREE.Group();
  const wood = mat('#8a6a48', { roughness: 0.85 });
  for (const s of [-1, 1]) { ladder.add(beam([s * 0.12, 0, 0.2], [s * 0.09, 0.95, 0], 0.015, wood)); ladder.add(beam([s * 0.12, 0, -0.2], [s * 0.09, 0.95, 0], 0.015, wood)); }
  for (let k = 1; k < 5; k++) ladder.add(beam([-0.11, k * 0.19, 0.2 - k * 0.04], [0.11, k * 0.19, 0.2 - k * 0.04], 0.012, wood));
  ladder.position.set(0.55, 0, 0.5); blank.add(ladder);
  const artist = person('#2f6fa8', { h: 0.36, seed: 5, pants: '#3a3a3a' });
  artist.position.set(0.48, 0.58, 0.42); artist.rotation.y = Math.PI; blank.add(artist);

  // the ink pot, quill and spill
  const pot = new THREE.Group();
  pot.add(new THREE.Mesh(lathe([[0, 0], [0.55, 0], [0.6, 0.1], [0.6, 0.55], [0.42, 0.72], [0.24, 0.78], [0.24, 0.95], [0.3, 0.98], [0.3, 1.02], [0, 1.02]], 20), mat('#22305a', { roughness: 0.15, metalness: 0.2 })));
  const quill = mesh(new THREE.ConeGeometry(0.12, 1.5, 4), mat('#f4efe6', { roughness: 0.9, flatShading: true }), 0.1, 1.55, 0);
  quill.scale.z = 0.25; quill.rotation.z = -0.35; pot.add(quill);
  const spill = mesh(new THREE.CircleGeometry(0.55, 18), mat(INK, { roughness: 0.15, metalness: 0.3 }), 0.55, 0.012, 0.55);
  spill.rotation.x = -Math.PI / 2; spill.scale.set(1.4, 0.8, 1); spill.userData.noCast = true; pot.add(spill);
  put(pot, -2.4, 0.9, -0.4);
  const reader = person('#e07a2f', { h: 0.36, seed: 7 }); put(reader, -1.3, 1.5, 2.6);

  // washing line of sketches
  const p1 = new THREE.Vector3(-3.3, 0.85, -0.2), p2 = new THREE.Vector3(-2.4, 0.85, -2.7);
  for (const p of [p1, p2]) g.add(beam([p.x, ground(p.x, p.z) - 0.05, p.z], [p.x, p.y, p.z], 0.02, wood));
  for (let i = 1; i < 6; i++) {
    const p = p1.clone().lerp(p2, i / 6); p.y -= 0.12 * Math.sin(i / 6 * Math.PI);
    const sheet = mesh(new THREE.PlaneGeometry(0.18, 0.24), mat(PAPER, { side: THREE.DoubleSide, roughness: 0.9 }), p.x, p.y - 0.13, p.z);
    sheet.rotation.y = Math.atan2(p2.x - p1.x, p2.z - p1.z) + Math.PI / 2; g.add(sheet);
  }
  g.add(beam(p1.toArray(), p2.toArray(), 0.004, mat('#d8d0c0'), 3));

  // speech-bubble stepping stones up from the pier
  const stone = mat('#f4efe3', { roughness: 0.8 });
  [[2.9, 3.1], [2.3, 2.5], [1.7, 1.95], [1.15, 1.45]].forEach(([x, z], i) => {
    const b = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), stone, x, ground(x, z) + 0.02, z);
    b.scale.set(1.3, 1, 0.9); b.rotation.y = i * 0.5; g.add(b);
    g.add(mesh(new THREE.ConeGeometry(0.07, 0.14, 3), stone, x - 0.2, ground(x, z) + 0.02, z + 0.12).rotateX(Math.PI / 2));
  });

  const glowPool = pool(3.2, '#fff0d0', 0.5); glowPool.position.set(-0.6, 0.07, -0.6); g.add(glowPool);
  const dock = pier(slot.x + 3.0, slot.z + 5.0, 0.62, 2.6);

  const update = t => {
    const u = (t * 0.25) % 1;
    pencil.position.set(-0.3 + u * 0.6, 0.78, 0.12); pencil.rotation.set(0.45, 0, -0.4);
    stroke.scale.x = Math.max(u * 0.6, 0.001); stroke.position.x = -0.3 + u * 0.3;
  };
  update(4);

  return island({
    objects: [g, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.4, slot.z),
    focusPoint: new THREE.Vector3(slot.x - 0.6, base + 0.8, slot.z - 0.3),
    clear: [{ x: slot.x, z: slot.z, r: 4.6 }, { x: slot.x + 2.4, z: slot.z + 3.2, r: 1.6 }],
    lights: [
      { x: slot.x - 0.8, y: base + 2.2, z: slot.z - 0.4, color: '#fff0d0', intensity: 5, distance: 7, decay: 1.6 },
      { x: slot.x + 0.6, y: base + 2, z: slot.z + 1.4, color: '#ffe2a8', intensity: 1.8, distance: 3, decay: 1.5 },
    ],
    update,
    view: { off: [6.4, 5.8, 10.8], phone: [2.8, 9.8, 14.4] },
  });
}
