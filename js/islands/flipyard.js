// Mutha Flippin: a flip yard on a paved lot. Shirts come out of a little thrift
// shop, get hung on racks and tagged, then boxed into a van for the pier. A giant
// price tag leans by the door and string lights run over the yard.
import { THREE, mat, glow, mesh, beam, canvasTex, label, person, bush, pier, pool, height, island, DISPLAY } from './kit.js';

const BRICK = '#a4553c', BRICK_D = '#7e3f2c', CREAM = '#f1e8d4', TEAL = '#2f7f7a', KRAFT = '#b88a58', CHROME = '#c7ccd2';
const SHIRTS = ['#e0b13e', '#c9433a', '#2f6fa8', '#3f8f5a', '#e8e2d4', '#7a4fa0', '#e07a2f', '#2b3445', '#9fc3d8', '#d47a9a'];

// a T-shirt silhouette, hung from a hook
const teeShape = (() => {
  const s = new THREE.Shape();
  const P = [[-0.05, 0], [-0.12, -0.03], [-0.16, -0.08], [-0.12, -0.11], [-0.09, -0.08], [-0.09, -0.26], [0.09, -0.26], [0.09, -0.08], [0.12, -0.11], [0.16, -0.08], [0.12, -0.03], [0.05, 0], [0.02, -0.02], [-0.02, -0.02]];
  P.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  return s;
})();
const teeGeo = new THREE.ExtrudeGeometry(teeShape, { depth: 0.018, bevelEnabled: false });
teeGeo.translate(0, 0, -0.009);

function rack(n, seed) {
  const g = new THREE.Group();
  const L = 1.0, H = 0.56;
  const steel = mat(CHROME, { metalness: 0.7, roughness: 0.35 });
  for (const s of [-1, 1]) {
    g.add(beam([s * L / 2, 0, 0], [s * L / 2, H, 0], 0.014, steel));
    g.add(beam([s * L / 2, 0.015, -0.16], [s * L / 2, 0.015, 0.16], 0.014, steel));
    for (const z of [-0.16, 0.16]) g.add(mesh(new THREE.SphereGeometry(0.022, 8, 6), mat('#2b2b2b'), s * L / 2, 0.02, z));
  }
  g.add(beam([-L / 2 - 0.02, H, 0], [L / 2 + 0.02, H, 0], 0.012, steel));
  const tagM = mat('#f6f1e4', { roughness: 0.8 });
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + 0.08 + i * (L - 0.16) / (n - 1);
    const t = mesh(teeGeo, mat(SHIRTS[(i * 3 + seed) % SHIRTS.length], { roughness: 0.85 }), x, H - 0.03, 0);
    t.rotation.y = Math.PI / 2 + (((i * 7 + seed) % 5) - 2) * 0.06;
    g.add(t);
    // hanger hook and a price tag on every other shirt
    g.add(beam([x, H - 0.03, 0], [x, H + 0.02, 0], 0.004, steel, 4));
    if ((i + seed) % 2 === 0) g.add(mesh(new THREE.BoxGeometry(0.004, 0.04, 0.025), tagM, x + 0.012, H - 0.07, 0.07));
  }
  return g;
}

function box(s = 0.16, seed = 0) {
  const g = new THREE.Group();
  const w = s * (1 + (seed % 3) * 0.12), h = s * (0.75 + (seed % 2) * 0.2), d = s * 0.9;
  g.add(mesh(new THREE.BoxGeometry(w, h, d), mat(KRAFT, { roughness: 0.9 }), 0, h / 2, 0));
  g.add(mesh(new THREE.BoxGeometry(w + 0.002, 0.012, d * 0.22), mat('#d9c39a', { roughness: 0.6 }), 0, h + 0.001, 0));
  g.add(mesh(new THREE.BoxGeometry(w * 0.34, h * 0.26, 0.002), mat('#f4efe3'), w * 0.18, h * 0.55, d / 2 + 0.002));
  return g;
}

