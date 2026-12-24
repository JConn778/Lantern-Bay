// The screens: glass panels that fan out behind a project once it is opened at the
// centre. They show the project itself, in the bench's light: pieces of its own
// interface and the pictures on its own page, as scan.js read them this visit.
// Never the gallery cover, and nothing from anywhere else.
import * as THREE from '../../vendor/three.min.js';
import { CYAN } from './holo.js';
import { drawFlat } from './scan.js';

// what the rectangles show: the pictures the project's own page shows of itself, and
// where it has none (or few), its interface as the bench read it, whole and in close-up
function sources(plan) {
  const out = [...plan.shots];
  if (out.length < 2) out.unshift(drawFlat(plan, 1100));
  if (out.length < 3) {
    if (plan.w > plan.h) out.push(drawFlat(plan, 900, [0, 0, 0.5, 0.62]), drawFlat(plan, 900, [0.5, 0.38, 0.5, 0.62]));
    else out.push(drawFlat(plan, 700, [0, 0, 1, 0.5]), drawFlat(plan, 700, [0, 0.5, 1, 0.5]));
  }
  return out.slice(0, 5);
}

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const FS = /* glsl */`
uniform sampler2D uMap; uniform float uOn, uTime, uHot, uAspect, uBig; uniform vec3 uColor; varying vec2 vUv;
void main() {
  vec2 uv = vUv;
  float open = smoothstep(0., .04, uOn * .56 - abs(uv.y - .5));
  if (open < .01) discard;
  // a dropped line now and then while it settles
  float tear = step(.94, fract(sin(floor(uv.y * 40. + uTime * 12.) * 91.7) * 43758.5)) * (1. - uOn);
  uv.x += tear * .06;
  vec3 img = texture2D(uMap, uv).rgb;
  float l = dot(img, vec3(.3, .59, .11));
  vec3 c = mix(uColor * (l * 1.25 + .03), img, .3 + .3 * uHot + .4 * uBig) * (.72 + .12 * uHot + .2 * uBig); // in the bench's colour until you look closer
  c *= .86 + .14 * sin(gl_FragCoord.y * 1.9 - uTime * 5.);
  vec2 e = min(uv, 1. - uv) * vec2(uAspect, 1.);
  float frame = smoothstep(.012, .004, min(e.x, e.y));
  float corner = step(max(e.x, e.y), .09) * smoothstep(.03, .012, min(e.x, e.y));
  c += uColor * (frame * .55 + corner * .9) * (.7 + uHot);
  c += uColor * (1. - uOn) * .5;
  gl_FragColor = vec4(c, (.8 + .14 * uHot) * open);
}`;

export function createScreens(scene) {
  const group = new THREE.Group(); scene.add(group);
  const geo = new THREE.PlaneGeometry(1, 1);
  let panels = [], token = 0, zoomed = null, shown = false;

  function clear() {
    for (const p of panels) { p.mesh.removeFromParent(); p.u.uMap.value.dispose(); p.mesh.material.dispose(); }
    panels = []; zoomed = null;
  }
  function add(source, i) {
    const tex = source instanceof HTMLCanvasElement ? new THREE.CanvasTexture(source) : new THREE.Texture(source);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
    const w = source.naturalWidth || source.width, h = source.naturalHeight || source.height;
    const aspect = THREE.MathUtils.clamp(w / h, 0.5, 1.9);
    const u = { uMap: { value: tex }, uOn: { value: 0 }, uTime: { value: 0 }, uHot: { value: 0 }, uAspect: { value: aspect }, uBig: { value: 0 }, uColor: { value: CYAN } };
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    mesh.renderOrder = 7; mesh.userData.panel = i;
    group.add(mesh);
    panels.push({ mesh, u, aspect, delay: 0.25 + i * 0.14, hot: 0, k: 0, born: false });
  }

  function show(holo) {
    ++token; shown = true;
    clear();
    sources(holo.plan).forEach(add);
  }
  function hide() { token++; shown = false; zoomed = null; for (const p of panels) p.leaving = true; }

  const v = new THREE.Vector3();
  function update(dt, time, { camera, rig, portrait, explode, calm }) {
    const ease = k => 1 - Math.exp(-k * dt);
    const n = panels.length;
    const few = portrait ? 3 : 5; // a narrow screen has room for fewer
    const rad = (portrait ? 5.0 : 3.6) + explode * 0.5, y = portrait ? 2.1 : 4.1, hgt = portrait ? 1.35 : 1.9;
    const gap = portrait ? 0.3 : Math.min(0.78, 3.0 / Math.max(1, n - 1 || 1));
    for (let i = panels.length - 1; i >= 0; i--) {
      const p = panels[i];
      p.delay -= dt;
      const target = p.leaving || i >= few ? 0 : p.delay < 0 ? 1 : 0;
      p.u.uOn.value += (target - p.u.uOn.value) * ease(calm ? 30 : p.leaving ? 9 : 4.5);
      p.u.uTime.value = time; p.u.uHot.value += (p.hot - p.u.uHot.value) * ease(10);
      if (p.leaving && p.u.uOn.value < 0.02) { p.mesh.removeFromParent(); p.u.uMap.value.dispose(); p.mesh.material.dispose(); panels.splice(i, 1); continue; }
      const a = Math.PI - (i - (Math.min(n, few) - 1) / 2) * gap; // behind the model, as the camera sees it
      p.k += ((zoomed === p ? 1 : 0) - p.k) * ease(7);
      v.set(Math.sin(a) * rad, y + Math.sin(time * 0.6 + i * 1.7) * (calm ? 0 : 0.03), Math.cos(a) * rad);
      if (p.k > 0.001) v.lerp(new THREE.Vector3(0, 1.25, 0).lerp(camera.position, 0.5), p.k);
      if (!p.born) { p.mesh.position.copy(v); p.born = true; } else p.mesh.position.lerp(v, ease(9));
      p.u.uBig.value = p.k;
      const s = hgt * (1 + p.k * (portrait ? 0.9 : 1.5));
      p.mesh.scale.set(s * p.aspect, s, 1);
      p.mesh.quaternion.copy(camera.quaternion);
      p.mesh.renderOrder = zoomed === p ? 9 : 7;
    }
  }

  const ray = new THREE.Raycaster();
  function pick(ndc, camera) {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(panels.filter(p => !p.leaving && p.u.uOn.value > 0.5).map(p => p.mesh))[0];
    return hit ? panels.find(p => p.mesh === hit.object) : null;
  }
  function hover(p) { for (const q of panels) q.hot = q === p ? 1 : 0; }
  function toggle(p) { zoomed = zoomed === p ? null : p; return zoomed !== null; }

  return { show, hide, update, pick, hover, toggle, get zoomed() { return zoomed; }, unzoom() { zoomed = null; }, get count() { return panels.length; } };
}
