// The room, built from dated photographs of American arcades of 1988-1997 (see ../STYLE.md):
// a mall shopfront closed by a rolling grille, printed nylon carpet, ribbed wall carpet under
// painted walls with one stripe, a black ceiling with track spots and a single neon run, and
// machines along both walls and back to back down the middle, with the house's own pinball,
// hoops and ticket games between them. Surfaces are photographs; everything else is built here
// from plain shapes, and every word in the room is set in type by this file.
import * as THREE from '../../vendor/three.min.js';
import { glow, toTexture, seeded } from './art.js';
import { loadImage, assetUrl } from './assets.js';
import { buildPinball, buildHoops, buildRing } from './games.js';
import { RoundedBoxGeometry, Reflector } from '../vendor/fx.min.js';

export const W = 8.6, H = 3.05, ROW_X = W / 2 - .56;

const std = (color, rough = .7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const lit = (color, k = 1) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.color.multiplyScalar(k); return m; };
// nothing made has a knife edge: every block gets a small radius, which is what catches the light
export const block = (w, h, d) => { const s = Math.min(w, h, d); return s < .02 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(.012, s * .22)); };
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(block(w, h, d), mat); m.position.set(x, y, z); return m; };
const cyl = (r, h, mat, x = 0, y = 0, z = 0, r2 = r, seg = 32) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), mat); m.position.set(x, y, z); return m; };
const flat = (w, h, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); return m; };
const tiled = (t, rx, ry) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); return c; };
const printed = (canvas, rough = .6) => new THREE.MeshStandardMaterial({ map: toTexture(canvas), roughness: rough });
const GROT = '"Arimo", sans-serif';

