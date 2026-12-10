// The loading screen's lantern: the bay's own storm lantern, alone against the
// evening sky, turning slowly. It starts unlit and burns brighter with what has
// actually loaded; at 1 it is burning at full strength.
import * as THREE from '../vendor/three.min.js';
import { makeLantern } from './lantern.js';

export function startLoaderLantern(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  // the dusk sky as an environment, so the brass and enamel pick it up as they do in the bay
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(10, 32, 16);
  const col = [], top = new THREE.Color('#14295c'), belt = new THREE.Color('#a7a8d2'), glow = new THREE.Color('#f6a35e'), ground = new THREE.Color('#1b2440'), c = new THREE.Color();
  const pos = skyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 10;
    if (y > 0) c.copy(belt).lerp(top, Math.pow(y, 0.6)); else c.copy(glow).lerp(ground, Math.min(1, -y * 4));
    col.push(c.r, c.g, c.b);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  env.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  scene.environment = pmrem.fromScene(env, 0.04).texture;
  scene.environmentIntensity = 0.5;
  skyGeo.dispose(); pmrem.dispose();

  scene.add(new THREE.HemisphereLight('#87a2d8', '#2b3a24', 0.9));
  const key = new THREE.DirectionalLight('#ffb48c', 1.2); key.position.set(-30, 18, 20); scene.add(key);
  const rim = new THREE.DirectionalLight('#9fb8ff', 0.9); rim.position.set(25, 30, -30); scene.add(rim);

  const lantern = makeLantern({ curved: false });
  const g = lantern.group;
  g.position.set(0, 0, 0);
  g.traverse(o => { o.castShadow = o.receiveShadow = false; });
  // centre it on its own turning axis, the fount's middle
  const pivot = new THREE.Group();
  pivot.add(g);
  g.position.y = -12;
  scene.add(pivot);

  // a straight-on orthographic view from a little above, like a model turnaround
  const VIEW_H = 36;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  camera.position.set(0, 10, 60);
  camera.lookAt(0, 0.5, 0);
  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    const a = w / h;
    Object.assign(camera, { left: -VIEW_H * a / 2, right: VIEW_H * a / 2, top: VIEW_H / 2, bottom: -VIEW_H / 2 });
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  let target = 0, shown = 0, raf = 0, last = performance.now();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    // ease toward the real progress so the flame grows smoothly between reports
    shown += (target - shown) * Math.min(1, dt * 6);
    const t = now / 1000;
    const flick = still ? 1 : 0.94 + 0.04 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 17.1 + 1.3);
    const k = shown * shown;
    lantern.ignite(k * flick, shown);
    lantern.flame.visible = shown > 0.01; // at nothing loaded there is no light at all
    if (!still) pivot.rotation.y = -0.5 + t * 0.35;
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  return {
    set(p) { target = Math.min(1, Math.max(0, p)); },
    stop() {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      scene.traverse(o => { o.geometry?.dispose(); [o.material].flat().forEach(m => { m?.map?.dispose(); m?.dispose(); }); });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
