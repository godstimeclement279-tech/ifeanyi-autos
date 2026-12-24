import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { CARS, KINDS, CREDITS, byId, WHATSAPP, WHATSAPP_LABEL } from './data.js';
import { DOTS, ROUTE, W, H } from './map.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
root.classList.toggle('calm', calm);
const url = f => `${import.meta.env.BASE_URL}cars/${f}.webp`;
const naira = v => `<span class="n" aria-label="naira ">N</span>${Math.round(v).toLocaleString('en-NG')}`;
const short = v => `<span class="n" aria-label="naira ">N</span>${+(v / 1e6).toFixed(1)}m`;
const wa = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
// every WhatsApp button uses this: it opens the chat with the message already typed
const order = c => wa(`Hello Ifeanyi Autos, I want to order this car now.\n\nCar: ${c.name}\nColour: ${c.colour}\nYear: ${c.year}\nPrice: N${c.total.toLocaleString('en-NG')}\n\nPlease tell me the next step.`);
const small = () => innerWidth <= 820;

/* ---------- content ---------- */
// lamps: [x%, y%] positions on each cut-out. at: [x, row] for wide screens and phones
const HERO = [
  { id: 'x9', tag: 'XPeng X9', at: [-.41, 0], sm: [-.33, 0], lamps: [[9, 50], [91, 50]] },
  { id: 'hiphi', tag: 'HiPhi Y', at: [-.205, 0], sm: [0, 0], lamps: [[9, 46], [91, 46]] },
  { id: 'jetour', tag: 'Jetour Dashing', at: [0, 0], sm: [.33, 0], lamps: [[13, 43], [87, 45]] },
  { id: 'uniz', tag: 'Changan UNI-Z', at: [.205, 0], sm: [-.33, 1], lamps: [[8, 54], [92, 54]] },
  { id: 'univ', tag: 'Changan UNI-V', at: [.41, 0], sm: [.33, 1], lamps: [[9, 52], [91, 52]] },
  { id: 'gwagon', tag: 'G-Class Brabus', at: [-.29, 1], sm: [-.24, 2], lamps: [[16, 55], [84, 55]] },
  { id: 'blue', tag: 'Zeekr 9X Mansory', at: [.29, 1], sm: [0, 1], lamps: [[13, 46], [88, 46]] },
  { id: 'gold', tag: 'Zeekr 9X Mansory', at: [0, 1], sm: [.24, 2], lamps: [[11, 47], [88, 47]] },
];
$('#world').innerHTML = `<div class="rig">${HERO.map(h => {
  const c = byId(h.id), f = `${h.id}-front`;
  return `<div class="car"><button data-car="${h.id}" aria-label="${c.name}, ${c.colour}. See the car, price and details">
    <span class="shade"></span><img class="mirror" src="${url(f + '-sm')}" alt="">
    <img class="body" src="${url(f)}" srcset="${url(f + '-sm')} 720w, ${url(f)} 1500w" sizes="(max-width:820px) 45vw, 22vw" alt="" fetchpriority="high">
    ${h.lamps.map(([x, y]) => `<span class="lamp" style="left:${x}%;top:${y}%"></span>`).join('')}
    <span class="tag"><small>${h.tag}</small>${short(c.total)}</span></button></div>`;
}).join('')}</div>`;

// Every car is on screen from the start. Rows: [bottom edge as a share of height, car width, depth].
function placeHero() {
  const vw = innerWidth, vh = $('.hero .stick').clientHeight, sm = small(), P = 1100, oy = vh * .66;
  const U = sm ? vw : Math.min(vw, vh * 1.85), cap = vh * .135;
  const rows = sm ? [[.395, Math.min(vw * .3, cap), -420], [.582, Math.min(vw * .3, cap), -210], [.825, Math.min(vw * .42, cap * 1.45), 0]]
    : [[.488, U * .15, -450], [.85, U * .19, 0]];
  $$('.car').forEach((el, i) => {
    const [x, row] = sm ? HERO[i].sm : HERO[i].at, [y, w, z] = rows[row], k = (P - z) / P;
    const set = (n, v) => el.style.setProperty(n, v);
    set('--w', `${w * k}px`); set('--x', `${x * U * k}px`); set('--z', `${z}px`); set('--b', `${vh - (oy + (y * vh - oy) * k)}px`); set('--k', k);
  });
}
placeHero();

