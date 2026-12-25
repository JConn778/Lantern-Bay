// Copies a machine built in Blender, swapping in its pictures and lamps and recolouring its
// tinted parts. Two parts of one colour share a material, so they can be drawn together.
import * as THREE from '../../vendor/three.min.js';
const tinted = new Map();
export function dress(model, swap = {}, tint = {}) {
  const grp = new THREE.Group(); if (!model) return grp;
  const m = model.clone(true); m.position.set(0, 0, 0);
  m.traverse(o => {
    if (!o.isMesh) return; const n = o.material.name;
    if (swap[n]) o.material = swap[n];
    else if (tint[n]) { const k = o.material.uuid + tint[n]; if (!tinted.has(k)) { const c = o.material.clone(); c.name = n; c.color.set(tint[n]); tinted.set(k, c); } o.material = tinted.get(k); }
  });
  grp.add(m); return grp;
}
