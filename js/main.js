import * as THREE from '../vendor/three.min.js';
import { gsap, ScrollTrigger, Lenis } from '../vendor/motion.min.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const desktop = !coarse && innerWidth >= 900;
const fmtDate = d => !d ? '' : new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

const root = document.documentElement;
root.classList.add(desktop ? 'is-desktop' : 'is-compact');
if (reduced) root.classList.add('is-still');

async function main() {
  const all = await fetch('projects.json').then(r => r.json());
  // Islands fill the bay's slots in this order: dated projects oldest first, then any
  // with an explicit `order` (projects added later, kept at the end whatever their date).
  const projects = [
    ...all.filter(p => p.order == null).sort((a, b) => (a.date || '').localeCompare(b.date || '')),
    ...all.filter(p => p.order != null).sort((a, b) => a.order - b.order),
  ];
  renderStops(projects);
  renderLog(projects);

  let bay;
  try {
    if (!webglOK()) throw new Error('no webgl');
    await Promise.all([document.fonts.load('800 64px "Big Shoulders"'), document.fonts.load('400 16px "Public Sans"')]);
    const { createBay } = await import('./bay.js');
    bay = await createBay($('#bay'), { quality: desktop ? 'high' : 'low', projects });
  } catch (err) {
    console.warn('Lantern Bay: showing the still picture instead.', err);
    root.classList.add('no-webgl');
    root.classList.remove('is-loading');
    return;
  }
  run(bay, projects);
}

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

function renderStops(projects) {
  $('#stops').innerHTML = projects.map((p, i) => `
    <section class="stop" id="${esc(p.slug)}" data-index="${i}" aria-labelledby="t-${esc(p.slug)}">
      <div class="sign">
        <h2 id="t-${esc(p.slug)}">${esc(p.title)}</h2>
        <p class="sign-blurb">${esc(p.blurb)}</p>
        <p class="sign-tags">${p.tags.map(esc).join(' <span aria-hidden="true">·</span> ')}</p>
        ${p.href ? `<a class="go" href="${esc(p.href)}">Open the project<svg viewBox="0 0 20 12" aria-hidden="true"><path d="M1 6h17M13 1l5 5-5 5"/></svg></a>` : ''}
      </div>
    </section>`).join('');
  $('#boards').innerHTML = projects.map((p, i) => `
    <a class="board" href="#${esc(p.slug)}" data-index="${i}" tabindex="-1" aria-hidden="true"><span>${esc(p.short || p.title)}</span></a>`).join('');
}

function renderLog(projects) {
  $('#log-list').innerHTML = [...projects].reverse().map(p => `
    <li><time datetime="${esc(p.date)}">${fmtDate(p.date)}</time>${p.href ? `<a href="${esc(p.href)}">${esc(p.title)}</a>` : `<a href="#${esc(p.slug)}">${esc(p.title)}</a>`}</li>`).join('');
}