$('#drift').innerHTML = [
  ['univ-cabin', -46, -30], ['gold-studio', 40, 26], ['x9-lounge', 44, -34], ['jetour-cabin', -44, 32],
  ['uniz-cabin', 12, -40], ['blue-studio', -58, 2], ['univ-cabin-2', 58, 0], ['jetour-cabin', 4, 42],
].map(([f, x, y], i) => `<img src="${url(f)}" alt="" loading="lazy" data-x="${x}" data-y="${y}" data-i="${i}">`).join('');

$('#grid').innerHTML = CARS.map(c => {
  const f = `${c.id}-front`;
  return `<li data-id="${c.id}"><button data-car="${c.id}"><span class="pic"><img src="${url(f + '-sm')}" alt="${c.colour} ${c.name}" loading="lazy" width="720" height="570"><img class="mirror" src="${url(f + '-sm')}" alt="" loading="lazy" width="720" height="570"></span><strong>${c.name}</strong><em>${c.colour}, ${c.power.toLowerCase()}</em><b>${naira(c.total)}</b></button><a class="btn" href="${order(c)}" target="_blank" rel="noopener" aria-label="Order this now: ${c.colour} ${c.name}">Order this now</a></li>`;
}).join('');

$('#waNum').textContent = WHATSAPP_LABEL;
$('#endBtn').href = order(byId('uniz'));

/* ---------- smooth scroll ---------- */
let lenis;
if (!calm) {
  lenis = new Lenis({ lerp: .11, anchors: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const go = target => {
  const el = $(target); if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.4, force: true }); else el.scrollIntoView();
};

/* ---------- menu ---------- */
const menu = $('#menu'), navBtn = $('#navBtn');
const setMenu = on => {
  menu.classList.toggle('open', on); menu.inert = !on; navBtn.setAttribute('aria-expanded', on);
  $('main').inert = on; if (lenis) on ? lenis.stop() : lenis.start();
};
navBtn.onclick = () => setMenu(navBtn.getAttribute('aria-expanded') !== 'true');
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); navBtn.focus(); } });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a) { e.preventDefault(); setMenu(false); go(a.getAttribute('href')); if (a.classList.contains('skip')) $('#grid button').focus({ preventScroll: true }); return; }
  const b = e.target.closest('[data-car]');
  if (b) openCar(b.dataset.car);
});

/* ---------- scramble: letters settle left to right, one stays red ---------- */
const ABC = 'ABCDEFGHKLMNPRSTUVXYZabcdefghkmnprstuvxyz';
function scramble(el, text, ms = 750) {
  el._s?.kill(); el.setAttribute('aria-label', text);
  if (calm) { el.textContent = text; return; }
  const red = 1 + Math.floor(Math.random() * Math.max(1, text.length - 2)), o = { p: 0 }; let last = -1;
  el._s = gsap.to(o, {
    p: 1, duration: ms / 1000, ease: 'none', onUpdate() {
      const step = Math.floor(o.p * ms / 45); if (step === last && o.p < 1) return; last = step;
      const done = Math.floor(o.p * text.length);
      el.innerHTML = [...text].map((ch, i) => { const s = i < done || ch === ' ' ? ch : ABC[Math.random() * ABC.length | 0]; return i === red && o.p < 1 ? `<span class="r">${s}</span>` : s; }).join('');
    }, onComplete() { el.textContent = text; },
  });
}

