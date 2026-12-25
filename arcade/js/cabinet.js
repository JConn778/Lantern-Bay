// Builds one cabinet from a project and its preset. The cabinet itself is modelled in Blender,
// one model a shape (tools/arcade/models/cabinet.py); here it gets its colours, its printed
// sides, marquee and deck, the monitor in its moulded surround, and its controls.
import * as THREE from '../../vendor/three.min.js';
import { sidePanel, marqueeArt, panelArt, bezelCard, dartboard, toTexture, glow } from './art.js';
import { Attract } from './attract.js';
import { dress } from './model.js';
import { RoundedBoxGeometry } from '../vendor/fx.min.js';

// Side profiles, the same as in the model's script, as (depth, height) points going round from the back foot. Depth is positive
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
  float white = min(c.r, min(c.g, c.b));        // a page of plain white would glare: hold it back, leave colour alone
  c *= scan * mask * edge * power * mix(1.0, 0.4, smoothstep(0.25, 0.9, white));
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
export function buildCabinet(project, preset, tex) {
  const F = FORMS[preset.form] || FORMS.upright, w = F.w, group = new THREE.Group(), T = .019, IN = .012, wi = w - 2 * T;
  const grain = (rep, k) => (tex.n && tex.n.grain ? { normalMap: (() => { const t = tex.n.grain.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.needsUpdate = true; return t; })(), normalScale: new THREE.Vector2(k, k) } : {});
  const bodyCol = preset.body === 'wood' ? '#5e3e20' : preset.body, TM = { black: '#0c0c0e', red: '#c01a1a', yellow: '#e8c21a' };
  shared.dark = shared.dark || std('#0b0b0d', .85);
  shared.plastic = shared.plastic || new THREE.MeshPhysicalMaterial({ color: '#0d0d10', roughness: .4, clearcoat: .3, clearcoatRoughness: .3 });
  shared.shadow = shared.shadow || toTexture(glow('rgba(0,0,0,1)'));
  shared.spill = shared.spill || toTexture(glow('rgba(255,255,255,1)'));

  // ----- the cabinet itself, from its model (tools/arcade/models/cabinet.py), in this machine's colours and prints -----
  const P = insetPoly(F.pts, IN), sf = edgeFrame(P, F.screen), pf = edgeFrame(P, F.panel), mf = edgeFrame(P, F.marquee);
  const flip = t => { t.flipY = false; return t; }; // a model from Blender reads its pictures top-down
  const sideMat = new THREE.MeshPhysicalMaterial({ map: flip(sidePanel(preset, null)), roughness: .46, clearcoat: .25, clearcoatRoughness: .45, ...grain(12, .05) });
  const marqueeMat = new THREE.MeshBasicMaterial({ map: flip(marqueeArt(preset, null)), toneMapped: false }); marqueeMat.color.setScalar(.82);
  const reject = paint(64, 96, g => { g.fillStyle = '#c21a10'; g.fillRect(0, 0, 64, 96); g.fillStyle = '#2a0503'; g.font = '700 30px "Arimo", sans-serif'; g.textAlign = 'center'; g.fillText('25\u00a2', 32, 42); g.font = '700 9px "Arimo", sans-serif'; g.fillText('PUSH TO', 32, 66); g.fillText('REJECT', 32, 78); });
  const rejectTex = flip(toTexture(reject)), slotMat = new THREE.MeshStandardMaterial({ map: rejectTex, roughness: .35, emissive: '#ff2a12', emissiveMap: rejectTex, emissiveIntensity: 1.6 });
  const prints = { art_side: sideMat, art_marquee: marqueeMat, art_reject: slotMat, art_deck: new THREE.MeshPhysicalMaterial({ map: flip(panelArt(preset)), roughness: .42, clearcoat: .3, clearcoatRoughness: .35 }) };
  if (F.board) prints.art_board = new THREE.MeshStandardMaterial({ map: flip(dartboard(preset)), roughness: .85 });
  const shell = dress(tex.models['cab-' + (FORMS[preset.form] ? preset.form : 'upright')], prints, { tint_lam: bodyCol, tint_trim: TM[preset.tmold] || TM.black }); group.add(shell);

  // ----- the monitor's place: which way up the picture is, and how much of the well it fills -----
  const vertical = preset.vertical; let sw = F.sw, sh = F.sh; if (vertical) { sh = Math.min(sf.len - .1, F.sw * 1.02); sw = sh * .75; }
  sw = Math.min(sw, wi - .07);
  const along = F.screenAt ? ((F.screenAt - sf.y) / (sf.dy / sf.len)) : 0, bezelH = F.screenAt ? sh + .12 : sf.len - .014;

  // ----- the monitor: tube, bezel board with its opening, instruction card, smoked glass -----
  const well = onEdge(new THREE.Group(), sf, 0, along); group.add(well);
  const attract = new Attract(project, preset);
  const screenTex = toTexture(attract.canvas); screenTex.minFilter = THREE.LinearFilter; screenTex.generateMipmaps = false;
  const tw = sw + .03, th = sh + .03, tube = new THREE.PlaneGeometry(tw, th, 14, 14); {
    const pos = tube.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / tw, y = pos.getY(i) / th; pos.setZ(i, .018 * (1 - 2 * (x * x + y * y))); }
    tube.computeVertexNormals();
  }
  const screenMat = new THREE.ShaderMaterial({ uniforms: { map: { value: screenTex }, time: { value: 0 }, lines: { value: attract.h }, power: { value: 2.3 }, calm: { value: 0 } }, vertexShader: CRT_VERT, fragmentShader: CRT_FRAG, toneMapped: false });
  const picture = new THREE.Mesh(tube, screenMat); picture.position.z = -.05; well.add(picture);
  // the surround: a flat board round the edge, then a lip, then a slope down to the glass of the tube
  { const ring = (hw, hh, r, z, n = 8) => { const out = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([x, y, q]) => { for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; out.push([x * (hw - r) + Math.cos(a) * r, y * (hh - r) + Math.sin(a) * r, z]); } }); return out; };
    const hw = sw / 2, hh = sh / 2, rings = [ring(wi / 2, bezelH / 2, .0005, -.022), ring(hw + .034, hh + .034, .034, -.022), ring(hw + .031, hh + .031, .034, -.0195), ring(hw + .026, hh + .026, .032, -.0205), ring(hw - .002, hh - .002, .024, -.046), ring(hw - .004, hh - .004, .023, -.056)], n = rings[0].length, pos = [], idx = [];
    rings.slice(1).forEach((b, k) => { const a = rings[k], o = pos.length / 3; for (const p of [...a, ...b]) pos.push(...p); for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(o + i, o + j, o + n + i, o + j, o + n + j, o + n + i); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); shared.bezel = shared.bezel || new THREE.MeshStandardMaterial({ color: '#0b0b0d', roughness: .62, side: THREE.DoubleSide }); well.add(new THREE.Mesh(g, shared.bezel)); }
  if (!F.screenAt && sf.len - sh > .14) { const card = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(wi - .06, sw + .04), (sf.len - sh) / 2 - .04), new THREE.MeshBasicMaterial({ map: bezelCard(preset, project), toneMapped: false })); card.material.color.setScalar(.5); card.position.set(0, -(sh / 2 + (sf.len - sh) / 4) - .002, -.0214); well.add(card); }
  shared.glass = shared.glass || new THREE.MeshPhysicalMaterial({ color: '#06080c', roughness: .05, metalness: .9, transparent: true, opacity: .22, depthWrite: false, envMapIntensity: 1.4, clearcoat: 1, clearcoatRoughness: .04 });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(wi - .004, bezelH - .004), shared.glass); pane.position.z = -.006; well.add(pane);
  for (const sy of [-1, 1]) { const clip = rbox(wi, .014, .012, shared.plastic, .004); clip.position.set(0, sy * (bezelH / 2 - .005), -.002); well.add(clip); }

  // ----- the controls, set out on the deck -----
  const panel = onEdge(new THREE.Group(), pf, .0226, -.004), span = wi / 2 - .09, py = pf.len * .06, buttons = [];
  const set = (name, x, y, col) => { const m = dress(tex.models.controls && tex.models.controls.getObjectByName(name), {}, { tint_ctl: col || '#0d0d10' }); m.rotation.x = Math.PI / 2; m.position.set(x, y, 0); panel.add(m); return m; };
  const btn = (x, y, col) => buttons.push(set('button', x, y, col));
  if (preset.controls === 'trackball') { set('trackball', 0, py, '#e9e6dc'); for (const sx of [-1, 1]) btn(sx * span * .62, py, '#c8281f'); }
  else if (preset.controls === 'buzzers') ['#c8281f', '#e4c21c', '#2f9a48', '#2a6fd6'].forEach((col, i) => buttons.push(set('buzzer', (i - 1.5) * span * .55, py, col)));
  else if (preset.controls === 'keys') { for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) set('key', (k - 4) * .038 + r * .008, py + (1 - r) * .04, r === 2 && k > 6 ? '#c8281f' : '#cfc9b8'); }
  else if (preset.controls === 'spinner') { set('spinner', -span * .4, py); for (let i = 0; i < 3; i++) btn(span * (.1 + i * .3), py, ['#e9e6dc', '#c8281f', '#2a6fd6'][i]); }
  else for (const sx of [-1, 1]) { const col = sx < 0 ? '#c8281f' : '#2a6fd6'; set('stick', sx * span * .78, py, col); for (let i = 0; i < 3; i++) btn(sx * span * .78 + (sx < 0 ? 1 : -1) * (.062 + i * .043), py + (i - 1) * .012, col); }
  group.add(panel);

  // on machines without real shadows, a soft patch where it stands
  if (tex.low) { const contact = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.3, 2.0), new THREE.MeshBasicMaterial({ map: shared.shadow, transparent: true, opacity: .8, depthWrite: false })); contact.rotation.x = -Math.PI / 2; contact.position.set(0, .006, -.02); contact.renderOrder = 1; group.add(contact); }

  attract.draw(0, true); screenTex.needsUpdate = true;
  const top = Math.max(...F.pts.map(p => p[1]));
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w, top, .9), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, top / 2, 0); group.add(hit);
  return {
    // the printed art arrives after the cabinet is standing
    setArt(sideImg, marqueeImg) { attract.setArt(sideImg); if (sideImg) { sideMat.map.dispose(); sideMat.map = flip(sidePanel(preset, sideImg)); sideMat.needsUpdate = true; } marqueeMat.map.dispose(); marqueeMat.map = flip(marqueeArt(preset, sideImg, marqueeImg)); marqueeMat.needsUpdate = true; },
    group, hit, attract, screenTex, screenMat, marqueeMat, slotMat, buttons, project, preset,
    // what on this machine gives off light: the marquee and the picture
    lights: [{ group, at: [0, mf.y, mf.z], n: [0, mf.ny, mf.nz], u: [wi / 2, 0, 0], v: [0, mf.dy / 2, mf.dz / 2], mat: marqueeMat, k: 70 }, { mesh: picture, w: sw, h: sh, canvas: attract.canvas, k: 40 }],
    eye: { y: Math.min(1.6, sf.y + (F.screenAt ? along : 0) + .2), dist: preset.form === 'deluxe' ? 1.6 : 1.3, lookY: F.screenAt || sf.y - .08 },
    width: w, depthFront: F.front,
  };
}
