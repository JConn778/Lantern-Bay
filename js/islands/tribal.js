// Survivor Fantasy League: a sandy island with a tribal council set. A fire pit
// ringed by log benches and tiki torches, a thatched shelter, a flag for every
// team, a carved draft totem with the voting urn, and a canoe on the beach.
import { THREE, mat, glow, mesh, beam, palm, rock, person, pool, nightly, height, island, rng } from './kit.js';

const BAMBOO = '#b8975a', BAMBOO_D = '#8f7340', THATCH = '#c9a35c', THATCH_D = '#a8823f';

function bamboo(a, b, r, m) {
  const g = new THREE.Group();
  g.add(beam(a, b, r, m, 7));
  // nodes every so often
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.max(1, Math.floor(A.distanceTo(B) / 0.35));
  for (let i = 1; i < n; i++) {
    const p = A.clone().lerp(B, i / n);
    g.add(beam([p.x, p.y - 0.012, p.z], [p.x, p.y + 0.012, p.z], r * 1.3, mat(BAMBOO_D, { roughness: 0.8 }), 7));
  }
  return g;
}

// a flame that flickers: three nested glowing cones
function flame(s = 1) {
  const f = new THREE.Group();
  const outer = mesh(new THREE.ConeGeometry(0.09 * s, 0.32 * s, 8), glow('#ff7a26', 3.2), 0, 0.16 * s, 0);
  const inner = mesh(new THREE.ConeGeometry(0.05 * s, 0.22 * s, 8), glow('#ffd36a', 5), 0, 0.11 * s, 0);
  f.add(outer, inner);
  f.userData.live = true; f.userData.noCast = true;
  outer.userData.noCast = inner.userData.noCast = true;
  return f;
}

