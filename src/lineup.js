// The opening scene: 8 cars side by side in the showroom. Hover or touch a car and it comes forward and turns with you.
import gsap from 'gsap';
import { Stage, EYE, MAX } from './stage.js';
import SHAPES from './shapes.json';
export const HORIZON = .58, ROOM = 2.4; // must match tools/showroom.py
const clamp = gsap.utils.clamp;
export function lineup({ root, ids, base, calm, home }) {
  const $ = s => root.querySelector(s), canvas = $('canvas'), room = $('.room-bg'), btns = [...root.querySelectorAll('.car')];
  const cars = ids.map((id, i) => ({ id, i, rest: 0, yaw: 0, to: 0, lift: 0, light: calm ? 1 : .12, dim: 1 }));
  const S = { z: 0, pan: 0, panTo: 0, active: -1, swipe: false }; let stage, dirty = true, vw, vh, hz, w, step, maxPan, held;
  try { stage = new Stage(canvas); root.classList.add('gl'); canvas.addEventListener('webglcontextlost', () => { root.classList.remove('gl'); stage = null; }); } catch { stage = null; }
  const xOf = i => vw / 2 + (i - (ids.length - 1) / 2) * step;
  const panFor = i => clamp(-maxPan, maxPan, vw / 2 - xOf(i));
  function layout() {
    vw = root.clientWidth; vh = root.clientHeight; hz = vh * HORIZON; S.swipe = vw < 1000 && vw < vh * 1.3;
    w = S.swipe ? Math.min(vw * .5, vh * .25) : Math.min(vw * .112, vh * .34); step = w * (S.swipe ? 1.12 : 1.065);
    maxPan = S.swipe ? Math.max(0, (ids.length - 1) / 2 * step - vw / 2 + w * .72) : 0;
    root.classList.toggle('swipe', S.swipe);
    const h = Math.max(vh, vw / ROOM, S.swipe ? (vw + maxPan * 2) / ROOM : 0); Object.assign(room.style, { height: `${h}px`, width: `${h * ROOM}px`, left: `${(vw - h * ROOM) / 2}px`, top: `${hz - HORIZON * h}px` });
    // seen from the middle of the room, cars further out show a little of their inner side
    cars.forEach(c => { c.rest = (c.i - (ids.length - 1) / 2) / 3.5 * .15; if (c.i !== S.active) c.to = c.rest; });
    if (!S.ready) { cars.forEach(c => { c.yaw = c.rest; }); S.pan = S.panTo = panFor(home); S.ready = true; }
    S.panTo = clamp(-maxPan, maxPan, S.panTo); stage?.size(vw, vh); dirty = true;
  }
  function activate(i) { if (S.active === i) return; if (S.active >= 0) cars[S.active].to = cars[S.active].rest; S.active = i; root.classList.toggle('touching', i >= 0); btns.forEach((b, j) => b.classList.toggle('on', i === j)); dirty = true; }
  function frame() {
    if (!S.ready || S.z >= 1) return; const k = calm ? 1 : 1 - Math.pow(.86, gsap.ticker.deltaRatio(60)); let move = false;
    const go = (o, p, t, e) => { const d = t - o[p]; if (Math.abs(d) > e) { o[p] += d * k; move = true; } else if (d) { o[p] = t; move = true; } };
    cars.forEach(c => { go(c, 'yaw', c.to, .0008); go(c, 'lift', +(c.i === S.active), .002); go(c, 'dim', S.active < 0 || c.i === S.active ? 1 : .62, .004); });
    if (held?.kind !== 'pan') go(S, 'pan', S.panTo, .3);
    if (!move && !dirty) return; dirty = false;
    const zoom = 1 + 2.4 * S.z * S.z, f = gsap.utils.interpolate(vw / 2, xOf(home) + S.pan, Math.min(1, S.z * 1.5)), X = x => vw / 2 + (x - f) * zoom;
    const L = cars.map(c => { const cw = w * (1 + .17 * c.lift) * zoom; return { c, id: c.id, x: X(xOf(c.i) + S.pan), y: hz + EYE * cw, w: cw, yaw: c.yaw, dim: c.light * c.dim }; });
    const bl = parseFloat(room.style.left), bt = parseFloat(room.style.top);
    room.style.transform = `translate(${X(bl + S.pan) - bl}px,${hz + (bt - hz) * zoom - bt}px) scale(${zoom})`;
    L.forEach(q => { const b = btns[q.c.i], h = q.w * SHAPES[q.id].asp; b.style.cssText = `width:${q.w}px;height:${h}px;transform:translate(${q.x - q.w / 2}px,${q.y - h}px);z-index:${q.c.i === S.active ? 3 : 1}`; });
    L.sort((a, b) => a.c.lift - b.c.lift || Math.abs(b.x - vw / 2) - Math.abs(a.x - vw / 2)); stage?.draw(L);
    if (S.swipe) $('.where').textContent = `${nearest() + 1} / ${ids.length}`;
  }
  const nearest = () => { const q = Math.round((ids.length - 1) / 2 - S.panTo / step); return S.panTo >= maxPan - 1 ? 0 : S.panTo <= -maxPan + 1 ? ids.length - 1 : clamp(0, ids.length - 1, q); };
  const show = i => { S.panTo = panFor(clamp(0, ids.length - 1, i)); };
  /* mouse: turns with the pointer. touch: drag to turn, keep dragging and the row slides along */
  btns.forEach((b, i) => {
    const btn = b.querySelector('button');
    b.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || S.z > .05) return; activate(i); const r = b.getBoundingClientRect(); cars[i].to = -clamp(-1, 1, (e.clientX - r.left - r.width / 2) / (r.width * .46)) * MAX; });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') activate(-1); });
    btn.addEventListener('focus', () => { if (!btn.matches(':focus-visible')) return; activate(i); if (S.swipe) show(i); });
    btn.addEventListener('blur', () => activate(-1));
    btn.addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); cars[i].to = clamp(-MAX, MAX, cars[i].to + d * .2); } });
    btn.addEventListener('dragstart', e => e.preventDefault());
  });
  root.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || S.z > .05 || e.target.closest('.arrows')) return; const b = e.target.closest('.car'), i = b ? btns.indexOf(b) : -1;
    activate(i); held = { kind: i >= 0 ? 'turn' : 'pan', i, x: e.clientX, yaw: i >= 0 ? cars[i].to : 0, pan: S.pan, moved: 0, v: 0, last: e.clientX, id: e.pointerId };
  });
  addEventListener('pointermove', e => {
    if (!held || e.pointerId !== held.id) return; const dx = e.clientX - held.x; held.moved = Math.max(held.moved, Math.abs(dx)); held.v = held.v * .6 + (e.clientX - held.last) * .4; held.last = e.clientX;
    if (held.kind === 'pan') { S.pan = S.panTo = clamp(-maxPan - 40, maxPan + 40, held.pan + dx); dirty = true; return; }
    const want = held.yaw - dx / (w * .5) * MAX, yaw = clamp(-MAX, MAX, want); cars[held.i].to = yaw;
    held.over = (yaw - want) / MAX * (w * .5); if (S.swipe) S.panTo = clamp(-maxPan, maxPan, held.pan + held.over);
  }, { passive: true });
  const end = e => {
    if (!held || e.pointerId !== held.id) return; const h = held; held = null; if (h.moved > 8) S.dragged = performance.now();
    if (S.swipe && (h.kind === 'pan' || Math.abs(h.over || 0) > 4)) { const i = clamp(0, ids.length - 1, Math.round((ids.length - 1) / 2 - (S.panTo + h.v * 9) / step)); show(i); if (h.kind === 'turn') activate(-1); }
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  // a drag must not count as a tap
  root.addEventListener('click', e => { if (performance.now() - (S.dragged || -1e9) < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  root.querySelectorAll('.arrows button').forEach((b, j) => { b.onclick = () => { activate(-1); show(nearest() + (j ? 1 : -1)); }; });
  layout(); gsap.ticker.add(frame); new ResizeObserver(layout).observe(root);
  return {
    S, cars, ready: stage ? Promise.all(ids.map(id => stage?.load(id, base).then(() => { dirty = true; }))) : Promise.resolve(),
    zoom(v) { S.z = v; if (v > .05) activate(-1); root.classList.toggle('away', v > .03); dirty = true; }, touch() { dirty = true; },
    // lights come on car by car; on a phone the view glides past all eight and stops in the middle
    intro() { gsap.to(cars, { light: 1, duration: .7, stagger: .07, ease: 'power2.out', onUpdate() { dirty = true; } }); if (S.swipe) { const o = { p: maxPan }; S.pan = S.panTo = maxPan; gsap.timeline().to(o, { p: -maxPan, duration: 2.1, ease: 'power1.inOut', onUpdate() { if (!held && !S.stop) S.pan = S.panTo = o.p; } }).add(() => { if (!S.stop) show(home); }); root.addEventListener('pointerdown', () => { S.stop = true; }, { once: true }); } },
  };
}
// One car in the detail window, turned by dragging or moving the pointer across it.
export function solo(canvas, base) {
  let stage, id, yaw = 0, to = 0, held, dirty = false, on = false; try { stage = new Stage(canvas); } catch { return null; }
  const draw = () => { if (!on || !stage.cars[id]) return; const d = to - yaw; if (Math.abs(d) > .0008) yaw += d * .16; else if (!dirty) return; dirty = false; const W = canvas.clientWidth, H = canvas.clientHeight, g = place(W, H); stage.size(W, H); stage.draw([{ id, x: W / 2, y: g.y, w: g.w, yaw }]); };
  gsap.ticker.add(draw); new ResizeObserver(() => { dirty = true; }).observe(canvas);
  canvas.addEventListener('pointerdown', e => { held = { x: e.clientX, yaw: to }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (held) to = clamp(-MAX, MAX, held.yaw - (e.clientX - held.x) / (place(canvas.clientWidth, canvas.clientHeight).w * .5) * MAX); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { held = null; });
  return { async show(n) { id = n; on = true; yaw = .5; to = -.32; await stage.load(n, base); dirty = true; }, hide() { on = false; } };
}
// Where a car stands in the detail window, shared by the 3D view, the photos and the room behind them.
export function place(W, H) { const w = Math.min(W * .6, H * .62), y = H * (H < 560 ? .74 : .78); return { w, y, horizon: y - EYE * w }; }
