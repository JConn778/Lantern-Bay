// Wanderlust Weaver: the dart and the map. A world map laid into a plaza with
// brass distance rings around home, a giant dart that keeps landing somewhere
// new, a red pin that pops where it lands, a split-flap departures board that
// flips to match, a traveller with suitcases, and a seaplane waiting at the pier.
import { THREE, mat, glow, mesh, beam, canvasTex, person, pier, pool, height, island, shoreAt, DISPLAY } from './kit.js';

const SEA = '#1f4f6e', LAND = '#e7d9b4', BRASS = '#d6a64a', RED = '#c9433a', INK = '#1b2230', CREAM = '#f1e8d4';
const TH = 0.55, C = Math.cos(TH), S = Math.sin(TH);
const MW = 3.6, MH = 1.9; // the map's size on the ground

// coarse coastlines, [lon, lat]
const LANDS = [
  [[-165, 65], [-140, 70], [-100, 72], [-80, 68], [-60, 52], [-75, 40], [-80, 27], [-97, 18], [-88, 15], [-80, 9], [-105, 22], [-118, 33], [-125, 48], [-150, 60]],
  [[-80, 10], [-60, 10], [-35, -7], [-40, -22], [-58, -38], [-70, -54], [-75, -40], [-70, -18], [-81, -5]],
  [[-10, 37], [-8, 43], [0, 49], [5, 60], [25, 70], [60, 70], [100, 76], [140, 72], [170, 66], [160, 58], [140, 48], [128, 38], [120, 24], [108, 12], [100, 5], [95, 16], [88, 22], [78, 8], [72, 20], [60, 25], [50, 28], [38, 36], [27, 37], [15, 40], [5, 43]],
  [[-17, 15], [-10, 30], [10, 37], [32, 31], [43, 12], [51, 11], [40, -5], [35, -22], [20, -35], [12, -18], [9, 3], [-8, 5]],
  [[114, -22], [130, -12], [143, -11], [153, -27], [146, -39], [131, -32], [116, -34]],
  [[-55, 60], [-25, 70], [-20, 80], [-55, 82], [-70, 76]],
  [[-6, 50], [2, 52], [-2, 58], [-7, 57]], [[131, 31], [141, 36], [142, 44], [136, 36]], [[44, -25], [50, -15], [48, -25]], [[166, -46], [174, -41], [178, -38], [172, -35]],
];
const HOME = [-98, 39];
const STOPS = [['LISBON', '07:40', -9, 39], ['TOKYO', '11:05', 139, 35], ['LIMA', '18:45', -77, -12], ['REYKJAVIK', '09:15', -22, 64], ['CAPE TOWN', '13:30', 18, -34], ['OAXACA', '16:20', -97, 17]];
const onMap = (lon, lat) => [lon / 180 * MW / 2, -lat / 90 * MH / 2];

