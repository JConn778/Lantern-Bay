// Shared parts for the island models: cached materials, canvas textures, small
// props (people, palms, rocks, piers, screens), ground light pools, and a bake
// step that merges each island's static meshes into a few draw calls.
import * as THREE from '../../vendor/three.min.js';
import { curve, rng, noise2 } from '../util.js';
import { height } from '../terrain.js';

export { THREE, height, rng, noise2 };

const cache = new Map();
const keyOf = o => JSON.stringify(o, (k, v) => (v && v.isTexture ? 'tex:' + v.uuid : v && v.isColor ? '#' + v.getHexString() : v));

// a curved MeshStandardMaterial, shared between meshes that ask for the same look
export function mat(color, o = {}) {
  const key = 's' + color + keyOf(o);
  if (!cache.has(key)) cache.set(key, curve(new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o })));
  return cache.get(key);
}

// self-lit: lamps, screens, windows. k pushes it past the bloom threshold.
export function glow(hex, k = 3) {
  const key = 'g' + hex + k;
  if (!cache.has(key)) cache.set(key, curve(new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) })));
  return cache.get(key);
}

export function imageMat(url, k = 1.1) {
  const m = curve(new THREE.MeshBasicMaterial({ map: loadTex(url) }));
  m.color.setScalar(k);
  return m;
}

export function loadTex(url) {
  const t = new THREE.TextureLoader().load(url);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// every texture the islands draw, including ones only swapped in later (a scoreboard's
// digits, a lit departure row), so the bay can upload them all before the flight
export const drawnTextures = new Set();

export function canvasTex(w, h, draw, { repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  drawnTextures.add(t);
  return t;
}

export const DISPLAY = '"Big Shoulders", sans-serif';
export const TEXT = '"Public Sans", sans-serif';

export function shadows(obj, cast = true) {
  obj.traverse(o => { if (o.isMesh) { o.castShadow = cast && !o.userData.noCast; o.receiveShadow = true; } });
  return obj;
}

export function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  return m;
}

// a round beam between two points (local coordinates)
const UP = new THREE.Vector3(0, 1, 0);
export function beam(a, b, r, material, sides = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), sides), material);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}

