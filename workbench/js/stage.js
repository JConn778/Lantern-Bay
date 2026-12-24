// The room is a photograph. Each plate in plates/ is a still of the same shop: the
// bench dark, the bench lit, and the stereo up close. This module shows the right
// one, keeps a camera whose view of the table plane matches the photograph exactly,
// and draws on top of it everything that is light: the table's projection grid, the
// holograms, the dust in the beams, the bloom.
import * as THREE from '../../vendor/three.min.js';
import { CYAN, AMBER, THIN, GLASS, LEAN } from './holo.js';
import { PLATES } from './plates.js';

export const MAX_PADS = 40;

const TABLE_FS = /* glsl */`
uniform vec2 uSize;
uniform float uTime, uStage, uStageHot, uOn, uCalm, uInset;
uniform vec4 uPads[${MAX_PADS}];
uniform vec3 uColor, uAmber;
varying vec2 vP;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float line(float d, float w) { return smoothstep(w, 0., abs(d)); }
void main() {
  vec2 p = vP;
  float px = fwidth(p.x) + fwidth(p.y);
  float edge = box(p, uSize * .5 - uInset, .12);
  if (edge > 0.) discard;
  vec3 col = vec3(0.);
  float inner = smoothstep(0., -1.4, edge);

  // survey grid, strongest in the middle of the glass
  vec2 g = abs(fract(p * 4. + .5) - .5) / 4.;
  vec2 G = abs(fract(p + .5) - .5);
  float grid = line(min(g.x, g.y), px) * .04 + line(min(G.x, G.y), px * 1.3) * .1;
  col += uColor * grid * (.25 + .75 * inner);

  // the rim: a keyline, and ticks counted off along it
  float rim = line(edge + .1, px * 1.4) * .55 + line(edge + .16, px) * .2;
  float along = abs(p.x) / uSize.x > abs(p.y) / uSize.y ? p.y : p.x;
  float ticks = step(.47, abs(fract(along * 4.) - .5)) * step(-.26, edge) * step(edge, -.18) * .5;
  ticks += step(.485, abs(fract(along) - .5)) * step(-.34, edge) * step(edge, -.18) * .75;
  col += uColor * (rim + ticks);

  // the centre: where a project is put to be opened
  float r = length(p), a = atan(p.y, p.x);
  float hot = uStageHot;
  float ring = line(r - uStage, px * 1.6) * (.7 + hot);
  float dash = step(.5, fract((a + uTime * .12 * (1. - uCalm)) * 7.6394)) * line(r - uStage - .1, px * 1.3) * .6;
  float dash2 = step(.72, fract((a - uTime * .07 * (1. - uCalm)) * 3.8197)) * line(r - uStage + .16, px * 2.2) * (.5 + hot);
  float fine = line(r - uStage * .62, px) * .25 + line(r - uStage * .3, px) * .18;
  float spokes = step(.96, abs(fract(a * 3.8197) - .5) * 2.) * step(uStage + .16, r) * step(r, uStage + .3) * .8;
  float well = smoothstep(uStage, 0., r) * (.04 + .1 * hot);
  col += mix(uColor, uAmber, hot * .85) * (ring + dash + dash2 + fine + spokes + well);

  // every hologram throws its light down on the glass
  for (int i = 0; i < ${MAX_PADS}; i++) {
    vec4 pad = uPads[i];
    if (pad.z <= 0.) continue;
    float d = length(p - pad.xy);
    col += uColor * pad.z * (exp(-d * d / (pad.w * pad.w * .5)) * .12 + line(d - pad.w, px * 1.5) * .5 + line(d - pad.w * 1.1, px) * .16);
  }
  col *= 1. + .06 * sin(gl_FragCoord.y * 2.);
  gl_FragColor = vec4(col * uOn, 1.);
}`;

