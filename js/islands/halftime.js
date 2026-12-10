// Kickoff Picks: the halftime party. A night beach in purple, orange and gold: an
// empty stage arch between speaker stacks with two sweeping spotlights, a giant
// betting slip of pick pills, three group tables under their own pennants, and a
// leaderboard tower whose bars keep reshuffling.
import { THREE, mat, glow, mesh, beam, canvasTex, person, pier, pool, height, island, shoreAt, DISPLAY } from './kit.js';

const PURPLE = '#6b3fa0', ORANGE = '#e8742c', GOLD = '#e0b13e', INK = '#1d1830', CREAM = '#f1e8d4';
const TH = 0.55, C = Math.cos(TH), S = Math.sin(TH);

export function halftime(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const at = (lx, lz) => [lx * C + lz * S, -lx * S + lz * C];
  const ground = (lx, lz) => { const [x, z] = at(lx, lz); return height(slot.x + x, slot.z + z) - base; };
  const put = (o, lx, lz, ry = 0, dy = 0) => { const [x, z] = at(lx, lz); o.position.set(x, ground(lx, lz) + dy, z); o.rotation.y = TH + ry; g.add(o); return o; };
  const dark = mat('#26232e', { roughness: 0.7 }), steel = mat('#8d8a96', { roughness: 0.5 });

  // ---- the stage: a low deck under a lit arch, empty, waiting for the show ----
  const stage = new THREE.Group();
  stage.add(mesh(new THREE.BoxGeometry(2.4, 0.16, 1.1), dark, 0, 0.08, 0));
  stage.add(mesh(new THREE.BoxGeometry(2.42, 0.03, 0.05), glow(ORANGE, 1.6), 0, 0.15, 0.55));
  const arch = mesh(new THREE.TorusGeometry(1.0, 0.07, 8, 32, Math.PI), mat(PURPLE, { roughness: 0.45, emissive: PURPLE, emissiveIntensity: 0.5 }), 0, 0.16, -0.35);
  stage.add(arch);
  for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI; stage.add(mesh(new THREE.SphereGeometry(0.022, 6, 5), glow(GOLD, 3), Math.cos(a) * 1.0, 0.16 + Math.sin(a) * 1.0, -0.27)); }
  stage.add(mesh(new THREE.PlaneGeometry(1.7, 0.85), mat(INK, { roughness: 0.9 }), 0, 0.6, -0.4));
  // a mic stand at centre stage
  stage.add(beam([0, 0.16, 0.1], [0, 0.5, 0.1], 0.008, steel, 4));
  stage.add(mesh(new THREE.SphereGeometry(0.02, 6, 5), steel, 0, 0.52, 0.11));
  // speaker stacks
  const cone = new THREE.CircleGeometry(0.06, 14);
  for (const sx of [-1.38, 1.38]) for (let k = 0; k < 3; k++) {
    stage.add(mesh(new THREE.BoxGeometry(0.32, 0.26, 0.26), dark, sx, 0.13 + k * 0.27, 0));
    for (const dy of [-0.05, 0.06]) stage.add(mesh(cone, mat('#0f0e14', { roughness: 0.4 }), sx, 0.13 + k * 0.27 + dy, 0.131));
  }
  put(stage, 0, -1.7);

  // two spotlights at the stage front, their beams sweeping the sky
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const coneGeo = new THREE.ConeGeometry(0.42, 3.6, 18, 1, true); coneGeo.translate(0, -1.8, 0); coneGeo.rotateX(Math.PI);
  const spots = [];
  for (const sx of [-1.15, 1.15]) {
    const s = new THREE.Group();
    s.add(beam([0, 0, 0], [0, 0.22, 0], 0.02, steel, 5));
    const head = new THREE.Group(); head.position.y = 0.26; head.userData.live = true;
    head.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.18, 10), dark));
    head.add(mesh(new THREE.CircleGeometry(0.065, 12), glow('#fff1cf', 3), 0, 0.091, 0).rotateX(-Math.PI / 2));
    const b = new THREE.Mesh(coneGeo, beamMat); b.userData.noCast = true; head.add(b);
    s.add(head);
    put(s, sx, -0.95);
    spots.push(head);
  }

  // ---- the giant betting slip: a column of picks, one pill filled per row ----
  const rows = [['HEADS', 'TAILS'], ['OVER', 'UNDER'], ['YES', 'NO'], ['TD', 'FG'], ['ORANGE', 'PURPLE'], ['OVER', 'UNDER'], ['YES', 'NO']];
  const slipTex = canvasTex(256, 384, (c, w, h) => {
    c.fillStyle = CREAM; c.fillRect(0, 0, w, h);
    c.fillStyle = PURPLE; c.fillRect(0, 0, w, 58);
    c.fillStyle = '#fff'; c.font = `800 34px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('25 PICKS', w / 2, 31);
    c.font = `700 19px ${DISPLAY}`;
    rows.forEach(([a, b], i) => {
      const y = 86 + i * 42;
      c.fillStyle = '#c9bfae'; c.fillRect(18, y - 15, 30, 4); c.fillRect(18, y - 6, 22, 4);
      [a, b].forEach((t, j) => {
        const x = 60 + j * 96, fill = j === [0, 1, 0, 0, 1, 1, 0][i];
        c.beginPath(); c.roundRect(x, y - 15, 88, 30, 15);
        c.fillStyle = fill ? (i % 2 ? ORANGE : PURPLE) : 'transparent'; c.fill();
        c.lineWidth = 3; c.strokeStyle = i % 2 ? ORANGE : PURPLE; c.stroke();
        c.fillStyle = fill ? '#fff' : '#4a4256'; c.fillText(t, x + 44, y + 1);
      });
    });
  });
  const slip = new THREE.Group();
  slip.add(mesh(new THREE.BoxGeometry(0.92, 1.36, 0.04), mat('#d9cfbd'), 0, 0.88, 0));
  slip.add(mesh(new THREE.PlaneGeometry(0.88, 1.32), mat('#ffffff', { map: slipTex, roughness: 0.9, emissive: '#ffffff', emissiveMap: slipTex, emissiveIntensity: 0.25 }), 0, 0.88, 0.021));
  for (const sx of [-0.36, 0.36]) slip.add(beam([sx, 0, -0.18], [sx, 0.3, -0.01], 0.02, mat('#6b5238'), 5));
  slip.rotation.x = -0.08;
  put(slip, -2.35, -0.55, 0.45);

  // ---- three group tables, each under its own pennant string ----
  const pennant = new THREE.ConeGeometry(0.04, 0.09, 3); pennant.rotateZ(Math.PI);
  const pole = mat('#6b5238');
  const groups = [[ORANGE, -1.35, 0.55], [GOLD, 0.15, 0.95], [PURPLE, 1.65, 0.45]];
  groups.forEach(([col, lx, lz], gi) => {
    const t = new THREE.Group();
    t.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 18), mat(CREAM), 0, 0.26, 0));
    t.add(beam([0, 0, 0], [0, 0.25, 0], 0.025, pole, 6));
    t.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 8), mat(col), 0.08, 0.305, 0.04));
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * Math.PI * 2 + 0.4, x = Math.cos(a) * 0.46, z = Math.sin(a) * 0.46;
      const ch = mesh(new THREE.BoxGeometry(0.16, 0.03, 0.16), mat(col, { roughness: 0.6 }), x, 0.15, z); t.add(ch);
      if (k !== 1) { const p = person([col, CREAM, INK][(k + gi) % 3], { h: 0.34, seed: gi * 5 + k, pose: 1 }); p.position.set(x, 0.04, z); p.rotation.y = -a - Math.PI / 2; t.add(p); }
    }
    // pennants strung between two poles over the table
    for (const sx of [-0.62, 0.62]) t.add(beam([sx, 0, -0.1], [sx, 0.95, -0.1], 0.012, pole, 4));
    for (let k = 0; k < 9; k++) {
      const x = -0.56 + k * 0.14, sag = 0.07 * Math.sin((k + 0.5) / 9 * Math.PI);
      t.add(mesh(pennant, mat(col, { roughness: 0.7, emissive: col, emissiveIntensity: 0.25 }), x, 0.9 - sag, -0.1));
    }
    put(t, lx, lz);
  });

  // ---- the leaderboard tower: bars that reshuffle as answers are called ----
  const tower = new THREE.Group();
  tower.add(mesh(new THREE.BoxGeometry(0.62, 1.9, 0.3), mat(INK, { roughness: 0.6 }), 0, 0.95, 0));
  tower.add(mesh(new THREE.BoxGeometry(0.66, 0.06, 0.34), mat(GOLD, { roughness: 0.4 }), 0, 1.92, 0));
  const crown = new THREE.Group();
  crown.add(mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.08, 10), mat(GOLD, { emissive: '#8a6418', emissiveIntensity: 0.9 })));
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; crown.add(mesh(new THREE.ConeGeometry(0.03, 0.08, 4), mat(GOLD, { emissive: '#8a6418', emissiveIntensity: 0.9 }), Math.cos(a) * 0.11, 0.07, Math.sin(a) * 0.11)); }
  crown.position.y = 2.02; tower.add(crown);
  const barCols = [GOLD, ORANGE, PURPLE, '#d8d2e6', '#9a8fb3'];
  const bars = barCols.map((col, i) => {
    const b = mesh(new THREE.BoxGeometry(0.46, 0.17, 0.02), glow(col, 1.4), 0, 1.6 - i * 0.28, 0.16);
    b.geometry.translate(0.23, 0, 0); b.position.x = -0.24; b.userData.live = true;
    tower.add(b);
    return { m: b, from: b.position.y, to: b.position.y };
  });
  put(tower, 2.45, -1.15, -0.35);

  // ---- party things: a cooler, a grill, beach chairs facing the stage ----
  const extras = new THREE.Group();
  extras.add(mesh(new THREE.BoxGeometry(0.24, 0.15, 0.15), mat(ORANGE), 0, 0.075, 0));
  extras.add(mesh(new THREE.BoxGeometry(0.25, 0.03, 0.16), mat(CREAM), 0, 0.165, 0));
  const grill = new THREE.Group();
  grill.add(mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#1f2226'), 0, 0.28, 0).rotateX(Math.PI));
  for (let i = 0; i < 3; i++) { const a = i * 2.09; grill.add(beam([Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08], [0, 0.22, 0], 0.008, mat('#1f2226'), 4)); }
  grill.add(mesh(new THREE.CircleGeometry(0.09, 12), glow('#ff7a3c', 1.6), 0, 0.285, 0).rotateX(-Math.PI / 2));
  grill.position.set(0.45, 0, -0.1); extras.add(grill);
  const cook = person(PURPLE, { h: 0.36, seed: 21 }); cook.position.set(0.68, 0, 0.05); extras.add(cook);
  put(extras, 2.1, 1.75, -0.4);
  [[-0.5, 2.15, PURPLE], [0.1, 2.3, ORANGE], [0.7, 2.2, GOLD]].forEach(([lx, lz, col]) => {
    const ch = new THREE.Group();
    ch.add(mesh(new THREE.BoxGeometry(0.2, 0.02, 0.22), mat(col), 0, 0.08, 0));
    const back = mesh(new THREE.BoxGeometry(0.2, 0.22, 0.02), mat(col), 0, 0.17, 0.12); back.rotation.x = 0.4; ch.add(back);
    put(ch, lx, lz, Math.PI);
  });
  const fan = person(GOLD, { h: 0.34, seed: 33 }); put(fan, -1.2, 1.9, Math.PI);

  // ---- warm pools, and the pier ----
  put(pool(1.7, '#c99bff', 0.45), 0, -1.4, 0, 0.06);
  put(pool(1.5, '#ffb066', 0.5), 0.1, 0.7, 0, 0.06);
  put(pool(0.9, '#ffd28a', 0.4), -2.3, -0.3, 0, 0.06);
  const d = shoreAt(slot, C, -S);
  const dock = pier(slot.x + C * (d - 0.9), slot.z - S * (d - 0.9), TH + Math.PI / 2, 2.4);

  const order = [0, 1, 2, 3, 4];
  let lastSwap = -1;
  const update = t => {
    spots.forEach((h, i) => { h.rotation.z = Math.sin(t * 0.7 + i * 2.1) * 0.55; h.rotation.x = -0.25 + Math.cos(t * 0.5 + i) * 0.2; });
    // every 2.5 s two neighbouring rows trade places
    const step = Math.floor(t / 2.5);
    if (step !== lastSwap) {
      lastSwap = step;
      const k = (step * 3) % 4;
      [order[k], order[k + 1]] = [order[k + 1], order[k]];
      bars.forEach((b, i) => { b.from = b.m.position.y; b.to = 1.6 - order.indexOf(i) * 0.28; });
    }
    const u = Math.min(1, (t % 2.5) / 0.6), e = u * u * (3 - 2 * u);
    bars.forEach(b => { b.m.position.y = b.from + (b.to - b.from) * e; b.m.scale.x = 1 - (1.6 - b.m.position.y) / 0.28 * 0.16; });
  };
  update(1);

  const [ax, az] = at(0, -0.3);
  const L = (lx, lz) => { const [x, z] = at(lx, lz); return [slot.x + x, slot.z + z]; };
  return island({
    objects: [g, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.4, slot.z),
    focusPoint: new THREE.Vector3(slot.x + ax, base + 0.5, slot.z + az),
    clear: [{ x: slot.x, z: slot.z, r: 4 }, ...[[3.8, -0.4, 1.7], [1.5, 3.2, 1.9], [-1.7, 3.2, 1.8], [3.2, 2.2, 1.6], [0, 4.1, 1.8], [-3.4, 0.4, 1.4]].map(([lx, lz, r]) => { const [x, z] = L(lx, lz); return { x, z, r }; })],
    lights: [
      { x: L(0, -1.0)[0], y: base + 1.4, z: L(0, -1.0)[1], color: '#c99bff', intensity: 3.2, distance: 5, decay: 1.6 },
      { x: L(0.2, 0.8)[0], y: base + 1.0, z: L(0.2, 0.8)[1], color: '#ffb066', intensity: 2.2, distance: 4, decay: 1.5 },
    ],
    update,
    view: { off: [5.8, 5.2, 9.6], phone: [2.6, 9.4, 13.6] },
  });
}
