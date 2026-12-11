// The small things that make the bay look lived in: mist lying on the water, gulls,
// smoke from the town's chimneys, channel buoys, a jetty with boats moored off it,
// rocks and reeds along the shore, fireflies in the woods and moths at the lantern.
// None of it does anything. It is all there to be noticed, so there is a little of
// each and none of it sits on an island or in the way of the arrival.
import * as THREE from '../vendor/three.min.js';
import { rng, curve } from './util.js';
import { height, slope, inland, LANTERN, SLOTS, APPROACH, RAMP } from './terrain.js';

const std = (color, o = {}) => curve(new THREE.MeshStandardMaterial({ color, roughness: 0.82, flatShading: true, ...o }));
const offIslands = (x, z, gap) => SLOTS.every(s => Math.hypot(x - s.x, z - s.z) > s.r + gap);
// how far a point is from the line you arrive along
function offApproach(x, z) {
  let best = Infinity;
  for (let i = 1; i < APPROACH.length; i++) {
    const [ax, az] = APPROACH[i - 1], [bx, bz] = APPROACH[i], ex = bx - ax, ez = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return best;
}
const FOG = () => ({ uFogNear: { value: 200 }, uFogFar: { value: 640 }, uFogColor: { value: new THREE.Color() } });

// a small open boat's hull, bow toward +z; the working boats and the moored ones share it
export function hullGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.55); s.quadraticCurveTo(0.26, 0.2, 0.24, -0.45); s.lineTo(-0.24, -0.45); s.quadraticCurveTo(-0.26, 0.2, 0, 0.55);
  const hull = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  hull.rotateX(Math.PI / 2); hull.translate(0, 0.16, 0);
  return hull;
}

// the ferry that works the sea lane: a long hull, a lit saloon, a wheelhouse and a red funnel
export function ferryBody() {
  const hull = new THREE.Mesh(hullGeometry(), std('#f2efe8', { flatShading: false, roughness: 0.5 }));
  hull.scale.set(2.1, 2.0, 3.1); hull.castShadow = true;
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 2.5), std('#1d3a6b')); band.position.set(0, 0.2, 0.05);
  const saloon = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.26, 1.7), std('#e9e4d8')); saloon.position.set(0, 0.47, -0.1);
  const lit = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a').multiplyScalar(2.4) })); lit.position.set(0, 0.49, -0.1);
  const wheel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), std('#e9e4d8')); wheel.position.set(0, 0.7, 0.4);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 10), std('#b8281f')); funnel.position.set(0, 0.78, -0.45);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a').multiplyScalar(6) })); lamp.position.set(0, 0.9, 0.4);
  return [hull, band, saloon, lit, wheel, funnel, lamp];
}

// ---------- mist lying on the water ----------
function mistBanks(r) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.scale(1, 0.4); // soft round puffs, squashed into a low bank
  for (let i = 0; i < 26; i++) {
    const x = 44 + r() * 168, y = (32 + (r() - 0.5) * 10) / 0.4, rad = 12 + r() * 22;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, 'rgba(255,255,255,0.17)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 160);
  }
  const material = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.4 });
  const banks = [];
  for (let i = 0; i < 4000 && banks.length < 11; i++) {
    const x = -190 + r() * 190, z = -205 + r() * 222;
    if (height(x, z) > -2.4 || !offIslands(x, z, 13) || offApproach(x, z) < 17) continue;
    if (Math.hypot(x - LANTERN.x, z - LANTERN.z) < 34 || banks.some(b => Math.hypot(b.x0 - x, b.z0 - z) < 34)) continue;
    const s = new THREE.Sprite(material);
    s.scale.set(36 + r() * 22, 6 + r() * 4, 1);
    s.position.set(x, 1.6 + r() * 1.4, z);
    Object.assign(s, { x0: x, z0: z, ph: r() * 6.28 });
    banks.push(s);
  }
  return { banks, material };
}

