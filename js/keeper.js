// The lantern keeper and his lantern staff: who the visitor becomes.
// Faceted and flat-shaded like the islands. He stands on the soles of his boots at
// the origin of his group, facing +z, so his right side is -x.
//
//   const keeper = makeKeeper({ light: 1 });
//   keeper.parts    head, torso, leftArm, rightArm, leftLeg, rightLeg, backpack (pivot groups),
//                   plus leftForearm, rightForearm, leftHand, rightHand
//   keeper.staff    { group, lamp, light }, built on its own and held in his right hand
//   keeper.update(t)   idle: breathing, a slow look about, the lamp's flicker
//   keeper.headYaw     turn of the head in radians, for tracking
//   keeper.setLight(k) strength of the staff's lamp, 1 is normal
//   keeper.raise(k)    0 to 1: his left hand goes down to the spyglass on his belt, draws it, and carries it up to his eye
//   keeper.show(on)    hides him without taking his lamp out of the scene's light count

import { THREE, mat, glow, beam } from './islands/kit.js';

const TAU = Math.PI * 2;
// a little of his own glow, so he reads against the night
const M = (c, o = {}) => mat(c, { flatShading: true, emissive: new THREE.Color(c), emissiveIntensity: 0.14, ...o });
const metal = c => M(c, { roughness: 0.35, metalness: 0.55 });
const BRASS = '#c2973c';

const put = (parent, geo, m, x = 0, y = 0, z = 0, r = null) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  if (r) o.rotation.set(...r);
  parent.add(o);
  return o;
};
const cyl = (rt, rb, h, n = 8) => new THREE.CylinderGeometry(rt, rb, h, n, 1, false, Math.PI / n); // a flat face to the front
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pivot = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const lit = g => g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });

// ---------- the staff ----------
// Origin at the middle of the leather grip, pole along y. GRIP is how far the foot
// sits below it, so whoever holds it can stand the foot on the ground.
const GRIP = 1.2;

