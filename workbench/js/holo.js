// Holograms. A project's hologram is its own interface, read from its own page by
// scan.js and stood up as a slab of light: the layout's layers one behind another,
// the outlines of its panels and buttons as fine lines, its text and pictures in the
// bench's colour. Pulling it apart separates the layers, front controls from the
// panels behind them.
import * as THREE from '../../vendor/three.min.js';
import { drawLayers, LAYERS } from './scan.js';

export const CYAN = new THREE.Color('#4fc8ff');
export const AMBER = new THREE.Color('#ff9a3c');
// a line is one device pixel wide, so on a dense screen it carries less light: make up for it
export const THIN = { value: 0.55 };
// half the size of the glass, so reflections stop at its edge
export const GLASS = { value: new THREE.Vector2(5, 3) };
// how far a slab leans back to face whoever is looking: more, the more steeply the photograph looks down
export const LEAN = { value: 0.26 };

const GAP = '0.035', SPREAD = '0.3'; // between layers at rest, and how much further when pulled apart

// ---------- shaders ----------
// the outlines: assembled from the ground up out of scattered light, blown away when thrown
const LINE_VS = /* glsl */`
uniform float uTime, uBuild, uExplode, uDissolve, uTop, uGlitch;
uniform vec3 uFling;
attribute float aRand, aLayer;
varying float vA, vFlash, vY;
varying vec3 vW;
vec3 rdir(float r) { return normalize(vec3(sin(r * 91.7), cos(r * 53.3) * .6 + .3, sin(r * 27.1 + 1.3))); }
void main() {
  vec3 p = position;
  p.z += aLayer * (${GAP} + ${SPREAD} * uExplode);
  float t = clamp(position.y / uTop, 0., 1.) * .68 + aRand * .3;
  float b = uBuild * 1.32;
  float a = smoothstep(t, t + .1, b);
  vFlash = a * (1. - smoothstep(t + .05, t + .32, b));
  p += (1. - a) * (rdir(aRand) * .5 + vec3(0., .25, 0.));
  float k = smoothstep(aRand * .5, aRand * .5 + .5, uDissolve);
  p += k * (uFling * (.5 + aRand * 1.5) + rdir(aRand + .5) * .6 + vec3(0., k * .35, 0.));
  vA = a * (1. - k);
  float band = step(.975, fract(sin(floor(p.y * 16. + uTime * 9.) * 12.9898) * 43758.5453));
  p.x += band * .04 * uGlitch;
  vY = p.y;
  vec4 w = modelMatrix * vec4(p, 1.);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const LINE_FS = /* glsl */`
uniform float uTime, uGlow, uHot, uFlick, uThin, uMirror;
uniform vec2 uGlass;
uniform vec3 uColor;
varying float vA, vFlash, vY;
varying vec3 vW;
void main() {
  if (vA < .003) discard;
  if (uMirror > .5) { // a reflection only shows where there is glass to show it
    vec3 g = cameraPosition + (vW - cameraPosition) * (cameraPosition.y / (cameraPosition.y - vW.y));
    if (abs(g.x) > uGlass.x || abs(g.z) > uGlass.y) discard;
  }
  vec3 c = mix(uColor, vec3(.78, .94, 1.), uHot * .55);
  float scan = .8 + .2 * sin(gl_FragCoord.y * 1.9 - uTime * 5.);
  float sweep = smoothstep(.06, 0., abs(fract(vY * .8 - uTime * .22) - .5) - .44);
  c *= uGlow * uFlick * scan * (1. + sweep * .9) * (1. + uHot * .5) + vFlash * 1.4;
  gl_FragColor = vec4(c, vA * uThin);
}`;

// a layer: the drawing of everything at one depth of the interface
const SHEET_VS = /* glsl */`
uniform float uExplode, uLayer, uTime, uGlitch;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  p.z += uLayer * (${GAP} + ${SPREAD} * uExplode);
  float band = step(.975, fract(sin(floor(p.y * 16. + uTime * 9.) * 12.9898) * 43758.5453));
  p.x += band * .04 * uGlitch;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const SHEET_FS = /* glsl */`
uniform sampler2D uMap;
uniform float uTime, uBuild, uDissolve, uGlow, uHot, uFlick, uLayer, uSeed;
varying vec2 vUv;
void main() {
  vec2 uv = vUv;
  // thrown away: it comes apart in strips
  float strip = fract(sin(floor(uv.y * 34.) * 78.233 + uSeed) * 43758.5453);
  uv.x += (strip - .5) * uDissolve * .7;
  float gone = smoothstep(strip * .6, strip * .6 + .4, uDissolve);
  // assembled: drawn in from the bottom, the back layer first
  float b = uBuild * 1.45 - (uLayer + 1.5) * .09;
  float drawn = smoothstep(uv.y - .02, uv.y + .02, b);
  float front = smoothstep(.07, 0., abs(uv.y - b)) * step(0., b) * step(b, 1.2);
  if (uv.x < 0. || uv.x > 1.) discard;
  vec4 t = texture2D(uMap, uv);
  float scan = .78 + .22 * sin(gl_FragCoord.y * 1.9 - uTime * 5.);
  vec3 c = t.rgb * uGlow * uFlick * scan * (1. + uHot * .35) * drawn + vec3(.5, .85, 1.) * front * .5 * (.2 + t.a);
  gl_FragColor = vec4(c * (1. - gone), 1.);
}`;

