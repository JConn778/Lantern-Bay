// Lantern Bay: a miniature bay at blue hour, lit by one enormous storm lantern.
import * as THREE from '../vendor/three.min.js';
import { rng, fbm, noise2, smoothstep, lerp, curve, CURVE, GLSL_CURVE } from './util.js';
import { buildTerrain, heightTexture, height, slope, SLOTS, LANTERN, shoreR } from './terrain.js';
import { buildIsland } from './islands.js';
import { setNight } from './islands/kit.js';
import { makeKeeper } from './keeper.js';

const SUN_DIR = new THREE.Vector3(-0.55, 0.035, -0.84).normalize();

const PALETTE = {
  zenith: ['#14295c', '#081335'],
  mid: ['#4069b0', '#1a2f66'],
  belt: ['#a7a8d2', '#4d4f86'],
  glow: ['#f6a35e', '#3c3f7c'],
  fog: ['#7d8fc0', '#27325e'],
  deep: ['#11405c', '#0a2238'],
  shallow: ['#2f7480', '#1b4d5e'],
};
const mixHex = (pair, t, out = new THREE.Color()) => out.set(pair[0]).lerp(new THREE.Color(pair[1]), t);

// ---------- sky ----------
function makeSky() {
  const uniforms = {
    uZenith: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBelt: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uSun: { value: SUN_DIR },
    uStars: { value: 0.4 }, uTime: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform vec3 uZenith, uMid, uBelt, uGlow, uFog, uSun; uniform float uStars, uTime; varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vDir); float y0 = d.y; float y = (y0 + 0.22) * 1.9;
        vec2 hz = normalize(d.xz + 1e-5); float sun = max(dot(hz, normalize(uSun.xz)), 0.0);
        vec3 col = mix(uMid, uZenith, smoothstep(0.04, 0.62, y));
        col = mix(col, uBelt, 1.0 - smoothstep(-0.01, 0.16, y));
        col = mix(col, uGlow, pow(sun, 4.0) * (1.0 - smoothstep(-0.03, 0.12, y)));
        col += uGlow * pow(sun, 60.0) * (1.0 - smoothstep(-0.02, 0.06, y)) * 0.6;
        col = mix(col, uFog, smoothstep(0.0, -0.1, y));
        vec2 uv = vec2(atan(d.z, d.x) * 120.0, asin(clamp(y0, -1.0, 1.0)) * 120.0);
        vec2 cell = floor(uv); vec2 f = fract(uv) - 0.5;
        float h = hash(cell);
        float star = step(0.986, h) * smoothstep(0.32, 0.0, length(f)) * (0.6 + 0.4 * sin(uTime * (1.0 + h * 3.0) + h * 40.0));
        col += vec3(0.9, 0.93, 1.0) * star * uStars * smoothstep(0.18, 0.7, y);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, uniforms };
}