/* ---------- car dialog ---------- */
const dlg = $('#car'); let current = 0;
const viewsOf = c => { const l = HERO.find(h => c.id.startsWith(h.id))?.lamps[1] ?? [85, 48], v = [...c.views], at = v.findIndex(x => /cabin|lounge/.test(x[0])); v.splice(at < 0 ? v.length : at, 0, [`${c.id}-front`, 'Close-up', `${l[0]}% ${l[1]}%`]); return v; };
const isRoom = f => /cabin|lounge/.test(f);
function showView(c, i) {
  const [f, label, zoom] = viewsOf(c)[i];
  $('#dPic').innerHTML = zoom ? `<div class="room zoom"><img src="${url(f)}" alt="${c.name}, close-up of the front" style="transform-origin:${zoom}"></div>` : isRoom(f)
    ? `<div class="room"><img src="${url(f)}" alt="${c.name}, ${label.toLowerCase()}"></div>`
    : `<div><img class="mirror" src="${url(f + '-sm')}" alt=""><img src="${url(f)}" alt="${c.colour} ${c.name}, ${label.toLowerCase()} view"></div>`;
  $$('#dViews button').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  if (!calm) gsap.fromTo('#dPic > div', { opacity: 0, scale: isRoom(f) ? 1.03 : .94, y: isRoom(f) ? 0 : 14 }, { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'power3.out' });
}
const split = c => [['Car', c.car], ['Shipping', c.ship], ['Clearing', c.clear]];
function fillCar(i) {
  current = (i + CARS.length) % CARS.length; const c = CARS[current];
  scramble($('#dName'), c.name, 600);
  $('#dLine').textContent = c.line; $('#dPrice').innerHTML = naira(c.total);
  $('#dSpec').innerHTML = [['Type', c.type], ['Colour', c.colour], ['Year', c.year], ['Mileage', c.km], ['Power', c.power], ['Seats', c.seats]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#dSplit').innerHTML = split(c).map(([a, b]) => `<div><dt>${a}</dt><dd>${naira(b)}</dd></div>`).join('');
  $('#dWa').href = order(c);
  $('#dViews').innerHTML = viewsOf(c).map(v => `<button type="button">${v[1]}</button>`).join('');
  $$('#dViews button').forEach((b, j) => { b.onclick = () => showView(c, j); });
  showView(c, 0);
}
function openCar(id) { fillCar(CARS.findIndex(c => c.id === id)); dlg.showModal(); dlg.scrollTop = 0; root.style.overflow = 'hidden'; lenis?.stop(); }
dlg.addEventListener('close', () => { root.style.overflow = ''; lenis?.start(); });
dlg.setAttribute('data-lenis-prevent', '');
$('#dClose').onclick = () => dlg.close();
$('#dPrev').onclick = () => { fillCar(current - 1); dlg.scrollTo({ top: 0 }); };
$('#dNext').onclick = () => { fillCar(current + 1); dlg.scrollTo({ top: 0 }); };
dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') fillCar(current + 1); if (e.key === 'ArrowLeft') fillCar(current - 1); });

/* ---------- price ---------- */
const sel = $('#billCar'); sel.innerHTML = CARS.map(c => `<option value="${c.id}">${c.name}, ${c.colour.toLowerCase()}</option>`).join('');
$('#bill').innerHTML = `<div class="meter" aria-hidden="true"><i></i><i></i><i></i></div>${['Car', 'Shipping', 'Clearing'].map(t => `<div><dt>${t}</dt><dd></dd></div>`).join('')}<div class="sum"><dt>You pay</dt><dd></dd></div>`;
const shown = { a: 0, b: 0, c: 0, t: 0 };
function bill(animate = true) {
  const c = byId(sel.value), dds = $$('#bill dd'); $('#billOpen').dataset.car = c.id; $('#billWa').href = order(c);
  $$('.meter i').forEach((el, i) => { el.style.flex = `${[c.car, c.ship, c.clear][i] / c.total * 100} 1 0`; });
  gsap.to(shown, { a: c.car, b: c.ship, c: c.clear, t: c.total, duration: animate && !calm ? .7 : 0, ease: 'power3.out', overwrite: true,
    onUpdate() { [shown.a, shown.b, shown.c, shown.t].forEach((v, i) => { dds[i].innerHTML = naira(Math.round(v / 1e4) * 1e4); }); },
    onComplete() { [c.car, c.ship, c.clear, c.total].forEach((v, i) => { dds[i].innerHTML = naira(v); }); } });
}
sel.onchange = () => bill(); sel.value = 'uniz'; bill(false);

/* ---------- budget: log scale so cheap cars are easy to pick out ---------- */
const bud = $('#budget'), LO = 20e6, HI = Math.ceil(Math.max(...CARS.map(c => c.total)) / 5e7) * 5e7;
let kind = 'All';
const kinds = ['All', ...KINDS];
$('#kinds').innerHTML = kinds.map(k => `<button type="button" aria-pressed="${k === 'All'}">${k} <span>${k === 'All' ? CARS.length : CARS.filter(c => c.kind === k).length}</span></button>`).join('');
$$('#kinds button').forEach((b, i) => {
  b.onclick = () => {
    kind = kinds[i];
    $$('#kinds button').forEach(x => x.setAttribute('aria-pressed', x === b));
    budget(); ScrollTrigger.refresh();
    if (!calm) gsap.fromTo($$('#grid li:not([hidden])'), { y: 18 }, { y: 0, duration: .45, stagger: .025, ease: 'power3.out', clearProps: 'transform' });
  };
});
$('#credits ul').innerHTML = CREDITS.map(c => `<li>${c.car}: <a href="${c.link}" target="_blank" rel="noopener">${c.by}</a>, ${c.licence}, edited</li>`).join('');
$('#credits').hidden = !CREDITS.length;
function budget() {
  const v = LO * (HI / LO) ** (bud.value / 100), r = v > 100e6 ? 5e6 : 1e6, max = Math.round(v / r) * r;
  bud.style.setProperty('--f', `${bud.value}%`); $('#budgetOut').innerHTML = short(max);
  bud.setAttribute('aria-valuetext', `${max / 1e6} million naira`);
  let n = 0; $$('#grid li').forEach(li => { const c = byId(li.dataset.id), ok = c.total <= max, inKind = kind === 'All' || c.kind === kind; li.hidden = !inKind; li.classList.toggle('out', !ok); n += ok && inKind; });
  $('#budgetN').textContent = n ? `${n} ${n === 1 ? 'car' : 'cars'} within your budget` : 'Nothing at this price yet. Ask us to find one.';
}
bud.oninput = budget; budget();

/* ---------- request ---------- */
const rq = () => { const car = $('#rCar').value.trim(), max = $('#rMax').value.trim(); $('#rSend').href = wa(`Hello Ifeanyi Autos, I want to order a car that is not in your garage.\n\nCar: ${car || 'I will describe it here'}${max ? `\nMy budget: ${max}` : ''}\n\nPlease find it and tell me the price.`); };
$('#req').oninput = rq; $('#req').onsubmit = e => { e.preventDefault(); $('#rSend').click(); }; rq();

/* ---------- map ---------- */
const map = $('#map');
map.innerHTML = `<canvas width="${W * 1.6}" height="${H * 1.6}"></canvas><svg viewBox="0 0 ${W} ${H}"><path d="${ROUTE}"/><path class="on" d="${ROUTE}"/><text x="1392" y="338">China</text><text x="262" y="432" text-anchor="end" dx="-40">Nigeria</text><circle class="ship-h" r="20"/><circle class="ship" r="7"/></svg>`;
{ const x = $('canvas', map).getContext('2d'); x.scale(1.6, 1.6);
  for (let i = 0; i < DOTS.length; i += 3) { const k = DOTS[i + 2]; x.fillStyle = k === 1 ? '#ff3a48' : k === 2 ? '#fff' : '#4b4b52'; x.beginPath(); x.arc(DOTS[i], DOTS[i + 1], k ? 4.2 : 3.2, 0, 7); x.fill(); } }
const line = $('.on', map), LEN = line.getTotalLength(), steps = $$('#steps li'); line.style.strokeDasharray = LEN;
function sail(p) {
  // buy + inspect happen in China, clear + deliver in Nigeria; the sea takes the middle
  const s = gsap.utils.clamp(0, 1, (p - .24) / .46), pt = line.getPointAtLength(LEN * s);
  line.style.strokeDashoffset = LEN * (1 - s);
  $$('circle', map).forEach(c => { c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); });
  const i = p < .13 ? 0 : p < .27 ? 1 : p < .7 ? 2 : p < .85 ? 3 : 4; steps.forEach((li, j) => { li.classList.toggle('on', i === j); if (small() && !calm) li.style.opacity = +(i === j); else li.style.opacity = ''; });
  // camera follows the ship
  const w = map.offsetWidth, h = map.offsetHeight, z = 1.55 - .5 * Math.sin(Math.PI * s), f = small() ? .5 : .56;
  const cx = innerWidth * f - map.offsetLeft, cy = innerHeight * .42 - map.offsetTop;
  map.style.transform = calm ? '' : `translate(${cx - pt.x / W * w * z}px,${cy - pt.y / H * h * z}px) scale(${z})`;
}