// a texture with one number or word, for caps, plaques and painted signs
export function label(text, { w = 256, h = 256, bg = '#f4efe3', fg = '#16302a', size = 170, font = DISPLAY, weight = 800 } = {}) {
  return canvasTex(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.font = `${weight} ${size}px ${font}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + size * 0.06);
  });
}

export function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function ring(w, h, r, thick) {
  const s = roundedRect(w + thick * 2, h + thick * 2, r + thick);
  const hole = roundedRect(w, h, r);
  s.holes.push(new THREE.Path(hole.getPoints(24).reverse()));
  return s;
}

export function lathe(profile, segs = 24) {
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), segs);
}

// ---------- ground light pools: soft additive discs under lamps, brighter at night ----------
let poolTex = null;
const poolMats = [];
export function pool(r, hex = '#ffc27a', k = 1) {
  poolTex ??= canvasTex(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  });
  const m = curve(new THREE.MeshBasicMaterial({ map: poolTex, color: hex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.userData.k = k;
  poolMats.push(m);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), m);
  p.rotation.x = -Math.PI / 2;
  p.userData.live = true; p.userData.noCast = true;
  p.renderOrder = 2;
  return p;
}
// any transparent material that should read faintly by day and strongly at night
export function nightly(m, k = 1) {
  m.userData.k = k;
  poolMats.push(m);
  return m;
}
export function setNight(d) {
  for (const m of poolMats) m.opacity = (0.18 + 0.6 * d) * m.userData.k;
}

// ---------- people, trees, rocks ----------
const skin = ['#e9c4a0', '#c99b74', '#8d5f3e', '#f0d2b4', '#a87552'];
export function person(shirt = '#c9433a', { h = 0.32, seed = 1, pants = '#2c3550', pose = 0 } = {}) {
  const g = new THREE.Group();
  const r = rng(seed);
  const legs = mesh(new THREE.CylinderGeometry(h * 0.11, h * 0.1, h * 0.42, 6), mat(pants), 0, h * 0.21, 0);
  const body = mesh(new THREE.CapsuleGeometry(h * 0.14, h * 0.24, 3, 8), mat(shirt), 0, h * 0.6, 0);
  const head = mesh(new THREE.SphereGeometry(h * 0.12, 10, 8), mat(skin[Math.floor(r() * skin.length)], { roughness: 0.7 }), 0, h * 0.93, 0);
  g.add(legs, body, head);
  if (pose === 1) { // seated: shorter legs
    legs.scale.y = 0.5; legs.position.y = h * 0.1; body.position.y = h * 0.42; head.position.y = h * 0.75;
  }
  return g;
}

export function palm(h = 1.6, seed = 1) {
  const g = new THREE.Group();
  const r = rng(seed);
  const lean = (r() - 0.5) * 0.5;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const s = mesh(new THREE.CylinderGeometry(0.05 - t * 0.015, 0.06 - t * 0.015, h / segs * 1.05, 6), mat(i % 2 ? '#7a5b3c' : '#8a6a48', { roughness: 0.95 }));
    s.position.set(Math.sin(t * 1.4) * lean, (i + 0.5) * h / segs, 0);
    s.rotation.z = -Math.cos(t * 1.4) * lean * 0.6;
    g.add(s);
  }
  const top = new THREE.Vector3(Math.sin(1.4) * lean, h, 0);
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.16, 0.35, 0, 0.85); leaf.quadraticCurveTo(-0.16, 0.35, 0, 0);
  const lg = new THREE.ShapeGeometry(leaf, 4);
  const leafMat = mat('#4d8a3a', { roughness: 0.85, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const l = new THREE.Mesh(lg, i % 2 ? leafMat : mat('#3f7a30', { roughness: 0.85, side: THREE.DoubleSide }));
    l.position.copy(top);
    l.rotation.order = 'YXZ';
    l.rotation.y = i / 7 * Math.PI * 2 + r() * 0.3;
    l.rotation.x = -1.05 - r() * 0.35;
    g.add(l);
  }
  g.add(mesh(new THREE.SphereGeometry(0.07, 6, 5), mat('#5b4026'), top.x, top.y - 0.04, 0.03));
  return g;
}

export function rock(s = 0.4, seed = 1, color = '#7d7569') {
  const geo = new THREE.IcosahedronGeometry(s, 1);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.25 * noise2(v.x * 3 + seed, v.z * 3 - seed) + 0.1 * noise2(v.y * 5, seed);
    v.multiplyScalar(k); v.y *= 0.7;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat(color, { roughness: 0.95, flatShading: true }));
}

export function bush(s = 0.35, color = '#4a7f34') {
  const geo = new THREE.IcosahedronGeometry(s, 2); geo.scale(1, 0.78, 1);
  return new THREE.Mesh(geo, mat(color, { roughness: 0.9 }));
}

export function fence(points, { post = '#6b5238', h = 0.22, rail = true } = {}) {
  const g = new THREE.Group();
  const pm = mat(post, { roughness: 0.9 });
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    g.add(mesh(new THREE.BoxGeometry(0.04, h, 0.04), pm, x, h / 2, z));
    if (rail && i < points.length - 1) {
      const [x2, z2] = points[i + 1];
      const len = Math.hypot(x2 - x, z2 - z);
      for (const y of [h * 0.45, h * 0.85]) {
        const r = mesh(new THREE.BoxGeometry(len, 0.025, 0.02), pm, (x + x2) / 2, y, (z + z2) / 2);
        r.rotation.y = -Math.atan2(z2 - z, x2 - x);
        g.add(r);
      }
    }
  }
  return g;
}

// a short pier from (x, z) heading out along angle a (radians, 0 = +z)
export function pier(x, z, a = 0, len = 3.6, w = 0.7) {
  const g = new THREE.Group();
  const plank = mat('#8a6a48', { roughness: 0.9 });
  const deck = mesh(new THREE.BoxGeometry(w, 0.08, len), plank, 0, 0.32, len / 2);
  g.add(deck);
  const n = Math.max(2, Math.round(len / 0.85));
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 5), plank, s * (w / 2 - 0.08), -0.3, 0.1 + i * (len - 0.2) / n));
  }
  g.position.set(x, 0, z);
  g.rotation.y = a;
  return g;
}

// how far from the slot's centre the land meets the water along (ux, uz)
export function shoreAt(slot, ux, uz) {
  for (let d = 2; d < slot.r * 1.6; d += 0.1) if (height(slot.x + ux * d, slot.z + uz * d) < 0.3) return d;
  return slot.r;
}

// a framed panel showing a project screenshot, on legs, optionally with a hood light
export function screen(url, { w = 2.4, h = 1.5, legs = 1.2, frame = '#1d2733', post = '#5a6068', k = 1.15, depth = 0.12 } = {}) {
  const g = new THREE.Group();
  const m = imageMat(url, k);
  const back = mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, depth), mat(frame, { roughness: 0.6 }));
  const face = mesh(new THREE.PlaneGeometry(w, h), m, 0, 0, depth / 2 + 0.004);
  g.add(back, face);
  if (legs > 0) for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.09, legs + h / 2, 0.09), mat(post, { metalness: 0.5, roughness: 0.45 }), sx * w * 0.36, -(legs + h / 2) / 2, -depth / 2));
  g.userData.faceMat = m;
  return g;
}

// sit a group on the terrain at world (x, z)
export function plant(obj, x, z, dy = 0) {
  obj.position.set(x, height(x, z) + dy, z);
  return obj;
}

// ---------- bake: merge static meshes per material ----------
const KEEP = ['position', 'normal', 'uv'];
export function bake(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map();
  const remove = [];
  group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    for (let p = o; p && p !== group; p = p.parent) if (p.userData.live) return;
    const m4 = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(m4);
    for (const name of Object.keys(g.attributes)) if (!KEEP.includes(name)) g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups(); g.morphAttributes = {};
    const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, geos: [], cast: o.castShadow, recv: o.receiveShadow });
    buckets.get(key).geos.push(g);
    remove.push(o);
  });
  remove.forEach(o => o.removeFromParent());
  for (const b of buckets.values()) {
    const m = new THREE.Mesh(THREE.mergeGeometries(b.geos, false), b.mat);
    m.castShadow = b.cast; m.receiveShadow = b.recv;
    group.add(m);
  }
  return group;
}

// the record every island model returns
export function island({ objects, anchor, focusPoint, clear, lights = [], focus = () => {}, update = null, view = null }) {
  objects.forEach(o => { shadows(o); bake(o); });
  return { objects, anchor, focusPoint, clear, lights, focus, update, view };
}
