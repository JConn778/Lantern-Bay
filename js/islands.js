// Island models. Each project gets an island; `kind` picks the model that
// says what the project is. Unknown kinds fall back to a wooded islet with a cabin.
import * as THREE from '../vendor/three.min.js';
import { curve } from './util.js';
import { height } from './terrain.js';

const std = (color, o = {}) => curve(new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o }));
const glow = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: true });

function shadows(obj) {
  obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return obj;
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function ring(w, h, r, thick) {
  const s = roundedRect(w + thick * 2, h + thick * 2, r + thick);
  const hole = roundedRect(w, h, r);
  s.holes.push(new THREE.Path(hole.getPoints(24).reverse()));
  return s;
}

function fieldTexture() {
  const W = 1200, H = 640;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const ez = W / 12;
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#3f8a37' : '#4b9a40'; g.fillRect(ez + i * ez, 0, ez, H); }
  g.fillStyle = '#1e3263'; g.fillRect(0, 0, ez, H);
  g.fillStyle = '#a8322a'; g.fillRect(W - ez, 0, ez, H);
  g.strokeStyle = '#f4f1e8'; g.lineWidth = 6;
  g.strokeRect(3, 3, W - 6, H - 6);
  for (let i = 1; i <= 11; i++) { g.beginPath(); g.moveTo(i * ez, 0); g.lineTo(i * ez, H); g.lineWidth = i === 1 || i === 11 ? 8 : 4; g.stroke(); }
  g.lineWidth = 3;
  for (let i = 1; i < 50; i++) {
    const x = ez + i * (W - 2 * ez) / 50;
    for (const y of [H * 0.06, H * 0.38, H * 0.62, H * 0.94]) { g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x, y + 8); g.stroke(); }
  }
  g.fillStyle = '#f4f1e8';
  g.font = '800 64px "Big Shoulders", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const end = (txt, x, rot) => { g.save(); g.translate(x, H / 2); g.rotate(rot); g.fillText(txt, 0, 4); g.restore(); };
  end('PLAYOFF', ez / 2, -Math.PI / 2);
  end('COMMITTEE', W - ez / 2, Math.PI / 2);
  g.beginPath(); g.arc(W / 2, H / 2, 70, 0, Math.PI * 2); g.fillStyle = '#1b130c'; g.fill();
  g.lineWidth = 8; g.strokeStyle = '#e0ac3f'; g.stroke();
  g.fillStyle = '#e0ac3f'; g.font = '800 58px "Big Shoulders", sans-serif'; g.fillText('LBL', W / 2, H / 2 + 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function crowdTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#2c4277'; g.fillRect(0, 0, 256, 256);
  const cols = ['#e9e2d4', '#b52a21', '#e0ac3f', '#1d2b52', '#f4f1ea', '#c86a3c', '#7d8fc0'];
  for (let i = 0; i < 2600; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(Math.random() * 256, Math.random() * 256, 2.2, 2.2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.6, 0.6);
  return t;
}

function loadTex(url) {
  const t = new THREE.TextureLoader().load(url);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// The football project: a lit stadium whose scoreboard plays the reveal show,
// a billboard with the seeding poster, a trophy and a dock.
function stadium(slot, project) {
  const g = new THREE.Group();
  const base = slot.top;
  g.position.set(slot.x, base, slot.z);
  g.rotation.y = 0.18;

  const FW = 6.2, FH = 3.3;
  const field = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), std('#ffffff', { map: fieldTexture(), roughness: 0.95 }));
  field.rotation.x = -Math.PI / 2; field.position.y = 0.04;
  field.receiveShadow = true;
  g.add(field);
  const apron = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(FW + 0.7, FH + 0.7, 0.9)), std('#3d7b33'));
  apron.rotation.x = -Math.PI / 2; apron.position.y = 0.025; apron.receiveShadow = true;
  g.add(apron);

  // three stepped tiers of stands, seats then a concrete rim
  const tiers = [
    { gap: 0.35, t: 0.55, hgt: 0.32, color: '#2c4277', crowd: true },
    { gap: 0.9, t: 0.55, hgt: 0.62, color: '#d8d1c3' },
    { gap: 1.45, t: 0.6, hgt: 0.95, color: '#2c4277', crowd: true },
    { gap: 2.05, t: 0.22, hgt: 1.12, color: '#bfb7a8' },
  ];
  for (const tr of tiers) {
    const geo = new THREE.ExtrudeGeometry(ring(FW + tr.gap * 2, FH + tr.gap * 2, 1.2 + tr.gap * 0.6, tr.t), { depth: tr.hgt, bevelEnabled: false, curveSegments: 10 });
    geo.rotateX(-Math.PI / 2);
    g.add(new THREE.Mesh(geo, std(tr.crowd ? '#ffffff' : tr.color, { roughness: 0.85, map: tr.crowd ? crowdTexture() : null })));
  }

  // goalposts
  const gold = std('#e7c234', { roughness: 0.45, metalness: 0.3 });
  for (const sx of [-1, 1]) {
    const post = new THREE.Group();
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32), gold); up.position.y = 0.16;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62), gold); bar.rotation.x = Math.PI / 2; bar.position.y = 0.32;
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5), gold); l.position.set(0, 0.57, -0.31);
    const r = l.clone(); r.position.z = 0.31;
    post.add(up, bar, l, r); post.position.x = sx * (FW / 2 + 0.05);
    g.add(post);
  }

  // light towers, lit for an evening game
  const steel = std('#9aa0a6', { metalness: 0.6, roughness: 0.4 });
  const lamp = glow('#fff1cf', 4);
  const towers = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [sx, sz] of towers) {
    const t = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.4, 6), steel); pole.position.y = 1.7;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.08), steel); head.position.y = 3.45;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.32), lamp); face.position.set(0, 3.45, 0.045);
    t.add(pole, head, face);
    t.position.set(sx * (FW / 2 + 2.45), 0, sz * (FH / 2 + 2.45));
    t.rotation.y = Math.atan2(-t.position.x, -t.position.z);
    g.add(t);
  }
  const fieldLight = new THREE.PointLight('#ffe7c0', 9, 11, 1.6);
  fieldLight.position.set(0, 3.6, 0);
  g.add(fieldLight);

  // scoreboard behind the north stands, facing the bay
  const screenTex = loadTex(project.island?.screen || project.cover);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: true });
  screenMat.color.setScalar(1.25);
  const sb = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.85, 0.16), std('#1d2733', { roughness: 0.6 }));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.88, 1.62), screenMat); screen.position.z = 0.085;
  const legs = [-1.1, 1.1].map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.14), steel); m.position.set(x, -1.6, -0.02); return m; });
  sb.add(frame, screen, ...legs);
  sb.position.set(0, 3.05, -(FH / 2 + 2.6));
  g.add(sb);

  // billboard with the seeding poster on the west beach
  const bbWorld = new THREE.Vector3(slot.x - 7.2, 0, slot.z + 3.4);
  const bb = new THREE.Group();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.72), new THREE.MeshBasicMaterial({ map: loadTex(project.island?.billboard || project.cover) }));
  board.material.color.setScalar(0.92);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.84, 0.08), std('#2a2119')); back.position.z = -0.05;
  board.position.z = 0.0;
  const bl = [-0.8, 0.8].map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), std('#5a4630')); m.position.set(x, -1.4, -0.05); return m; });
  bb.add(back, board, ...bl);
  bb.position.set(bbWorld.x, height(bbWorld.x, bbWorld.z) + 2.0, bbWorld.z);
  bb.rotation.y = 0.55;
  const bbLight = new THREE.PointLight('#ffd9a0', 2.2, 4, 1.5);
  bbLight.position.set(0, 1.4, 1.1);
  bb.add(bbLight);

  // trophy at the south gate
  const cup = new THREE.Group();
  const prof = [[0, 0], [0.32, 0], [0.32, 0.12], [0.12, 0.2], [0.07, 0.45], [0.09, 0.55], [0.28, 0.72], [0.33, 1.05], [0.3, 1.08], [0.1, 0.78], [0, 0.76]].map(([x, y]) => new THREE.Vector2(x, y));
  const gilt = std('#e0b13e', { metalness: 0.9, roughness: 0.28 });
  const c = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), gilt);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), std('#3b3029')); plinth.position.y = -0.17;
  cup.add(c, plinth);
  cup.position.set(0.4, 0.35, FH / 2 + 3.25);
  cup.scale.setScalar(0.95);
  g.add(cup);

  // a short pier on the south shore
  const pier = new THREE.Group();
  const deckZ = slot.z + 11.2, deckX = slot.x + 3.6;
  const plank = std('#8a6a48', { roughness: 0.9 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 3.6), plank);
  deck.position.set(deckX, 0.32, deckZ);
  pier.add(deck);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 5), plank);
    p.position.set(deckX + s * 0.3, -0.3, deckZ - 1.7 + i * 0.85);
    pier.add(p);
  }

  shadows(g); shadows(bb); shadows(pier);
  field.castShadow = false;

  let video = null;
  const focus = on => {
    const src = project.island?.video;
    if (!src) return;
    if (on && !video) {
      video = document.createElement('video');
      Object.assign(video, { src, muted: true, loop: true, playsInline: true, preload: 'auto', crossOrigin: 'anonymous' });
      video.setAttribute('muted', '');
      const vt = new THREE.VideoTexture(video);
      vt.colorSpace = THREE.SRGBColorSpace;
      video.addEventListener('playing', () => { screenMat.map = vt; screenMat.needsUpdate = true; }, { once: true });
    }
    if (video) on ? video.play().catch(() => {}) : video.pause();
  };

  return {
    objects: [g, bb, pier],
    anchor: new THREE.Vector3(slot.x, base + 4.6, slot.z - 0.5),
    focusPoint: new THREE.Vector3(slot.x - 1.2, base + 0.6, slot.z + 0.4),
    clear: [{ x: slot.x, z: slot.z, r: 6.4 }, { x: bbWorld.x, z: bbWorld.z, r: 1.8 }],
    focus,
  };
}

// Generic islet for projects without their own model yet: a cabin with a lit window.
function islet(slot) {
  const g = new THREE.Group();
  const y = height(slot.x, slot.z);
  g.position.set(slot.x, y, slot.z);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.8), std('#d9c9a8'));
  walls.position.y = 0.35;
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.25, 3), std('#7c2f26'));
  roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.position.y = 0.88; roof.scale.set(1, 1, 0.75);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.22), glow('#ffcf86', 4)); win.position.set(0.2, 0.38, 0.405);
  g.add(walls, roof, win);
  g.rotation.y = slot.seed;
  shadows(g);
  return {
    objects: [g],
    anchor: new THREE.Vector3(slot.x, y + 3.2, slot.z),
    focusPoint: new THREE.Vector3(slot.x, y + 0.5, slot.z),
    clear: [{ x: slot.x, z: slot.z, r: 1.6 }],
    focus: () => {},
  };
}

const KINDS = { stadium };

export function buildIsland(slot, project) {
  const make = KINDS[project?.island?.kind] || islet;
  return make(slot, project || {});
}
