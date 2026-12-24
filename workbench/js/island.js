// What a project's hologram is made of: its island. The bay builds every project an
// island with a model on it that says what the project is (js/islands/). Here that same
// island is built once more, not to be shown as it is in the bay, but to be taken apart
// into what a projector would draw: the edges of everything on it, its surfaces as faint
// planes of light, and the land it stands on as contour rings. Every piece remembers which
// part of the model it belongs to, so the hologram can be pulled apart part by part.
import * as THREE from '../../vendor/three.min.js';
import { SLOTS, FRONT, height } from '../../js/terrain.js';
import { buildIsland } from '../../js/islands.js';
import { drawnTextures } from '../../js/islands/kit.js';

const RINGS = 7, SPOKES = 64, EDGE_ANGLE = 28;
const lum = c => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;

// The island models load pictures (a scoreboard, a billboard). A hologram has no use for
// them, and their addresses are the bay's, not this page's: so while a model is built,
// asking for a picture gets an empty one.
function withoutPictures(fn) {
  const L = THREE.TextureLoader.prototype, was = L.load;
  L.load = () => new THREE.Texture();
  try { return fn(); } finally { L.load = was; }
}

// index: the project's place in date order, which is also which island is its in the bay
export function islandModel(project, index) {
  const slot = SLOTS[index % SLOTS.length];
  const isl = withoutPictures(() => buildIsland(slot, project));
  const base = slot.land ? slot.top - 0.9 : 0;                                  // sea level, or for the one house on the mainland, just under its lawn
  const turn = -(slot.rot + FRONT);                                             // the side each model was composed to be seen from, towards whoever is at the bench
  const toLocal = new THREE.Matrix4().makeRotationY(turn).multiply(new THREE.Matrix4().makeTranslation(-slot.x, -base, -slot.z));

  // ---- everything on the island, in the island's own frame ----
  const P = [], N = [], L = [], C = [], R = [];          // surfaces: position, normal, how light its paint is, its part's centre, its part's number
  const EP = [], EC = [], ER = [], ED = [];              // edges; ED: how strongly each is drawn
  const box = new THREE.Box3();
  let parts = 0;
  const tmp = new THREE.Vector3();
  for (const root of isl.objects) {
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh || !o.geometry?.attributes?.position || o.material?.visible === false || o.material?.transparent && o.material.opacity === 0) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m.blending === THREE.AdditiveBlending) return;                          // pools of lamplight on the ground are not things
      let g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(toLocal, o.matrixWorld));
      if (g.index) g = g.toNonIndexed();
      g.computeVertexNormals();
      const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count;
      if (n < 3) return;
      const light = Math.min(1.6, m.isMeshBasicMaterial ? 0.9 + 0.5 * Math.min(1.4, lum(m.color)) : 0.25 + 0.75 * lum(m.color));

      // which vertices belong together: pieces that touch are one part
      const id = new Int32Array(n), find = i => { while (id[i] !== i) { id[i] = id[id[i]]; i = id[i]; } return i; };
      const seen = new Map();
      for (let i = 0; i < n; i++) {
        id[i] = i;
        const k = Math.round(pos.getX(i) * 400) + ',' + Math.round(pos.getY(i) * 400) + ',' + Math.round(pos.getZ(i) * 400);
        const j = seen.get(k); if (j === undefined) seen.set(k, i); else id[i] = j;
      }
      for (let i = 0; i < n; i += 3) { const a = find(i), b = find(i + 1), c = find(i + 2); id[b] = a; id[c] = a; }
      const groups = new Map();
      for (let i = 0; i < n; i++) {
        const r = find(i); let b = groups.get(r);
        if (!b) groups.set(r, b = { box: new THREE.Box3(), n: parts++ });
        b.box.expandByPoint(tmp.fromBufferAttribute(pos, i));
      }
      for (const b of groups.values()) b.c = b.box.getCenter(new THREE.Vector3());
      for (let i = 0; i < n; i++) {
        const b = groups.get(find(i));
        P.push(pos.getX(i), pos.getY(i), pos.getZ(i)); N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
        L.push(light); C.push(b.c.x, b.c.y, b.c.z); R.push(b.n);
      }
      const e = new THREE.EdgesGeometry(g, EDGE_ANGLE).attributes.position;
      for (let i = 0; i < e.count; i++) {
        const k = Math.round(e.getX(i) * 400) + ',' + Math.round(e.getY(i) * 400) + ',' + Math.round(e.getZ(i) * 400);
        const b = groups.get(find(seen.get(k) ?? 0));
        EP.push(e.getX(i), e.getY(i), e.getZ(i)); EC.push(b.c.x, b.c.y, b.c.z); ER.push(b.n); ED.push(1);
      }
      g.computeBoundingBox(); box.union(g.boundingBox);
      g.dispose();
    });
  }
  // the bay's copies of these models are not this one: let go of what building it made
  for (const root of isl.objects) root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { m.map?.dispose(); } } });
  drawnTextures.clear();

  // ---- the land under it: contour rings and spokes wherever it stands out of the water ----
  const rad = slot.r * 1.04, cs = Math.cos(-turn), sn = Math.sin(-turn);
  const land = (r, a) => {                                 // a point of the island's ground, in the island's frame
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    return [x, Math.max(0, height(slot.x + x * cs + z * sn, slot.z - x * sn + z * cs) - base), z];
  };
  const grid = [];
  for (let i = 0; i <= RINGS; i++) { const row = []; for (let j = 0; j < SPOKES; j++) row.push(land(rad * i / RINGS, j / SPOKES * Math.PI * 2)); grid.push(row); }
  const wet = p => p[1] < 0.03;
  const landPart = parts++;
  const edge = (a, b, d = 0.3) => { if (wet(a) && wet(b)) return; EP.push(...a, ...b); EC.push(0, 0, 0, 0, 0, 0); ER.push(landPart, landPart); ED.push(d, d); };
  for (let i = 1; i <= RINGS; i++) for (let j = 0; j < SPOKES; j++) {
    edge(grid[i][j], grid[i][(j + 1) % SPOKES]);
    if (j % 8 === 0) edge(grid[i - 1][j], grid[i][j], 0.2);
  }
  const tri = (a, b, c) => {
    if (wet(a) && wet(b) && wet(c)) return;
    const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
    for (const p of [a, b, c]) { P.push(...p); N.push(n.x, n.y, n.z); L.push(0.12); C.push(0, 0, 0); R.push(landPart); }
  };
  for (let i = 1; i <= RINGS; i++) for (let j = 0; j < SPOKES; j++) {
    const a = grid[i - 1][j], b = grid[i][j], c = grid[i][(j + 1) % SPOKES], d = grid[i - 1][(j + 1) % SPOKES];
    tri(a, b, c); if (i > 1) tri(a, c, d);
  }

  // ---- to the size of a hologram: one unit across, standing on y = 0 ----
  const reach = Math.max(rad, Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z)) * 0.86);
  const k = 0.5 / reach;
  // the ring it stands in: the edge of the water it was lifted out of
  for (let j = 0; j < 96; j++) { const a = j / 96 * Math.PI * 2, b = (j + 1) / 96 * Math.PI * 2; EP.push(Math.sin(a) * reach, 0, Math.cos(a) * reach, Math.sin(b) * reach, 0, Math.cos(b) * reach); EC.push(0, 0, 0, 0, 0, 0); ER.push(landPart, landPart); ED.push(0.8, 0.8); }
  const scaled = (a, n = 3) => { const f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] * k; return new THREE.Float32BufferAttribute(f, n); };
  const rand = a => { const f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = (Math.sin(a[i] * 91.17 + 0.7) * 43758.5453) % 1; return new THREE.Float32BufferAttribute(f.map(Math.abs), 1); };
  const top = Math.max(0.3, box.max.y * k);

  const fill = new THREE.BufferGeometry();
  fill.setAttribute('position', scaled(P)); fill.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  fill.setAttribute('aLum', new THREE.Float32BufferAttribute(L, 1)); fill.setAttribute('aCentre', scaled(C)); fill.setAttribute('aPart', rand(R));
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', scaled(EP)); lines.setAttribute('aCentre', scaled(EC)); lines.setAttribute('aPart', rand(ER)); lines.setAttribute('aDim', new THREE.Float32BufferAttribute(ED, 1));
  const each = new Float32Array(EP.length / 3); for (let i = 0; i < each.length; i += 2) each[i] = each[i + 1] = Math.random();
  lines.setAttribute('aRand', new THREE.Float32BufferAttribute(each, 1));
  const sphere = new THREE.Sphere(new THREE.Vector3(0, top / 2, 0), 4);
  fill.boundingSphere = sphere; lines.boundingSphere = sphere;
  return { fill, lines, top, parts, triangles: P.length / 9, edges: EP.length / 6 };
}
