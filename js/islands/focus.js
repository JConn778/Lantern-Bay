// Fauxcus: a glass focus-group pavilion. Eight different personas around a table
// with the concept glowing at its centre, a moderator at the flip chart, and a
// dark observation booth behind the one-way mirror. Hands go up one at a time.
import { THREE, mat, glow, mesh, beam, canvasTex, person, bush, pier, pool, height, island } from './kit.js';

const FRAME = '#3a4150', FLOOR = '#e9e4da', GLASS = '#bfe3f0';
const SHIRTS = ['#e07a2f', '#2f8f8a', '#7a4fa0', '#d9b23a', '#c9433a', '#3f6fb5', '#9fc3d8', '#d47a9a'];

export function focus(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const ground = (lx, lz) => height(slot.x + lx, slot.z + lz) - base;
  const put = (o, x, z, ry = 0) => { o.position.set(x, ground(x, z), z); o.rotation.y = ry; g.add(o); return o; };
  const frame = mat(FRAME, { roughness: 0.5, metalness: 0.4 });

  // ---- the pavilion: local +x runs across the screen, +z faces the camera ----
  const P = new THREE.Group();
  const W = 3.4, D = 2.0, H = 0.62, split = -0.55;
  P.add(mesh(new THREE.BoxGeometry(W + 0.2, 0.08, D + 0.2), mat('#cfc8b8'), 0, 0.04, 0));
  P.add(mesh(new THREE.BoxGeometry(W, 0.02, D), mat(FLOOR, { roughness: 0.6 }), 0, 0.09, 0));
  const glass = mat(GLASS, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false });
  const y0 = 0.1;
  // posts and a perimeter beam; the room's roof is just slats so you can see in
  for (const x of [-W / 2, split, 0.55, W / 2]) for (const z of [-D / 2, D / 2]) P.add(beam([x, y0, z], [x, y0 + H, z], 0.025, frame, 4));
  for (const z of [-D / 2, D / 2]) P.add(mesh(new THREE.BoxGeometry(W + 0.06, 0.05, 0.06), frame, 0, y0 + H, z));
  for (const x of [-W / 2, W / 2]) P.add(mesh(new THREE.BoxGeometry(0.06, 0.05, D + 0.06), frame, x, y0 + H, 0));
  for (let k = 0; k < 7; k++) P.add(mesh(new THREE.BoxGeometry(0.04, 0.03, D), frame, split + 0.22 + k * 0.3, y0 + H, 0));
  // glass: back and right walls, and a low front sill so the room stays open to view
  P.add(mesh(new THREE.BoxGeometry(W / 2 - split, H, 0.01), glass, (W / 2 + split) / 2, y0 + H / 2, -D / 2));
  P.add(mesh(new THREE.BoxGeometry(0.01, H, D), glass, W / 2, y0 + H / 2, 0));
  P.add(mesh(new THREE.BoxGeometry(W / 2 - split, H * 0.35, 0.01), glass, (W / 2 + split) / 2, y0 + H * 0.175, D / 2));

  // ---- the one-way mirror and the dark booth behind it ----
  const mirror = mesh(new THREE.BoxGeometry(0.03, H, D), mat('#9fb8c8', { roughness: 0.08, metalness: 0.95 }), split, y0 + H / 2, 0);
  P.add(mirror);
  const dark = mat('#1c2028', { roughness: 0.9 });
  P.add(mesh(new THREE.BoxGeometry(-split - (-W / 2), 0.06, D + 0.06), dark, (split - W / 2) / 2, y0 + H + 0.03, 0));
  P.add(mesh(new THREE.BoxGeometry(-split + W / 2 - 0.08, 0.03, D - 0.04), mat('#55753f', { roughness: 1 }), (split - W / 2) / 2, y0 + H + 0.075, 0));
  P.add(mesh(new THREE.BoxGeometry(0.02, H, D), dark, -W / 2, y0 + H / 2, 0));
  P.add(mesh(new THREE.BoxGeometry(-split + W / 2, H, 0.02), dark, (split - W / 2) / 2, y0 + H / 2, -D / 2));
  P.add(mesh(new THREE.BoxGeometry(-split + W / 2, H, 0.02), mat('#1d222b', { transparent: true, opacity: 0.55, depthWrite: false }), (split - W / 2) / 2, y0 + H / 2, D / 2));
  const desk = mesh(new THREE.BoxGeometry(0.16, 0.03, 1.2), mat('#3a3f4a'), split - 0.16, y0 + 0.22, 0); P.add(desk);
  for (const [z, c, sd] of [[-0.28, '#4a5262', 4], [0.28, '#5a5f6a', 9]]) {
    const o = person(c, { h: 0.34, seed: sd, pose: 1, pants: '#2a2e36' }); o.position.set(split - 0.42, y0, z); P.add(o);
    P.add(mesh(new THREE.BoxGeometry(0.07, 0.004, 0.09), mat('#cfc8b8'), split - 0.17, y0 + 0.237, z));
  }
  P.add(mesh(new THREE.SphereGeometry(0.02, 6, 5), glow('#ff8a5a', 1.4), split - 0.18, y0 + 0.26, -0.5));

  // ---- the table, the concept, the eight personas ----
  const tx = 0.55, tz = 0.05;
  P.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 28), mat('#8a6a48', { roughness: 0.6 }), tx, y0 + 0.18, tz));
  P.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.17, 10), mat('#5a4030'), tx, y0 + 0.085, tz));
  const concept = mesh(new THREE.BoxGeometry(0.12, 0.09, 0.12), glow('#ffd36a', 1.8), tx, y0 + 0.24, tz);
  concept.userData.live = true; P.add(concept);
  const arms = [];
  SHIRTS.forEach((c, i) => {
    const a = i / 8 * Math.PI * 2 + 0.2, r = 0.6;
    const seat = new THREE.Group();
    seat.position.set(tx + Math.cos(a) * r, y0, tz + Math.sin(a) * r);
    seat.rotation.y = -a - Math.PI / 2;
    seat.add(mesh(new THREE.BoxGeometry(0.13, 0.03, 0.13), mat('#2b2f38'), 0, 0.1, 0.02));
    seat.add(person(c, { h: 0.34, seed: i + 2, pose: 1 }));
    const arm = new THREE.Group(); arm.position.set(0.055, 0.17, 0); arm.userData.live = true;
    arm.add(beam([0, 0, 0], [0, 0.17, 0], 0.022, mat(c), 5));
    arm.add(mesh(new THREE.SphereGeometry(0.028, 8, 6), mat('#e8c9a4'), 0, 0.185, 0));
    seat.add(arm); arms.push(arm);
    P.add(seat);
  });

  // ---- the moderator and the flip chart ----
  const chartTex = canvasTex(192, 256, (c, w, h) => {
    c.fillStyle = '#f7f4ec'; c.fillRect(0, 0, w, h);
    const notes = ['#ffd36a', '#9fd0b8', '#f4a7b9', '#a6cfe0', '#ffd36a', '#f4a7b9'];
    notes.forEach((n, i) => { c.fillStyle = n; c.fillRect(20 + (i % 3) * 56, 30 + Math.floor(i / 3) * 70, 44, 44); });
    c.strokeStyle = '#3a4150'; c.lineWidth = 5;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(22, 186 + k * 22); c.lineTo(120 + k * 18, 186 + k * 22); c.stroke(); }
  });
  const flip = new THREE.Group();
  for (const s of [-1, 1]) flip.add(beam([s * 0.12, 0, 0.05], [s * 0.06, 0.55, 0], 0.01, frame, 4));
  flip.add(beam([0, 0, -0.1], [0, 0.5, 0], 0.01, frame, 4));
  flip.add(mesh(new THREE.PlaneGeometry(0.26, 0.34), mat('#ffffff', { map: chartTex, roughness: 0.9 }), 0, 0.36, 0.012));
  flip.position.set(1.42, y0, -0.62); flip.rotation.y = -0.7; P.add(flip);
  const mod = person('#2b3445', { h: 0.38, seed: 7 }); mod.position.set(1.18, y0, -0.42); P.add(mod);
  const roomLamp = pool(1.3, '#ffe9c2', 0.6); roomLamp.position.set(tx, y0 + 0.01, tz); P.add(roomLamp);

  P.scale.setScalar(1.35);
  put(P, -0.2, -0.3, 0.55);

  // ---- grounds: square pavers to the pier, clipped shrubs, lamps ----
  const paver = mat('#cfc8b8', { roughness: 0.9 });
  for (let k = 0; k < 8; k++) {
    const x = 2.0 + k * 0.34, z = -1.6 - k * 0.16;
    const p = mesh(new THREE.BoxGeometry(0.24, 0.03, 0.24), paver, x, ground(x, z) + 0.015, z); p.rotation.y = 0.55; p.userData.noCast = true; g.add(p);
  }
  for (const [x, z, s] of [[-2.0, 1.3, 0.3], [-1.3, 1.8, 0.26], [1.6, 1.3, 0.28], [2.4, 0.4, 0.24], [-2.6, -1.4, 0.3]]) put(bush(s), x, z);
  // the next session waiting on a bench out front
  const wait = new THREE.Group();
  wait.add(mesh(new THREE.BoxGeometry(0.7, 0.05, 0.16), mat('#8a6a48'), 0, 0.12, 0));
  for (const x of [-0.3, 0.3]) wait.add(mesh(new THREE.BoxGeometry(0.05, 0.12, 0.14), frame, x, 0.06, 0));
  for (const [x, c, sd] of [[-0.2, '#5aa06a', 12], [0.05, '#b5654a', 13], [0.25, '#6a7fc0', 14]]) { const o = person(c, { h: 0.34, seed: sd, pose: 1 }); o.position.set(x, 0.03, 0); wait.add(o); }
  put(wait, 0.9, 1.9, 0.55);
  for (let k = 0; k < 4; k++) { const x = 0.25 + k * 0.12, z = 1.0 + k * 0.3; const p = mesh(new THREE.BoxGeometry(0.24, 0.03, 0.24), paver, x, ground(x, z) + 0.015, z); p.rotation.y = 0.55; p.userData.noCast = true; g.add(p); }
  const lamps = [];
  for (const [x, z] of [[2.3, -1.45], [3.7, -2.05]]) {
    put(beam([0, 0, 0], [0, 0.5, 0], 0.014, frame, 4), x, z);
    const b = mesh(new THREE.SphereGeometry(0.04, 8, 6), glow('#fff1cf', 3), x, ground(x, z) + 0.52, z); g.add(b); lamps.push(b);
  }
  const dock = pier(slot.x + 4.5, slot.z - 2.75, 2.12, 2.4);

  const update = t => {
    const turn = Math.floor(t / 1.6) % 8, u = (t / 1.6) % 1;
    const up = u < 0.15 ? u / 0.15 : u > 0.8 ? (1 - u) / 0.2 : 1;
    arms.forEach((a, i) => { a.rotation.z = i === turn ? Math.PI - up * 2.95 : Math.PI; });
    concept.rotation.y = t * 0.4;
  };
  update(2);

  return island({
    objects: [g, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.2, slot.z),
    focusPoint: new THREE.Vector3(slot.x + 0.1, base + 0.4, slot.z - 0.3),
    clear: [{ x: slot.x, z: slot.z, r: 3.6 }, { x: slot.x + 3.6, z: slot.z - 2.2, r: 1.8 }, { x: slot.x + 1.6, z: slot.z + 3.4, r: 2.2 }, { x: slot.x + 3.4, z: slot.z + 1.4, r: 1.8 }, { x: slot.x - 1.4, z: slot.z + 3.4, r: 1.8 }],
    lights: [
      { x: slot.x + 0.35, y: base + 0.7, z: slot.z - 0.35, color: '#ffe2b0', intensity: 2.2, distance: 5, decay: 1.6 },
      { x: slot.x + 2.5, y: base + 1.0, z: slot.z - 1.1, color: '#fff1cf', intensity: 1.4, distance: 3, decay: 1.5 },
    ],
    update,
    view: { off: [5.4, 5.0, 9.2], phone: [2.6, 9.2, 13.4] },
  });
}
