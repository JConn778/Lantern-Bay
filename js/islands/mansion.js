// Mark Tank: an investor's mansion in the woods. A modern house of stone, glass
// and dark timber, lit from inside, with a pool. On the terrace, five empty
// leather chairs in an arc face one brass mark under a spotlight, where the
// pitch is made, and an easel holds a chart that climbs. A helicopter on the
// lawn, a speedboat at the dock, and a fin that circles the island.
import { THREE, mat, glow, mesh, beam, canvasTex, bush, pier, pool, height, island, shoreAt, rng } from './kit.js';

const TH = 0.55, C = Math.cos(TH), S = Math.sin(TH);
const STONE = '#e6dfd0', PLINTH = '#cfc8b8', SLAB = '#f4f1ea', TIMBER = '#5b4636', IRON = '#2b2f36';
const WARM = '#ffd49a', LEATHER = '#3a2a22', BRASS = '#c9a14a';

// a few trees of the bay's own kind, close behind the house
function tree(seed) {
  const r = rng(seed), g = new THREE.Group();
  if (r() < 0.55) {
    const a = new THREE.ConeGeometry(0.42, 1.1, 7).toNonIndexed(); a.translate(0, 0.65, 0);
    const b = new THREE.ConeGeometry(0.31, 0.82, 7).toNonIndexed(); b.translate(0, 1.15, 0);
    for (const geo of [a, b]) { geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, mat(['#2f5d34', '#2a5230', '#3b6b3a'][Math.floor(r() * 3)], { roughness: 0.92 }))); }
  } else {
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 5), mat('#5b4330', { roughness: 0.9 }), 0, 0.25, 0));
    const crown = new THREE.IcosahedronGeometry(0.5, 1); crown.scale(1, 0.9, 1);
    g.add(mesh(crown, mat(['#4f8a35', '#c9962c', '#d26a24', '#7a8f2e'][Math.floor(r() * 4)], { roughness: 0.9 }), 0, 0.88, 0));
  }
  const s = 0.8 + r() * 0.45; g.scale.set(s, s * (0.9 + r() * 0.25), s);
  g.rotation.y = r() * 6.28;
  return g;
}

// a high-backed leather chair, facing +z
function chair() {
  const g = new THREE.Group(), hide = mat(LEATHER, { roughness: 0.55 }), steel = mat('#9aa1a8', { roughness: 0.35, metalness: 0.6 });
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10), steel, 0, 0.01, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.15, 6), steel, 0, 0.09, 0));
  g.add(mesh(new THREE.BoxGeometry(0.22, 0.06, 0.21), hide, 0, 0.19, 0));
  const back = mesh(new THREE.BoxGeometry(0.22, 0.34, 0.05), hide, 0, 0.38, -0.095); back.rotation.x = -0.12; g.add(back);
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.035, 0.04, 0.18), hide, s * 0.125, 0.27, 0));
  return g;
}

