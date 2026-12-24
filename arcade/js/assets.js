// Loading for the arcade's own files: room materials, cabinet prints and tunes.
// Everything is under arcade/assets/ and listed in assets/manifest.json, so nothing is
// fetched from anyone else's server.
import * as THREE from '../../vendor/three.min.js';
import { seeded } from './art.js';
import { GLTFLoader } from '../vendor/fx.min.js';

const BASE = new URL('../assets/', import.meta.url).href;
export const assetUrl = p => BASE + p;
export const loadImage = src => new Promise(res => { const im = new Image(); im.onload = () => (im.decode ? im.decode() : Promise.resolve()).then(() => res(im), () => res(im)); im.onerror = () => res(null); im.src = src; });
export async function loadTexture(path, repeat, srgb = true) {
  const img = await loadImage(assetUrl(path)); if (!img) return null;
  const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.needsUpdate = true; return t;
}
// a machine built in Blender (tools/arcade/models), as a scene to copy from
export const loadModel = name => new Promise(res => new GLTFLoader().load(assetUrl(`models/${name}.glb`), g => res(g.scene), undefined, () => res(null)));
let manifest = null;
export async function loadManifest() { manifest = manifest || await fetch(assetUrl('manifest.json')).then(r => r.json()).catch(() => ({ art: [], music: [], defaultArt: 0, defaultMusic: 0 })); return manifest; }
// which house print and tune a project gets: its own if one was made for it, else one of the spares
export function houseFiles(slug) {
  const m = manifest || { art: [], music: [], defaultMusic: 0 }, r = seeded(slug + 'house');
  return {
    art: m.art.includes(slug) ? `art/${slug}.jpg` : null,
    music: m.music.includes(slug) ? `music/${slug}.mp3` : m.defaultMusic ? `music/default-${1 + Math.floor(r() * m.defaultMusic)}.mp3` : null,
  };
}
