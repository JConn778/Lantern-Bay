// Stoic Bot: a stoa on the hilltop. A philosopher at a lectern, a bronze balance
// holding the answer and its source level, a scribe checking a scroll, and the
// library of scrolls behind the colonnade.
import { THREE, mat, glow, mesh, beam, person, pier, pool, height, island } from './kit.js';

const MARBLE = '#efe9dc', MARBLE_D = '#d8d0bf', TILE = '#b8564a', BRONZE = '#a8823a';

function cypress(h) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.2, 5), mat('#5a4030'), 0, 0.1, 0));
  const c = mesh(new THREE.SphereGeometry(0.16, 8, 8), mat('#2c4a2e', { roughness: 0.9, flatShading: true }), 0, 0.15 + h / 2, 0);
  c.scale.set(1, h / 0.32, 1); g.add(c);
  return g;
}
function olive() {
  const g = new THREE.Group();
  g.add(beam([0, 0, 0], [0.05, 0.3, 0.02], 0.035, mat('#6b5a48')));
  for (const [x, y, z, r] of [[0, 0.4, 0, 0.2], [0.14, 0.34, 0.06, 0.14], [-0.12, 0.35, -0.05, 0.15]]) g.add(mesh(new THREE.IcosahedronGeometry(r, 1), mat('#8aa06a', { roughness: 0.9, flatShading: true }), x, y, z));
  return g;
}
function brazier() {
  const g = new THREE.Group();
  const b = mat(BRONZE, { metalness: 0.7, roughness: 0.4 });
  for (let i = 0; i < 3; i++) { const a = i * 2.09; g.add(beam([Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], [Math.cos(a) * 0.04, 0.42, Math.sin(a) * 0.04], 0.01, b)); }
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.05, 0.07, 10), b, 0, 0.45, 0));
  const f = mesh(new THREE.ConeGeometry(0.06, 0.16, 7), glow('#ff9a3c', 3.5), 0, 0.56, 0);
  f.userData.live = f.userData.noCast = true; g.add(f);
  g.userData.flame = f;
  return g;
}

