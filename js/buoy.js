// The buoy out past the mouth of the bay, where every visit starts until the
// device has answered it. A plain buoy with a lamp cage on top and two blanks
// painted on its float. What is typed fills the blanks. The right answer lights its
// lamp like a lantern and it sinks; a wrong one makes it shudder and wipes the blanks.
import * as THREE from '../vendor/three.min.js';
import { curve } from './util.js';

const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';
const R = 0.6, BAND0 = 0.02, BAND1 = 0.82; // the float's radius, and the band the blanks are painted on
const CW = 1536, CH = Math.round(CW * (BAND1 - BAND0) / (2 * Math.PI * R));

const std = (color, o = {}) => curve(new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o }));

function softDisc(inner = 0.35) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(inner, 'rgba(255,255,255,0.4)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeBuoy() {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);

  // the float: dark red below the waterline, weathered cream above, a chamfered deck
  const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  body.add(new THREE.Mesh(lathe([[0, -0.75], [R * 0.7, -0.7], [R, -0.45], [R, BAND0 + 0.001]]), std('#8e2f26', { roughness: 0.85 })));
  body.add(new THREE.Mesh(lathe([[R, BAND1 - 0.001], [R, BAND1 + 0.05], [R * 0.86, BAND1 + 0.12], [0, BAND1 + 0.12]]), std('#e9e7e1')));

  // the band the blanks are painted on, drawn fresh whenever what is typed changes
  const canvas = document.createElement('canvas'); canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const bandMat = std('#ffffff', { map: tex, roughness: 0.7 });
  // uv u = 0.5 faces -z, toward the eye that comes from the north
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R, R, BAND1 - BAND0, 48, 1, true), bandMat);
  band.position.y = (BAND0 + BAND1) / 2;
  body.add(band);
  const SLOT = 0.34 / (2 * Math.PI * R) * CW, GAP = 0.14 / (2 * Math.PI * R) * CW; // blank width and the space between, in pixels
  function paint(chars = []) {
    ctx.fillStyle = '#eeebe4'; ctx.fillRect(0, 0, CW, CH);
    // a little weather on the paint
    ctx.globalAlpha = 0.06; ctx.fillStyle = '#6b5a40';
    for (let i = 0; i < 70; i++) ctx.fillRect((i * 523) % CW, (i * 97) % CH, 30 + (i * 37) % 90, 3 + (i % 4));
    ctx.globalAlpha = 1;
    const cx = CW / 2, base = CH * 0.66;
    [-1, 1].forEach((side, k) => {
      const x = cx + side * (SLOT + GAP) / 2;
      ctx.fillStyle = '#16181c';
      ctx.fillRect(x - SLOT / 2, base, SLOT, CH * 0.055);
      if (chars[k]) {
        ctx.font = `${Math.round(SLOT * 0.9)}px ${EMOJI}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(chars[k], x, base - CH * 0.04);
      }
    });
    tex.needsUpdate = true;
  }
  paint();

  // the lamp cage: four legs up to a small platform, a lens, a cap
  const iron = std('#2b2f36', { roughness: 0.55, metalness: 0.35 });
  const TOP = BAND1 + 1.0;
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2 + Math.PI / 4;
    const A = new THREE.Vector3(Math.cos(a) * R * 0.62, BAND1 + 0.1, Math.sin(a) * R * 0.62), B = new THREE.Vector3(Math.cos(a) * 0.13, TOP, Math.sin(a) * 0.13);
    const d = B.clone().sub(A), leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, d.length(), 6), iron);
    leg.position.copy(A).addScaledVector(d, 0.5); leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    body.add(leg);
  }
  for (const y of [BAND1 + 0.45]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.4, 0.016, 5, 20), iron); ring.rotation.x = Math.PI / 2; ring.position.y = y; body.add(ring); }
  const placed = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  body.add(placed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), iron), 0, TOP, 0));
  const lensMat = curve(new THREE.MeshBasicMaterial({ color: new THREE.Color('#7a6a52') }));
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 14), lensMat); lens.position.y = TOP + 0.12; body.add(lens);
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; body.add(placed(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.018), iron), Math.cos(a) * 0.115, TOP + 0.12, Math.sin(a) * 0.115)); }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.13, 14), iron); cap.position.y = TOP + 0.285; body.add(cap);
  // the light it gives once lit: a halo round the lens, and a pool spreading on the water
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(0.25), color: '#ffc46b', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(2.4); halo.position.y = TOP + 0.12; body.add(halo);
  const spill = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), curve(new THREE.MeshBasicMaterial({ map: softDisc(0.2), color: '#ff9f45', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
  spill.rotation.x = -Math.PI / 2; spill.position.y = 0.03; spill.renderOrder = 2;
  group.add(spill);

  body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  const state = { lit: 0, sink: 0, shake: 0 };
  const LENS0 = new THREE.Color('#7a6a52'), LENS1 = new THREE.Color('#ffd28a').multiplyScalar(6);
  function update(t, still) {
    const s = still ? 0 : 1;
    // a slow swell under it
    body.position.y = (0.07 * Math.sin(t * 0.9) + 0.025 * Math.sin(t * 2.1 + 1)) * s - state.sink * 3.4;
    body.rotation.x = (0.05 * Math.sin(t * 0.7 + 0.4)) * s + state.sink * 0.35;
    body.rotation.z = (0.04 * Math.sin(t * 0.8 + 2)) * s + Math.sin(t * 46) * 0.07 * state.shake;
    lensMat.color.copy(LENS0).lerp(LENS1, state.lit);
    halo.material.opacity = 0.9 * state.lit;
    spill.material.opacity = 0.55 * state.lit * (1 - state.sink * 0.6);
  }
  update(0, true);
  return { group, state, paint, update };
}

// a faint burst of warm light far off in the mist: the lantern being lit
export function makeBurst() {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(0.18), color: '#ffb257', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.renderOrder = 3;
  return s;
}