// ---------- water ----------
function makeWater(hmap, lanternPos) {
  const uniforms = {
    ...CURVE,
    uTime: { value: 0 }, uHeight: { value: hmap.texture }, uHExt: { value: hmap.ext },
    uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() },
    uZenith: { value: new THREE.Color() }, uBelt: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() }, uFogNear: { value: 200 }, uFogFar: { value: 640 },
    uLantern: { value: lanternPos }, uLanternColor: { value: new THREE.Color('#ffb15a') }, uLanternI: { value: 1 },
    uSun: { value: SUN_DIR }, uSunI: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: false,
    vertexShader: `
      ${GLSL_CURVE}
      varying vec3 vW; varying float vDepthCam;
      void main(){
        vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
        vW = w;
        vec3 cw = curveWorld(w);
        vec4 mv = viewMatrix * vec4(cw, 1.0);
        vDepthCam = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime, uHExt, uLanternI, uSunI, uFogNear, uFogFar;
      uniform sampler2D uHeight;
      uniform vec3 uDeep, uShallow, uZenith, uBelt, uGlow, uFog, uLantern, uLanternColor, uSun;
      varying vec3 vW; varying float vDepthCam;
      vec2 wave(vec2 p, vec2 dir, float f, float a, float s){ float ph = dot(dir, p) * f + uTime * s; return dir * f * a * cos(ph); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        float a = fract(sin(dot(i, vec2(12.9898,78.233))) * 43758.5453);
        float b = fract(sin(dot(i + vec2(1,0), vec2(12.9898,78.233))) * 43758.5453);
        float c = fract(sin(dot(i + vec2(0,1), vec2(12.9898,78.233))) * 43758.5453);
        float d = fract(sin(dot(i + vec2(1,1), vec2(12.9898,78.233))) * 43758.5453);
        return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
      void main(){
        vec2 p = vW.xz;
        vec2 g = vec2(0.0);
        g += wave(p, normalize(vec2(1.0, 0.3)), 0.55, 0.05, 1.1);
        g += wave(p, normalize(vec2(-0.4, 1.0)), 0.9, 0.035, 1.6);
        g += wave(p, normalize(vec2(0.7, -0.8)), 1.7, 0.02, 2.3);
        g += wave(p, normalize(vec2(-1.0, -0.2)), 3.1, 0.012, 3.1);
        float e = 0.15; float t = uTime * 0.35;
        float nx = n2(p * 2.2 + t) - n2(p * 2.2 + vec2(e, 0.0) + t);
        float nz = n2(p * 2.2 - t) - n2(p * 2.2 + vec2(0.0, e) - t);
        g += vec2(nx, nz) * 0.5;
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

        vec2 huv = vW.xz / uHExt * 0.5 + 0.5;
        float h = texture2D(uHeight, huv).r * 8.0 - 4.0;
        if (max(abs(huv.x - 0.5), abs(huv.y - 0.5)) > 0.497) h = -4.0; // open sea beyond the map
        float depth = max(-h, 0.0);
        vec3 base = mix(uShallow, uDeep, smoothstep(0.1, 2.8, depth));

        vec3 V = normalize(cameraPosition - vW);
        float fres = 0.03 + 0.6 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
        vec3 R = reflect(-V, n);
        vec2 hz = normalize(R.xz + 1e-5); float sunAz = max(dot(hz, normalize(uSun.xz)), 0.0);
        vec3 sky = mix(uBelt, uZenith, smoothstep(0.0, 0.6, R.y));
        sky = mix(sky, uGlow, pow(sunAz, 5.0) * (1.0 - smoothstep(0.0, 0.3, R.y)));
        vec3 col = mix(base, sky, fres);

        vec3 L = uLantern - vW; float dist = length(L); L /= dist;
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(n, H), 0.0), 300.0) * 5.0 + pow(max(dot(n, H), 0.0), 40.0) * 0.25;
        float pool = 30.0 / (8.0 + dist * dist * 0.05);
        col += uLanternColor * uLanternI * (spec * 1.3 / (1.0 + dist * 0.025) + pool * 0.035);
        vec3 Hs = normalize(uSun + V);
        col += uGlow * uSunI * pow(max(dot(n, Hs), 0.0), 420.0) * 2.5;

        // from high above, the sea reads by its swell and a few whitecaps
        float high = smoothstep(40.0, 140.0, cameraPosition.y);
        if (high > 0.0) {
          float swell = sin(dot(p, vec2(0.058, 0.041)) + uTime * 0.5) + sin(dot(p, vec2(-0.031, 0.097)) - uTime * 0.4) + 2.0 * n2(p * 0.02) - 1.0;
          col *= 1.0 + high * 0.14 * swell;
          float cap = smoothstep(0.85, 0.93, n2(p * 0.2 + uTime * 0.1)) * smoothstep(0.5, 0.8, n2(p * 0.9));
          col = mix(col, vec3(0.75, 0.8, 0.9), high * cap * 0.28);
        }

        float foam = smoothstep(0.32, 0.0, depth) * (0.55 + 0.45 * sin(uTime * 1.3 - depth * 26.0 + n2(p * 3.0) * 4.0));
        col = mix(col, vec3(0.9, 0.93, 0.96), clamp(foam, 0.0, 1.0) * 0.38);

        float fogF = smoothstep(uFogNear, uFogFar, vDepthCam);
        col = mix(col, uFog, fogF);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const geo = new THREE.PlaneGeometry(2400, 2400, 320, 320);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0;
  return { mesh, uniforms };
}

// ---------- the lantern ----------
function lathe(points, segs = 48) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs);
}

const WALK = 19.58, LANTERN_SCALE = 1.22; // the deck's height in the lantern's own units
function makeLantern() {
  const L = new THREE.Group();
  const paint = curve(new THREE.MeshStandardMaterial({ color: '#b8281f', roughness: 0.42, metalness: 0.15 }));
  const brass = curve(new THREE.MeshStandardMaterial({ color: '#c9973f', roughness: 0.3, metalness: 0.92 }));
  const wire = curve(new THREE.MeshStandardMaterial({ color: '#6e6a62', roughness: 0.45, metalness: 0.8 }));

  const fount = new THREE.Mesh(lathe([[0, 0], [4.5, 0], [4.8, 0.3], [4.85, 2.1], [4.5, 2.7], [3.3, 3.25], [1.8, 3.5], [0, 3.55]]), paint);
  const collar = new THREE.Mesh(lathe([[0, 3.5], [1.9, 3.5], [2.0, 3.8], [1.85, 4.6], [0, 4.6]]), brass);
  const globePts = [[1.75, 4.5], [2.9, 5.5], [3.85, 7.6], [4.0, 9.2], [3.65, 11.2], [2.7, 12.8], [1.9, 13.7]];
  const cap = new THREE.Mesh(lathe([[0, 18.0], [1.05, 18.0], [1.25, 17.5], [3.9, 15.4], [4.3, 14.5], [3.1, 13.75], [0, 13.75]]), paint);
  const chimney = new THREE.Mesh(lathe([[0, 17.8], [0.95, 17.8], [0.95, 19.0], [1.25, 19.15], [0, 19.25]], 32), brass);
  L.add(fount, collar, cap, chimney);

  // glass globe: warm fresnel glow driven by the flame
  const glassU = { uIgnite: { value: 1 }, uFlame: { value: new THREE.Vector3(0, 7.2, 0) }, uColor: { value: new THREE.Color('#ffb562') } };
  const glass = new THREE.Mesh(lathe(globePts, 64), new THREE.ShaderMaterial({
    uniforms: glassU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main(){ vL = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uIgnite; uniform vec3 uFlame, uColor; varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        float core = exp(-pow(length(vL - uFlame) / 4.2, 2.0));
        vec3 c = uColor * (0.035 + 0.32 * f + 0.6 * core) * uIgnite + vec3(0.25, 0.32, 0.45) * f * 0.25;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  L.add(glass);

  // guard wires over the globe
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const pts = globePts.map(([r, y]) => new THREE.Vector3(Math.cos(a) * (r + 0.32), y, Math.sin(a) * (r + 0.32)));
    L.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.09, 5), wire));
  }
  for (const y of [6.2, 9.2, 12.2]) {
    const r = y === 9.2 ? 4.35 : y === 6.2 ? 3.6 : 3.35;
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.1, 6, 64), wire);
    t.rotation.x = Math.PI / 2; t.position.y = y; L.add(t);
  }
  // the air tubes either side: what makes it read as a storm lantern
  for (const s of [-1, 1]) {
    const pts = [[4.7, 2.4], [5.6, 4.5], [5.9, 9], [5.5, 13.2], [4.1, 14.9]].map(([r, y]) => new THREE.Vector3(s * r, y, 0));
    L.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.42, 12), paint));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), brass); knob.position.set(s * 5.6, 13.4, 0); L.add(knob);
  }
  // bail handle
  const bail = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.2, 8, 64, Math.PI), wire);
  bail.position.y = 13.4; bail.rotation.y = 0.0;
  L.add(bail);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.4, 16), new THREE.MeshStandardMaterial({ color: '#2b1d14', roughness: 0.7 }));
  grip.rotation.z = Math.PI / 2; grip.position.y = 19.0; L.add(grip);

  // the keeper's walk: a railed deck on the very top, over the handle
  const deckWood = curve(new THREE.MeshStandardMaterial({ color: '#8a6a48', roughness: 0.85 }));
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.5, 0.16, 28), deckWood); deck.position.y = WALK - 0.08; L.add(deck);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 6), brass); post.position.set(Math.cos(a) * 1.6, WALK + 0.31, Math.sin(a) * 1.6); L.add(post);
  }
  for (const y of [0.34, 0.62]) { const rail = new THREE.Mesh(new THREE.TorusGeometry(1.6, y > 0.5 ? 0.045 : 0.025, 6, 48), brass); rail.rotation.x = Math.PI / 2; rail.position.y = WALK + y; L.add(rail); }

  // flame
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc66e').multiplyScalar(9) });
  const flame = new THREE.Mesh(lathe([[0, 0], [0.42, 0.35], [0.66, 1.0], [0.5, 1.8], [0.18, 2.5], [0, 2.8]], 24), flameMat);
  flame.position.y = 5.3;
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.6, 16), brass); wick.position.y = 5.0;
  L.add(flame, wick);

  // a soft halo around the glass
  const hc = document.createElement('canvas'); hc.width = hc.height = 256;
  const hg = hc.getContext('2d');
  const grd = hg.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,190,110,0.85)'); grd.addColorStop(0.25, 'rgba(255,160,80,0.35)'); grd.addColorStop(1, 'rgba(255,140,60,0)');
  hg.fillStyle = grd; hg.fillRect(0, 0, 256, 256);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.scale.setScalar(24); halo.position.y = 8.2;
  L.add(halo);

  const light = new THREE.PointLight('#ffad55', 1000, 0, 2);
  light.position.y = 7.4;
  L.add(light);
  const spill = new THREE.PointLight('#ffa04a', 20, 150, 1);
  spill.position.y = 9;
  L.add(spill);

  L.traverse(o => { if (o.isMesh && o !== glass && o !== flame) { o.castShadow = true; o.receiveShadow = true; } });
  L.scale.setScalar(LANTERN_SCALE);
  L.rotation.y = -0.5;
  L.position.set(LANTERN.x, LANTERN.top - 0.3, LANTERN.z);
  return { group: L, flame, flameMat, halo, light, spill, glassU, walkY: LANTERN.top - 0.3 + WALK * LANTERN_SCALE };
}

// ---------- LANTERN BAY letters ----------
async function makeLetters(quality) {
  const json = await fetch('assets/data/big-shoulders-black.typeface.json').then(r => r.json());
  const font = new THREE.Font(json);
  const face = curve(new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.38, metalness: 0.02, emissive: new THREE.Color('#ffe2bf'), emissiveIntensity: 0.32 }));
  const side = curve(new THREE.MeshStandardMaterial({ color: '#b52a21', roughness: 0.5, emissive: new THREE.Color('#5a120c'), emissiveIntensity: 0.35 }));
  const size = 13, word = 'LANTERN BAY';
  const adv = ch => (ch === ' ' ? 520 : json.glyphs[ch].ha) / json.resolution * size;
  const total = [...word].reduce((s, ch) => s + adv(ch), 0) + (word.length - 1) * 0.5;
  const R = 174, cx = LANTERN.x, cz = LANTERN.z, mid = -Math.PI / 2;
  const letters = [];
  let run = -total / 2;
  for (const ch of word) {
    const w = adv(ch);
    if (ch !== ' ') {
      const geo = new THREE.TextGeometry(ch, { font, size, depth: 2.6, curveSegments: quality === 'high' ? 8 : 4, bevelEnabled: true, bevelThickness: 0.28, bevelSize: 0.22, bevelSegments: 2 });
      geo.translate(-w / 2, 0, -1.3);
      const m = new THREE.Mesh(geo, [face, side]);
      const th = mid + (run + w / 2) / R;
      const x = cx + Math.cos(th) * R, z = cz + Math.sin(th) * R;
      let gy = 0;
      for (const o of [-w / 2, 0, w / 2]) gy += height(x + Math.cos(th + Math.PI / 2) * o, z + Math.sin(th + Math.PI / 2) * o) / 3;
      m.position.set(x, gy + 0.4, z);
      m.rotation.y = Math.atan2(-Math.cos(th), -Math.sin(th));
      m.castShadow = true; m.receiveShadow = true;
      m.userData.baseY = m.position.y;
      letters.push(m);
    }
    run += w + 0.5;
  }
  return letters;
}

// ---------- trees ----------
// darker toward the ground: cheap ambient occlusion so trees sit in the land
function shadeBase(geo, y0, y1) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = 0.5 + 0.5 * smoothstep(y0, y1, p.getY(i)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
}
// knobbly canopy, like a model-railway tree
function lumpy(geo, seed) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.13 * noise2(v.x * 4 + seed, v.z * 4 + v.y * 3) + 0.06 * noise2(v.y * 9, v.x * 9);
    v.x *= k; v.z *= k; v.y = 0.95 + (v.y - 0.95) * k;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
}
function makeTrees(count, clear, seed = 21) {
  const r = rng(seed);
  const conifer = new THREE.BufferGeometry();
  {
    const a = new THREE.ConeGeometry(0.46, 1.25, 7); a.translate(0, 0.72, 0);
    const b = new THREE.ConeGeometry(0.34, 0.9, 7); b.translate(0, 1.28, 0);
    conifer.copy(THREE.mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]));
    conifer.computeVertexNormals();
  }
  const blob = new THREE.IcosahedronGeometry(0.58, 3); blob.scale(1, 0.9, 1); blob.translate(0, 0.95, 0);
  lumpy(blob, seed);
  shadeBase(conifer, 0.15, 1.75);
  shadeBase(blob, 0.45, 1.5);
  const trunk = new THREE.CylinderGeometry(0.07, 0.09, 0.55, 5); trunk.translate(0, 0.27, 0);

  const mat = curve(new THREE.MeshStandardMaterial({ roughness: 0.92, vertexColors: true }));
  const trunkMat = curve(new THREE.MeshStandardMaterial({ color: '#5b4330', roughness: 0.9 }));
  const C = h => new THREE.Color(h);
  const fall = [C('#4f8a35'), C('#5d9a3a'), C('#7a8f2e'), C('#c9962c'), C('#e0a531'), C('#d26a24'), C('#b8441f'), C('#9a3a20')];
  const fallW = [0.2, 0.16, 0.12, 0.13, 0.1, 0.12, 0.1, 0.07];
  const pines = [C('#2f5d34'), C('#2a5230'), C('#3b6b3a')];
  const pick = () => { let x = r(), i = 0; while (x > fallW[i] && i < fall.length - 1) { x -= fallW[i]; i++; } return fall[i]; };

  const pineM = [], decidM = [], pineC = [], decidC = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let tries = 0;
  while (pineM.length + decidM.length < count && tries < count * 9) {
    tries++;
    const ang = r() * Math.PI * 2;
    let x, z;
    if (r() < 0.3) { const sl = SLOTS[Math.floor(r() * SLOTS.length)], rr = sl.r * (0.78 + 0.45 * r()); x = sl.x + Math.cos(ang) * rr; z = sl.z + Math.sin(ang) * rr; }
    else { const rad = Math.pow(r(), 0.6) * 250; x = Math.cos(ang) * rad; z = Math.sin(ang) * rad; }
    const h = height(x, z);
    if (h < 0.6 || h > 40) continue;
    if (fbm(x * 0.05 + 3, z * 0.05) < -0.18 && r() < 0.85) continue;
    if (clear.some(c => (x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r)) continue;
    if (slope(x, z) > 1.15) continue;
    const sc = 0.65 + r() * 0.75;
    p.set(x, h - 0.05, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
    s.set(sc * (0.9 + r() * 0.2), sc * (0.85 + r() * 0.4), sc * (0.9 + r() * 0.2));
    m4.compose(p, q, s);
    const pineZone = h > 5 || fbm(x * 0.04, z * 0.04 + 7) > 0.12;
    if (pineZone && r() < 0.75) { pineM.push(m4.clone()); pineC.push(pines[Math.floor(r() * pines.length)].clone().offsetHSL(0, 0, (r() - 0.5) * 0.04)); }
    else { decidM.push(m4.clone()); decidC.push(pick().clone().offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.06)); }
  }
  const build = (geo, mats, cols, material) => {
    const im = new THREE.InstancedMesh(geo, material, mats.length);
    mats.forEach((m, i) => { im.setMatrixAt(i, m); if (cols) im.setColorAt(i, cols[i]); });
    im.castShadow = true; im.receiveShadow = true;
    im.computeBoundingSphere();
    return im;
  };
  return [build(conifer, pineM, pineC, mat), build(blob, decidM, decidC, mat), build(trunk, decidM, null, trunkMat)];
}

// ---------- town at the lantern's foot ----------
function makeTown(seed = 4) {
  const r = rng(seed);
  const spots = [];
  for (let i = 0; i < 1600 && spots.length < 70; i++) {
    const b = 0.32 + r() * 0.62, x0 = Math.sin(b), z0 = -Math.cos(b);
    const d = shoreR(x0, z0) + 2 + r() * 22, x = x0 * d, z = z0 * d;
    const h = height(x, z);
    if (h < 0.7 || h > 9 || slope(x, z) > 0.55) continue;
    if (spots.some(s => Math.hypot(s.x - x, s.z - z) < 2.2)) continue;
    spots.push({ x, z, h });
  }
  const wc = document.createElement('canvas'); wc.width = 64; wc.height = 64;
  const w = wc.getContext('2d');
  w.fillStyle = '#000'; w.fillRect(0, 0, 64, 64);
  w.fillStyle = '#ffc373';
  for (const [x, y] of [[10, 22], [40, 22], [24, 22]]) if (r() > 0.25) w.fillRect(x, y, 10, 12);
  const winTex = new THREE.CanvasTexture(wc);
  const walls = curve(new THREE.MeshStandardMaterial({ roughness: 0.8, emissive: new THREE.Color('#ffb860'), emissiveMap: winTex, emissiveIntensity: 2.2 }));
  const roofs = curve(new THREE.MeshStandardMaterial({ roughness: 0.75, flatShading: true }));
  const box = new THREE.BoxGeometry(0.9, 0.62, 0.7); box.translate(0, 0.31, 0);
  const roof = new THREE.CylinderGeometry(0.52, 0.52, 1.0, 3); roof.rotateZ(Math.PI / 2); roof.rotateX(Math.PI / 2); roof.rotateY(Math.PI / 2); roof.scale(1, 0.7, 0.75); roof.translate(0, 0.8, 0);
  const wallCols = ['#efe6d2', '#d9b98a', '#9fb6c9', '#e8d6a8', '#c98f6e'].map(h => new THREE.Color(h));
  const roofCols = ['#8e3328', '#5b5754', '#6e3b2a', '#3e4a5a'].map(h => new THREE.Color(h));
  const wm = new THREE.InstancedMesh(box, walls, spots.length);
  const rm = new THREE.InstancedMesh(roof, roofs, spots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  spots.forEach((s, i) => {
    const sc = 1.3 + r() * 0.7;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(LANTERN.x - s.x, LANTERN.z - s.z) + (r() - 0.5) * 0.6);
    m4.compose(new THREE.Vector3(s.x, s.h - 0.05, s.z), q, new THREE.Vector3(sc, sc * (0.9 + r() * 0.5), sc));
    wm.setMatrixAt(i, m4); rm.setMatrixAt(i, m4);
    wm.setColorAt(i, wallCols[Math.floor(r() * wallCols.length)]);
    rm.setColorAt(i, roofCols[Math.floor(r() * roofCols.length)]);
  });
  for (const m of [wm, rm]) { m.castShadow = true; m.receiveShadow = true; }
  return { meshes: [wm, rm], clear: spots.map(s => ({ x: s.x, z: s.z, r: 1.5 })) };
}

// ---------- boats ----------
function makeBoats() {
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 0.55); hullShape.quadraticCurveTo(0.26, 0.2, 0.24, -0.45); hullShape.lineTo(-0.24, -0.45); hullShape.quadraticCurveTo(-0.26, 0.2, 0, 0.55);
  const hull = new THREE.ExtrudeGeometry(hullShape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  hull.rotateX(Math.PI / 2); hull.translate(0, 0.16, 0);
  const wc = document.createElement('canvas'); wc.width = 64; wc.height = 256;
  const g = wc.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, 'rgba(255,255,255,0.9)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.beginPath(); g.moveTo(32, 0); g.lineTo(64, 256); g.lineTo(52, 256); g.lineTo(32, 40); g.lineTo(12, 256); g.lineTo(0, 256); g.closePath(); g.fill();
  g.globalAlpha = 0.5; g.fillRect(26, 0, 12, 200);
  const wakeTex = new THREE.CanvasTexture(wc);
  // closed lanes through open water between the islands
  const lane = pts => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const ring = (rad, n, wob, seed) => lane(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = rad + wob * Math.sin(a * 3 + seed); return [Math.sin(a) * k, -Math.cos(a) * k]; }));
  const routes = [
    { path: ring(30, 10, 3, 0), speed: 2.4, phase: 0, color: '#f2efe8' },
    { path: ring(80, 16, 4, 1), speed: -2.8, phase: 0.3, color: '#c9433a' },
    { path: ring(80, 16, 4, 1), speed: -2.8, phase: 0.8, color: '#f2efe8' },
    { path: ring(124, 20, 5, 2), speed: 3.2, phase: 0.55, color: '#e0b13e' },
  ];
  routes.forEach(rt => { rt.len = rt.path.getLength(); });
  return routes.map(rt => {
    const b = new THREE.Group();
    const h = new THREE.Mesh(hull, curve(new THREE.MeshStandardMaterial({ color: rt.color, roughness: 0.5 })));
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.24), curve(new THREE.MeshStandardMaterial({ color: '#e9e4d8', roughness: 0.6 }))); cabin.position.set(0, 0.24, -0.02);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a').multiplyScalar(6) })); lamp.position.set(0, 0.36, -0.05);
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.2), new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    wake.rotation.x = -Math.PI / 2; wake.position.set(0, 0.03, -2.4);
    b.add(h, cabin, lamp, wake);
    b.scale.setScalar(1.25);
    h.castShadow = true;
    return { group: b, route: rt };
  });
}

// ---------- post: tilt-shift for the miniature look ----------
const TiltShift = {
  uniforms: { tDiffuse: { value: null }, delta: { value: new THREE.Vector2() }, focus: { value: 0.5 }, range: { value: 0.32 }, amount: { value: 3.0 }, grade: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 delta; uniform float focus, range, amount, grade; varying vec2 vUv;
    void main(){
      float d = abs(vUv.y - focus);
      float b = smoothstep(range * 0.35, range * 1.25, d) * amount;
      vec4 sum = vec4(0.0); float tw = 0.0;
      for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) / 16.0); sum += texture2D(tDiffuse, vUv + delta * float(i) * b) * w; tw += w; }
      vec4 c = sum / tw;
      if (grade > 0.5) {
        float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
        c.rgb = mix(vec3(l), c.rgb, 1.12);
        vec2 q = vUv - 0.5; c.rgb *= 1.0 - dot(q, q) * 0.55;
      }
      gl_FragColor = c;
    }`,
};

