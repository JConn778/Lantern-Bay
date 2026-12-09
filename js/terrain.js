// The land: one height function for the mainland, the lantern's headland and the
// islands, meshed on a grid that is dense in the bay and sparse toward the horizon.
import * as THREE from '../vendor/three.min.js';
import { fbm, noise2, smoothstep, clamp, curve } from './util.js';

export const SEABED = -3.4;

// Island slots, in the order projects fill them (oldest first): a clockwise loop
// round the bay that ends in the middle. r = radius, top = plateau height,
// plat = fraction of the radius that stays flat for the island's model.
export const SLOTS = [
  { x: -46, z: -22, r: 7.5, top: 2.4, plat: 0.36, seed: 3 },   // 1
  { x: -42, z: 6, r: 8, top: 1.1, plat: 0.6, seed: 11, ground: 'sand' }, // 2
  { x: -26, z: 26, r: 7.5, top: 1.4, plat: 0.6, seed: 5, ground: 'paving' },    // 3
  { x: -6, z: 30, r: 7.5, top: 1.5, plat: 0.55, seed: 9 },     // 4
  { x: 20, z: 24, r: 7.5, top: 3.6, plat: 0.4, seed: 13 },     // 5
  { x: 38, z: 10, r: 7, top: 1.6, plat: 0.5, seed: 17 },       // 6
  { x: 48, z: -12, r: 7.5, top: 1.5, plat: 0.55, seed: 19 },   // 7
  { x: 8, z: -26, r: 7.5, top: 1.3, plat: 0.5, seed: 23, ground: 'sand' },     // 8
  { x: -20, z: -24, r: 7.5, top: 1.6, plat: 0.6, seed: 29 },   // 9
  { x: -12, z: 4, r: 11.5, top: 1.5, plat: 0.66, seed: 31 },   // 10
  { x: -44, z: 38, r: 7, top: 1.4, plat: 0.55, seed: 37 },     // 11
  { x: -17, z: 49, r: 7, top: 1.3, plat: 0.55, seed: 41, ground: 'sand' }, // 12
  { x: 13, z: 47, r: 7, top: 1.5, plat: 0.55, seed: 43 },      // 13
  { x: 41, z: 37, r: 7, top: 1.4, plat: 0.55, seed: 47 },      // 14
];

export const LANTERN = { x: 31, z: -27, top: 4.2 };

function islandHeight(x, z, s) {
  const dx = x - s.x, dz = z - s.z;
  const d = Math.hypot(dx, dz);
  const a = Math.atan2(dz, dx);
  const wobble = 1 + 0.16 * noise2(Math.cos(a) * 1.6 + s.seed, Math.sin(a) * 1.6 - s.seed) + 0.06 * noise2(a * 4 + s.seed, s.seed);
  const r = s.r * wobble;
  const t = d / r;
  if (t >= 1.25) return -Infinity;
  const inner = s.plat;
  let k;
  if (t <= inner) k = 1;
  else k = 1 - smoothstep(inner, 1.12, t);
  const shelf = Math.pow(k, 0.55);
  const lumps = t > inner ? 0.9 * fbm(x * 0.21 + s.seed, z * 0.21) * k : 0.04 * noise2(x * 0.7, z * 0.7);
  return SEABED + (s.top - SEABED) * shelf + lumps;
}

function headland(x, z) {
  const d = Math.hypot(x - LANTERN.x, z - LANTERN.z);
  const t = d / 9.5;
  let h = -Infinity;
  if (t < 1.3) {
    const k = t < 0.38 ? 1 : 1 - smoothstep(0.38, 1.15, t);
    h = SEABED + (LANTERN.top - SEABED) * Math.pow(k, 0.45) + (t > 0.38 ? 1.6 * fbm(x * 0.3, z * 0.3) * k : 0);
  }
  // a rocky spit tying the headland to the mainland
  const ax = LANTERN.x, az = LANTERN.z, bx = LANTERN.x + 7, bz = LANTERN.z - 18;
  const vx = bx - ax, vz = bz - az;
  const u = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
  const sd = Math.hypot(x - (ax + vx * u), z - (az + vz * u)) / (5.5 + 1.5 * noise2(u * 3, 2));
  if (sd < 1.2) h = Math.max(h, SEABED + (2.6 - SEABED) * Math.pow(1 - smoothstep(0.1, 1.1, sd), 0.6) + 0.8 * fbm(x * 0.25, z * 0.25));
  return h;
}

export function shoreZ(x) {
  return -49 + 7 * Math.sin(x * 0.043 + 1.1) + 7 * fbm(x * 0.025, 4.2);
}

