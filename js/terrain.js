// The land: one height function for the mainland, the lantern's point and the
// islands, meshed on a grid that is dense in the bay and sparse toward the horizon.
import * as THREE from '../vendor/three.min.js';
import { fbm, noise2, smoothstep, clamp, lerp, curve } from './util.js';

export const SEABED = -3.4;

// The bay, seen from above with north (-z) at the top: open sea to the north, land
// to the west, south and east, and the lantern on a point in the south-east corner,
// at the origin. Its keeper looks north-west across the water at every island.
// BAY is the middle of that water; the detailed ground, the sun's shadows and the
// curved horizon are centred on it.
export const BAY = { x: -90, z: -66, r: 140 };

// Island slots, in date order (oldest first); one, marked land, is on the mainland. x/z place each one where the plan of
// the bay puts it: rows from the mouth down to the lantern, a column either side of
// the channel you arrive along. r = radius, top = plateau height, plat = fraction of
// the radius that stays flat for the island's model. ox/oz pin each island's terrain
// noise to where it was first shaped, so its shoreline stays the one its model was
// fitted to wherever the island moves. rot (set below) turns each island to face
// the lantern.
const PLAN = [
  { x: -133, z: -141, r: 7.5, top: 1.2, plat: 0.6, seed: 37, ground: 'sand', ox: 49.445, oz: -26.29 },   // Kickoff Picks
  { x: -64, z: -146, r: 7.5, top: 1.6, plat: 0.58, seed: 41, ox: 97.922, oz: -3.909 },                   // Home Harmony Hub
  { x: -125, z: -116, r: 7.5, top: 1.4, plat: 0.6, seed: 43, ground: 'paving', ox: 55.053, oz: 23.856 }, // Wanderlust Weaver
  { x: -63, z: -116, r: 7.5, top: 1.5, plat: 0.6, seed: 47, ox: 65.418, oz: 75.634 },                    // Trivi-YA!
  { x: -62, z: -87, r: 7.5, top: 2.4, plat: 0.36, seed: 3, ox: -46, oz: -22 },                           // Scout
  { x: -117, z: -88, r: 8, top: 1.1, plat: 0.6, seed: 11, ground: 'sand', ox: -42, oz: 6 },              // Survivor
  { x: -115, z: -57, r: 7.5, top: 1.4, plat: 0.6, seed: 5, ground: 'paving', ox: -26, oz: 26 },          // Mutha Flippin
  { x: -53, z: -60, r: 7.5, top: 1.5, plat: 0.55, seed: 9, ox: -6, oz: 30 },                             // Comic Create
  { x: -159, z: -66, r: 7.5, top: 3.6, plat: 0.4, seed: 13, ox: 20, oz: 24 },                            // Stoic Bot
  { x: -80, z: -31, r: 7, top: 1.6, plat: 0.5, seed: 17, ox: 38, oz: 10 },                               // Faves n' Saves
  { x: -159, z: -39, r: 7.5, top: 1.5, plat: 0.55, seed: 19, ox: 48, oz: -12 },                          // Fauxcus
  { x: -60, z: -17, r: 7.5, top: 1.3, plat: 0.5, seed: 23, ground: 'sand', ox: 8, oz: -26 },             // FriendBets
  { x: -148, z: -13, r: 7.5, top: 1.6, plat: 0.6, seed: 29, ox: -20, oz: -24 },                          // Chess Coach
  { x: -23, z: -67, r: 11.5, top: 1.5, plat: 0.66, seed: 31, ox: -12, oz: 4 },                           // the stadium
  // Mark Tank is no island: a mansion on the mainland, in the woods behind the lantern, at
  // seven o'clock from where the keeper first looks out. land: the ground there is levelled
  // to top for the house rather than raised out of the sea.
  { x: 20.3, z: 43.5, r: 7, top: 6.05, plat: 0.7, seed: 53, land: true },
];
// bearing 0 is north (-z), increasing clockwise seen from above
// Every model was composed to be seen from about 0.55 rad round from +z (its
// view.off); rot swings that side to face the lantern at the origin.
export const FRONT = 0.55;
export const SLOTS = PLAN.map(s => ({ ...s, rot: Math.atan2(-s.x, -s.z) - FRONT }));

