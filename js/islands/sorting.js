// Faves n' Saves: everything you saved washes up as bottles, gets read in the
// sorting hut, then goes to the To-Do pegboard or the Reference shelf.
import { THREE, mat, glow, mesh, beam, person, pier, pool, height, island } from './kit.js';

const WOOD = '#8c7a62', WOOD_D = '#5a4a3e', RIBBON = '#c9433a', NOTE = '#f4efe3';
const GLASS = ['#7fc4a8', '#a6cfe0', '#9fd0b8'];

function bottle(i) {
  const g = new THREE.Group();
  const m = mat(GLASS[i % 3], { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10), m, 0, 0, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.06, 10), m, 0, 0.11, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.03, 8), mat('#a07a50'), 0, 0.15, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8), mat(NOTE), 0, 0, 0));
  return g;
}

export function sorting(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const ground = (lx, lz) => height(slot.x + lx, slot.z + lz) - base;
  const put = (o, x, z, ry = 0) => { o.position.set(x, ground(x, z), z); o.rotation.y = ry; g.add(o); return o; };
  const wood = mat(WOOD, { roughness: 0.9 }), woodD = mat(WOOD_D, { roughness: 0.9 });

  // ---- the sorting hut: weathered boards, lit window, a bookmark ribbon on the roof ----
  const hut = new THREE.Group();
  hut.add(mesh(new THREE.BoxGeometry(1.3, 0.75, 0.95), wood, 0, 0.375, 0));
  for (let k = 1; k < 7; k++) hut.add(mesh(new THREE.BoxGeometry(1.31, 0.008, 0.96), woodD, 0, k * 0.107, 0));
  for (const sd of [-1, 1]) { const r = mesh(new THREE.BoxGeometry(1.45, 0.05, 0.62), mat('#4a4f5a', { roughness: 0.8 }), 0, 0.92, sd * 0.24); r.rotation.x = sd * 0.62; hut.add(r); }
  hut.add(mesh(new THREE.PlaneGeometry(0.38, 0.28), glow('#ffd9a0', 1.6), -0.25, 0.42, 0.478));
  hut.add(mesh(new THREE.BoxGeometry(0.44, 0.04, 0.06), woodD, -0.25, 0.26, 0.49));
  hut.add(mesh(new THREE.BoxGeometry(0.26, 0.5, 0.02), woodD, 0.35, 0.25, 0.48));
  const reader = person('#e0b13e', { h: 0.34, seed: 3 }); reader.position.set(-0.25, 0.02, 0.3); reader.rotation.y = Math.PI; hut.add(reader);
  hut.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), glow('#fff1cf', 3), -0.1, 0.42, 0.4));
  // the ribbon: a mast on the ridge flying a long red bookmark
  hut.add(beam([0.4, 1.0, 0], [0.4, 1.5, 0], 0.012, mat('#2b2b2b')));
  const ribbonGeo = new THREE.PlaneGeometry(0.9, 0.09, 12, 1);
  ribbonGeo.translate(0.45, 0, 0);
  const ribbon = mesh(ribbonGeo, mat(RIBBON, { side: THREE.DoubleSide, roughness: 0.7 }), 0.4, 1.45, 0);
  ribbon.userData.live = true; hut.add(ribbon);
  put(hut, -0.3, -0.6, 0.4);

  // ---- paths out of the hut ----
  const gravel = mat('#c9bfa6', { roughness: 1 });
  const trail = (pts) => pts.forEach(([x, z], i) => { const s = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 8), gravel, x, ground(x, z) + 0.01, z); s.scale.x = 1.4; s.userData.noCast = true; g.add(s); });
  trail([[0.55, -0.85], [0.8, -1.3], [1.0, -1.7]]);
  trail([[-0.9, -0.0], [-1.3, 0.1], [-1.7, 0.1], [-2.05, 0.0]]);
  trail([[0.6, -0.9], [1.1, -1.2], [1.6, -1.5], [2.5, -1.75], [3.0, -2.0], [3.5, -2.25], [4.0, -2.5]]);

  // ---- To-Do: a tall pegboard with notes hung in order ----
  const todo = new THREE.Group();
  for (const x of [-0.3, 0.3]) todo.add(beam([x, 0, 0], [x, 1.5, 0], 0.03, woodD));
  todo.add(mesh(new THREE.BoxGeometry(0.66, 1.3, 0.04), wood, 0, 0.85, 0));
  for (let k = 0; k < 6; k++) {
    const y = 1.38 - k * 0.2;
    todo.add(mesh(new THREE.BoxGeometry(0.42, 0.13, 0.01), mat(NOTE, { roughness: 0.9 }), 0.03, y, 0.026));
    todo.add(mesh(new THREE.SphereGeometry(0.02, 8, 6), mat(RIBBON), -0.22, y, 0.03));
    todo.add(mesh(new THREE.BoxGeometry(0.26 - k * 0.02, 0.012, 0.004), mat('#5a6070'), 0.05, y, 0.033));
  }
  put(todo, 1.15, -2.05, 0.1);

  // ---- Reference: an open bookcase under a slate roof ----
  const ref = new THREE.Group();
  ref.add(mesh(new THREE.BoxGeometry(1.0, 0.9, 0.3), mat('#7a5a3c', { roughness: 0.85 }), 0, 0.45, -0.04));
  ref.add(mesh(new THREE.BoxGeometry(1.14, 0.05, 0.44), mat('#4a4f5a'), 0, 0.93, 0));
  const spines = ['#e0b13e', '#3f8f5a', '#2f6fa8', '#c9433a', '#e8e2d4', '#7a4fa0'];
  for (let r = 0; r < 3; r++) {
    ref.add(mesh(new THREE.BoxGeometry(0.94, 0.02, 0.24), mat('#4e3a28'), 0, 0.1 + r * 0.28, 0.06));
    for (let k = 0; k < 11; k++) {
      const jar = (k + r) % 4 === 2;
      ref.add(jar ? mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), mat(GLASS[k % 3], { roughness: 0.2 }), -0.4 + k * 0.08, 0.17 + r * 0.28, 0.06)
                  : mesh(new THREE.BoxGeometry(0.05, 0.16 + (k % 3) * 0.03, 0.16), mat(spines[(k + r * 2) % 6], { roughness: 0.8 }), -0.4 + k * 0.08, 0.19 + r * 0.28 + (k % 3) * 0.015, 0.07));
    }
  }
  put(ref, -2.55, 0.15, 0.7);

  // ---- the jetty, the net full of bottles, bottles drifting in ----
  const A = 2.12, px = slot.x + 4.67, pz = slot.z - 2.86;
  const dock = pier(px, pz, A, 2.6);
  const net = new THREE.Group();
  net.add(mesh(new THREE.TorusGeometry(0.32, 0.015, 6, 20), mat('#c9a77a'), 0, 0, 0).rotateX(Math.PI / 2));
  for (let i = 0; i < 6; i++) { const b = bottle(i); b.position.set(Math.cos(i) * 0.16, 0.02, Math.sin(i) * 0.16); b.rotation.set(1.3, i, 0.2); net.add(b); }
  const ex = px + Math.sin(A) * 2.5, ez = pz + Math.cos(A) * 2.5;
  net.position.set(ex + 0.3, 0.02, ez - 0.35);
  const keeper = person('#3f6f5a', { h: 0.36, seed: 8 }); keeper.position.set(px + Math.sin(A) * 2.0, 0.36, pz + Math.cos(A) * 2.0); keeper.rotation.y = A + 1.2;
  const lantern = mesh(new THREE.SphereGeometry(0.05, 8, 6), glow('#ffd36a', 3.5), ex, 0.62, ez);
  const drift = [];
  for (let i = 0; i < 5; i++) { const b = bottle(i + 1); b.userData.live = true; drift.push(b); }
  const sea = new THREE.Group(); sea.add(net, keeper, lantern, ...drift);
  const winPool = pool(1.4, '#ffd9a0', 0.45); winPool.position.set(-0.15, 0.06, 0.0); g.add(winPool);

  const update = t => {
    ribbon.rotation.y = Math.sin(t * 2) * 0.25;
    drift.forEach((b, i) => {
      const a = i * 1.3 + t * 0.05;
      b.position.set(ex + 0.4 + Math.cos(a) * (0.7 + i * 0.25), 0.02 + Math.sin(t * 1.6 + i) * 0.03, ez + 0.3 + Math.sin(a) * (0.5 + i * 0.2));
      b.rotation.set(1.4 + Math.sin(t + i) * 0.2, i, Math.sin(t * 1.3 + i) * 0.3);
    });
  };
  update(4);

  return island({
    objects: [g, dock, sea],
    anchor: new THREE.Vector3(slot.x, base + 4.2, slot.z),
    focusPoint: new THREE.Vector3(slot.x + 1.4, base + 0.4, slot.z - 0.8),
    clear: [{ x: slot.x, z: slot.z, r: 3.6 }, { x: slot.x + 3.8, z: slot.z - 2.3, r: 1.6 }, { x: slot.x + 1.8, z: slot.z + 3.0, r: 2.0 }, { x: slot.x - 0.8, z: slot.z + 3.4, r: 1.8 }],
    lights: [
      { x: slot.x - 0.2, y: base + 1.0, z: slot.z + 0.2, color: '#ffd9a0', intensity: 3.5, distance: 5, decay: 1.6 },
      { x: ex, y: 1.0, z: ez, color: '#ffd36a', intensity: 1.6, distance: 3, decay: 1.5 },
    ],
    update,
    view: { off: [6.6, 5.6, 10.8], phone: [2.8, 9.6, 14] },
  });
}
