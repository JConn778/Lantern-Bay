// FriendBets: a boardwalk sportsbook for five friends. A striped booth under a
// bulb marquee with plain lines chalked on its board, chip towers, a picnic
// table, a tailgate with a grill, a goalpost on the sand and a giant coin flipping.
import { THREE, mat, glow, mesh, beam, canvasTex, person, pier, pool, height, island, DISPLAY } from './kit.js';

const RED = '#c9433a', CREAM = '#f1e8d4', PLANK = '#9a7a56', GOLD = '#d6a64a';
const TH = 0.55, C = Math.cos(TH), S = Math.sin(TH);

function stripes(w, h, n) {
  return canvasTex(256, 64, (c, W, H) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? CREAM : RED; c.fillRect(i * W / n, 0, W / n + 1, H); } });
}

export function boardwalk(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  // local layout: x runs across the screen, z comes toward the camera
  const at = (lx, lz) => [lx * C + lz * S, -lx * S + lz * C];
  const ground = (lx, lz) => { const [x, z] = at(lx, lz); return height(slot.x + x, slot.z + z) - base; };
  const put = (o, lx, lz, ry = 0, dy = 0) => { const [x, z] = at(lx, lz); o.position.set(x, ground(lx, lz) + dy, z); o.rotation.y = TH + ry; g.add(o); return o; };
  const plank = mat(PLANK, { roughness: 0.9 }), post = mat('#6b5238');

  // ---- the boardwalk: a raised deck along the back with a rail and bunting ----
  const deck = new THREE.Group();
  const DL = 5.6, DW = 0.9, DH = 0.14;
  deck.add(mesh(new THREE.BoxGeometry(DL, 0.05, DW), plank, 0, DH, 0));
  for (let k = 0; k < 28; k++) deck.add(mesh(new THREE.BoxGeometry(0.006, 0.052, DW), mat('#7a5e40'), -DL / 2 + 0.1 + k * 0.2, DH + 0.001, 0));
  for (let k = 0; k <= 7; k++) {
    const x = -DL / 2 + k * DL / 7;
    deck.add(beam([x, 0, DW / 2 - 0.04], [x, DH, DW / 2 - 0.04], 0.03, post, 5));
    deck.add(beam([x, 0, -DW / 2 + 0.04], [x, DH + 0.34, -DW / 2 + 0.04], 0.025, post, 5));
  }
  deck.add(mesh(new THREE.BoxGeometry(DL, 0.03, 0.05), post, 0, DH + 0.34, -DW / 2 + 0.04));
  // bunting: a sagging line of pennants along the rail
  const flags = [RED, '#e0b13e', '#2f6fa8'];
  const pennant = new THREE.ConeGeometry(0.045, 0.1, 3); pennant.rotateZ(Math.PI);
  for (let k = 0; k < 26; k++) {
    const x = -DL / 2 + 0.15 + k * 0.205, sag = 0.06 * Math.sin(((x + DL / 2) % (DL / 7)) / (DL / 7) * Math.PI);
    deck.add(mesh(pennant, mat(flags[k % 3], { roughness: 0.8 }), x, DH + 0.52 - sag, -DW / 2 + 0.04));
  }
  for (let k = 0; k <= 7; k++) deck.add(beam([-DL / 2 + k * DL / 7, DH + 0.34, -DW / 2 + 0.04], [-DL / 2 + k * DL / 7, DH + 0.6, -DW / 2 + 0.04], 0.012, post, 4));
  put(deck, 0, -1.25);

  // ---- the booth: striped walls and awning, a bulb marquee, the odds board ----
  const booth = new THREE.Group();
  const stripeMat = mat('#ffffff', { map: stripes(256, 64, 10), roughness: 0.8 });
  booth.add(mesh(new THREE.BoxGeometry(1.1, 0.55, 0.6), stripeMat, 0, 0.275, -0.05));
  booth.add(mesh(new THREE.BoxGeometry(1.14, 0.06, 0.32), mat('#8a6a48'), 0, 0.3, 0.38));
  const awn = mesh(new THREE.BoxGeometry(1.24, 0.03, 0.42), stripeMat, 0, 0.68, 0.36); awn.rotation.x = 0.35; booth.add(awn);
  for (const x of [-0.56, 0.56]) booth.add(beam([x, 0, 0.5], [x, 0.62, 0.5], 0.018, mat(CREAM), 5));
  booth.add(mesh(new THREE.BoxGeometry(1.1, 0.06, 0.62), mat(CREAM), 0, 0.58, -0.05));
  // marquee: a dark sign with bulbs around its edge, raised on the roof
  booth.add(mesh(new THREE.BoxGeometry(0.86, 0.24, 0.05), mat('#2b2b2b'), 0, 0.82, 0.08));
  const bulbs = [];
  for (let k = 0; k < 11; k++) for (const y of [0.72, 0.92]) { const b = mesh(new THREE.SphereGeometry(0.018, 6, 5), glow('#ffd36a', 3), -0.38 + k * 0.076, y, 0.11); b.userData.live = true; booth.add(b); bulbs.push(b); }
  for (const x of [-0.42, 0.42]) for (const y of [0.78, 0.86]) { const b = mesh(new THREE.SphereGeometry(0.018, 6, 5), glow('#ffd36a', 3), x, y, 0.11); booth.add(b); }
  const sign = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#2b2b2b'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe9b0'; c.font = `800 46px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ODDS', w / 2, h / 2 + 2); });
  booth.add(mesh(new THREE.PlaneGeometry(0.64, 0.14), new THREE.MeshBasicMaterial({ map: sign }), 0, 0.82, 0.106));
  // the chalk board: plain lines, no team names
  const chalk = canvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#26302c'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#8a6a48'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = '#efe9da'; c.font = `700 34px ${DISPLAY}`; c.textBaseline = 'middle';
    [['HOME', '−3.5'], ['O/U', '47.5'], ['EXACT', '+900']].forEach(([a, b], i) => { c.textAlign = 'left'; c.fillText(a, 22, 44 + i * 52); c.textAlign = 'right'; c.fillText(b, w - 22, 44 + i * 52); });
  });
  const board = new THREE.Group();
  board.add(mesh(new THREE.PlaneGeometry(0.44, 0.33), mat('#ffffff', { map: chalk, roughness: 0.95 }), 0, 0, 0));
  board.position.set(-0.28, 0.38, 0.252); booth.add(board);
  const clerk = person('#2b3445', { h: 0.36, seed: 5 }); clerk.position.set(0.25, 0.0, 0.12); booth.add(clerk);
  put(booth, -0.4, -1.35, 0, 0.165);

  // ---- chip towers on a little table ----
  const chips = new THREE.Group();
  chips.add(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18), mat('#2f6b45', { roughness: 0.9 }), 0, 0.28, 0));
  chips.add(beam([0, 0, 0], [0, 0.27, 0], 0.03, post, 6));
  [[RED, 9, -0.1, -0.05], ['#2f6fa8', 12, 0.02, 0.08], ['#e0b13e', 7, 0.11, -0.06], ['#f4efe3', 5, -0.04, 0.12]].forEach(([c, n, x, z]) => {
    for (let k = 0; k < n; k++) chips.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 14), mat(c, { roughness: 0.5 }), x, 0.302 + k * 0.016, z));
  });
  put(chips, 0.95, -0.35);

  // ---- five friends at a picnic table ----
  const pic = new THREE.Group();
  pic.add(mesh(new THREE.BoxGeometry(0.9, 0.04, 0.36), plank, 0, 0.24, 0));
  for (const z of [-0.32, 0.32]) pic.add(mesh(new THREE.BoxGeometry(0.9, 0.035, 0.12), plank, 0, 0.13, z));
  for (const x of [-0.36, 0.36]) for (const s of [-1, 1]) pic.add(beam([x, 0, s * 0.38], [x, 0.24, 0], 0.016, plank, 4));
  [[-0.24, -0.32, '#c9433a', 1], [0.12, -0.32, '#3f6fb5', 2], [-0.06, 0.32, '#e0b13e', 3], [0.3, 0.32, '#5aa06a', 4]].forEach(([x, z, c, sd]) => { const o = person(c, { h: 0.34, seed: sd, pose: 1 }); o.position.set(x, 0.04, z); pic.add(o); });
  const stand = person('#7a4fa0', { h: 0.36, seed: 6 }); stand.position.set(0.58, 0, 0); pic.add(stand);
  for (const [x, z, c] of [[-0.2, 0.05, '#f4efe3'], [0.1, -0.06, '#c9433a'], [0.26, 0.08, '#f4efe3']]) pic.add(mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.05, 8), mat(c), x, 0.285, z));
  put(pic, -1.55, 0.55, 0.15);

  // ---- the tailgate: pickup, pop-up canopy, grill with smoke ----
  const truck = new THREE.Group();
  const paint = mat('#3f6f8a', { roughness: 0.45, metalness: 0.3 });
  truck.add(mesh(new THREE.BoxGeometry(1.1, 0.16, 0.5), paint, 0, 0.17, 0));
  truck.add(mesh(new THREE.BoxGeometry(0.42, 0.2, 0.48), paint, 0.26, 0.35, 0));
  truck.add(mesh(new THREE.BoxGeometry(0.02, 0.14, 0.4), mat('#9fc3d8', { roughness: 0.1, metalness: 0.5 }), 0.06, 0.36, 0));
  for (const z of [-0.24, 0.24]) truck.add(mesh(new THREE.BoxGeometry(0.62, 0.1, 0.03), paint, -0.24, 0.3, z));
  const gate = mesh(new THREE.BoxGeometry(0.03, 0.1, 0.46), paint, -0.6, 0.24, 0); gate.rotation.z = -1.45; gate.position.set(-0.62, 0.22, 0); truck.add(gate);
  for (const [x, z] of [[-0.32, -0.25], [-0.32, 0.25], [0.32, -0.25], [0.32, 0.25]]) { const w = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 12), mat('#1f2226'), x, 0.09, z); w.rotation.x = Math.PI / 2; truck.add(w); }
  for (const z of [-0.16, 0.16]) truck.add(mesh(new THREE.SphereGeometry(0.025, 6, 5), glow('#fff1cf', 2.5), 0.56, 0.2, z));
  truck.add(mesh(new THREE.BoxGeometry(0.18, 0.12, 0.14), mat('#2f6fa8'), -0.38, 0.31, 0.06));
  put(truck, 1.75, 0.75, 0.1);
  const tent = new THREE.Group();
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tent.add(beam([x * 0.36, 0, z * 0.36], [x * 0.36, 0.62, z * 0.36], 0.012, mat('#d9d2c4'), 4));
  const roof = mesh(new THREE.ConeGeometry(0.56, 0.18, 4), mat(CREAM, { roughness: 0.8 }), 0, 0.71, 0); roof.rotation.y = Math.PI / 4; tent.add(roof);
  const grill = new THREE.Group();
  grill.add(mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#1f2226'), 0, 0.28, 0).rotateX(Math.PI));
  for (let i = 0; i < 3; i++) { const a = i * 2.09; grill.add(beam([Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08], [0, 0.22, 0], 0.008, mat('#1f2226'), 4)); }
  grill.add(mesh(new THREE.CircleGeometry(0.09, 12), glow('#ff7a3c', 1.6), 0, 0.285, 0).rotateX(-Math.PI / 2));
  grill.position.set(0.1, 0, -0.05); tent.add(grill);
  const cook = person('#e07a2f', { h: 0.36, seed: 9 }); cook.position.set(-0.16, 0, 0.08); tent.add(cook);
  const smoke = [];
  for (let i = 0; i < 4; i++) { const p = mesh(new THREE.SphereGeometry(0.05, 6, 5), mat('#c9c3b8', { transparent: true, opacity: 0.35, depthWrite: false }), 0.1, 0.4, -0.05); p.userData.live = p.userData.noCast = true; tent.add(p); smoke.push(p); }
  put(tent, 0.65, 0.95);

  // ---- a goalpost on the sand ----
  const goal = new THREE.Group();
  const yellow = mat('#e8c23a', { roughness: 0.5 });
  goal.add(beam([0, 0, 0], [0, 0.4, 0], 0.025, yellow, 6));
  goal.add(beam([0, 0.4, -0.36], [0, 0.4, 0.36], 0.02, yellow, 6));
  for (const z of [-0.36, 0.36]) goal.add(beam([0, 0.4, z], [0, 1.15, z], 0.016, yellow, 6));
  put(goal, -2.55, 1.85, 0);

  // ---- the giant coin, mid-flip over a pedestal ----
  const ped = new THREE.Group();
  ped.add(mesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), mat('#b9b1a2', { roughness: 0.9 }), 0, 0.05, 0));
  ped.add(mesh(new THREE.BoxGeometry(0.3, 0.08, 0.3), mat('#cfc8b8', { roughness: 0.85 }), 0, 0.14, 0));
  const face = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d6a64a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a07a2a'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, h / 2, 50, 0, 7); c.stroke(); c.fillStyle = '#a07a2a'; c.beginPath(); c.moveTo(64, 30); for (let i = 1; i < 10; i++) { const r = i % 2 ? 14 : 32, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.fill(); });
  const faceMat = mat('#ffffff', { map: face, metalness: 0.2, roughness: 0.45, emissive: '#8a6418', emissiveIntensity: 0.9 });
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 28), [mat(GOLD, { metalness: 0.2, roughness: 0.45 }), faceMat, faceMat]);
  coin.userData.live = true; coin.castShadow = true;
  ped.add(coin);
  put(ped, 0.15, 1.75);

  // ---- beach things on the open sand ----
  const beach = new THREE.Group();
  for (const [x, c] of [[-0.25, '#2f6fa8'], [0.25, '#e0b13e']]) {
    const ch = new THREE.Group();
    ch.add(mesh(new THREE.BoxGeometry(0.2, 0.02, 0.22), mat(c), 0, 0.08, 0));
    const back = mesh(new THREE.BoxGeometry(0.2, 0.22, 0.02), mat(c), 0, 0.17, -0.12); back.rotation.x = -0.4; ch.add(back);
    for (const sx of [-0.09, 0.09]) ch.add(beam([sx, 0, 0.1], [sx, 0.08, -0.08], 0.008, mat('#d9d2c4'), 4));
    ch.position.x = x; beach.add(ch);
  }
  beach.add(mesh(new THREE.BoxGeometry(0.2, 0.13, 0.13), mat('#c9433a'), 0, 0.065, 0.05));
  beach.add(mesh(new THREE.BoxGeometry(0.21, 0.025, 0.14), mat(CREAM), 0, 0.14, 0.05));
  put(beach, 1.6, 2.3, -0.3);
  const ball = mesh(new THREE.SphereGeometry(0.06, 10, 8), mat('#7a3f22', { roughness: 0.7 }), 0, 0.045, 0); ball.scale.set(1, 0.65, 0.65); put(ball, -2.15, 2.25, 0.6);
  for (let k = 0; k < 4; k++) { const st = mesh(new THREE.BoxGeometry(0.5, 0.008, 0.03), mat('#f4efe3'), 0, 0.006, 0); st.userData.noCast = true; put(st, -1.9 + k * 0.4, 2.6, Math.PI / 2); }

  // ---- warm pools, the pier off the end of the boardwalk ----
  const p1 = pool(1.6, '#ffc77a', 0.5); put(p1, -0.4, -0.7, 0, 0.06);
  const p2 = pool(1.2, '#ffb066', 0.4); put(p2, 0.8, 0.9, 0, 0.06);
  const [qx, qz] = at(4.9, -1.0);
  const dock = pier(slot.x + qx, slot.z + qz, TH + Math.PI / 2, 2.4);

  const update = t => {
    const u = (t % 3.2) / 3.2, air = u < 0.6 ? Math.sin(u / 0.6 * Math.PI) : 0;
    coin.position.y = 0.2 + air * 0.55;
    coin.rotation.x = u < 0.6 ? u / 0.6 * Math.PI * 6 : 0;
    bulbs.forEach((b, i) => b.scale.setScalar(((i >> 1) + Math.floor(t * 4)) % 3 === 0 ? 0.6 : 1));
    smoke.forEach((p, i) => { const k = (t * 0.35 + i / 4) % 1; p.position.set(0.1 + k * 0.12, 0.38 + k * 0.6, -0.05 - k * 0.05); p.scale.setScalar(0.6 + k * 1.4); });
  };
  update(1);

  const [ax, az] = at(0, -0.2);
  return island({
    objects: [g, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.2, slot.z),
    focusPoint: new THREE.Vector3(slot.x + ax, base + 0.4, slot.z + az),
    clear: [{ x: slot.x, z: slot.z, r: 3.8 }, ...[[4, -0.6, 1.6], [1.5, 3.2, 2.0], [-1.6, 3.4, 1.8], [3.4, 2.0, 1.6], [0, 4.0, 1.8]].map(([lx, lz, r]) => { const [x, z] = at(lx, lz); return { x: slot.x + x, z: slot.z + z, r }; })],
    lights: [
      { x: slot.x + at(-0.4, -0.6)[0], y: base + 1.2, z: slot.z + at(-0.4, -0.6)[1], color: '#ffc77a', intensity: 3.5, distance: 5, decay: 1.6 },
      { x: slot.x + at(0.8, 0.9)[0], y: base + 0.9, z: slot.z + at(0.8, 0.9)[1], color: '#ffb066', intensity: 1.8, distance: 3, decay: 1.5 },
    ],
    update,
    view: { off: [5.8, 5.2, 9.6], phone: [2.6, 9.4, 13.6] },
  });
}
