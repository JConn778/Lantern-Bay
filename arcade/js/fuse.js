// Fewer things to draw. Nothing in the room moves on its own account, so every still mesh that
// shares a material is joined into one. A machine built from sixty parts becomes a dozen.
import * as THREE from '../../vendor/three.min.js';
const still = o => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.material.isMaterial && !o.material.transparent && !o.material.isShaderMaterial && o.material.visible && o.visible && !o.userData.lm && !o.userData.keep && !o.userData.prop && !o.userData.cab && !o.name.startsWith('move') && !o.children.length && !o.isReflector;
export function fuse(root, skip = () => false) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), bins = new Map(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
  (function walk(o) { for (const c of o.children) { if (skip(c) || c.name.startsWith('move')) continue; if (still(c)) { const a = c.geometry.attributes, key = c.material.uuid + (a.uv1 ? '1' : '') + (a.color ? 'c' : ''); if (!bins.has(key)) bins.set(key, []); bins.get(key).push(c); } else walk(c); } })(root);
  let before = 0, after = 0;
  for (const list of bins.values()) {
    before += list.length; after++; if (list.length < 2) continue;
    let nv = 0, ni = 0; for (const m of list) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
    const extra = ['uv1', 'color'].filter(k => list[0].geometry.attributes[k]), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), more = extra.map(k => new Float32Array(nv * list[0].geometry.attributes[k].itemSize)); let pv = 0, pi = 0;
    for (const m of list) {
      const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; M.multiplyMatrices(inv, m.matrixWorld); N.getNormalMatrix(M);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(pos, (pv + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(N).normalize().toArray(nor, (pv + i) * 3); if (u) { uv[(pv + i) * 2] = u.getX(i); uv[(pv + i) * 2 + 1] = u.getY(i); } }
      extra.forEach((k, e) => { const a = g.attributes[k], s = a.itemSize; for (let i = 0; i < a.count; i++) for (let c = 0; c < s; c++) more[e][(pv + i) * s + c] = a.getComponent(i, c); });
      const flip = M.determinant() < 0; if (g.index) for (let i = 0; i < g.index.count; i++) idx[pi + i] = g.index.getX(i) + pv; else for (let i = 0; i < p.count; i++) idx[pi + i] = pv + i; const cnt = g.index ? g.index.count : p.count; if (flip) for (let i = 0; i < cnt; i += 3) { const q = idx[pi + i]; idx[pi + i] = idx[pi + i + 1]; idx[pi + i + 1] = q; }
      pi += cnt; pv += p.count; m.parent.remove(m); m.matrix.copy(m.matrixWorld); m.matrixAutoUpdate = false; // it still knows where it stood, for the light map
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); extra.forEach((k, e) => g.setAttribute(k, new THREE.BufferAttribute(more[e], list[0].geometry.attributes[k].itemSize))); g.setIndex(new THREE.BufferAttribute(idx, 1));
    root.add(new THREE.Mesh(g, list[0].material));
  }
  return [before, after];
}
