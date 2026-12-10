// The storm lantern on its point in the corner of the bay, also shown alone on the loading screen.
import * as THREE from '../vendor/three.min.js';
import { curve as bend } from './util.js';
import { LANTERN } from './terrain.js';

function lathe(points, segs = 48) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs);
}

const WALK = 19.58, LANTERN_SCALE = 1.22; // the deck's height in the lantern's own units
export function makeLantern({ curved = true } = {}) {
  // the loading screen's lantern stands alone, so it skips the bay's curved horizon
  const curve = curved ? bend : m => m;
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
  const glassU = { uIgnite: { value: 1 }, uClear: { value: 1 }, uFlame: { value: new THREE.Vector3(0, 7.2, 0) }, uColor: { value: new THREE.Color('#ffb562') } };
  const glass = new THREE.Mesh(lathe(globePts, 64), new THREE.ShaderMaterial({
    uniforms: glassU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main(){ vL = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uIgnite, uClear; uniform vec3 uFlame, uColor; varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        float core = exp(-pow(length(vL - uFlame) / 4.2, 2.0));
        vec3 c = uColor * (0.035 + 0.32 * f + 0.6 * core) * uIgnite + vec3(0.25, 0.32, 0.45) * f * 0.25;
        gl_FragColor = vec4(c * uClear, 1.0);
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
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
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
  // k: 0 unlit to 1 burning at full strength (times a flicker)
  const ignite = (k, ig = k) => {
    light.intensity = 1000 * k;
    spill.intensity = 20 * k;
    flameMat.color.set('#ffc66e').multiplyScalar(0.3 + 5 * k);
    flame.scale.setScalar(0.25 + 0.75 * ig);
    halo.material.opacity = 0.32 * k;
    glassU.uIgnite.value = k;
  };
  return { group: L, flame, flameMat, halo, light, spill, glassU, ignite, walkY: LANTERN.top - 0.3 + WALK * LANTERN_SCALE };
}
