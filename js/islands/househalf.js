// Home Harmony Hub: the house half done. A cottage finished on one side and
// still frame and scaffold on the other, a hoist lifting roof tiles, a blueprint
// table under a lamp, an inspiration board with a fan of paint swatches, a garden
// half laid to sod, and a High / Medium / Low signpost.
import { THREE, mat, glow, mesh, beam, canvasTex, person, bush, pier, pool, height, island, shoreAt, DISPLAY } from './kit.js';

const CREAM = '#efe6d2', ROOF = '#8e3328', WOOD = '#c9a36a', STEEL = '#8d949c', BLUE = '#2b5c9a';
const TH = 0.55, C = Math.cos(TH), S = Math.sin(TH);

export function househalf(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const at = (lx, lz) => [lx * C + lz * S, -lx * S + lz * C];
  const ground = (lx, lz) => { const [x, z] = at(lx, lz); return height(slot.x + x, slot.z + z) - base; };
  const put = (o, lx, lz, ry = 0, dy = 0) => { const [x, z] = at(lx, lz); o.position.set(x, ground(lx, lz) + dy, z); o.rotation.y = TH + ry; g.add(o); return o; };
  const stud = mat(WOOD, { roughness: 0.85 }), pipe = mat(STEEL, { roughness: 0.45 });

  // ---- the cottage: left half finished, right half bare frame ----
  const house = new THREE.Group();
  const W = 2.2, H = 0.95, D = 1.3, RH = 0.6; // footprint and roof rise
  house.add(mesh(new THREE.BoxGeometry(W + 0.2, 0.08, D + 0.2), mat('#b9b1a2', { roughness: 0.9 }), 0, 0.04, 0));
  // finished half: walls, a lit window, a door, a tiled roof
  house.add(mesh(new THREE.BoxGeometry(W / 2, H, D), mat(CREAM, { roughness: 0.85 }), -W / 4, 0.08 + H / 2, 0));
  house.add(mesh(new THREE.PlaneGeometry(0.34, 0.34), glow('#ffcf8a', 1.8), -W / 4 - 0.22, 0.62, D / 2 + 0.006));
  house.add(mesh(new THREE.BoxGeometry(0.4, 0.04, 0.03), mat('#ffffff'), -W / 4 - 0.22, 0.62, D / 2 + 0.01));
  house.add(mesh(new THREE.BoxGeometry(0.04, 0.4, 0.03), mat('#ffffff'), -W / 4 - 0.22, 0.62, D / 2 + 0.01));
  house.add(mesh(new THREE.BoxGeometry(0.28, 0.56, 0.03), mat(BLUE, { roughness: 0.6 }), -0.2, 0.36, D / 2 + 0.01));
  house.add(mesh(new THREE.SphereGeometry(0.018, 6, 5), mat('#e0b13e'), -0.11, 0.36, D / 2 + 0.03));
  const slope = Math.atan2(RH, D / 2), run = Math.hypot(RH, D / 2) + 0.12;
  const tileTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = ROOF; c.fillRect(0, 0, w, h); c.strokeStyle = '#6e2318'; c.lineWidth = 3; for (let y = 0; y <= h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (y / 16 % 2) * 8; x <= w; x += 16) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke(); } } }, { repeat: [3, 3] });
  for (const s of [-1, 1]) {
    const r = mesh(new THREE.BoxGeometry(W / 2 + 0.1, 0.05, run), mat('#ffffff', { map: tileTex, roughness: 0.8 }), -W / 4 - 0.05, 0.08 + H + RH / 2, s * D / 4);
    r.rotation.x = s * slope; house.add(r);
  }
  // the gable where the finished half stops
  const gable = new THREE.Shape(); gable.moveTo(-D / 2, 0); gable.lineTo(D / 2, 0); gable.lineTo(0, RH); gable.closePath();
  const gm = mesh(new THREE.ShapeGeometry(gable), mat(CREAM, { roughness: 0.85, side: THREE.DoubleSide }), -W / 2 + 0.001, 0.08 + H, 0); gm.rotation.y = Math.PI / 2; house.add(gm);
  house.add(mesh(new THREE.BoxGeometry(0.2, 0.5, 0.2), mat('#a0503c', { roughness: 0.9 }), -W / 4 - 0.25, 0.08 + H + RH * 0.75, -0.2));
  // unfinished half: studs, top plate, bare rafters
  for (let k = 0; k <= 4; k++) for (const z of [-D / 2 + 0.03, D / 2 - 0.03]) house.add(beam([k * W / 8, 0.08, z], [k * W / 8, 0.08 + H, z], 0.022, stud, 4));
  for (let k = 1; k <= 3; k++) house.add(beam([W / 2, 0.08, -D / 2 + k * D / 4], [W / 2, 0.08 + H, -D / 2 + k * D / 4], 0.022, stud, 4));
  for (const z of [-D / 2 + 0.03, D / 2 - 0.03]) house.add(beam([0, 0.08 + H, z], [W / 2, 0.08 + H, z], 0.026, stud, 4));
  house.add(beam([W / 2, 0.08 + H, -D / 2], [W / 2, 0.08 + H, D / 2], 0.026, stud, 4));
  house.add(beam([0, 0.08 + H + RH, 0], [W / 2, 0.08 + H + RH, 0], 0.026, stud, 4));
  for (let k = 1; k <= 4; k++) for (const s of [-1, 1]) house.add(beam([k * W / 8, 0.08 + H, s * D / 2], [k * W / 8, 0.08 + H + RH, 0], 0.02, stud, 4));
  // a few tiles already laid at the seam
  for (const s of [-1, 1]) { const r = mesh(new THREE.BoxGeometry(0.28, 0.05, run * 0.55), mat('#ffffff', { map: tileTex, roughness: 0.8 }), 0.14, 0.08 + H + RH * 0.72, s * D * 0.14); r.rotation.x = s * slope; house.add(r); }
  // scaffold along the open side, with a plank walk
  const SX = W / 2 + 0.28;
  for (const z of [-0.55, 0, 0.55]) for (const x of [SX, SX + 0.4]) house.add(beam([x, 0, z], [x, 1.75, z], 0.016, pipe, 5));
  for (const y of [0.6, 1.2]) {
    for (const x of [SX, SX + 0.4]) house.add(beam([x, y, -0.55], [x, y, 0.55], 0.012, pipe, 4));
    for (const z of [-0.55, 0, 0.55]) house.add(beam([SX, y, z], [SX + 0.4, y, z], 0.012, pipe, 4));
    house.add(mesh(new THREE.BoxGeometry(0.36, 0.03, 1.2), stud, SX + 0.2, y + 0.02, 0));
  }
  house.add(beam([SX + 0.4, 0, -0.55], [SX + 0.4, 0.6, 0], 0.01, pipe, 4));
  house.add(beam([SX + 0.4, 0.6, 0], [SX + 0.4, 1.2, 0.55], 0.01, pipe, 4));
  const roofer = person('#e07a2f', { h: 0.34, seed: 4 }); roofer.position.set(SX + 0.2, 1.24, -0.25); house.add(roofer);
  roofer.add(mesh(new THREE.SphereGeometry(0.048, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f2c230'), 0, 0.33, 0));
  // the hoist: a jib off the scaffold top, a rope, and a pallet of tiles going up
  house.add(beam([SX + 0.4, 1.75, 0.55], [SX + 0.95, 1.9, 0.55], 0.018, pipe, 5));
  house.add(beam([SX + 0.4, 1.4, 0.55], [SX + 0.95, 1.9, 0.55], 0.012, pipe, 4));
  const rope = mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 4), mat('#3a342c'), SX + 0.95, 1.4, 0.55); rope.userData.live = true; house.add(rope);
  const pallet = new THREE.Group(); pallet.userData.live = true;
  pallet.add(mesh(new THREE.BoxGeometry(0.26, 0.025, 0.22), stud, 0, 0, 0));
  for (let k = 0; k < 4; k++) pallet.add(mesh(new THREE.BoxGeometry(0.2, 0.03, 0.16), mat(ROOF, { roughness: 0.8 }), (k % 2) * 0.02 - 0.01, 0.03 + k * 0.032, 0));
  pallet.position.set(SX + 0.95, 0.3, 0.55); pallet.traverse(o => { if (o.isMesh) o.castShadow = true; }); house.add(pallet);
  put(house, -0.35, -1.45);

  // ---- the blueprint table, under a desk lamp ----
  const plan = canvasTex(256, 160, (c, w, h) => {
    c.fillStyle = '#2b5c9a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1;
    for (let x = 0; x < w; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = '#eaf2ff'; c.lineWidth = 3;
    c.strokeRect(40, 50, 130, 80); c.beginPath(); c.moveTo(30, 50); c.lineTo(105, 14); c.lineTo(180, 50); c.stroke();
    c.strokeRect(60, 84, 26, 46); c.strokeRect(110, 70, 36, 28);
    c.lineWidth = 2; c.beginPath(); c.moveTo(196, 50); c.lineTo(196, 130); c.moveTo(190, 50); c.lineTo(202, 50); c.moveTo(190, 130); c.lineTo(202, 130); c.stroke();
  });
  const table = new THREE.Group();
  table.add(mesh(new THREE.BoxGeometry(0.9, 0.04, 0.56), stud, 0, 0.3, 0));
  for (const [x, z] of [[-0.4, -0.23], [0.4, -0.23], [-0.4, 0.23], [0.4, 0.23]]) table.add(beam([x, 0, z], [x, 0.3, z], 0.02, stud, 4));
  const sheet = mesh(new THREE.PlaneGeometry(0.7, 0.44), mat('#ffffff', { map: plan, roughness: 0.9, emissive: '#ffffff', emissiveMap: plan, emissiveIntensity: 0.3 }), -0.05, 0.322, 0); sheet.rotation.x = -Math.PI / 2; table.add(sheet);
  table.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), mat('#eaf2ff'), 0.36, 0.34, -0.14).rotateX(Math.PI / 2));
  table.add(beam([-0.38, 0.32, -0.22], [-0.38, 0.56, -0.22], 0.008, mat('#26232e'), 4));
  table.add(beam([-0.38, 0.56, -0.22], [-0.22, 0.6, -0.1], 0.008, mat('#26232e'), 4));
  table.add(mesh(new THREE.ConeGeometry(0.055, 0.07, 10, 1, true), mat('#26232e', { side: THREE.DoubleSide }), -0.2, 0.58, -0.09));
  table.add(mesh(new THREE.SphereGeometry(0.022, 6, 5), glow('#ffd28a', 3), -0.2, 0.56, -0.09));
  put(table, -1.5, 0.85, 0.25);
  // the homeowner and the contractor, a tape measure pulled out between them
  const owner = person('#3f7a6a', { h: 0.36, seed: 12 }); put(owner, -2.05, 1.45, 0.9);
  const builder = person('#e07a2f', { h: 0.37, seed: 7 }); builder.add(mesh(new THREE.SphereGeometry(0.052, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f2c230'), 0, 0.36, 0)); put(builder, -0.95, 1.5, -0.7);
  const tape = new THREE.Group(); tape.add(mesh(new THREE.BoxGeometry(1.0, 0.012, 0.03), mat('#f2c230', { roughness: 0.5 }), 0, 0.22, 0)); tape.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), mat('#c9433a'), 0.5, 0.22, 0)); put(tape, -1.5, 1.52);

  // ---- the inspiration board on an easel, with a fan of paint swatches ----
  const insp = canvasTex(192, 144, (c, w, h) => {
    c.fillStyle = '#b98b5e'; c.fillRect(0, 0, w, h);
    const cards = [[10, 10, 62, 46, '#7fa7a0'], [80, 8, 48, 62, '#e7d9bd'], [136, 12, 46, 40, '#c97a5a'], [12, 64, 50, 68, '#efe6d2'], [70, 78, 60, 54, '#5d7f8f'], [138, 60, 44, 72, '#d9b45a']];
    for (const [x, y, cw, ch, col] of cards) { c.fillStyle = '#fff'; c.fillRect(x - 2, y - 2, cw + 4, ch + 4); c.fillStyle = col; c.fillRect(x, y, cw, ch); c.fillStyle = '#c9433a'; c.beginPath(); c.arc(x + cw / 2, y + 2, 3, 0, 7); c.fill(); }
  });
  const easel = new THREE.Group();
  easel.add(mesh(new THREE.BoxGeometry(0.76, 0.58, 0.03), mat('#6b5238'), 0, 0.72, 0));
  easel.add(mesh(new THREE.PlaneGeometry(0.72, 0.54), mat('#ffffff', { map: insp, roughness: 0.9 }), 0, 0.72, 0.016));
  for (const sx of [-0.3, 0.3]) easel.add(beam([sx * 1.15, 0, 0.12], [sx * 0.8, 1.02, -0.02], 0.016, mat('#6b5238'), 4));
  easel.add(beam([0, 0, -0.34], [0, 0.95, -0.02], 0.016, mat('#6b5238'), 4));
  // the swatch fan, pinned at one corner
  ['#d9b45a', '#c97a5a', '#7fa7a0', '#5d7f8f', '#3f5a70', '#efe6d2'].forEach((col, k) => {
    const sw = mesh(new THREE.BoxGeometry(0.07, 0.3, 0.006), mat(col, { roughness: 0.6 }), 0, 0, 0); sw.geometry.translate(0, 0.15, 0);
    sw.position.set(0.52, 0.34, 0.03 + k * 0.007); sw.rotation.z = 0.7 - k * 0.28; easel.add(sw);
  });
  easel.rotation.x = -0.1;
  put(easel, 0.35, 0.55, -0.15);

  // ---- the garden: half sod, half bare soil, a wheelbarrow, a young tree ----
  const garden = new THREE.Group();
  garden.add(mesh(new THREE.BoxGeometry(1.9, 0.03, 1.2), mat('#7a5a3c', { roughness: 1 }), 0, 0.02, 0));
  garden.add(mesh(new THREE.BoxGeometry(0.95, 0.05, 1.2), mat('#5d9a3a', { roughness: 0.95 }), -0.475, 0.035, 0));
  for (let k = 0; k < 3; k++) garden.add(mesh(new THREE.BoxGeometry(0.3, 0.05, 0.38), mat(k % 2 ? '#5d9a3a' : '#4f8a35', { roughness: 0.95 }), 0.16, 0.035, -0.4 + k * 0.4));
  // rolls of sod waiting
  for (const z of [-0.3, 0.05]) { const r = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12), mat('#4f8a35', { roughness: 0.95 }), 0.62, 0.1, z); r.rotation.z = Math.PI / 2; garden.add(r); garden.add(mesh(new THREE.CircleGeometry(0.07, 12), mat('#7a5a3c'), 0.771, 0.1, z).rotateY(Math.PI / 2)); }
  const barrow = new THREE.Group();
  barrow.add(mesh(new THREE.BoxGeometry(0.3, 0.12, 0.22), mat('#c9433a', { roughness: 0.6 }), 0, 0.2, 0));
  barrow.add(mesh(new THREE.SphereGeometry(0.12, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#5b4330', { roughness: 1 }), 0, 0.24, 0));
  const wheel = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12), mat('#1f2226'), 0.2, 0.07, 0); wheel.rotation.x = Math.PI / 2; barrow.add(wheel);
  for (const z of [-0.09, 0.09]) { barrow.add(beam([-0.1, 0.16, z], [-0.38, 0.24, z], 0.01, stud, 4)); barrow.add(beam([-0.1, 0.14, z], [-0.1, 0, z], 0.01, pipe, 4)); }
  barrow.position.set(0.55, 0.02, 0.42); barrow.rotation.y = 0.5; garden.add(barrow);
  // the young tree, staked
  garden.add(beam([-0.6, 0.05, -0.2], [-0.6, 0.62, -0.2], 0.014, mat('#6b5238'), 5));
  garden.add(mesh(new THREE.IcosahedronGeometry(0.17, 2), mat('#6aa840', { roughness: 0.9 }), -0.6, 0.72, -0.2));
  garden.add(beam([-0.52, 0.05, -0.2], [-0.52, 0.5, -0.2], 0.008, stud, 4));
  const b1 = bush(0.13, '#4a7f34'); b1.position.set(-0.8, 0.12, 0.38); garden.add(b1);
  const b2 = bush(0.1, '#5d9a3a'); b2.position.set(-0.52, 0.1, 0.44); garden.add(b2);
  const gardener = person('#7a5a9a', { h: 0.34, seed: 17 }); gardener.position.set(0.3, 0.04, 0.2); garden.add(gardener);
  put(garden, 2.0, 0.95, -0.25);

  // ---- the signpost: every project ranked High, Medium or Low ----
  const sign = new THREE.Group();
  sign.add(beam([0, 0, 0], [0, 1.15, 0], 0.025, mat('#6b5238'), 6));
  [['HIGH', '#c9433a', 0.98, 1], ['MEDIUM', '#d9962c', 0.76, -1], ['LOW', '#4f8a35', 0.54, 1]].forEach(([word, col, y, dir]) => {
    const tex = canvasTex(160, 48, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `800 34px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, w / 2, h / 2 + 2); });
    const arrow = new THREE.Shape(); arrow.moveTo(-0.24, -0.075); arrow.lineTo(0.18, -0.075); arrow.lineTo(0.27, 0); arrow.lineTo(0.18, 0.075); arrow.lineTo(-0.24, 0.075); arrow.closePath();
    const board = mesh(new THREE.ExtrudeGeometry(arrow, { depth: 0.02, bevelEnabled: false }), mat(col, { roughness: 0.6 }), dir * 0.2, y, 0.012);
    if (dir < 0) board.scale.x = -1;
    sign.add(board);
    sign.add(mesh(new THREE.PlaneGeometry(0.38, 0.115), mat('#ffffff', { map: tex, roughness: 0.7 }), dir * 0.17, y, 0.034));
  });
  put(sign, 1.05, 2.1, -0.1);

  // a stone path from the pier side to the door, and a stack of timber
  for (let k = 0; k < 6; k++) { const st = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 7), mat('#b9b1a2', { roughness: 0.95 }), 0, 0.012, 0); st.userData.noCast = true; put(st, -0.55 + k * 0.12 + (k % 2) * 0.1, -0.45 + k * 0.5); }
  const timber = new THREE.Group();
  for (let k = 0; k < 7; k++) timber.add(mesh(new THREE.BoxGeometry(0.9, 0.05, 0.07), stud, 0, 0.03 + Math.floor(k / 3) * 0.055, (k % 3) * 0.08 - 0.08));
  put(timber, 2.3, -0.55, 0.3);

  put(pool(1.3, '#ffd28a', 0.5), -1.5, 0.9, 0, 0.06);
  put(pool(1.3, '#ffe2b8', 0.4), 1.9, 1.1, 0, 0.07);
  const d = shoreAt(slot, C, -S);
  const dock = pier(slot.x + C * (d - 0.9), slot.z - S * (d - 0.9), TH + Math.PI / 2, 2.4);

  const update = t => {
    // up over four seconds, a pause at the top, back down, a pause at the bottom
    const u = (t % 9) / 9, k = u < 0.42 ? u / 0.42 : u < 0.55 ? 1 : u < 0.9 ? 1 - (u - 0.55) / 0.35 : 0;
    const e = k * k * (3 - 2 * k), y = 0.12 + e * 1.38;
    pallet.position.y = y;
    rope.scale.y = 1.9 - y - 0.12; rope.position.y = (1.9 + y + 0.12) / 2;
  };
  update(1);

  const [ax, az] = at(0.1, -0.2);
  const L = (lx, lz) => { const [x, z] = at(lx, lz); return [slot.x + x, slot.z + z]; };
  return island({
    objects: [g, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.4, slot.z),
    focusPoint: new THREE.Vector3(slot.x + ax, base + 0.5, slot.z + az),
    clear: [{ x: slot.x, z: slot.z, r: 4 }, ...[[3.8, -0.4, 1.7], [1.5, 3.2, 1.9], [-1.7, 3.2, 1.8], [3.2, 2.2, 1.6], [0, 4.1, 1.8], [-3.4, 0.6, 1.4]].map(([lx, lz, r]) => { const [x, z] = L(lx, lz); return { x, z, r }; })],
    lights: [
      { x: L(-1.5, 1.0)[0], y: base + 0.9, z: L(-1.5, 1.0)[1], color: '#ffd28a', intensity: 2.6, distance: 4, decay: 1.5 },
      { x: L(1.9, 1.5)[0], y: base + 1.1, z: L(1.9, 1.5)[1], color: '#ffe2b8', intensity: 2.4, distance: 4, decay: 1.5 },
    ],
    update,
    view: { off: [5.8, 5.2, 9.6], phone: [2.6, 9.4, 13.6] },
  });
}