export function flipyard(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const ground = (lx, lz) => height(slot.x + lx, slot.z + lz) - base;

  // ---- the thrift shop: brick front, striped awning, a lit window full of rails ----
  const shop = new THREE.Group();
  const SW = 2.1, SH = 1.0, SD = 1.2;
  shop.add(mesh(new THREE.BoxGeometry(SW, SH, SD), mat(BRICK, { roughness: 0.9 }), 0, SH / 2, 0));
  shop.add(mesh(new THREE.BoxGeometry(SW + 0.08, 0.08, SD + 0.08), mat(BRICK_D, { roughness: 0.85 }), 0, SH + 0.04, 0));
  shop.add(mesh(new THREE.BoxGeometry(SW + 0.12, 0.05, SD + 0.12), mat('#5a3a2a'), 0, SH + 0.1, 0));
  // brick coursing on the front
  for (let k = 1; k < 9; k++) shop.add(mesh(new THREE.BoxGeometry(SW, 0.006, 0.004), mat(BRICK_D), 0, k * SH / 9, SD / 2 + 0.002));
  // shop window and door
  const winM = glow('#ffd9a0', 1.5);
  shop.add(mesh(new THREE.BoxGeometry(1.0, 0.5, 0.02), mat('#3a2a20'), -0.38, 0.42, SD / 2 + 0.01));
  shop.add(mesh(new THREE.PlaneGeometry(0.92, 0.42), winM, -0.38, 0.42, SD / 2 + 0.022));
  // racks seen through the window
  for (let i = 0; i < 7; i++) shop.add(mesh(new THREE.BoxGeometry(0.07, 0.14, 0.01), mat(SHIRTS[(i * 3) % SHIRTS.length], { roughness: 0.9 }), -0.75 + i * 0.12, 0.42, SD / 2 + 0.026));
  shop.add(mesh(new THREE.BoxGeometry(0.86, 0.008, 0.01), mat('#2b2b2b'), -0.38, 0.5, SD / 2 + 0.026));
  shop.add(mesh(new THREE.BoxGeometry(0.34, 0.62, 0.02), mat(TEAL, { roughness: 0.6 }), 0.55, 0.31, SD / 2 + 0.01));
  shop.add(mesh(new THREE.PlaneGeometry(0.22, 0.2), glow('#ffd9a0', 1.2), 0.55, 0.47, SD / 2 + 0.022));
  shop.add(mesh(new THREE.SphereGeometry(0.015, 6, 4), mat('#d6a64a', { metalness: 0.8, roughness: 0.3 }), 0.66, 0.3, SD / 2 + 0.03));
  // striped awning
  const stripes = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? CREAM : TEAL; c.fillRect(i * w / 8, 0, w / 8, h); } });
  const awn = mesh(new THREE.PlaneGeometry(SW - 0.1, 0.34), mat('#ffffff', { map: stripes, roughness: 0.9, side: THREE.DoubleSide }), 0, 0.84, SD / 2 + 0.15);
  awn.rotation.x = -0.95; shop.add(awn);
  for (let i = 0; i < 8; i++) {
    const sc = mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.02, 10, 1, false, 0, Math.PI), mat(i % 2 ? CREAM : TEAL, { side: THREE.DoubleSide, roughness: 0.9 }), -SW / 2 + 0.1 + (i + 0.5) * (SW - 0.2) / 8, 0.72, SD / 2 + 0.28);
    sc.rotation.z = Math.PI / 2; sc.rotation.y = Math.PI / 2; shop.add(sc);
  }
  // sign over the awning
  const sign = mesh(new THREE.PlaneGeometry(1.3, 0.26), new THREE.MeshBasicMaterial({ map: label('THRIFT', { w: 512, h: 102, bg: CREAM, fg: BRICK_D, size: 84 }) }), 0, SH + 0.3, SD / 2 - 0.08);
  for (const x of [-0.5, 0.5]) shop.add(beam([x, SH + 0.1, SD / 2 - 0.1], [x, SH + 0.18, SD / 2 - 0.1], 0.012, mat('#3a3a3a')));
  sign.material.color.setScalar(0.92);
  shop.add(sign);
  // a bin of donations by the door
  const bin = mesh(new THREE.BoxGeometry(0.34, 0.26, 0.24), mat('#3f6f5a', { roughness: 0.7 }), 1.25, 0.13, 0.15);
  shop.add(bin);
  for (let i = 0; i < 4; i++) shop.add(mesh(new THREE.BoxGeometry(0.1, 0.05, 0.08), mat(SHIRTS[i * 2 % SHIRTS.length]), 1.18 + (i % 2) * 0.12, 0.28, 0.1 + (i > 1) * 0.08));
  const sx = -1.1, sz = -2.15;
  shop.position.set(sx, ground(sx, sz) - 0.05, sz); shop.rotation.y = 0.28;
  g.add(shop);

  // ---- racks of shirts in the yard ----
  const racks = [[0.45, -0.35, 0.3, 9, 0], [1.75, 0.55, 0.3, 8, 3], [-0.9, 0.7, -0.15, 9, 6]];
  for (const [x, z, ry, n, seed] of racks) { const r = rack(n, seed); r.position.set(x, ground(x, z), z); r.rotation.y = ry; g.add(r); }

  // ---- the tagging table: folded stacks, a scale, a cash box ----
  const table = new THREE.Group();
  table.add(mesh(new THREE.BoxGeometry(0.9, 0.03, 0.42), mat('#e6e1d6', { roughness: 0.7 }), 0, 0.3, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) table.add(beam([x * 0.4, 0, z * 0.17], [x * 0.38, 0.3, z * 0.16], 0.01, mat('#5a5f66', { metalness: 0.6, roughness: 0.4 })));
  for (let s = 0; s < 3; s++) for (let k = 0; k < 4 - s; k++) table.add(mesh(new THREE.BoxGeometry(0.17, 0.025, 0.14), mat(SHIRTS[(s * 4 + k * 3 + 1) % SHIRTS.length], { roughness: 0.9 }), -0.28 + s * 0.2, 0.33 + k * 0.026, -0.04));
  table.add(mesh(new THREE.BoxGeometry(0.14, 0.07, 0.1), mat('#3a5f8a', { metalness: 0.4, roughness: 0.45 }), 0.32, 0.35, 0.06));
  table.add(mesh(new THREE.BoxGeometry(0.12, 0.004, 0.06), mat('#d6a64a', { metalness: 0.8, roughness: 0.3 }), 0.32, 0.386, 0.06));
  const tx = -1.95, tz = 0.15;
  table.position.set(tx, ground(tx, tz), tz); table.rotation.y = 0.9;
  g.add(table);

  // ---- a giant price tag leaning by the shop ----
  const tagTex = canvasTex(256, 384, (c, w, h) => {
    c.fillStyle = '#f4ecd8';
    c.beginPath(); c.moveTo(70, 0); c.lineTo(186, 0); c.lineTo(w, 70); c.lineTo(w, h); c.lineTo(0, h); c.lineTo(0, 70); c.closePath(); c.fill();
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(w / 2, 52, 18, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = BRICK_D; c.lineWidth = 6; c.beginPath(); c.arc(w / 2, 52, 24, 0, Math.PI * 2); c.stroke();
    c.fillStyle = BRICK_D; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 150px ${DISPLAY}`; c.fillText('$25', w / 2, 210);
    c.fillStyle = TEAL; c.fillRect(30, 300, w - 60, 8); c.fillRect(30, 324, w - 120, 8);
  });
  const tagM = mat('#ffffff', { map: tagTex, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  const tag = new THREE.Group();
  const face = mesh(new THREE.PlaneGeometry(0.62, 0.93), tagM, 0, 0.465, 0);
  tag.add(face);
  // the string, looped through the hole and trailing to the ground
  const str = mat('#c9433a', { roughness: 0.8 });
  tag.add(beam([0, 0.8, 0.01], [0.16, 1.0, 0.02], 0.008, str, 4));
  tag.add(beam([0.16, 1.0, 0.02], [0.3, 0.86, 0.03], 0.008, str, 4));
  const gx = 2.35, gz = -1.55;
  tag.position.set(gx, ground(gx, gz), gz); tag.rotation.set(-0.16, -0.55, 0.05);
  g.add(tag);

  // ---- the van, rear doors open, half loaded ----
  const van = new THREE.Group();
  const VL = 0.95, VH = 0.46, VW = 0.44;
  const vbody = mat(TEAL, { roughness: 0.45, metalness: 0.2 }), vcream = mat(CREAM, { roughness: 0.5 });
  van.add(mesh(new THREE.BoxGeometry(VL, VH * 0.55, VW), vbody, 0, 0.08 + VH * 0.275, 0));
  van.add(mesh(new THREE.BoxGeometry(VL * 0.8, VH * 0.45, VW), vcream, -VL * 0.1, 0.08 + VH * 0.775, 0));
  van.add(mesh(new THREE.BoxGeometry(VL * 0.2, VH * 0.34, VW * 0.96), vcream, VL * 0.4, 0.08 + VH * 0.72, 0));
  const glass = mat('#2b3a48', { roughness: 0.15, metalness: 0.5 });
  const ws = mesh(new THREE.PlaneGeometry(VW * 0.86, VH * 0.3), glass, VL * 0.5 + 0.002, 0.08 + VH * 0.72, 0); ws.rotation.y = Math.PI / 2; van.add(ws);
  for (const s of [-1, 1]) {
    const sw = mesh(new THREE.PlaneGeometry(0.14, VH * 0.26), glass, VL * 0.38, 0.08 + VH * 0.74, s * (VW / 2 + 0.002)); sw.rotation.y = s > 0 ? 0 : Math.PI; van.add(sw);
    for (const x of [-VL * 0.32, VL * 0.3]) {
      const wh = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14), mat('#1f2226', { roughness: 0.8 }), x, 0.08, s * (VW / 2 - 0.02)); wh.rotation.x = Math.PI / 2; van.add(wh);
      const hub = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.065, 10), mat(CHROME, { metalness: 0.8, roughness: 0.3 }), x, 0.08, s * (VW / 2 - 0.02)); hub.rotation.x = Math.PI / 2; van.add(hub);
    }
  }
  van.add(mesh(new THREE.BoxGeometry(0.03, 0.05, VW * 0.9), mat(CHROME, { metalness: 0.8, roughness: 0.3 }), VL / 2 + 0.01, 0.1, 0));
  for (const s of [-1, 1]) van.add(mesh(new THREE.BoxGeometry(0.01, 0.04, 0.06), glow('#fff3d6', 3), VL / 2 + 0.012, 0.2, s * 0.15));
  // side lettering
  for (const s of [-1, 1]) {
    const lt = mesh(new THREE.PlaneGeometry(0.46, 0.115), new THREE.MeshBasicMaterial({ map: label('FLIP', { w: 256, h: 64, bg: TEAL, fg: CREAM, size: 54 }) }), -0.12, 0.08 + VH * 0.3, s * (VW / 2 + 0.003));
    lt.rotation.y = s > 0 ? 0 : Math.PI; lt.material.color.setScalar(0.9); van.add(lt);
  }
  // open rear doors and the cargo inside
  for (const s of [-1, 1]) { const d = mesh(new THREE.BoxGeometry(0.02, VH * 0.85, VW / 2), vcream, -VL / 2 - 0.1, 0.08 + VH * 0.48, s * (VW / 2 + 0.06)); d.rotation.y = s * 1.2; van.add(d); }
  for (let i = 0; i < 3; i++) { const b = box(0.13, i); b.position.set(-VL / 2 + 0.12 + (i % 2) * 0.14, 0.1 + (i > 1) * 0.12, -0.08 + (i % 2) * 0.12); van.add(b); }
  const vx = 1.25, vz = 2.25;
  van.position.set(vx, ground(vx, vz), vz); van.rotation.y = -0.7;
  g.add(van);
  // boxes waiting on the lot, one being carried
  [[0.35, 2.45, 0], [0.5, 2.7, 1], [0.38, 2.6, 2]].forEach(([x, z, s], i) => { const b = box(0.15, s); b.position.set(x, ground(x, z) + (i === 2 ? 0.12 : 0), z); b.rotation.y = i * 0.4; g.add(b); });
  const carrier = person('#e07a2f', { h: 0.36, seed: 4, pants: '#3a4150' });
  carrier.position.set(0.95, ground(0.95, 1.5), 1.5); carrier.rotation.y = 2.2; g.add(carrier);
  { const b = box(0.12, 1); b.position.set(0.95 + Math.sin(2.2) * 0.08, ground(0.95, 1.5) + 0.17, 1.5 + Math.cos(2.2) * 0.08); b.rotation.y = 2.2; g.add(b); }
  const browser = person('#7a4fa0', { h: 0.36, seed: 9, pants: '#2c3550' });
  browser.position.set(0.5, ground(0.5, 0.0), 0.0); browser.rotation.y = 3.4; g.add(browser);
  const keeper = person('#3f8f5a', { h: 0.36, seed: 2, pants: '#4a3a2a' });
  keeper.position.set(-1.62, ground(-1.62, 0.55), 0.55); keeper.rotation.y = -2.3; g.add(keeper);

  // ---- string lights from the shop to a pole and on to a second ----
  const bulbs = glow('#ffd58a', 4);
  const shopCorner = new THREE.Vector3(-0.1, 1.0, -1.45);
  const poles = [new THREE.Vector3(2.0, 1.15, -0.25), new THREE.Vector3(-1.4, 1.1, 1.75)];
  for (const p of poles) g.add(beam([p.x, ground(p.x, p.z) - 0.05, p.z], [p.x, p.y + 0.04, p.z], 0.025, mat('#6b5238', { roughness: 0.85 })));
  const strand = (a, b) => {
    const N = 12;
    for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 1) / N;
      const P = u => new THREE.Vector3().lerpVectors(a, b, u).add(new THREE.Vector3(0, -0.22 * 4 * u * (1 - u), 0));
      const p0 = P(u0), p1 = P(u1);
      g.add(beam(p0.toArray(), p1.toArray(), 0.004, mat('#2b2b2b'), 3));
      const m = mesh(new THREE.SphereGeometry(0.028, 8, 6), bulbs, p1.x, p1.y - 0.03, p1.z);
      m.userData.noCast = true; g.add(m);
    }
  };
  strand(shopCorner, poles[0]);
  strand(new THREE.Vector3(-1.95, 1.0, -1.75), poles[1]);
  strand(poles[0], new THREE.Vector3(2.25, 0.85, 1.35));

  // ---- parking lines and a sidewalk sign ----
  const paint = mat('#ece6d6', { roughness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const x = 0.15 + i * 0.62, z = 2.95 - i * 0.55;
    const st = mesh(new THREE.BoxGeometry(0.03, 0.006, 0.78), paint, x, ground(x, z) + 0.01, z);
    st.rotation.y = -0.7 + Math.PI / 2; st.userData.noCast = true; g.add(st);
  }
  const aBoard = new THREE.Group();
  const openTex = label('OPEN', { w: 128, h: 160, bg: '#26302c', fg: CREAM, size: 52 });
  for (const s of [-1, 1]) {
    const pnl = mesh(new THREE.PlaneGeometry(0.2, 0.26), mat('#ffffff', { map: openTex, roughness: 0.8, side: THREE.DoubleSide }), 0, 0.13, s * 0.05);
    pnl.rotation.x = s * 0.2; aBoard.add(pnl);
  }
  aBoard.position.set(-0.05, ground(-0.05, -0.95), -0.95); aBoard.rotation.y = 0.5;
  g.add(aBoard);

  // ---- shrubs at the lot's edge ----
  for (let i = 0; i < 10; i++) {
    const a = 2.2 + i * 0.32, rr = 3.5 + (i % 3) * 0.25;
    const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
    const b = bush(0.18 + (i % 3) * 0.05, i % 2 ? '#4a7f34' : '#5a8f3c');
    b.position.set(lx, ground(lx, lz), lz); g.add(b);
  }

  const yardPool = pool(3.0, '#ffc77a', 0.55); yardPool.position.set(0.3, 0.07, -0.2); g.add(yardPool);
  const doorPool = pool(1.4, '#ffd9a0', 0.4); doorPool.position.set(-0.85, 0.07, -1.2); g.add(doorPool);

  // ---- the pier, a stack of boxes waiting for the boat ----
  const dock = pier(slot.x + 3.0, slot.z + 5.0, 0.62, 2.6);
  const crates = new THREE.Group();
  for (let i = 0; i < 5; i++) { const b = box(0.15, i); b.position.set((i % 3) * 0.17 - 0.17, (i > 2) * 0.13, 0); crates.add(b); }
  const ex = slot.x + 3.0 + Math.sin(0.62) * 2.1, ez = slot.z + 5.0 + Math.cos(0.62) * 2.1;
  crates.position.set(ex, 0.36, ez); crates.rotation.y = 0.62;

  return island({
    objects: [g, dock, crates],
    anchor: new THREE.Vector3(slot.x, base + 4.4, slot.z),
    focusPoint: new THREE.Vector3(slot.x + 0.2, base + 0.6, slot.z - 0.1),
    clear: [{ x: slot.x, z: slot.z, r: 4.4 }, { x: slot.x + 2.6, z: slot.z + 3.4, r: 2.2 }, { x: slot.x + 0.4, z: slot.z + 4.4, r: 1.8 }, { x: slot.x + 4, z: slot.z + 1.4, r: 1.6 }],
    lights: [
      { x: slot.x + 0.3, y: base + 1.6, z: slot.z - 0.2, color: '#ffc77a', intensity: 5, distance: 6.5, decay: 1.6 },
      { x: slot.x - 0.8, y: base + 0.9, z: slot.z - 1.0, color: '#ffd9a0', intensity: 1.8, distance: 3, decay: 1.5 },
    ],
    view: { off: [5.8, 5.4, 9.8], phone: [2.6, 9.4, 13.6] },
  });
}