export function buildRoom(scene, widths, low, tex) {
  // ----- where the machines stand. Projects run down the left wall, back up the left face of
  // an island of machines set back to back, down its right face, and back up the right wall:
  // one loop round the floor. The house's own games fill the rest.
  const n = widths.length, GAP = .34, CLEAR = 2.6, BACK = 6.9, ISL = .54, AISLE = 2.15;
  const nWall = n < 4 ? Math.ceil(n / 2) : Math.max(1, Math.round(n * .27)), nIsl = Math.max(0, n - 2 * nWall), iL = Math.ceil(nIsl / 2), iR = nIsl - iL, nRight = n - nWall - nIsl;
  const ids = (from, count, rev) => { const a = Array.from({ length: count }, (_, k) => from + k); return rev ? a.reverse() : a; };
  const cab = i => ({ kind: 'cab', i, w: widths[i], gap: GAP });
  const left = ids(0, nWall).map(cab), right = ids(n - nRight, nRight, true).map(cab);
  left.splice(Math.min(2, left.length), 0, { kind: 'pier', w: .5, gap: .22 }, { kind: 'pin', k: 0, w: .76, gap: .13 }, { kind: 'pin', k: 1, w: .76, gap: .13 }, { kind: 'pin', k: 2, w: .76, gap: .3 });
  if (right.length > 1) right.splice(1, 0, { kind: 'bin', w: .44, gap: .22 }); if (right.length > 4) right.splice(4, 0, { kind: 'pier', w: .5, gap: .22 });
  const faceL = [{ kind: 'ring', w: 1.64, gap: .75 }, ...ids(nWall, iL, true).map(cab)], faceR = [{ kind: 'skip', w: 1.64, gap: .75 }, ...ids(nWall + iL, iR).map(cab)];
  const run = (items, start) => { let d = start; for (const it of items) { it.d = d + it.w / 2; d += it.w + it.gap; } return d - (items.length ? items[items.length - 1].gap : 0); };
  const ISL_IN = 1.5, lenL = run(left, 0), lenR = run(right, .5), lenI = Math.max(run(faceL, ISL_IN), run(faceR, ISL_IN));
  const L = Math.max(lenL, lenR, lenI, 5) + CLEAR + BACK, zFront = L / 2, zBack = -L / 2, z0 = zFront - CLEAR;
  const slots = [], house = [];
  const seat = (items, x, rot, face) => { for (const it of items) { if (it.kind === 'cab') slots[it.i] = { x, z: z0 - it.d, rot, face }; else house.push({ ...it, z: z0 - it.d, side: Math.sign(x) }); } };
  seat(left, -ROW_X, Math.PI / 2, 1); seat(right, ROW_X, -Math.PI / 2, -1); seat(faceL, -ISL, -Math.PI / 2, -1); seat(faceR, ISL, Math.PI / 2, 1);
  const island = { x: 0, z: z0 - (ISL_IN + lenI) / 2, hw: 1.06, hd: (lenI - ISL_IN) / 2 };

  const room = new THREE.Group(); scene.add(room);
  const ticks = [], clickable = [], blocks = [], powered = [], glowing = [], sources = [];
  const shadowTex = toTexture(glow('rgba(0,0,0,1)'));
  const shadow = (x, z, w, d, o = .75) => { if (!low) return; const s = flat(w, d, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: o, depthWrite: false }), x, .006, z); s.rotation.x = -Math.PI / 2; room.add(s); };
  const beams = [];
  const lamp = (light, x, y, z) => {
    light.position.set(x, y, z); scene.add(light); powered.push({ o: light, k: light.intensity });
    if (light.isSpotLight && !low) {
      light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.0006; light.shadow.normalBias = .02; light.shadow.radius = 4; light.shadow.camera.near = .25; light.shadow.camera.far = light.distance;
      const hgt = y - .05, cone = new THREE.Mesh(new THREE.CylinderGeometry(.05, Math.tan(light.angle) * hgt * .7, hgt, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, col: { value: new THREE.Color('#ffe2b8') } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vH; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vH = uv.y; gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float k; uniform vec3 col; varying vec3 vN; varying vec3 vV; varying float vH; void main(){ float rim = pow(abs(dot(normalize(vN), normalize(vV))), 2.4); gl_FragColor = vec4(col * k * rim * vH * vH, 1.0); }' }));
      cone.position.set(x, y - hgt / 2, z); room.add(cone); beams.push(cone);
    }
    return light;
  };
  const glowMat = (color, k = 1, dark) => { const m = lit(color, k); glowing.push({ m, on: m.color.clone(), dark }); return m; };

  // ----- floor and ceiling -----
  const floor = flat(W, L, new THREE.MeshStandardMaterial({ map: tiled(tex.carpet, W / 1.2, L / 1.2), normalMap: tiled(tex.n.carpet, W / .6, L / .6), normalScale: new THREE.Vector2(1.2, 1.2), aoMap: tiled(tex.arm.carpet, W / .6, L / .6), aoMapIntensity: .5, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.userData.lm = 'floor'; room.add(floor);
  const ceil = flat(W, L, new THREE.MeshStandardMaterial({ map: tiled(tex.mallceil, W / 1.22, L / 1.22), normalMap: tiled(tex.n.mallceil, W / 1.22, L / 1.22), color: '#232327', roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; ceil.userData.lm = 'ceil'; room.add(ceil);
  const dark = std('#0c0c0e', .55), steel = std('#3a3a40', .5, { metalness: .6 });
  for (const [x, z] of [[1.83, zFront - 4.3], [-1.83, zBack + 5.5]]) room.add(box(.58, .02, .58, std('#19191c', .5, { metalness: .5 }), x, H - .011, z)); // air returns
  for (const [x, z] of [[0, zFront - 6.1], [0, zBack + 3.05]]) room.add(box(.59, .015, 1.2, std('#77776f', .45), x, H - .008, z)); // the old fluorescent troffers, switched off

  // track lighting: two runs of black cans down the aisle
  const TRACK_X = AISLE, mouth = glowMat('#ffe6bd', 1.05);
  for (const sx of [-1, 1]) {
    room.add(box(.035, .022, L - 7.9, dark, sx * TRACK_X, H - .011, 1.45));
    for (let z = zFront - 2.7 - (sx > 0 ? .85 : 0), k = 0; z > zBack + 5.8; z -= 1.7, k++) {
      const can = cyl(.06, .15, dark, sx * TRACK_X, H - .12, z, .046, 14); can.rotation.z = sx * .22; can.rotation.x = (k % 3 - 1) * .12;
      const m = new THREE.Mesh(new THREE.CircleGeometry(.05, 14), mouth); m.rotation.x = Math.PI / 2; m.position.y = -.076; can.add(m);
      room.add(can, box(.02, .05, .02, dark, sx * TRACK_X, H - .035, z));
      if (k % 2 === 0) { const s = lamp(new THREE.SpotLight('#ffdcae', 27, 8, .9, .9, 1.4), sx * TRACK_X, H - .2, z); s.target.position.set(sx * (TRACK_X + (k % 4 ? .5 : -.5)), 0, z); scene.add(s.target); }
    }
  }

  // ----- walls: ribbed wall carpet to rail height, paint above, one red stripe with a white pinline -----
  const KH = 1.15, paintCol = new THREE.Color('#1d3684').multiplyScalar(1.24), paintMat = std('#1d3684', .82),
    painted = (w, h, col = paintCol) => new THREE.MeshStandardMaterial({ color: col, map: tiled(tex.paint, w / 2, h / 2), normalMap: tiled(tex.n.paint, w / 2, h / 2), normalScale: new THREE.Vector2(.8, .8), roughnessMap: tiled(tex.arm.paint, w / 2, h / 2), roughness: .9 }), railMat = std('#0f0f12', .5), redMat = std('#c2231c', .75), whiteMat = std('#e4e0d4', .75), baseMat = std('#0a0a0c', .6);
  function wall(x, z, rotY, x0, x1, lm) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; room.add(g);
    const seg = x1 - x0, cx = (x0 + x1) / 2;
    const lower = flat(seg, KH, new THREE.MeshStandardMaterial({ map: tiled(tex.wallcarpet, seg / .62, KH / .62), normalMap: tiled(tex.n.wallcarpet, seg / .62, KH / .62), normalScale: new THREE.Vector2(1.3, 1.3), roughness: 1 }), cx, KH / 2, 0), upper = flat(seg, H - KH, painted(seg, H - KH), cx, KH + (H - KH) / 2, 0); lower.userData.lm = upper.userData.lm = lm;
    g.add(lower, upper,
      box(seg, .05, .024, railMat, cx, KH, .012), box(seg, .11, .006, redMat, cx, 2.08, .003), box(seg, .022, .006, whiteMat, cx, 2.19, .003), box(seg, .1, .012, baseMat, cx, .05, .006));
    return g;
  }
  const DW = 3.6, DH = 2.6;
  wall(-W / 2, 0, Math.PI / 2, -L / 2, L / 2, 'wl'); wall(W / 2, 0, -Math.PI / 2, -L / 2, L / 2, 'wr');
  const back = wall(0, zBack, 0, -W / 2, W / 2, 'wb');
  wall(0, zFront, Math.PI, DW / 2, W / 2, 'wf'); wall(0, zFront, Math.PI, -W / 2, -DW / 2, 'wf');
  const header = flat(DW, H - DH, painted(DW, H - DH), 0, DH + (H - DH) / 2, zFront); header.rotation.y = Math.PI; header.userData.lm = 'wf'; room.add(header);

  // in the breaks along the walls: a boxed-in pier, or a swing-top bin
  for (const it of house) {
    const sx = it.side, z = it.z, x = sx * (W / 2 - .14);
    if (it.kind === 'pier') room.add(box(.28, KH, .5, std('#2b2a28', 1), x, KH / 2, z), box(.27, H - KH, .49, paintMat, x, KH + (H - KH) / 2, z), box(.3, .05, .52, railMat, x, KH, z), box(.276, .11, .496, redMat, x, 2.08, z), box(.276, .022, .496, whiteMat, x, 2.19, z), box(.3, .1, .52, baseMat, x, .05, z));
    if (it.kind === 'bin') { const bx = sx * (W / 2 - .3); room.add(box(.4, .78, .4, std('#3b2f24', .75), bx, .39, z), box(.43, .2, .43, std('#241d17', .6), bx, .88, z), box(.02, .13, .3, std('#050505', .9), bx - sx * .21, .88, z)); shadow(bx, z, 1.1, 1.1, .6); }
  }

  // ----- the one piece of neon: a single red run along the left wall and across the back -----
  const neon = glowMat('#ff3a22', 1.25), neonLight = new THREE.Color('#ff3a22'), holder = std('#d8d4c8', .6), nY = H - .3;
  const tube = (len, x, z, alongZ) => { const g = new THREE.CylinderGeometry(.009, .009, len, 8); alongZ ? g.rotateX(Math.PI / 2) : g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, neon); m.position.set(x, nY, z); room.add(m); for (let k = 0; k < 4; k++) { const off = (k - 1.5) * len / 4; sources.push({ at: alongZ ? [x + .2, nY - .12, z + off] : [x + off, nY - .12, z + .2], n: [0, 0, 0], u: alongZ ? [0, 0, len / 8] : [len / 8, 0, 0], v: [0, .02, 0], color: neonLight, k: 9, house: true }); } };
  for (let z = zFront - .5; z - 2.35 > zBack + .2; z -= 2.4) { tube(2.3, -W / 2 + .05, z - 1.15, true); for (const dz of [.25, 1.15, 2.05]) room.add(box(.05, .014, .014, holder, -W / 2 + .025, nY, z - dz)); }
  for (let x = -W / 2 + .5; x + 2.3 < W / 2; x += 2.4) { tube(2.3, x + 1.15, zBack + .05, false); for (const dx of [.25, 1.15, 2.05]) room.add(box(.014, .014, .05, holder, x + dx, nY, zBack + .025)); }

  // ----- the shopfront: an open front onto the mall corridor, closed after hours by a rolling grille -----
  const CH = 3.9, CW = 30, CD = 7.4, FRONT = W + 1.4, zC = zFront + .22;
  const wallAt = (w, h, x, y, mat) => room.add(flat(w, h, mat === bulk ? painted(w, h, bulkCol) : mat, x, y, zC));
  const bulk = std('#1b2f7a', .85), bulkCol = new THREE.Color('#1b2f7a').multiplyScalar(1.24), neutral = std('#cfc8b8', .9), pier = std('#b9b2a2', .9);
  wallAt((FRONT - DW) / 2, CH, -(FRONT + DW) / 4, CH / 2, bulk); wallAt((FRONT - DW) / 2, CH, (FRONT + DW) / 4, CH / 2, bulk); wallAt(DW, CH - DH, 0, DH + (CH - DH) / 2, bulk);
  room.add(box(FRONT, .1, .06, std('#dedacd', .95), 0, DH + .05, zC + .03), box(FRONT, .09, .02, std('#c2231c', .9), 0, DH + .145, zC + .012), box(FRONT, .1, .02, baseMat, 0, .05, zC + .01));
  // the neighbours: dark shop windows behind their own grilles, a plain mall bulkhead above
  const shutMat = w => new THREE.MeshStandardMaterial({ map: tiled(tex.shutter, w / 2, DH / 2), normalMap: tiled(tex.n.shutter, w / 2, DH / 2), color: '#9a9aa0', roughness: .55, metalness: .35 });
  for (const sx of [-1, 1]) {
    const w = (CW - FRONT) / 2, x = sx * (FRONT / 2 + w / 2);
    wallAt(w, CH - DH, x, DH + (CH - DH) / 2, neutral); wallAt(w - 1.2, DH, x, DH / 2, shutMat(w - 1.2)); wallAt(.6, DH, x - w / 2 + .3, DH / 2, pier); wallAt(.6, DH, x + w / 2 - .3, DH / 2, pier);
  }
  const far = flat(CW, DH, shutMat(CW), 0, DH / 2, zC + CD); far.rotation.y = Math.PI; room.add(far);
  for (let x = -CW / 2 + 1.2; x < CW / 2; x += 5.6) { const p = flat(.7, DH, pier, x, DH / 2, zC + CD - .01); p.rotation.y = Math.PI; room.add(p); }
  const farTop = flat(CW, CH - DH, neutral, 0, DH + (CH - DH) / 2, zC + CD); farTop.rotation.y = Math.PI; room.add(farTop);
  const mallFloor = flat(CW, CD, new THREE.MeshStandardMaterial({ map: tiled(tex.mallfloor, CW / 2, CD / 2), normalMap: tiled(tex.n.mallfloor, CW / 2, CD / 2), normalScale: new THREE.Vector2(.7, .7), roughnessMap: tiled(tex.arm.mallfloor, CW / 2, CD / 2), roughness: 1, transparent: !low, opacity: low ? 1 : .93 }), 0, -.002, zC + CD / 2); mallFloor.rotation.x = -Math.PI / 2; room.add(mallFloor);
  let mirror = null;
  if (!low) { mirror = new Reflector(new THREE.PlaneGeometry(CW, CD), { textureWidth: 1024, textureHeight: 512, clipBias: .003, color: 0x505050 }); mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, -.006, zC + CD / 2); room.add(mirror); }
  room.add(box(DW, .012, .25, std('#7d828c', .6, { metalness: .6 }), 0, .004, zFront + .1)); // the aluminium threshold
  const mallCeil = flat(CW, CD, new THREE.MeshStandardMaterial({ map: tiled(tex.mallceil, CW / 1.22, CD / 1.22), normalMap: tiled(tex.n.mallceil, CW / 1.22, CD / 1.22), roughness: 1 }), 0, CH, zC + CD / 2); mallCeil.rotation.x = Math.PI / 2; room.add(mallCeil);
  // after hours only every third light is left on
  for (let i = -4; i <= 4; i++) {
    const on = (i + 4) % 3 === 0, f = flat(.6, 1.2, on ? lit('#eef1e2', .92) : std('#b4b3a8', .5), i * 3.66, CH - .01, zC + CD / 2); f.rotation.x = Math.PI / 2; room.add(f);
    if (on) { const p = new THREE.PointLight('#eef2dc', 24, 15, 1.5); p.position.set(i * 3.66, CH - 1.3, zC + CD / 2); scene.add(p); }
  }

  // the rolling grille: aluminium rods and links, see-through, running in side guides
  const alu = new THREE.MeshStandardMaterial({ color: '#a9adb6', roughness: .4, metalness: .85 });
  const grille = new THREE.Group(); grille.position.set(0, 0, zFront + .1); room.add(grille);
  const nRod = Math.floor(DH / .055), rodGeo = new THREE.CylinderGeometry(.0055, .0055, DW - .06, 6); rodGeo.rotateZ(Math.PI / 2);
  const rods = new THREE.InstancedMesh(rodGeo, alu, nRod), nLink = Math.floor((DW - .1) / .23), links = new THREE.InstancedMesh(new THREE.BoxGeometry(.014, .055, .004), alu, nRod * nLink), M = new THREE.Matrix4();
  for (let r = 0, k = 0; r < nRod; r++) { M.makeTranslation(0, .09 + r * .055, 0); rods.setMatrixAt(r, M); for (let l = 0; l < nLink; l++) { M.makeTranslation(-DW / 2 + .12 + l * .23 + (r % 2) * .115, .09 + r * .055 + .0275, 0); links.setMatrixAt(k++, M); } }
  grille.add(rods, links, box(DW - .04, .07, .035, alu, 0, .045, 0), box(.05, .07, .03, std('#b08a2a', .4, { metalness: .8 }), DW / 2 - .25, .05, .03));
  for (const sx of [-1, 1]) room.add(box(.06, DH, .07, std('#8a8e96', .65, { metalness: .35 }), sx * (DW / 2 + .01), DH / 2, zFront + .1));

  // the sign: individual lit letters on the bulkhead, and a lightbox clock stopped at quarter past twelve
  const NAME = 'QUARTER PAST MIDNIGHT';
  const letters = paint(2400, 300, (g, w) => { let px = 190; g.font = `${px}px "Alfa Slab One"`; px = Math.floor(px * Math.min(1, (w - 80) / g.measureText(NAME).width)); g.font = `${px}px "Alfa Slab One"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.fillStyle = '#3a0a08'; g.fillText(NAME, w / 2 + 6, 160); g.lineWidth = 9; g.strokeStyle = '#f4efe2'; g.strokeText(NAME, w / 2, 150); g.fillStyle = '#e3241a'; g.fillText(NAME, w / 2, 150); });
  const signW = 4.5, sY = DH + (CH - DH) / 2 + .02, sign1 = flat(signW, signW * 300 / 2400, new THREE.MeshBasicMaterial({ map: toTexture(letters), transparent: true, toneMapped: false }), .45, sY, zC + .03); sign1.material.color.setScalar(.92); room.add(sign1);
  const clockFace = paint(256, 256, g => { g.translate(128, 128); g.fillStyle = '#1a1a1e'; g.beginPath(); g.arc(0, 0, 126, 0, 7); g.fill(); g.fillStyle = '#f6f1df'; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.fill();
    g.fillStyle = '#16161a'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-3, -104, 6, i % 3 ? 14 : 24); g.restore(); }
    g.lineCap = 'round'; g.strokeStyle = '#16161a'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(.13) * 58, -Math.cos(.13) * 58); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(86, 0); g.stroke(); g.fillStyle = '#c8141e'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); });
  const cX = .45 - signW / 2 - .5, clock = new THREE.Mesh(new THREE.CircleGeometry(.3, 40), new THREE.MeshBasicMaterial({ map: toTexture(clockFace), toneMapped: false })); clock.material.color.setScalar(.85); clock.position.set(cX, sY, zC + .05); room.add(clock, box(.62, .62, .08, std('#16161a', .5), cX, sY, zC));
  const signGlow = new THREE.PointLight('#ff6a58', 1.1, 4, 1.8); signGlow.position.set(.4, DH + .2, zC + 1.5); scene.add(signGlow);
  // the hours, on the pier: the mall shut at nine
  const hours = paint(256, 320, g => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#16161a'; g.lineWidth = 6; g.strokeRect(8, 8, 240, 304); g.fillStyle = '#16161a'; g.textAlign = 'center'; g.font = `700 34px ${GROT}`; g.fillText('HOURS', 128, 64); g.font = `700 22px ${GROT}`; [['MON - SAT', 124], ['10 AM - 9 PM', 154], ['SUNDAY', 218], ['12 NOON - 6 PM', 248]].forEach(([t, y]) => g.fillText(t, 128, y)); });
  room.add(flat(.3, .375, printed(hours), DW / 2 + .5, 1.5, zC + .01));
  // corridor furniture: a slatted bench and a litter bin
  const oak = new THREE.MeshStandardMaterial({ map: tiled(tex.wood, 3, .25), normalMap: tiled(tex.n.wood, 3, .25), color: '#b08858', roughness: .55 });
  const bench = new THREE.Group(); for (let i = 0; i < 5; i++) bench.add(box(1.8, .03, .07, oak, 0, .44, -.18 + i * .09)); bench.add(box(.05, .44, .44, steel, -.8, .22, 0), box(.05, .44, .44, steel, .8, .22, 0)); bench.position.set(-5.4, 0, zC + 3.6); room.add(bench);
  room.add(box(.5, .9, .5, std('#5a4630', .8), 5.4, .45, zC + .5), box(.54, .06, .54, steel, 5.4, .93, zC + .5));

  // the exit sign over the way out: red letters on a lit white box, as the fire code has it
  const exitFace = paint(256, 128, g => { g.fillStyle = '#f2efe6'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#c8141e'; g.font = `700 96px ${GROT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', 128, 68); });
  const exit = flat(.36, .18, new THREE.MeshBasicMaterial({ map: toTexture(exitFace), toneMapped: false }), 0, DH + .24, zFront - .075); exit.rotation.y = Math.PI; exit.material.color.setScalar(.8); room.add(exit, box(.4, .22, .07, std('#d8d4c8', .5), 0, DH + .24, zFront - .037));

  // ----- the back of the room: the change counter, the price board, the change machine, the staff door -----
  const lam = std('#33363e', .5), top = new THREE.MeshStandardMaterial({ map: tiled(tex.wood, 4, 1), normalMap: tiled(tex.n.wood, 4, 1), color: '#c9a070', roughness: .45 }), glass = new THREE.MeshStandardMaterial({ color: '#dfeaf0', transparent: true, opacity: .14, roughness: .22, metalness: 0, depthWrite: false });
  const cx = -2.55, cz = zBack + 1.0, cw = 2.9;
  room.add(box(cw, .96, .62, lam, cx, .48, cz), box(cw + .06, .04, .7, top, cx, .98, cz), box(cw, .1, .64, baseMat, cx, .05, cz), box(cw - .2, .11, .006, redMat, cx, .82, cz + .314));
  // a glass case let into the counter front, with a few prizes on its shelf
  room.add(box(cw - .5, .5, .02, std('#0c0c0e', .8), cx, .45, cz + .29), box(cw - .5, .02, .26, std('#d9d5c8', .6), cx, .32, cz + .2), flat(cw - .5, .5, glass, cx, .45, cz + .315));
  for (const [dx, hh] of [[-(cw - .5) / 2, .5], [(cw - .5) / 2, .5]]) room.add(box(.025, hh + .03, .04, steel, cx + dx, .45, cz + .31));
  room.add(box(cw - .47, .025, .04, steel, cx, .71, cz + .31), box(cw - .47, .025, .04, steel, cx, .19, cz + .31));
  const rnd = seeded('prize shelf'), prizeCols = ['#d8362c', '#f0c22a', '#2a7fd0', '#2fa765', '#e7e3d6', '#d85a9a'];
  for (let i = 0, x = cx - (cw - .7) / 2; x < cx + (cw - .7) / 2; i++) {
    const c = std(prizeCols[Math.floor(rnd() * 6)], .55), k = Math.floor(rnd() * 3), w = k === 0 ? .1 + rnd() * .06 : .07;
    room.add(k === 0 ? box(w, .06 + rnd() * .1, .08, c, x + w / 2, .37 + .02, cz + .2) : k === 1 ? new THREE.Mesh(new THREE.SphereGeometry(.033, 14, 10), c).translateX(x + .035).translateY(.363).translateZ(cz + .2) : cyl(.03, .09, c, x + .035, .375, cz + .2));
    x += w + .035 + rnd() * .07;
  }
  // the till
  room.add(box(.4, .11, .38, std('#bdb7a6', .6), cx + .85, 1.055, cz), box(.4, .1, .16, std('#a9a392', .6), cx + .85, 1.16, cz - .1), box(.3, .012, .16, std('#2a2a2e', .5), cx + .85, 1.113, cz + .08), box(.14, .05, .02, std('#0a1a12', .3), cx + .85, 1.17, cz - .015));
  shadow(cx, cz + .3, cw + .8, 1.4, .6);
  { const can = cyl(.06, .15, dark, cx, H - .1, cz + 1.3, .046, 14); can.rotation.x = -.3; room.add(can); const s = lamp(new THREE.SpotLight('#ffe2b8', 15, 6, .62, .9, 1.4), cx, H - .2, cz + 1.3); s.target.position.set(cx, .6, cz + .25); scene.add(s.target); }
  // the hanging CHANGE sign, red with white capitals, on two chains
  const changeSign = paint(768, 220, (g, w, h) => { g.fillStyle = '#c4201a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2efe6'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#f2efe6'; g.font = `700 150px ${GROT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CHANGE', w / 2, h / 2 + 8); });
  const csM = printed(changeSign, .5); csM.emissive = new THREE.Color('#ffffff'); csM.emissiveMap = csM.map; csM.emissiveIntensity = .04;
  room.add(box(1.15, .33, .03, [std('#8e1712'), std('#8e1712'), std('#8e1712'), std('#8e1712'), csM, csM], cx, 2.2, cz + .2));
  for (const dx of [-.5, .5]) room.add(cyl(.004, H - 2.365, steel, cx + dx, (H + 2.365) / 2, cz + .2, .004, 5));
  // the price board: a grooved felt letter board with push-in letters
  const board = paint(640, 512, (g, w, h) => { g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#19191c'; g.lineWidth = 2; for (let y = 10; y < h; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const r = seeded('letter board'), row = (t, y, px, x0, sp) => { g.font = `700 ${px}px ${GROT}`; g.fillStyle = '#efece2'; let x = x0; for (const ch of t) { g.save(); g.translate(x, y + (r() - .5) * 2.4); g.rotate((r() - .5) * .035); g.fillText(ch, 0, 0); g.restore(); x += g.measureText(ch).width + sp; } };
    row('TOKENS', 86, 62, 170, 9); row('4 FOR', 190, 44, 70, 5); row('$1.00', 190, 44, 400, 5); row('20 FOR', 262, 44, 70, 5); row('$5.00', 262, 44, 400, 5); row('45 FOR', 334, 44, 70, 5); row('$10.00', 334, 44, 374, 5); row('TOKENS HAVE NO CASH VALUE', 442, 25, 70, 3); });
  back.add(box(1.0, .8, .02, std('#9a9da3', .4, { metalness: .8 }), cx - .2, 1.72, .012), flat(.94, .74, printed(board, .95), cx - .2, 1.72, .024));
  // the change machine: a steel cabinet, a lit header, a bill slot and a cup
  const cmFront = paint(512, 1344, (g, w, h) => { g.fillStyle = '#8c9097'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(255,255,255,${.02 + (y * 7 % 5) * .008})`; g.fillRect(0, y, w, 1); }
    g.fillStyle = '#c4201a'; g.fillRect(36, 40, w - 72, 190); g.fillStyle = '#f6f2e6'; g.font = `700 120px ${GROT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CHANGE', w / 2, 140);
    g.fillStyle = '#f0c62a'; g.fillRect(60, 300, w - 120, 250); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(60, 300, w - 120, 250); g.fillStyle = '#111'; g.font = `700 38px ${GROT}`; g.fillText('INSERT BILL', w / 2, 352); g.fillText('FACE UP', w / 2, 396); g.font = `700 54px ${GROT}`; g.fillText('$1 = 4 TOKENS', w / 2, 470); g.font = `700 24px ${GROT}`; g.fillText('$1 AND $5 BILLS ONLY', w / 2, 522);
    g.fillStyle = '#17171a'; g.fillRect(120, 620, w - 240, 120); g.fillStyle = '#050505'; g.fillRect(150, 668, w - 300, 22); g.fillStyle = '#35d06a'; g.beginPath(); g.arc(w - 150, 642, 7, 0, 7); g.fill();
    g.fillStyle = '#b7bbc2'; g.beginPath(); g.arc(w - 86, 860, 26, 0, 7); g.fill(); g.fillStyle = '#3a3d44'; g.fillRect(w - 90, 846, 8, 28);
    g.fillStyle = '#0a0a0c'; g.fillRect(130, 1040, w - 260, 150); g.fillStyle = '#2a2c31'; g.fillRect(130, 1150, w - 260, 40);
    g.fillStyle = '#d9d5c8'; g.fillRect(60, 1250, 200, 44); g.fillStyle = '#222'; g.font = `700 15px ${GROT}`; g.textAlign = 'left'; g.fillText('MIDNITE MFG. CO.', 70, 1266); g.font = `400 12px ${GROT}`; g.fillText('MODEL BC-4   115V 60HZ', 70, 1284); });
  const cmSide = std('#70747b', .45, { metalness: .5 }), cmF = printed(cmFront, .45); cmF.metalness = .25; cmF.emissive = new THREE.Color('#ffffff'); cmF.emissiveMap = cmF.map; cmF.emissiveIntensity = .1;
  const cm = box(.62, 1.63, .44, [cmSide, cmSide, cmSide, cmSide, cmF, cmSide], .55, .815 + .06, zBack + .23); room.add(cm, box(.56, .06, .38, baseMat, .55, .03, zBack + .23)); shadow(.55, zBack + .4, 1.3, 1.0, .6);
  cm.userData.prop = { kind: 'change', label: 'Change machine' }; clickable.push(cm);
  // the staff door
  const doorSign = paint(256, 64, g => { g.fillStyle = '#4a2f1c'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#efe9d6'; g.font = `700 23px ${GROT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EMPLOYEES ONLY', 128, 34); });
  back.add(box(1.0, 2.1, .03, std('#2a2b30', .6), 3.45, 1.05, .014), box(.9, 2.04, .03, std('#716d63', .6), 3.45, 1.02, .022), box(.9, .22, .004, std('#9a9da3', .4, { metalness: .8 }), 3.45, .12, .04), box(.13, .025, .05, std('#b0b3b9', .3, { metalness: .9 }), 3.12, 1.0, .055), flat(.3, .075, printed(doorSign, .5), 3.45, 1.6, .039));

  // ----- air hockey, under its own lamp -----
  const hx = -1.7, hz = zBack + 3.9, table = new THREE.Group(); table.position.set(hx, 0, hz); room.add(table);
  const field = paint(512, 1024, (g, w, h) => { g.fillStyle = '#c9ccc9'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,130,140,.35)'; for (let y = 12; y < h; y += 16) for (let x = 12; x < w; x += 16) g.fillRect(x, y, 2, 2);
    g.strokeStyle = '#1f49b0'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 90, 0, 7); g.stroke(); g.strokeStyle = '#c4201a'; for (const y of [0, h]) { g.beginPath(); g.arc(w / 2, y, 130, 0, 7); g.stroke(); }
    g.strokeStyle = 'rgba(60,60,70,.16)'; g.lineWidth = 2; const r = seeded('puck scuffs'); for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, a = r() * 6.3, l = 30 + r() * 120; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
  const body = std('#17235e', .5), rail = std('#9a9ea6', .55, { metalness: .6 }), fieldM = printed(field, .55);
  const playfield = flat(1.04, 2.06, fieldM, 0, .812, 0); playfield.rotation.x = -Math.PI / 2;
  table.add(box(1.22, .24, 2.24, body, 0, .69, 0), box(1.224, .05, 2.244, redMat, 0, .7, 0), playfield, box(.8, .58, .3, dark, 0, .29, -.72), box(.8, .58, .3, dark, 0, .29, .72));
  for (const sx of [-1, 1]) table.add(box(.09, .06, 2.24, rail, sx * .565, .84, 0), box(1.22, .06, .09, rail, 0, .84, sx * 1.075), box(.34, .035, .02, std('#050505', .9), 0, .832, sx * 1.03), box(.045, 1.2, .045, dark, sx * .64, 1.4, 0));
  const score = paint(256, 96, g => { g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ff2a1a'; g.font = '700 64px "Courier Prime", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0', 66, 52); g.fillText('0', 190, 52); g.fillStyle = '#5a5a60'; g.fillRect(126, 14, 4, 68); });
  const scoreM = new THREE.MeshBasicMaterial({ map: toTexture(score), toneMapped: false });
  table.add(box(1.33, .05, .05, dark, 0, 2.0, 0), box(.46, .17, .1, [dark, dark, dark, dark, scoreM, scoreM], 0, 1.9, 0), box(.8, .03, .07, glowMat('#fff3da', .7), 0, 1.79, 0));
  table.add(cyl(.04, .01, std('#d4241c', .3), .12, .818, .3), cyl(.05, .022, std('#2fa765', .35), -.2, .824, .82), cyl(.022, .06, std('#2fa765', .35), -.2, .86, .82), cyl(.05, .022, std('#e8791c', .35), .25, .824, -.78), cyl(.022, .06, std('#e8791c', .35), .25, .86, -.78));
  lamp(new THREE.PointLight('#fff1d6', 1.5, 3.2, 1.6), hx, 1.7, hz); shadow(hx, hz, 2.6, 3.6, .7);
  blocks.push({ x: hx, z: hz, hw: .82, hd: 1.32 });
  for (const [fx, fz] of low ? [[.4, hz + .6]] : [[-3.4, hz + .3], [.4, hz + .6], [2.4, hz - .2]]) { room.add(cyl(.06, .15, dark, fx, H - .1, fz, .046, 14)); const s = lamp(new THREE.SpotLight('#ffdcae', 26, 7, .9, .9, 1.4), fx, H - .2, fz); s.target.position.set(fx, 0, fz); scene.add(s.target); }

  // ----- the house's own games -----
  const stand = (g, x, z, rotY, sw, sd) => { g.group.position.set(x, 0, z); g.group.rotation.y = rotY; room.add(g.group); shadow(x, z, sw, sd, .7); if (g.tick) ticks.push(g.tick); if (g.lights) sources.push(...g.lights); return g; };
  // pinball: a row of three against the left wall
  for (const it of house) if (it.kind === 'pin') { const p = stand(buildPinball(it.k, tex), -W / 2 + .8, it.z, Math.PI / 2, 2.2, 1.3); loadImage(assetUrl(`house/${p.art}.jpg`)).then(im => im && p.setArt(im)); }
  // stop-the-light: the first thing through the door, at the head of the island
  for (const it of house) if (it.kind === 'ring') stand(buildRing(tex), 0, it.z, 0, 2.5, 2.5);
  // hoops: two lanes side by side against the right wall, past the last row
  const bz = zBack + 3.55; for (const k of [0, 1]) stand(buildHoops(k, tex), W / 2 - 1.3, bz + (k ? .44 : -.44), -Math.PI / 2, 3.2, 1.4);
  blocks.push(island, { x: W / 2 - 1.3, z: bz, hw: 1.3, hd: .9 });
  // a party poster by the counter, in the loud print such things came in
  const poster = paint(512, 720, (g, w, h) => { g.fillStyle = '#f6e23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#17a7c9'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, 150); g.lineTo(0, 230); g.fill(); g.fillStyle = '#e8368c'; g.beginPath(); g.moveTo(0, h); g.lineTo(w, h); g.lineTo(w, h - 170); g.lineTo(0, h - 100); g.fill();
    g.fillStyle = '#15151a'; g.textAlign = 'center'; g.font = '400 92px "Anton", sans-serif'; g.fillText('BIRTHDAY', w / 2, 330); g.fillText('PARTIES!', w / 2, 426); g.font = `700 30px ${GROT}`; g.fillText('40 TOKENS FOR EVERY GUEST', w / 2, 486); g.fillText('PIZZA  \u00b7  CAKE  \u00b7  A PRIZE', w / 2, 526);
    g.fillStyle = '#fff'; g.font = `700 44px ${GROT}`; g.fillText('SATURDAYS', w / 2, 110); g.font = `700 30px ${GROT}`; g.fillText('ASK AT THE COUNTER', w / 2, h - 52); });
  back.add(flat(.5, .7, printed(poster, .7), 1.75, 1.55, .008));

  // ----- by the way in: three gumball machines on one stand -----
  const red = std('#b81d18', .5, { metalness: .15 }), chrome = std('#b9bcc2', .38, { metalness: .9 }), gx = -W / 2 + 1.0, gz = zFront - .34;
  const cent = printed(paint(64, 64, g => { g.fillStyle = '#f3ecd2'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#16161a'; g.font = `700 34px ${GROT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('25\u00a2', 32, 35); }), .5);
  room.add(box(.92, .03, .32, dark, gx, .015, gz)); shadow(gx, gz - .1, 1.6, .9, .55);
  const ballGeo = new THREE.SphereGeometry(.015, 8, 6), capGeo = new THREE.SphereGeometry(.026, 10, 8), cols = ['#e23b2e', '#f4c531', '#2d86d6', '#35a968', '#f3efe4', '#ef7f22', '#d85a9a'].map(c => new THREE.Color(c)), r2 = seeded('gumballs'), D = new THREE.Object3D();
  [-.3, 0, .3].forEach((dx, i) => {
    const x = gx + dx, big = i === 2, n = big ? 46 : 170, R = .118, balls = new THREE.InstancedMesh(big ? capGeo : ballGeo, std('#ffffff', .3), n);
    for (let k = 0; k < n; k++) { let px, py, pz; do { px = (r2() * 2 - 1) * R; py = (r2() * 1.35 - 1) * R; pz = (r2() * 2 - 1) * R; } while (px * px + py * py + pz * pz > (R - .02) ** 2); D.position.set(x + px, 1.0 + py, gz + pz); D.updateMatrix(); balls.setMatrixAt(k, D.matrix); balls.setColorAt(k, cols[Math.floor(r2() * cols.length)]); }
    room.add(cyl(.022, .68, chrome, x, .37, gz), box(.21, .2, .21, red, x, .78, gz), cyl(.085, .03, red, x, .885, gz, .1), balls,
      new THREE.Mesh(new THREE.SphereGeometry(.135, 24, 16), glass).translateX(x).translateY(1.0).translateZ(gz), cyl(.07, .035, red, x, 1.135, gz, .05), cyl(.012, .02, chrome, x, 1.16, gz),
      box(.075, .075, .03, chrome, x, .8, gz - .115), cyl(.02, .03, chrome, x, .8, gz - .14).rotateX(Math.PI / 2), box(.09, .035, .02, chrome, x, .705, gz - .11));
    const tag = flat(.04, .04, cent, x, .86, gz - .1062); tag.rotation.y = Math.PI; room.add(tag);
  });

  // ----- light. The room is dim, not black: spots, the neon, and the machines themselves.
  // Until the grille is up the house lights are off and only the machines glow. -----
  scene.add(new THREE.HemisphereLight('#8f93a8', '#17171b', low ? .7 : .4));
  let gate = 0, gateGoal = 0, power = -1;
  const off = new THREE.Color('#141114'), black0 = new THREE.Color(0, 0, 0);
  const setPower = p => { if (Math.abs(p - power) < .002) return; power = p; for (const l of powered) l.o.intensity = l.k * p; for (const g of glowing) g.m.color.copy(g.dark ? black0 : off).lerp(g.on, p); for (const b of beams) b.material.uniforms.k.value = .045 * p; };
  // the motor winds the grille up at a steady rate; the lights come up behind it
  ticks.push((t, calm, dt) => {
    gate = calm ? gateGoal : Math.min(gateGoal, gate + dt * .36);
    grille.position.y = gate * (DH + .1) + (gate > 0 && gate < 1 && !calm ? Math.sin(t * 40) * .004 : 0);
    setPower(calm ? gateGoal : Math.min(1, Math.max(0, (gate - .12) * 2.2)));
  });
  setPower(0);

  return {
    L, zFront, zBack, slots, clickable, blocks, island, sources, get power() { return Math.max(0, power); },
    bounds: { x: W / 2 - 1.75, zMin: zBack + 2.05, zMax: zFront - .6 },
    outside: { x: 0, y: 1.62, z: zFront + 4.5 }, inside: { x: 0, y: 1.62, z: zFront - 1.9 },
    openDoors(v = 1) { gateGoal = v; },
    get lightsUp() { return power > .98; },
    cheap() { if (mirror) mirror.visible = false; for (const b of beams) b.visible = false; },
    tick(t, calm, dt) { for (const f of ticks) f(t, calm, dt); },
  };
}
