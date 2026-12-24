// Holograms. A project's hologram is its island from the bay (js/island.js): the model
// that says what the project is, standing on its own piece of land, drawn the way a
// projector would draw it. Every edge is a fine line of light, every surface a faint
// plane that brightens where it turns away, and the land is contour rings. It assembles
// from the ground up, part by part; pulled apart, each part of the model moves out from
// the middle; thrown away, it scatters.
import * as THREE from '../../vendor/three.min.js';

export const CYAN = new THREE.Color('#4fc8ff');
export const AMBER = new THREE.Color('#ff9a3c');
// a line is one device pixel wide, so on a dense screen it carries less light: make up for it
export const THIN = { value: 0.55 };
// half the size of the glass, so reflections stop at its edge
export const GLASS = { value: new THREE.Vector2(5, 3) };
// how steeply the photograph looks down on the table (set by the stage for each photograph)
export const LEAN = { value: 0.26 };

// ---------- shaders ----------
// where a point of the model is: pulled apart from the middle part by part, assembling from the
// ground up, or blown away. Shared by the lines and the surfaces.
const PLACE = /* glsl */`
uniform float uTime, uBuild, uExplode, uDissolve, uTop, uGlitch;
uniform vec3 uFling;
attribute vec3 aCentre;
attribute float aPart;
vec3 rdir(float r) { return normalize(vec3(sin(r * 91.7), cos(r * 53.3) * .6 + .3, sin(r * 27.1 + 1.3))); }
// returns the point; a: how much of it has arrived, k: how much of it has gone
vec3 place(vec3 p, float seed, out float a, out float k) {
  vec3 away = (aCentre - vec3(0., uTop * .2, 0.)) * vec3(.85, .5, .85);
  p += (away + vec3(0., aCentre.y * .3, 0.)) * uExplode;
  float t = clamp(aCentre.y / uTop, 0., 1.) * .55 + aPart * .2 + seed * .12;
  float b = uBuild * 1.25;
  a = smoothstep(t, t + .12, b);
  p += (1. - a) * (rdir(seed) * .35 + vec3(0., .3, 0.));
  k = smoothstep(aPart * .5, aPart * .5 + .5, uDissolve);
  p += k * (uFling * (.5 + aPart * 1.5) + rdir(aPart + .5) * .6 + vec3(0., k * .35, 0.));
  float band = step(.975, fract(sin(floor(p.y * 16. + uTime * 9.) * 12.9898) * 43758.5453));
  p.x += band * .04 * uGlitch;
  return p;
}`;
const LINE_VS = PLACE + /* glsl */`
attribute float aRand, aDim;
varying float vA, vFlash, vY, vBase, vDim;
varying vec3 vW;
void main() {
  float a, k;
  vec3 p = place(position, aRand, a, k);
  float t = clamp(aCentre.y / uTop, 0., 1.) * .55 + aPart * .2 + aRand * .12;
  vFlash = a * (1. - smoothstep(t + .06, t + .34, uBuild * 1.25));
  vA = a * (1. - k);
  vY = p.y; vBase = position.y; vDim = aDim;
  vec4 w = modelMatrix * vec4(p, 1.);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const LINE_FS = /* glsl */`