export function tribal(slot, project) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const r = rng(slot.seed);
  const ground = (lx, lz) => height(slot.x + lx, slot.z + lz) - base;
  const bam = mat(BAMBOO, { roughness: 0.75 });

  // ---- council: fire pit, benches, torches ----
  const cx = -0.5, cz = -0.4;
  const council = new THREE.Group();
  council.position.set(cx, 0.03, cz);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    const st = mesh(new THREE.DodecahedronGeometry(0.13, 0), mat(i % 2 ? '#6e6860' : '#827b70', { roughness: 0.95, flatShading: true }), Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5);
    st.scale.y = 0.7; st.rotation.y = i; council.add(st);
  }
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    council.add(beam([Math.cos(a) * 0.3, 0.04, Math.sin(a) * 0.3], [Math.cos(a + 2.4) * 0.12, 0.2, Math.sin(a + 2.4) * 0.12], 0.035, mat('#4a3424', { roughness: 0.95 }), 6));
  }
  const fire = new THREE.Group();
  const flames = [];
  for (const [x, z, s] of [[0, 0, 1.9], [0.12, 0.06, 1.3], [-0.1, 0.08, 1.2], [0.02, -0.12, 1.1]]) { const f = flame(s); f.position.set(x, 0.12, z); fire.add(f); flames.push(f); }
  fire.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), glow('#ff6a1a', 2.2), 0, 0.08, 0));
  fire.userData.live = true;
  council.add(fire);
  // log benches in a horseshoe facing the fire, open toward the board
  const logM = mat('#7a5a3c', { roughness: 0.92 }), logEnd = mat('#c9a77a', { roughness: 0.9 });
  const seats = [];
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * 0.95 + i / 4 * Math.PI * 0.95;
    const R = 1.5;
    const lg = new THREE.Group();
    const body = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.95, 10), logM); body.rotation.z = Math.PI / 2; lg.add(body);
    for (const s of [-1, 1]) { const e = mesh(new THREE.CircleGeometry(0.115, 10), logEnd, s * 0.476, 0, 0); e.rotation.y = s * Math.PI / 2; lg.add(e); }
    lg.position.set(Math.cos(a) * R, 0.12, Math.sin(a) * R);
    lg.rotation.y = -a + Math.PI / 2;
    council.add(lg);
    seats.push(a);
  }
  // castaways around the fire
  const shirts = ['#e07a2f', '#2f8f8a', '#7a4fa0', '#d9b23a', '#c9433a', '#3f6fb5', '#e8e2d4'];
  seats.forEach((a, i) => {
    for (const o of [-0.22, 0.22]) {
      if ((i + (o > 0)) % 3 === 2) continue;
      const pp = person(shirts[(i * 2 + (o > 0)) % shirts.length], { h: 0.44, seed: i * 7 + (o > 0 ? 3 : 1), pose: 1, pants: '#5a4a3a' });
      const t = new THREE.Vector3(Math.cos(a) * 1.5, 0.12, Math.sin(a) * 1.5);
      const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(o);
      pp.position.copy(t).add(side); pp.position.y = 0.1;
      pp.lookAt(0, pp.position.y, 0);
      council.add(pp);
    }
  });
  // tiki torches in a ring
  const torchFlames = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + 0.2;
    const R = 2.45;
    const t = new THREE.Group();
    t.add(bamboo([0, -0.05, 0], [0, 0.95, 0], 0.035, bam));
    t.add(mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.14, 8), mat('#5a3d22', { roughness: 0.9 }), 0, 1.0, 0));
    const f = flame(0.75); f.position.y = 1.06; t.add(f); torchFlames.push(f);
    t.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
    council.add(t);
  }
  g.add(council);
  const firePool = pool(3.4, '#ff9a4a', 0.75); firePool.position.set(cx, 0.06, cz); g.add(firePool);

  // ---- the shelter: bamboo frame, thatched roof, a hammock-ish bench ----
  const shelter = new THREE.Group();
  const SW = 1.7, SD = 1.1, SH = 0.8;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shelter.add(bamboo([x * SW / 2, -0.05, z * SD / 2], [x * SW / 2, SH, z * SD / 2], 0.04, bam));
  shelter.add(mesh(new THREE.BoxGeometry(SW, 0.06, SD), mat('#9a7a4a', { roughness: 0.9 }), 0, 0.28, 0));
  const thatch = mat(THATCH, { roughness: 1 }), thatchD = mat(THATCH_D, { roughness: 1 });
  for (const s of [-1, 1]) {
    const slab = mesh(new THREE.BoxGeometry(SW + 0.4, 0.07, SD * 0.78), s > 0 ? thatch : thatchD, 0, SH + 0.28, s * SD * 0.3);
    slab.rotation.x = s * 0.82; slab.position.y = SH + 0.36; shelter.add(slab);
    for (let k = 0; k < 9; k++) {
      const fr = mesh(new THREE.BoxGeometry(0.2, 0.025, 0.18), thatchD, -SW / 2 - 0.1 + k * (SW + 0.2) / 8, SH + 0.02, s * SD * 0.64);
      fr.rotation.x = s * 0.9; shelter.add(fr);
    }
  }
  shelter.add(bamboo([-SW / 2 - 0.1, SH + 0.5, 0], [SW / 2 + 0.1, SH + 0.5, 0], 0.035, bam));
  const shx = -2.7, shz = -2.0;
  shelter.position.set(shx, ground(shx, shz), shz); shelter.rotation.y = 0.5;
  g.add(shelter);

  // ---- a flag on a bamboo pole for each team ----
  const flagCols = ['#e07a2f', '#2f8f8a', '#7a4fa0', '#d9b23a', '#c9433a'];
  const flagGroup = new THREE.Group();
  const flagMeshes = [];
  flagCols.forEach((c, i) => {
    const fx = 0.6 + i * 0.55, fz = -3.0 + i * 0.12;
    const fp = new THREE.Group();
    fp.add(bamboo([0, 0, 0], [0, 1.55 - (i % 2) * 0.15, 0], 0.025, bam));
    const cloth = mesh(new THREE.PlaneGeometry(0.42, 0.26, 6, 1), mat(c, { side: THREE.DoubleSide, roughness: 0.8 }), 0.22, 1.4 - (i % 2) * 0.15, 0);
    cloth.userData.live = true; flagMeshes.push(cloth);
    fp.add(cloth);
    fp.position.set(fx, ground(fx, fz), fz);
    flagGroup.add(fp);
  });
  g.add(flagGroup);

  // ---- the draft totem: one carved band per team, a torch on top, and the voting urn ----
  const board = new THREE.Group();
  const carve = mat('#7a5232', { roughness: 0.9 }), carveD = mat('#4e321c', { roughness: 0.9 });
  board.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 1.9, 10), carve, 0, 0.95, 0));
  flagCols.forEach((c, i) => {
    const y = 0.32 + i * 0.32;
    board.add(mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.11, 12), mat(c, { roughness: 0.7 }), 0, y, 0));
    // a carved face between bands: brow, eyes, mouth
    board.add(mesh(new THREE.BoxGeometry(0.24, 0.035, 0.06), carveD, 0, y + 0.13, 0.17));
    for (const s of [-1, 1]) board.add(mesh(new THREE.SphereGeometry(0.028, 8, 6), mat('#f1e3c2'), s * 0.065, y + 0.085, 0.178));
  });
  for (const s of [-1, 1]) { const w = mesh(new THREE.BoxGeometry(0.34, 0.05, 0.1), carve, s * 0.32, 1.72, 0); w.rotation.z = s * 0.35; board.add(w); }
  board.add(mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.14, 10), carveD, 0, 1.96, 0));
  { const f = flame(1.2); f.position.set(0, 2.02, 0); board.add(f); torchFlames.push(f); }
  // the urn on a bamboo stand beside it
  const urn = new THREE.Group();
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) urn.add(bamboo([x * 0.14, 0, z * 0.14], [x * 0.14, 0.42, z * 0.14], 0.02, bam));
  urn.add(mesh(new THREE.BoxGeometry(0.38, 0.04, 0.38), mat('#9a7a4a', { roughness: 0.9 }), 0, 0.44, 0));
  const pot = mesh(new THREE.SphereGeometry(0.14, 14, 10), mat('#9c5a36', { roughness: 0.75 }), 0, 0.58, 0); pot.scale.y = 1.15; urn.add(pot);
  urn.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 12), mat('#7e4426', { roughness: 0.75 }), 0, 0.74, 0));
  urn.add(mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 14), mat('#7e4426'), 0, 0.78, 0).rotateX(Math.PI / 2));
  urn.position.set(0.62, 0, 0.25);
  board.add(urn);
  const bx = 2.55, bz = -1.0;
  board.position.set(bx, ground(bx, bz) - 0.04, bz); board.rotation.y = 0.62;
  g.add(board);

  // ---- an idol on a stump, by the path ----
  const idol = new THREE.Group();
  idol.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.32, 10), mat('#6b4a2e', { roughness: 0.95 }), 0, 0.16, 0));
  const head = mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.28, 8), mat('#d6a64a', { metalness: 0.7, roughness: 0.35 }), 0, 0.47, 0); idol.add(head);
  idol.add(mesh(new THREE.BoxGeometry(0.11, 0.025, 0.02), mat('#3a2410'), 0, 0.52, 0.08));
  idol.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), mat('#d6a64a', { metalness: 0.7, roughness: 0.35 }), 0, 0.63, 0));
  const ix = 1.35, iz = 1.9;
  idol.position.set(ix, ground(ix, iz), iz);
  g.add(idol);

  // ---- palms round the rim, rocks, a canoe on the beach ----
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * Math.PI * 2 + r() * 0.3;
    if (a > 0.25 && a < 1.25) continue; // keep the camera's side open
    const rr = 3.9 + r() * 1.2;
    const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
    const p = palm(1.5 + r() * 0.9, i + slot.seed);
    p.position.set(lx, ground(lx, lz) - 0.05, lz);
    p.rotation.y = r() * 6.28;
    g.add(p);
  }
  for (let i = 0; i < 8; i++) {
    const a = r() * 6.28, rr = 4.4 + r();
    const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
    const rk = rock(0.18 + r() * 0.2, i + 40, '#8d867a');
    rk.position.set(lx, ground(lx, lz), lz); g.add(rk);
  }
  // low beach scrub and shells on the camera side
  for (let i = 0; i < 9; i++) {
    const a = 0.1 + i / 8 * 1.4, rr = 3.6 + (i % 3) * 0.6;
    const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
    const b = mesh(new THREE.IcosahedronGeometry(0.2 + (i % 3) * 0.06, 1), mat(i % 2 ? '#5a8a3a' : '#6f9a40', { roughness: 0.9, flatShading: true }), lx, ground(lx, lz) + 0.08, lz);
    b.scale.y = 0.6; g.add(b);
  }
  const canoe = new THREE.Group();
  const hull = mesh(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#8a5a34', { roughness: 0.85, side: THREE.DoubleSide }));
  hull.scale.set(0.42, 0.42, 2.0); canoe.add(hull);
  canoe.add(mesh(new THREE.BoxGeometry(0.36, 0.02, 0.06), mat('#6b4428'), 0, -0.02, 0.3));
  canoe.add(mesh(new THREE.BoxGeometry(0.36, 0.02, 0.06), mat('#6b4428'), 0, -0.02, -0.35));
  canoe.add(beam([-0.15, 0.05, 0.4], [0.35, -0.02, -0.65], 0.015, mat('#c9a77a')));
  const kx = slot.x + 2.6, kz = slot.z + 3.4;
  canoe.position.set(kx, Math.max(height(kx, kz), 0) + 0.21, kz); canoe.rotation.y = 0.9; canoe.rotation.z = 0.08;

  const flick = (f, t, k) => { const v = 0.85 + 0.15 * Math.sin(t * 13 + k) + 0.1 * Math.sin(t * 23 + k * 2.3); f.scale.set(1, v, 1); };
  const update = t => {
    flames.forEach((f, i) => flick(f, t, i * 1.7));
    torchFlames.forEach((f, i) => flick(f, t, i * 2.9 + 1));
    flagMeshes.forEach((m, i) => { m.rotation.y = Math.sin(t * 1.8 + i) * 0.35; });
  };
  update(4);

  return island({
    objects: [g, canoe],
    anchor: new THREE.Vector3(slot.x, base + 4.6, slot.z),
    focusPoint: new THREE.Vector3(slot.x + 0.1, base + 0.7, slot.z - 0.2),
    clear: [{ x: slot.x, z: slot.z, r: 5.3 }],
    lights: [
      { x: slot.x + cx, y: base + 1.2, z: slot.z + cz, color: '#ff9446', intensity: 7, distance: 7, decay: 1.6 },
      { x: slot.x + bx, y: base + 2.4, z: slot.z + bz + 0.4, color: '#ffb066', intensity: 2, distance: 3.5, decay: 1.5 },
    ],
    update,
    view: { off: [7.4, 6.4, 12.2], phone: [3, 10.5, 15.5] },
  });
}
