// Kottamba concept landing page. Contacts are Compass Digital's own (Harsha, 2026-12-13:
// use Compass Digital details on every landing page). Swap them for a client's before a real launch.
const CONFIG = {
  whatsapp: '94763651998',          // digits only, with country code
  whatsappLabel: '+94 76 365 1998', // how the number is shown
  email: 'info@compassdigital.space',
  phone: '+94 76 365 1998',
  address: 'Colombo, Sri Lanka',
  instagram: ''
};

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ---------- Header ---------- */
const header = document.querySelector('.site-header');
const onScrollHeader = () => header.classList.toggle('is-solid', scrollY > 40);
addEventListener('scroll', onScrollHeader, { passive: true });
onScrollHeader();

/* ---------- Contacts: empty values show a visible "to be added" state ---------- */
document.querySelectorAll('[data-config]').forEach((el) => {
  const value = CONFIG[el.dataset.config + 'Label'] || CONFIG[el.dataset.config];
  if (value) {
    el.textContent = value;
  } else {
    el.textContent = 'to be added';
    el.classList.add('is-empty');
  }
});

/* ---------- Plan form: builds a message the visitor sends themselves ---------- */
const form = document.getElementById('plan-form');
const statusEl = document.getElementById('form-status');
const dateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
const arrival = document.getElementById('arrival');
const today = new Date();
arrival.min = today.toISOString().slice(0, 10);

function setError(input, message) {
  const err = document.getElementById(input.id + '-error');
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', err.id);
    err.textContent = message;
    err.hidden = false;
  } else {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    err.hidden = true;
  }
}

function buildSummary(data) {
  const start = new Date(data.arrival + 'T12:00:00');
  const nights = Number(data.nights);
  const end = new Date(start);
  end.setDate(end.getDate() + nights);
  const children = Number(data.children) || 0;
  const lines = [
    'Hello Kottamba, I would like to plan a stay.',
    `Arriving: ${dateFmt.format(start)}`,
    `Leaving: ${dateFmt.format(end)} (${nights} ${nights === 1 ? 'night' : 'nights'})`,
    `Guests: ${data.adults} ${Number(data.adults) === 1 ? 'adult' : 'adults'}${children ? `, ${children} ${children === 1 ? 'child' : 'children'}` : ''}`,
    `Room: ${data.pavilion}`,
    `Name: ${data.name}`
  ];
  if (data.note.trim()) lines.push(`Note: ${data.note.trim()}`);
  return lines.join('\n');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const channel = event.submitter ? event.submitter.dataset.send : 'whatsapp';
  const data = Object.fromEntries(new FormData(form));
  const problems = [];

  if (!data.arrival) problems.push([arrival, 'Choose the day you arrive']);
  else setError(arrival, '');
  const nightsInput = document.getElementById('nights');
  const n = Number(data.nights);
  if (!Number.isInteger(n) || n < 1 || n > 30) problems.push([nightsInput, 'Enter between 1 and 30 nights']);
  else setError(nightsInput, '');
  const nameInput = document.getElementById('name');
  if (!data.name.trim()) problems.push([nameInput, 'Add the name we should reply to']);
  else setError(nameInput, '');

  if (problems.length) {
    problems.forEach(([input, msg]) => setError(input, msg));
    problems[0][0].focus();
    statusEl.textContent = 'A few details are missing.';
    return;
  }

  const text = buildSummary(data);
  let url;
  if (channel === 'email') {
    url = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Planning a stay at Kottamba')}&body=${encodeURIComponent(text)}`;
  } else {
    url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  }
  statusEl.textContent = channel === 'email'
    ? 'Your message is ready in your email app. Nothing is sent until you send it.'
    : 'Your message is ready in WhatsApp. Nothing is sent until you send it.';
  if (channel === 'email') location.href = url;
  else window.open(url, '_blank', 'noopener');
});