const beamGeo = new THREE.CylinderGeometry(1, 0.16, 1, 40, 1, true).translate(0, 0.5, 0);
const BEAM_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const BEAM_FS = `uniform vec3 uColor; uniform float uK, uTime; varying vec2 vUv;
void main(){ float a = pow(1. - vUv.y, 2.4) * (.75 + .25 * sin(vUv.x * 150. + uTime * .6)); gl_FragColor = vec4(uColor * a * uK, 1.); }`;

let labelFont = 'sans-serif';
export function setLabelFont(f) { labelFont = f; }
function labelTexture(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const size = 46, font = `500 ${size}px ${labelFont}`;
  g.font = font;
  let rows = [text]; // a long name takes two lines
  if (g.measureText(text).width > 420 && text.includes(' ')) {
    const words = text.split(' '); let best = 1, gap = Infinity;
    for (let i = 1; i < words.length; i++) { const d = Math.abs(g.measureText(words.slice(0, i).join(' ')).width - g.measureText(words.slice(i).join(' ')).width); if (d < gap) { gap = d; best = i; } }
    rows = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  }
  c.width = Math.min(1024, Math.ceil(Math.max(...rows.map(r => g.measureText(r).width))) + 40); c.height = 20 + rows.length * 56;
  g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.shadowColor = 'rgba(0, 10, 20, .9)'; g.shadowBlur = 10;
  g.fillStyle = '#e9f8ff';
  rows.forEach((r, i) => g.fillText(r, c.width / 2, 40 + i * 56, c.width - 24));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { tex: t, aspect: c.width / c.height, rows: rows.length };
}

const ADD = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending };
const sheetTexture = canvas => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true; return t; };

