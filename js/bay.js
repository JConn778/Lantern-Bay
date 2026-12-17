// Lantern Bay: a miniature bay at blue hour, lit by one enormous storm lantern.
import * as THREE from '../vendor/three.min.js';
import { rng, fbm, noise2, smoothstep, lerp, curve, CURVE, GLSL_CURVE } from './util.js';
import { buildTerrain, heightTexture, height, slope, inland, SLOTS, LANTERN, BAY, SIGN } from './terrain.js';
import { buildIsland } from './islands.js';
import { setNight, drawnTextures } from './islands/kit.js';
import { makeKeeper } from './keeper.js';
import { makeLantern } from './lantern.js';
import { makeLife, hullGeometry, ferryBody } from './life.js';

const SUN_DIR = new THREE.Vector3(-0.55, 0.035, -0.84).normalize();
// the moon rides over the open sea, where the sun went down, so its path lies along the last of the glow
const MOON_AZ = Math.atan2(-0.84, -0.55), MOON_DIR = new THREE.Vector3(Math.cos(MOON_AZ), 0, Math.sin(MOON_AZ));

const PALETTE = {
  zenith: ['#14295c', '#081335'],
  mid: ['#4069b0', '#1a2f66'],
  belt: ['#a7a8d2', '#4d4f86'],
  glow: ['#f6a35e', '#2e4f7e'], // at night, the moon's cool light low over the sea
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
    uStars: { value: 0.4 }, uTime: { value: 0 }, uMist: { value: 0 },
    // painted layers, each drawn only once its picture has arrived
    uStarTex: { value: null }, uStarK: { value: 0 }, uMoonTex: { value: null }, uMoonK: { value: 0 }, uMoon: { value: MOON_DIR.clone() },
    uCloudTex: { value: null }, uCloudK: { value: 0 }, uHorizon: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform vec3 uZenith, uMid, uBelt, uGlow, uFog, uSun, uMoon; uniform float uStars, uTime, uMist, uStarK, uMoonK, uCloudK, uHorizon; uniform sampler2D uStarTex, uMoonTex, uCloudTex; varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vDir); float y0 = d.y; float y = (y0 + 0.22) * 1.9;
        vec2 hz = normalize(d.xz + 1e-5); float sun = max(dot(hz, normalize(uSun.xz)), 0.0);
        vec3 col = mix(uMid, uZenith, smoothstep(0.04, 0.62, y));
        col = mix(col, uBelt, 1.0 - smoothstep(-0.01, 0.16, y));
        col = mix(col, uGlow, pow(sun, 4.0) * (1.0 - smoothstep(-0.03, 0.12, y)));
        col += uGlow * pow(sun, 60.0) * (1.0 - smoothstep(-0.02, 0.06, y)) * 0.6;
        col = mix(col, uFog, smoothstep(0.0, -0.1, y));
        // sea mist: the horizon is lost in it and the sky shows through thinly overhead
        col = mix(col, uFog, uMist * (1.0 - 0.72 * smoothstep(0.03, 0.6, y0)));
        vec2 uv = vec2(atan(d.z, d.x) * 120.0, asin(clamp(y0, -1.0, 1.0)) * 120.0);
        vec2 cell = floor(uv); vec2 f = fract(uv) - 0.5;
        float h = hash(cell);
        float star = step(0.986, h) * smoothstep(0.32, 0.0, length(f)) * (0.6 + 0.4 * sin(uTime * (1.0 + h * 3.0) + h * 40.0));
        col += vec3(0.9, 0.93, 1.0) * star * uStars * smoothstep(0.18, 0.7, y) * (1.0 - uMist);
        float az = atan(d.z, d.x), el = asin(clamp(y0, -1.0, 1.0));
        float clear = (1.0 - uMist) * smoothstep(-0.2, 0.02, y0);
        // The painted star field. Its Milky Way is tilted so that it climbs out of the open
        // sea on the moon's side, where the keeper looks, and stands high over the land behind.
        if (uStarK > 0.0) {
          float lift = 0.2 * cos(az - atan(uMoon.z, uMoon.x) + 0.6);
          vec2 suv = vec2(az / 1.5707963, (el + 0.27 + lift) / 0.675);
          vec3 st = max(texture2D(uStarTex, suv).rgb - 0.04, 0.0) * (1.0 - smoothstep(0.88, 1.0, suv.y));
          col += st * uStarK * uStars * 0.75 * clear;
        }
        // the moon, low over the sea, with a soft halo
        float md = dot(d, uMoon);
        if (uMoonK > 0.0 && md > 0.9) {
          vec3 mr = normalize(cross(vec3(0.0, 1.0, 0.0), uMoon)), mu = cross(uMoon, mr);
          vec2 mp = vec2(dot(d, mr), dot(d, mu)) / 0.036;
          float seen = uMoonK * (1.0 - uMist);
          col += vec3(0.62, 0.7, 0.95) * (pow(md, 900.0) * 0.3 + pow(md, 90.0) * 0.12 + pow(md, 16.0) * 0.05) * seen;
          if (max(abs(mp.x), abs(mp.y)) < 1.0) { vec4 m = texture2D(uMoonTex, mp * 0.5 + 0.5); col = mix(col, (0.3 + 0.7 * m.rgb) * vec3(1.3, 1.28, 1.2), m.a * seen); }
        }
        // A few faceted clouds standing on the sea's horizon, drifting slowly. They take the
        // colour of the sky behind them, catch the last of the glow at dusk and the moon at night.
        if (uCloudK > 0.0) {
          vec2 cuv = vec2((az + uTime * 0.0012) / 1.5707963, (el - uHorizon - 0.006) / 0.085);
          if (cuv.y > 0.0 && cuv.y < 1.0) {
            float lum = texture2D(uCloudTex, cuv).r;
            vec3 cc = mix(uZenith * 0.9, mix(uMid, uBelt, 0.35) * 0.95, lum) + uGlow * pow(sun, 3.0) * lum * 0.55 + vec3(0.55, 0.62, 0.85) * pow(max(md, 0.0), 14.0) * lum * 0.75 * uMoonK;
            col = mix(col, cc, smoothstep(0.05, 0.2, lum) * 0.88 * uCloudK * (1.0 - uMist));
          }
        }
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
const ISLES = 17; // the islands' lights on the water, then the ramp's lamps and the tall ship's (the last two)
function makeWater(hmap, lanternPos) {
  const uniforms = {
    ...CURVE,
    uTime: { value: 0 }, uHeight: { value: hmap.texture }, uHExt: { value: hmap.ext }, uHC: { value: new THREE.Vector2(hmap.x, hmap.z) },
    uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() },
    uZenith: { value: new THREE.Color() }, uBelt: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() }, uFogNear: { value: 200 }, uFogFar: { value: 640 },
    uLantern: { value: lanternPos }, uLanternColor: { value: new THREE.Color('#ffb15a') }, uLanternI: { value: 1 },
    uSun: { value: SUN_DIR }, uSunI: { value: 1 },
    uMoon: { value: MOON_DIR.clone() }, uMoonI: { value: 0 },
    uIsles: { value: Array.from({ length: ISLES }, () => new THREE.Vector4()) }, uIsleI: { value: 1 },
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
      uniform float uTime, uHExt, uLanternI, uSunI, uFogNear, uFogFar, uMoonI, uIsleI;
      uniform vec3 uMoon; uniform vec4 uIsles[${ISLES}];
      uniform sampler2D uHeight; uniform vec2 uHC;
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

        vec2 huv = (vW.xz - uHC) / uHExt * 0.5 + 0.5;
        float h = texture2D(uHeight, huv).r * 8.0 - 4.0;
        if (max(abs(huv.x - 0.5), abs(huv.y - 0.5)) > 0.497) h = -4.0; // open sea beyond the map
        float depth = max(-h, 0.0);
        vec3 base = mix(uShallow, uDeep, smoothstep(0.1, 2.8, depth));

        vec3 V = normalize(cameraPosition - vW);
        float fres = 0.03 + 0.6 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
        vec3 R = reflect(-V, n);
        vec2 hz = normalize(R.xz + 1e-5); float sunAz = max(dot(hz, normalize(uSun.xz)), 0.0);
        vec3 belt = mix(mix(uBelt, uZenith * 1.5, 0.6), uBelt, clamp(uSunI, 0.0, 1.0));
        vec3 sky = mix(belt, uZenith, smoothstep(0.0, 0.6, R.y));
        sky = mix(sky, uGlow, pow(sunAz, 5.0) * (1.0 - smoothstep(0.0, 0.3, R.y)));
        vec3 col = mix(base, sky, fres);

        vec3 L = uLantern - vW; float dist = length(L); L /= dist;
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(n, H), 0.0), 300.0) * 5.0 + pow(max(dot(n, H), 0.0), 40.0) * 0.25;
        float pool = 30.0 / (8.0 + dist * dist * 0.05);
        col += uLanternColor * uLanternI * (spec * 1.3 / (1.0 + dist * 0.025) + pool * 0.035);
        vec3 Hs = normalize(uSun + V);
        col += uGlow * uSunI * pow(max(dot(n, Hs), 0.0), 420.0) * 2.5;
        // the moon's path: a long broken run of silver toward the viewer
        float mh = max(dot(n, normalize(uMoon + V)), 0.0);
        col += vec3(0.8, 0.88, 1.0) * uMoonI * (pow(mh, 420.0) * 5.0 + pow(mh, 110.0) * 0.9 + pow(mh, 24.0) * 0.07);
        // Each island's lamps and windows, drawn out on the water on the viewer's side of it
        // and broken up by the ripples.
        if (uIsleI > 0.0) {
          float warm = 0.0;
          for (int i = 0; i < ${ISLES}; i++) {
            vec4 isl = uIsles[i];
            if (isl.w <= 0.0) continue;
            vec2 rel = p - isl.xy; float r = isl.z;
            if (dot(rel, rel) > r * r * 20.0) continue;
            vec2 toCam = normalize(cameraPosition.xz - isl.xy);
            float along = dot(rel, toCam), side = dot(rel, vec2(-toCam.y, toCam.x));
            float cols = pow(0.5 + 0.5 * cos(side * 15.0 / r + isl.x), 4.0);
            float dash = smoothstep(0.34, 0.6, n2(vec2(side * 0.8, along * 2.4 - uTime * 0.45) + isl.xy));
            warm += isl.w * smoothstep(r * 0.72, r * 1.02, along) * exp(-(along - r) / (r * 0.85)) * exp(-side * side / (r * r * 0.15)) * (0.12 + 0.88 * cols) * (0.15 + 0.85 * dash);
          }
          col += vec3(1.0, 0.5, 0.17) * warm * uIsleI * 0.65;
        }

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
        // and further out, the thin edge of each wave as it runs up the beach and drains back
        float swash = smoothstep(1.0, 0.35, depth) * smoothstep(0.02, 0.3, depth) * smoothstep(0.62, 0.97, sin(uTime * 0.8 - depth * 6.5 + n2(p * 0.5) * 6.0));
        col = mix(col, vec3(0.9, 0.93, 0.96), swash * 0.2);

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
// ---------- LANTERN BAY letters ----------
async function makeLetters(quality) {
  const json = await fetch('assets/data/big-shoulders-black.typeface.json').then(r => r.json());
  const font = new THREE.Font(json);
  const face = curve(new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.38, metalness: 0.02, emissive: new THREE.Color('#ffe2bf'), emissiveIntensity: 0.32 }));
  const side = curve(new THREE.MeshStandardMaterial({ color: '#b52a21', roughness: 0.5, emissive: new THREE.Color('#5a120c'), emissiveIntensity: 0.35 }));
  const size = 13, word = 'LANTERN BAY';
  const adv = ch => (ch === ' ' ? 520 : json.glyphs[ch].ha) / json.resolution * size;
  const total = [...word].reduce((s, ch) => s + adv(ch), 0) + (word.length - 1) * 0.5;
  // along the east shore on their shelf, facing the water: read from the bay, they run north to south
  const R = SIGN.r, cx = SIGN.x, cz = SIGN.z, mid = (SIGN.a0 + SIGN.a1) / 2;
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
  // island trees are seen close through the spyglass; the mainland's never are, and get a plainer canopy
  const canopy = detail => { const b = new THREE.IcosahedronGeometry(0.58, detail); b.scale(1, 0.9, 1); b.translate(0, 0.95, 0); lumpy(b, seed); shadeBase(b, 0.45, 1.5); return b; };
  const blob = canopy(3), blobFar = canopy(2);
  shadeBase(conifer, 0.15, 1.75);
  const trunk = new THREE.CylinderGeometry(0.07, 0.09, 0.55, 5); trunk.translate(0, 0.27, 0);

  const mat = curve(new THREE.MeshStandardMaterial({ roughness: 0.92, vertexColors: true }));
  const trunkMat = curve(new THREE.MeshStandardMaterial({ color: '#5b4330', roughness: 0.9 }));
  const C = h => new THREE.Color(h);
  const fall = [C('#4f8a35'), C('#5d9a3a'), C('#7a8f2e'), C('#c9962c'), C('#e0a531'), C('#d26a24'), C('#b8441f'), C('#9a3a20')];
  const fallW = [0.2, 0.16, 0.12, 0.13, 0.1, 0.12, 0.1, 0.07];
  const pines = [C('#2f5d34'), C('#2a5230'), C('#3b6b3a')];
  const pick = () => { let x = r(), i = 0; while (x > fallW[i] && i < fall.length - 1) { x -= fallW[i]; i++; } return fall[i]; };

  // trees are drawn in batches: one for the islands, and one per patch of mainland, so patches out of view or lost in the haze cost nothing
  const CELL = 120, batches = new Map(), woods = SLOTS.filter(s => s.land);
  let placed = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let tries = 0;
  while (placed < count && tries < count * 9) {
    tries++;
    const ang = r() * Math.PI * 2;
    let x, z, key = 'isl';
    if (r() < 0.3) {
      const sl = woods.length && r() < 0.2 ? woods[Math.floor(r() * woods.length)] : SLOTS[Math.floor(r() * SLOTS.length)];
      // round an island, its rim; round a place on the mainland, a wood it is tucked into
      const rr = sl.land ? sl.r * (0.85 + 2.2 * Math.pow(r(), 0.8)) : sl.r * (0.78 + 0.45 * r());
      x = sl.x + Math.cos(ang) * rr; z = sl.z + Math.sin(ang) * rr;
      // the wood thins on the side toward the lantern, so the keeper can see in
      if (sl.land && rr < sl.r * 2 && Math.cos(ang - Math.atan2(LANTERN.z - sl.z, LANTERN.x - sl.x)) > 0.8) continue;
    }
    else { const rad = 86 + Math.pow(r(), 1.5) * 250; x = BAY.x + Math.cos(ang) * rad; z = BAY.z + Math.sin(ang) * rad; key = Math.floor(x / CELL) + ':' + Math.floor(z / CELL); }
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
    if (!batches.has(key)) batches.set(key, { pineM: [], decidM: [], pineC: [], decidC: [] });
    const { pineM, decidM, pineC, decidC } = batches.get(key);
    if (pineZone && r() < 0.75) { pineM.push(m4.clone()); pineC.push(pines[Math.floor(r() * pines.length)].clone().offsetHSL(0, 0, (r() - 0.5) * 0.04)); }
    else { decidM.push(m4.clone()); decidC.push(pick().clone().offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.06)); }
    placed++;
  }
  const build = (geo, mats, cols, material) => {
    if (!mats.length) return null;
    const im = new THREE.InstancedMesh(geo, material, mats.length);
    mats.forEach((m, i) => { im.setMatrixAt(i, m); if (cols) im.setColorAt(i, cols[i]); });
    im.castShadow = true; im.receiveShadow = true;
    im.computeBoundingSphere();
    return im;
  };
  return [...batches].flatMap(([key, b]) => [build(conifer, b.pineM, b.pineC, mat), build(key === 'isl' ? blob : blobFar, b.decidM, b.decidC, mat), build(trunk, b.decidM, null, trunkMat)]).filter(Boolean);
}