// ---------- gulls ----------
function gulls(r) {
  const geo = new THREE.BufferGeometry();
  // two wings raised at the tips; flattening and inverting them along y is the wingbeat
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    0, 0, 0.14, 0, 0, -0.1, 0.52, 0.2, -0.04,
    0, 0, 0.14, -0.52, 0.2, -0.04, 0, 0, -0.1,
  ]), 3));
  geo.computeVertexNormals();
  const flocks = [
    { x: -34, z: -150, rad: 24, y: 31, n: 7, w: 0.2 },   // over the east headland
    { x: -104, z: -72, rad: 36, y: 23, n: 6, w: -0.15 }, // wheeling over the middle of the bay
    { x: -34, z: 22, rad: 17, y: 16, n: 5, w: 0.26 },    // off the town
  ];
  const birds = flocks.flatMap(f => Array.from({ length: f.n }, () => ({ f, a: r() * 6.28, dr: (r() - 0.5) * 9, dy: (r() - 0.5) * 4, beat: 5 + r() * 2.5, ph: r() * 6.28, lag: r() * 0.5 })));
  const mesh = new THREE.InstancedMesh(geo, curve(new THREE.MeshStandardMaterial({ color: '#dedbd3', roughness: 0.9, side: THREE.DoubleSide, flatShading: true })), birds.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  function update(t) {
    birds.forEach((b, i) => {
      const { f } = b, a = b.a + t * f.w * (1 + b.lag * 0.2), rad = f.rad + b.dr + 3 * Math.sin(t * 0.21 + b.ph);
      p.set(f.x + Math.cos(a) * rad, f.y + b.dy + 1.5 * Math.sin(t * 0.33 + b.ph), f.z + Math.sin(a) * rad);
      // nose along the circle, banked into it; gulls glide more than they flap
      e.set(0, -a + (f.w > 0 ? 0 : Math.PI), (f.w > 0 ? 0.3 : -0.3), 'YXZ'); q.setFromEuler(e);
      const glide = Math.sin(t * 0.4 + b.ph * 3) > 0.25;
      s.set(1.5, glide ? 0.55 : Math.sin(t * b.beat + b.ph) * 1.3, 1.5);
      m4.compose(p, q, s); mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}

// ---------- chimney smoke ----------
function smoke(spots, r) {
  const chimneys = spots.filter((_, i) => i % 5 === 2), PUFFS = 8;
  const pos = new Float32Array(chimneys.length * PUFFS * 3), ph = new Float32Array(chimneys.length * PUFFS);
  chimneys.forEach((c, i) => { for (let k = 0; k < PUFFS; k++) { const o = i * PUFFS + k; pos.set([c.x, c.h + 1.9, c.z], o * 3); ph[o] = k / PUFFS + r() * 0.13; } });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const uniforms = { ...FOG(), uTime: { value: 0 }, uScale: { value: 500 }, uColor: { value: new THREE.Color('#b9bfd0') } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute float aPhase; uniform float uTime, uScale, uFogNear, uFogFar; varying float vA; varying float vFog;
      void main(){
        float life = fract(uTime * 0.085 + aPhase);
        // straight up off the roof, then leaning away on the breeze as it thins
        vec3 p = position + vec3(1.3 * life * life + 0.12 * sin(uTime * 0.7 + aPhase * 31.0) * life, 3.2 * life, 0.5 * life * life);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.28 + 1.3 * life) * uScale / -mv.z;
        vA = smoothstep(0.0, 0.1, life) * (1.0 - life) * 0.34;
        vFog = smoothstep(uFogNear, uFogFar, -mv.z);
      }`,
    fragmentShader: `uniform vec3 uColor, uFogColor; varying float vA; varying float vFog;
      void main(){
        float a = smoothstep(0.5, 0.08, length(gl_PointCoord - 0.5)) * vA;
        gl_FragColor = vec4(mix(uColor, uFogColor, vFog), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  points.frustumCulled = false;
  return { points, uniforms };
}

// ---------- fireflies in the woods, moths at the lantern ----------
function sparks(r, flame) {
  const pos = [], ph = [], kind = [];
  // fireflies keep to the edge of the woods, just back from the shore
  for (let i = 0; i < 9000 && ph.length < 150; i++) {
    const x = -245 + r() * 290, z = -150 + r() * 215, d = inland(x, z);
    if (d < 3 || d > 38) continue;
    const h = height(x, z);
    if (h < 0.8 || h > 14 || slope(x, z) > 0.9) continue;
    pos.push(x, h + 0.4 + r() * 1.6, z); ph.push(r()); kind.push(0);
  }
  // and a couple drift over each island's trees
  for (const s of SLOTS) for (let k = 0; k < 2; k++) {
    const a = r() * 6.28, rad = s.r * (0.7 + 0.2 * r()), x = s.x + Math.cos(a) * rad, z = s.z + Math.sin(a) * rad, h = height(x, z);
    if (h > 0.4) { pos.push(x, h + 0.5 + r() * 1.2, z); ph.push(r()); kind.push(0); }
  }
  // moths circle the glass: x holds how far out, y how high
  for (let i = 0; i < 14; i++) { pos.push(5.6 + r() * 2.6, 9 + r() * 22, 0); ph.push(r()); kind.push(1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(ph), 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(kind), 1));
  const uniforms = { ...FOG(), uTime: { value: 0 }, uScale: { value: 500 }, uNight: { value: 1 }, uLamp: { value: new THREE.Vector3(flame.x, 0, flame.z) } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aPhase, aKind; uniform float uTime, uScale, uNight, uFogNear, uFogFar; uniform vec3 uLamp; varying float vA; varying vec3 vC;
      void main(){
        float ph = aPhase, size; vec3 p;
        if (aKind > 0.5) {
          float a = uTime * (0.3 + ph * 0.45) + ph * 50.0, rad = position.x + 0.7 * sin(uTime * 1.3 + ph * 20.0);
          p = uLamp + vec3(cos(a) * rad, position.y + 0.8 * sin(uTime * 1.9 + ph * 31.0), sin(a) * rad);
          vA = 0.7; size = 0.17; vC = vec3(1.0, 0.9, 0.72) * 1.6;
        } else {
          p = position + vec3(sin(uTime * 0.5 + ph * 17.0), 0.35 * sin(uTime * 0.8 + ph * 29.0), cos(uTime * 0.4 + ph * 11.0)) * 0.7;
          vA = smoothstep(0.35, 1.0, sin(uTime * (0.9 + ph) + ph * 40.0)) * uNight; size = 0.15; vC = vec3(0.78, 1.0, 0.42) * 3.0;
        }
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(size * uScale / -mv.z, 1.6);
        vA *= 1.0 - smoothstep(uFogNear, uFogFar, -mv.z);
      }`,
    fragmentShader: `varying float vA; varying vec3 vC;
      void main(){
        float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(vC * a * a * vA, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  points.frustumCulled = false;
  return { points, uniforms };
}

// ---------- channel buoys: red to one side of the way in, green to the other ----------
export const BUOYS = [
  [-99, -200, 0], [-75, -200, 1], [-102, -162, 0], [-80, -162, 1], [-106, -129, 0], [-84, -129, 1],
  [-109, -68, 0], [-83, -76, 1], [-57.3, -37.2, 0], [-49.9, -46.6, 1], [-47.8, -29.8, 0], [-40.4, -39.2, 1],
];
function buoys(r) {
  const parts = [new THREE.CylinderGeometry(0.3, 0.36, 0.34, 8), new THREE.CylinderGeometry(0.05, 0.05, 0.7, 5), new THREE.ConeGeometry(0.17, 0.3, 6)];
  parts[0].translate(0, 0.1, 0); parts[1].translate(0, 0.6, 0); parts[2].translate(0, 1.05, 0);
  const body = new THREE.InstancedMesh(THREE.mergeGeometries(parts), std('#ffffff', { flatShading: false, roughness: 0.55 }), BUOYS.length);
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial(), BUOYS.length);
  body.instanceMatrix.setUsage(THREE.DynamicDrawUsage); lamps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  body.castShadow = true; body.frustumCulled = lamps.frustumCulled = false;
  const paint = [new THREE.Color('#c4372b'), new THREE.Color('#2f8f5b')], lit = [new THREE.Color('#ff4a36').multiplyScalar(7), new THREE.Color('#4dffa0').multiplyScalar(5)], dark = new THREE.Color('#1a1a1a');
  const ph = BUOYS.map(() => r() * 6.28);
  BUOYS.forEach(([, , side], i) => body.setColorAt(i, paint[side]));
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(0.85, 0.85, 0.85), top = new THREE.Vector3();
  function update(t) {
    BUOYS.forEach(([x, z, side], i) => {
      p.set(x, 0.03 * Math.sin(t * 1.7 + ph[i]), z);
      e.set(0.09 * Math.sin(t * 1.1 + ph[i]), ph[i], 0.09 * Math.sin(t * 0.9 + ph[i] * 2)); q.setFromEuler(e);
      m4.compose(p, q, s); body.setMatrixAt(i, m4);
      m4.compose(top.set(0, 1.26, 0).applyQuaternion(q).multiplyScalar(0.85).add(p), q, s); lamps.setMatrixAt(i, m4);
      // each flashes once every few seconds, out of step with its neighbours
      lamps.setColorAt(i, (t * 0.4 + ph[i]) % 1 < 0.22 ? lit[side] : dark);
    });
    body.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
    lamps.instanceColor.needsUpdate = true;
  }
  return { meshes: [body, lamps], update };
}

// ---------- the jump ramp at the end of the way in ----------
// A timber ski-jump on pilings, square to the lantern on the keeper's line of sight. The
// run in goes up it and off the lip, and the jump is what carries you up to the keeper.
// Its deck curves up from the water and is steepest at the lip, which is painted in the
// buoys' red and white and lit by a lamp either side.
export function rampProfile(u) { return RAMP.h * u * u; } // height of the deck at u, 0 at the foot to 1 at the lip
function jumpRamp() {
  const L = RAMP.r0 - RAMP.r1, W = RAMP.w, N = 10, DIP = 0.45, SEABED = -3.6;
  const parts = [];
  const box = (sx, sy, sz, x, y, z, rz, color, ry = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  const yAt = x => rampProfile(x / L) - DIP * (1 - x / L);
  for (let i = 0; i < N; i++) {
    const x0 = L * i / N, x1 = L * (i + 1) / N, y0 = yAt(x0), y1 = yAt(x1), len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    box(len + 0.04, 0.24, W, mx, my - 0.12, 0, a, i % 2 ? '#9b6b3e' : '#8a5d35'); // deck planks
    for (const z of [-W / 2, W / 2]) box(len + 0.04, 0.3, 0.22, mx, my + 0.2, z, a, '#5e3e24'); // side rails
    // pilings and the bracing between them, wherever the deck stands clear of the water
    if (y1 > 0.2) for (const z of [-W / 2 + 0.25, W / 2 - 0.25]) {
      const h = y1 - SEABED; box(0.32, h, 0.32, x1, SEABED + h / 2, z, 0, '#4a3220');
      if (i > 0 && yAt(x0) > 0.2) { const b = Math.hypot(x1 - x0, y1 - 0.4); box(b, 0.14, 0.16, mx, (y1 - 0.2) / 2 + 0.1, z, Math.atan2(y1 - 0.4, x1 - x0), '#4a3220'); }
    }
  }
  // the lip, in red and white
  const yl = yAt(L), al = Math.atan2(yAt(L) - yAt(L - 0.2), 0.2);
  for (let k = 0; k < 6; k++) box(0.34, 0.36, W / 6, L - 0.1, yl - 0.05, -W / 2 + W / 12 + k * W / 6, al, k % 2 ? '#f2efe8' : '#c4372b');
  // a lamp post either side of the lip
  for (const z of [-W / 2 - 0.7, W / 2 + 0.7]) { box(0.16, yl + 0.95 - SEABED, 0.16, L - 1.2, (yl + 0.95 + SEABED) / 2, z, 0, '#2d2a28'); box(0.42, 0.1, 0.42, L - 1.2, yl + 0.97, z, 0, '#2d2a28'); }
  const body = new THREE.Mesh(THREE.mergeGeometries(parts), std('#ffffff', { vertexColors: true }));
  body.castShadow = true; body.receiveShadow = true;
  const lampGeo = THREE.mergeGeometries([-1, 1].map(sg => { const g = new THREE.BoxGeometry(0.3, 0.36, 0.3); g.translate(L - 1.2, yl + 0.75, sg * (W / 2 + 0.7)); return g; }));
  const lamps = new THREE.Mesh(lampGeo, curve(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb45e').multiplyScalar(1.7) })));
  const group = new THREE.Group(); group.add(body, lamps);
  // stand it at its foot, pointing at the lantern
  const fx = Math.sin(RAMP.a) * RAMP.r0, fz = -Math.cos(RAMP.a) * RAMP.r0;
  group.position.set(fx, 0, fz);
  group.rotation.y = Math.atan2(-Math.cos(RAMP.a), -Math.sin(RAMP.a));
  const lip = { x: Math.sin(RAMP.a) * RAMP.r1, z: -Math.cos(RAMP.a) * RAMP.r1 };
  return { group, lip };
}

// ---------- the town's jetty, and the boats moored off it ----------
export const JETTY_X = -41;
function jetty(r) {
  const JX = JETTY_X;
  let shore = 32; while (shore > 5 && height(JX, shore) > 0.05) shore -= 0.25; // where the south shore meets the water here
  const z0 = shore + 1.6, z1 = shore - 9, wood = std('#7a5c3e'), dark = std('#4a3424');
  const parts = [new THREE.BoxGeometry(1.05, 0.08, z0 - z1)];
  parts[0].translate(JX, 0.46, (z0 + z1) / 2);
  const piles = [];
  for (let z = z1 + 0.3; z < shore; z += 1.8) for (const sx of [-0.45, 0.45]) { const p = new THREE.CylinderGeometry(0.06, 0.07, 1.5, 6); p.translate(JX + sx, -0.1, z); piles.push(p); }
  const deck = new THREE.Mesh(parts[0], wood), legs = new THREE.Mesh(THREE.mergeGeometries(piles), dark);
  const lampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a').multiplyScalar(6) });
  const lamps = [z1 + 0.4, (z0 + z1) / 2].flatMap(z => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.0, 5), dark); post.position.set(JX + 0.45, 1.0, z);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), lampGlow); bulb.position.set(JX + 0.45, 1.54, z);
    return [post, bulb];
  });
  for (const m of [deck, legs]) { m.castShadow = true; m.receiveShadow = true; }
  // a handful of boats lie to moorings either side, swinging a little
  const spots = [[-3.2, 1.2], [3.0, 3.4], [-5.8, 5.0], [6.4, 0.6], [-2.6, 7.6]].map(([dx, dz]) => ({ x: JX + dx, z: z1 + dz - 1, yaw: r() * 6.28, ph: r() * 6.28 }));
  const boats = new THREE.InstancedMesh(hullGeometry(), std('#ffffff', { flatShading: false, roughness: 0.55 }), spots.length);
  boats.instanceMatrix.setUsage(THREE.DynamicDrawUsage); boats.castShadow = true; boats.frustumCulled = false;
  ['#f2efe8', '#c9433a', '#2c5d8a', '#e0b13e', '#f2efe8'].forEach((c, i) => boats.setColorAt(i, new THREE.Color(c)));
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1.05, 1.05, 1.05);
  function update(t) {
    spots.forEach((b, i) => {
      p.set(b.x, 0.02 + 0.02 * Math.sin(t * 1.6 + b.ph), b.z);
      e.set(0.03 * Math.sin(t * 1.3 + b.ph), b.yaw + 0.22 * Math.sin(t * 0.17 + b.ph), 0.05 * Math.sin(t * 1.1 + b.ph * 2)); q.setFromEuler(e);
      m4.compose(p, q, s); boats.setMatrixAt(i, m4);
    });
    boats.instanceMatrix.needsUpdate = true;
  }
  return { meshes: [deck, legs, ...lamps, boats], update, clear: [{ x: JX, z: shore, r: 3.5 }, { x: JX, z: shore + 3, r: 3 }], x: JX, z0, z1 };
}

// ---------- rocks at the waterline ----------
function rocks(r, keepOff) {
  const at = [];
  for (let i = 0; i < 60000 && at.length < 150; i++) {
    let x, z;
    if (at.length < 14) { const a = r() * 6.28, d = 9.5 + r() * 4.5; x = LANTERN.x + Math.cos(a) * d; z = LANTERN.z + Math.sin(a) * d; } // round the lantern's point
    else { x = -215 + r() * 240; z = -168 + r() * 200; const d = inland(x, z); if (d < -1 || d > 6) continue; } // the mainland's edge
    const h = height(x, z);
    if (h < -0.8 || h > 0.45 || keepOff(x, z)) continue;
    // they lie in falls, a big one with smaller ones about it
    const big = 0.5 + Math.pow(r(), 1.6) * 1.0;
    at.push({ x, z, h, s: big });
    for (let k = 0; k < 2 && at.length < 150; k++) { const nx = x + (r() - 0.5) * 3 * big, nz = z + (r() - 0.5) * 3 * big, nh = height(nx, nz); if (nh > -0.8 && nh < 0.45 && !keepOff(nx, nz)) at.push({ x: nx, z: nz, h: nh, s: big * (0.3 + r() * 0.3) }); }
  }
  const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), std('#ffffff', { roughness: 0.95 }), at.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), tones = ['#7d7569', '#6a645b', '#8b8478', '#5d5952'].map(c => new THREE.Color(c));
  at.forEach((k, i) => {
    e.set(r() * 6.28, r() * 6.28, r() * 6.28); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(k.x, Math.max(k.h, -0.35) + 0.08 * k.s, k.z), q, new THREE.Vector3(k.s * (0.8 + r() * 0.5), k.s * (0.5 + r() * 0.3), k.s * (0.8 + r() * 0.5)));
    mesh.setMatrixAt(i, m4); mesh.setColorAt(i, tones[Math.floor(r() * tones.length)]);
  });
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

// ---------- reeds in the sheltered shallows ----------
function reeds(r, keepOff) {
  const blades = [];
  for (let i = 0; i < 7; i++) {
    const h = 0.9 + r() * 0.7, b = new THREE.ConeGeometry(0.045, h, 3);
    b.translate(0, h / 2, 0); b.rotateZ((r() - 0.5) * 0.5); b.rotateY(r() * 6.28); b.translate((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3);
    blades.push(b);
  }
  const at = [];
  const wet = h => h > -0.55 && h < 0.06;
  for (let i = 0; i < 60000 && at.length < 280; i++) {
    const x = -200 + r() * 215, z = -100 + r() * 130, d = inland(x, z);
    if (d < -1 || d > 5) continue;
    const h = height(x, z);
    if (!wet(h) || slope(x, z) > 0.75 || keepOff(x, z)) continue;
    // reeds grow in beds: a new clump brings its neighbours
    at.push({ x, z, h });
    for (let k = 0; k < 6 && at.length < 280; k++) { const nx = x + (r() - 0.5) * 3.2, nz = z + (r() - 0.5) * 3.2, nh = height(nx, nz); if (wet(nh) && !keepOff(nx, nz)) at.push({ x: nx, z: nz, h: nh }); }
  }
  const mesh = new THREE.InstancedMesh(THREE.mergeGeometries(blades), std('#ffffff'), at.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), tones = ['#7f9a48', '#6d8a3e', '#93a455', '#a39a58'].map(c => new THREE.Color(c));
  at.forEach((k, i) => {
    const s = 0.8 + r() * 0.7;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
    m4.compose(new THREE.Vector3(k.x, Math.max(k.h, -0.3) - 0.05, k.z), q, new THREE.Vector3(s, s, s));
    mesh.setMatrixAt(i, m4); mesh.setColorAt(i, tones[Math.floor(r() * tones.length)]);
  });
  mesh.castShadow = true;
  return mesh;
}

// spots: the town's houses ({ x, z, h }); flame: where the lantern's flame is
// ---------- the tall ship ----------
// A three-master riding at anchor in the roads beyond the islands, under the moon. The
// model was generated as a textured mesh and converted by tools/glb-to-facets.py to the
// bay's own form: one flat colour to a face. It arrives after the bay is up.
const SHIP = { x: -128, z: -172, turn: 0.66, size: 8.6, draught: 0.92 };
function tallShip() {
  const group = new THREE.Group();
  group.position.set(SHIP.x, 0, SHIP.z);
  group.rotation.y = SHIP.turn;
  const hull = new THREE.Group();
  group.add(hull);
  fetch('assets/models/ship.bin').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(buf => {
    const head = new DataView(buf), n = head.getUint32(4, true), k = head.getFloat32(8, true) / 32767 * SHIP.size;
    const q = new Int16Array(buf, 12, n * 9), tint = new Uint8Array(buf, 12 + n * 18, n * 4), c = new THREE.Color();
    const parts = [[], []], colours = [];
    for (let i = 0; i < n; i++) {
      const lit = tint[i * 4 + 3] > 0;
      for (let j = 0; j < 9; j++) parts[lit ? 1 : 0].push(q[i * 9 + j] * k);
      if (!lit) { c.setRGB(tint[i * 4] / 255, tint[i * 4 + 1] / 255, tint[i * 4 + 2] / 255, THREE.SRGBColorSpace); for (let j = 0; j < 3; j++) colours.push(c.r, c.g, c.b); }
    }
    const body = new THREE.BufferGeometry();
    body.setAttribute('position', new THREE.Float32BufferAttribute(parts[0], 3));
    body.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    body.computeVertexNormals();
    const lamps = new THREE.BufferGeometry();
    lamps.setAttribute('position', new THREE.Float32BufferAttribute(parts[1], 3));
    const timber = new THREE.Mesh(body, curve(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })));
    timber.castShadow = true;
    hull.add(timber, new THREE.Mesh(lamps, curve(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb45e').multiplyScalar(2.6), side: THREE.DoubleSide }))));
    hull.position.y = -SHIP.draught;
  }).catch(() => {}); // the bay is whole without her
  function update(t) {
    hull.rotation.z = 0.02 * Math.sin(t * 0.55);
    hull.rotation.x = 0.012 * Math.sin(t * 0.41 + 1);
    group.position.y = 0.06 * Math.sin(t * 0.7);
  }
  return { group, update, x: SHIP.x, z: SHIP.z };
}

export function makeLife({ spots, flame }) {
  const r = rng(77);
  const mist = mistBanks(r), birds = gulls(r), chimneys = smoke(spots, r), glow = sparks(r, flame), marks = buoys(r), pier = jetty(r), ship = tallShip(), ramp = jumpRamp();
  const keepOff = (x, z) => Math.abs(x - pier.x) < 3 && z > pier.z1 - 2 && z < pier.z0 + 1;
  const objects = [...mist.banks, birds.mesh, chimneys.points, glow.points, ...marks.meshes, ...pier.meshes, rocks(r, keepOff), reeds(r, keepOff), ship.group, ramp.group];
  const tint = new THREE.Color();
  // air: { fog, dusk, glass, scale } — the scene's haze, how far into dusk it is, how far the
  // spyglass is raised, and how many pixels one unit covers at one unit's distance
  function update(t, air) {
    const { fog, dusk, glass, scale } = air;
    mist.material.color.copy(fog.color).lerp(tint.set('#ffffff'), 0.3);
    mist.material.opacity = 0.42 * (1 - glass); // the spyglass looks through clear air
    mist.banks.forEach(s => { s.position.x = s.x0 + 5 * Math.sin(t * 0.03 + s.ph); s.position.z = s.z0 + 3 * Math.cos(t * 0.021 + s.ph); });
    birds.update(t); marks.update(t); pier.update(t); ship.update(t);
    for (const u of [chimneys.uniforms, glow.uniforms]) {
      u.uTime.value = t; u.uScale.value = scale;
      u.uFogNear.value = fog.near; u.uFogFar.value = fog.far; u.uFogColor.value.copy(fog.color);
    }
    chimneys.uniforms.uColor.value.set('#c3c8d6').multiplyScalar(1 - 0.5 * dusk);
    glow.uniforms.uNight.value = Math.min(1, Math.max(0, (dusk - 0.2) / 0.25)); // fireflies come out as the light goes
  }
  return { objects, update, clear: pier.clear, ship, ramp };
}