// ---------- assemble ----------
export async function createBay(canvas, { quality = 'high', projects = [], onProgress = null } = {}) {
  const hi = quality === 'high';
  // report how far the build has got, and let the page paint when a frame is due
  let painted = performance.now();
  const step = async p => {
    onProgress?.(p);
    if (performance.now() - painted > 24) { await new Promise(r => requestAnimationFrame(r)); painted = performance.now(); }
  };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, hi ? 1.75 : 1.35));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 2000);
  const fog = new THREE.Fog('#7d8fc0', 200, 640);
  scene.fog = fog;

  const sky = makeSky();
  scene.add(sky.mesh);

  const hemi = new THREE.HemisphereLight('#87a2d8', '#2b3a24', 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffb48c', 1.6);
  sun.position.set(-70, 46, -110);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(hi ? 4096 : 2048);
  Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 420 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const moon = new THREE.DirectionalLight('#9fb8ff', 0.35);
  moon.position.set(30, 60, 120);
  scene.add(moon);

  // environment from the sky so brass and enamel pick up the dusk
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = makeSky();
  const tmp = new THREE.Color();
  envSky.uniforms.uZenith.value.copy(mixHex(PALETTE.zenith, 0.1, tmp));
  envSky.uniforms.uMid.value.copy(mixHex(PALETTE.mid, 0.1, tmp));
  envSky.uniforms.uBelt.value.copy(mixHex(PALETTE.belt, 0.1, tmp));
  envSky.uniforms.uGlow.value.copy(mixHex(PALETTE.glow, 0.1, tmp));
  envSky.uniforms.uFog.value.set('#2d3a52');
  envSky.uniforms.uStars.value = 0;
  envSky.mesh.material.side = THREE.BackSide;
  envScene.add(envSky.mesh);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = 0.55;

  await step(0.04);
  const terrain = buildTerrain({ segs: hi ? 440 : 300 });
  scene.add(terrain);
  await step(0.3);

  const lantern = makeLantern();
  scene.add(lantern.group);
  const keeper = makeKeeper();
  keeper.group.position.set(LANTERN.x, lantern.walkY, LANTERN.z);
  keeper.eyeY = lantern.walkY + keeper.eye;
  scene.add(keeper.group);
  const flameWorld = new THREE.Vector3();
  lantern.group.updateMatrixWorld(true);
  lantern.light.getWorldPosition(flameWorld);

  const water = makeWater(heightTexture(), flameWorld);
  scene.add(water.mesh);

  await step(0.38);
  const letters = await makeLetters(quality);
  await step(0.44);
  letters.forEach(l => scene.add(l));

  // islands: projects in slot order, empty slots stay wooded
  const islands = [];
  const clear = [{ x: LANTERN.x, z: LANTERN.z, r: 6.5 }];
  for (const [i, slot] of SLOTS.entries()) {
    const project = projects[i];
    if (!project) continue;
    const isl = buildIsland(slot, project);
    isl.objects.forEach(o => scene.add(o));
    clear.push(...isl.clear);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(slot.r * 0.85, slot.r * 0.85, 6, 16), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(slot.x, slot.top, slot.z);
    hit.userData.index = i;
    scene.add(hit);
    islands.push({ ...isl, slot, project, hit, lift: 0 });
    await step(0.44 + 0.36 * (i + 1) / SLOTS.length);
  }
  // one warm light answers the pointer: hovering an island turns the lantern's attention to it
  const hoverLight = new THREE.PointLight('#ffb867', 0, 20, 1.2);
  scene.add(hoverLight);
  // a small pool of lights follows the camera to whichever island it is visiting,
  // so ten islands cost two lights, not twenty
  const poolLights = [0, 1].map(() => { const l = new THREE.PointLight('#ffffff', 0, 10, 1.5); scene.add(l); return l; });
  // keep the letters' feet clear of trees
  letters.forEach(l => {
    const dx = l.position.x - LANTERN.x, dz = l.position.z - LANTERN.z, len = Math.hypot(dx, dz);
    for (const step of [-6, -2, 2, 6, 10]) clear.push({ x: l.position.x + dx / len * step, z: l.position.z + dz / len * step, r: 6 });
  });

  await step(0.8);
  const town = makeTown();
  town.meshes.forEach(m => scene.add(m));
  clear.push(...town.clear);

  makeTrees(hi ? 7600 : 3600, clear).forEach(t => scene.add(t));

  await step(0.96);
  const boats = makeBoats();
  boats.forEach(b => scene.add(b.group));

  // ---------- post ----------
  const composer = new THREE.EffectComposer(renderer);
  composer.addPass(new THREE.RenderPass(scene, camera));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(512, 512), 0.38, 0.55, 0.96);
  composer.addPass(bloom);
  const tiltH = new THREE.ShaderPass(TiltShift);
  const tiltV = new THREE.ShaderPass(TiltShift);
  tiltV.uniforms.grade.value = 1;
  composer.addPass(tiltH);
  composer.addPass(tiltV);
  composer.addPass(new THREE.OutputPass());

  const size = { w: 1, h: 1 };
  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    size.w = w; size.h = h;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    tiltH.uniforms.delta.value.set(1 / (w * pr), 0);
    tiltV.uniforms.delta.value.set(0, 1 / (h * pr));
  }
  resize();

  // ---------- rig ----------
  // sx/sz/sr: where the sun's shadows are sharp (centre and half-width); the main
  // script points them at whatever the camera is looking at
  const rig = { px: 0, py: 40, pz: 70, tx: 0, ty: 2, tz: -12, fov: 34, focus: 0.5, range: 0.3, blur: 3, dusk: 0, ignite: 1, lift: -1, sx: 0, sz: 0, sr: 125, glass: 0, cx: 0, cz: 0, cr0: 128, ck: 0.0042 };
  const SUN_OFF = new THREE.Vector3(-70, 46, -110);
  const look = new THREE.Vector3();
  const c1 = new THREE.Color(), c2 = new THREE.Color();

  function applyRig() {
    camera.position.set(rig.px, rig.py, rig.pz);
    look.set(rig.tx, rig.ty, rig.tz);
    camera.lookAt(look);
    if (camera.fov !== rig.fov) { camera.fov = rig.fov; camera.updateProjectionMatrix(); }
    const d = rig.dusk;
    const su = sky.uniforms;
    mixHex(PALETTE.zenith, d, su.uZenith.value); mixHex(PALETTE.mid, d, su.uMid.value);
    mixHex(PALETTE.belt, d, su.uBelt.value); mixHex(PALETTE.glow, d, su.uGlow.value); mixHex(PALETTE.fog, d, su.uFog.value);
    su.uStars.value = 0.25 + d * 0.9;
    const wu = water.uniforms;
    wu.uZenith.value.copy(su.uZenith.value); wu.uBelt.value.copy(su.uBelt.value); wu.uGlow.value.copy(su.uGlow.value);
    wu.uFog.value.copy(su.uFog.value);
    mixHex(PALETTE.deep, d, wu.uDeep.value); mixHex(PALETTE.shallow, d, wu.uShallow.value);
    wu.uSunI.value = 1 - d * 0.8;
    fog.color.copy(su.uFog.value);
    hemi.intensity = lerp(1.0, 0.42, d);
    hemi.color.copy(c1.set('#87a2d8').lerp(c2.set('#40569a'), d));
    sun.intensity = lerp(1.6, 0.25, d);
    moon.intensity = lerp(0.3, 0.55, d);
    scene.environmentIntensity = lerp(0.55, 0.25, d);
    tiltH.uniforms.focus.value = tiltV.uniforms.focus.value = rig.focus;
    tiltH.uniforms.range.value = tiltV.uniforms.range.value = rig.range;
    tiltH.uniforms.amount.value = tiltV.uniforms.amount.value = rig.blur;
    // the curved horizon: centred on the lantern, or riding with the camera on the way in
    CURVE.uCurveC.value[0] = rig.cx; CURVE.uCurveC.value[1] = rig.cz;
    CURVE.uCurveR0.value = rig.cr0; CURVE.uCurveK.value = rig.ck;
    sun.target.position.set(rig.sx, 0, rig.sz);
    sun.position.copy(sun.target.position).add(SUN_OFF);
    const sc = sun.shadow.camera;
    if (sc.right !== rig.sr) { sc.left = sc.bottom = -rig.sr; sc.right = sc.top = rig.sr; sc.updateProjectionMatrix(); }
  }

  let flick = 1;
  function update(t, dt, still) {
    const ig = rig.ignite;
    if (!still) {
      flick = 0.9 + 0.06 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 17.1 + 1.3) + 0.05 * noise2(t * 3.1, 0.5);
    } else flick = 1;
    const k = ig * flick;
    lantern.light.intensity = 1000 * k * (1 + rig.dusk * 0.25);
    lantern.spill.intensity = 20 * k * (1 + rig.dusk * 0.6);
    lantern.flameMat.color.set('#ffc66e').multiplyScalar(0.3 + 5 * k);
    lantern.flame.scale.set(1, 0.92 + 0.12 * (flick - 0.9) / 0.15, 1).multiplyScalar(0.25 + 0.75 * ig);
    lantern.halo.material.opacity = 0.32 * k;
    lantern.glassU.uIgnite.value = k;
    water.uniforms.uLanternI.value = k;
    water.uniforms.uTime.value = still ? 4 : t;
    sky.uniforms.uTime.value = t;

    const tan = new THREE.Vector3();
    boats.forEach(({ group, route }) => {
      let u = still ? route.phase : route.phase + t * route.speed / route.len;
      u = ((u % 1) + 1) % 1;
      route.path.getPointAt(u, group.position);
      route.path.getTangentAt(u, tan).multiplyScalar(Math.sign(route.speed));
      group.position.y = 0.02 + (still ? 0 : Math.sin(t * 2 + route.phase * 9) * 0.02);
      group.rotation.y = Math.atan2(tan.x, tan.z);
    });

    let hot = null;
    islands.forEach((isl, i) => {
      const target = rig.lift === i ? 1 : 0;
      isl.lift += (target - isl.lift) * Math.min(1, dt * 6);
      isl.objects.forEach(o => { o.position.y = (o.userData.y0 ??= o.position.y) + isl.lift * 0.22; });
      if (!hot || isl.lift > hot.lift) hot = isl;
      if (isl.update && !still) isl.update(t);
    });
    if (hot) {
      hoverLight.position.set(hot.slot.x, hot.slot.top + 6, hot.slot.z + 1);
      hoverLight.distance = hot.slot.r * 2.4;
      hoverLight.intensity = hot.lift * 45;
    }

    // the light pool goes to the island nearest the camera's aim, fading in as the camera closes
    let near = null, nd = Infinity;
    for (const isl of islands) {
      const d = Math.hypot(isl.slot.x - rig.tx, isl.slot.z - rig.tz) / isl.slot.r;
      if (d < nd) { nd = d; near = isl; }
    }
    const closeness = Math.max(rig.glass, 1 - smoothstep(26, 52, Math.hypot(rig.px - rig.tx, rig.py - rig.ty, rig.pz - rig.tz)));
    const w = near ? (1 - smoothstep(1.4, 3.2, nd)) * closeness : 0;
    poolLights.forEach((l, i) => {
      const src = near?.lights[i];
      if (!src || w <= 0) { l.intensity = 0; return; }
      l.position.set(src.x, src.y, src.z);
      l.color.set(src.color);
      l.distance = src.distance; l.decay = src.decay ?? 1.5;
      l.intensity = src.intensity * w * (0.75 + 0.5 * rig.dusk);
    });
    setNight(rig.dusk);
    if (!still) keeper.update(t);

    sky.mesh.position.copy(camera.position);
  }

  function render(t, dt, still = false) {
    applyRig();
    update(t, dt, still);
    composer.render(dt);
  }

  const v = new THREE.Vector3();
  function project(world) {
    v.copy(world).project(camera);
    return { x: (v.x * 0.5 + 0.5) * size.w, y: (-v.y * 0.5 + 0.5) * size.h, visible: v.z < 1 && v.z > -1 };
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(x, y) {
    ndc.set(x / size.w * 2 - 1, -(y / size.h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(islands.map(i => i.hit), false);
    return hits.length ? hits[0].object.userData.index : -1;
  }

  return { renderer, scene, camera, rig, islands, letters, lantern, keeper, render, resize, project, pick, size };
}
