// Loading for the arcade's own files: room materials, cabinet prints, 3D props and tunes.
// Everything is under arcade/assets/ and listed in assets/manifest.json, so nothing is
// fetched from anyone else's server.
import * as THREE from '../../vendor/three.min.js';
import { GLTFLoader } from '../vendor/gltf-loader.min.js';
import { seeded } from './art.js';

const BASE = new URL('../assets/', import.meta.url).href;
export const assetUrl = p => BASE + p;
export const loadImage = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
export async function loadTexture(path, repeat, srgb = true) {
  const img = await loadImage(assetUrl(path)); if (!img) return null;
  const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.needsUpdate = true; return t;
}
const gltf = new GLTFLoader();
// a generated prop, stood on the floor and scaled so its longest side is `size` metres
export function loadProp(name, size) {
  return new Promise(res => gltf.load(assetUrl(`props/${name}.glb`), g => {
    const o = g.scene, box = new THREE.Box3().setFromObject(o), dim = box.getSize(new THREE.Vector3()), k = size / Math.max(dim.x, dim.y, dim.z);
    o.scale.setScalar(k); o.position.set(-(box.min.x + dim.x / 2) * k, -box.min.y * k, -(box.min.z + dim.z / 2) * k);
    const holder = new THREE.Group(); holder.add(o); holder.userData.size = dim.multiplyScalar(k);
    o.traverse(m => { if (m.isMesh) { m.material.envMapIntensity = .6; } });
    res(holder);
  }, undefined, () => res(null)));
}
let manifest = null;
export async function loadManifest() { manifest = manifest || await fetch(assetUrl('manifest.json')).then(r => r.json()).catch(() => ({ art: [], music: [], defaultArt: 0, defaultMusic: 0 })); return manifest; }
// which house print and tune a project gets: its own if one was made for it, else one of the spares
export function houseFiles(slug) {
  const m = manifest || { art: [], music: [], defaultArt: 0, defaultMusic: 0 }, r = seeded(slug + 'house');
  return {
    side: m.art.includes(slug) ? `art/side-${slug}.jpg` : m.defaultArt ? `art/side-default-${1 + Math.floor(r() * m.defaultArt)}.jpg` : null,
    music: m.music.includes(slug) ? `music/${slug}.mp3` : m.defaultMusic ? `music/default-${1 + Math.floor(r() * m.defaultMusic)}.mp3` : null,
  };
}
