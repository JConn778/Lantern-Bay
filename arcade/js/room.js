// The room: nylon carpet, a black drop ceiling with blacklight fixtures, painted block walls,
// the brick street front with its locked steel doors, and what an arcade keeps in its
// corners. Surfaces are photographic textures and the big props are 3D models, all made
// for this room and kept in arcade/assets/.
import * as THREE from '../../vendor/three.min.js';
import { neonSign, neonClock, glow, toTexture, FONT } from './art.js';
import { loadProp } from './assets.js';

export const W = 8.6, H = 3.05, SPACING = 1.5, ROW_X = 3.45;

const std = (color, rough = .7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const lit = (color, k = 1) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.color.multiplyScalar(k); return m; };
function sign(text, color, height, opts) {
  const s = neonSign(text, color, opts);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(height * s.aspect, height), new THREE.MeshBasicMaterial({ map: toTexture(s.canvas), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.userData.w = height * s.aspect; return m;
}
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
const tiled = (t, rx, ry) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); c.needsUpdate = true; return c; };

export function buildRoom(scene, count, low, tex) {
  const perSide = Math.max(3, Math.ceil(count / 2));
  const L = perSide * SPACING + 9.5, zFront = L / 2, zBack = -L / 2;
  const room = new THREE.Group(); scene.add(room);
  const ticks = [], clickable = [], blocks = [];

  // where each cabinet stands: two rows facing each other across the aisle, door end first
  const slots = Array.from({ length: count }, (_, i) => {
    const left = i % 2 === 0, z = zFront - 3.6 - Math.floor(i / 2) * SPACING;
    return { x: left ? -ROW_X : ROW_X, z, rot: left ? Math.PI / 2 : -Math.PI / 2, face: left ? 1 : -1 };
  });

  // ----- floor: the carpet. Its dyes are fluorescent, so under blacklight the pattern glows a little -----
  const carpet = tiled(tex.carpet, W / 2.6, L / 2.6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({ map: carpet, roughness: 1, emissive: '#8f7bff', emissiveMap: carpet, emissiveIntensity: .22 }));
  floor.rotation.x = -Math.PI / 2; room.add(floor);

  // ----- ceiling: black acoustic tile and blacklight troffers -----
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({ map: tiled(tex.ceiling, W / 1.22, L / 1.22), roughness: 1 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H; room.add(ceil);
  const tubeGeo = new THREE.CylinderGeometry(.019, .019, 1.15, 10); tubeGeo.rotateX(Math.PI / 2);
  const uvTube = lit('#7a5cff', 1.35), housing = std('#16161a', .6, { metalness: .4 });
  const fixtures = [];
  for (let i = 0, z = zFront - 1.83; z > zBack + 1; z -= 2.44, i++) {
    for (const x of i % 2 ? [-1.83, 1.83] : [0]) {
      room.add(box(.3, .05, 1.22, housing, x, H - .025, z));
      for (const dx of [-.07, .07]) { const t = new THREE.Mesh(tubeGeo, uvTube); t.position.set(x + dx, H - .065, z); room.add(t); }
      fixtures.push([x, z]);
    }
  }
  // coloured cold-cathode runs where wall meets ceiling: pink down one side, blue down the other
  const run = (color, x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.025, .025, L - .6), lit(color, 1.25)); m.position.set(x, H - .16, 0); room.add(m); };
  run('#ff3aa6', -W / 2 + .05); run('#2aa8ff', W / 2 - .05);
  const backRun = new THREE.Mesh(new THREE.BoxGeometry(W - .6, .025, .025), lit('#ff3aa6', 1.25)); backRun.position.set(0, H - .16, zBack + .05); room.add(backRun);
  for (const z of [zFront - 5.5, zBack + 4.3]) room.add(box(.6, .02, .6, std('#2a2a30', .5, { metalness: .6 }), 1.22, H - .012, z)); // air returns

  // ----- walls: black-painted block with the mural -----
  const wallMat = () => { const m = tiled(tex.mural, L / (H * 4), 1); return new THREE.MeshStandardMaterial({ map: m, roughness: .95, emissive: '#ffffff', emissiveMap: m, emissiveIntensity: .16 }); };
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wallMat()); m.rotation.y = -sx * Math.PI / 2; m.position.set(sx * W / 2, H / 2, 0); room.add(m); }
  const backMap = tiled(tex.mural, W / (H * 4), 1); backMap.offset.x = .18;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: backMap, roughness: .95, emissive: '#fff', emissiveMap: backMap, emissiveIntensity: .12 })); back.position.set(0, H / 2, zBack); room.add(back);
  const baseMat = std('#0b0b0d', .6); // rubber cove base
  for (const sx of [-1, 1]) room.add(box(.02, .1, L, baseMat, sx * (W / 2 - .01), .05, 0));
  room.add(box(W, .1, .02, baseMat, 0, .05, zBack + .01));

  // ----- front wall and street -----
  const DW = 1.84, DH = 2.14, FW = W + 7, FH = 4.8;
  for (const [w, h, x, y] of [[(FW - DW) / 2, FH, -(FW + DW) / 4, FH / 2], [(FW - DW) / 2, FH, (FW + DW) / 4, FH / 2], [DW, FH - DH, 0, DH + (FH - DH) / 2]]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tiled(tex.brick, w / 2.4, h / 2.4), roughness: .95 })); o.position.set(x, y, zFront + .2); room.add(o);
  }
  const inner = std('#08080a', .95);
  for (const [w, h, x, y] of [[(W - DW) / 2, H, -(W + DW) / 4, H / 2], [(W - DW) / 2, H, (W + DW) / 4, H / 2], [DW, H - DH, 0, DH + (H - DH) / 2]]) {
    const i = new THREE.Mesh(new THREE.PlaneGeometry(w, h), inner); i.rotation.y = Math.PI; i.position.set(x, y, zFront); room.add(i);
  }
  const frame = std('#2a2a2e', .5, { metalness: .7 });
  room.add(box(.08, DH, .24, frame, -DW / 2 - .04, DH / 2, zFront + .1), box(.08, DH, .24, frame, DW / 2 + .04, DH / 2, zFront + .1), box(DW + .16, .08, .24, frame, 0, DH + .04, zFront + .1));
  const doors = [];
  for (const sx of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.position.set(sx * DW / 2, 0, zFront + .12);
    const dm = tex.door.clone(); dm.needsUpdate = true; if (sx < 0) { dm.wrapS = THREE.RepeatWrapping; dm.repeat.x = -1; dm.offset.x = 1; }
    // the porthole is the only bright thing in the photograph, so the photograph is also its own glow
    const face = new THREE.MeshStandardMaterial({ map: dm, roughness: .55, metalness: .35, emissive: '#ff4fb0', emissiveMap: dm, emissiveIntensity: .5 });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DW / 2 - .008, DH - .01, .045), [frame, frame, frame, frame, face, inner]);
    leaf.position.set(-sx * DW / 4, DH / 2, 0); hinge.add(leaf); room.add(hinge); doors.push({ hinge, sx, mat: face });
  }
  ticks.push((t, calm) => doors.forEach((d, i) => { d.mat.emissiveIntensity = calm ? .5 : .45 + .12 * Math.sin(t * 1.3 + i * 2) + .05 * Math.sin(t * 11 + i); }));
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(FW, 16), new THREE.MeshStandardMaterial({ map: tiled(tex.pavement, FW / 3, 16 / 3), roughness: .45, metalness: .1 }));
  pave.rotation.x = -Math.PI / 2; pave.position.set(0, -.002, zFront + 8.1); room.add(pave);
  // the sign: neon lettering and a clock stopped at quarter past twelve
  const outName = sign('QUARTER PAST\nMIDNIGHT', '#ff3aa6', 1.35); outName.position.set(.8, DH + 1.35, zFront + .26); room.add(outName);
  const clockMat = new THREE.MeshBasicMaterial({ map: toTexture(neonClock()), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const clockOut = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), clockMat); clockOut.position.set(-outName.userData.w / 2 + .3, DH + 1.35, zFront + .26); room.add(clockOut);
  const open = sign('OPEN', '#ff4a3a', .34, { font: FONT.display, size: 110 }); open.position.set(-1.9, 1.55, zFront + .26); room.add(open);
  ticks.push((t, calm) => { open.material.opacity = calm ? 1 : (Math.sin(t * 13) > .97 || Math.sin(t * 1.7) > .985 ? .3 : 1); });
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshBasicMaterial({ map: toTexture(glow('#ff3aa6')), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false }));
  wash.rotation.x = -Math.PI / 2; wash.position.set(0, .01, zFront + 2.6); room.add(wash);

  // ----- inside signs -----
  room.add(box(.46, .2, .05, std('#101012', .6), 0, DH + .3, zFront - .03));
  const exit = sign('EXIT', '#ff3a2a', .2, { font: FONT.display, size: 110 }); exit.rotation.y = Math.PI; exit.position.set(0, DH + .3, zFront - .06); room.add(exit);
  const clockIn = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), clockMat); clockIn.position.set(.2, 2.25, zBack + .04); room.add(clockIn);
  const prizes = sign('PRIZES', '#ffd23a', .42); prizes.position.set(-2.3, 2.62, zBack + .04); room.add(prizes);
  const tokens = sign('TOKENS', '#3ad1ff', .34); tokens.position.set(1.4, 2.3, zBack + .04); room.add(tokens);

  // ----- the props -----
  const shadowTex = toTexture(glow('rgba(0,0,0,1)'));
  const place = (name, size, x, z, rotY, label, kind) => loadProp(name, size).then(p => {
    if (!p) return null; p.position.set(x, 0, z); p.rotation.y = rotY; room.add(p);
    const s = p.userData.size, r = Math.max(s.x, s.z) * 1.7, sh = new THREE.Mesh(new THREE.PlaneGeometry(r, r), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: .8, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(x, .005, z); room.add(sh);
    if (kind) { const hit = box(s.x, s.y, s.z, new THREE.MeshBasicMaterial({ visible: false }), 0, s.y / 2, 0); p.add(hit); hit.userData.prop = { kind, label }; clickable.push(hit); }
    return p;
  });
  place('counter', 3.3, -2.35, zBack + 1.25, 0, 'Prize counter');
  place('change', 1.7, 1.15, zBack + .42, 0, 'Change machine', 'change');
  place('claw', 1.95, 2.45, zBack + .6, 0, 'Claw machine', 'claw');
  place('alley', 3.0, 3.7, zBack + 2.2, 0, 'Alley roller');
  place('gumball', 1.25, -3.75, zFront - .7, Math.PI / 2, 'Gumball machines');
  const hx = 0, hz = zBack + 5.2;
  place('hockey', 2.3, hx, hz, Math.PI / 2, 'Air hockey table');
  blocks.push({ x: hx, z: hz, hw: .85, hd: 1.4 });
  // ordinary white light over the prize counter, the one bright corner of the room
  const counterLight = new THREE.SpotLight('#fff1d8', low ? 0 : 60, 7, .7, .6, 1.4); counterLight.position.set(-2.35, H - .1, zBack + 2.2); counterLight.target.position.set(-2.35, .8, zBack + 1); scene.add(counterLight, counterLight.target);
  room.add(box(.25, .06, .25, housing, -2.35, H - .03, zBack + 2.2));

  // ----- light: almost all of it is blacklight -----
  scene.add(new THREE.HemisphereLight('#6a55ff', '#1a0a3a', low ? 1.0 : .5));
  const every = low ? 3 : 1;
  fixtures.forEach(([x, z], i) => { if (i % every) return; const p = new THREE.PointLight('#7868ff', 9, 7.5, 1.6); p.position.set(x, H - .35, z); scene.add(p); });
  const street = new THREE.PointLight('#ff6ab8', 26, 13, 1.6); street.position.set(0, 3.6, zFront + 2.4); scene.add(street);
  const lamp = new THREE.PointLight('#ffb070', 14, 14, 1.5); lamp.position.set(-4.5, 4.2, zFront + 5); scene.add(lamp);

  let doorOpen = 0, doorGoal = 0;
  ticks.push((t, calm, dt) => { doorOpen += (doorGoal - doorOpen) * Math.min(1, dt * (calm ? 30 : 2.2)); doors.forEach(d => { d.hinge.rotation.y = d.sx * doorOpen * 1.7; }); });

  return {
    L, zFront, zBack, slots, clickable, blocks,
    bounds: { x: W / 2 - 1.95, zMin: zBack + 2.2, zMax: zFront - .5 },
    outside: { x: 0, y: 1.62, z: zFront + 4.8 }, inside: { x: 0, y: 1.62, z: zFront - 2.3 },
    openDoors(v = 1) { doorGoal = v; },
    tick(t, calm, dt) { for (const f of ticks) f(t, calm, dt); },
  };
}