export class Holo {
  constructor(project, plan, { accent } = {}) {
    this.project = project;
    const u = this.u = {
      uTime: { value: 0 }, uBuild: { value: 0 }, uExplode: { value: 0 }, uDissolve: { value: 0 },
      uTop: { value: 1 }, uGlitch: { value: 0 }, uFling: { value: new THREE.Vector3() },
      uGlow: { value: 1 }, uHot: { value: 0 }, uFlick: { value: 1 },
      uThin: THIN, uMirror: { value: 0 }, uGlass: GLASS, uColor: { value: new THREE.Color(accent || CYAN) },
    };
    this.uMirror = { ...u, uGlow: { value: 0.16 }, uMirror: { value: 1 } };
    this.lineMat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: LINE_VS, fragmentShader: LINE_FS, ...ADD });
    this.mirrorMat = new THREE.ShaderMaterial({ uniforms: this.uMirror, vertexShader: LINE_VS, fragmentShader: LINE_FS, ...ADD });

    this.root = new THREE.Group();          // where it stands on the table
    this.lift = new THREE.Group();          // how high it hovers
    this.spin = new THREE.Group();          // turn, lean and size
    this.lift.add(this.spin);
    this.under = new THREE.Group(); this.under.scale.y = -1;
    this.underLift = new THREE.Group(); this.underSpin = new THREE.Group();
    this.underLift.add(this.underSpin); this.under.add(this.underLift);

    this.beamU = { uColor: { value: CYAN.clone() }, uK: { value: 0.02 }, uTime: u.uTime };
    this.beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({ uniforms: this.beamU, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, ...ADD, side: THREE.DoubleSide }));
    this.beam.renderOrder = 2;

    const { tex, aspect, rows } = labelTexture(project.short || project.title);
    this.labelRows = rows; this.labelAspect = aspect;
    this.labelMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false, opacity: 0 });
    this.label = new THREE.Sprite(this.labelMat); this.label.renderOrder = 6;
    this.root.add(this.under, this.beam, this.lift, this.label);

    // state
    this.pos = new THREE.Vector2(); this.vel = new THREE.Vector2();
    this.size = 0.5; this.sizeTo = 0.5; this.hover = 0.1; this.hoverTo = 0.1;
    this.yaw = 0; this.yawVel = 0; this.pitch = 0; this.pitchTo = 0; this.lean = new THREE.Vector2();
    this.explodeTo = 0; this.hot = 0; this.dim = 1; this.dimTo = 1; this.light = 0; // light: what it throws on the table
    this.state = 'off'; // off | building | rest | held | free | going | stage | leaving | binned
    this.t = 0; this.seed = Math.random() * 100; this.idle = 0;
    this.sheets = []; this.detail = false;
    this.setPlan(plan);
  }

  // the plan it is drawn from: the gallery's words at first, the app's own layout once it has been read
  setPlan(plan) {
    this.plan = plan;
    for (const m of [this.lines, this.mirror]) if (m) m.removeFromParent();
    if (this.lines) this.lines.geometry.dispose();
    for (const s of this.sheets) { s.removeFromParent(); s.material.uniforms.uMap.value.dispose(); s.material.dispose(); }
    if (this.sheets[0]) this.sheets[0].geometry.dispose();
    const a = plan.w / plan.h;
    // a wide screen stands 1 tall; a phone's stands a little taller and much narrower
    this.h = a >= 1 ? 1 : 1.3; this.w = this.h * a;
    this.reach = Math.max(this.w, this.h) * 0.6;   // how far from its middle a hand can be and still take it
    this.foot = this.w * 0.52;                      // the ring it stands on
    this.u.uTop.value = this.h;

    // outlines of everything that has an edge
    const P = [], R = [], Ly = [];
    const kx = this.w / plan.w, ky = this.h / plan.h, mid = (LAYERS - 1) / 2;
    const seg = (x0, y0, x1, y1, l, r) => { P.push(x0 * kx - this.w / 2, this.h - y0 * ky, 0, x1 * kx - this.w / 2, this.h - y1 * ky, 0); R.push(r, r); Ly.push(l - mid, l - mid); };
    const rect = (x, y, w, h, l) => { const r = Math.random(); seg(x, y, x + w, y, l, r); seg(x + w, y, x + w, y + h, l, r); seg(x + w, y + h, x, y + h, l, r); seg(x, y + h, x, y, l, r); };
    rect(0, 0, plan.w, plan.h, 0);
    for (const it of plan.items) if (it.t !== 'text' && it.w > 6 && it.h > 6) rect(it.x, it.y, it.w, it.h, it.layer);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aRand', new THREE.Float32BufferAttribute(R, 1)); geo.setAttribute('aLayer', new THREE.Float32BufferAttribute(Ly, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, this.h / 2, 0), 6);
    this.lines = new THREE.LineSegments(geo, this.lineMat); this.lines.renderOrder = 4;
    this.mirror = new THREE.LineSegments(geo, this.mirrorMat); this.mirror.renderOrder = 1;
    this.spin.add(this.lines); this.underSpin.add(this.mirror);

    this.sheets = [];
    const sheetGeo = new THREE.PlaneGeometry(this.w, this.h).translate(0, this.h / 2, 0);
    this.draw(false).forEach((canvas, i) => {
      const { uTime, uBuild, uDissolve, uExplode, uGlow, uHot, uFlick, uGlitch } = this.u;
      const m = new THREE.Mesh(sheetGeo, new THREE.ShaderMaterial({
        uniforms: { uMap: { value: sheetTexture(canvas) }, uLayer: { value: i - mid }, uSeed: { value: this.seed + i }, uTime, uBuild, uDissolve, uExplode, uGlow, uHot, uFlick, uGlitch },
        vertexShader: SHEET_VS, fragmentShader: SHEET_FS, ...ADD, side: THREE.DoubleSide,
      }));
      m.renderOrder = 3; m.frustumCulled = false;
      this.spin.add(m); this.sheets.push(m);
    });
    this.detail = false;
  }
  draw(fine) { return drawLayers(this.plan, (fine ? 1500 : 560) * Math.min(1, this.plan.w / this.plan.h)); }
  // drawn finely while it is the open project, coarsely while it is one of many
  setDetail(fine) {
    if (fine === this.detail) return;
    this.detail = fine;
    this.draw(fine).forEach((canvas, i) => {
      const u = this.sheets[i].material.uniforms.uMap;
      u.value.dispose(); u.value = sheetTexture(canvas);
    });
  }

  // dt-stepped easing toward targets; the bench moves pos and vel itself
  update(dt, time, { calm }) {
    const u = this.u, ease = k => 1 - Math.exp(-k * dt);
    u.uTime.value = time + this.seed;
    this.size += (this.sizeTo - this.size) * ease(7);
    this.hover += (this.hoverTo - this.hover) * ease(6);
    u.uExplode.value += (this.explodeTo - u.uExplode.value) * ease(5);
    u.uHot.value += (this.hot - u.uHot.value) * ease(10);
    this.pitch += (this.pitchTo - this.pitch) * ease(8);
    this.dim += (this.dimTo - this.dim) * ease(5);

    if (this.state === 'building') {
      this.t += dt / (calm ? 0.5 : 1.7);
      u.uBuild.value = Math.min(1, this.t);
      if (this.t >= 1) this.state = this.after || 'rest';
    }
    if (this.state === 'leaving') {
      this.t += dt / (calm ? 0.35 : 0.85);
      u.uDissolve.value = Math.min(1, this.t);
      if (this.t >= 1) { this.state = 'binned'; this.root.visible = false; }
    }
    // a hologram is never quite steady: a slow breath, now and then a dropped frame
    const n = Math.sin(time * 13.7 + this.seed) * Math.sin(time * 7.3 + this.seed * 2.1);
    const drop = calm ? 0 : Math.max(0, Math.sin(time * 0.9 + this.seed * 3.3) - 0.985) * 40;
    u.uFlick.value = calm ? 1 : 0.94 + 0.06 * n - Math.min(0.5, drop) * (0.5 + 0.5 * Math.sin(time * 90));
    u.uGlitch.value = calm ? 0 : (drop > 0 ? 1 : 0) + (this.state === 'building' ? 0.6 : 0) + (this.state === 'held' ? 0.25 : 0);
    const big = Math.min(1, Math.max(0, (this.size - 0.6) / 1.2));
    u.uGlow.value = (this.plan.items[0]?.soft ? 0.8 - 0.22 * big : 1.1 + 0.5 * big) * this.dim; // a picture carries more light than a drawing of outlines
    this.uMirror.uGlow.value = 0.16 * this.dim;

    this.yaw += this.yawVel * dt;
    const lean = this.lean;
    for (const [g, l] of [[this.spin, this.lift], [this.underSpin, this.underLift]]) {
      l.position.y = this.hover;
      g.scale.setScalar(this.size);
      g.rotation.set(lean.y + this.pitch - LEAN.value, this.yaw, -lean.x, 'YXZ');
    }
    this.root.position.set(this.pos.x, 0, this.pos.y);

    const shown = u.uBuild.value * (1 - u.uDissolve.value);
    this.light = shown * (0.55 + 0.45 * u.uHot.value) * (0.5 + this.size * 0.4) * u.uFlick.value * this.dim;
    const foot = this.size * this.foot;
    this.beam.scale.set(foot * 0.9, this.hover + 0.02, foot * 0.35);
    this.beamU.uK.value = 0.03 * shown * (1 + u.uHot.value) * this.dim;
    this.labelMat.opacity += ((this.open || this.state === 'stage' || this.state === 'going' ? 0 : shown * (0.35 + 0.65 * this.dim)) - this.labelMat.opacity) * ease(8);
    const lh = (0.19 + 0.03 * u.uHot.value) * (0.3 + 0.7 * this.labelRows);
    this.label.scale.set(lh * this.labelAspect, lh, 1);
    this.label.position.set(0, 0.06, foot * 0.5 + 0.16 + lh * 0.5);
  }

  assemble(after = 'rest') { this.root.visible = true; this.state = 'building'; this.after = after; this.t = 0; this.u.uBuild.value = 0; this.u.uDissolve.value = 0; }
  // dir: the way it was going, in table coordinates
  scatter(dir) {
    const v = new THREE.Vector3(dir.x, 0.25, dir.y).applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.yaw).multiplyScalar(1 / Math.max(0.3, this.size));
    this.u.uFling.value.copy(v);
    this.state = 'leaving'; this.t = 0;
  }
}
