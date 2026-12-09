// Scout: a lookout station on a rocky island. A timber watchtower with a sweeping
// searchlight and a brass telescope trained on the bay, a row of stone pillars
// ranked one to five down the slope, and a surveyor's chart table.
import { THREE, mat, glow, mesh, beam, label, lathe, fence, person, rock, bush, pier, pool, nightly, height, island, canvasTex } from './kit.js';

const GREEN = '#1b3c35', CREAM = '#f1ebdc', AMBER = '#f2b544', TIMBER = '#8a6a48', TIMBER_D = '#6b5238';

export function lookout(slot, project) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const wood = mat(TIMBER, { roughness: 0.9 }), woodD = mat(TIMBER_D, { roughness: 0.9 });
  const green = mat(GREEN, { roughness: 0.7 }), cream = mat(CREAM, { roughness: 0.6 });

  // ---- tower ----
  const tower = new THREE.Group();
  tower.position.set(-0.4, 0, -0.5);
  const H = 3.4, B = 0.95, T = 0.62;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tower.add(beam([sx * B, -0.3, sz * B], [sx * T, H, sz * T], 0.075, wood));
  // cross bracing on all four faces, two storeys
  const at = (y, sx, sz) => { const k = y / H, w = B + (T - B) * k; return [sx * w, y, sz * w]; };
  for (const [y0, y1] of [[0.2, 1.7], [1.7, 3.2]]) {
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
      tower.add(beam(at(y0, ...a), at(y1, ...b), 0.032, woodD, 4));
      tower.add(beam(at(y0, ...b), at(y1, ...a), 0.032, woodD, 4));
      tower.add(beam(at(y1, ...a), at(y1, ...b), 0.04, wood, 4));
    }
  }
  // platform, railing
  tower.add(mesh(new THREE.BoxGeometry(1.9, 0.12, 1.9), wood, 0, H, 0));
  const P = 0.9;
  const rail = fence([[-P, -P], [P, -P], [P, P], [-P + 0.45, P]], { post: TIMBER_D, h: 0.34 });
  rail.position.y = H + 0.06; tower.add(rail);
  const railL = fence([[-P, P - 0.0], [-P, -P]], { post: TIMBER_D, h: 0.34 }); railL.position.y = H + 0.06; tower.add(railL);
  // the lookout hut: Scout green with cream trim and lit windows
  const hut = new THREE.Group();
  hut.position.set(-0.12, H + 0.06, -0.15);
  hut.add(mesh(new THREE.BoxGeometry(1.05, 0.82, 1.0), green, 0, 0.41, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) hut.add(mesh(new THREE.BoxGeometry(0.07, 0.86, 0.07), cream, x * 0.53, 0.43, z * 0.505));
  hut.add(mesh(new THREE.BoxGeometry(1.14, 0.06, 1.09), cream, 0, 0.84, 0));
  const win = glow('#ffcf7a', 1.7);
  for (const [x, z, ry] of [[0, 0.502, 0], [0.527, 0, Math.PI / 2], [0, -0.502, Math.PI], [-0.527, 0, -Math.PI / 2]]) {
    const w = mesh(new THREE.PlaneGeometry(0.62, 0.3), win, x, 0.52, z); w.rotation.y = ry; hut.add(w);
  }
  const roof = mesh(new THREE.ConeGeometry(0.95, 0.62, 4), mat('#16302a', { roughness: 0.6 }), 0, 1.18, 0);
  roof.rotation.y = Math.PI / 4; hut.add(roof);
  hut.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(AMBER, { metalness: 0.5, roughness: 0.35 }), 0, 1.5, 0));
  tower.add(hut);
  // flagpole and pennant on the roof
  tower.add(beam([-0.12, H + 1.5, -0.15], [-0.12, H + 2.4, -0.15], 0.02, mat('#d9d4c7', { metalness: 0.5 })));
  const flag = new THREE.Group();
  const pen = new THREE.Shape(); pen.moveTo(0, 0); pen.lineTo(0.62, -0.13); pen.lineTo(0, -0.28); pen.lineTo(0, 0);
  flag.add(mesh(new THREE.ShapeGeometry(pen), mat(AMBER, { side: THREE.DoubleSide, roughness: 0.7 })));
  flag.position.set(-0.12, H + 2.38, -0.15); flag.userData.live = true;
  tower.add(flag);
  // ladder up the front face
  const lad = new THREE.Group();
  for (const x of [-0.17, 0.17]) lad.add(beam([x, -0.2, 1.16], [x, H, 0.66], 0.025, woodD, 4));
  for (let i = 1; i < 12; i++) { const k = i / 12; lad.add(beam([-0.17, -0.2 + k * (H + 0.2), 1.16 - k * 0.5], [0.17, -0.2 + k * (H + 0.2), 1.16 - k * 0.5], 0.018, woodD, 4)); }
  lad.position.x = 0.42; tower.add(lad);

  // brass telescope on a tripod, trained across the bay toward the lantern
  const scope = new THREE.Group();
  const brass = mat('#c9973f', { metalness: 0.9, roughness: 0.3 });
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; scope.add(beam([Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], [0, 0.42, 0], 0.012, woodD, 4)); }
  const tube = new THREE.Group();
  tube.add(mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.62, 12), brass));
  tube.add(mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.07, 12), brass, 0, 0.31, 0));
  tube.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), mat('#2a2622'), 0, -0.36, 0));
  tube.rotation.z = -Math.PI / 2 + 0.16; tube.position.y = 0.46;
  scope.add(tube);
  scope.position.set(0.45, H + 0.06, 0.55);
  scope.rotation.y = Math.atan2(31 - slot.x, -27 - slot.z) - Math.PI / 2;
  tower.add(scope);
  const keeper = person(AMBER, { seed: 3, pants: '#2f3a33' });
  keeper.position.set(0.15, H + 0.06, 0.62); keeper.rotation.y = scope.rotation.y + Math.PI / 2;
  tower.add(keeper);

  // searchlight on the platform's front corner, sweeping the water
  const sweep = new THREE.Group();
  sweep.position.set(0.72, H + 0.12, -0.62);
  sweep.userData.live = true;
  const yoke = new THREE.Group();
  yoke.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.18, 8), mat('#3a403d', { metalness: 0.6, roughness: 0.4 }), 0, 0.09, 0));
  const drum = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 16), mat('#2a302d', { metalness: 0.6, roughness: 0.4 }), 0, 0.3, 0);
  drum.rotation.x = Math.PI / 2; yoke.add(drum);
  const lens = mesh(new THREE.CircleGeometry(0.135, 20), glow('#fff4d6', 6), 0, 0.3, 0.132); yoke.add(lens);
  const beamTex = canvasTex(64, 256, (c, w, h) => {
    const grd = c.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.3, 'rgba(255,255,255,0.4)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = grd; c.fillRect(0, 0, w, h);
  });
  const coneMat = nightly(new THREE.MeshBasicMaterial({ map: beamTex, color: '#ffe9bf', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0.2);
  const coneGeo = new THREE.ConeGeometry(0.62, 7, 24, 1, true);
  coneGeo.translate(0, -3.5, 0); coneGeo.rotateX(-Math.PI / 2 + 0.2);
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(0, 0.3, 0.13); cone.userData.noCast = true; cone.renderOrder = 3;
  yoke.add(cone);
  sweep.add(yoke);
  tower.add(sweep);
  g.add(tower);

  // ---- the rank pillars: stacked stone, numbered caps, a flag on number one ----
  const stoneA = mat('#9a948a', { roughness: 0.95 }), stoneB = mat('#857f76', { roughness: 0.95 });
  const ranks = [1.55, 1.2, 0.92, 0.68, 0.48];
  const pillars = new THREE.Group();
  ranks.forEach((h, i) => {
    const lx = -2.55 + i * 0.66, lz = 1.35 + i * 0.5;
    const wx = slot.x + lx, wz = slot.z + lz;
    const gy = height(wx, wz) - base;
    const col = new THREE.Group();
    col.position.set(lx, gy - 0.05, lz);
    const n = Math.max(2, Math.round(h / 0.22));
    for (let k = 0; k < n; k++) {
      const s = mesh(new THREE.CylinderGeometry(0.25 - k * 0.006, 0.27 - k * 0.006, h / n * 0.94, 9), k % 2 ? stoneA : stoneB, 0, (k + 0.5) * h / n, 0);
      s.rotation.y = k * 0.7; col.add(s);
    }
    const cap = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.07, 18), mat(CREAM, { roughness: 0.6 }), 0, h + 0.035, 0);
    col.add(cap);
    const num = mesh(new THREE.CircleGeometry(0.26, 24), mat('#ffffff', { map: label(String(i + 1), { bg: CREAM, fg: GREEN }), roughness: 0.6 }), 0, h + 0.072, 0);
    num.rotation.x = -Math.PI / 2; num.rotation.z = 0.55;
    col.add(num);
    if (i === 0) {
      col.add(beam([0.18, h + 0.07, -0.1], [0.18, h + 0.75, -0.1], 0.012, mat('#d9d4c7')));
      const f = mesh(new THREE.PlaneGeometry(0.3, 0.18), mat(AMBER, { side: THREE.DoubleSide }), 0.33, h + 0.65, -0.1);
      col.add(f);
    }
    pillars.add(col);
  });
  g.add(pillars);

  // ---- the surveyor's chart table: a hand-drawn map of the coast, five ranks pinned ----
  const board = new THREE.Group();
  const chart = canvasTex(512, 340, (c, w, h) => {
    c.fillStyle = '#efe3c4'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(120,90,50,${Math.random() * 0.06})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    // sea on the left, a coastline, contour rings on the land
    c.fillStyle = '#b9d3cf';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(150, 0);
    for (let y = 0; y <= h; y += 20) c.lineTo(150 + 38 * Math.sin(y * 0.03) + 18 * Math.sin(y * 0.11), y);
    c.lineTo(0, h); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(27,60,53,0.45)'; c.lineWidth = 2;
    for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(340, 165, 40 + k * 28, 28 + k * 20, -0.3, 0, Math.PI * 2); c.stroke(); }
    // a dashed route climbing the hill, numbered pins on the way up
    c.setLineDash([8, 7]); c.strokeStyle = '#a3402c'; c.lineWidth = 3;
    const pts = [[205, 300], [250, 250], [290, 225], [300, 190], [330, 172]];
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.setLineDash([]);
    pts.slice().reverse().forEach(([x, y], i) => {
      c.fillStyle = i ? '#1b3c35' : '#d9902a'; c.beginPath(); c.arc(x, y, 13, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f1ebdc'; c.font = '800 16px "Big Shoulders", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), x, y + 1);
    });
    // compass rose
    c.strokeStyle = '#1b3c35'; c.lineWidth = 2; c.beginPath(); c.arc(70, 270, 26, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#1b3c35'; c.beginPath(); c.moveTo(70, 238); c.lineTo(78, 270); c.lineTo(70, 266); c.lineTo(62, 270); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,40,20,0.55)'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  });
  const TW = 1.5, TD = 1.0, TH = 0.14;
  board.add(mesh(new THREE.BoxGeometry(TW + 0.14, TH + 0.2, TD + 0.14), mat(TIMBER, { roughness: 0.8 }), 0, (TH - 0.2) / 2 + 0.035, 0));
  for (const s of [-1, 1]) board.add(mesh(new THREE.BoxGeometry(TW + 0.18, 0.04, 0.05), mat(TIMBER_D, { roughness: 0.85 }), 0, TH + 0.035, s * (TD / 2 + 0.07)));
  const map = mesh(new THREE.PlaneGeometry(TW - 0.06, TD - 0.06), mat('#ffffff', { map: chart, roughness: 0.9 }), 0, TH + 0.04, 0);
  map.rotation.x = -Math.PI / 2; map.rotation.z = 0.04; board.add(map);
  // weights holding the chart flat, a brass lamp, a rolled spare chart
  for (const [x, z] of [[-0.66, -0.42], [0.66, 0.42]]) board.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), mat('#9c7a3a', { metalness: 0.6, roughness: 0.4 }), x, TH + 0.065, z));
  board.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 10), mat('#7a5a2a', { metalness: 0.6, roughness: 0.4 }), 0.6, TH + 0.07, -0.36));
  board.add(mesh(new THREE.SphereGeometry(0.075, 12, 10), glow('#ffe2a8', 2.6), 0.6, TH + 0.16, -0.36));
  const roll = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 10), mat('#e6d6b0', { roughness: 0.9 }), -0.2, TH + 0.08, 0.5);
  roll.rotation.z = Math.PI / 2; board.add(roll);
  // the surveyor, leaning in from the uphill side
  const surveyor = person('#c9893a', { seed: 12, pants: '#3a4a40' });
  surveyor.position.set(-0.35, 0, -0.68); board.add(surveyor);
  const pointer = beam([-0.3, 0.2, -0.62], [-0.05, 0.16, -0.3], 0.008, mat('#c9a77a')); board.add(pointer);
  const bx = 2.15, bz = 0.85;
  board.position.set(bx, height(slot.x + bx, slot.z + bz) - base - 0.03, bz);
  board.rotation.y = 0.6;
  g.add(board);

  // rocks along the rim, a path of stepping stones, a little pier and dinghy
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + 0.3, r = 3.3 + (i % 3) * 0.35;
    const lx = Math.cos(a) * r, lz = Math.sin(a) * r;
    const rk = rock(0.22 + (i % 4) * 0.08, i + 1, i % 2 ? '#7d7569' : '#8d867a');
    rk.position.set(lx, height(slot.x + lx, slot.z + lz) - base + 0.02, lz);
    rk.rotation.y = a;
    g.add(rk);
  }
  for (let i = 0; i < 6; i++) {
    const lx = 0.9 + i * 0.42, lz = 1.6 + i * 0.55;
    const st = mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.05, 7), mat('#b9b1a2', { roughness: 0.95 }), lx, height(slot.x + lx, slot.z + lz) - base + 0.02, lz);
    st.rotation.y = i; g.add(st);
  }
  const dock = pier(slot.x + 3.2, slot.z + 5.2, 0.62, 2.6, 0.6);
  const dinghy = new THREE.Group();
  dinghy.add(mesh(lathe([[0, 0], [0.16, 0.02], [0.24, 0.12], [0.26, 0.2], [0.25, 0.21]], 12), mat('#c9433a', { roughness: 0.6 })));
  dinghy.children[0].scale.set(1, 1, 2.3);
  dinghy.add(mesh(new THREE.BoxGeometry(0.42, 0.03, 0.1), wood, 0, 0.16, 0));
  dinghy.position.set(slot.x + 4.7, 0.02, slot.z + 6.3); dinghy.rotation.y = 0.62 + 0.25;

  // ranger's cabin behind the tower, a woodpile, a radio mast with a blinking light
  const cabin = new THREE.Group();
  cabin.add(mesh(new THREE.BoxGeometry(1.2, 0.62, 0.86), mat('#b98a5a', { roughness: 0.85 }), 0, 0.31, 0));
  for (let i = 0; i < 5; i++) cabin.add(mesh(new THREE.BoxGeometry(1.22, 0.025, 0.88), mat('#9a7048', { roughness: 0.9 }), 0, 0.1 + i * 0.12, 0));
  const cr = mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.36, 3), mat('#16302a', { roughness: 0.6 }), 0, 0.82, 0);
  cr.rotation.z = Math.PI / 2; cr.rotation.y = Math.PI / 2; cr.scale.set(1, 0.62, 0.86); cabin.add(cr);
  cabin.add(mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), mat('#6f6a62'), 0.36, 1.06, -0.1));
  const cw = mesh(new THREE.PlaneGeometry(0.24, 0.2), glow('#ffcf7a', 3), -0.3, 0.36, 0.432); cabin.add(cw);
  cabin.add(mesh(new THREE.PlaneGeometry(0.2, 0.38), mat(GREEN), 0.2, 0.19, 0.432));
  const cx = -2.25, cz = -1.55;
  cabin.position.set(cx, height(slot.x + cx, slot.z + cz) - base - 0.03, cz); cabin.rotation.y = 0.35;
  g.add(cabin);
  const pile = new THREE.Group();
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) {
    const l = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 7), mat(k % 2 ? '#8a6a48' : '#7a5b3c', { roughness: 0.95 }), (k - (3 - r) / 2) * 0.125, 0.06 + r * 0.105, 0);
    l.rotation.x = Math.PI / 2; pile.add(l);
  }
  pile.position.set(cx + 0.95, cabin.position.y, cz + 0.5); pile.rotation.y = 0.35; g.add(pile);
  const mast = new THREE.Group();
  const steelM = mat('#c5c9cc', { metalness: 0.6, roughness: 0.4 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [0, 1]]) mast.add(beam([sx * 0.16, 0, sz * 0.16], [0, 3.6, 0], 0.018, steelM, 4));
  for (let k = 1; k < 9; k++) { const y = k * 0.4, w = 0.16 * (1 - y / 3.6); mast.add(beam([-w, y, -w], [w, y, -w], 0.01, steelM, 4), beam([w, y, -w], [0, y, w], 0.01, steelM, 4), beam([0, y, w], [-w, y, -w], 0.01, steelM, 4)); }
  const blink = glow('#ff4a3a', 5);
  const bulb = mesh(new THREE.SphereGeometry(0.05, 8, 6), blink, 0, 3.64, 0); bulb.userData.live = true; mast.add(bulb);
  const mx = 1.45, mz = -2.2;
  mast.position.set(mx, height(slot.x + mx, slot.z + mz) - base, mz); g.add(mast);
  for (const [lx, lz, s] of [[-1.3, 1.7, 0.3], [-0.6, 2.4, 0.24], [2.9, -0.4, 0.3], [0.4, -2.9, 0.34], [-3.0, -0.2, 0.28], [1.1, 2.9, 0.22], [-1.6, -2.6, 0.26]]) {
    const b = bush(s, ['#4a7f34', '#3f7030', '#5a8a3a'][Math.round(s * 10) % 3]);
    b.position.set(lx, height(slot.x + lx, slot.z + lz) - base + s * 0.4, lz); g.add(b);
  }

  const towerPool = pool(2.6, '#ffc77a', 0.5); towerPool.position.set(-0.4, 0.06, -0.3); g.add(towerPool);
  const boardPool = pool(1.4, '#fff0d0', 0.45); boardPool.position.set(bx, board.position.y + 0.08, bz); g.add(boardPool);

  const update = t => {
    sweep.rotation.y = 0.9 + Math.sin(t * 0.32) * 1.25;
    flag.rotation.y = Math.sin(t * 2.1) * 0.25;
    bulb.visible = (t % 1.6) < 0.8;
  };
  update(4);

  return island({
    objects: [g, dock, dinghy],
    anchor: new THREE.Vector3(slot.x, base + 6.6, slot.z),
    focusPoint: new THREE.Vector3(slot.x + 0.2, base + 1.8, slot.z + 0.4),
    clear: [{ x: slot.x, z: slot.z, r: 3.9 }, { x: slot.x + 2.8, z: slot.z + 3.4, r: 1.6 }, { x: slot.x - 2.3, z: slot.z - 1.5, r: 1.4 }],
    lights: [
      { x: slot.x - 0.5, y: base + 4.4, z: slot.z - 0.4, color: '#ffc77a', intensity: 5, distance: 7, decay: 1.5 },
      { x: slot.x + bx + 0.3, y: base + 1.6, z: slot.z + bz, color: '#ffe2a8', intensity: 1.6, distance: 3, decay: 1.5 },
    ],
    update,
    view: { off: [7.6, 7, 12.6], phone: [3, 11, 16] },
  });
}