export function stoa(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const ground = (lx, lz) => height(slot.x + lx, slot.z + lz) - base;
  const put = (o, x, z, ry = 0) => { o.position.set(x, ground(x, z), z); o.rotation.y = ry; g.add(o); return o; };
  const marble = mat(MARBLE, { roughness: 0.55 }), marbleD = mat(MARBLE_D, { roughness: 0.6 });

  // ---- the stoa: stepped base, ten Doric columns, entablature, tiled roof ----
  const s = new THREE.Group();
  const L = 3.2, D = 1.1, H = 0.82;
  s.add(mesh(new THREE.BoxGeometry(L + 0.3, 0.06, D + 0.3), marbleD, 0, 0.03, 0));
  s.add(mesh(new THREE.BoxGeometry(L + 0.16, 0.06, D + 0.16), marble, 0, 0.09, 0));
  for (let i = 0; i < 10; i++) {
    const x = -L / 2 + 0.12 + i * (L - 0.24) / 9;
    s.add(mesh(new THREE.CylinderGeometry(0.05, 0.062, H, 12), marble, x, 0.12 + H / 2, D / 2 - 0.06));
    s.add(mesh(new THREE.BoxGeometry(0.14, 0.03, 0.14), marble, x, 0.12 + H + 0.015, D / 2 - 0.06));
  }
  // back wall with the scroll library behind the columns
  s.add(mesh(new THREE.BoxGeometry(L, H, 0.08), marbleD, 0, 0.12 + H / 2, -D / 2 + 0.06));
  for (let r = 0; r < 3; r++) {
    s.add(mesh(new THREE.BoxGeometry(1.6, 0.025, 0.14), mat('#6b4b33'), 0.2, 0.3 + r * 0.22, -D / 2 + 0.17));
    for (let k = 0; k < 14; k++) {
      const sc = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 8), mat(k % 3 ? '#e8d6a8' : '#d9c08a', { roughness: 0.9 }), -0.55 + k * 0.11, 0.335 + r * 0.22, -D / 2 + 0.17);
      sc.rotation.x = Math.PI / 2; s.add(sc);
    }
  }
  s.add(mesh(new THREE.BoxGeometry(L + 0.1, 0.12, D + 0.06), marble, 0, 0.12 + H + 0.09, 0));
  s.add(mesh(new THREE.BoxGeometry(L + 0.1, 0.03, 0.02), mat('#c9a24a'), 0, 0.12 + H + 0.1, D / 2 + 0.04));
  const tile = mat(TILE, { roughness: 0.8 });
  for (const sd of [-1, 1]) { const r = mesh(new THREE.BoxGeometry(L + 0.24, 0.05, D * 0.62), tile, 0, 0.12 + H + 0.27, sd * D * 0.25); r.rotation.x = sd * 0.42; s.add(r); }
  put(s, -0.2, -0.9, 0.35);

  // ---- the lectern, the philosopher and two listeners ----
  put(mesh(new THREE.BoxGeometry(0.16, 0.3, 0.12), marble, 0, 0.15, 0), -0.75, 0.55, 0.35);
  const sage = put(person('#f1ebdc', { h: 0.4, seed: 3, pants: '#f1ebdc' }), -0.75, 0.38, 0.35 + Math.PI);
  sage.rotation.y = 0.35;
  const bench = put(mesh(new THREE.BoxGeometry(0.5, 0.08, 0.14), marbleD, 0, 0.1, 0), -0.8, 1.35, 0.35);
  for (const [dx, c, sd] of [[-0.13, '#7a8fb5', 4], [0.13, '#b56a4a', 8]]) {
    const p = person(c, { h: 0.36, seed: sd }); p.position.set(dx, 0.04, 0); p.rotation.y = Math.PI; bench.add(p);
  }

  // ---- the balance: the answer on one pan, its source on the other, level ----
  const bal = new THREE.Group();
  const bz = mat(BRONZE, { metalness: 0.75, roughness: 0.35 });
  bal.add(mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.08, 12), marbleD, 0, 0.04, 0));
  bal.add(beam([0, 0.08, 0], [0, 0.78, 0], 0.025, bz));
  const arm = new THREE.Group(); arm.position.y = 0.78; arm.userData.live = true; bal.add(arm);
  arm.add(beam([-0.42, 0, 0], [0.42, 0, 0], 0.016, bz));
  for (const sd of [-1, 1]) {
    for (const dz of [-0.06, 0.06]) arm.add(beam([sd * 0.42, 0, 0], [sd * 0.42, -0.32, dz], 0.004, bz, 3));
    arm.add(mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.025, 14), bz, sd * 0.42, -0.33, 0));
  }
  arm.add(mesh(new THREE.BoxGeometry(0.1, 0.13, 0.03), mat('#cfc8b8', { roughness: 0.8 }), -0.42, -0.25, 0));
  const scroll = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), mat('#e8d6a8'), 0.42, -0.3, 0); scroll.rotation.z = Math.PI / 2; arm.add(scroll);
  arm.add(mesh(new THREE.BoxGeometry(0.12, 0.004, 0.08), mat('#f1e3c2'), 0.42, -0.315, 0.03));
  put(bal, 0.75, 0.55, 0.35);

  // ---- the scribe checking a scroll under a lens ----
  const desk = new THREE.Group();
  desk.add(mesh(new THREE.BoxGeometry(0.46, 0.04, 0.26), mat('#7a5a3c'), 0, 0.24, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) desk.add(beam([x * 0.2, 0, z * 0.1], [x * 0.2, 0.24, z * 0.1], 0.012, mat('#5a4030')));
  desk.add(mesh(new THREE.BoxGeometry(0.3, 0.004, 0.12), mat('#f1e3c2'), 0, 0.262, 0));
  desk.add(mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 14), bz, 0.06, 0.29, 0.02).rotateX(Math.PI / 2.4));
  const scribe = person('#4a6f8a', { h: 0.36, seed: 6 }); scribe.position.set(0, 0, -0.22); desk.add(scribe);
  put(desk, 1.55, 0.1, -0.4);

  // ---- braziers along the colonnade ----
  const flames = [];
  for (const [x, z] of [[-1.85, 0.0], [0.25, 0.25], [1.75, -0.95], [-0.2, 1.75]]) flames.push(put(brazier(), x, z).userData.flame);

  // ---- cypresses and olives, a path down to the pier ----
  for (const [x, z, h] of [[-2.4, -1.6, 0.9], [-2.6, -0.6, 0.7], [2.3, -1.9, 0.8], [2.0, 1.4, 0.75], [-1.9, 2.1, 0.65]]) put(cypress(h), x, z);
  for (const [x, z] of [[-1.6, 2.9], [0.9, 2.5], [2.8, 0.4], [-3.0, 1.2]]) put(olive(), x, z, x);
  const path = mat(MARBLE_D, { roughness: 0.8 });
  for (let i = 0; i < 9; i++) { const u = i / 8, x = 0.2 + u * 2.7 + Math.sin(u * 5) * 0.3, z = 1.0 + u * 3.6; const st = mesh(new THREE.BoxGeometry(0.34, 0.04, 0.22), path, x, ground(x, z) + 0.02, z); st.rotation.y = 0.6; st.userData.noCast = true; g.add(st); }

  const lamp = pool(2.8, '#ffc77a', 0.5); lamp.position.set(0, 0.06, 0.2); g.add(lamp);
  const dock = pier(slot.x + 3.4, slot.z + 5.6, 0.62, 2.4);

  const update = t => {
    arm.rotation.z = Math.sin(t * 0.6) * 0.12 * Math.exp(-((t % 12) / 4));
    flames.forEach((f, i) => f.scale.set(1, 0.85 + 0.2 * Math.sin(t * 11 + i * 2), 1));
  };
  update(4);

  return island({
    objects: [g, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.4, slot.z),
    focusPoint: new THREE.Vector3(slot.x, base + 0.6, slot.z - 0.1),
    clear: [{ x: slot.x, z: slot.z, r: 3.6 }, { x: slot.x + 2.2, z: slot.z + 3.4, r: 1.6 }, { x: slot.x + 2.6, z: slot.z + 1.6, r: 1.6 }, { x: slot.x - 1.6, z: slot.z + 3, r: 1.4 }],
    lights: [
      { x: slot.x + 0.3, y: base + 1.3, z: slot.z + 1.3, color: '#ffb066', intensity: 5, distance: 6.5, decay: 1.6 },
      { x: slot.x - 0.2, y: base + 1.2, z: slot.z - 0.5, color: '#ffe2a8', intensity: 1.6, distance: 3, decay: 1.5 },
    ],
    update,
    view: { off: [6.2, 5.6, 10.4], phone: [2.8, 9.6, 14] },
  });
}
