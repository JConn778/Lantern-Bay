// The land: one height function for the mainland, the lantern's headland and the
// islands, meshed on a grid that is dense in the bay and sparse toward the horizon.
import * as THREE from '../vendor/three.min.js';
import { fbm, noise2, smoothstep, clamp, lerp, curve } from './util.js';

export const SEABED = -3.4;

// Island slots, in date order (oldest first), clockwise round the lantern from
// the north-east, alternating between the bay (about 58 out) and the open sea
// (about 100 out). r = radius, top = plateau height, plat = fraction of the radius
// that stays flat for the island's model. ox/oz pin each island's terrain noise
// to where it was first shaped, so its shoreline stays the one its model was
// fitted to. rot (set below) turns each island to face the lantern.
const RING = [
  { d: 56, r: 7.5, top: 1.2, plat: 0.6, seed: 37, ground: 'sand' },                 // Kickoff Picks
  { d: 98, r: 7.5, top: 1.6, plat: 0.58, seed: 41 },                                 // Home Harmony Hub
  { d: 60, r: 7.5, top: 1.4, plat: 0.6, seed: 43, ground: 'paving' },                // Wanderlust Weaver
  { d: 100, r: 7.5, top: 1.5, plat: 0.6, seed: 47 },                                 // Trivi-YA!
  { d: 58, r: 7.5, top: 2.4, plat: 0.36, seed: 3, ox: -46, oz: -22 },                // Scout
  { d: 102, r: 8, top: 1.1, plat: 0.6, seed: 11, ground: 'sand', ox: -42, oz: 6 },   // Survivor
  { d: 57, r: 7.5, top: 1.4, plat: 0.6, seed: 5, ground: 'paving', ox: -26, oz: 26 },// Mutha Flippin
  { d: 100, r: 7.5, top: 1.5, plat: 0.55, seed: 9, ox: -6, oz: 30 },                 // Comic Create
  { d: 60, r: 7.5, top: 3.6, plat: 0.4, seed: 13, ox: 20, oz: 24 },                  // Stoic Bot
  { d: 104, r: 7, top: 1.6, plat: 0.5, seed: 17, ox: 38, oz: 10 },                   // Faves n' Saves
  { d: 58, r: 7.5, top: 1.5, plat: 0.55, seed: 19, ox: 48, oz: -12 },                // Fauxcus
  { d: 100, r: 7.5, top: 1.3, plat: 0.5, seed: 23, ground: 'sand', ox: 8, oz: -26 }, // FriendBets
  { d: 62, r: 7.5, top: 1.6, plat: 0.6, seed: 29, ox: -20, oz: -24 },                // Chess Coach
  { d: 96, r: 11.5, top: 1.5, plat: 0.66, seed: 31, ox: -12, oz: 4 },                // the stadium
];
// bearing 0 is north (-z), increasing clockwise seen from above
// Every model was composed to be seen from about 0.55 rad round from +z (its
// view.off); rot swings that side to face the lantern at the origin.
export const FRONT = 0.55;
export const SLOTS = RING.map((s, i) => {
  const b = (62 + i * 360 / RING.length) * Math.PI / 180;
  const x = Math.sin(b) * s.d, z = -Math.cos(b) * s.d;
  return { ...s, x, z, rot: Math.atan2(-x, -z) - FRONT };
});

export const LANTERN = { x: 0, z: 0, top: 5 };

function islandHeight(x, z, s) {
  let dx = x - s.x, dz = z - s.z;
  if (dx * dx + dz * dz > s.r * s.r * 2.6) return -Infinity;
  if (s.rot) { const c = Math.cos(s.rot), n = Math.sin(s.rot); [dx, dz] = [dx * c - dz * n, dx * n + dz * c]; }
  const px = (s.ox ?? s.x) + dx, pz = (s.oz ?? s.z) + dz;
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
  const lumps = t > inner ? 0.9 * fbm(px * 0.21 + s.seed, pz * 0.21) * k : 0.04 * noise2(px * 0.7, pz * 0.7);
  return SEABED + (s.top - SEABED) * shelf + lumps;
}

// the lantern's own rock: a steep little island in the middle of everything
function headland(x, z) {
  const d = Math.hypot(x - LANTERN.x, z - LANTERN.z);
  const t = d / 11;
  if (t >= 1.3) return -Infinity;
  const k = t < 0.38 ? 1 : 1 - smoothstep(0.38, 1.15, t);
  return SEABED + (LANTERN.top - SEABED) * Math.pow(k, 0.45) + (t > 0.38 ? 1.6 * fbm(x * 0.3, z * 0.3) * k : 0);
}

// the mainland: a horseshoe of hills round the north, open to the sea in the south
const CAPE0 = 0.95, CAPE1 = 2.13; // bearings where the east peninsula leaves the mainland, and where its tip ends
export function shoreR(x, z) {
  const a = Math.atan2(x, -z);
  const r = 158 + 9 * Math.sin(a * 2.3 + 1.1) + 9 * fbm(a * 1.7, 4.2);
  return r + 320 * (a > 0 ? smoothstep(CAPE1, CAPE1 + 0.4, a) : 1 - smoothstep(2.05, 1.55, -a));
}

// The east shore is a peninsula with open sea behind it, and it stands up as
// cliffs. You arrive over that sea, so the cliffs hide the bay and its letters
// until you round the tip.
function mainland(x, z) {
  const d = Math.hypot(x, z), a = Math.atan2(x, -z), sr = shoreR(x, z);
  let land = smoothstep(sr - 4, sr + 9, d), cliff = 0;
  if (land <= 0.001) return -Infinity;
  if (a > CAPE0) {
    const k = smoothstep(CAPE0, CAPE0 + 0.5, a), outer = sr + lerp(230, 54, k);
    land *= (1 - smoothstep(outer - 9, outer + 3, d)) * (1 - smoothstep(CAPE1 - 0.13, CAPE1, a));
    if (land <= 0.001) return -Infinity;
    // a wooded slope on the bay side, a rock face on the sea side
    cliff = 17 * smoothstep(CAPE0 + 0.08, CAPE0 + 0.55, a) * smoothstep(0, 34, d - sr) * smoothstep(1, 11, outer - d) * (0.84 + 0.32 * fbm(x * 0.03, z * 0.03));
  }
  const inland = Math.max(d - sr, 0);
  const hills = 3.2 + 6 * smoothstep(5, 70, inland) + 7 * Math.max(0, fbm(x * 0.018, z * 0.018, 5)) + 1.4 * fbm(x * 0.08, z * 0.08) + cliff;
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

export function buildTerrain({ segs = 440, extent = 330 } = {}) {
  const N = segs;
  const pos = new Float32Array((N + 1) * (N + 1) * 3);
  const col = new Float32Array((N + 1) * (N + 1) * 3);
  // even and fine across the bay where the islands are, sparse beyond it
  const IN = 0.7, BAY = 135;
  const map = u => { const a = Math.abs(u); return Math.sign(u) * (a < IN ? a / IN * BAY : BAY + Math.pow((a - IN) / (1 - IN), 1.8) * (extent - BAY)); };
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
export function heightTexture(size = 640, ext = 330) {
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