/* ---------- Scene: real photos you walk through, one opening at a time ---------- */
// Each photo has an opening the camera moves into: fx/fy is its centre (0 to 1 across the photo),
// kw/kh how much of the photo's width and height it fills. While you zoom into a photo's opening,
// the next photo grows inside that opening until it fills the screen, then the walk goes on from there.
const LAYERS = [
  { fx: 0.56, fy: 0.50, kw: 0.36, kh: 0.44 },   // gate: through the timber gateway
  { fx: 0.516, fy: 0.42, kw: 0.35, kh: 0.44 },  // hall: out through the far end
  { fx: 0.505, fy: 0.44, kw: 0.24, kh: 0.62 },  // room: through the middle glass door
  { fx: 0.74, fy: 0.80, kw: 0.30, kh: 0.30 },   // pool: down into the water
  { fx: 0.50, fy: 0.55 }                        // under: the end of the walk
];

const story = document.getElementById('story');
const stage = story.querySelector('.stage');
const scene = stage.querySelector('.scene');
const layerEls = [...scene.querySelectorAll('.layer')];
const routeItems = [...stage.querySelectorAll('.route li')];
const routeEl = stage.querySelector('.route');
const chapters = [...story.querySelectorAll('.chapter')];
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ramp = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));

layerEls.forEach((el, i) => {
  LAYERS[i].W = parseFloat(el.style.width);
  LAYERS[i].H = parseFloat(el.style.height);
});

let scrollStops = chapters.map((_, i) => i / (chapters.length - 1));
let vw = innerWidth, vh = innerHeight;

function measure() {
  vw = stage.clientWidth || innerWidth;
  vh = stage.clientHeight || innerHeight;
  const len = Math.max(1, story.offsetHeight - vh);
  scrollStops = chapters.map((ch, i) => (i === 0 ? 0 : clamp((ch.offsetTop + ch.offsetHeight / 2 - vh / 2) / len, 0, 1)));
}

// Scroll progress (0 to 1) to a position along the walk (0 = gate ... 4 = under)
function progressToStop(p) {
  for (let i = 0; i < scrollStops.length - 1; i++) {
    const a = scrollStops[i], b = scrollStops[i + 1];
    if (p <= b) return i + ease(clamp((p - a) / Math.max(b - a, 1e-4), 0, 1));
  }
  return scrollStops.length - 1;
}

const coverOf = (L) => Math.max(vw / L.W, vh / L.H);
// How far to zoom before the opening fills the screen
function zoomThrough(L) {
  const c = coverOf(L);
  return clamp(Math.max(vw / (L.kw * L.W * c), vh / (L.kh * L.H * c)), 1.6, 4.5);
}

// Where every photo sits at position s along the walk
function frameAt(s) {
  const last = LAYERS.length - 1;
  const i = Math.min(last, Math.floor(s));
  const t = i === last ? 0 : s - i;
  const L = LAYERS[i];
  const cx = vw / 2, cy = vh / 2;
  const c = coverOf(L);
  const Z = i === last ? 1 : zoomThrough(L);
  const z = Math.pow(Z, t);
  const w0 = L.W * c, h0 = L.H * c;
  // The opening starts wherever it falls in the centred photo and drifts to the middle of the screen
  const p0x = (vw - w0) / 2 + L.fx * w0, p0y = (vh - h0) / 2 + L.fy * h0;
  const k = ease(t);
  const ax = p0x + (cx - p0x) * k, ay = p0y + (cy - p0y) * k;
  const w = w0 * z, h = h0 * z;
  const tx = clamp(ax - L.fx * w, vw - w, 0);
  const ty = clamp(ay - L.fy * h, vh - h, 0);
  const out = [{ i, scale: c * z, tx, ty, opacity: 1, mask: 100 }];
  if (i < last && t > 0) {
    const N = LAYERS[i + 1];
    const r = z / Z;                          // the next photo grows with the opening
    const scale = coverOf(N) * r;
    const nw = N.W * scale, nh = N.H * scale;
    const fxs = tx + L.fx * w, fys = ty + L.fy * h;
    const t2 = t * t;
    const ncx = fxs + (cx - fxs) * t2, ncy = fys + (cy - fys) * t2;
    out.push({
      i: i + 1, scale, tx: ncx - nw / 2, ty: ncy - nh / 2,
      opacity: ramp(t, 0.28, 0.78),
      mask: 46 + 54 * ramp(t, 0.45, 1)       // soft edge that opens out to a full frame
    });
  }
  return out;
}

