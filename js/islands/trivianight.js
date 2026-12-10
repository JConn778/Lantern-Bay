// Trivi-YA!: trivia night. A living room built on a stage: a couch facing a
// question board, two team podiums with buzzers and flip scores, the host at a
// lectern turning cards, a difficulty fader, an hourglass and a floor lamp.
import { THREE, mat, glow, mesh, beam, canvasTex, person, lathe, pier, pool, height, island, shoreAt, DISPLAY } from './kit.js';

const TEAL = '#1f8a8a', CORAL = '#e8603c', YELLOW = '#f2c230', INK = '#1b2230', CREAM = '#f1e8d4', WOOD = '#8a6a48';
const TH = 0.55, C = Math.cos(TH), S = Math.sin(TH);

export function trivianight(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const at = (lx, lz) => [lx * C + lz * S, -lx * S + lz * C];
  const ground = (lx, lz) => { const [x, z] = at(lx, lz); return height(slot.x + x, slot.z + z) - base; };
  const put = (o, lx, lz, ry = 0, dy = 0) => { const [x, z] = at(lx, lz); o.position.set(x, ground(lx, lz) + dy, z); o.rotation.y = TH + ry; g.add(o); return o; };
  const wood = mat(WOOD, { roughness: 0.85 }), iron = mat('#26232e', { roughness: 0.6 });

  // everything stands on the stage, so build it as one set
  const set = new THREE.Group();
  const SW = 4.4, SD = 3.0, SH = 0.2;
  set.add(mesh(new THREE.BoxGeometry(SW, SH, SD), mat('#6b4a34', { roughness: 0.8 }), 0, SH / 2, 0));
  set.add(mesh(new THREE.BoxGeometry(SW + 0.06, 0.04, SD + 0.06), mat('#3a2a20'), 0, SH - 0.01, 0));
  for (let k = 0; k < 15; k++) set.add(mesh(new THREE.SphereGeometry(0.022, 6, 5), glow('#ffd28a', 2.6), -SW / 2 + 0.15 + k * (SW - 0.3) / 14, SH * 0.55, SD / 2 + 0.012));
  const Y = SH + 0.01;
  // the rug
  const rugTex = canvasTex(256, 160, (c, w, h) => {
    c.fillStyle = TEAL; c.fillRect(0, 0, w, h);
    c.strokeStyle = CREAM; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24);
    c.strokeStyle = YELLOW; c.lineWidth = 3; c.strokeRect(24, 24, w - 48, h - 48);
    c.fillStyle = CORAL; for (let i = 0; i < 5; i++) { c.beginPath(); const x = 52 + i * 38; c.moveTo(x, 58); c.lineTo(x + 16, 80); c.lineTo(x, 102); c.lineTo(x - 16, 80); c.closePath(); c.fill(); }
  });
  const rug = mesh(new THREE.PlaneGeometry(2.3, 1.4), mat('#ffffff', { map: rugTex, roughness: 0.95 }), 0, Y + 0.004, 0.25); rug.rotation.x = -Math.PI / 2; rug.userData.noCast = true; set.add(rug);

  // ---- the back wall: two flats of wallpaper, the question board between them ----
  const paper = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#d9c7a0'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9b488'; for (let i = 0; i < 4; i++) c.fillRect(i * 32 + 12, 0, 8, h); }, { repeat: [3, 1] });
  for (const sx of [-1.45, 1.45]) {
    set.add(mesh(new THREE.BoxGeometry(1.35, 1.5, 0.06), mat('#ffffff', { map: paper, roughness: 0.9 }), sx, Y + 0.75, -SD / 2 + 0.1));
    set.add(beam([sx, Y, -SD / 2 + 0.06], [sx - 0.3 * Math.sign(sx), Y, -SD / 2 - 0.3], 0.02, wood, 4));
  }
  // a framed picture and a shelf of books on the flats
  set.add(mesh(new THREE.BoxGeometry(0.44, 0.34, 0.03), mat('#3a2a20'), -1.5, Y + 1.0, -SD / 2 + 0.145));
  set.add(mesh(new THREE.PlaneGeometry(0.36, 0.26), mat(CORAL, { roughness: 0.8 }), -1.5, Y + 1.0, -SD / 2 + 0.162));
  set.add(mesh(new THREE.CircleGeometry(0.07, 16), mat(YELLOW, { roughness: 0.8 }), -1.44, Y + 1.03, -SD / 2 + 0.164));
  set.add(mesh(new THREE.BoxGeometry(0.7, 0.03, 0.14), wood, 1.45, Y + 0.95, -SD / 2 + 0.2));
  [TEAL, CORAL, CREAM, YELLOW, '#5d7f8f', CORAL, TEAL].forEach((col, k) => set.add(mesh(new THREE.BoxGeometry(0.055, 0.17 + (k % 3) * 0.025, 0.11), mat(col, { roughness: 0.7 }), 1.2 + k * 0.065, Y + 1.05 + (k % 3) * 0.012, -SD / 2 + 0.2)));
  // the board: categories across the top, point values below, one cell lit
  const cells = [];
  const boardTex = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = INK; c.fillRect(0, 0, w, h);
    const cw = w / 4, ch = h / 5;
    for (let col = 0; col < 4; col++) for (let row = 0; row < 5; row++) {
      const x = col * cw + 6, y = row * ch + 6;
      c.fillStyle = row === 0 ? TEAL : '#2a3344'; c.beginPath(); c.roundRect(x, y, cw - 12, ch - 12, 8); c.fill();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (row === 0) { c.fillStyle = CREAM; c.font = `800 26px ${DISPLAY}`; c.fillText(['MOVIES', 'SPACE', 'FOOD', 'HISTORY'][col], x + cw / 2 - 6, y + ch / 2 - 4); }
      else { c.fillStyle = CREAM; c.font = `800 38px ${DISPLAY}`; c.fillText(String(row * 100), x + cw / 2 - 6, y + ch / 2 - 3); }
    }
  });
  const BW = 1.5, BH = 0.94, BY = Y + 0.95, BZ = -SD / 2 + 0.16;
  set.add(mesh(new THREE.BoxGeometry(BW + 0.12, BH + 0.12, 0.08), mat('#3a2a20', { roughness: 0.6 }), 0, BY, BZ - 0.05));
  set.add(mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: boardTex }), 0, BY, BZ));
  for (const sx of [-0.6, 0.6]) set.add(beam([sx, Y, BZ - 0.06], [sx, BY - BH / 2, BZ - 0.06], 0.03, wood, 5));
  // the cell being asked glows
  const hot = mesh(new THREE.PlaneGeometry(BW / 4 - 0.05, BH / 5 - 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(YELLOW).multiplyScalar(1.6), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, BZ + 0.004);
  hot.userData.live = hot.userData.noCast = true; set.add(hot);
  for (let col = 0; col < 4; col++) for (let row = 1; row < 5; row++) cells.push([-BW / 2 + (col + 0.5) * BW / 4, BY + BH / 2 - (row + 0.5) * BH / 5]);

  // ---- the couch, its back to us, three friends leaning in ----
  const couch = new THREE.Group();
  const fabric = mat(CORAL, { roughness: 0.9 });
  couch.add(mesh(new THREE.BoxGeometry(1.3, 0.16, 0.46), fabric, 0, 0.14, 0));
  couch.add(mesh(new THREE.BoxGeometry(1.3, 0.34, 0.12), fabric, 0, 0.3, -0.2));
  for (const sx of [-0.7, 0.7]) couch.add(mesh(new THREE.BoxGeometry(0.12, 0.26, 0.5), fabric, sx, 0.2, 0));
  for (const [sx, col] of [[-0.4, YELLOW], [0.42, TEAL]]) couch.add(mesh(new THREE.BoxGeometry(0.2, 0.18, 0.08), mat(col, { roughness: 0.9 }), sx, 0.31, -0.1));
  [['#2f6fa8', -0.38], [CREAM, 0.02], ['#7a5a9a', 0.4]].forEach(([col, x], i) => { const p = person(col, { h: 0.36, seed: 20 + i, pose: 1 }); p.position.set(x, 0.14, 0.08); couch.add(p); });
  couch.position.set(0, Y, 0.75); couch.rotation.y = Math.PI; set.add(couch);
  // coffee table with snacks
  const tbl = new THREE.Group();
  tbl.add(mesh(new THREE.BoxGeometry(0.62, 0.03, 0.32), wood, 0, 0.16, 0));
  for (const [x, z] of [[-0.27, -0.12], [0.27, -0.12], [-0.27, 0.12], [0.27, 0.12]]) tbl.add(beam([x, 0, z], [x, 0.16, z], 0.014, wood, 4));
  tbl.add(mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.05, 12), mat(CREAM), -0.14, 0.2, 0));
  tbl.add(mesh(new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(YELLOW, { roughness: 0.9 }), -0.14, 0.215, 0));
  for (const x of [0.1, 0.2]) tbl.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 8), mat(x > 0.15 ? TEAL : CORAL), x, 0.21, 0.04));
  tbl.position.set(0, Y, 0.15); set.add(tbl);

  // ---- two team podiums: a buzzer on top, a two-card score on the front ----
  const digitMats = (col) => Array.from({ length: 10 }, (_, n) => new THREE.MeshBasicMaterial({ map: canvasTex(64, 96, (c, w, h) => { c.fillStyle = '#12161f'; c.fillRect(0, 0, w, h); c.fillStyle = col; c.font = `800 84px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), w / 2, h / 2 + 6); c.fillStyle = '#0a0c11'; c.fillRect(0, h / 2 - 1, w, 2); }) }));
  const teams = [[-1.55, TEAL, 0.5], [1.55, CORAL, -0.5]].map(([x, col, ry], ti) => {
    const pod = new THREE.Group();
    pod.add(mesh(new THREE.BoxGeometry(0.5, 0.5, 0.3), mat(col, { roughness: 0.6 }), 0, 0.25, 0));
    pod.add(mesh(new THREE.BoxGeometry(0.56, 0.04, 0.36), mat(CREAM), 0, 0.52, 0));
    pod.add(mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.03, 14), iron, 0, 0.555, 0));
    const dome = mesh(new THREE.SphereGeometry(0.06, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7a1d16' }), 0, 0.57, 0); dome.userData.live = true; pod.add(dome);
    const mats = digitMats(col === TEAL ? '#7fe0d8' : '#ffb39c');
    const digits = [-0.085, 0.085].map(dx => { const d = mesh(new THREE.PlaneGeometry(0.15, 0.22), mats[0], dx, 0.27, 0.152); d.userData.live = true; pod.add(d); return d; });
    pod.add(mesh(new THREE.BoxGeometry(0.38, 0.28, 0.01), iron, 0, 0.27, 0.146));
    const players = [-0.42, 0.42].map((dx, k) => { const p = person([col, CREAM][k], { h: 0.36, seed: 40 + ti * 3 + k }); p.position.set(dx, 0, -0.04); pod.add(p); return p; });
    pod.position.set(x, Y, -0.35); pod.rotation.y = ry; set.add(pod);
    return { dome, digits, mats, score: ti ? 4 : 5, players };
  });

  // ---- the host at a lectern, turning over the next card ----
  const lect = new THREE.Group();
  lect.add(mesh(new THREE.BoxGeometry(0.34, 0.52, 0.24), mat(YELLOW, { roughness: 0.6 }), 0, 0.26, 0));
  const top = mesh(new THREE.BoxGeometry(0.4, 0.03, 0.3), wood, 0, 0.54, 0.02); top.rotation.x = 0.25; lect.add(top);
  for (let k = 0; k < 5; k++) lect.add(mesh(new THREE.BoxGeometry(0.12, 0.004, 0.16), mat(k % 2 ? CREAM : '#e7dcc4'), -0.1, 0.565 + k * 0.004, 0));
  const card = new THREE.Group(); card.userData.live = true;
  const cardFace = mesh(new THREE.BoxGeometry(0.12, 0.004, 0.16), [mat(CREAM), mat(CREAM), mat(TEAL), mat(CREAM), mat(CREAM), mat(CREAM)], 0.06, 0, 0); cardFace.castShadow = true; card.add(cardFace);
  card.position.set(-0.04, 0.59, 0); lect.add(card);
  const host = person(INK, { h: 0.4, seed: 9 }); host.position.set(0, 0, -0.26); lect.add(host);
  lect.position.set(0.95, Y, -0.85); lect.rotation.y = -0.35; set.add(lect);

  // ---- the difficulty fader: a console with one big slider, 0.1 to 10 ----
  const faderTex = canvasTex(96, 256, (c, w, h) => {
    c.fillStyle = '#12161f'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#39445a'; c.fillRect(w / 2 - 4, 26, 8, h - 52);
    c.fillStyle = '#9aa3b5'; c.font = `700 20px ${DISPLAY}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    [['10', 30], ['5', 128], ['0.1', h - 30]].forEach(([t, y]) => { c.fillRect(w / 2 + 10, y - 1, 10, 2); c.fillText(t, w / 2 + 24, y + 1); });
    for (let k = 0; k <= 10; k++) c.fillRect(w / 2 - 20, 30 + k * (h - 60) / 10 - 1, 8, 2);
  });
  const fader = new THREE.Group();
  fader.add(mesh(new THREE.BoxGeometry(0.34, 0.44, 0.26), iron, 0, 0.22, 0));
  const panel = new THREE.Group(); panel.position.set(0, 0.46, 0.02); panel.rotation.x = -1.0;
  panel.add(mesh(new THREE.BoxGeometry(0.34, 0.6, 0.03), iron, 0, 0.18, 0));
  panel.add(mesh(new THREE.PlaneGeometry(0.22, 0.56), new THREE.MeshBasicMaterial({ map: faderTex }), 0, 0.18, 0.017));
  const knob = mesh(new THREE.BoxGeometry(0.12, 0.045, 0.05), mat(CORAL, { roughness: 0.4, emissive: CORAL, emissiveIntensity: 0.5 }), 0, 0.18, 0.04); knob.userData.live = true; knob.castShadow = true; panel.add(knob);
  fader.add(panel);
  fader.position.set(-0.95, Y, -0.8); fader.rotation.y = 0.3; set.add(fader);

  // ---- the hourglass on a side table, and the floor lamp ----
  const side = new THREE.Group();
  side.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 16), wood, 0, 0.3, 0));
  side.add(beam([0, 0, 0], [0, 0.3, 0], 0.02, wood, 6));
  const glass = new THREE.Group(); glass.userData.live = true; glass.position.y = 0.48;
  const bulb = lathe([[0.012, 0], [0.07, 0.07], [0.075, 0.13], [0.07, 0.15]], 16);
  const gm = new THREE.MeshStandardMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.35, roughness: 0.1 });
  const g1 = new THREE.Mesh(bulb, gm), g2 = new THREE.Mesh(bulb, gm); g2.rotation.x = Math.PI; g1.userData.noCast = g2.userData.noCast = true; glass.add(g1, g2);
  const sandTop = mesh(new THREE.ConeGeometry(0.06, 0.08, 12), mat(YELLOW, { roughness: 0.9 }), 0, 0.06, 0); sandTop.rotation.x = Math.PI; sandTop.geometry.translate(0, -0.04, 0);
  const sandBot = mesh(new THREE.ConeGeometry(0.065, 0.09, 12), mat(YELLOW, { roughness: 0.9 }), 0, -0.15, 0); sandBot.geometry.translate(0, 0.045, 0);
  glass.add(sandTop, sandBot);
  for (const y of [-0.16, 0.16]) glass.add(mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 14), wood, 0, y, 0));
  for (let k = 0; k < 3; k++) { const a = k * 2.094; glass.add(beam([Math.cos(a) * 0.075, -0.16, Math.sin(a) * 0.075], [Math.cos(a) * 0.075, 0.16, Math.sin(a) * 0.075], 0.006, wood, 4)); }
  side.add(glass);
  side.position.set(-1.0, Y, 0.85); set.add(side);
  const lamp = new THREE.Group();
  lamp.add(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.02, 12), iron, 0, 0.01, 0));
  lamp.add(beam([0, 0, 0], [0, 0.85, 0], 0.012, iron, 5));
  lamp.add(mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.2, 14, 1, true), mat('#f6e2b0', { roughness: 0.8, emissive: '#ffcf8a', emissiveIntensity: 1.4, side: THREE.DoubleSide }), 0, 0.92, 0));
  lamp.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), glow('#ffd28a', 3), 0, 0.9, 0));
  lamp.position.set(1.15, Y, 0.85); set.add(lamp);
  // an armchair by the lamp for the scorekeeper
  const chair = new THREE.Group();
  chair.add(mesh(new THREE.BoxGeometry(0.4, 0.16, 0.4), mat(TEAL, { roughness: 0.9 }), 0, 0.13, 0));
  chair.add(mesh(new THREE.BoxGeometry(0.4, 0.3, 0.1), mat(TEAL, { roughness: 0.9 }), 0, 0.3, -0.17));
  const keeper = person(YELLOW, { h: 0.34, seed: 31, pose: 1 }); keeper.position.set(0, 0.13, 0.04); chair.add(keeper);
  chair.position.set(1.65, Y, 0.75); chair.rotation.y = Math.PI + 0.6; set.add(chair);

  // steps up at the pier side
  for (let k = 0; k < 2; k++) set.add(mesh(new THREE.BoxGeometry(0.2, (k + 1) * SH / 3, 0.6), mat('#3a2a20'), SW / 2 + 0.3 - k * 0.2, (k + 1) * SH / 6, 0.4));
  put(set, 0, -0.1);

  // a small audience on the grass in front
  [[-1.3, 2.35, TEAL], [-0.6, 2.6, CREAM], [0.3, 2.45, CORAL], [1.1, 2.65, YELLOW], [1.8, 2.3, '#7a5a9a']].forEach(([lx, lz, col], i) => {
    const ch = new THREE.Group();
    ch.add(mesh(new THREE.BoxGeometry(0.18, 0.02, 0.18), wood, 0, 0.13, 0));
    ch.add(mesh(new THREE.BoxGeometry(0.18, 0.2, 0.02), wood, 0, 0.23, 0.09));
    for (const [x, z] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) ch.add(beam([x, 0, z], [x, 0.13, z], 0.008, wood, 4));
    const p = person(col, { h: 0.34, seed: 60 + i, pose: 1 }); p.position.y = 0.04; p.rotation.y = Math.PI; ch.add(p);
    put(ch, lx, lz, 0);
  });

  put(pool(2.1, '#ffd9a0', 0.42), 0, 0.2, 0, SH + 0.03);
  put(pool(1.1, '#ffcf8a', 0.5), 1.15, 0.7, 0, SH + 0.035);
  const d = shoreAt(slot, C, -S);
  const dock = pier(slot.x + C * (d - 0.9), slot.z - S * (d - 0.9), TH + Math.PI / 2, 2.4);

  const ROUND = 4.5, lit = new THREE.Color('#ff5a3c').multiplyScalar(4), dim = new THREE.Color('#7a1d16');
  let lastRound = -1;
  const show = tm => { tm.digits[0].material = tm.mats[Math.floor(tm.score / 10) % 10]; tm.digits[1].material = tm.mats[tm.score % 10]; };
  teams.forEach(show);
  const update = t => {
    const n = Math.floor(t / ROUND), u = t - n * ROUND, who = (n * 7 + (n >> 1)) % 2;
    // a new question: its cell lights, a card turns, the fader drifts
    const [cx, cy] = cells[(n * 5) % cells.length];
    hot.position.x = cx; hot.position.y = cy; hot.material.opacity = 0.35 + 0.25 * Math.sin(t * 6);
    card.rotation.z = u < 0.6 ? (u / 0.6) * Math.PI : Math.PI;
    card.position.x = -0.04;
    knob.position.y = 0.18 + Math.sin(n * 2.3) * 0.2 * Math.min(1, u / 0.8) + Math.sin((n - 1) * 2.3) * 0.2 * (1 - Math.min(1, u / 0.8));
    // one team buzzes in, and their score flips up
    const buzz = u > 1.6 && u < 3.6;
    teams.forEach((tm, i) => {
      tm.dome.material.color.copy(buzz && i === who ? lit : dim);
      tm.players.forEach((p, k) => { p.position.y = buzz && i === who ? Math.abs(Math.sin((u - 1.6) * 7 + k)) * 0.05 : 0; });
      const flip = i === who && u > 2.2 && u < 2.7 ? Math.abs(Math.cos((u - 2.2) / 0.5 * Math.PI)) : 1;
      tm.digits.forEach(dg => { dg.scale.y = flip * 0.95 + 0.05; });
    });
    if (n !== lastRound && u > 2.45) { lastRound = n; teams[who].score = (teams[who].score + 1) % 100; show(teams[who]); }
    // the hourglass runs down over the round, then turns over
    const k = Math.min(1, u / (ROUND - 0.6));
    sandTop.scale.set(1 - k * 0.85, 1 - k * 0.9, 1 - k * 0.85);
    sandBot.scale.set(0.3 + k * 0.7, 0.15 + k * 0.85, 0.3 + k * 0.7);
    glass.rotation.z = u > ROUND - 0.6 ? (u - (ROUND - 0.6)) / 0.6 * Math.PI : 0;
  };
  update(2);

  const [ax, az] = at(0, -0.1);
  const L = (lx, lz) => { const [x, z] = at(lx, lz); return [slot.x + x, slot.z + z]; };
  return island({
    objects: [g, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.4, slot.z),
    focusPoint: new THREE.Vector3(slot.x + ax, base + 0.7, slot.z + az),
    clear: [{ x: slot.x, z: slot.z, r: 4.1 }, ...[[3.9, 0.2, 1.8], [1.5, 3.3, 1.9], [-1.7, 3.3, 1.8], [3.2, 2.2, 1.6], [0, 4.2, 1.8], [-3.5, 0.6, 1.4]].map(([lx, lz, r]) => { const [x, z] = L(lx, lz); return { x, z, r }; })],
    lights: [
      { x: L(0, 0.9)[0], y: base + 2.0, z: L(0, 0.9)[1], color: '#ffe2b8', intensity: 4.2, distance: 6, decay: 1.5 },
      { x: L(1.15, 0.6)[0], y: base + 1.1, z: L(1.15, 0.6)[1], color: '#ffcf8a', intensity: 2, distance: 3, decay: 1.5 },
    ],
    update,
    view: { off: [5.8, 5.4, 9.8], phone: [2.6, 9.4, 13.6] },
  });
}