// the photograph, cropped to whatever part of it the window shows
const PLATE_FS = /* glsl */`
uniform sampler2D tOff, tOn, tGate, tGateOpen, tFilm;
uniform vec4 uRect, uGateRect;   // the part of the plate in view (u0, v0, du, dv; v from the top); where the close-up sits in the wide plate
uniform vec2 uRes;
uniform float uPower, uGate, uDim, uHasOn, uLid, uFilm;
void main() {
  vec2 s = gl_FragCoord.xy / uRes;
  vec2 uv = vec2(uRect.x + s.x * uRect.z, uRect.y + (1. - s.y) * uRect.w);
  vec2 inb = smoothstep(vec2(-.002), vec2(.004), uv) * smoothstep(vec2(-.002), vec2(.004), 1. - uv);
  vec3 off = texture2D(tOff, vec2(uv.x, 1. - uv.y)).rgb;
  vec3 col = mix(off, mix(off, texture2D(tOn, vec2(uv.x, 1. - uv.y)).rgb, uHasOn), uPower) * inb.x * inb.y;
  col *= 1. - uDim * .5;
  if (uGate > .001) {
    vec2 g = (uv - uGateRect.xy) / uGateRect.zw + .5;
    vec2 e = smoothstep(vec2(0.), vec2(.06), g) * smoothstep(vec2(0.), vec2(.06), 1. - g);
    vec3 close = mix(texture2D(tGate, vec2(g.x, 1. - g.y)).rgb, texture2D(tGateOpen, vec2(g.x, 1. - g.y)).rgb, uLid);
    if (uFilm > .5) { vec3 f = texture2D(tFilm, vec2(g.x, 1. - g.y)).rgb; close = mix(f / 12.92, pow((f + .055) / 1.055, vec3(2.4)), step(.04045, f)); }   // a film's colours arrive still encoded; the stills' do not
    col = mix(col, close, uGate * mix(e.x * e.y, 1., smoothstep(.85, 1., uGate)) * step(0., min(g.x, g.y)) * step(max(g.x, g.y), 1.));
  }
  vec2 q = s - .5;
  col *= 1. - dot(q, q) * .55;
  gl_FragColor = vec4(col, 1.);
}`;

const loader = new THREE.TextureLoader();
const load = url => new Promise(res => loader.load(new URL('../' + url, import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; res(t); }, undefined, () => res(null)));

