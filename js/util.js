// Small helpers shared by the bay scene: seeded random, value noise, curvature.

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PERM = (() => {
  const r = rng(7);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return new Uint8Array([...p, ...p]);
})();

const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
const grad = (h, x, y) => {
  const g = h & 7;
  const u = g < 4 ? x : y, v = g < 4 ? y : x;
  return ((g & 1) ? -u : u) + ((g & 2) ? -2 * v : 2 * v);
};

// Classic 2D Perlin noise, roughly in [-1, 1].
export function noise2(x, y) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
  x -= Math.floor(x); y -= Math.floor(y);
  const u = fade(x), v = fade(y);
  const a = PERM[X] + Y, b = PERM[X + 1] + Y;
  const l1 = grad(PERM[a], x, y) + u * (grad(PERM[b], x - 1, y) - grad(PERM[a], x, y));
  const l2 = grad(PERM[a + 1], x, y - 1) + u * (grad(PERM[b + 1], x - 1, y - 1) - grad(PERM[a + 1], x, y - 1));
  return (l1 + v * (l2 - l1)) * 0.5;
}

export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise2(x * f, y * f); f *= 2.03; a *= 0.5; }
  return s;
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

// The diorama's curved horizon: everything past R0 from a centre point drops away
// like the edge of a small planet. The centre is the lantern while you stand on
// it, so every island stays level and the mainland bends out of sight; on the
// flight in it rides with the camera. Shared by every lit material.
export const CURVE = { uCurveR0: { value: 128 }, uCurveK: { value: 0.0042 }, uCurveC: { value: [0, 0] } };

export function curve(material) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, r) => {
    prev && prev(shader, r);
    Object.assign(shader.uniforms, CURVE);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uCurveR0;\nuniform float uCurveK;\nuniform vec2 uCurveC;')
      .replace('#include <project_vertex>', `
        vec4 cw = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          cw = instanceMatrix * cw;
        #endif
        cw = modelMatrix * cw;
        float cdist = max( length( cw.xz - uCurveC ) - uCurveR0, 0.0 );
        cw.y -= cdist * cdist * uCurveK;
        vec4 mvPosition = viewMatrix * cw;
        gl_Position = projectionMatrix * mvPosition;`);
  };
  material.customProgramCacheKey = () => 'curved';
  return material;
}

export const GLSL_CURVE = `
  uniform float uCurveR0;
  uniform float uCurveK;
  uniform vec2 uCurveC;
  vec3 curveWorld(vec3 w) {
    float d = max(length(w.xz - uCurveC) - uCurveR0, 0.0);
    w.y -= d * d * uCurveK;
    return w;
  }`;
