// Builds one cabinet from a project and its preset, the way the real ones were built: two
// laminate side panels cut to a profile and edged in T-moulding, the body set in between
// and a little back from their edges, a monitor well with the tube behind a bezel board and
// smoked glass, a backlit marquee under metal retainers, a control deck that overhangs the
// front, and a steel coin door.
import * as THREE from '../../vendor/three.min.js';
import { sidePanel, marqueeArt, panelArt, bezelCard, dartboard, toTexture, glow } from './art.js';
import { Attract } from './attract.js';
import { RoundedBoxGeometry } from '../vendor/fx.min.js';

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
export const cabinetWidth = preset => (FORMS[preset.form] || FORMS.upright).w;

const CRT_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const CRT_FRAG = `
uniform sampler2D map; uniform float time; uniform float lines; uniform float power; uniform float calm;
varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  p *= 1.0 + dot(p, p) * 0.03;                  // the tube bulges, so the picture pinches at the corners
  vec2 uv = p * 0.5 + 0.5;
  float edge = smoothstep(1.0, 0.97, max(abs(p.x), abs(p.y)));
  vec3 c = pow(texture2D(map, uv).rgb, vec3(2.2));
  float scan = 0.84 + 0.16 * sin(uv.y * lines * 6.28318);   // 15 kHz: visible gaps between lines, not black bars
  float mask = 0.95 + 0.05 * sin(uv.x * lines * 4.0 * 6.28318);
  c *= scan * mask * edge * power;
  c += vec3(0.010, 0.012, 0.014) * edge;        // a dark tube is never quite black
  gl_FragColor = vec4(c * (1.0 - 0.18 * dot(p, p)), 1.0);
}`;

const std = (color, rough = .6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
const shared = {};
const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); return c; };
function edgeFrame(pts, i) { // where an edge sits and how it leans
  const [z0, y0] = pts[i], [z1, y1] = pts[i + 1], dz = z1 - z0, dy = y1 - y0, len = Math.hypot(dz, dy);
  return { y: (y0 + y1) / 2, z: (z0 + z1) / 2, rot: Math.atan2(dz, dy), len, ny: -dz / len, nz: dy / len, dz, dy };
}
function onEdge(obj, f, lift = 0, along = 0) {
  obj.position.set(0, f.y + f.ny * lift + (f.dy / f.len) * along, f.z + f.nz * lift + (f.dz / f.len) * along);
  obj.rotation.x = f.rot; return obj;
}

// `tex` holds the room's shared pictures and relief maps
const rbox = (w, h, d, mat, r = .006) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * .3)), mat);
// a polygon moved in (or, with a negative distance, out) from its own edges; edges on the floor stay put
function insetPoly(pts, d) {
  const n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const [a, b] = pts[i], [c, e] = pts[(i + 1) % n]; area += a * e - c * b; }
  const s = area > 0 ? 1 : -1;
  const lines = pts.map((p, i) => { const q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, k = p[1] === 0 && q[1] === 0 ? 0 : d; return { x: p[0] - dy / l * k * s, y: p[1] + dx / l * k * s, dx, dy }; });
  return pts.map((_, i) => { const a = lines[(i + n - 1) % n], b = lines[i], den = a.dx * b.dy - a.dy * b.dx; if (Math.abs(den) < 1e-9) return [b.x, b.y]; const t = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / den; return [a.x + a.dx * t, a.y + a.dy * t]; });
}
const shapeOf = pts => { const sh = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? sh.lineTo(-z, y) : sh.moveTo(-z, y))); return sh; };
const pathOf = pts => { const p = new THREE.Path(); pts.forEach(([z, y], i) => (i ? p.lineTo(-z, y) : p.moveTo(-z, y))); return p; };
// extrude a profile across the cabinet from x0 to x1
function slab(shape, x0, x1, bev = 0, seg = 2, edge = bev) {
  const g = new THREE.ExtrudeGeometry(shape, bev ? { depth: x1 - x0 - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: edge, bevelOffset: -edge, bevelSegments: seg, curveSegments: 4 } : { depth: x1 - x0, bevelEnabled: false });
  g.rotateY(Math.PI / 2); g.translate(x0 + bev, 0, 0); return g;
}

