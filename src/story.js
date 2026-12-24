// The journey after you tap a car: the page scrolls, the car turns and moves by itself, and the words follow it.
import gsap from 'gsap';
import { Stage, EYE, MAX } from './stage.js';
import { HORIZON, ROOM, grab } from './lineup.js';
import SHAPES from './shapes.json';
const clamp = gsap.utils.clamp, mix = gsap.utils.interpolate, ease = (x, a, b) => { x = clamp(0, 1, (x - a) / (b - a)); return x * x * (3 - 2 * x); };
const pick = (o, id) => o[Object.keys(o).sort((a, b) => b.length - a.length).find(k => id.startsWith(k))];
const FACE = {
  gold: ['It Arrives Before You Do', 'A tall upright grille, two-tone paint and a full Mansory body. This is the car people move aside for.', 'We look for cars like this at the source in China, so you pay for the car and not for a long line of middlemen.'],
  blue: ['It Arrives Before You Do', 'A tall upright grille under a black bonnet, with a full Mansory body around it. Calm colour, big entrance.', 'We look for cars like this at the source in China, so you pay for the car and not for a long line of middlemen.'],
  gwagon: ['The One Everybody Knows', 'Square shoulders, wide arches and the red Brabus badge in the grille. You hear people say the name before you park.', 'A car at this level needs careful buying. We check it and send you photos and video before it moves.'],
  x9: ['Quiet Outside, Huge Inside', 'One clean line of light across the front and a smooth, simple nose. It looks calm because it is.', 'Family vans like this are common in China and rare here. That gap is where we find you a better price.'],
  hiphi: ['It Talks With Light', 'The lamps are little screens, the nose is one smooth surface and the paint shifts as you walk past.', 'You will not find many of these on a car lot here. We buy where they are made and bring one to you.'],
  uniz: ['A Grille Like Fish Scales', 'The front is cut into shining scales that spread from the badge. It looks far more expensive than it is.', 'That is our whole idea: a car that looks like a lot of money, at a price that is not.'],
  jetour: ['Sharp From Every Side', 'Wide shoulders, a deep dark grille and slim amber lights sitting high on the bonnet.', 'It is a lot of car for the money, and we keep it that way by buying directly in China.'],
  univ: ['Low, Wide And Awake', 'A long bonnet, a fine mesh nose that melts into the body and lamps that stay narrow and focused.', 'A sporty car does not have to eat your savings. Fewer people touch the price before you do.'],
};
const POWER = {
  Petrol: ['Ready For Any Road Trip', 'A petrol car you can fill up anywhere, with no new habits to learn.'],
  Electric: ['No Petrol. No Noise.', 'It charges like your phone and pulls away in silence. Ask us about charging at your home before you order.'],
  'Plug-in hybrid': ['Battery In Town, Petrol For The Trip', 'Do the daily run on battery and keep petrol for the long road. You never have to worry about finding a charger.'],
};
const INSIDE = {
  'x9-lounge': ['The Back Seat Is The Best Seat', 'Reclining leather with leg rests. Children sleep, parents breathe, and the airport run feels like business class.'],
  'jetour-cabin': ['Red Stitching, Big Screen', 'Wide screens and red details around a proper driver\u2019s seat. It feels like a car that costs far more.'],
  'univ-cabin': ['Built Around The Driver', 'Screens turned towards you, a sporty wheel and everything close to your hand.'],
  'uniz-cabin': ['Soft Where You Touch It', 'Quilted leather, soft grey trim and twin displays. A calm place to sit in traffic.'],
};
const STEPS = [['Buy', 'You choose it. We buy it in China.'], ['Inspect', 'We check it and send photos and video.'], ['Ship', 'It sails to Lagos and we keep you posted.'], ['Clear', 'We handle customs and the paperwork.'], ['Deliver', 'Your keys, at the price we agreed.']];
const block = (h, ...p) => `<div class="s-text"><h3>${h}</h3>${p.filter(Boolean).map(t => `<p>${t}</p>`).join('')}</div>`;

