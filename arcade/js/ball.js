// A mirror ball over the middle of the floor, with coloured pin spots on it. The ball is a
// real faceted object; the dots it throws are worked out where they land, in every surface's
// own shading, so they slide over carpet, walls, ceiling and machines and never touch a side
// that faces away. They hold still for anyone who prefers less motion.
import * as THREE from '../../vendor/three.min.js';

export function mirrorBall(scene, at, power, calm) {
  const time = { value: 0 }, k = { value: 0 }, c = { value: at };
  const g = new THREE.SphereGeometry(.21, 34, 22).toNonIndexed(); g.computeVertexNormals(); // flat facets
  const ball = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e8ecf4', metalness: 1, roughness: .12, envMapIntensity: 2.6, flatShading: true })); ball.position.copy(at); ball.userData.keep = true; ball.name = 'move-ball';
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .5, 8), new THREE.MeshStandardMaterial({ color: '#777b84', metalness: .9, roughness: .4 })); rod.position.set(at.x, at.y + .42, at.z); scene.add(ball, rod);
  const hook = function (s) {
    if (!s.fragmentShader.includes('#include <opaque_fragment>')) return;
    s.uniforms.ballT = time; s.uniforms.ballK = k; s.uniforms.ballAt = c;
    s.fragmentShader = `uniform float ballT, ballK; uniform vec3 ballAt;
      vec3 ballDots(vec3 toWorld, vec3 nView) {
        vec3 d = toWorld - ballAt; float r = length(d); d /= r; float a = ballT * 0.22, ca = cos(a), sa = sin(a); d.xz = mat2(ca, -sa, sa, ca) * d.xz;
        float face = max(dot(nView, normalize((viewMatrix * vec4(ballAt - toWorld, 0.0)).xyz)), 0.0);
        float rows = 15.0, y = asin(clamp(d.y, -1.0, 1.0)) * rows / 3.14159, row = floor(y), n = max(3.0, floor(cos((row + 0.5) * 3.14159 / rows) * 30.0)), x = (atan(d.z, d.x) / 6.28318 + 0.5) * n, col = floor(x);
        float h = fract(sin(dot(vec2(row, col), vec2(41.3, 289.1))) * 43758.5); if (h > 0.62) return vec3(0.0);
        vec2 q = (vec2(x, y) - vec2(col, row) - 0.5) + (vec2(fract(h * 17.0), fract(h * 53.0)) - 0.5) * 0.5; float dotr = length(q * vec2(1.0, 1.0));
        vec3 tint = h < 0.16 ? vec3(1.0, 0.16, 0.5) : h < 0.32 ? vec3(0.12, 0.62, 1.0) : h < 0.47 ? vec3(1.0, 0.62, 0.14) : vec3(0.85, 0.8, 1.0);
        return tint * smoothstep(0.21, 0.13, dotr) * face * min(1.0, 7.0 / (r * r)) * ballK;
      }\n` + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += (diffuseColor.rgb * 1.5 + 0.02) * ballDots((inverse(viewMatrix) * vec4(-vViewPosition, 1.0)).xyz, normal);\n#include <opaque_fragment>');
  };
  const seen = new Set();
  scene.traverse(o => { if (!o.isMesh || o === ball) return; for (const m of [].concat(o.material)) { if (!m || !m.isMeshStandardMaterial || m.transparent || seen.has(m)) continue; seen.add(m); m.onBeforeCompile = hook; m.needsUpdate = true; } });
  return { tick(t) { const s = calm() ? 3 : t; time.value = s; ball.rotation.y = s * .22; k.value = 3.4 * power(); } };
}