let current = 0, target = 0, raf = 0, lastRoute = -1;
function draw() {
  const shown = frameAt(current);
  const on = new Set(shown.map((f) => f.i));
  layerEls.forEach((el, i) => { if (!on.has(i)) el.style.visibility = 'hidden'; });
  shown.forEach((f) => {
    const el = layerEls[f.i];
    el.style.visibility = 'visible';
    el.style.zIndex = String(f.i + 1);
    el.style.opacity = f.opacity.toFixed(3);
    el.style.transform = `translate3d(${f.tx.toFixed(2)}px, ${f.ty.toFixed(2)}px, 0) scale(${f.scale.toFixed(5)})`;
    if (f.mask >= 99.9) {
      el.style.removeProperty('-webkit-mask-image');
      el.style.removeProperty('mask-image');
    } else {
      const m = `radial-gradient(farthest-corner at 50% 50%, #000 ${(f.mask * 0.62).toFixed(1)}%, transparent ${f.mask.toFixed(1)}%)`;
      el.style.webkitMaskImage = m;
      el.style.maskImage = m;
    }
  });
  const step = clamp(Math.round(current), 0, routeItems.length - 1);
  if (step !== lastRoute) {
    lastRoute = step;
    routeItems.forEach((li, i) => li.classList.toggle('is-on', i === step));
  }
  // Keep the route clear of the chapter's panel: on chapters whose panel sits left, it moves right
  const near = chapters[step];
  routeEl.classList.toggle('is-right', !!near && near.classList.contains('chapter-left'));
}
function tick() {
  current += (target - current) * 0.12;
  if (Math.abs(target - current) < 0.0005) current = target;
  draw();
  raf = current === target ? 0 : requestAnimationFrame(tick);
}
function onScroll() {
  const len = Math.max(1, story.offsetHeight - vh);
  const p = clamp(-story.getBoundingClientRect().top / len, 0, 1);
  target = progressToStop(p);
  if (reduceMotion) { current = target; draw(); return; }
  if (!raf) raf = requestAnimationFrame(tick);
}

measure();
onScroll();
current = target;
draw();
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { measure(); onScroll(); current = target; draw(); });
addEventListener('load', () => { measure(); onScroll(); });

/* Depth: the scene leans a little toward the pointer, like looking through a real doorway */
if (!reduceMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let lx = 0, ly = 0, px = 0, py = 0, tiltRaf = 0;
  const lean = () => {
    px += (lx - px) * 0.08; py += (ly - py) * 0.08;
    scene.style.transform = `perspective(1400px) rotateY(${(px * 2.2).toFixed(3)}deg) rotateX(${(-py * 1.6).toFixed(3)}deg) scale(1.045)`;
    tiltRaf = Math.abs(lx - px) + Math.abs(ly - py) > 0.001 ? requestAnimationFrame(lean) : 0;
  };
  addEventListener('pointermove', (e) => {
    lx = e.clientX / innerWidth - 0.5;
    ly = e.clientY / innerHeight - 0.5;
    if (!tiltRaf) tiltRaf = requestAnimationFrame(lean);
  }, { passive: true });
}

/* Chapter entrances */
function whenGsap() {
  return new Promise((resolve) => {
    if (window.gsap && window.ScrollTrigger) return resolve();
    addEventListener('DOMContentLoaded', () => resolve(), { once: true });
  });
}
whenGsap().then(() => {
  const gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger || reduceMotion) return;
  gsap.registerPlugin(window.ScrollTrigger);
  gsap.from('.hero-copy > *', { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.1 });
  chapters.slice(1).forEach((ch) => {
    gsap.from(ch.querySelector('.panel'), {
      y: 48, opacity: 0, duration: 0.9, ease: 'power3.out',
      scrollTrigger: { trigger: ch, start: 'top 70%', toggleActions: 'play none none reverse' }
    });
  });
});

window.__kottamba = { frameAt, progressToStop, zoomThrough, LAYERS, get current() { return current; } };
