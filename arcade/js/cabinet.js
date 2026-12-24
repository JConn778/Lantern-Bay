// Builds one cabinet from a project and its preset: a black laminate plywood body cut to a
// side profile, printed side panels, T-moulding, a backlit marquee over a speaker grille,
// a control panel, a steel coin door and a curved CRT behind glass.
import * as THREE from '../../vendor/three.min.js';
import { sidePanel, marqueeArt, panelArt, dartboard, toTexture, glow } from './art.js';
import { Attract } from './attract.js';

// Side profiles, as (depth, height) points going round from the back foot. Depth is positive
// toward the player. `screen`, `panel` and `marquee` name the edge each part sits on.
const FORMS = {
  upright: { w: .66, pts: [[-.42, 0], [.3, 0], [.3, .8], [.44, .88], [.44, .94], [.1, 1.02], [.0, 1.56], [.3, 1.63], [.3, 1.86], [-.26, 1.92], [-.42, 1.76]], panel: 4, screen: 5, marquee: 7, front: .3, sw: .5, sh: .385 },
  deluxe: { w: .96, pts: [[-.5, 0], [.34, 0], [.34, .82], [.52, .9], [.52, .97], [.12, 1.06], [.0, 1.72], [.36, 1.8], [.36, 2.06], [-.3, 2.12], [-.5, 1.96]], panel: 4, screen: 5, marquee: 7, front: .34, sw: .76, sh: .56 },
  lowboy: { w: .8, pts: [[-.5, 0], [.34, 0], [.34, .6], [.48, .68], [.48, .73], [.16, .8], [-.22, 1.24], [-.22, 1.3], [-.22, 1.56], [-.5, 1.56]], panel: 4, screen: 5, marquee: 7, front: .34, sw: .6, sh: .46, stool: true },
  podium: { w: .7, pts: [[-.34, 0], [.26, 0], [.26, .1], [.12, .16], [.12, .84], [.4, .92], [.4, .98], [.06, 1.07], [-.04, 1.52], [.14, 1.57], [.14, 1.78], [-.34, 1.78]], panel: 6, screen: 7, marquee: 9, front: .12, sw: .52, sh: .36 },
  darts: { w: .7, pts: [[-.3, 0], [.2, 0], [.2, .86], [.32, .92], [.32, .97], [.2, 1.0], [.2, 2.06], [.25, 2.08], [.25, 2.3], [-.3, 2.3]], panel: 4, screen: 5, marquee: 7, front: .2, sw: .4, sh: .3, screenAt: 1.86, board: 1.42 },
};
export const FORM_NAMES = Object.keys(FORMS);

const CRT_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const CRT_FRAG = `
uniform sampler2D map; uniform float time; uniform float lines; uniform float power; uniform float calm;
varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  p *= 1.0 + dot(p, p) * 0.045;                 // the tube bulges, so the picture pinches at the corners
  vec2 uv = p * 0.5 + 0.5;
  float edge = smoothstep(1.0, 0.94, max(abs(p.x), abs(p.y)));
  float off = 0.0016 * (1.0 + dot(p, p));
  vec3 c = vec3(texture2D(map, uv + vec2(off, 0.0)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(off, 0.0)).b);
  c = pow(c, vec3(2.2));
  float scan = 0.74 + 0.26 * sin(uv.y * lines * 6.28318);
  float mask = 0.92 + 0.08 * sin(uv.x * lines * 1.3333 * 6.28318);
  float roll = 1.0 + (1.0 - calm) * 0.04 * sin(uv.y * 9.0 - time * 5.0);
  float flick = 1.0 + (1.0 - calm) * 0.02 * sin(time * 53.0);
  c *= scan * mask * roll * flick * edge * power;
  c += vec3(0.010, 0.012, 0.016) * edge;        // a dark tube is never quite black
  float vig = 1.0 - 0.3 * dot(p, p);
  gl_FragColor = vec4(c * vig, 1.0);
}`;

