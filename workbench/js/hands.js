// Hands: opt-in. The webcam picture is read here, in the page, by MediaPipe's hand
// tracker (Apache 2.0, bundled in vendor/mediapipe/), and never leaves the device.
// A hand becomes a pointer: where thumb and forefinger meet is where it points, and
// pinching them together is the same as pressing a mouse button. Everything a mouse
// can do on the bench, a hand can then do: grab, carry, throw, spin; two pinching
// hands on an open project pull it apart and twist it.
const BASE = new URL('../vendor/mediapipe/', import.meta.url).href;
const PINCH_ON = 0.3, PINCH_OFF = 0.45;       // thumb-to-forefinger gap, as a share of the palm's length
const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];

// pure: one hand's landmarks to a pointer. Exported so it can be tested without a camera.
export function readHand(lm, was = false) {
  const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
  const palm = d(0, 9) || 1e-6, gap = d(4, 8) / palm;
  // mirrored, and stretched so the middle of the camera's view covers the whole window
  const x = 1 - (lm[4].x + lm[8].x) / 2, y = (lm[4].y + lm[8].y) / 2;
  return { x: (x - 0.5) * 1.5 + 0.5, y: (y - 0.5) * 1.6 + 0.5, pinch: was ? gap < PINCH_OFF : gap < PINCH_ON, gap };
}

export async function startHands(view, { down, move, up, hover, lost, found }) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
  let tracker;
  try {
    const { FilesetResolver, HandLandmarker } = await import(BASE + 'vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(BASE + 'wasm');
    const make = delegate => HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: BASE + 'hand_landmarker.task', delegate }, runningMode: 'VIDEO', numHands: 2 });
    try { tracker = await make('GPU'); } catch { tracker = await make('CPU'); }
  } catch (err) { stream.getTracks().forEach(t => t.stop()); throw err; }

  const video = document.createElement('video');
  video.srcObject = stream; video.muted = true; video.playsInline = true;
  await video.play();

  view.hidden = false;
  const g = view.getContext('2d');
  const state = [{ on: false, x: 0, y: 0, seen: 0 }, { on: false, x: 0, y: 0, seen: 0 }];
  let alive = true, any = false, lastT = -1, raf = 0;

  function frame() {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (video.currentTime === lastT || video.readyState < 2) return;
    lastT = video.currentTime;
    const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (view.width !== Math.round(W * dpr)) { view.width = Math.round(W * dpr); view.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    let res; try { res = tracker.detectForVideo(video, performance.now()); } catch { return; }
    const hands = res.landmarks || [];
    if (!!hands.length !== any) { any = !!hands.length; (any ? found : lost)?.(); }
    // keep each hand on the same pointer from frame to frame: nearest to where it was
    const taken = new Set();
    for (const [i, s] of state.entries()) {
      let best = -1, bd = Infinity;
      hands.forEach((lm, k) => { if (taken.has(k)) return; const p = readHand(lm); const dd = s.seen ? Math.hypot(p.x * W - s.x, p.y * H - s.y) : (k === i ? 0 : 1e5); if (dd < bd) { bd = dd; best = k; } });
      const id = 'hand' + i;
      if (best < 0) { if (s.on) { up(id); s.on = false; } s.seen = 0; continue; }
      taken.add(best);
      const lm = hands[best], p = readHand(lm, s.on);
      const tx = Math.min(W, Math.max(0, p.x * W)), ty = Math.min(H, Math.max(0, p.y * H));
      const k = s.seen ? 0.45 : 1;                            // a little smoothing: hands shake
      s.x += (tx - s.x) * k; s.y += (ty - s.y) * k; s.seen++;
      if (p.pinch && !s.on) { down(id, s.x, s.y); s.on = true; }
      else if (!p.pinch && s.on) { up(id); s.on = false; }
      else if (s.on) move(id, s.x, s.y);
      else if (i === 0) hover(s.x, s.y);

      // the hand, drawn as light
      const at = j => [((1 - lm[j].x - 0.5) * 1.5 + 0.5) * W, ((lm[j].y - 0.5) * 1.6 + 0.5) * H];
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(79, 200, 255, 0.55)'; g.shadowColor = '#4fc8ff'; g.shadowBlur = 8;
      for (const bone of BONES) { g.beginPath(); bone.forEach((j, n) => { const [x, y] = at(j); n ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
      g.beginPath(); g.arc(s.x, s.y, s.on ? 9 : 16, 0, 6.28);
      g.strokeStyle = s.on ? '#ffa94f' : '#dff5ff'; g.shadowColor = s.on ? '#ffa94f' : '#4fc8ff'; g.lineWidth = s.on ? 3 : 1.5; g.stroke();
    }
  }
  frame();

  return {
    stop() {
      alive = false; cancelAnimationFrame(raf);
      state.forEach((s, i) => { if (s.on) up('hand' + i); });
      stream.getTracks().forEach(t => t.stop());
      try { tracker.close(); } catch {}
      g.clearRect(0, 0, view.width, view.height); view.hidden = true;
    },
  };
}