export function mansion(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const at = (lx, lz) => [lx * C + lz * S, -lx * S + lz * C];
  const ground = (lx, lz) => { const [x, z] = at(lx, lz); return height(slot.x + x, slot.z + z) - base; };
  const put = (o, lx, lz, ry = 0, dy = 0) => { const [x, z] = at(lx, lz); o.position.set(x, ground(lx, lz) + dy, z); o.rotation.y = TH + ry; g.add(o); return o; };
  const stone = mat(STONE, { roughness: 0.85 }), slab = mat(SLAB, { roughness: 0.7 }), iron = mat(IRON, { roughness: 0.5, metalness: 0.4 });

  // ---- the house: a stone ground floor walled in glass, a timber upper floor
  // cantilevered over it, thin white roof slabs, a stone chimney ----
  const house = new THREE.Group();
  const W = 3.0, D = 1.6, H1 = 0.72, P = 0.12;
  house.add(mesh(new THREE.BoxGeometry(W + 0.3, P, D + 0.3), mat(PLINTH, { roughness: 0.9 }), 0, P / 2, 0));
  for (let k = 0; k < 2; k++) house.add(mesh(new THREE.BoxGeometry(0.9, 0.05, 0.14), mat(PLINTH, { roughness: 0.9 }), 0.62, 0.025 + k * 0.05, D / 2 + 0.34 - k * 0.1));
  house.add(mesh(new THREE.BoxGeometry(W, H1, D), stone, 0, P + H1 / 2, 0));
  // the glass front: lit panes between dark mullions
  const pane = glow(WARM, 1.6), FZ = D / 2 + 0.006;
  house.add(mesh(new THREE.PlaneGeometry(W - 0.24, H1 - 0.12), pane, 0, P + H1 / 2, FZ));
  for (let k = 0; k <= 7; k++) house.add(mesh(new THREE.BoxGeometry(0.035, H1 - 0.1, 0.03), iron, -(W - 0.24) / 2 + k * (W - 0.24) / 7, P + H1 / 2, FZ + 0.01));
  house.add(mesh(new THREE.BoxGeometry(W - 0.2, 0.035, 0.03), iron, 0, P + 0.07, FZ + 0.01));
  // the side walls get a window each
  for (const s of [-1, 1]) {
    const w = mesh(new THREE.PlaneGeometry(0.7, 0.36), glow(WARM, 1.3), s * (W / 2 + 0.006), P + H1 * 0.55, 0.1); w.rotation.y = s * Math.PI / 2; house.add(w);
  }
  const deck1 = P + H1;
  house.add(mesh(new THREE.BoxGeometry(W + 0.4, 0.07, D + 0.36), slab, 0, deck1 + 0.035, 0.06));
  // upper floor, set left and pushed forward over the glass
  const UW = 2.0, UD = 1.36, H2 = 0.6, UX = -0.48, UZ = 0.14, y2 = deck1 + 0.07;
  house.add(mesh(new THREE.BoxGeometry(UW, H2, UD), mat(TIMBER, { roughness: 0.85 }), UX, y2 + H2 / 2, UZ));
  // board lines in the timber
  for (let k = 1; k < 6; k++) house.add(mesh(new THREE.BoxGeometry(UW + 0.01, 0.012, UD + 0.01), mat('#4a382b', { roughness: 0.9 }), UX, y2 + k * H2 / 6, UZ));
  const UF = UZ + UD / 2 + 0.008;
  house.add(mesh(new THREE.BoxGeometry(UW - 0.2, 0.32, 0.02), mat('#3a2c22'), UX, y2 + H2 * 0.52, UF - 0.004));
  house.add(mesh(new THREE.PlaneGeometry(UW - 0.26, 0.26), glow('#ffc985', 1.5), UX, y2 + H2 * 0.52, UF + 0.014));
  for (let k = 0; k <= 5; k++) house.add(mesh(new THREE.BoxGeometry(0.03, 0.27, 0.02), iron, UX - (UW - 0.26) / 2 + k * (UW - 0.26) / 5, y2 + H2 * 0.52, UF + 0.024));
  house.add(mesh(new THREE.BoxGeometry(UW + 0.36, 0.06, UD + 0.3), slab, UX, y2 + H2 + 0.03, UZ + 0.04));
  // the roof terrace over the right of the ground floor: a steel rail
  const rail = mat('#c9ced3', { roughness: 0.4, metalness: 0.5 }), RX0 = UX + UW / 2 + 0.08, RX1 = W / 2 + 0.12, RZ0 = -D / 2, RZ1 = D / 2 + 0.2, RY = deck1 + 0.07;
  for (const [a, b] of [[[RX0, RZ1], [RX1, RZ1]], [[RX1, RZ0], [RX1, RZ1]]]) {
    house.add(beam([a[0], RY + 0.2, a[1]], [b[0], RY + 0.2, b[1]], 0.01, rail, 4));
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25);
    for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; house.add(beam([x, RY, z], [x, RY + 0.2, z], 0.007, rail, 4)); }
  }
  house.add(mesh(new THREE.BoxGeometry(0.34, 0.1, 0.34), mat('#8f6a3e'), RX0 + 0.35, RY + 0.05, RZ1 - 0.3));
  house.add(mesh(new THREE.IcosahedronGeometry(0.16, 1), mat('#4f8a35', { roughness: 0.9 }), RX0 + 0.35, RY + 0.22, RZ1 - 0.3));
  // the chimney, through the back of the upper floor
  house.add(mesh(new THREE.BoxGeometry(0.3, 2.05, 0.3), mat('#8f897e', { roughness: 0.95 }), UX - 0.55, P + 1.02, -D / 2 + 0.12));
  house.add(mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), mat('#6f6a60'), UX - 0.55, P + 2.07, -D / 2 + 0.12));
  // wall lights either side of the door
  for (const x of [0.2, 1.05]) house.add(mesh(new THREE.BoxGeometry(0.05, 0.09, 0.03), glow('#ffe2b8', 3), x, P + 0.52, FZ + 0.03));
  put(house, -0.35, -1.45);

  // ---- the pool, lit from below, with two loungers ----
  const pl = new THREE.Group();
  pl.add(mesh(new THREE.BoxGeometry(2.1, 0.06, 1.0), mat('#d9d2c2', { roughness: 0.9 }), 0, 0.03, 0));
  pl.add(mesh(new THREE.BoxGeometry(1.7, 0.02, 0.6), glow('#46c3cf', 1.05), 0, 0.065, 0));
  for (const x of [-0.45, -0.05]) {
    const l = new THREE.Group();
    l.add(mesh(new THREE.BoxGeometry(0.17, 0.04, 0.3), mat('#f4efe3', { roughness: 0.7 }), 0, 0.1, 0));
    const back = mesh(new THREE.BoxGeometry(0.17, 0.04, 0.15), mat('#f4efe3', { roughness: 0.7 }), 0, 0.15, -0.19); back.rotation.x = 0.6; l.add(back);
    for (const z of [-0.1, 0.12]) l.add(mesh(new THREE.BoxGeometry(0.15, 0.08, 0.02), iron, 0, 0.04, z));
    l.position.set(x, 0, 0.62); l.rotation.y = Math.PI; pl.add(l);
  }
  put(pl, -1.0, 0.55);

  // ---- the terrace: a round of paving, five empty chairs, one brass mark ----
  const PX = 1.85, PZ = 0.95;
  const terrace = mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.04, 24), mat(PLINTH, { roughness: 0.9 }));
  put(terrace, 1.35, 0.95, 0, 0.02);
  const mark = new THREE.Group();
  mark.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20), mat(BRASS, { roughness: 0.35, metalness: 0.7 }), 0, 0.05, 0));
  mark.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.022, 20), mat('#8a6d2e', { roughness: 0.4, metalness: 0.6 }), 0, 0.052, 0));
  // a briefcase left on the mark
  mark.add(mesh(new THREE.BoxGeometry(0.17, 0.12, 0.05), mat('#5a3a22', { roughness: 0.6 }), 0.05, 0.12, 0.04));
  mark.add(mesh(new THREE.BoxGeometry(0.07, 0.025, 0.015), mat(BRASS, { metalness: 0.6, roughness: 0.4 }), 0.05, 0.19, 0.04));
  put(mark, PX, PZ);
  for (let k = -2; k <= 2; k++) {
    const a = Math.PI + k * 0.42, lx = PX + Math.cos(a) * 1.05, lz = PZ + Math.sin(a) * 1.05;
    put(chair(), lx, lz, Math.atan2(PX - lx, PZ - lz), 0.04);
  }
  // the easel behind the mark, with a chart that climbs
  const chartTex = canvasTex(192, 160, (c, w, h) => {
    c.fillStyle = '#f4efe3'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#c9c1ad'; c.lineWidth = 2;
    for (let y = 30; y < h - 16; y += 26) { c.beginPath(); c.moveTo(18, y); c.lineTo(w - 12, y); c.stroke(); }
    c.fillStyle = '#7fa7a0';
    [0.18, 0.26, 0.34, 0.5, 0.72].forEach((v, i) => { const bh = v * (h - 40); c.fillRect(26 + i * 32, h - 18 - bh, 20, bh); });
    c.strokeStyle = '#2f7a4a'; c.lineWidth = 6; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(30, h - 44); c.lineTo(70, h - 62); c.lineTo(100, h - 58); c.lineTo(136, h - 98); c.lineTo(170, h - 136); c.stroke();
    c.fillStyle = '#2f7a4a'; c.beginPath(); c.moveTo(178, h - 146); c.lineTo(158, h - 140); c.lineTo(172, h - 124); c.fill();
    c.fillStyle = '#16302a'; c.fillRect(18, h - 18, w - 30, 3);
  });
  const easel = new THREE.Group(), wood = mat('#6b5238', { roughness: 0.9 });
  easel.add(mesh(new THREE.BoxGeometry(0.56, 0.47, 0.025), wood, 0, 0.7, 0));
  easel.add(mesh(new THREE.PlaneGeometry(0.52, 0.43), mat('#ffffff', { map: chartTex, roughness: 0.9, emissive: '#ffffff', emissiveMap: chartTex, emissiveIntensity: 0.25 }), 0, 0.7, 0.014));
  for (const sx of [-0.22, 0.22]) easel.add(beam([sx * 1.15, 0, 0.1], [sx * 0.8, 0.98, -0.02], 0.014, wood, 4));
  easel.add(beam([0, 0, -0.3], [0, 0.9, -0.02], 0.014, wood, 4));
  easel.rotation.x = -0.08;
  put(easel, PX + 0.5, PZ - 0.35, Math.atan2(-1, 0.55));
  // a spotlight on a stand, trained on the mark
  const spot = new THREE.Group();
  spot.add(beam([0, 0, 0], [0, 1.35, 0], 0.018, iron, 6));
  for (const a of [0, 2.1, 4.2]) spot.add(beam([0, 0.3, 0], [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], 0.01, iron, 4));
  const head = new THREE.Group();
  head.add(mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.2, 10), iron, 0, 0, 0));
  head.add(mesh(new THREE.CircleGeometry(0.1, 12), glow('#fff1d6', 3.2), 0, -0.101, 0).rotateX(Math.PI / 2));
  head.position.set(0, 1.38, 0); head.rotation.x = 0.85; spot.add(head);
  put(spot, PX + 0.35, PZ + 0.62, Math.PI);
  put(pool(0.95, '#fff1d6', 0.75), PX, PZ, 0, 0.06);
  put(pool(1.5, '#ffd49a', 0.5), -0.35, -0.3, 0, 0.06);
  put(pool(1.1, '#46c3cf', 0.45), -1.0, 0.6, 0, 0.08);
  put(pool(1.0, '#9fd0ff', 0.3), -1.15, 2.25, 0, 0.06);

  // clipped hedges along the back of the terrace and the path down to the dock
  for (const [lx, lz, s] of [[0.55, -0.2, 0.17], [0.85, -0.25, 0.15], [2.5, 0.1, 0.18], [2.75, 0.45, 0.15], [-2.2, 1.05, 0.16], [-1.95, 1.3, 0.14]]) put(bush(s, '#3f6f2e'), lx, lz, 0, s * 0.6);
  for (let k = 0; k < 5; k++) { const st = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 7), mat('#b9b1a2', { roughness: 0.95 }), 0, 0.012, 0); st.userData.noCast = true; put(st, 2.75 + k * 0.28, 1.6 - k * 0.22 + (k % 2) * 0.05); }
  // low lamps along that path
  for (const [lx, lz] of [[2.6, 1.9], [3.3, 1.25]]) {
    const b = new THREE.Group();
    b.add(mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 6), iron, 0, 0.11, 0));
    b.add(mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), glow('#ffe2b8', 2.6), 0, 0.2, 0));
    put(b, lx, lz);
  }

  // ---- a helipad on the front lawn, and the helicopter parked on it ----
  const padTex = canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#e0b13e'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.stroke();
    c.fillStyle = '#f4efe3'; c.fillRect(42, 34, 12, 60); c.fillRect(74, 34, 12, 60); c.fillRect(42, 58, 44, 12);
  });
  const pad = new THREE.Group();
  pad.add(mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.03, 24), mat('#3a3f46', { roughness: 0.85 }), 0, 0.015, 0));
  const padMark = mesh(new THREE.PlaneGeometry(1.4, 1.4), mat('#ffffff', { map: padTex, transparent: true, roughness: 0.8 }), 0, 0.032, 0); padMark.rotation.x = -Math.PI / 2; padMark.userData.noCast = true; pad.add(padMark);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; pad.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.05), glow('#9fd0ff', 2.4), Math.cos(a) * 0.82, 0.03, Math.sin(a) * 0.82)); }
  const heli = new THREE.Group(), paint = mat('#1f3a5f', { roughness: 0.4 }), dark = mat('#20262c', { roughness: 0.15, metalness: 0.3 });
  const body = mesh(new THREE.SphereGeometry(0.2, 10, 8), paint, 0, 0.3, 0.05); body.scale.set(1, 0.95, 1.55); heli.add(body);
  const glass = mesh(new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark, 0, 0.32, 0.2); glass.scale.set(1.02, 0.9, 1.1); glass.rotation.x = 1.0; heli.add(glass);
  heli.add(beam([0, 0.33, -0.2], [0, 0.4, -0.82], 0.04, paint, 6));
  heli.add(mesh(new THREE.BoxGeometry(0.02, 0.2, 0.12), paint, 0, 0.47, -0.82));
  heli.add(mesh(new THREE.BoxGeometry(0.2, 0.015, 0.06), paint, 0, 0.4, -0.76));
  for (const sx of [-0.15, 0.15]) {
    heli.add(beam([sx, 0.04, -0.28], [sx, 0.04, 0.36], 0.012, iron, 4));
    for (const z of [-0.14, 0.16]) heli.add(beam([sx, 0.04, z], [sx * 0.6, 0.18, z], 0.01, iron, 4));
  }
  heli.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 6), iron, 0, 0.53, 0.02));
  for (const a of [0.4, 0.4 + Math.PI / 2]) { const bl = mesh(new THREE.BoxGeometry(1.5, 0.01, 0.055), iron, 0, 0.59, 0.02); bl.rotation.y = a; heli.add(bl); }
  heli.add(mesh(new THREE.SphereGeometry(0.02, 6, 5), glow('#ff5a4a', 3), 0, 0.58, -0.84));
  heli.rotation.y = 0.9; pad.add(heli);
  put(pad, -1.15, 2.25, 0, 0.01);

  // the woods close in behind the house
  [[-2.6, -2.5], [-1.6, -3.0], [-0.4, -3.15], [0.8, -3.0], [1.9, -2.55], [2.7, -1.75], [-3.1, -1.3], [-3.0, 0.1]].forEach(([lx, lz], k) => put(tree(70 + k * 7), lx, lz, 0, -0.04));

  // ---- the dock and a speedboat ----
  const d = shoreAt(slot, C, -S);
  const dock = pier(slot.x + C * (d - 0.9), slot.z - S * (d - 0.9), TH + Math.PI / 2, 2.6);
  const boat = new THREE.Group(); boat.userData.live = true;
  const outline = new THREE.Shape();
  outline.moveTo(-0.24, -0.72); outline.lineTo(0.24, -0.72); outline.lineTo(0.25, 0.25); outline.quadraticCurveTo(0.2, 0.62, 0, 0.8); outline.quadraticCurveTo(-0.2, 0.62, -0.25, 0.25); outline.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(outline, { depth: 0.16, bevelEnabled: false, curveSegments: 6 }); hullGeo.rotateX(Math.PI / 2); hullGeo.translate(0, 0.16, 0);
  boat.add(new THREE.Mesh(hullGeo, mat('#f4f4f2', { roughness: 0.4 })));
  const stripe = new THREE.ExtrudeGeometry(outline, { depth: 0.035, bevelEnabled: false, curveSegments: 6 }); stripe.rotateX(Math.PI / 2); stripe.scale(1.02, 1, 1.01); stripe.translate(0, 0.085, 0);
  boat.add(new THREE.Mesh(stripe, mat('#1f3a5f', { roughness: 0.45 })));
  boat.add(mesh(new THREE.BoxGeometry(0.4, 0.02, 0.9), mat('#c9a36a', { roughness: 0.8 }), 0, 0.165, -0.15));
  const screenG = mesh(new THREE.BoxGeometry(0.44, 0.13, 0.02), mat('#2b3a48', { roughness: 0.15, metalness: 0.3 }), 0, 0.23, 0.2); screenG.rotation.x = -0.5; boat.add(screenG);
  for (const z of [-0.08, -0.4]) boat.add(mesh(new THREE.BoxGeometry(0.36, 0.08, 0.16), mat('#efe6d2', { roughness: 0.7 }), 0, 0.21, z));
  boat.add(mesh(new THREE.BoxGeometry(0.1, 0.14, 0.08), mat('#2b2f36', { roughness: 0.5 }), 0, 0.13, -0.78));
  boat.add(mesh(new THREE.SphereGeometry(0.02, 6, 5), glow('#ff5a4a', 3), -0.2, 0.2, 0.42));
  boat.add(mesh(new THREE.SphereGeometry(0.02, 6, 5), glow('#4aff8a', 3), 0.2, 0.2, 0.42));
  const bd = d + 1.5, [bx, bz] = at(bd, 0.62);
  boat.position.set(slot.x + bx, -0.06, slot.z + bz); boat.rotation.y = TH + Math.PI / 2;

  // ---- a fin, circling ----
  const orbit = new THREE.Group(); orbit.position.set(slot.x, 0, slot.z);
  const fin = new THREE.Group(); fin.userData.live = true;
  const f = new THREE.Shape();
  f.moveTo(0.2, 0); f.quadraticCurveTo(0.14, 0.3, -0.12, 0.42); f.quadraticCurveTo(-0.06, 0.16, -0.16, 0); f.closePath();
  const finGeo = new THREE.ExtrudeGeometry(f, { depth: 0.035, bevelEnabled: false, curveSegments: 6 }); finGeo.translate(0, 0, -0.0175);
  fin.add(new THREE.Mesh(finGeo, mat('#6b7782', { roughness: 0.5 })));
  // the wake it leaves
  const wake = new THREE.Shape(); wake.moveTo(0.16, 0); wake.lineTo(-0.9, 0.16); wake.lineTo(-0.7, 0); wake.lineTo(-0.9, -0.16); wake.closePath();
  const wakeM = mesh(new THREE.ShapeGeometry(wake), mat('#e3eef2', { roughness: 0.6, transparent: true, opacity: 0.55 }), 0, 0.012, 0); wakeM.rotation.x = -Math.PI / 2; wakeM.userData.noCast = true;
  fin.add(wakeM);
  const R = slot.r + 0.7;
  fin.position.set(R, 0, 0); fin.rotation.y = Math.PI / 2; fin.scale.setScalar(1.6);
  orbit.add(fin);

  const update = t => {
    orbit.rotation.y = t * 0.16;
    fin.position.y = -0.06 + Math.sin(t * 1.4) * 0.035;
    boat.position.y = -0.06 + Math.sin(t * 1.1 + 1) * 0.02;
    boat.rotation.z = Math.sin(t * 0.9) * 0.025;
  };
  update(0);

  const L = (lx, lz) => { const [x, z] = at(lx, lz); return [slot.x + x, slot.z + z]; };
  const [fx, fz] = at(0.4, -0.2);
  return island({
    objects: [g, dock, boat, orbit],
    anchor: new THREE.Vector3(slot.x, base + 4.6, slot.z),
    focusPoint: new THREE.Vector3(slot.x + fx, base + 0.6, slot.z + fz),
    clear: [{ x: slot.x, z: slot.z, r: 3.6 }, ...[[3.4, 1.2, 1.5], [1.8, 2.6, 1.4], [-1.2, 2.2, 1.4]].map(([lx, lz, r]) => { const [x, z] = L(lx, lz); return { x, z, r }; })],
    lights: [
      { x: L(PX, PZ)[0], y: base + 1.2, z: L(PX, PZ)[1], color: '#fff1d6', intensity: 2.8, distance: 4, decay: 1.5 },
      { x: L(-0.4, -0.2)[0], y: base + 0.9, z: L(-0.4, -0.2)[1], color: '#ffd49a', intensity: 2.4, distance: 4.5, decay: 1.5 },
    ],
    update,
    view: { off: [6.2, 5.6, 10.2], phone: [2.8, 9.8, 14.2] },
  });
}
