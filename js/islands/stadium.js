// Fantasy Football Playoff By Committee: a lit stadium whose scoreboard plays the
// reveal show, a billboard with the seeding poster, a trophy and a pier.
import { THREE, mat, glow, canvasTex, mesh, roundedRect, ring, lathe, pier, pool, height, island, DISPLAY } from './kit.js';

function fieldTexture() {
  return canvasTex(1200, 640, (g, W, H) => {
    const ez = W / 12;
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#3f8a37' : '#4b9a40'; g.fillRect(ez + i * ez, 0, ez, H); }
    g.fillStyle = '#1e3263'; g.fillRect(0, 0, ez, H);
    g.fillStyle = '#a8322a'; g.fillRect(W - ez, 0, ez, H);
    g.strokeStyle = '#f4f1e8'; g.lineWidth = 6;
    g.strokeRect(3, 3, W - 6, H - 6);
    for (let i = 1; i <= 11; i++) { g.beginPath(); g.moveTo(i * ez, 0); g.lineTo(i * ez, H); g.lineWidth = i === 1 || i === 11 ? 8 : 4; g.stroke(); }
    g.lineWidth = 3;
    for (let i = 1; i < 50; i++) {
      const x = ez + i * (W - 2 * ez) / 50;
      for (const y of [H * 0.06, H * 0.38, H * 0.62, H * 0.94]) { g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x, y + 8); g.stroke(); }
    }
    g.fillStyle = '#f4f1e8';
    g.font = `800 64px ${DISPLAY}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const end = (txt, x, rot) => { g.save(); g.translate(x, H / 2); g.rotate(rot); g.fillText(txt, 0, 4); g.restore(); };
    end('PLAYOFF', ez / 2, -Math.PI / 2);
    end('COMMITTEE', W - ez / 2, Math.PI / 2);
    g.beginPath(); g.arc(W / 2, H / 2, 70, 0, Math.PI * 2); g.fillStyle = '#1b130c'; g.fill();
    g.lineWidth = 8; g.strokeStyle = '#e0ac3f'; g.stroke();
    g.fillStyle = '#e0ac3f'; g.font = `800 58px ${DISPLAY}`; g.fillText('LBL', W / 2, H / 2 + 3);
  });
}

function crowdTexture() {
  return canvasTex(256, 256, g => {
    g.fillStyle = '#2c4277'; g.fillRect(0, 0, 256, 256);
    const cols = ['#e9e2d4', '#b52a21', '#e0ac3f', '#1d2b52', '#f4f1ea', '#c86a3c', '#7d8fc0'];
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(r() * 256, r() * 256, 2.2, 2.2); }
  }, { repeat: [0.6, 0.6] });
}

export function stadium(slot, project) {
  const g = new THREE.Group();
  const base = slot.top;
  g.position.set(slot.x, base, slot.z);
  g.rotation.y = 0.18;

  const FW = 6.2, FH = 3.3;
  const field = mesh(new THREE.PlaneGeometry(FW, FH), mat('#ffffff', { map: fieldTexture(), roughness: 0.95 }), 0, 0.04, 0);
  field.rotation.x = -Math.PI / 2; field.userData.noCast = true;
  g.add(field);
  const apron = mesh(new THREE.ShapeGeometry(roundedRect(FW + 0.7, FH + 0.7, 0.9)), mat('#3d7b33'), 0, 0.025, 0);
  apron.rotation.x = -Math.PI / 2; apron.userData.noCast = true;
  g.add(apron);

  // stepped tiers of stands, seats then a concrete rim
  const crowd = mat('#ffffff', { roughness: 0.85, map: crowdTexture() });
  const tiers = [
    { gap: 0.35, t: 0.55, hgt: 0.32, crowd: true },
    { gap: 0.9, t: 0.55, hgt: 0.62, color: '#d8d1c3' },
    { gap: 1.45, t: 0.6, hgt: 0.95, crowd: true },
    { gap: 2.05, t: 0.22, hgt: 1.12, color: '#bfb7a8' },
  ];
  for (const tr of tiers) {
    const geo = new THREE.ExtrudeGeometry(ring(FW + tr.gap * 2, FH + tr.gap * 2, 1.2 + tr.gap * 0.6, tr.t), { depth: tr.hgt, bevelEnabled: false, curveSegments: 10 });
    geo.rotateX(-Math.PI / 2);
    g.add(new THREE.Mesh(geo, tr.crowd ? crowd : mat(tr.color, { roughness: 0.85 })));
  }

  // goalposts
  const gold = mat('#e7c234', { roughness: 0.45, metalness: 0.3 });
  for (const sx of [-1, 1]) {
    const post = new THREE.Group();
    const up = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32), gold, 0, 0.16, 0);
    const bar = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62), gold, 0, 0.32, 0); bar.rotation.x = Math.PI / 2;
    const l = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5), gold, 0, 0.57, -0.31);
    const r = l.clone(); r.position.z = 0.31;
    post.add(up, bar, l, r); post.position.x = sx * (FW / 2 + 0.05);
    g.add(post);
  }

  // light towers, lit for an evening game
  const steel = mat('#9aa0a6', { metalness: 0.6, roughness: 0.4 });
  const lamp = glow('#fff1cf', 4);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const t = new THREE.Group();
    t.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.4, 6), steel, 0, 1.7, 0));
    t.add(mesh(new THREE.BoxGeometry(0.7, 0.4, 0.08), steel, 0, 3.45, 0));
    t.add(mesh(new THREE.PlaneGeometry(0.62, 0.32), lamp, 0, 3.45, 0.045));
    t.position.set(sx * (FW / 2 + 2.45), 0, sz * (FH / 2 + 2.45));
    t.rotation.y = Math.atan2(-t.position.x, -t.position.z);
    g.add(t);
  }
  const fieldPool = pool(5.2, '#fff0d0', 0.55); fieldPool.position.y = 0.06;
  g.add(fieldPool);

  // scoreboard behind the north stands, facing the bay
  // an old-school scoreboard: bulb digits, quarter and clock, playoff seeds
  const face = canvasTex(576, 324, (c, w, h) => {
    c.fillStyle = '#10161e'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#c9a24a'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#f4efe2'; c.font = `800 40px ${DISPLAY}`;
    c.fillText('HOME', 140, 62); c.fillText('GUEST', 436, 62);
    c.font = `800 28px ${DISPLAY}`; c.fillStyle = '#c9a24a';
    c.fillText('SEED 1', 140, 100); c.fillText('SEED 4', 436, 100);
    c.font = `900 128px ${DISPLAY}`; c.fillStyle = '#ffb547';
    c.fillText('24', 140, 190); c.fillText('21', 436, 190);
    c.fillStyle = '#1d2733'; c.fillRect(238, 130, 100, 120);
    c.fillStyle = '#f4efe2'; c.font = `800 26px ${DISPLAY}`; c.fillText('QTR', 288, 150);
    c.fillStyle = '#ff6a4a'; c.font = `900 70px ${DISPLAY}`; c.fillText('4', 288, 205);
    c.fillStyle = '#ffb547'; c.font = `900 46px ${DISPLAY}`; c.fillText('0:42', 288, 282);
    c.fillStyle = '#f4efe2'; c.font = `800 26px ${DISPLAY}`; c.fillText('PLAYOFFS', 140, 282); c.fillText('SEMIFINAL', 436, 282);
  });
  const screenMat = new THREE.MeshBasicMaterial({ map: face });
  screenMat.color.setScalar(1.1);
  const sb = new THREE.Group();
  sb.add(mesh(new THREE.BoxGeometry(3.1, 1.85, 0.16), mat('#1d2733', { roughness: 0.6 })));
  sb.add(mesh(new THREE.PlaneGeometry(2.88, 1.62), screenMat, 0, 0, 0.085));
  for (const x of [-1.1, 1.1]) sb.add(mesh(new THREE.BoxGeometry(0.14, 2.2, 0.14), steel, x, -1.6, -0.02));
  sb.position.set(0, 3.05, -(FH / 2 + 2.6));
  g.add(sb);

  // billboard with the seeding poster on the west beach
  const bbX = slot.x - 7.2, bbZ = slot.z + 3.4;
  const bb = new THREE.Group();
  // a hand-painted playoff bracket: six teams, two byes, one champion
  const bracket = canvasTex(460, 344, (c, w, h) => {
    c.fillStyle = '#f2ead6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d2733'; c.fillRect(0, 0, w, 58);
    c.fillStyle = '#f2ead6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 34px ${DISPLAY}`;
    c.fillText('THE BRACKET', w / 2, 31);
    c.strokeStyle = '#1d2733'; c.lineWidth = 4;
    const slot = (x, y, txt, hot) => { c.fillStyle = hot ? '#c9433a' : '#ffffff'; c.fillRect(x, y - 15, 92, 30); c.strokeRect(x, y - 15, 92, 30); c.fillStyle = hot ? '#fff' : '#1d2733'; c.font = `800 20px ${DISPLAY}`; c.fillText(txt, x + 46, y + 1); };
    const join = (x, y1, y2, x2) => { c.beginPath(); c.moveTo(x, y1); c.lineTo(x + 18, y1); c.lineTo(x + 18, y2); c.lineTo(x, y2); c.moveTo(x + 18, (y1 + y2) / 2); c.lineTo(x2, (y1 + y2) / 2); c.stroke(); };
    const L = [[100, 'SEED 3'], [150, 'SEED 6'], [250, 'SEED 4'], [300, 'SEED 5']];
    L.forEach(([y, t]) => slot(16, y, t));
    join(108, 100, 150, 166); join(108, 250, 300, 166);
    slot(166, 90, 'SEED 1'); slot(166, 140, 'WINNER'); slot(166, 230, 'SEED 2'); slot(166, 280, 'WINNER');
    join(258, 90, 140, 300); join(258, 230, 280, 300);
    c.beginPath(); c.moveTo(300, 115); c.lineTo(318, 115); c.lineTo(318, 255); c.lineTo(300, 255); c.moveTo(318, 185); c.lineTo(346, 185); c.stroke();
    slot(346, 185, 'CHAMP', true);
  });
  const board = mesh(new THREE.PlaneGeometry(2.3, 1.72), new THREE.MeshBasicMaterial({ map: bracket }));
  board.material.color.setScalar(0.8);
  bb.add(mesh(new THREE.BoxGeometry(2.42, 1.84, 0.08), mat('#2a2119'), 0, 0, -0.05), board);
  for (const x of [-0.8, 0.8]) bb.add(mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), mat('#5a4630'), x, -1.4, -0.05));
  bb.position.set(bbX, height(bbX, bbZ) + 2.0, bbZ);
  bb.rotation.y = 0.55;

  // trophy at the south gate
  const cup = new THREE.Group();
  cup.add(new THREE.Mesh(lathe([[0, 0], [0.32, 0], [0.32, 0.12], [0.12, 0.2], [0.07, 0.45], [0.09, 0.55], [0.28, 0.72], [0.33, 1.05], [0.3, 1.08], [0.1, 0.78], [0, 0.76]]), mat('#e0b13e', { metalness: 0.9, roughness: 0.28 })));
  cup.add(mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), mat('#3b3029'), 0, -0.17, 0));
  cup.position.set(0.4, 0.35, FH / 2 + 3.25);
  cup.scale.setScalar(0.95);
  g.add(cup);

  const dock = pier(slot.x + 3.6, slot.z + 9.4, 0, 3.6);

  return island({
    objects: [g, bb, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.6, slot.z - 0.5),
    focusPoint: new THREE.Vector3(slot.x - 1.2, base + 0.6, slot.z + 0.4),
    clear: [{ x: slot.x, z: slot.z, r: 6.4 }, { x: bbX, z: bbZ, r: 1.8 }],
    lights: [
      { x: slot.x, y: base + 3.6, z: slot.z, color: '#ffe7c0', intensity: 9, distance: 11, decay: 1.6 },
      { x: bbX + 0.9, y: height(bbX, bbZ) + 3.2, z: bbZ + 0.9, color: '#ffd9a0', intensity: 2.2, distance: 4, decay: 1.5 },
    ],
  });
}