function mainland(x, z) {
  const sz = shoreZ(x);
  const back = smoothstep(sz + 4, sz - 9, z);
  const sx = 64 + 8 * fbm(z * 0.03, 9.1);
  const side = smoothstep(sx - 4, sx + 12, Math.abs(x)) * smoothstep(48, 8, z);
  const land = Math.max(back, side);
  if (land <= 0.001) return -Infinity;
  const inland = Math.max(sz - z, Math.abs(x) - sx, 0);
  const hills = 3.2 + 6 * smoothstep(5, 70, inland) + 7 * Math.max(0, fbm(x * 0.018, z * 0.018, 5)) + 1.4 * fbm(x * 0.08, z * 0.08);
  return SEABED + (hills - SEABED) * land;
}

export function height(x, z) {
  let h = SEABED + 0.6 * fbm(x * 0.05, z * 0.05);
  h = Math.max(h, mainland(x, z), headland(x, z));
  for (const s of SLOTS) h = Math.max(h, islandHeight(x, z, s));
  return h;
}

export function slope(x, z) {
  const e = 0.35;
  const dx = height(x + e, z) - height(x - e, z);
  const dz = height(x, z + e) - height(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}

const C = hex => new THREE.Color(hex);
const GROUND = { sand: C('#e2c58d'), dirt: C('#a88a62'), paving: C('#a49c8c') };
const PAL = {
  seabed: C('#1d4a52'), wetSand: C('#b99c6b'), sand: C('#e2c58d'),
  grass: C('#5f9a3a'), grass2: C('#3f7a2c'), moss: C('#7a9b3c'), rock: C('#7d7569'), rockDark: C('#55504a'),
};

export function buildTerrain({ segs = 340, extent = 300 } = {}) {
  const N = segs;
  const pos = new Float32Array((N + 1) * (N + 1) * 3);
  const col = new Float32Array((N + 1) * (N + 1) * 3);
  const map = u => Math.sign(u) * Math.pow(Math.abs(u), 1.9) * extent; // dense centre, sparse rim
  let p = 0;
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const x = map(i / N * 2 - 1), z = map(j / N * 2 - 1);
      pos[p] = x; pos[p + 1] = height(x, z); pos[p + 2] = z;
      p += 3;
    }
  }
  const idx = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.attributes.normal.array;
  const c = new THREE.Color();
  for (p = 0; p < pos.length; p += 3) {
    const x = pos[p], h = pos[p + 1], z = pos[p + 2];
    const ny = Math.max(nrm[p + 1], 0.05);
    const sl = Math.sqrt(1 - ny * ny) / ny;
    const n = fbm(x * 0.12, z * 0.12, 2);
    if (h < -0.35) c.copy(PAL.seabed).lerp(PAL.wetSand, smoothstep(-2.2, -0.35, h));
    else if (h < 0.18) c.copy(PAL.wetSand).lerp(PAL.sand, smoothstep(-0.35, 0.18, h));
    else if (h < 0.55) c.copy(PAL.sand).lerp(PAL.grass, smoothstep(0.3, 0.55, h));
    else c.copy(PAL.grass).lerp(PAL.grass2, clamp(0.5 + n * 1.4, 0, 1)).lerp(PAL.moss, smoothstep(5, 11, h) * 0.6);
    if (h > 0.4 && sl > 0.9) c.lerp(PAL.rock, smoothstep(0.9, 1.6, sl)).lerp(PAL.rockDark, smoothstep(1.6, 2.6, sl) * 0.6);
    // islands can ask for their own ground: sand for a beach camp, paving for a plaza
    for (const s of SLOTS) {
      if (!s.ground || h < 0) continue;
      const d = Math.hypot(x - s.x, z - s.z) / s.r;
      const k = 1 - smoothstep(s.plat * 0.75, s.plat * 1.25 + 0.06 * n, d);
      if (k > 0) c.lerp(GROUND[s.ground].clone().offsetHSL(0, 0, n * 0.05), k);
    }
    col[p] = c.r; col[p + 1] = c.g; col[p + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const base = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 });
  // flock: fine grain and patchy tufts, like a model-railway baseboard
  base.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGrainW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrainW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vGrainW;
        float gHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
        float gNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + 1.0), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float land = smoothstep(0.1, 0.6, vGrainW.y);
        float grain = gHash(floor(vGrainW.xz * 22.0)) * 0.5 + gNoise(vGrainW.xz * 7.0) * 0.5;
        float tufts = gNoise(vGrainW.xz * 1.3);
        diffuseColor.rgb *= mix(1.0, 0.82 + 0.3 * grain, 0.35 + 0.5 * land);
        diffuseColor.rgb *= mix(1.0, 0.86 + 0.24 * tufts, land);`);
  };
  const m = curve(base);
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}

// A top-down height texture so the water knows where it is shallow.
export function heightTexture(size = 256, ext = 130) {
  const data = new Uint8Array(size * size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i / (size - 1) * 2 - 1) * ext, z = (j / (size - 1) * 2 - 1) * ext;
    data[j * size + i] = Math.round(clamp((height(x, z) + 4) / 8, 0, 1) * 255);
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return { texture: t, ext };
}
