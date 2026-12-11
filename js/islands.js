// Island models. Each project gets an island; `island.kind` in projects.json picks
// the model that says what the project is. The models live in js/islands/, one
// file each, built from the shared parts in js/islands/kit.js. Unknown kinds fall
// back to a wooded islet with a cabin.
import { THREE, mat, glow, mesh, height, island } from './islands/kit.js';
import { stadium } from './islands/stadium.js';
import { lookout } from './islands/lookout.js';
import { tribal } from './islands/tribal.js';
import { flipyard } from './islands/flipyard.js';
import { comic } from './islands/comic.js';
import { stoa } from './islands/stoa.js';
import { sorting } from './islands/sorting.js';
import { focus } from './islands/focus.js';
import { boardwalk } from './islands/boardwalk.js';
import { halftime } from './islands/halftime.js';
import { househalf } from './islands/househalf.js';
import { dartmap } from './islands/dartmap.js';
import { trivianight } from './islands/trivianight.js';
import { chessgarden } from './islands/chessgarden.js';
import { mansion } from './islands/mansion.js';

function islet(slot) {
  const g = new THREE.Group();
  const y = height(slot.x, slot.z);
  g.position.set(slot.x, y, slot.z);
  g.add(mesh(new THREE.BoxGeometry(1.1, 0.7, 0.8), mat('#d9c9a8'), 0, 0.35, 0));
  const roof = mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.25, 3), mat('#7c2f26'), 0, 0.88, 0);
  roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1, 1, 0.75);
  g.add(roof, mesh(new THREE.PlaneGeometry(0.26, 0.22), glow('#ffcf86', 4), 0.2, 0.38, 0.405));
  g.rotation.y = slot.seed;
  return island({
    objects: [g],
    anchor: new THREE.Vector3(slot.x, y + 3.2, slot.z),
    focusPoint: new THREE.Vector3(slot.x, y + 0.5, slot.z),
    clear: [{ x: slot.x, z: slot.z, r: 1.6 }],
  });
}

const KINDS = { stadium, lookout, tribal, flipyard, comic, stoa, sorting, focus, boardwalk, chessgarden, halftime, househalf, dartmap, trivianight, mansion };

// Models are built in their own frame (the terrain under their slot unturned), then
// the whole island, with its lights, clearings and camera angle, turns by slot.rot
// about the slot's centre, the same turn the terrain gives its land.
export function buildIsland(slot, project) {
  const make = KINDS[project?.island?.kind] || islet;
  const rot = slot.rot; slot.rot = 0;
  let isl;
  try { isl = make(slot, project || {}); } finally { slot.rot = rot; }
  return turn(isl, slot, rot);
}

function turn(isl, slot, a) {
  if (!a) return isl;
  const c = Math.cos(a), s = Math.sin(a);
  const spin = (x, z) => [slot.x + (x - slot.x) * c + (z - slot.z) * s, slot.z - (x - slot.x) * s + (z - slot.z) * c];
  const spinV = v => { const [x, z] = spin(v.x, v.z); return new THREE.Vector3(x, v.y, z); };
  const objects = isl.objects.map(o => {
    const pivot = new THREE.Group();
    pivot.position.set(slot.x, 0, slot.z);
    pivot.rotation.y = a;
    o.position.x -= slot.x; o.position.z -= slot.z;
    pivot.add(o);
    return pivot;
  });
  const off = isl.view?.off;
  return {
    ...isl,
    objects,
    anchor: spinV(isl.anchor),
    focusPoint: spinV(isl.focusPoint),
    clear: isl.clear.map(k => { const [x, z] = spin(k.x, k.z); return { ...k, x, z }; }),
    lights: isl.lights.map(l => { const [x, z] = spin(l.x, l.z); return { ...l, x, z }; }),
    view: off ? { ...isl.view, off: [off[0] * c + off[2] * s, off[1], -off[0] * s + off[2] * c] } : null,
  };
}