uniform float uTime, uGlow, uHot, uFlick, uThin, uMirror;
uniform vec2 uGlass;
uniform vec3 uColor;
varying float vA, vFlash, vY, vBase, vDim;
varying vec3 vW;
void main() {
  if (vA < .003 || vBase < -.002) discard;                 // nothing of it hangs below the water it stood in
  if (uMirror > .5) { // a reflection only shows where there is glass to show it
    vec3 g = cameraPosition + (vW - cameraPosition) * (cameraPosition.y / (cameraPosition.y - vW.y));
    if (abs(g.x) > uGlass.x || abs(g.z) > uGlass.y) discard;
  }
  vec3 c = mix(uColor, vec3(.78, .94, 1.), uHot * .55);
  float scan = .8 + .2 * sin(gl_FragCoord.y * 1.9 - uTime * 5.);
  float sweep = smoothstep(.06, 0., abs(fract(vY * 1.6 - uTime * .22) - .5) - .44);
  c *= uGlow * uFlick * scan * (1. + sweep * .9) * (1. + uHot * .5) + vFlash * 1.4;
  gl_FragColor = vec4(c, vA * uThin * vDim);
}`;
// the surfaces: almost nothing face on, brighter where they turn away, so the shape reads as glass
const FILL_VS = PLACE + /* glsl */`
attribute float aLum;
varying float vA, vLum, vFace, vBase, vY;
void main() {
  float a, k;
  vec3 p = place(position, aPart, a, k);
  vA = a * (1. - k); vLum = aLum; vBase = position.y; vY = p.y;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;
const FILL_FS = /* glsl */`
uniform float uTime, uGlow, uHot, uFlick;
uniform vec3 uColor;
varying float vA, vLum, vFace, vBase, vY;
void main() {
  if (vA < .003 || vBase < -.002) discard;
  float rim = pow(1. - vFace, 2.2);
  float scan = .78 + .22 * sin(gl_FragCoord.y * 1.9 - uTime * 5.);
  float sweep = smoothstep(.06, 0., abs(fract(vY * 1.6 - uTime * .22) - .5) - .44);
  vec3 c = mix(uColor, vec3(.78, .94, 1.), uHot * .4) * (.03 + .09 * vLum + rim * (.1 + .16 * vLum)) * (1. + sweep * .6);
  gl_FragColor = vec4(c * uGlow * uFlick * scan * vA, 1.);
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
const unseen = new THREE.MeshBasicMaterial({ visible: false });

export class Holo {
  // model: what js/island.js made of the project's island
  constructor(project, model, { accent } = {}) {
    this.project = project;
    const u = this.u = {
      uTime: { value: 0 }, uBuild: { value: 0 }, uExplode: { value: 0 }, uDissolve: { value: 0 },
      uTop: { value: model.top }, uGlitch: { value: 0 }, uFling: { value: new THREE.Vector3() },
      uGlow: { value: 1 }, uHot: { value: 0 }, uFlick: { value: 1 },
      uThin: THIN, uMirror: { value: 0 }, uGlass: GLASS, uColor: { value: new THREE.Color(accent || CYAN) },
    };
    this.uMirror = { ...u, uGlow: { value: 0.07 }, uMirror: { value: 1 } };
    // A model is drawn as if it were solid: its surfaces are laid into the depth of the picture first
    // (and nothing else), so a line or a face that is behind another is not drawn through it.
    const SOLID = { depthTest: true, depthFunc: THREE.LessEqualDepth };
    this.lineMat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: LINE_VS, fragmentShader: LINE_FS, ...ADD, ...SOLID });
    this.mirrorMat = new THREE.ShaderMaterial({ uniforms: this.uMirror, vertexShader: LINE_VS, fragmentShader: LINE_FS, ...ADD });
    this.fillMat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: FILL_VS, fragmentShader: FILL_FS, ...ADD, ...SOLID, side: THREE.DoubleSide });
    this.depthMat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: FILL_VS, fragmentShader: FILL_FS, side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 });

    this.root = new THREE.Group();          // where it stands on the table
    this.lift = new THREE.Group();          // how high it hovers
    this.spin = new THREE.Group();          // turn, tip and size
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

    // the island: one unit across, standing on its ring
    this.w = 1; this.h = model.top;
    this.reach = 0.6;                       // how far from its middle a hand can be and still take it
    this.foot = 0.52;                       // the ring it stands on
    this.solid = new THREE.Mesh(model.fill, this.depthMat);
    this.fill = new THREE.Mesh(model.fill, this.fillMat); this.fill.renderOrder = 3;
    this.lines = new THREE.LineSegments(model.lines, this.lineMat); this.lines.renderOrder = 4;
    this.mirror = new THREE.LineSegments(model.lines, this.mirrorMat); this.mirror.renderOrder = 1;
    // what a pointer takes hold of: the space the island fills, not every line of it
    this.hit = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, Math.max(0.3, model.top), 16).translate(0, Math.max(0.3, model.top) / 2, 0), unseen);
    this.spin.add(this.solid, this.fill, this.lines, this.hit); this.underSpin.add(this.mirror);

    // state
    this.pos = new THREE.Vector2(); this.vel = new THREE.Vector2();
    this.size = 0.5; this.sizeTo = 0.5; this.hover = 0.1; this.hoverTo = 0.1;
    this.yaw = 0; this.yawVel = 0; this.pitch = 0; this.pitchTo = 0; this.lean = new THREE.Vector2();
    this.explodeTo = 0; this.hot = 0; this.dim = 1; this.dimTo = 1; this.light = 0; // light: what it throws on the table
    this.state = 'off'; // off | building | rest | held | free | going | stage | leaving | binned
    this.t = 0; this.seed = Math.random() * 100; this.idle = 0;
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
      this.t += dt / (calm ? 0.5 : 1.9);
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
    u.uGlow.value = (1.25 - 0.2 * big) * this.dim;
    this.uMirror.uGlow.value = 0.07 * (1 - big) * this.dim;   // the glass shows a small one faintly; a big one would only be doubled

    this.yaw += this.yawVel * dt;
    const lean = this.lean;
    for (const [g, l] of [[this.spin, this.lift], [this.underSpin, this.underLift]]) {
      l.position.y = this.hover;
      g.scale.setScalar(this.size);
      g.rotation.set(lean.y + this.pitch, this.yaw, -lean.x, 'YXZ');
    }
    this.root.position.set(this.pos.x, 0, this.pos.y);

    const shown = u.uBuild.value * (1 - u.uDissolve.value);
    this.light = shown * (0.55 + 0.45 * u.uHot.value) * (0.5 + this.size * 0.4) * u.uFlick.value * this.dim;
    const foot = this.size * this.foot;
    this.beam.scale.set(foot * 0.9, this.hover + 0.02, foot * 0.9);
    this.beamU.uK.value = 0.03 * shown * (1 + u.uHot.value) * this.dim;
    this.labelMat.opacity += ((this.open || this.state === 'stage' || this.state === 'going' ? 0 : shown * (0.35 + 0.65 * this.dim)) - this.labelMat.opacity) * ease(8);
    const lh = (0.19 + 0.03 * u.uHot.value) * (0.3 + 0.7 * this.labelRows);
    this.label.scale.set(lh * this.labelAspect, lh, 1);
    this.label.position.set(0, 0.06, foot * 0.92 + 0.06 + lh * 0.5);
  }

  assemble(after = 'rest') { this.root.visible = true; this.state = 'building'; this.after = after; this.t = 0; this.u.uBuild.value = 0; this.u.uDissolve.value = 0; }
  // dir: the way it was going, in table coordinates
  scatter(dir) {
    const v = new THREE.Vector3(dir.x, 0.25, dir.y).applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.yaw).multiplyScalar(1 / Math.max(0.3, this.size));
    this.u.uFling.value.copy(v);
    this.state = 'leaving'; this.t = 0;
  }
}
