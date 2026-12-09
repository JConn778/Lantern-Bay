// Chess Coach: a giant board set into a garden plaza, mid-game, with one glowing
// arrow for the better move. A coach and a player at the edge, a pergola where
// two people go over the same position, a giant chess clock, hedges and lamps.
import { THREE, mat, glow, mesh, beam, lathe, person, bush, pier, pool, height, island } from './kit.js';

const LIGHT = '#efe6d2', DARK = '#6b5238', IVORY = '#f4efe3', EBONY = '#2b2b2b', AMBER = '#ffb547';
const TH = 0.55, C = Math.cos(TH), S = Math.sin(TH);
const SQ = 0.32, N = 8;

// turned pieces, sized for a board of SQ squares; heights roughly person-scale
const PROFILES = {
  p: [[0, 0], [0.1, 0], [0.1, 0.03], [0.06, 0.06], [0.04, 0.16], [0.07, 0.18], [0.04, 0.2], [0.065, 0.25], [0.04, 0.3], [0, 0.31]],
  r: [[0, 0], [0.11, 0], [0.11, 0.04], [0.075, 0.07], [0.07, 0.26], [0.095, 0.28], [0.095, 0.36], [0, 0.36]],
  b: [[0, 0], [0.105, 0], [0.105, 0.04], [0.06, 0.08], [0.045, 0.24], [0.08, 0.26], [0.05, 0.28], [0.07, 0.34], [0.05, 0.4], [0.02, 0.43], [0, 0.44]],
  q: [[0, 0], [0.115, 0], [0.115, 0.04], [0.07, 0.09], [0.05, 0.32], [0.09, 0.34], [0.06, 0.36], [0.09, 0.45], [0.04, 0.48], [0.03, 0.5], [0, 0.51]],
  k: [[0, 0], [0.115, 0], [0.115, 0.04], [0.07, 0.09], [0.052, 0.34], [0.09, 0.36], [0.06, 0.38], [0.085, 0.47], [0.02, 0.5], [0, 0.5]],
};
function piece(type, white) {
  const m = mat(white ? IVORY : EBONY, { roughness: white ? 0.45 : 0.35 });
  const g = new THREE.Group();
  if (type === 'n') {
    g.add(mesh(lathe([[0, 0], [0.105, 0], [0.105, 0.04], [0.06, 0.08], [0, 0.08]]), m));
    const neck = mesh(new THREE.BoxGeometry(0.08, 0.22, 0.13), m, 0, 0.18, 0); neck.rotation.x = -0.25; g.add(neck);
    const head = mesh(new THREE.BoxGeometry(0.08, 0.08, 0.17), m, 0, 0.3, 0.05); head.rotation.x = 0.35; g.add(head);
    g.add(mesh(new THREE.ConeGeometry(0.02, 0.05, 4), m, 0, 0.36, -0.02));
  } else {
    g.add(mesh(lathe(PROFILES[type], 18), m));
    if (type === 'k') { g.add(mesh(new THREE.BoxGeometry(0.02, 0.09, 0.02), m, 0, 0.54, 0)); g.add(mesh(new THREE.BoxGeometry(0.06, 0.02, 0.02), m, 0, 0.55, 0)); }
  }
  return g;
}