export function story({ dlg, base, calm, onDrag }) {
  const $ = s => dlg.querySelector(s), box = $('#dStage'), canvas = $('#dSpin'), room = $('#dRoom'), flat = $('#dFlat'), shots = $('#dShots'), list = $('#dChapters'), last = $('#dInfo');
  let stage, car, on = false, chapters = [], tops = [], W = 0, H = 0, idx = 0, dirty = true, held = false;
  const now = { x: .5, y: .8, w: 1, yaw: 0, a: 1 }, turn = { v: 0, to: 0 };
  try { stage = new Stage(canvas); canvas.addEventListener('webglcontextlost', () => { stage = null; dirty = true; }); } catch { stage = null; }
  // where the car stands in each chapter. x, y: share of the screen, w: size, yaw: turn
  const POSE = {
    open: p => p ? { x: .5, y: .70, w: 1, yaw: .30 } : { x: .5, y: .92, w: .9, yaw: .32 },
    face: p => p ? { x: .36, look: .30, w: 1.75, yaw: .62 } : { x: .77, look: .52, w: 1.45, yaw: .62 },
    side: p => p ? { x: .5, y: .50, w: .9, yaw: .5, a: 0 } : { x: .68, y: .82, w: 1, yaw: .6, a: 0 },
    drive: p => p ? { x: .5, y: .50, w: .92, yaw: -.82 } : { x: .27, y: .82, w: .96, yaw: -.82 },
    inside: p => p ? { x: .5, y: .5, w: .9, yaw: -.2, a: 0 } : { x: .7, y: .82, w: 1, yaw: -.2, a: 0 },
    trip: p => p ? { x: .5, y: .40, w: .74, yaw: .78 } : { x: .74, y: .82, w: .96, yaw: .78 },
    price: p => p ? { x: .5, y: .42, w: .78, yaw: -.30 } : { x: .29, y: .82, w: .98, yaw: -.45 },
  };
  function fill(c) {
    car = c; const face = pick(FACE, c.id), pow = POWER[c.power], photo = c.views.find(v => /corner|rear/.test(v[0])), cab = c.views.find(v => /cabin|lounge/.test(v[0]));
    chapters = [{ k: 'open', html: `<div class="s-open"><h2 id="dName">${c.name}</h2><p>${c.line}</p></div><span class="s-cue" aria-hidden="true">Scroll<i></i></span>` },
      { k: 'face', html: block(face[0], face[1], face[2]) }];
    if (photo) { const rear = /rear/.test(photo[0]); chapters.push({ k: 'side', shot: photo[0], html: block(rear ? 'The View Everyone Else Gets' : 'Walk Around It', rear ? 'One red line of light from edge to edge. This is what traffic behind you will remember.' : 'Long body, clean doors and wheels that fill the arches. It looks right from every step you take.', 'You will see your own car like this too. We send clear photos of all sides before you pay.') }); }
    chapters.push({ k: 'drive', flip: true, html: `<div class="s-text"><h3>${pow[0]}</h3><p>${pow[1]}</p><dl class="spec">${[['Year', c.year], ['Mileage', c.km], ['Power', c.power], ['Seats', c.seats]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>` });
    if (cab) { const t = INSIDE[cab[0]] || INSIDE['univ-cabin']; chapters.push({ k: 'inside', shot: cab[0], cabin: true, html: block(t[0], t[1], 'We film the inside for you as well, so there are no surprises when you open the door in Nigeria.') }); }
    chapters.push({ k: 'trip', html: `<div class="s-text"><h3>From China To Your Gate</h3><ol class="s-steps">${STEPS.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol></div>` });
    list.innerHTML = chapters.map(h => `<section class="ch ${h.k}${h.flip ? ' flip' : ''}"><div class="ch-in">${h.html}</div></section>`).join('');
    shots.innerHTML = chapters.map((h, i) => h.shot ? `<div class="${h.cabin ? 'cab' : 'shot'}" data-i="${i}"><img src="${base}${h.shot}${h.cabin ? '' : '-show'}.webp" alt=""></div>` : '').join('');
    flat.src = `${base}${c.id}-show.webp`; chapters.push({ k: 'price' }); stage?.load(c.id, base).then(() => { dirty = true; }).catch(() => { stage = null; dirty = true; });
  }
  function measure() { W = box.clientWidth; H = box.clientHeight; if (!W) return; tops = [...list.children, last].map(e => e.offsetTop); stage?.size(W, H); dirty = true; }
  function pose(i) {
    const p = W < H, u = p ? Math.min(W * .80, H * .42) : Math.min(W * .37, H * .66), o = { a: 1, ...POSE[chapters[i].k](p) }; o.w *= u; if (!SHAPES[car.id].real) o.yaw *= .72;
    if (o.look) o.y = o.look + .42 * o.w / H; o.x *= W; o.y *= H; return o;
  }
  function where() { const s = dlg.scrollTop; let i = 0; while (i < tops.length - 1 && s >= tops[i + 1]) i++; return i >= tops.length - 1 ? tops.length - 1 : i + (s - tops[i]) / (tops[i + 1] - tops[i]); }
  function frame() {
    if (!on || !W || !car) return; const t = where(), k = calm ? 1 : 1 - Math.pow(.86, gsap.ticker.deltaRatio(60)); let go = dirty;
    if (Math.abs(t - idx) > .0005) { idx += (t - idx) * k; go = true; }
    if (Math.abs(turn.to - turn.v) > .0008) { turn.v += (turn.to - turn.v) * k; go = true; }
    if (!go) return; dirty = false;
    const i = Math.min(chapters.length - 1, idx | 0), f = idx - i, A = pose(i), B = pose(Math.min(chapters.length - 1, i + 1)), e = ease(f, .12, .95);
    for (const q of ['x', 'y', 'w', 'yaw']) now[q] = mix(A[q], B[q], e);
    now.a = mix(A.a, B.a, A.a > B.a ? ease(f, .5, .85) : ease(f, .2, .55));
    const yaw = clamp(-MAX, MAX, now.yaw + turn.v), hz = now.y - EYE * now.w, h = Math.max(W / ROOM, (H - hz) / (1 - HORIZON), hz / HORIZON, H * 1.02) * (1 + .12 * Math.max(0, now.w / H - .5));
    room.style.transform = `translate(${W / 2 - h * ROOM / 2 - (now.x - W / 2) * .12}px,${hz - HORIZON * h}px) scale(${h / 1000})`;
    const ready = stage?.cars[car.id]; flat.style.display = ready ? 'none' : 'block';
    if (ready) stage.draw([{ id: car.id, x: now.x, y: now.y, w: now.w, yaw, alpha: now.a, glow: 1 }]);
    else { const fh = now.w * SHAPES[car.id].asp; flat.style.cssText = `width:${now.w}px;height:${fh}px;opacity:${now.a};transform:translate(${now.x - now.w / 2}px,${now.y - fh}px)`; }
    for (const s of shots.children) { const d = idx - s.dataset.i, o = d < 0 ? ease(d, -.4, -.12) : 1 - ease(d, .32, .62); s.style.opacity = o; s.style.visibility = o ? 'visible' : 'hidden'; s.firstChild.style.transform = calm ? '' : `translate3d(${s.className === 'cab' ? 0 : -d * 9}%,0,0) scale(${s.className === 'cab' ? 1.08 - .05 * d : 1 + .05 * d})`; }
    [...list.children].forEach((s, j) => { const d = idx - j, o = d < 0 ? ease(d, -.45, -.08) : 1 - ease(d, .38, .72); s.firstElementChild.style.opacity = o; s.firstElementChild.style.visibility = o ? 'visible' : 'hidden'; });
    dlg.classList.toggle('at-price', idx > chapters.length - 1.4); $('#dBar').style.transform = `scaleX(${idx / (chapters.length - 1)})`;
    dlg.dataset.yaw = yaw.toFixed(2);
  }
  gsap.ticker.add(frame); new ResizeObserver(measure).observe(box); new ResizeObserver(measure).observe(last);
  dlg.addEventListener('scroll', () => { if (!held) turn.to = 0; }, { passive: true });
  grab(canvas, { start() { held = true; return turn.to; }, move(dx, from) { turn.to = clamp(-MAX - now.yaw, MAX - now.yaw, from - dx / (Math.min(now.w, W * .8) * .6) * MAX); }, end() { held = false; onDrag?.(); } });
  return {
    show(c) { fill(c); on = true; turn.v = calm ? 0 : -.8; turn.to = 0; idx = 0; dlg.scrollTop = 0; measure(); }, hide() { on = false; },
    toPrice() { dlg.scrollTo({ top: tops[tops.length - 1], behavior: calm ? 'auto' : 'smooth' }); },
  };
}