export const LANTERN = { x: 0, z: 0, top: 5 };

// The way in off the sea, at water level: straight down the channel between the
// two columns of islands and in close under the tribal council, then southeast
// between Inkscape and Faves n' Saves and straight down the keeper's line of sight
// to the foot of the jump ramp. Whatever floats in the bay keeps clear of it.
export const APPROACH = [[-87, -252], [-87, -218], [-88, -185], [-91, -160], [-94, -140], [-95, -118], [-99, -104], [-105.5, -93], [-106, -84], [-99, -74], [-91, -64], [-84.5, -54], [-80, -46.5],
  [-68, -43], [-52.0, -40.6], [-47.3, -36.9], [-41.8, -32.6]];
// The jump ramp, on that same line, the bearing the keeper looks out along: its foot in
// the water at r0 from the lantern, its lip at r1 and h above the water.
export const RAMP = { a: -52 * Math.PI / 180, r0: 53, r1: 37, h: 4.6, w: 5.2 };

function islandHeight(x, z, s) {
  if (s.land) return -Infinity;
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

// the lantern's own rock: a steep little point standing out from the corner of the bay
function headland(x, z) {
  const d = Math.hypot(x - LANTERN.x, z - LANTERN.z);
  const t = d / 11;
  if (t >= 1.3) return -Infinity;
  const k = t < 0.38 ? 1 : 1 - smoothstep(0.38, 1.15, t);
  return SEABED + (LANTERN.top - SEABED) * Math.pow(k, 0.45) + (t > 0.38 ? 1.6 * fbm(x * 0.3, z * 0.3) * k : 0);
}

// The mainland's coast, west to east: along the top of the west headland, down the
// west shore, round the south shore to the lantern's corner, up the east shore and
// out along the top of the east headland. Land lies south of it and outside the bay.
const COAST = [
  [-700, -136], [-330, -136], [-215, -136], [-186, -134], [-175, -126], [-175, -112], [-179, -90], [-184, -62], [-190, -41],
  [-192, -27], [-190, -14], [-183, -3], [-170, 8], [-149, 15], [-118, 20], [-76, 23.5], [-48, 23], [-24, 20.5],
  [-9, 16], [3, 8], [9, -3], [10.5, -16], [12, -35], [11, -56], [6, -77], [-1, -94], [-10, -109],
  [-20, -121.5], [-25, -130], [-26, -137], [-22, -143.5], [-12, -147.5], [8, -149], [120, -150], [330, -150], [700, -150],
];
// a smooth curve through those points, as short straight pieces
const SHORE = (() => {
  const P = COAST, out = [];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, P.length - 1)];
    const n = Math.max(1, Math.min(8, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5)));
    for (let k = 0; k < n; k++) out.push([cr(a[0], b[0], c[0], d[0], k / n), cr(a[1], b[1], c[1], d[1], k / n)]);
  }
  out.push(P[P.length - 1]);
  return out;
})();
// How far inland a point is (negative over water), from a grid worked out once.
const SD = { x0: -480, z0: -440, cell: 2.5, nx: 0, nz: 0, data: null };
function buildShoreGrid() {
  const nx = SD.nx = Math.ceil(780 / SD.cell) + 1, nz = SD.nz = Math.ceil(760 / SD.cell) + 1;
  const data = SD.data = new Float32Array(nx * nz), S = SHORE, n = S.length;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = SD.x0 + i * SD.cell, z = SD.z0 + j * SD.cell;
    let best = Infinity, cross = 0;
    for (let k = 0; k < n - 1; k++) {
      const ax = S[k][0], az = S[k][1], bx = S[k + 1][0], bz = S[k + 1][1];
      const ex = bx - ax, ez = bz - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
      const dx = x - ax - ex * t, dz = z - az - ez * t, d2 = dx * dx + dz * dz;
      if (d2 < best) best = d2;
      // land or water: count the coast's crossings of a line running north from here
      if ((ax > x) !== (bx > x) && az + (x - ax) / ex * ez < z) cross++;
    }
    data[j * nx + i] = Math.sqrt(best) * (cross % 2 ? 1 : -1);
  }
}
export function inland(x, z) {
  if (!SD.data) buildShoreGrid();
  const fx = Math.min(SD.nx - 1.001, Math.max(0, (x - SD.x0) / SD.cell)), fz = Math.min(SD.nz - 1.001, Math.max(0, (z - SD.z0) / SD.cell));
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, d = SD.data, w = SD.nx;
  return lerp(lerp(d[j * w + i], d[j * w + i + 1], u), lerp(d[(j + 1) * w + i], d[(j + 1) * w + i + 1], u), v);
}