/* ---------- scroll scenes ---------- */
const scene = (trigger, vars = {}) => gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true, ...vars } });
function scenes() {
  sail(calm ? 1 : 0);
  if (calm) { gsap.set('.big.a', { display: 'none' }); gsap.set('.big.b', { clipPath: 'none', placeItems: 'start center', paddingTop: '12vh' }); gsap.set('#passCar', { left: '50%', x: '-50%', top: '60%' }); $$('.drift img').forEach((el, i) => gsap.set(el, { xPercent: -50, yPercent: -50, x: `${el.dataset.x * .8}vw`, y: `${el.dataset.y}vh`, scale: .6, opacity: .4 })); $$('.slab img').slice(1).forEach(i => i.remove()); return; }

  // hero: fly over the bonnet of the middle car and into the dark
  scene('.hero')
    .to('.hero-title', { opacity: 0, yPercent: -30, duration: .22 }, 0)
    .to('.hero-sub,.tag', { opacity: 0, duration: .1 }, 0)
    .to('.rig', { z: () => (small() ? 760 : 860), y: () => innerHeight * .1, ease: 'power1.in', duration: 1 }, 0)
    .fromTo('.hero .room-bg', { scale: 1 }, { scale: 1.9, ease: 'power1.in', duration: 1 }, 0)
    .to('.fade', { opacity: 1, duration: .24 }, .74);

  // photos fly past behind the statement
  const imgs = $$('.drift img'), t = scene('.say', { start: 'top 60%' });
  imgs.forEach(el => {
    const i = +el.dataset.i; gsap.set(el, { xPercent: -50, yPercent: -50, x: () => el.dataset.x / 72 * innerWidth, y: () => el.dataset.y / 62 * innerHeight, z: -2600, opacity: 0 });
    t.to(el, { z: 620, duration: .62, ease: 'power1.in' }, i * .054).to(el, { opacity: 1, duration: .12 }, i * .054 + .04).to(el, { opacity: 0, duration: .06 }, i * .054 + .54);
  });

  // why: slabs slide over each other
  const slabs = $$('.slab img'), arts = $$('.why-text article'), hs = $$('.why-text h2'), names = hs.map(h => h.textContent); let on = 0;
  gsap.set(slabs.slice(1), { yPercent: 101 }); gsap.set(arts.slice(1), { autoAlpha: 0 });
  const show = i => { if (i === on) return; on = i; arts.forEach((a, j) => gsap.to(a, { autoAlpha: +(i === j), duration: i === j ? .35 : .15, overwrite: true })); scramble(hs[i], names[i]); };
  scene('.why', { onUpdate: s => show(s.progress < .36 ? 0 : s.progress < .7 ? 1 : 2) })
    .to(slabs[0], { yPercent: -22, duration: .22 }, .24).to(slabs[1], { yPercent: 0, duration: .22 }, .24)
    .to(slabs[1], { yPercent: -22, duration: .22 }, .58).to(slabs[2], { yPercent: 0, duration: .22 }, .58).to({}, { duration: .2 }, .8)
    .fromTo('.glow', { rotate: -8, xPercent: -6 }, { rotate: 14, xPercent: 8, duration: 1 }, 0);

  // quote lights up word by word
  const words = new SplitText('#light', { type: 'words' }).words;
  gsap.fromTo(words, { opacity: .16 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '#light', start: 'top 78%', end: 'bottom 48%', scrub: true } });

  $$('[data-scramble]').forEach(h => { const txt = h.textContent; ScrollTrigger.create({ trigger: h, start: 'top 82%', onEnter: () => scramble(h, txt, 900) }); });
  $$('.rows img').forEach(im => gsap.fromTo(im, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: im.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));

  ScrollTrigger.create({ trigger: '.journey', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => sail(s.progress), onRefresh: s => sail(s.progress) });

  // the car wipes one message into the other
  const pc = $('#passCar'), wipe = { p: 0 };
  scene('.pass').to(wipe, { p: 1, duration: .7, onUpdate: draw }, .12).to({}, { duration: .18 }, .82);
  function draw() {
    const w = pc.offsetWidth, x = gsap.utils.interpolate(innerWidth + 60, -w - 60, wipe.p), cut = gsap.utils.clamp(0, 100, (x + w * .55) / innerWidth * 100);
    pc.style.transform = `translateX(${x}px)`; $('.big.a').style.clipPath = `inset(0 ${100 - cut}% 0 0)`; $('.big.b').style.clipPath = `inset(0 0 0 ${cut}%)`;
  }
  draw(); ScrollTrigger.addEventListener('refresh', draw);

  gsap.fromTo('.fog', { xPercent: -8 }, { xPercent: 8, ease: 'none', scrollTrigger: { trigger: '.garage', start: 'top bottom', end: 'bottom top', scrub: true } });

  // ending: tail lights come on
  gsap.timeline({ scrollTrigger: { trigger: '.end', start: 'top 45%' } })
    .from('.rear > img', { filter: 'brightness(.08)', duration: .9, ease: 'power2.out' }, .15)
    .fromTo('.tail', { opacity: 0 }, { keyframes: { opacity: [0, .9, .2, 1] }, duration: .7 }, 0)
    .from('.end h2 span', { yPercent: 40, opacity: 0, duration: .9, stagger: .12, ease: 'power3.out' }, .2);

  // statement headline: letters rise from a mask
  const st = new SplitText('.say h2 span', { type: 'words,chars', mask: 'words', wordsClass: 'w', aria: 'none' });
  gsap.from(st.chars, { yPercent: 110, duration: .8, stagger: .014, ease: 'power3.out', scrollTrigger: { trigger: '.say', start: 'top 35%' } });
}