export function makeStaff() {
  const g = new THREE.Group();
  const wood = M('#7a4f2c'), brass = metal(BRASS), wrap = M('#8a4a2e'), tan = M('#8a7350'), iron = M('#6a4a34');
  put(g, cyl(0.036, 0.036, 1.46, 6), wood, 0, -0.4, 0);
  put(g, cyl(0.04, 0.05, 0.09, 6), brass, 0, -GRIP + 0.045, 0);
  for (const y of [-0.24, 0.24]) put(g, cyl(0.052, 0.052, 0.045, 6), brass, 0, y, 0);
  put(g, cyl(0.043, 0.043, 0.4, 6), tan, 0, 0, 0);
  for (let i = 0; i < 5; i++) put(g, new THREE.TorusGeometry(0.046, 0.014, 4, 6), wrap, 0, -0.13 + i * 0.065, 0, [Math.PI / 2 + 0.38, 0, 0]);
  // the socket the lamp's yoke stands in
  put(g, cyl(0.062, 0.07, 0.05, 6), brass, 0, 0.345, 0);
  put(g, cyl(0.06, 0.06, 0.15, 6), brass, 0, 0.44, 0);
  put(g, cyl(0.078, 0.062, 0.05, 6), brass, 0, 0.535, 0);
  put(g, cyl(0.022, 0.022, 0.02, 6), brass, 0, 0.44, 0.058, [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    g.add(beam([s * 0.04, 0.55, 0], [s * 0.25, 0.64, 0], 0.02, brass, 4), beam([s * 0.25, 0.64, 0], [s * 0.25, 0.8, 0], 0.02, brass, 4));
    put(g, cyl(0.032, 0.032, 0.05, 6), brass, s * 0.245, 0.78, 0, [0, 0, Math.PI / 2]);
  }
  g.add(beam([0.1, 0.6, 0.02], [0.15, 0.5, 0.02], 0.012, iron, 4), beam([0.15, 0.5, 0.02], [0.13, 0.42, 0.02], 0.012, iron, 4), beam([0.13, 0.42, 0.02], [0.06, 0.39, 0.02], 0.012, iron, 4));

  // the lamp: a brass drum with a caged amber lens on each face
  const lamp = pivot(g, 0, 0.78, 0);
  put(lamp, cyl(0.2, 0.2, 0.2, 10), brass, 0, 0, 0, [Math.PI / 2, 0, 0]);
  const lens = glow('#ffc66e', 1.3);
  for (const s of [-1, 1]) {
    put(lamp, new THREE.TorusGeometry(0.185, 0.03, 4, 10), brass, 0, 0, s * 0.1);
    put(lamp, cyl(0.1, 0.165, 0.07, 8), lens, 0, 0, s * 0.135, [s * Math.PI / 2, 0, 0]);
    for (const o of [-0.055, 0.055]) { put(lamp, box(0.014, 0.3, 0.014), brass, o, 0, s * 0.176); put(lamp, box(0.3, 0.014, 0.014), brass, 0, o, s * 0.176); }
  }
  put(lamp, cyl(0.075, 0.09, 0.07, 6), brass, 0, 0.225, 0);
  for (let i = 0; i < 6; i++) put(lamp, box(0.02, 0.03, 0.01), M('#2a2118'), Math.sin(i / 6 * TAU) * 0.075, 0.23, Math.cos(i / 6 * TAU) * 0.075, [0, i / 6 * TAU, 0]);
  put(lamp, cyl(0.035, 0.135, 0.055, 6), brass, 0, 0.285, 0);
  put(lamp, cyl(0.03, 0.03, 0.04, 6), brass, 0, 0.325, 0);
  put(lamp, new THREE.TorusGeometry(0.045, 0.012, 4, 8), brass, 0, 0.385, 0);

  const light = new THREE.PointLight('#ffb45e', 1.1, 8, 2);
  lamp.add(light);
  lit(g);
  return { group: g, lamp, light };
}

// ---------- the keeper ----------
export function makeKeeper({ light = 1 } = {}) {
  const group = new THREE.Group();
  const coat = M('#2f4266'), lapel = M('#3a4f78'), rust = M('#8a5a2c'), patch = M('#4d4831'), scarf = M('#b5501f');
  const leather = M('#7a4526'), pouchM = M('#9a5a2a'), glove = M('#6b4630'), trouser = M('#3d3a26'), boot = M('#5a3d2b'), sole = M('#2c211b');
  const skin = M('#cf8d68'), nose = M('#c9785c'), dark = M('#24201f'), beard = M('#5e5a58'), frost = M('#8f8a85');
  const cuff = M('#272a37'), knit = M('#30344a'), glass = M('#3b4046', { roughness: 0.3 });
  const brass = metal(BRASS), steel = metal('#a9adb3'), keyIron = metal('#8a7440');
  const canvas = M('#8a7f55'), canvasLt = M('#978c60'), canvasDk = M('#6f6746'), paper = M('#d8c9a0'), paperDk = M('#ac9a72');

  // legs, pivoting at the hip
  const leg = s => {
    const p = pivot(group, s * 0.17, 0.62, 0);
    p.rotation.y = s * 0.12;
    put(p, cyl(0.15, 0.135, 0.34, 7), trouser, 0, -0.16, 0);
    put(p, cyl(0.15, 0.13, 0.3, 7), boot, 0, -0.4, 0);
    put(p, box(0.27, 0.13, 0.4), boot, 0, -0.535, 0.07);
    put(p, box(0.29, 0.04, 0.43), sole, 0, -0.6, 0.07);
    put(p, cyl(0.152, 0.148, 0.045, 7), leather, 0, -0.44, 0);
    put(p, box(0.02, 0.06, 0.07), brass, s * 0.15, -0.44, 0.03);
    return p;
  };
  const leftLeg = leg(1), rightLeg = leg(-1);

  // torso, pivoting at the waist; head, arms and pack ride on it
  const torso = pivot(group, 0, 0.62, 0);
  const T = (geo, m, x, y, z, r) => put(torso, geo, m, x, y - 0.62, z, r);
  T(cyl(0.365, 0.4, 0.36), coat, 0, 0.76, 0).scale.z = 0.8;
  T(cyl(0.34, 0.365, 0.48), coat, 0, 1.17, 0).scale.z = 0.8;
  T(cyl(0.19, 0.34, 0.08), coat, 0, 1.45, 0).scale.z = 0.8;
  T(cyl(0.375, 0.375, 0.075), leather, 0, 0.93, 0).scale.z = 0.8;
  T(box(0.13, 0.1, 0.03), brass, 0, 0.93, 0.285);
  T(box(0.07, 0.05, 0.036), leather, 0, 0.93, 0.285);
  for (const s of [-1, 1]) {
    T(box(0.06, 0.46, 0.02), leather, s * 0.17, 1.18, 0.268, [-0.04, 0, 0]);
    T(box(0.085, 0.07, 0.03), brass, s * 0.17, 1.3, 0.266);
    T(box(0.06, 0.46, 0.02), leather, s * 0.14, 1.18, -0.268, [0.04, 0, 0]);
    T(box(0.15, 0.2, 0.025), lapel, s * 0.095, 1.335, 0.258, [-0.05, 0, s * -0.42]);
  }
  for (const y of [1.12, 1.0]) T(cyl(0.022, 0.022, 0.015, 6), brass, 0.045, y, 0.272, [Math.PI / 2, 0, 0]);
  T(cyl(0.17, 0.21, 0.09, 7), scarf, 0, 1.47, 0).scale.z = 0.9;
  T(new THREE.ConeGeometry(0.14, 0.2, 4), scarf, 0, 1.37, 0.235, [Math.PI, Math.PI / 4, 0]).scale.z = 0.35;
  // the oilskin has seen weather
  for (const [x, y, z, w] of [[0.13, 0.66, 0.3, 0.11], [-0.17, 0.7, 0.295, 0.08], [-0.08, 1.06, 0.272, 0.06], [0.1, 0.68, -0.3, 0.1]]) T(box(w, 0.055, 0.012), rust, x, y, z);

  // right hip: oil can and wrench
  const can = pivot(torso, -0.37, 0.8 - 0.62, 0.2);
  put(can, cyl(0.065, 0.07, 0.16, 7), brass);
  put(can, cyl(0.02, 0.065, 0.05, 7), brass, 0, 0.105, 0);
  can.add(beam([0, 0.12, 0], [-0.1, 0.19, 0.03], 0.01, brass, 4), beam([0.02, 0.06, 0.07], [0.02, -0.04, 0.075], 0.01, brass, 4));
  put(can, box(0.05, 0.1, 0.02), leather, 0.03, 0.09, -0.03);
  const wrench = pivot(torso, -0.2, 0.8 - 0.62, 0.3);
  put(wrench, box(0.035, 0.19, 0.014), steel);
  put(wrench, box(0.075, 0.03, 0.014), steel, 0, -0.1, 0);
  for (const s of [-1, 1]) put(wrench, box(0.022, 0.04, 0.014), steel, s * 0.027, -0.13, 0);
  put(wrench, box(0.05, 0.05, 0.02), leather, 0, 0.1, -0.005);

  // left hip: spyglass, keys and pouch. There is one spyglass: it hangs in a loop on
  // his belt until his hand carries it to his eye, its draw tube sliding out on the way.
  const BELT = new THREE.Vector3(0.13, 0.84 - 0.62, 0.31);
  const spyglass = pivot(torso, BELT.x, BELT.y, BELT.z);
  put(spyglass, cyl(0.034, 0.034, 0.12, 7), leather);
  for (const y of [-0.07, 0.07]) put(spyglass, cyl(0.04, 0.04, 0.035, 7), brass, 0, y, 0);
  const tube = put(spyglass, cyl(0.028, 0.028, 0.09, 7), brass, 0, 0.1, 0);
  put(torso, box(0.09, 0.04, 0.02), leather, BELT.x, BELT.y + 0.02, BELT.z - 0.03);
  const keys = pivot(torso, 0.21, 0.74 - 0.62, 0.3);
  put(keys, box(0.025, 0.13, 0.012), leather, 0, 0.1, -0.01);
  put(keys, new THREE.TorusGeometry(0.035, 0.008, 4, 8), keyIron);
  for (const s of [-1, 1]) {
    const k = pivot(keys, s * 0.012, -0.03, 0.005 * s); k.rotation.z = s * 0.14;
    put(k, box(0.014, 0.11, 0.01), keyIron, 0, -0.055, 0);
    put(k, box(0.03, 0.026, 0.01), keyIron, 0.012, -0.1, 0);
  }
  const pouch = pivot(torso, 0.35, 0.9 - 0.62, 0.13); pouch.rotation.y = 1.0;
  put(pouch, box(0.13, 0.13, 0.07), leather);
  put(pouch, box(0.135, 0.06, 0.076), pouchM, 0, 0.04, 0);
  put(pouch, cyl(0.012, 0.012, 0.01, 6), brass, 0, 0.02, 0.04, [Math.PI / 2, 0, 0]);

  // arms, pivoting at the shoulder, with a forearm that bends at the elbow
  const arm = s => {
    const a = pivot(torso, s * 0.38, 0.75, 0);
    put(a, cyl(0.1, 0.13, 0.08, 7), patch, 0, 0.01, 0);
    put(a, cyl(0.115, 0.105, 0.3, 7), coat, 0, -0.18, 0);
    const fore = pivot(a, 0, -0.33, 0);
    put(fore, cyl(0.105, 0.1, 0.1, 7), coat, 0, -0.03, 0);
    put(fore, cyl(0.14, 0.1, 0.2, 7), glove, 0, -0.16, 0);
    put(fore, new THREE.IcosahedronGeometry(0.1, 0), glove, 0, -0.32, 0).scale.set(0.85, 1.15, 0.72);
    put(fore, box(0.04, 0.09, 0.05), glove, s * -0.07, -0.3, 0.04);
    return { arm: a, fore, hand: pivot(fore, 0, -0.32, 0) };
  };
  const L = arm(1), R = arm(-1);
  const REST = { a: [0, 0, 0.3], f: [-0.3, 0, -0.12] }; // left arm at his side
  R.arm.rotation.set(-0.55, 0, -0.2);
  R.fore.rotation.x = -1.6; // hand at chest height, so the lamp stands clear above his head

  // head, pivoting at the neck
  const head = pivot(torso, 0, 1.45 - 0.62, 0);
  const H = (geo, m, x, y, z, r) => put(head, geo, m, x, y - 1.45, z, r);
  H(cyl(0.2, 0.17, 0.3), skin, 0, 1.65, 0).scale.z = 0.95;
  H(new THREE.IcosahedronGeometry(0.052, 0), nose, 0, 1.64, 0.185).scale.set(1, 1, 1.15);
  H(cyl(0.205, 0.165, 0.17, 7), beard, 0, 1.53, 0.045).scale.z = 0.92;
  H(new THREE.ConeGeometry(0.165, 0.13, 6), beard, 0, 1.385, 0.07, [Math.PI, 0, 0]);
  H(new THREE.CylinderGeometry(0.207, 0.2, 0.13, 6, 1, true, Math.PI / 2, Math.PI), beard, 0, 1.71, 0).scale.z = 0.95; // hair below the cap, round the back
  for (let i = -2; i <= 2; i++) H(new THREE.ConeGeometry(0.045, 0.12, 3), frost, Math.sin(i * 0.5) * 0.15, 1.43 + Math.abs(i) * 0.02, 0.06 + Math.cos(i * 0.5) * 0.14, [Math.PI, i, 0]);
  for (const s of [-1, 1]) {
    H(box(0.04, 0.08, 0.06), skin, s * 0.2, 1.65, -0.02);
    H(box(0.03, 0.17, 0.1), beard, s * 0.186, 1.6, 0.06);
    H(box(0.035, 0.022, 0.012), dark, s * 0.075, 1.695, 0.172);
    H(box(0.1, 0.035, 0.045), dark, s * 0.078, 1.74, 0.168, [0, 0, s * 0.32]);
    H(box(0.11, 0.04, 0.05), frost, s * 0.055, 1.585, 0.178, [0, 0, s * -0.3]);
  }
  H(cyl(0.222, 0.215, 0.11, 12), cuff, 0, 1.84, 0);
  H(new THREE.SphereGeometry(0.212, 12, 3, 0, TAU, 0, Math.PI / 2), knit, 0, 1.89, 0).scale.y = 0.72;
  // goggles pushed up on the brow
  H(cyl(0.228, 0.228, 0.045, 12), leather, 0, 1.86, 0);
  H(box(0.05, 0.025, 0.03), brass, 0, 1.865, 0.225);
  for (const s of [-1, 1]) {
    H(cyl(0.062, 0.066, 0.055), brass, s * 0.078, 1.865, 0.215, [Math.PI / 2 - 0.2, 0, 0]);
    H(cyl(0.044, 0.044, 0.062), glass, s * 0.078, 1.865, 0.215, [Math.PI / 2 - 0.2, 0, 0]);
    H(box(0.02, 0.05, 0.04), brass, s * 0.228, 1.86, 0.02);
  }
  // where the spyglass sits at his left eye, in the head's own space
  const EYE = new THREE.Vector3(0.075, 1.695 - 1.45, 0.3), LEVEL = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));

  // backpack with a rolled chart across the top
  const backpack = pivot(torso, 0, 1.3 - 0.62, -0.27);
  const B = (geo, m, x, y, z, r) => put(backpack, geo, m, x, y - 1.3, z + 0.31, r);
  B(box(0.5, 0.5, 0.25), canvas, 0, 1.1, -0.42);
  B(box(0.52, 0.2, 0.27), canvasLt, 0, 1.27, -0.425);
  B(box(0.36, 0.2, 0.07), canvasDk, 0, 0.98, -0.575);
  B(box(0.38, 0.07, 0.08), canvasLt, 0, 1.06, -0.578);
  for (const s of [-1, 1]) {
    B(box(0.045, 0.3, 0.02), leather, s * 0.11, 1.22, -0.562);
    B(box(0.06, 0.045, 0.025), brass, s * 0.11, 1.14, -0.566);
    B(box(0.03, 0.1, 0.02), leather, s * 0.09, 1.02, -0.62);
    B(box(0.042, 0.032, 0.022), brass, s * 0.09, 0.99, -0.624);
    B(box(0.08, 0.2, 0.17), canvasDk, s * 0.285, 0.98, -0.42);
    B(box(0.09, 0.06, 0.18), canvasLt, s * 0.287, 1.07, -0.42);
    B(cyl(0.077, 0.077, 0.02), paperDk, s * 0.32, 1.44, -0.42, [0, 0, Math.PI / 2]);
    B(new THREE.TorusGeometry(0.078, 0.012, 4, 8), leather, s * 0.13, 1.44, -0.42, [0, Math.PI / 2, 0]);
    B(box(0.04, 0.02, 0.05), brass, s * 0.13, 1.52, -0.42);
  }
  B(cyl(0.07, 0.07, 0.64), paper, 0, 1.44, -0.42, [0, 0, Math.PI / 2]);

  // the staff stands upright in his right hand, its foot on the ground
  const staff = makeStaff();
  group.updateMatrixWorld(true);
  const at = R.hand.getWorldPosition(new THREE.Vector3());
  staff.group.quaternion.copy(R.hand.getWorldQuaternion(new THREE.Quaternion())).invert();
  staff.group.scale.setScalar(at.y / GRIP);
  R.hand.add(staff.group);
  lit(group);

  const base = staff.light.intensity;
  let level = light, shown = true, lift = 0;

  // Reaching for the spyglass. The left arm is two bones, shoulder to elbow to hand:
  // reach() turns them so the hand comes to a point in the torso's space, the elbow
  // kept out and down.
  const SHOULDER = L.arm.position.clone(), UPPER = L.fore.position.length(), LOWER = L.hand.position.length();
  const DOWN = new THREE.Vector3(0, -1, 0), POLE = new THREE.Vector3(0.8, -0.5, -0.35);
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion();
  function reach(target, qa, qf) {
    const d = v1.copy(target).sub(SHOULDER), dist = Math.min(d.length(), UPPER + LOWER - 0.004);
    d.normalize();
    const cos = (UPPER * UPPER + dist * dist - LOWER * LOWER) / (2 * UPPER * dist), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    const out = v2.copy(POLE).addScaledVector(d, -POLE.dot(d)).normalize();
    const elbow = v3.copy(d).multiplyScalar(UPPER * cos).addScaledVector(out, UPPER * sin);
    const fore = v2.copy(d).multiplyScalar(dist).sub(elbow).normalize();
    qa.setFromUnitVectors(DOWN, v1.copy(elbow).normalize());
    qf.setFromUnitVectors(DOWN, fore.applyQuaternion(q1.copy(qa).invert()));
  }
  const restA = new THREE.Quaternion().setFromEuler(new THREE.Euler(...REST.a)), restF = new THREE.Quaternion().setFromEuler(new THREE.Euler(...REST.f));
  const qa = new THREE.Quaternion(), qf = new THREE.Quaternion(), eyeQ = new THREE.Quaternion(), eyeP = new THREE.Vector3(), at2 = new THREE.Vector3(), grip = new THREE.Vector3();
  const HOLD_BELT = new THREE.Vector3(0.035, 0.07, 0.06), HOLD_EYE = new THREE.Vector3(0.07, -0.06, 0.02); // the hand, measured from the spyglass
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // three beats: the hand goes to the belt, draws the spyglass up out of its loop, and carries it to his eye
  const GRASP = 0.3, DRAWN = 0.42;
  function carry() {
    const drawn = ease(GRASP, DRAWN, lift), up = ease(DRAWN, 1, lift), arc = Math.sin(Math.PI * up);
    // the eye end of the carry follows his head, wherever it is turned
    eyeP.copy(EYE).applyQuaternion(head.quaternion).add(head.position);
    eyeQ.copy(head.quaternion).multiply(LEVEL);
    spyglass.position.copy(BELT);
    spyglass.position.y += 0.07 * drawn;
    spyglass.position.lerp(eyeP, up);
    spyglass.position.x += 0.05 * arc; spyglass.position.z += 0.14 * arc; // out round his chest
    spyglass.quaternion.identity().slerp(eyeQ, up);
    spyglass.scale.setScalar(1 + 0.25 * up);
    tube.position.y = 0.1 + 0.065 * ease(0.45, 1, up);
    reach(at2.copy(spyglass.position).add(grip.copy(HOLD_BELT).lerp(HOLD_EYE, up)), qa, qf);
    const k = ease(0, GRASP, lift);
    L.arm.quaternion.copy(restA).slerp(qa, k);
    L.fore.quaternion.copy(restF).slerp(qf, k);
  }
  const keeper = {
    group, staff, eye: 1.72, headYaw: 0,
    parts: { head, torso, backpack, leftLeg, rightLeg, leftArm: L.arm, rightArm: R.arm, leftForearm: L.fore, rightForearm: R.fore, leftHand: L.hand, rightHand: R.hand },
    setLight(k) { level = k; },
    raise(k) { lift = k; carry(); },
    show(on) {
      if (on === shown) return;
      shown = on;
      group.traverse(o => { if (o.isMesh) o.visible = on; });
      if (!on) staff.light.intensity = 0;
    },
    update(t) {
      if (!shown) return;
      const b = Math.sin(t * 1.5);
      torso.scale.set(1 + 0.008 * b, 1 + 0.01 * b, 1 + 0.02 * b);
      // he looks down to his hip as he reaches, and up again as the spyglass comes away
      const glance = Math.sin(Math.PI * Math.min(1, lift / 0.5));
      head.rotation.set(0.02 * b + 0.36 * glance, keeper.headYaw + 0.1 * Math.sin(t * 0.37) * (1 - glance) + 0.28 * glance, 0);
      if (lift > 0) carry();
      staff.light.intensity = base * level * (1 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 2.1));
    },
  };
  keeper.raise(0);
  return keeper;
}