export function chessgarden(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const at = (lx, lz) => [lx * C + lz * S, -lx * S + lz * C];
  const ground = (lx, lz) => { const [x, z] = at(lx, lz); return height(slot.x + x, slot.z + z) - base; };
  const put = (o, lx, lz, ry = 0, dy = 0) => { const [x, z] = at(lx, lz); o.position.set(x, ground(lx, lz) + dy, z); o.rotation.y = TH + ry; g.add(o); return o; };
  const stone = mat('#cfc8b8', { roughness: 0.9 }), iron = mat('#2b2f36', { roughness: 0.5, metalness: 0.5 });

  // ---- plaza and the board. Files a..h run across the screen; rank 1 is nearest ----
  const B = new THREE.Group();
  const side = SQ * N;
  B.add(mesh(new THREE.BoxGeometry(side + 1.4, 0.05, side + 1.4), stone, 0, 0.025, 0));
  B.add(mesh(new THREE.BoxGeometry(side + 0.16, 0.06, side + 0.16), mat('#5a4030'), 0, 0.04, 0));
  const light = mat(LIGHT, { roughness: 0.7 }), dark = mat(DARK, { roughness: 0.7 });
  const sq = (f, r) => [(f - 3.5) * SQ, (3.5 - r) * SQ]; // f 0..7 = a..h, r 0..7 = 1..8
  for (let f = 0; f < N; f++) for (let r = 0; r < N; r++) { const [x, z] = sq(f, r); const t = mesh(new THREE.BoxGeometry(SQ, 0.02, SQ), (f + r) % 2 ? light : dark, x, 0.08, z); t.userData.noCast = true; B.add(t); }
  // an open middlegame: white to move, Nf3-g5 is the idea the arrow shows
  const POS = [
    ['k', 1, 6, 0], ['r', 1, 5, 0], ['q', 1, 3, 1], ['b', 1, 2, 3], ['n', 1, 5, 2], ['p', 1, 0, 1], ['p', 1, 1, 1], ['p', 1, 4, 3], ['p', 1, 5, 1], ['p', 1, 6, 1], ['p', 1, 7, 1], ['r', 1, 0, 0],
    ['k', 0, 6, 7], ['r', 0, 5, 7], ['q', 0, 3, 7], ['b', 0, 2, 7], ['n', 0, 2, 5], ['p', 0, 0, 6], ['p', 0, 1, 6], ['p', 0, 3, 5], ['p', 0, 5, 6], ['p', 0, 6, 6], ['p', 0, 7, 6], ['r', 0, 0, 7],
  ];
  let mover = null;
  for (const [t, w, f, r] of POS) {
    const p = piece(t, w); const [x, z] = sq(f, r); p.position.set(x, 0.09, z);
    if (t === 'n' && !w) p.rotation.y = Math.PI;
    if (t === 'n' && w) { mover = p; p.userData.live = true; }
    B.add(p);
  }
  // the arrow: a glowing ribbon from f3 to g5 with a head
  const [ax0, az0] = sq(5, 2), [ax1, az1] = sq(6, 4);
  const dir = new THREE.Vector2(ax1 - ax0, az1 - az0), len = dir.length();
  const arrow = new THREE.Group();
  const shaft = mesh(new THREE.BoxGeometry(0.07, 0.012, len - 0.16), glow(AMBER, 2.2), 0, 0, (len - 0.16) / 2);
  const head = mesh(new THREE.ConeGeometry(0.1, 0.18, 3), glow(AMBER, 2.2), 0, 0, len - 0.08); head.rotation.x = Math.PI / 2; head.scale.y = 1;
  arrow.add(shaft, head);
  arrow.position.set(ax0, 0.1, az0); arrow.rotation.y = Math.atan2(dir.x, dir.y);
  arrow.traverse(o => { o.userData.noCast = true; });
  B.add(arrow);
  // coach (pointing) and player at the near edge
  const coach = person('#2f6fa8', { h: 0.4, seed: 4 }); coach.position.set(0.7, 0.05, side / 2 + 0.38); B.add(coach);
  const point = beam([0.8, 0.05 + 0.26, side / 2 + 0.36], [1.0, 0.05 + 0.3, side / 2 + 0.14], 0.016, mat('#2f6fa8'), 5); B.add(point);
  const player = person('#e07a2f', { h: 0.36, seed: 11 }); player.position.set(0.3, 0.05, side / 2 + 0.42); B.add(player);
  put(B, -0.4, -0.3);

  // ---- pergola with a café table: two people going over the same position ----
  const per = new THREE.Group();
  const wood = mat('#8a6a48', { roughness: 0.85 });
  for (const [x, z] of [[-0.5, -0.45], [0.5, -0.45], [-0.5, 0.45], [0.5, 0.45]]) per.add(beam([x, 0, z], [x, 0.78, z], 0.03, wood, 5));
  for (const z of [-0.45, 0.45]) per.add(mesh(new THREE.BoxGeometry(1.2, 0.05, 0.05), wood, 0, 0.8, z));
  for (let k = 0; k < 6; k++) per.add(mesh(new THREE.BoxGeometry(0.04, 0.04, 1.1), wood, -0.5 + k * 0.2, 0.84, 0));
  for (const [x, z, s] of [[-0.3, -0.45, 0.13], [0.2, 0.45, 0.12], [0.5, 0.0, 0.11], [-0.5, 0.2, 0.12]]) per.add(mesh(new THREE.IcosahedronGeometry(s, 1), mat('#6f9a40', { roughness: 0.9, flatShading: true }), x, 0.86, z));
  per.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 16), mat('#e6e1d6'), 0, 0.24, 0));
  per.add(beam([0, 0, 0], [0, 0.23, 0], 0.015, iron, 5));
  const mini = new THREE.Group();
  for (let f = 0; f < 4; f++) for (let r = 0; r < 4; r++) mini.add(mesh(new THREE.BoxGeometry(0.04, 0.008, 0.04), (f + r) % 2 ? light : dark, (f - 1.5) * 0.04, 0, (r - 1.5) * 0.04));
  mini.position.y = 0.255; per.add(mini);
  for (const [x, c, sd] of [[-0.28, '#a85a8a', 21], [0.28, '#5aa06a', 22]]) { const o = person(c, { h: 0.34, seed: sd, pose: 1 }); o.position.set(x, 0.02, 0); per.add(o); per.add(mesh(new THREE.BoxGeometry(0.12, 0.03, 0.12), iron, x, 0.1, 0)); }
  per.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), glow('#fff1cf', 3), 0, 0.72, 0));
  put(per, 2.55, -0.9, 0);

  // ---- the giant chess clock on a plinth ----
  const clock = new THREE.Group();
  clock.add(mesh(new THREE.BoxGeometry(0.5, 0.3, 0.3), stone, 0, 0.15, 0));
  const body = mesh(new THREE.BoxGeometry(0.62, 0.32, 0.2), mat('#3a2a20', { roughness: 0.5 }), 0, 0.46, 0); clock.add(body);
  const hands = [];
  for (const x of [-0.15, 0.15]) {
    clock.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 20), mat(IVORY), x, 0.47, 0.105).rotateX(Math.PI / 2));
    const h = new THREE.Group(); h.position.set(x, 0.47, 0.12); h.userData.live = true;
    h.add(mesh(new THREE.BoxGeometry(0.012, 0.085, 0.006), mat(EBONY), 0, 0.04, 0)); clock.add(h); hands.push(h);
    clock.add(mesh(new THREE.BoxGeometry(0.1, 0.035, 0.06), mat('#c9433a'), x, x < 0 ? 0.64 : 0.63, 0));
    clock.add(mesh(new THREE.BoxGeometry(0.012, 0.03, 0.012), mat('#c9433a'), x + 0.05, 0.54, 0.12));
  }
  put(clock, -2.6, -1.3, 0.25);

  // ---- hedges, lamps, the path to the pier ----
  const hedge = mat('#2e5a34', { roughness: 0.95 });
  for (const [lx, lz, w, d] of [[-0.4, -2.75, 3.8, 0.3], [-2.75, 0.2, 0.3, 2.4], [-2.2, 2.2, 1.2, 0.3], [1.4, 2.2, 1.2, 0.3]]) put(mesh(new THREE.BoxGeometry(w, 0.32, d), hedge, 0, 0.16, 0), lx, lz);
  for (const [lx, lz] of [[-3.0, -2.6], [-3.1, 1.8], [2.1, -2.6], [2.9, 1.0]]) put(bush(0.26), lx, lz);
  const lampsAt = [[-2.3, -2.3], [1.5, -2.3], [-2.3, 1.7], [1.5, 1.7]];
  for (const [lx, lz] of lampsAt) {
    const l = new THREE.Group();
    l.add(beam([0, 0, 0], [0, 0.62, 0], 0.016, iron, 5));
    l.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), glow('#fff1cf', 3), 0, 0.66, 0));
    put(l, lx, lz);
    const pl = pool(0.9, '#ffe2a8', 0.35); put(pl, lx, lz, 0, 0.07);
  }
  for (let k = 0; k < 6; k++) { const lx = 1.9 + k * 0.42, lz = 0.2; put(mesh(new THREE.BoxGeometry(0.26, 0.03, 0.26), stone, 0, 0.015, 0), lx, lz); }
  const [qx, qz] = at(4.6, 0.2);
  const dock = pier(slot.x + qx, slot.z + qz, TH + Math.PI / 2, 2.4);

  // the white knight follows the arrow, pauses on g5, then is set back
  const [mx, mz] = sq(5, 2);
  const update = t => {
    const u = (t % 6) / 6;
    const k = u < 0.35 ? 0 : u < 0.65 ? (u - 0.35) / 0.3 : u < 0.9 ? 1 : 1 - (u - 0.9) / 0.1;
    const e = k * k * (3 - 2 * k);
    mover.position.set(mx + (ax1 - ax0) * e, 0.09 + Math.sin(e * Math.PI) * 0.18, mz + (az1 - az0) * e);
    hands[0].rotation.z = -t * 0.8; hands[1].rotation.z = -1.2;
  };
  update(1);

  const [fx, fz] = at(-0.1, -0.2);
  const L = (lx, lz, y, color, intensity, distance) => { const [x, z] = at(lx, lz); return { x: slot.x + x, y: base + y, z: slot.z + z, color, intensity, distance, decay: 1.6 }; };
  return island({
    objects: [g, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.2, slot.z),
    focusPoint: new THREE.Vector3(slot.x + fx, base + 0.3, slot.z + fz),
    clear: [{ x: slot.x, z: slot.z, r: 3.9 }, ...[[4.2, 0.2, 1.6], [1.4, 3.6, 2.0], [-1.6, 3.6, 1.8], [3.4, 2.2, 1.6], [0, 4.2, 1.8]].map(([lx, lz, r]) => { const [x, z] = at(lx, lz); return { x: slot.x + x, z: slot.z + z, r }; })],
    lights: [L(-0.4, 0.2, 1.4, '#ffe2a8', 3.2, 5.5), L(2.55, -0.9, 0.9, '#ffd9a0', 1.6, 3)],
    update,
    view: { off: [5.8, 5.4, 9.8], phone: [2.6, 9.4, 13.6] },
  });
}
