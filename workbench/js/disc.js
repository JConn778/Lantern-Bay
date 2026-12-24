// A compact disc, drawn the way one is built rather than as a round picture: the hole,
// the clear plastic hub with its stacking ring, the mirror band where the metal starts,
// the printed face, and the clear rim that runs past the print to the edge. The wallet,
// the tool chest and the stereo all show discs made here, so they are the same discs.
const R_HOLE = 0.125, R_RING = 0.215, R_HUB = 0.25, R_MIRROR = 0.33, R_PRINT = 0.975;

const loadImg = url => new Promise(res => { if (!url) return res(null); const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
export const artURL = d => (d.art ? new URL('../' + d.art, import.meta.url).href : null);

const ring = (g, m, r0, r1) => { g.beginPath(); g.arc(m, m, r1, 0, Math.PI * 2); g.arc(m, m, r0, 0, Math.PI * 2, true); };
const circle = (g, m, r, style, width) => { g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.strokeStyle = style; g.lineWidth = width; g.stroke(); };
function metal(g, m, from, stops) {
  const c = g.createConicGradient(from, m, m);
  stops.forEach((s, i) => c.addColorStop(i / (stops.length - 1), s));
  return c;
}

export function drawDisc(img, { burned = false, px = 480 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d'), m = px / 2, R = m - 1;

  if (burned && img) {
    // a photograph of a real blank with marker on it: keep it whole, and let light through its hub
    g.save(); g.beginPath(); g.arc(m, m, R, 0, Math.PI * 2); g.clip();
    g.drawImage(img, 0, 0, px, px);
    g.restore();
    g.save(); ring(g, m, R * 0.1, R * 0.3); g.clip('evenodd');
    g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(196, 202, 208, 0.92)'; g.fillRect(0, 0, px, px);
    g.restore();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(m, m, R * 0.112, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
    circle(g, m, R * 0.112, 'rgba(40, 46, 52, 0.55)', px / 300);
    circle(g, m, R - 0.5, 'rgba(255, 255, 255, 0.5)', px / 380);
    return c;
  }

  // the printed face
  g.save(); ring(g, m, R * R_MIRROR, R * R_PRINT); g.clip('evenodd');
  if (img) {
    g.drawImage(img, 0, 0, px, px);
    const ink = g.createRadialGradient(m, m, R * 0.3, m, m, R);                 // ink on metal: a touch flatter than paper, darker at the rim
    ink.addColorStop(0, 'rgba(0, 0, 0, 0.04)'); ink.addColorStop(0.8, 'rgba(0, 0, 0, 0.1)'); ink.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
    g.fillStyle = ink; g.fillRect(0, 0, px, px);
  } else {
    g.fillStyle = metal(g, m, 0.6, ['#d9dde2', '#aab1ba', '#eef1f4', '#b9c4d4', '#d8cfe0', '#c3ccd0', '#f3f5f7', '#a3abb5', '#d9dde2']);
    g.fillRect(0, 0, px, px);
  }
  g.restore();

  // the mirror band: bare metal under the lacquer, where the print stops short of the hub
  g.save(); ring(g, m, R * R_HUB, R * R_MIRROR); g.clip('evenodd');
  g.fillStyle = metal(g, m, 0.9, ['#f4f6f8', '#8d96a1', '#e9edf1', '#c9bfe0', '#aeb7c1', '#f7f8fa', '#8c95a0', '#dfe6ee', '#bcd2d0', '#a4adb8', '#f4f6f8']);
  g.fillRect(0, 0, px, px);
  g.restore();
  circle(g, m, R * R_MIRROR, 'rgba(0, 0, 0, 0.42)', px / 340);
  circle(g, m, R * (R_MIRROR - 0.012), 'rgba(255, 255, 255, 0.5)', px / 480);
  circle(g, m, R * (R_HUB + 0.03), 'rgba(40, 48, 58, 0.28)', px / 420);       // the line of tiny lettering pressed into every disc

  // the hub: clear plastic, so whatever the disc lies on shows through, with the stacking ring raised in it
  g.save(); ring(g, m, R * R_HOLE, R * R_HUB); g.clip('evenodd');
  const hub = g.createRadialGradient(m, m, R * R_HOLE, m, m, R * R_HUB);
  hub.addColorStop(0, 'rgba(120, 130, 140, 0.34)'); hub.addColorStop(0.25, 'rgba(235, 240, 244, 0.2)'); hub.addColorStop(0.8, 'rgba(225, 231, 236, 0.26)'); hub.addColorStop(1, 'rgba(90, 100, 112, 0.4)');
  g.fillStyle = hub; g.fillRect(0, 0, px, px);
  const glint = g.createConicGradient(2.2, m, m);
  ['rgba(255,255,255,0)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)'].forEach((s, i, a) => glint.addColorStop(i / (a.length - 1), s));
  g.fillStyle = glint; g.fillRect(0, 0, px, px);
  g.restore();
  circle(g, m, R * R_RING, 'rgba(30, 38, 46, 0.4)', px / 240);
  circle(g, m, R * (R_RING - 0.014), 'rgba(255, 255, 255, 0.7)', px / 340);
  circle(g, m, R * R_HUB, 'rgba(20, 26, 32, 0.5)', px / 380);
  circle(g, m, R * R_HOLE, 'rgba(20, 26, 32, 0.6)', px / 300);
  circle(g, m, R * (R_HOLE + 0.012), 'rgba(255, 255, 255, 0.55)', px / 480);

  // the rim: clear plastic past the edge of the print
  g.save(); ring(g, m, R * R_PRINT, R); g.clip('evenodd');
  g.fillStyle = 'rgba(214, 222, 230, 0.5)'; g.fillRect(0, 0, px, px);
  g.restore();
  circle(g, m, R * R_PRINT, 'rgba(0, 0, 0, 0.3)', px / 480);
  circle(g, m, R - 0.5, 'rgba(255, 255, 255, 0.6)', px / 380);

  // lacquer: two soft bands of light lying across the face, the way a disc always catches a lamp
  g.save(); ring(g, m, R * R_HUB, R); g.clip('evenodd');
  g.globalCompositeOperation = 'screen';
  const sheen = g.createConicGradient(-0.5, m, m);
  [[0, 0], [0.04, 0.2], [0.1, 0], [0.47, 0], [0.53, 0.12], [0.6, 0], [1, 0]].forEach(([at, a]) => sheen.addColorStop(at, `rgba(255, 255, 255, ${a})`));
  g.fillStyle = sheen; g.fillRect(0, 0, px, px);
  g.restore();
  return c;
}

// each disc's face is drawn once and handed out as a picture address
const faces = new Map();
export function discFace(disc) {
  if (!faces.has(disc.id)) faces.set(disc.id, loadImg(artURL(disc)).then(img => new Promise(res => {
    const c = drawDisc(img, { burned: !!disc.burned });
    c.toBlob(b => res(b ? URL.createObjectURL(b) : c.toDataURL('image/png')), 'image/webp', 0.92);
  })));
  return faces.get(disc.id);
}