// ---------- town along the shore by the lantern ----------
function makeTown(seed = 4) {
  const r = rng(seed);
  const spots = [];
  // the town on the south shore under the lantern, a hamlet across the water on the
  // west shore, and a few farms on their own along the coast between
  for (const [x0, x1, z0, z1, n, gap] of [[-86, 14, 4, 54, 70, 2.2], [-232, -186, -62, -2, 13, 2.6], [-190, -80, 16, 60, 6, 16]]) {
    const want = spots.length + n;
    for (let i = 0; i < 1600 && spots.length < want; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), d = inland(x, z);
      if (d < 2.5 || d > 6 + r() * 22 || Math.hypot(x - LANTERN.x, z - LANTERN.z) < 15) continue;
      if (SLOTS.some(s => s.land && Math.hypot(x - s.x, z - s.z) < s.r * 2.4)) continue; // the woods round a house of its own
      const h = height(x, z);
      if (h < 0.7 || h > 9 || slope(x, z) > 0.55) continue;
      if (spots.some(s => Math.hypot(s.x - x, s.z - z) < gap)) continue;
      spots.push({ x, z, h });
    }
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
  return { meshes: [wm, rm], spots, clear: spots.map(s => ({ x: s.x, z: s.z, r: 1.5 })) };
}

// ---------- boats ----------
function makeBoats() {
  const hull = hullGeometry();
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
  const east = lane([[-48, -128], [-62, -131], [-78, -126], [-80, -100], [-77, -75], [-62, -72.5], [-48, -75], [-46, -100]]); // round the two islands east of the channel
  const west = lane([[-140, -80], [-160, -84], [-174, -74], [-177, -52], [-174, -30], [-160, -22], [-140, -27], [-136, -52]]); // round the two under the west shore
  const sea = lane([[-9, -82], [-20, -90], [-33, -108], [-39, -136], [-36, -168], [-8, -186], [60, -178], [120, -186], [60, -198], [-10, -202], [-50, -188], [-30, -140], [-24, -112], [-10, -96], [-2, -84]]); // out past the east headland and back
  const routes = [
    { path: east, speed: 2.4, phase: 0.1, color: '#f2efe8' },
    { path: east, speed: 2.4, phase: 0.62, color: '#c9433a' },
    { path: west, speed: -2.8, phase: 0.3, color: '#e0b13e' },
    { path: sea, speed: 3.0, phase: 0.2, ferry: true },
  ];
  routes.forEach(rt => { rt.len = rt.path.getLength(); });
  return routes.map(rt => {
    const b = new THREE.Group();
    if (rt.ferry) {
      const wake = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8.4), new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
      wake.rotation.x = -Math.PI / 2; wake.position.set(0, 0.03, -5.4);
      b.add(...ferryBody(), wake);
      b.scale.setScalar(1.25);
      return { group: b, route: rt };
    }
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
  renderer.shadowMap.autoUpdate = false; // render() decides when the sun's shadows are redrawn

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 2000);
  const fog = new THREE.Fog('#7d8fc0', 200, 640); // render() sets its reach from the rig
  scene.fog = fog;

  const sky = makeSky();
  scene.add(sky.mesh);

  const hemi = new THREE.HemisphereLight('#87a2d8', '#2b3a24', 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffb48c', 1.6);
  sun.position.set(-70, 46, -110);
  sun.target.position.set(BAY.x, 0, BAY.z);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(hi ? 4096 : 2048);
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 420 });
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
  // the painted sky: each layer shows once its picture is in, and the sky is whole without them
  const layers = { stars: 0, moon: 0, clouds: 0 };
  const paint = (url, key, uniform, mirror) => new THREE.TextureLoader().load(url, tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    if (mirror) tex.wrapS = THREE.MirroredRepeatWrapping;
    sky.uniforms[uniform].value = tex; layers[key] = 1;
  });
  paint('assets/sky/stars.webp', 'stars', 'uStarTex', true);
  paint('assets/sky/moon.webp', 'moon', 'uMoonTex', false);
  paint('assets/sky/clouds.webp', 'clouds', 'uCloudTex', true);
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
    if (islands.length <= ISLES) water.uniforms.uIsles.value[islands.length - 1].set(slot.x, slot.z, slot.r, slot.land ? 0 : 1);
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
    const dx = l.position.x - SIGN.x, dz = l.position.z - SIGN.z, len = Math.hypot(dx, dz);
    for (const step of [-17, -12, -7, -2, 3]) clear.push({ x: l.position.x + dx / len * step, z: l.position.z + dz / len * step, r: 6 });
  });

  await step(0.8);
  const town = makeTown();
  town.meshes.forEach(m => scene.add(m));
  clear.push(...town.clear);
  // gulls, chimney smoke, buoys, the jetty and the rest of what makes the bay look lived in
  const life = makeLife({ spots: town.spots, flame: flameWorld });
  life.objects.forEach(o => scene.add(o));
  // the tall ship at anchor throws its lamps on the water like an island does
  water.uniforms.uIsles.value[ISLES - 1].set(life.ship.x, life.ship.z, 5.5, 0.7);
  water.uniforms.uIsles.value[ISLES - 2].set(life.ramp.lip.x, life.ramp.lip.z, 3.2, 0.55); // the ramp's two lamps
  clear.push(...life.clear);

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
  // script points them at whatever the camera is looking at. fogNear/fogFar: where
  // the haze starts and where it has swallowed everything; mist (0 to 1) carries it
  // up into the sky. roll banks the camera. far: nothing beyond it is drawn.
  const rig = {
    shadowEvery: 1, px: 0, py: 40, pz: 70, tx: 0, ty: 2, tz: -12, roll: 0, fov: 34, far: 2000, focus: 0.5, range: 0.3, blur: 3, dusk: 0, ignite: 1, lift: -1,
    sx: BAY.x, sz: BAY.z, sr: 140, glass: 0, cx: BAY.x, cz: BAY.z, cr0: 150, ck: 0.0042, fogNear: 200, fogFar: 640, mist: 0,
  };
  const SUN_OFF = new THREE.Vector3(-70, 46, -110);
  const look = new THREE.Vector3();
  const c1 = new THREE.Color(), c2 = new THREE.Color();

  function applyRig() {
    camera.position.set(rig.px, rig.py, rig.pz);
    look.set(rig.tx, rig.ty, rig.tz);
    camera.lookAt(look);
    if (rig.roll) camera.rotateZ(rig.roll);
    if (camera.fov !== rig.fov || camera.far !== rig.far) { camera.fov = rig.fov; camera.far = rig.far; camera.updateProjectionMatrix(); }
    const d = rig.dusk;
    const su = sky.uniforms;
    mixHex(PALETTE.zenith, d, su.uZenith.value); mixHex(PALETTE.mid, d, su.uMid.value);
    mixHex(PALETTE.belt, d, su.uBelt.value); mixHex(PALETTE.glow, d, su.uGlow.value); mixHex(PALETTE.fog, d, su.uFog.value);
    su.uFog.value.lerp(su.uBelt.value, 0.45 * rig.mist); // mist is paler than clear-air haze
    su.uMist.value = rig.mist;
    // In full mist a far thing still shows, as a pale shape against the darker sky above
    // it. The headlands should; the letters are kept back for the end of the run in.
    if (letters[0].visible !== rig.mist < 0.999) letters.forEach(l => { l.visible = rig.mist < 0.999; });
    su.uStars.value = 0.25 + d * 0.9;
    // The moon comes out with the night. Seen from the lantern the curved sea's horizon sits
    // low, so the moon sits lower with it; from the water it rides a little above the sea.
    const high = smoothstep(2, 30, rig.py);
    MOON_DIR.y = lerp(0.075, -0.03, high);
    su.uHorizon.value = lerp(-0.012, -0.112, high);
    su.uMoon.value.copy(MOON_DIR).normalize();
    su.uMoonK.value = layers.moon * smoothstep(0.35, 0.78, d);
    su.uStarK.value = layers.stars; su.uCloudK.value = layers.clouds;
    const wu = water.uniforms;
    wu.uZenith.value.copy(su.uZenith.value); wu.uBelt.value.copy(su.uBelt.value); wu.uGlow.value.copy(su.uGlow.value);
    wu.uFog.value.copy(su.uFog.value);
    wu.uFogNear.value = fog.near = rig.fogNear; wu.uFogFar.value = fog.far = rig.fogFar;
    mixHex(PALETTE.deep, d, wu.uDeep.value); mixHex(PALETTE.shallow, d, wu.uShallow.value);
    wu.uSunI.value = 1 - d * 0.94;
    wu.uMoon.value.copy(su.uMoon.value); wu.uMoonI.value = su.uMoonK.value * (1 - rig.mist);
    wu.uIsleI.value = lerp(0.55, 1, d) * (1 - 0.6 * rig.mist);
    fog.color.copy(su.uFog.value);
    hemi.intensity = lerp(1.0, 0.42, d);
    hemi.color.copy(c1.set('#87a2d8').lerp(c2.set('#40569a'), d));
    sun.intensity = lerp(1.6, 0.25, d);
    moon.intensity = lerp(0.3, 0.55, d);
    scene.environmentIntensity = lerp(0.55, 0.25, d);
    tiltH.uniforms.focus.value = tiltV.uniforms.focus.value = rig.focus;
    tiltH.uniforms.range.value = tiltV.uniforms.range.value = rig.range;
    tiltH.uniforms.amount.value = tiltV.uniforms.amount.value = rig.blur;
    // the curved horizon: centred on the bay, or riding with the camera on the way in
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
    // the glass and its halo glow by adding light, so haze has to dim them by hand
    const thru = 1 - smoothstep(fog.near, fog.far, camera.position.distanceTo(flameWorld));
    lantern.halo.material.opacity = 0.32 * k * thru;
    lantern.glassU.uIgnite.value = k;
    lantern.glassU.uClear.value = thru;
    water.uniforms.uLanternI.value = k * thru; // no glint on the water from a lantern the haze hides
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
    life.update(still ? 4 : t, { fog, dusk: rig.dusk, glass: rig.glass, scale: size.h * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360)) });
    if (!still) keeper.update(t);

    sky.mesh.position.copy(camera.position);
  }

  // shadowEvery: redraw the sun's shadows every n frames. On the way in the sun stands
  // still and only small things move, so their shadows can keep for a few frames.
  let frameNo = 0;
  function render(t, dt, still = false) {
    applyRig();
    update(t, dt, still);
    renderer.shadowMap.needsUpdate = frameNo++ % rig.shadowEvery === 0;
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

  // Prepare the GPU for everything the bay will show, so nothing is compiled or
  // uploaded mid-flight (each of those is a visible hitch). Runs under the loading screen.
  async function warm(onProgress) {
    const frame = () => new Promise(r => requestAnimationFrame(r));
    // every shader, compiled as the composer uses it: into its render target, in parallel where the browser can
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(composer.readBuffer);
    await renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(prev);
    onProgress?.(0.6);
    await frame();
    // one frame with nothing culled or hidden uploads every model and texture and compiles the shadow shaders
    const culled = [], hidden = [];
    scene.traverse(o => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } if (!o.visible) { hidden.push(o); o.visible = true; } });
    frameNo = 0;
    render(0, 0, true);
    culled.forEach(o => { o.frustumCulled = true; });
    hidden.forEach(o => { o.visible = false; });
    drawnTextures.forEach(t => renderer.initTexture(t));
    onProgress?.(1);
    await frame();
  }

  return { renderer, scene, camera, rig, islands, letters, lantern, keeper, render, resize, project, pick, size, warm, centre: BAY, slots: SLOTS, houses: town.spots , ship: { x: life.ship.x, z: life.ship.z } };
}