export function dartmap(slot) {
  const base = slot.top;
  const g = new THREE.Group();
  g.position.set(slot.x, base, slot.z);
  const at = (lx, lz) => [lx * C + lz * S, -lx * S + lz * C];
  const ground = (lx, lz) => { const [x, z] = at(lx, lz); return height(slot.x + x, slot.z + z) - base; };
  const put = (o, lx, lz, ry = 0, dy = 0) => { const [x, z] = at(lx, lz); o.position.set(x, ground(lx, lz) + dy, z); o.rotation.y = TH + ry; g.add(o); return o; };
  const brass = mat(BRASS, { metalness: 0.2, roughness: 0.4, emissive: '#8a6418', emissiveIntensity: 0.8 });
  const iron = mat('#26232e', { roughness: 0.6 });

  // ---- the plaza: a stone plinth with the world map laid into it ----
  const mapTex = canvasTex(1024, 540, (c, w, h) => {
    c.fillStyle = SEA; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.13)'; c.lineWidth = 2;
    for (let lon = -150; lon <= 150; lon += 30) { c.beginPath(); c.moveTo((lon + 180) / 360 * w, 0); c.lineTo((lon + 180) / 360 * w, h); c.stroke(); }
    for (let lat = -60; lat <= 60; lat += 30) { c.beginPath(); c.moveTo(0, (90 - lat) / 180 * h); c.lineTo(w, (90 - lat) / 180 * h); c.stroke(); }
    c.fillStyle = LAND; c.strokeStyle = '#b9a67a'; c.lineWidth = 3; c.lineJoin = 'round';
    for (const poly of LANDS) { c.beginPath(); poly.forEach(([lon, lat], i) => c[i ? 'lineTo' : 'moveTo']((lon + 180) / 360 * w, (90 - lat) / 180 * h)); c.closePath(); c.fill(); c.stroke(); }
    c.strokeStyle = BRASS; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
  });
  const plaza = new THREE.Group();
  plaza.add(mesh(new THREE.BoxGeometry(MW + 0.36, 0.07, MH + 0.36), mat('#b9b1a2', { roughness: 0.9 }), 0, 0.035, 0));
  const map = mesh(new THREE.PlaneGeometry(MW, MH), mat('#ffffff', { map: mapTex, roughness: 0.75, emissive: '#ffffff', emissiveMap: mapTex, emissiveIntensity: 0.22 }), 0, 0.073, 0);
  map.rotation.x = -Math.PI / 2; map.userData.noCast = true; plaza.add(map);
  // brass rings: how far you're willing to fly from home
  const [hx, hz] = onMap(...HOME);
  for (const r of [0.34, 0.68, 1.02]) { const ring = mesh(new THREE.TorusGeometry(r, 0.014, 6, 56), brass, hx, 0.085, hz); ring.rotation.x = Math.PI / 2; plaza.add(ring); }
  plaza.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), brass, hx, 0.09, hz));
  // places already visited: small brass studs
  for (const [lon, lat] of [[2, 48], [-58, -34], [151, -33], [77, 28], [-122, 37], [31, 30]]) { const [x, z] = onMap(lon, lat); plaza.add(mesh(new THREE.SphereGeometry(0.02, 6, 5), brass, x, 0.085, z)); }
  // the pin that pops where the dart lands
  const pin = new THREE.Group(); pin.userData.live = true;
  pin.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4), mat('#d9d2c4'), 0, 0.11, 0));
  pin.add(mesh(new THREE.SphereGeometry(0.055, 12, 10), mat(RED, { roughness: 0.35, emissive: '#7a1d16', emissiveIntensity: 0.8 }), 0, 0.25, 0));
  plaza.add(pin);
  // the dart
  const dart = new THREE.Group(); dart.userData.live = true;
  const tip = mesh(new THREE.ConeGeometry(0.03, 0.2, 8), mat('#c9ccd2', { roughness: 0.3 }), 0, 0, 0.36); tip.rotation.x = Math.PI / 2; dart.add(tip);
  const barrel = mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.34, 10), brass, 0, 0, 0.1); barrel.rotation.x = Math.PI / 2; dart.add(barrel);
  const shaft = mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.3, 6), iron, 0, 0, -0.2); shaft.rotation.x = Math.PI / 2; dart.add(shaft);
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(0.13, -0.1); fin.lineTo(0.13, -0.26); fin.lineTo(0, -0.18); fin.closePath();
  for (let k = 0; k < 4; k++) { const f = mesh(new THREE.ShapeGeometry(fin), mat(RED, { roughness: 0.6, side: THREE.DoubleSide }), 0, 0, -0.16); f.rotation.set(0, -Math.PI / 2, 0); const h = new THREE.Group(); h.rotation.z = k * Math.PI / 2; h.add(f); dart.add(h); }
  dart.traverse(o => { if (o.isMesh) o.castShadow = true; });
  plaza.add(dart);
  put(plaza, 0, 0.35);

  // ---- the departures board: split flaps, the top row turning to the new place ----
  const rowTex = (city, time, hot) => canvasTex(512, 64, (c, w, h) => {
    c.fillStyle = '#12161f'; c.fillRect(0, 0, w, h);
    c.font = `700 44px ${DISPLAY}`; c.textBaseline = 'middle';
    const cells = (time + '  ' + city).padEnd(17).slice(0, 17);
    [...cells].forEach((ch, i) => { c.fillStyle = '#232a38'; c.fillRect(6 + i * 29.5, 6, 26, h - 12); c.fillStyle = '#0c0f15'; c.fillRect(6 + i * 29.5, h / 2 - 1, 26, 2); c.fillStyle = hot ? '#ffd98a' : '#9aa3b5'; c.textAlign = 'center'; c.fillText(ch, 19 + i * 29.5, h / 2 + 3); });
  });
  const board = new THREE.Group();
  board.add(mesh(new THREE.BoxGeometry(1.9, 1.02, 0.1), mat(INK, { roughness: 0.6 }), 0, 1.25, 0));
  for (const sx of [-0.8, 0.8]) board.add(beam([sx, 0, 0], [sx, 0.8, 0], 0.035, iron, 6));
  const head = canvasTex(512, 64, (c, w, h) => { c.fillStyle = INK; c.fillRect(0, 0, w, h); c.fillStyle = CREAM; c.font = `800 44px ${DISPLAY}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('DEPARTURES', 12, h / 2 + 3); c.fillStyle = BRASS; c.textAlign = 'right'; c.fillText('TODAY', w - 12, h / 2 + 3); });
  board.add(mesh(new THREE.PlaneGeometry(1.76, 0.2), new THREE.MeshBasicMaterial({ map: head }), 0, 1.61, 0.052));
  const hotMats = STOPS.map(([city, time]) => new THREE.MeshBasicMaterial({ map: rowTex(city, time, true) }));
  const flap = mesh(new THREE.PlaneGeometry(1.76, 0.2), hotMats[0], 0, 1.38, 0.056); flap.userData.live = true; board.add(flap);
  STOPS.slice(3).forEach(([city, time], i) => board.add(mesh(new THREE.PlaneGeometry(1.76, 0.2), new THREE.MeshBasicMaterial({ map: rowTex(city, time, false) }), 0, 1.15 - i * 0.23, 0.052)));
  board.add(mesh(new THREE.BoxGeometry(1.96, 0.05, 0.16), mat(BRASS, { roughness: 0.4 }), 0, 1.785, 0));
  put(board, 0.1, -1.75);

  // ---- the traveller who throws, and the one who waits with the bags ----
  const thrower = person('#2f6fa8', { h: 0.38, seed: 3 }); put(thrower, -2.5, 1.7, 0.9);
  const waiter = person('#d9962c', { h: 0.36, seed: 14 }); put(waiter, 2.7, 0.95, -0.9);
  const bags = new THREE.Group();
  [['#c9433a', 0, 0.26, 0.34, 0.14], ['#2f6fa8', 0.26, 0.2, 0.26, 0.12], ['#e0b13e', -0.2, 0.14, 0.2, 0.1]].forEach(([col, x, w, h, d]) => {
    bags.add(mesh(new THREE.BoxGeometry(w, h, d), mat(col, { roughness: 0.6 }), x, h / 2 + 0.02, 0));
    bags.add(mesh(new THREE.BoxGeometry(w * 0.4, 0.015, 0.02), iron, x, h + 0.05, 0));
    for (const s of [-1, 1]) bags.add(beam([x + s * w * 0.2, h + 0.02, 0], [x + s * w * 0.2, h + 0.05, 0], 0.005, iron, 4));
  });
  put(bags, 3.0, 1.25, -0.5);
  // a signpost of far places
  const post = new THREE.Group();
  post.add(beam([0, 0, 0], [0, 1.2, 0], 0.022, iron, 6));
  [[BRASS, 1.05, 0.5], [RED, 0.85, -0.9], [CREAM, 0.65, 1.7]].forEach(([col, y, a]) => { const b = mesh(new THREE.BoxGeometry(0.42, 0.11, 0.02), mat(col, { roughness: 0.6 }), 0.2, y, 0); const h = new THREE.Group(); h.rotation.y = a; h.add(b); post.add(h); });
  put(post, -2.75, -0.7);
  // four lamps at the plaza's corners
  for (const [lx, lz] of [[-2.05, -0.75], [2.05, -0.75], [-2.05, 1.45], [2.05, 1.45]]) {
    const lamp = new THREE.Group();
    lamp.add(beam([0, 0, 0], [0, 0.62, 0], 0.014, iron, 5));
    lamp.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), glow('#ffd28a', 2.6), 0, 0.66, 0));
    put(lamp, lx, lz);
  }

  // ---- the seaplane, moored beside the pier ----
  const d = shoreAt(slot, C, -S);
  const dock = pier(slot.x + C * (d - 0.9), slot.z - S * (d - 0.9), TH + Math.PI / 2, 2.6);
  const plane = new THREE.Group(); plane.userData.live = true;
  const white = mat('#f4efe3', { roughness: 0.5 }), trim = mat(RED, { roughness: 0.5 });
  const body = mesh(new THREE.CapsuleGeometry(0.13, 0.7, 4, 10), white, 0, 0.42, 0); body.rotation.z = Math.PI / 2; plane.add(body);
  plane.add(mesh(new THREE.BoxGeometry(0.34, 0.035, 1.7), trim, 0.1, 0.6, 0));
  plane.add(mesh(new THREE.BoxGeometry(0.2, 0.1, 0.02), mat('#9fc3d8', { roughness: 0.2 }), 0.3, 0.47, 0.125));
  plane.add(mesh(new THREE.BoxGeometry(0.2, 0.1, 0.02), mat('#9fc3d8', { roughness: 0.2 }), 0.3, 0.47, -0.125));
  plane.add(mesh(new THREE.BoxGeometry(0.2, 0.26, 0.025), trim, -0.5, 0.58, 0));
  plane.add(mesh(new THREE.BoxGeometry(0.16, 0.025, 0.5), white, -0.5, 0.5, 0));
  for (const z of [-0.3, 0.3]) {
    const fl = mesh(new THREE.CapsuleGeometry(0.06, 0.66, 3, 8), white, 0.05, 0.08, z); fl.rotation.z = Math.PI / 2; plane.add(fl);
    for (const x of [-0.12, 0.25]) plane.add(beam([x, 0.12, z], [x, 0.34, z * 0.35], 0.01, iron, 4));
  }
  const prop = mesh(new THREE.BoxGeometry(0.015, 0.5, 0.05), iron, 0.6, 0.42, 0); prop.userData.live = true; plane.add(prop);
  plane.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), trim, 0.6, 0.42, 0));
  plane.traverse(o => { if (o.isMesh) o.castShadow = true; });
  { const [x, z] = at(d + 0.75, 1.05); plane.position.set(x, -base, z); plane.rotation.y = TH + 0.2; g.add(plane); }

  put(pool(2.0, '#ffd9a0', 0.4), 0, 0.35, 0, 0.09);
  put(pool(1.2, '#ffd28a', 0.45), 0.1, -1.3, 0, 0.06);

  // ---- the throw ----
  const CYCLE = 5, FLY = 1.1, from = new THREE.Vector3(-2.35, 0.55, 1.25), Z = new THREE.Vector3(0, 0, 1);
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), dir = new THREE.Vector3();
  const arc = (target, k, out) => out.lerpVectors(from, target, k).setY(from.y + (target.y - from.y) * k + Math.sin(k * Math.PI) * 1.5);
  const target = new THREE.Vector3();
  let shown = -1;
  const update = t => {
    const n = Math.floor(t / CYCLE), u = t - n * CYCLE, stop = STOPS[n % STOPS.length];
    const [tx, tz] = onMap(stop[2], stop[3]);
    target.set(tx, 0.3, tz);
    const k = Math.min(1, u / FLY);
    arc(target, k, p0); arc(target, Math.min(1, k + 0.02), p1);
    if (k < 1) dir.subVectors(p1, p0).normalize(); else dir.set(0.45, -0.85, -0.3).normalize();
    dart.position.copy(p0);
    dart.quaternion.setFromUnitVectors(Z, dir);
    dart.visible = u < CYCLE - 0.5;
    // the pin sits at the last place until the dart lands on the next
    const landed = k >= 1, prev = STOPS[(n + STOPS.length - 1) % STOPS.length];
    const [px, pz] = landed ? [tx, tz] : onMap(prev[2], prev[3]);
    const since = landed ? u - FLY : 99, pop = since < 0.5 ? 1 + Math.sin(since / 0.5 * Math.PI) * 0.45 : 1;
    pin.position.set(px + 0.1, 0.075, pz + 0.04); pin.scale.setScalar(pop);
    // the board's top row flips over to the new place
    const idx = landed ? n % STOPS.length : (n + STOPS.length - 1) % STOPS.length;
    const f = landed ? Math.min(1, since / 0.45) : 1;
    flap.scale.y = Math.abs(Math.cos(f * Math.PI * 3)) * 0.92 + 0.08;
    if (idx !== shown && f > 0.5) { shown = idx; flap.material = hotMats[idx]; }
    plane.position.y = -base + Math.sin(t * 1.1) * 0.025; plane.rotation.z = Math.sin(t * 0.8) * 0.02;
    prop.rotation.x = t * 1.4;
  };
  update(2);

  const [ax, az] = at(0.1, -0.1);
  const L = (lx, lz) => { const [x, z] = at(lx, lz); return [slot.x + x, slot.z + z]; };
  return island({
    objects: [g, dock],
    anchor: new THREE.Vector3(slot.x, base + 4.4, slot.z),
    focusPoint: new THREE.Vector3(slot.x + ax, base + 0.5, slot.z + az),
    clear: [{ x: slot.x, z: slot.z, r: 4.1 }, ...[[3.9, 0.2, 2.0], [1.5, 3.2, 1.9], [-1.7, 3.2, 1.8], [3.2, 2.2, 1.8], [0, 4.1, 1.8], [-3.5, 0.6, 1.4], [5.2, 1.2, 1.6]].map(([lx, lz, r]) => { const [x, z] = L(lx, lz); return { x, z, r }; })],
    lights: [
      { x: L(0, 0.4)[0], y: base + 1.5, z: L(0, 0.4)[1], color: '#ffd9a0', intensity: 3.2, distance: 5.5, decay: 1.5 },
      { x: L(0.1, -1.2)[0], y: base + 1.0, z: L(0.1, -1.2)[1], color: '#ffd28a', intensity: 2, distance: 3.5, decay: 1.5 },
    ],
    update,
    view: { off: [5.8, 5.4, 9.8], phone: [2.6, 9.4, 13.6] },
  });
}