export async function createStage(canvas, { phone, calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor('#000000');
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 200);
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;

  // ---- the plate ----
  const plateU = {
    tOff: { value: black }, tOn: { value: black }, tGate: { value: black }, tGateOpen: { value: black }, tFilm: { value: black }, uFilm: { value: 0 }, uLid: { value: 0 }, uHasOn: { value: 0 },
    uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uGateRect: { value: new THREE.Vector4(0.5, 0.5, 1, 1) }, uRes: { value: new THREE.Vector2(1, 1) },
    uPower: { value: 0 }, uGate: { value: 0 }, uDim: { value: 0 },
  };
  const plate = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)),
    new THREE.ShaderMaterial({ uniforms: plateU, fragmentShader: PLATE_FS, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 1., 1.); }', depthTest: false, depthWrite: false }));
  plate.frustumCulled = false; plate.renderOrder = -10; scene.add(plate);

  // ---- the light on the glass ----
  const size = new THREE.Vector2(10.4, 6);
  const tableU = {
    uSize: { value: size }, uTime: { value: 0 }, uStage: { value: 1.32 }, uStageHot: { value: 0 }, uOn: { value: 0 }, uCalm: { value: calm ? 1 : 0 }, uInset: { value: 0.1 },
    uPads: { value: Array.from({ length: MAX_PADS }, () => new THREE.Vector4()) }, uColor: { value: CYAN }, uAmber: { value: AMBER },
  };
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: tableU, fragmentShader: TABLE_FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec2 uSize; varying vec2 vP; void main(){ vP = position.xz * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * uSize.x, 0., position.z * uSize.y, 1.); }`,
  }));
  top.frustumCulled = false; top.renderOrder = 0; scene.add(top);

  // ---- dust in the projection ----
  const DUST = phone ? 160 : 420;
  const dp = new Float32Array(DUST * 3), ds = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) { dp[i * 3] = Math.random() - 0.5; dp[i * 3 + 1] = Math.random() * 3.2; dp[i * 3 + 2] = Math.random() - 0.5; ds[i] = Math.random(); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dustGeo.setAttribute('aS', new THREE.BufferAttribute(ds, 1));
  const dustU = { uTime: { value: 0 }, uPx: { value: 1 }, uK: { value: 0 }, uColor: { value: CYAN }, uSize: { value: size } };
  const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime, uPx; uniform vec2 uSize; attribute float aS; varying float vK;
      void main(){ vec3 p = position; p.xz *= uSize * 1.05; p.y = mod(p.y + uTime * (.03 + aS * .05), 3.2); p.x += sin(uTime * .2 + aS * 40.) * .25; p.z += cos(uTime * .17 + aS * 31.) * .25;
      vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (1.2 + aS * 2.4) * 8. / -mv.z;
      vK = (.25 + .75 * aS) * smoothstep(0., .5, p.y) * smoothstep(3.2, 2., p.y) * (.6 + .4 * sin(uTime * (1. + aS) + aS * 90.)); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uK; varying float vK; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(uColor * vK * .5 * uK * smoothstep(.5, .1, d), 1.); }`,
  }));
  dust.frustumCulled = false; dust.renderOrder = 5; scene.add(dust);

  // ---- bloom ----
  const composer = new THREE.EffectComposer(renderer);
  composer.addPass(new THREE.RenderPass(scene, camera));
  // where many lines cross, light tops out here instead of flooding the room with bloom
  composer.addPass(new THREE.ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(m > 1. ? mix(c / m, vec3(1.), min(.55, (m - 1.) * .12)) : c, 1.); }',
  }));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), phone ? 0.45 : 0.55, 0.4, 0.42);
  composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());
  const bloomMax = bloom.strength;

  // ---- which photograph, and what part of it ----
  // The rig no longer moves a camera through a room: it chooses the part of the plate in view.
  const rig = { gate: 0, gateTo: 0, close: 0, closeTo: 0, sway: new THREE.Vector2(), shift: new THREE.Vector2(), shiftTo: new THREE.Vector2(), yawTo: 0, pitchTo: 0, zoomTo: 1, yawVel: 0, basePitch: 0 };
  let W = 1, H = 1, P = PLATES.wide, portrait = false, power = 0, powerTo = 0, lid = 0, lidTo = 0, loaded = {}, want = null;
  const rect = new THREE.Vector4(), benchRect = new THREE.Vector4(), gateRect = new THREE.Vector4();

  // the widest crop of a plate that fills the window and still shows its safe area
  function fit(aspect, safe, out) {
    let s = Math.max(W / aspect, H);                           // plate height in px when it covers the window
    const sw = safe[1] - safe[0], sh = safe[3] - safe[2];
    s = Math.min(s, W / (aspect * sw), H / sh);                 // ...but never crop into the safe area
    const du = W / (aspect * s), dv = H / s;
    const cu = du <= 1 ? Math.min(1 - du / 2, Math.max(du / 2, (safe[0] + safe[1]) / 2)) : 0.5;
    const cv = dv <= 1 ? Math.min(1 - dv / 2, Math.max(dv / 2, (safe[2] + safe[3]) / 2)) : 0.5;
    return out.set(cu - du / 2, cv - dv / 2, du, dv);
  }

  async function usePlate(name) {
    want = name;
    if (!loaded[name]) {
      const p = PLATES[name];
      loaded[name] = Promise.all([load(p.off), load(p.on), load(p.gate), load(p.gateOpen)]).then(([off, on, gate, open]) => ({ off, on, gate, open }));
    }
    const t = await loaded[name];
    if (want !== name) return;
    P = PLATES[name];
    plateU.tOff.value = t.off || black; plateU.tOn.value = t.on || t.off || black; plateU.uHasOn.value = t.on ? 1 : 0; plateU.tGate.value = t.gate || black; plateU.tGateOpen.value = t.open || t.gate || black;
    size.set(P.table[0], P.table[1]); GLASS.value.set(P.table[0] / 2, P.table[1] / 2);
    camera.fov = P.cam.fov; camera.aspect = P.aspect;
    camera.position.fromArray(P.cam.pos); camera.lookAt(new THREE.Vector3().fromArray(P.cam.look));
    LEAN.value = Math.atan2(P.cam.pos[1] - P.cam.look[1], P.cam.pos[2] - P.cam.look[2]) * 0.6;
    layoutView();
  }

  function layoutView() {
    fit(P.aspect, P.safe, benchRect);
    // the close-up, cropped the same way, then placed where it belongs in the wide plate
    const g = fit(P.aspect, P.gateSafe, gateRect), gr = P.gateRect;
    gateRect.set(gr.c[0] + (g.x - 0.5) * gr.w, gr.c[1] + (g.y - 0.5) * gr.w, g.z * gr.w, g.w * gr.w);
    plateU.uGateRect.value.set(gr.c[0], gr.c[1], gr.w, gr.w);
  }

  function resize(w, h) {
    W = w; H = h;
    portrait = w / h < 0.9;
    const name = portrait ? 'tall' : 'wide';
    if (PLATES[name] !== P || !want) { P = PLATES[name]; size.set(P.table[0], P.table[1]); }
    layoutView();
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr); composer.setSize(w, h);
    plateU.uRes.value.set(Math.round(w * dpr), Math.round(h * dpr));
    dustU.uPx.value = h * dpr / 700;
    THIN.value = Math.min(1, 0.5 * dpr);
    return usePlate(name);
  }

  // ---- the stereo's films ----
  // A disc going into the player, and coming out, are short films of the close-up. Each
  // begins and ends on exactly the still it replaces, so the picture can cut to the film
  // and back without a seam. One <video> per film, made ahead of time and kept.
  const films = new Map();
  let film = null;
  function prepFilm(name) {
    const base = P.film?.[name];
    if (!base || calm) return null;
    if (!films.has(base)) {
      const v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false;
      const f = { v, tex, broken: false, ready: null };
      const ext = v.canPlayType('video/mp4; codecs="avc1.640028"') ? 'mp4' : v.canPlayType('video/webm; codecs="vp9"') ? 'webm' : null;
      // fetched whole and played from memory: a film this short is about a megabyte, and it then plays
      // the same everywhere, including on hosts and browsers that disagree about serving a file in parts
      f.ready = !ext ? Promise.resolve(false) : fetch(new URL('../' + base + '.' + ext, import.meta.url))
        .then(r => (r.ok ? r.blob() : Promise.reject(new Error(r.status))))
        .then(b => new Promise(res => { v.addEventListener('loadeddata', () => res(true), { once: true }); v.addEventListener('error', () => res(false), { once: true }); v.src = URL.createObjectURL(b); v.load(); }))
        .catch(() => false);
      f.ready.then(ok => { f.broken = !ok; });
      films.set(base, f);
    }
    return films.get(base);
  }
  // resolves true once the film has run to its end, false if it could not be shown at all
  async function playFilm(name, { rate = 1, cues = [] } = {}) {
    const f = prepFilm(name);
    if (!f) return false;
    const ok = await Promise.race([f.ready, new Promise(r => setTimeout(() => r(false), 7000))]);   // not worth a long wait: the lid can simply shut
    if (!ok || f.broken) return false;
    return new Promise(res => {
      const { v } = f;
      let over = false;
      const end = ok => { if (over) return; over = true; clearTimeout(guard); v.removeEventListener('ended', done); res(ok); };
      const done = () => end(true);
      const guard = setTimeout(() => end(!!film?.shown), 14000);
      v.addEventListener('ended', done);
      try { v.currentTime = 0; } catch {}
      v.playbackRate = rate;
      film = { f, cues: cues.slice().sort((a, b) => a[0] - b[0]), shown: false };
      v.play().catch(() => { film = null; end(false); });
    });
  }
  // back to the still (whoever played the film has set the lid to match its last frame)
  function endFilm() { if (film) { film.f.v.pause(); film = null; } plateU.uFilm.value = 0; plateU.tFilm.value = black; }

  function frame(dt, time, draw = true) {
    const ease = k => 1 - Math.exp(-k * dt);
    if (film) {
      const v = film.f.v;
      if (!film.shown && v.readyState >= 2 && v.currentTime > 0) { film.shown = true; plateU.tFilm.value = film.f.tex; plateU.uFilm.value = 1; }
      while (film.cues.length && v.currentTime >= film.cues[0][0]) film.cues.shift()[1]();
    }
    rig.gate += (rig.gateTo - rig.gate) * ease(calm ? 40 : 1.7);
    rig.close += (rig.closeTo - rig.close) * ease(2.5);
    lid += (lidTo - lid) * ease(calm ? 40 : 7); plateU.uLid.value = lid;
    rig.shift.lerp(rig.shiftTo, ease(3));
    const g = rig.gate * rig.gate * (3 - 2 * rig.gate);

    // from the bench view, ease in a little on an open project and make room for its readout
    const k = 1 - 0.07 * rig.close;
    let du = benchRect.z * k, dv = benchRect.w * k;
    let cu = benchRect.x + benchRect.z / 2 + rig.shift.x * benchRect.z, cv = benchRect.y + benchRect.w / 2 + rig.shift.y * benchRect.w + 0.012 * rig.close;
    if (!calm) { cu += rig.sway.x * 0.004 * (1 - g); cv += rig.sway.y * 0.003 * (1 - g); }
    // ...and from there all the way in to the stereo
    if (g > 0.0005) {
      const gu = gateRect.x + gateRect.z / 2, gv = gateRect.y + gateRect.w / 2;
      const dz = Math.exp(Math.log(du) * (1 - g) + Math.log(gateRect.z) * g);
      const m = Math.abs(du - gateRect.z) > 1e-6 ? (dz - gateRect.z) / (du - gateRect.z) : 1 - g; // the centre travels with the zoom, so the move reads as one pull-back
      cu = gu + (cu - gu) * m; cv = gv + (cv - gv) * m;
      dv *= dz / du; du = dz;
    }
    rect.set(cu - du / 2, cv - dv / 2, du, dv);
    plateU.uRect.value.copy(rect);
    plateU.uGate.value = THREE.MathUtils.smoothstep(rig.gate, 0.25, 0.9);
    const fw = W / du, fh = H / dv;
    camera.setViewOffset(fw, fh, rect.x * fw, rect.y * fh, W, H);

    tableU.uTime.value = time; dustU.uTime.value = calm ? 0 : time;
    // power: the glass and the dust in the beams come up together, with a stutter
    power += (powerTo - power) * ease(calm ? 40 : 1.5);
    const stutter = calm || power > 0.9 || power < 0.02 ? 1 : (Math.sin(time * 31) * Math.sin(time * 17) > -0.35 ? 1 : 0.35);
    tableU.uOn.value = power * stutter;
    plateU.uPower.value = power * stutter;
    plateU.uDim.value = rig.close * power;
    dustU.uK.value = power;
    bloom.strength = bloomMax * (0.4 + 0.6 * power);
    if (draw) composer.render(); else { camera.updateMatrixWorld(); scene.updateMatrixWorld(); }
  }

  // a point of the plate (bench or close-up, in its own 0..1 with v from the top) in window pixels
  function toScreen(u, v, space = 'bench') {
    if (space === 'gate') { u = P.gateRect.c[0] + (u - 0.5) * P.gateRect.w; v = P.gateRect.c[1] + (v - 0.5) * P.gateRect.w; }
    return [(u - rect.x) / rect.z * W, (v - rect.y) / rect.w * H];
  }
  function fromScreen(x, y, space = 'bench') {
    let u = rect.x + x / W * rect.z, v = rect.y + y / H * rect.w;
    if (space === 'gate') { u = (u - P.gateRect.c[0]) / P.gateRect.w + 0.5; v = (v - P.gateRect.c[1]) / P.gateRect.w + 0.5; }
    return [u, v];
  }

  function lowerQuality() {
    if (dpr <= 1) return false;
    dpr = Math.max(1, dpr - 0.25); resize(W, H); return true;
  }

  return {
    renderer, scene, camera, rig, size, tableU, frame, resize, lowerQuality, toScreen, fromScreen,
    get portrait() { return portrait; }, get plate() { return P; }, get rect() { return rect; },
    setPower(v, now) { powerTo = v; if (now) power = v; }, get power() { return power; },
    setLid(open, now) { lidTo = open ? 1 : 0; if (now) lid = lidTo; },
    prepFilm, playFilm, endFilm, get filming() { return !!film; },
  };
}