const std = (color, rough = .6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
const shared = {};
function edgeFrame(pts, i) { // where an edge sits and how it leans
  const [z0, y0] = pts[i], [z1, y1] = pts[i + 1], dz = z1 - z0, dy = y1 - y0, len = Math.hypot(dz, dy);
  return { y: (y0 + y1) / 2, z: (z0 + z1) / 2, rot: Math.atan2(dz, dy), len, ny: -dz / len, nz: dy / len, dz, dy };
}
function onEdge(obj, f, lift = 0, along = 0) {
  obj.position.set(0, f.y + f.ny * lift + (f.dy / f.len) * along, f.z + f.nz * lift + (f.dz / f.len) * along);
  obj.rotation.x = f.rot; return obj;
}

// `tex` holds the room's shared photographs: coin door and speaker grille
export function buildCabinet(project, preset, tex) {
  const F = FORMS[preset.form] || FORMS.upright, w = F.w, group = new THREE.Group(), c = preset.colors;
  shared.laminate = shared.laminate || std('#0c0c0f', .58);
  shared.metal = shared.metal || std('#8d929c', .35, { metalness: .9 });
  shared.shadow = shared.shadow || toTexture(glow('rgba(0,0,0,1)'));

  // body
  const shape = new THREE.Shape(); F.pts.forEach(([z, y], i) => (i ? shape.lineTo(-z, y) : shape.moveTo(-z, y)));
  const body = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); body.rotateY(Math.PI / 2); body.translate(-w / 2, 0, 0);
  group.add(new THREE.Mesh(body, shared.laminate));

  // printed side panels, cut to the same profile
  const side = new THREE.ShapeGeometry(shape); {
    const pos = side.attributes.position, uv = side.attributes.uv, zs = F.pts.map(p => -p[0]), ys = F.pts.map(p => p[1]);
    const x0 = Math.min(...zs), x1 = Math.max(...zs), y1 = Math.max(...ys);
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / (x1 - x0), pos.getY(i) / y1);
    side.rotateY(Math.PI / 2);
  }
  const sideMat = new THREE.MeshStandardMaterial({ map: sidePanel(preset, null), roughness: .5, side: THREE.DoubleSide });
  const sideFlip = side.clone(); { const uv = sideFlip.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(sx > 0 ? side : sideFlip, sideMat); m.position.x = sx * (w / 2 + .003); group.add(m); }
  // T-moulding: the plastic edge strip, in the cabinet's accent colour
  const trim = std(c[1], .32);
  for (let i = 0; i < F.pts.length - 1; i++) {
    const f = edgeFrame(F.pts, i); if (f.len < .03) continue;
    for (const sx of [-1, 1]) { const t = onEdge(new THREE.Mesh(new THREE.BoxGeometry(.016, f.len + .012, .014), trim), f, -.004); t.position.x = sx * (w / 2 + .001); group.add(t); }
  }

  // monitor: bezel, tube, and a sheet of smoked glass over both
  const sf = edgeFrame(F.pts, F.screen);
  const vertical = preset.vertical; let sw = F.sw, sh = F.sh; if (vertical) { sh = Math.min(sf.len - .08, F.sw * 1.02); sw = sh * .75; }
  const along = F.screenAt ? ((F.screenAt - sf.y) / (sf.dy / sf.len)) : 0;
  const bezelH = F.screenAt ? sh + .12 : sf.len - .01;
  group.add(onEdge(new THREE.Mesh(new THREE.PlaneGeometry(w - .03, bezelH), std('#060607', .9)), sf, .003, along));
  const attract = new Attract(project, preset);
  const screenTex = toTexture(attract.canvas); screenTex.minFilter = THREE.LinearFilter; screenTex.generateMipmaps = false;
  const tube = new THREE.PlaneGeometry(sw, sh, 10, 10); {
    const pos = tube.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / sw, y = pos.getY(i) / sh; pos.setZ(i, .016 * (1 - 2 * (x * x + y * y))); }
  }
  const screenMat = new THREE.ShaderMaterial({ uniforms: { map: { value: screenTex }, time: { value: 0 }, lines: { value: attract.h / 2 }, power: { value: 2.1 }, calm: { value: 0 } }, vertexShader: CRT_VERT, fragmentShader: CRT_FRAG, toneMapped: false });
  group.add(onEdge(new THREE.Mesh(tube, screenMat), sf, .006, along));
  const surround = std('#111114', .8); // the black card surround that frames the tube
  for (const [bw, bh, bx, by] of [[sw + .09, .045, 0, sh / 2 + .022], [sw + .09, .045, 0, -sh / 2 - .022], [.045, sh, sw / 2 + .022, 0], [.045, sh, -sw / 2 - .022, 0]]) {
    const holder = onEdge(new THREE.Group(), sf, .012, along); const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, .022), surround); b.position.set(bx, by, 0); holder.add(b); group.add(holder);
  }
  shared.glass = shared.glass || new THREE.MeshStandardMaterial({ color: '#0a0c10', roughness: .06, metalness: 1, transparent: true, opacity: .2, depthWrite: false, envMapIntensity: 1.2 });
  group.add(onEdge(new THREE.Mesh(new THREE.PlaneGeometry(w - .04, bezelH - .01), shared.glass), sf, .03, along));

  // marquee, lit from behind, with the speaker grille under its lip
  const mf = edgeFrame(F.pts, F.marquee);
  const marqueeMat = new THREE.MeshBasicMaterial({ map: marqueeArt(preset, null), toneMapped: false }); marqueeMat.color.setScalar(.78);
  group.add(onEdge(new THREE.Mesh(new THREE.PlaneGeometry(w - .05, mf.len - .03), marqueeMat), mf, .004));
  group.add(onEdge(new THREE.Mesh(new THREE.BoxGeometry(w - .02, .018, .02), shared.metal), mf, .008, mf.len / 2 - .009), onEdge(new THREE.Mesh(new THREE.BoxGeometry(w - .02, .018, .02), shared.metal), mf, .008, -mf.len / 2 + .009));
  if (F.marquee > F.screen + 1 && tex.grille) { const gf = edgeFrame(F.pts, F.marquee - 1); if (gf.len > .12) { const gm = new THREE.Mesh(new THREE.PlaneGeometry(w - .06, Math.min(gf.len - .02, (w - .06) / 4)), new THREE.MeshStandardMaterial({ map: tex.grille, roughness: .7 })); group.add(onEdge(gm, gf, .003)); } }

  // control panel
  const pf = edgeFrame(F.pts, F.panel), panel = onEdge(new THREE.Group(), pf, .003);
  panel.add(new THREE.Mesh(new THREE.PlaneGeometry(w - .01, pf.len), new THREE.MeshStandardMaterial({ map: panelArt(preset), roughness: .45 })));
  const btn = (x, y, col, r = .017) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, .014, 16), std(col, .25)); b.rotation.x = Math.PI / 2; b.position.set(x, y, .007); const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.3, r * 1.3, .006, 16), std('#0a0a0c', .4)); ring.rotation.x = Math.PI / 2; ring.position.set(x, y, .003); panel.add(ring, b); return b; };
  const stick = (x, y, col) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .085, 8), shared.metal); s.rotation.x = Math.PI / 2; s.position.set(x, y, .042); const k = new THREE.Mesh(new THREE.SphereGeometry(.02, 16, 12), std(col, .2)); k.position.set(x, y, .09); const d = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .004, 16), std('#0a0a0c', .5)); d.rotation.x = Math.PI / 2; d.position.set(x, y, .002); panel.add(s, k, d); };
  const span = w / 2 - .1, py = pf.len * .08, buttons = [];
  if (preset.controls === 'trackball') { const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 20, 14), std('#e9e6dc', .15)); b.position.set(0, py, .004); panel.add(b); for (const sx of [-1, 1]) buttons.push(btn(sx * span * .7, py, '#c8281f', .02)); }
  else if (preset.controls === 'buzzers') { ['#c8281f', '#e4c21c', '#2f9a48', '#2a6fd6'].forEach((col, i) => buttons.push(btn((i - 1.5) * span * .55, py, col, .034))); }
  else if (preset.controls === 'keys') { for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { const key = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .012), std(r === 2 && k > 6 ? '#c8281f' : '#cfc9b8', .5)); key.position.set((k - 4) * .038 + r * .008, py + (1 - r) * .04, .006); panel.add(key); } }
  else if (preset.controls === 'spinner') { const k = new THREE.Mesh(new THREE.CylinderGeometry(.03, .034, .028, 24), shared.metal); k.rotation.x = Math.PI / 2; k.position.set(-span * .4, py, .014); panel.add(k); for (let i = 0; i < 3; i++) buttons.push(btn(span * (.1 + i * .3), py, ['#e9e6dc', '#c8281f', '#2a6fd6'][i])); }
  else { for (const sx of [-1, 1]) { const col = sx < 0 ? '#c8281f' : '#2a6fd6'; stick(sx * span * .78, py, col); for (let i = 0; i < 3; i++) buttons.push(btn(sx * span * .78 + (sx < 0 ? 1 : -1) * (.07 + i * .048), py + (i - 1) * .012, col)); } }
  group.add(panel);

  // coin door: a photograph of the real thing, its reject buttons lit
  const dw = Math.min(.36, w - .16), dh = dw * 1.25;
  const slotMat = new THREE.MeshStandardMaterial({ map: tex.coin || null, color: tex.coin ? '#ffffff' : '#1b1b22', roughness: .5, metalness: .3, emissive: '#ff2a12', emissiveMap: tex.coinGlow || null, emissiveIntensity: tex.coinGlow ? 1.6 : 0 });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), slotMat); door.position.set(0, .12 + dh / 2, F.front + .004); if (F.front > .15) group.add(door);

  // the floor under and in front: a soft shadow where it stands, a little light where the screen spills
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.3, 2.0), new THREE.MeshBasicMaterial({ map: shared.shadow, transparent: true, opacity: .8, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.set(0, .006, -.02); contact.renderOrder = 1; group.add(contact);
  shared.spill = shared.spill || toTexture(glow('rgba(150,170,255,1)'));
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.6), new THREE.MeshBasicMaterial({ map: shared.spill, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(0, .008, F.front + .75); spill.renderOrder = 2; group.add(spill);

  if (F.board) { const b = new THREE.Mesh(new THREE.CircleGeometry(.25, 40), new THREE.MeshStandardMaterial({ map: dartboard(preset), roughness: .9 })); b.position.set(0, F.board, F.front + .006); group.add(b); }
  if (F.stool) { const st = new THREE.Group(); const seat = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .06, 24), std('#7a1616', .45)); seat.position.y = .56; const leg = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .54, 10), shared.metal); leg.position.y = .28; const foot = new THREE.Mesh(new THREE.CylinderGeometry(.17, .19, .025, 24), shared.metal); foot.position.y = .013; st.add(seat, leg, foot); st.position.set(0, 0, F.front + .5); group.add(st); }

  attract.draw(0, true); screenTex.needsUpdate = true;
  const top = Math.max(...F.pts.map(p => p[1]));
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w, top, .9), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, top / 2, 0); group.add(hit);
  return {
    // the printed art arrives after the cabinet is standing
    setArt(sideImg, marqueeImg) { if (sideImg) { sideMat.map.dispose(); sideMat.map = sidePanel(preset, sideImg); sideMat.needsUpdate = true; } marqueeMat.map.dispose(); marqueeMat.map = marqueeArt(preset, sideImg, marqueeImg); marqueeMat.needsUpdate = true; },
    group, hit, attract, screenTex, screenMat, marqueeMat, slotMat, buttons, project, preset,
    eye: { y: Math.min(1.6, sf.y + (F.screenAt ? along : 0) + .2), dist: preset.form === 'deluxe' ? 1.6 : 1.3, lookY: F.screenAt || sf.y - .08 },
    width: w, depthFront: F.front,
  };
}