function run(bay, projects) {
  const { rig, islands } = bay;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---- camera keyframes ----
  const overview = { px: 2, py: 36, pz: 92, tx: 0, ty: 5, tz: -14, fov: 36, focus: 0.52, range: 0.38, blur: 2.2, dusk: 0 };
  const stopFrames = islands.map((isl, i) => {
    const f = isl.focusPoint;
    // islands may ask for their own angle: view = { off: [x, y, z], phone: [x, y, z] }
    const off = desktop ? V(...(isl.view?.off || [11.5, 10, 18.5])) : V(...(isl.view?.phone || [4, 15, 23]));
    const pos = f.clone().add(off);
    const fwd = f.clone().sub(pos).normalize();
    const right = fwd.clone().cross(V(0, 1, 0)).normalize();
    const shift = desktop ? 4.4 : 0;
    const tgt = f.clone().addScaledVector(right, -shift);
    if (!desktop) tgt.y -= 4.5;
    const drift = right.clone().multiplyScalar(2.2);
    const base = { fov: desktop ? 36 : 44, focus: desktop ? 0.5 : 0.62, range: 0.26, blur: 2.4, dusk: 0.25 + 0.45 * (i + 1) / (islands.length + 1) };
    return {
      a: { ...base, px: pos.x, py: pos.y, pz: pos.z, tx: tgt.x, ty: tgt.y, tz: tgt.z },
      b: { ...base, px: pos.x + drift.x, py: pos.y - 0.8, pz: pos.z + drift.z, tx: tgt.x, ty: tgt.y, tz: tgt.z },
    };
  });
  const outro = { px: 14, py: 58, pz: 104, tx: 4, ty: -2, tz: -14, fov: 34, focus: 0.62, range: 0.42, blur: 2.0, dusk: 1 };
  if (!desktop) { Object.assign(overview, { px: 2, py: 64, pz: 128, tx: 2, ty: -8, tz: -12, fov: 66, focus: 0.47, range: 0.42 }); Object.assign(outro, { px: 14, py: 76, pz: 132, tx: 9, ty: -6, fov: 62 }); }
  Object.assign(rig, overview);

  // ---- scroll → camera ----
  let lenis = null;
  if (desktop && !reduced) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollTo = y => lenis ? lenis.scrollTo(y, { duration: 2.2, easing: t => 1 - Math.pow(1 - t, 4) }) : window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });

  let tl, st, segments = [];
  function build() {
    tl && tl.kill(); st && st.kill();
    ScrollTrigger.getAll().forEach(t => t.kill());
    const vh = innerHeight;
    const max = ScrollTrigger.maxScroll(window);
    const stops = [...document.querySelectorAll('.stop')];
    const log = $('#log');
    segments = [];
    tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
    tl.set(rig, { ...overview }, 0);
    let t = 0;
    stops.forEach((el, i) => {
      const top = el.offsetTop;
      const s = Math.max(t, top - vh * 0.55), e = top + vh * (desktop ? 0.42 : 0.5);
      tl.to(rig, { ...stopFrames[i].a, duration: e - s }, s);
      const holdEnd = top + el.offsetHeight - vh * 0.95;
      if (holdEnd > e) tl.to(rig, { ...stopFrames[i].b, duration: holdEnd - e, ease: 'none' }, e);
      segments.push({ i, from: s, arrive: e, to: Math.max(holdEnd, e), frame: stopFrames[i].a });
      t = Math.max(holdEnd, e);
    });
    const ls = Math.max(t, log.offsetTop - vh * 0.9), le = Math.min(max, log.offsetTop + vh * 0.2);
    tl.to(rig, { ...outro, duration: Math.max(1, le - ls) }, ls);
    tl.set({}, {}, Math.max(max, le) + 1);
    // the intro line steps aside as you leave the overview; each sign fades in and out of its stop
    gsap.fromTo('.intro-copy', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24, ease: 'none', scrollTrigger: { start: 0, end: vh * 0.45, scrub: true } });
    document.querySelectorAll('.stop .sign').forEach(sign => {
      const el = sign.closest('.stop');
      // opacity only: the link stays reachable by keyboard, and focusing it sails here
      const pe = () => { sign.style.pointerEvents = gsap.getProperty(sign, 'opacity') < 0.2 ? 'none' : ''; };
      gsap.fromTo(sign, { opacity: 0, '--rise': '28px' }, { opacity: 1, '--rise': '0px', ease: 'expo.out', onUpdate: pe, scrollTrigger: { trigger: el, start: desktop ? `top+=${vh * 0.15} top` : 'top top', end: `+=${vh * 0.35}`, scrub: true } });
      gsap.to(sign, { opacity: 0, ease: 'power1.in', onUpdate: pe, scrollTrigger: { trigger: el, start: `bottom-=${vh * 0.75} top`, end: `+=${vh * 0.3}`, scrub: true }, immediateRender: false });
    });
    if (reduced) {
      // no flight: cut straight to wherever the reader is
      st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: self => jumpTo(self.scroll()) });
      jumpTo(scrollY);
    } else {
      st = ScrollTrigger.create({ start: 0, end: 'max', scrub: desktop ? 1.1 : 0.4, animation: tl });
      tl.time(scrollY);
    }
  }
  function jumpTo(y) {
    const vh = innerHeight;
    let f = overview;
    for (const sg of segments) if (y >= sg.from + vh * 0.6) f = sg.frame;
    if (y >= $('#log').offsetTop - vh * 0.5) f = outro;
    Object.assign(rig, f);
  }

  // ---- hover + name boards ----
  const boards = [...document.querySelectorAll('.board')];
  const pointer = { x: -1, y: -1, inside: false };
  const canvas = $('#bay');
  if (desktop) {
    addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true; }, { passive: true });
    document.addEventListener('pointerleave', () => { pointer.inside = false; });
    canvas.addEventListener('click', () => { const i = hoverIndex(); if (i >= 0) goToStop(i); });
  }
  boards.forEach(b => b.addEventListener('click', e => { e.preventDefault(); goToStop(+b.dataset.index); }));
  function goToStop(i) {
    const el = document.querySelectorAll('.stop')[i];
    if (el) scrollTo(holdY(el));
  }
  const holdY = el => el.offsetTop + innerHeight * (desktop ? 0.7 : 0.75);
  let hovered = -1;
  function hoverIndex() {
    if (!pointer.inside || overviewness() < 0.5) return -1;
    if (document.elementFromPoint(pointer.x, pointer.y) !== canvas) return -1;
    return bay.pick(pointer.x, pointer.y);
  }
  const overviewness = () => gsap.utils.clamp(0, 1, (Math.hypot(rig.px - rig.tx, rig.py - rig.ty, rig.pz - rig.tz) - 30) / 30);

  function placeBoards() {
    const ov = overviewness();
    root.style.setProperty('--board-o', ov.toFixed(3));
    boards.forEach((b, i) => {
      const p = bay.project(islands[i].anchor);
      const half = (b.firstElementChild.offsetWidth || 160) / 2 + 10;
      const x = Math.min(Math.max(p.x, half), bay.size.w - half);
      b.style.transform = `translate3d(${x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
      b.classList.toggle('is-hot', hovered === i);
      b.style.visibility = p.visible && ov > 0.02 ? 'visible' : 'hidden';
    });
  }

  // ---- intro: the lantern lights, the letters stand up, the camera settles ----
  const intro = gsap.timeline({ paused: true });
  if (!reduced && scrollY < 10) {
    const letters = bay.letters;
    const start = desktop ? { px: 6, py: 58, pz: 132, ty: 9 } : { px: 12, py: 84, pz: 160, ty: 2 };
    const end = { px: overview.px, py: overview.py, pz: overview.pz, ty: overview.ty };
    Object.assign(rig, start, { ignite: 0 });
    letters.forEach(l => { l.position.y = l.userData.baseY - 17; });
    const flame = { v: 0 };
    intro
      .to(flame, { v: 1, duration: 2.1, ease: 'power1.in', onUpdate() {
        const p = flame.v;
        const sputter = p < 0.85 ? (Math.random() < 0.35 ? Math.random() * 0.5 : 1) : 1;
        rig.ignite = Math.min(1, p * sputter * 1.15);
      } }, 0.35)
      .to(rig, { ...end, duration: 3.6, ease: 'expo.out' }, 0.2)
      .to(letters.map(l => l.position), { y: i => letters[i].userData.baseY, duration: 1.7, ease: 'expo.out', stagger: 0.075 }, 1.15)
      .fromTo('.intro-copy > *', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12 }, 2.1)
      .fromTo('.topbar', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 2.4)
      .call(() => { introDone = true; build(); });
  }
  let introDone = intro.duration() === 0;
  const skipIntro = () => { if (!introDone) intro.progress(1); };
  addEventListener('wheel', skipIntro, { passive: true, once: true });
  addEventListener('touchstart', skipIntro, { passive: true, once: true });
  addEventListener('keydown', skipIntro, { once: true });

  // keyboard: focusing a stop's link sails there
  document.querySelectorAll('.stop .go').forEach((a, i) => a.addEventListener('focus', () => {
    const el = a.closest('.stop');
    const y = holdY(el);
    if (Math.abs(scrollY - y) > innerHeight * 0.5) scrollTo(y);
  }));

  // ---- loop ----
  let last = performance.now(), first = true, visible = true, active = -1;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
  gsap.ticker.add(() => {
    if (!visible) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const h = desktop ? hoverIndex() : -1;
    if (h !== hovered) { hovered = h; canvas.style.cursor = h >= 0 ? 'pointer' : ''; }
    rig.lift = hovered;
    const y = scrollY, vh = innerHeight;
    const seg = segments.find(sg => y >= sg.arrive - vh * 0.25 && y <= sg.to + vh * 0.4);
    const act = seg ? seg.i : -1;
    if (act !== active) { if (active >= 0) islands[active].focus(false); if (act >= 0) islands[act].focus(true); active = act; }
    bay.render(now / 1000, dt, reduced);
    placeBoards();
    if (first) {
      first = false;
      root.classList.remove('is-loading');
      if (intro.duration()) intro.play(); else build();
    }
  });

  let rt;
  addEventListener('resize', () => {
    bay.resize();
    clearTimeout(rt);
    rt = setTimeout(() => { if (introDone) { ScrollTrigger.refresh(); build(); } }, 150);
  });
}

main();
