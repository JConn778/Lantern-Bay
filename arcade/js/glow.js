// Light from the machines. The ceiling spots are real lights; everything else that glows
// (each marquee and screen, the pinball backglasses, the neon) is gathered here as a small
// lit rectangle, and the light all of them throw onto the floor, the ceiling and the walls
// is worked out once on the graphics card and kept in a light map. A view of the room from
// above says how tall everything is, so machines block light that would pass through them.
// It is redone when the house lights change and now and then as the screens change.
// Slower machines take one reading from each light and check fewer points along the way.
import * as THREE from '../../vendor/three.min.js';
import { FullScreenQuad } from '../vendor/fx.min.js';

const MAX = 96, AW = 512, AH = 1024;
const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };

export function makeLightField(renderer, scene, room, sources, W, H, low) {
  const { L, zFront, zBack } = room, d = Math.min(26, (AW - 12) / L), px = m => Math.max(4, Math.round(m * d));
  // where each surface lives in the map, and where it is in the room
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const regions = {
    floor: { w: px(L), h: px(W), o: v3(-W / 2, 0, zFront), U: v3(0, 0, -L), V: v3(W, 0, 0), N: v3(0, 1, 0) },
    ceil: { w: px(L), h: px(W), o: v3(-W / 2, H, zFront), U: v3(0, 0, -L), V: v3(W, 0, 0), N: v3(0, -1, 0) },
    wl: { w: px(L), h: px(H), o: v3(-W / 2, 0, zFront), U: v3(0, 0, -L), V: v3(0, H, 0), N: v3(1, 0, 0) },
    wr: { w: px(L), h: px(H), o: v3(W / 2, 0, zFront), U: v3(0, 0, -L), V: v3(0, H, 0), N: v3(-1, 0, 0) },
    wb: { w: px(W), h: px(H), o: v3(-W / 2, 0, zBack), U: v3(W, 0, 0), V: v3(0, H, 0), N: v3(0, 0, 1) },
    wf: { w: px(W), h: px(H), o: v3(-W / 2, 0, zFront), U: v3(W, 0, 0), V: v3(0, H, 0), N: v3(0, 0, -1) },
  };
  { let y = 4; for (const k of ['floor', 'ceil', 'wl', 'wr']) { regions[k].x = 4; regions[k].y = y; y += regions[k].h + 6; } regions.wb.x = 4; regions.wb.y = y; regions.wf.x = regions.wb.w + 12; regions.wf.y = y; }
  const map = new THREE.WebGLRenderTarget(AW, AH, { type: THREE.HalfFloatType, depthBuffer: false }); map.texture.channel = 1; map.scissorTest = true;

  // give every tagged surface a second set of coordinates into the map, and hang the map on its material
  scene.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  scene.traverse(o => {
    const R = o.isMesh && regions[o.userData.lm]; if (!R) return;
    const pos = o.geometry.attributes.position, uv = new Float32Array(pos.count * 2), uu = R.U.lengthSq(), vv = R.V.lengthSq();
    for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).sub(R.o); const a = Math.min(1, Math.max(0, p.dot(R.U) / uu)), b = Math.min(1, Math.max(0, p.dot(R.V) / vv)); uv[i * 2] = (R.x + .5 + a * (R.w - 1)) / AW; uv[i * 2 + 1] = (R.y + .5 + b * (R.h - 1)) / AH; }
    o.geometry.setAttribute('uv1', new THREE.BufferAttribute(uv, 2));
    for (const m of [].concat(o.material)) { m.lightMap = map.texture; m.lightMapIntensity = 1; m.needsUpdate = true; }
  });

  // how tall the room's contents are, seen from just under the ceiling
  const tall = new THREE.WebGLRenderTarget(512, Math.min(1024, Math.round(512 * L / W)), { type: THREE.HalfFloatType });
  const above = new THREE.OrthographicCamera(-W / 2, W / 2, L / 2, -L / 2, 0, H); above.position.set(0, H - .36, (zFront + zBack) / 2); above.up.set(0, 0, -1); above.lookAt(0, 0, (zFront + zBack) / 2);
  const heightMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    vertexShader: 'varying float vY; void main(){ vec4 q = vec4(position, 1.0);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvec4 wp = modelMatrix * q; vY = wp.y; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'varying float vY; void main(){ gl_FragColor = vec4(vY, vY, vY, 1.0); }' });
  function measure() {
    const hidden = []; scene.traverse(o => { const m = o.material && [].concat(o.material)[0]; if (o.isMesh && o.visible && m && (m.transparent || m.blending === THREE.AdditiveBlending || o.userData.lm === 'floor')) { hidden.push(o); o.visible = false; } });
    const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null; scene.overrideMaterial = heightMat;
    const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 1);
    renderer.setRenderTarget(tall); renderer.clear(); renderer.render(scene, above); renderer.setRenderTarget(null);
    renderer.setClearColor(clear, alpha); scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; for (const o of hidden) o.visible = true;
  }

  const quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { o: { value: v3(0, 0, 0) }, U: { value: v3(0, 0, 0) }, V: { value: v3(0, 0, 0) }, N: { value: v3(0, 0, 0) }, count: { value: 0 }, power: { value: 0 }, gain: { value: 1 },
      ePos: { value: Array.from({ length: MAX }, () => v3(0, 0, 0)) }, eN: { value: Array.from({ length: MAX }, () => v3(0, 0, 0)) }, eU: { value: Array.from({ length: MAX }, () => v3(0, 0, 0)) }, eV: { value: Array.from({ length: MAX }, () => v3(0, 0, 0)) }, eCol: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) },
      heights: { value: tall.texture }, foot: { value: new THREE.Vector4(-W / 2, zFront, 1 / W, -1 / L) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float;
      #define MAX ${MAX}
      #define SIDE ${low ? 1 : 2}
      #define STEPS ${low ? 4 : 8}
      uniform vec3 o, U, V, N; uniform int count; uniform float power, gain;
      uniform vec3 ePos[MAX]; uniform vec3 eN[MAX]; uniform vec3 eU[MAX]; uniform vec3 eV[MAX]; uniform vec4 eCol[MAX];
      uniform sampler2D heights; uniform vec4 foot; varying vec2 vUv;
      float seen(vec3 P, vec3 S) { float v = 1.0; for (int i = 1; i <= STEPS; i++) { vec3 Q = mix(P, S, float(i) / float(STEPS + 2)); float h = texture2D(heights, (Q.xz - foot.xy) * foot.zw).r; v *= 1.0 - smoothstep(Q.y + 0.03, Q.y + 0.3, h); } return v; }
      void main() {
        vec3 P = o + U * vUv.x + V * vUv.y + N * 0.03, E = vec3(0.0);
        for (int i = 0; i < MAX; i++) { if (i >= count) break;
          float area = 4.0 * length(eU[i]) * length(eV[i]), omni = dot(eN[i], eN[i]) < 0.5 ? 1.0 : 0.0, sum = 0.0;
          for (int a = 0; a < SIDE; a++) for (int b = 0; b < SIDE; b++) {
            vec3 S = ePos[i] + eU[i] * ((float(a) + 0.5) / float(SIDE) * 2.0 - 1.0) + eV[i] * ((float(b) + 0.5) / float(SIDE) * 2.0 - 1.0), dd = S - P; float r2 = dot(dd, dd); vec3 Ld = dd * inversesqrt(r2);
            float f = max(dot(N, Ld), 0.0) * mix(max(dot(-Ld, eN[i]), 0.0), 1.0, omni) / (r2 + area * 0.3);
            if (f > 0.00002) sum += f * seen(P, S + eN[i] * 0.14);
          }
          E += eCol[i].rgb * mix(1.0, power, eCol[i].a) * sum / float(SIDE * SIDE) * area;
        }
        gl_FragColor = vec4(E * gain, 1.0);
      }` }));

  // the mean colour of a picture, as light
  const tiny = document.createElement('canvas'); tiny.width = tiny.height = 8; const tg = tiny.getContext('2d', { willReadFrequently: true });
  const mean = (image, out) => { try { tg.drawImage(image, 0, 0, 8, 8); const px8 = tg.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 256; i += 4) { r += lin(px8[i]); g += lin(px8[i + 1]); b += lin(px8[i + 2]); } out.set(r / 64, g / 64, b / 64); } catch (e) { out.set(.2, .2, .2); } return out; };
  const c3 = new THREE.Vector3(), q = new THREE.Quaternion(), s3 = new THREE.Vector3();
  function gather() {
    const u = quad.material.uniforms; let n = 0;
    for (const s of sources) {
      if (n >= MAX) break; const host = s.mesh || s.group;
      if (host) { host.updateWorldMatrix(true, false); host.matrixWorld.decompose(c3, q, s3); }
      const at = s.at || [0, 0, 0], nn = s.n || [0, 0, 1], uu = s.u || [s.w / 2, 0, 0], vv = s.v || [0, s.h / 2, 0];
      u.ePos.value[n].set(...at); u.eN.value[n].set(...nn); u.eU.value[n].set(...uu); u.eV.value[n].set(...vv);
      if (host) { u.ePos.value[n].applyMatrix4(host.matrixWorld); u.eN.value[n].applyQuaternion(q); u.eU.value[n].applyQuaternion(q); u.eV.value[n].applyQuaternion(q); }
      const img = s.canvas || (s.mat && s.mat.map && s.mat.map.image);
      if (s.color) c3.set(s.color.r, s.color.g, s.color.b); else if (img) mean(img, c3); else c3.set(.2, .2, .2);
      u.eCol.value[n].set(c3.x * s.k, c3.y * s.k, c3.z * s.k, s.house ? 1 : 0); n++;
    }
    u.count.value = n;
  }

  let measured = false, baked = -1, last = -99;
  function bake(power, t = 0) {
    if (!measured) { measure(); measured = true; }
    gather(); const u = quad.material.uniforms; u.power.value = power;
    const auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(map);
    map.viewport.set(0, 0, AW, AH); map.scissor.set(0, 0, AW, AH); renderer.setClearColor(0x000000, 1); renderer.clear();
    for (const R of Object.values(regions)) { map.viewport.set(R.x, R.y, R.w, R.h); map.scissor.set(R.x, R.y, R.w, R.h); renderer.setRenderTarget(map); u.o.value.copy(R.o); u.U.value.copy(R.U); u.V.value.copy(R.V); u.N.value.copy(R.N); quad.render(renderer); }
    renderer.setRenderTarget(null); renderer.autoClear = auto; baked = power; last = t;
  }
  return {
    bake, map, tall, material: quad.material, remeasure() { measured = false; },
    // redo it when the house lights have moved, and every so often for the screens
    due(t, power, idle) { return Math.abs(power - baked) > .18 || (power !== baked && (power === 0 || power === 1)) || (idle && t - last > 20); },
    set gain(v) { quad.material.uniforms.gain.value = v; },
  };
}