export function buildCabinet(project, preset, tex) {
  const F = FORMS[preset.form] || FORMS.upright, w = F.w, group = new THREE.Group(), T = .019, IN = .012, wi = w - 2 * T;
  const grain = (rep, k) => (tex.n && tex.n.grain ? { normalMap: (() => { const t = tex.n.grain.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.needsUpdate = true; return t; })(), normalScale: new THREE.Vector2(k, k) } : {});
  const bodyCol = preset.body === 'wood' ? '#5e3e20' : preset.body, TM = { black: '#0c0c0e', red: '#c01a1a', yellow: '#e8c21a' };
  const laminate = new THREE.MeshPhysicalMaterial({ color: bodyCol, roughness: .5, clearcoat: .22, clearcoatRoughness: .4, ...grain(11, .09) });
  shared.metal = shared.metal || std('#8d929c', .34, { metalness: .9 });
  shared.dark = shared.dark || std('#0b0b0d', .85);
  shared.plastic = shared.plastic || new THREE.MeshPhysicalMaterial({ color: '#0d0d10', roughness: .4, clearcoat: .3, clearcoatRoughness: .3 });
  shared.steel = shared.steel || std('#16161a', .62, { metalness: .55, ...grain(9, .6) });
  shared.satin = shared.satin || std('#9a9da3', .42, { metalness: .85 });
  shared.shadow = shared.shadow || toTexture(glow('rgba(0,0,0,1)'));
  shared.spill = shared.spill || toTexture(glow('rgba(255,255,255,1)'));

  // ----- the two side panels, the body between them, and the T-moulding round the panel edges -----
  const outer = shapeOf(F.pts), P = insetPoly(F.pts, IN);
  for (const sx of [-1, 1]) group.add(new THREE.Mesh(slab(outer, sx < 0 ? -w / 2 : w / 2 - T, sx < 0 ? -w / 2 + T : w / 2, .0015, 1), laminate));
  const sf = edgeFrame(P, F.screen);
  const vertical = preset.vertical; let sw = F.sw, sh = F.sh; if (vertical) { sh = Math.min(sf.len - .1, F.sw * 1.02); sw = sh * .75; }
  sw = Math.min(sw, wi - .07);
  const along = F.screenAt ? ((F.screenAt - sf.y) / (sf.dy / sf.len)) : 0;
  const bezelH = F.screenAt ? sh + .12 : sf.len - .014, WELL = .062;
  // the monitor well is cut out of the body's profile, so it has a real floor, roof and depth
  const a0 = P[F.screen], tz = sf.dz / sf.len, ty = sf.dy / sf.len, c0 = sf.len / 2 + along, s0 = c0 - bezelH / 2, s1 = c0 + bezelH / 2;
  const at = (s, depth) => [a0[0] + tz * s - sf.nz * depth, a0[1] + ty * s - sf.ny * depth];
  const Q = [...P.slice(0, F.screen + 1), at(s0, 0), at(s0, WELL), at(s1, WELL), at(s1, 0), ...P.slice(F.screen + 1)];
  group.add(new THREE.Mesh(slab(shapeOf(Q), -wi / 2 - .002, wi / 2 + .002), laminate));
  const band = shapeOf(insetPoly(F.pts, -.0035)); band.holes.push(pathOf(insetPoly(F.pts, .002)));
  const trim = new THREE.MeshPhysicalMaterial({ color: TM[preset.tmold] || TM.black, roughness: .28, clearcoat: .5, clearcoatRoughness: .25 });
  for (const sx of [-1, 1]) group.add(new THREE.Mesh(slab(band, sx < 0 ? -w / 2 - .001 : w / 2 - T - .001, sx < 0 ? -w / 2 + T + .001 : w / 2 + .001, .0065, 3, .0018), trim));

  // printed side panels, cut to the same profile, on the outside of each side
  const side = new THREE.ShapeGeometry(outer); {
    const pos = side.attributes.position, uv = side.attributes.uv, zs = F.pts.map(p => -p[0]), ys = F.pts.map(p => p[1]);
    const x0 = Math.min(...zs), x1 = Math.max(...zs), y1 = Math.max(...ys);
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / (x1 - x0), pos.getY(i) / y1);
    side.rotateY(Math.PI / 2);
  }
  const sideMat = new THREE.MeshPhysicalMaterial({ map: sidePanel(preset, null), roughness: .46, clearcoat: .25, clearcoatRoughness: .45, side: THREE.DoubleSide, ...grain(12, .05) });
  const sideFlip = side.clone(); { const uv = sideFlip.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(sx > 0 ? side : sideFlip, sideMat); m.position.x = sx * (w / 2 + .0012); group.add(m); }

  // ----- the monitor: tube, bezel board with its opening, instruction card, smoked glass -----
  const well = onEdge(new THREE.Group(), sf, 0, along); group.add(well);
  const attract = new Attract(project, preset);
  const screenTex = toTexture(attract.canvas); screenTex.minFilter = THREE.LinearFilter; screenTex.generateMipmaps = false;
  const tw = sw + .03, th = sh + .03, tube = new THREE.PlaneGeometry(tw, th, 14, 14); {
    const pos = tube.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / tw, y = pos.getY(i) / th; pos.setZ(i, .018 * (1 - 2 * (x * x + y * y))); }
    tube.computeVertexNormals();
  }
  const screenMat = new THREE.ShaderMaterial({ uniforms: { map: { value: screenTex }, time: { value: 0 }, lines: { value: attract.h }, power: { value: 1.7 }, calm: { value: 0 } }, vertexShader: CRT_VERT, fragmentShader: CRT_FRAG, toneMapped: false });
  const picture = new THREE.Mesh(tube, screenMat); picture.position.z = -.05; well.add(picture);
  const board = new THREE.Shape(); { const bw = wi / 2, bh = bezelH / 2; board.moveTo(-bw, -bh); board.lineTo(bw, -bh); board.lineTo(bw, bh); board.lineTo(-bw, bh); board.closePath();
    const hw = sw / 2 - .004, hh = sh / 2 - .004, r = .022, hole = new THREE.Path(); hole.moveTo(-hw + r, -hh); hole.lineTo(hw - r, -hh); hole.quadraticCurveTo(hw, -hh, hw, -hh + r); hole.lineTo(hw, hh - r); hole.quadraticCurveTo(hw, hh, hw - r, hh); hole.lineTo(-hw + r, hh); hole.quadraticCurveTo(-hw, hh, -hw, hh - r); hole.lineTo(-hw, -hh + r); hole.quadraticCurveTo(-hw, -hh, -hw + r, -hh); board.holes.push(hole); }
  const bezel = new THREE.Mesh(new THREE.ExtrudeGeometry(board, { depth: .012, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2, curveSegments: 8 }), shared.dark); bezel.position.z = -.046; well.add(bezel);
  if (!F.screenAt && sf.len - sh > .14) { const card = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(wi - .06, sw + .04), (sf.len - sh) / 2 - .04), new THREE.MeshBasicMaterial({ map: bezelCard(preset, project), toneMapped: false })); card.material.color.setScalar(.5); card.position.set(0, -(sh / 2 + (sf.len - sh) / 4) - .002, -.0285); well.add(card); }
  shared.glass = shared.glass || new THREE.MeshPhysicalMaterial({ color: '#06080c', roughness: .05, metalness: .9, transparent: true, opacity: .22, depthWrite: false, envMapIntensity: 1.4, clearcoat: 1, clearcoatRoughness: .04 });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(wi - .004, bezelH - .004), shared.glass); pane.position.z = -.006; well.add(pane);
  for (const sy of [-1, 1]) { const clip = rbox(wi, .014, .012, shared.plastic, .004); clip.position.set(0, sy * (bezelH / 2 - .005), -.002); well.add(clip); }

  // ----- the marquee: a lit sheet behind clear plastic, held top and bottom by metal retainers -----
  const mf = edgeFrame(P, F.marquee);
  const marqueeMat = new THREE.MeshBasicMaterial({ map: marqueeArt(preset, null), toneMapped: false }); marqueeMat.color.setScalar(.82);
  group.add(onEdge(new THREE.Mesh(new THREE.PlaneGeometry(wi - .006, mf.len - .028), marqueeMat), mf, .004));
  shared.plex = shared.plex || new THREE.MeshPhysicalMaterial({ color: '#0a0c10', roughness: .08, metalness: .9, transparent: true, opacity: .1, depthWrite: false, envMapIntensity: 1.2 });
  group.add(onEdge(new THREE.Mesh(new THREE.PlaneGeometry(wi - .006, mf.len - .028), shared.plex), mf, .0065));
  for (const sy of [-1, 1]) group.add(onEdge(rbox(wi, .02, .014, shared.metal, .004), mf, .008, sy * (mf.len / 2 - .01)));
  if (F.marquee > F.screen + 1 && tex.grille) { const gf = edgeFrame(P, F.marquee - 1); if (gf.len > .12) { const gm = new THREE.Mesh(new THREE.PlaneGeometry(wi - .04, Math.min(gf.len - .02, (wi - .04) / 4)), new THREE.MeshStandardMaterial({ map: tex.grille, roughness: .7 })); group.add(onEdge(gm, gf, .002)); } }

  // ----- the control deck: a thick slab that overhangs the front, printed on top -----
  const pf = edgeFrame(P, F.panel), DK = .03, deck = rbox(w + .004, pf.len + .03, DK, [shared.plastic, shared.plastic, shared.plastic, shared.plastic, new THREE.MeshPhysicalMaterial({ map: panelArt(preset), roughness: .42, clearcoat: .3, clearcoatRoughness: .35 }), shared.plastic], .009);
  group.add(onEdge(deck, pf, DK / 2 - .008, -.012));
  const panel = onEdge(new THREE.Group(), pf, DK - .008 + .0005, -.004);
  const cap = (col, rough = .22) => new THREE.MeshPhysicalMaterial({ color: col, roughness: rough, clearcoat: .6, clearcoatRoughness: .2 });
  const btn = (x, y, col, r = .017) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r * .94, r, .012, 28), cap(col)); b.rotation.x = Math.PI / 2; b.position.set(x, y, .009);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(r * .93, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), cap(col)); dish.rotation.x = Math.PI / 2; dish.scale.z = .22; dish.position.set(x, y, .015);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.32, r * 1.4, .007, 28), cap(col, .3)); ring.rotation.x = Math.PI / 2; ring.position.set(x, y, .0035); panel.add(ring, b, dish); return b; };
  const stick = (x, y, col) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(.0048, .0048, .078, 14), shared.metal); s.rotation.x = Math.PI / 2; s.position.set(x, y, .04);
    const k = new THREE.Mesh(new THREE.SphereGeometry(.0195, 32, 20), cap(col, .16)); k.position.set(x, y, .086);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(.03, .032, .004, 32), shared.plastic); d.rotation.x = Math.PI / 2; d.position.set(x, y, .002);
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(.008, .013, .012, 20), shared.plastic); boot.rotation.x = Math.PI / 2; boot.position.set(x, y, .009); panel.add(s, k, d, boot); };
  const span = wi / 2 - .09, py = pf.len * .06, buttons = [];
  if (preset.controls === 'trackball') { const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 40, 24), cap('#e9e6dc', .12)); b.position.set(0, py, .006); const collar = new THREE.Mesh(new THREE.TorusGeometry(.043, .006, 10, 40), shared.plastic); collar.position.set(0, py, .003); panel.add(b, collar); for (const sx of [-1, 1]) buttons.push(btn(sx * span * .7, py, '#c8281f', .02)); }
  else if (preset.controls === 'buzzers') { ['#c8281f', '#e4c21c', '#2f9a48', '#2a6fd6'].forEach((col, i) => buttons.push(btn((i - 1.5) * span * .55, py, col, .034))); }
  else if (preset.controls === 'keys') { for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { const key = rbox(.03, .03, .014, cap(r === 2 && k > 6 ? '#c8281f' : '#cfc9b8', .45), .004); key.position.set((k - 4) * .038 + r * .008, py + (1 - r) * .04, .007); panel.add(key); } }
  else if (preset.controls === 'spinner') { const k = new THREE.Mesh(new THREE.CylinderGeometry(.03, .034, .028, 40), shared.satin); k.rotation.x = Math.PI / 2; k.position.set(-span * .4, py, .014); panel.add(k); for (let i = 0; i < 3; i++) buttons.push(btn(span * (.1 + i * .3), py, ['#e9e6dc', '#c8281f', '#2a6fd6'][i])); }
  else { for (const sx of [-1, 1]) { const col = sx < 0 ? '#c8281f' : '#2a6fd6'; stick(sx * span * .78, py, col); for (let i = 0; i < 3; i++) buttons.push(btn(sx * span * .78 + (sx < 0 ? 1 : -1) * (.07 + i * .048), py + (i - 1) * .012, col)); } }
  group.add(panel);

  // ----- the coin door: a wrinkle-black steel door in its frame, two mechs with lit reject buttons, a lock, a return cup -----
  const fz = F.front - IN, dw = Math.min(.34, wi - .14), dh = dw * 1.22;
  const reject = paint(64, 96, g => { g.fillStyle = '#c21a10'; g.fillRect(0, 0, 64, 96); g.fillStyle = '#2a0503'; g.font = '700 30px "Arimo", sans-serif'; g.textAlign = 'center'; g.fillText('25\u00a2', 32, 42); g.font = '700 9px "Arimo", sans-serif'; g.fillText('PUSH TO', 32, 66); g.fillText('REJECT', 32, 78); });
  const rejectTex = toTexture(reject), slotMat = new THREE.MeshStandardMaterial({ map: rejectTex, roughness: .35, emissive: '#ff2a12', emissiveMap: rejectTex, emissiveIntensity: 1.6 });
  if (F.front > .15) {
    const door = new THREE.Group(); door.position.set(0, .13 + dh / 2, fz); group.add(door);
    const part = (m, x, y, z) => { m.position.set(x, y, z); door.add(m); return m; };
    part(rbox(dw + .034, dh + .034, .014, shared.dark, .005), 0, 0, .003); part(rbox(dw, dh, .012, shared.steel, .004), 0, 0, .009);
    for (const sx of [-1, 1]) { const x = sx * dw * .235, y = dh * .2;
      part(rbox(.092, .14, .008, shared.satin, .003), x, y, .018); part(rbox(.036, .054, .008, slotMat, .003), x - .014, y - .018, .024); part(rbox(.007, .036, .004, shared.dark, .001), x + .024, y + .028, .0225);
      part(rbox(.03, .012, .006, shared.dark, .002), x - .014, y + .038, .023); }
    part(rbox(dw * .56, .078, .01, shared.satin, .003), 0, -dh * .3, .016); part(rbox(dw * .46, .05, .004, shared.dark, .002), 0, -dh * .3 - .004, .0215); const flap = part(rbox(dw * .46, .03, .004, shared.satin, .002), 0, -dh * .3 + .014, .024); flap.rotation.x = -.35;
    const lock = part(new THREE.Mesh(new THREE.CylinderGeometry(.011, .012, .012, 24), shared.metal), dw * .37, -dh * .03, .02); lock.rotation.x = Math.PI / 2; part(rbox(.003, .011, .002, shared.dark, .0005), dw * .37, -dh * .03, .0265);
    for (const sy of [-1, 1]) { const hinge = part(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .05, 14), shared.dark), -dw / 2 - .012, sy * dh * .3, .012); hinge.userData.flat = true; }
    const kick = rbox(wi, .085, .004, shared.satin, .0015); kick.position.set(0, .0425, fz + .002); group.add(kick);
  }

  // the floor in front takes a little of the screen's light; on machines without real shadows, a soft patch where it stands
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.9, 1.5), new THREE.MeshBasicMaterial({ map: shared.spill, color: preset.glow || '#aebcff', transparent: true, opacity: .07, depthWrite: false, blending: THREE.AdditiveBlending }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(0, .007, F.front + .55); spill.renderOrder = 2; group.add(spill);
  if (tex.low) { const contact = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.3, 2.0), new THREE.MeshBasicMaterial({ map: shared.shadow, transparent: true, opacity: .8, depthWrite: false })); contact.rotation.x = -Math.PI / 2; contact.position.set(0, .006, -.02); contact.renderOrder = 1; group.add(contact); }
  if (F.board) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .03, 48), [shared.dark, new THREE.MeshStandardMaterial({ map: dartboard(preset), roughness: .9 }), shared.dark]); b.rotation.x = Math.PI / 2; b.position.set(0, F.board, fz + .016); group.add(b); }

  attract.draw(0, true); screenTex.needsUpdate = true;
  const top = Math.max(...F.pts.map(p => p[1]));
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w, top, .9), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, top / 2, 0); group.add(hit);
  return {
    // the printed art arrives after the cabinet is standing
    setArt(sideImg, marqueeImg) { attract.setArt(sideImg); if (sideImg) { sideMat.map.dispose(); sideMat.map = sidePanel(preset, sideImg); sideMat.needsUpdate = true; } marqueeMat.map.dispose(); marqueeMat.map = marqueeArt(preset, sideImg, marqueeImg); marqueeMat.needsUpdate = true; },
    group, hit, attract, screenTex, screenMat, marqueeMat, slotMat, buttons, project, preset,
    eye: { y: Math.min(1.6, sf.y + (F.screenAt ? along : 0) + .2), dist: preset.form === 'deluxe' ? 1.6 : 1.3, lookY: F.screenAt || sf.y - .08 },
    width: w, depthFront: F.front,
  };
}