/* ---------- opening: a short welcome, then the whole showroom is there at once ---------- */
async function opening() {
  const w = $('#welcome');
  const ready = Promise.race([Promise.all([...$$('.car .body, .hero .room-bg img')].map(i => i.decode().catch(() => {})).concat(document.fonts.ready)), new Promise(r => setTimeout(r, 4000))]);
  if (calm || scrollY > innerHeight * .5) { await ready; w.remove(); scenes(); return; }
  lenis.stop();
  const title = new SplitText('.hero-title span', { type: 'words,chars', mask: 'words', wordsClass: 'w', aria: 'none' }), bodies = $$('.car .body');
  gsap.set(title.chars, { yPercent: 115 });
  gsap.to('.welcome-bar i', { scaleX: 1, duration: .9, ease: 'power2.out' });
  await Promise.all([ready, new Promise(r => setTimeout(r, 1000))]);
  lenis.start(); scenes(); ScrollTrigger.refresh();
  gsap.timeline({ onComplete() { gsap.set(bodies, { clearProps: 'filter' }); } })
    .to(w, { opacity: 0, duration: .45, onComplete: () => w.remove() }, 0)
    .fromTo(bodies, { filter: 'brightness(.35)' }, { filter: 'brightness(1)', duration: .6, stagger: .05, ease: 'power2.out' }, .1)
    .fromTo('.lamp', { opacity: 1 }, { opacity: .3, duration: .9, stagger: .025, ease: 'power2.out' }, .15)
    .to(title.chars, { yPercent: 0, duration: .8, stagger: .018, ease: 'power3.out' }, .1);
}
opening();

let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastW && small()) return; lastW = innerWidth; placeHero(); ScrollTrigger.refresh(); });