// The two headlands at the mouth stand up as cliffs, so you come in between them:
// the west one above a beach, the east one straight out of the water.
const CLIFFS = [
  { x: -214, z: -112, r: 62, h: 15, foot: 8 },
  { x: 14, z: -134, r: 54, h: 17, foot: 1.5 },
];
// The LANTERN BAY letters stand on a level shelf cut along the east shore: an arc
// of radius r about x/z, from angle a0 (its north end) to a1, at height y.
export const SIGN = { x: BAY.x, z: BAY.z, r: 118, a0: -0.25, a1: 0.41, y: 10 };
// a low ridge behind that shore, so the letters have land at their backs
const RIDGE = { x: 40, z: -60, rx: 26, rz: 74, h: 7 };
function mainland(x, z) {
  const d = inland(x, z) + 3.5 * fbm(x * 0.045, z * 0.045);
  const land = smoothstep(-4, 9, d);
  if (land <= 0.001) return -Infinity;
  const dry = Math.max(d, 0);
  let rise = 0;
  for (const c of CLIFFS) {
    const m = 1 - smoothstep(0.45, 1, Math.hypot(x - c.x, z - c.z) / c.r);
    if (m > 0) rise += c.h * m * smoothstep(c.foot, c.foot + 9, d) * (0.84 + 0.32 * fbm(x * 0.03, z * 0.03));
  }
  rise += RIDGE.h * (1 - smoothstep(0.5, 1, Math.hypot((x - RIDGE.x) / RIDGE.rx, (z - RIDGE.z) / RIDGE.rz))) * smoothstep(6, 26, d);
  let hills = 3.2 + 6 * smoothstep(5, 70, dry) + 7 * Math.max(0, fbm(x * 0.018, z * 0.018, 5)) + 1.4 * fbm(x * 0.08, z * 0.08) + rise;
  const sa = Math.atan2(z - SIGN.z, x - SIGN.x), sr = Math.hypot(x - SIGN.x, z - SIGN.z);
  const off = Math.hypot(sr - SIGN.r, SIGN.r * Math.max(0, SIGN.a0 - sa, sa - SIGN.a1));
  if (off < 20) hills = lerp(hills, SIGN.y, 1 - smoothstep(6, 20, off));
  return SEABED + (hills - SEABED) * land;
}

export function height(x, z) {
  let h = SEABED + 0.6 * fbm(x * 0.05, z * 0.05);
  h = Math.max(h, mainland(x, z), headland(x, z));
  for (const s of SLOTS) h = Math.max(h, islandHeight(x, z, s));
  // a place on the mainland gets a level clearing, easing back into the hillside
  for (const s of SLOTS) {
    if (!s.land) continue;
    const k = 1 - smoothstep(s.plat * s.r, s.r * 1.25, Math.hypot(x - s.x, z - s.z));
    if (k > 0) h = lerp(h, s.top, k);
  }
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
  const IN = 0.7, FINE = 140;
  const map = u => { const a = Math.abs(u); return Math.sign(u) * (a < IN ? a / IN * FINE : FINE + Math.pow((a - IN) / (1 - IN), 1.8) * (extent - FINE)); };
  let p = 0;
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const x = BAY.x + map(i / N * 2 - 1), z = BAY.z + map(j / N * 2 - 1);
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
    const x = BAY.x + (i / (size - 1) * 2 - 1) * ext, z = BAY.z + (j / (size - 1) * 2 - 1) * ext;
    data[j * size + i] = Math.round(clamp((height(x, z) + 4) / 8, 0, 1) * 255);
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return { texture: t, ext, x: BAY.x, z: BAY.z };
}
