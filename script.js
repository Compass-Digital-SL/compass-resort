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
    `Pavilion: ${data.pavilion}`,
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

/* ---------- Sun dial (signature) ---------- */
const dialEl = document.querySelector('.dial');
const dialSun = document.querySelector('.dial-sun');
const dialClock = document.querySelector('.dial-clock');
const dialLabel = document.querySelector('.dial-label');
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
const DAY_START = 370;   // 06:10
const DAY_END = 1120;    // 18:40
const LABELS = [[0, 'first light'], [0.18, 'morning'], [0.42, 'midday'], [0.66, 'afternoon'], [0.9, 'dusk']];
let lastMinute = -1;
function updateDial(u) {
  const angle = Math.PI * (1 - u);
  dialSun.setAttribute('cx', (60 + 52 * Math.cos(angle)).toFixed(2));
  dialSun.setAttribute('cy', (58 - 52 * Math.sin(angle)).toFixed(2));
  const minutes = Math.round(DAY_START + (DAY_END - DAY_START) * u);
  if (minutes !== lastMinute) {
    lastMinute = minutes;
    const d = new Date(2026, 0, 1, Math.floor(minutes / 60), minutes % 60);
    dialClock.textContent = timeFmt.format(d);
    let label = LABELS[0][1];
    for (const [at, name] of LABELS) if (u >= at) label = name;
    dialLabel.textContent = label;
  }
}

/* ---------- Scene: one 3D-rendered still of the cove that zooms as you scroll ---------- */
// Each chapter frames one part of the image. fx/fy: the spot in the image (0 to 1),
// z: zoom over a full cover fit, sx/sy: where that spot lands on screen (0 to 1).
const STOPS = {
  wide: [
    { fx: 0.50, fy: 0.50, z: 1.00, sx: 0.50, sy: 0.50 },   // hero: the whole cove
    { fx: 0.41, fy: 0.58, z: 1.85, sx: 0.34, sy: 0.55 },   // arrival: the sand and the foot of the steps
    { fx: 0.64, fy: 0.47, z: 2.25, sx: 0.68, sy: 0.52 },   // pool terrace
    { fx: 0.52, fy: 0.30, z: 1.85, sx: 0.34, sy: 0.42 },   // pavilions near the top of the rock
    { fx: 0.46, fy: 0.52, z: 1.12, sx: 0.55, sy: 0.50 }    // dusk: back out over the bay
  ],
  narrow: [
    { fx: 0.56, fy: 0.46, z: 1.00, sx: 0.50, sy: 0.62 },
    { fx: 0.42, fy: 0.60, z: 1.45, sx: 0.50, sy: 0.34 },
    { fx: 0.64, fy: 0.47, z: 1.70, sx: 0.50, sy: 0.32 },
    { fx: 0.52, fy: 0.29, z: 1.45, sx: 0.50, sy: 0.34 },
    { fx: 0.50, fy: 0.52, z: 1.05, sx: 0.50, sy: 0.40 }
  ]
};
const IMG_W = 4000, IMG_H = 2500;

const story = document.getElementById('story');
const stage = story.querySelector('.stage');
const frame = stage.querySelector('.scene-frame');
const tintMorning = stage.querySelector('.tint-morning');
const tintDusk = stage.querySelector('.tint-dusk');
const chapters = [...story.querySelectorAll('.chapter')];
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let scrollStops = chapters.map((_, i) => i / (chapters.length - 1));
let vw = innerWidth, vh = innerHeight;

function measure() {
  vw = stage.clientWidth || innerWidth;
  vh = stage.clientHeight || innerHeight;
  const len = Math.max(1, story.offsetHeight - vh);
  scrollStops = chapters.map((ch, i) => (i === 0 ? 0 : clamp((ch.offsetTop + ch.offsetHeight / 2 - vh / 2) / len, 0, 1)));
}

// Scroll progress (0 to 1) to a position along the stops (0 to number of stops - 1)
function progressToStop(p) {
  for (let i = 0; i < scrollStops.length - 1; i++) {
    const a = scrollStops[i], b = scrollStops[i + 1];
    if (p <= b) return i + ease(clamp((p - a) / Math.max(b - a, 1e-4), 0, 1));
  }
  return scrollStops.length - 1;
}

function frameAt(s) {
  const list = vw < 768 ? STOPS.narrow : STOPS.wide;
  const i = Math.min(list.length - 2, Math.floor(s));
  const t = s - i;
  const a = list[i], b = list[i + 1];
  const mix = (k) => a[k] + (b[k] - a[k]) * t;
  // Zoom moves on a log scale so it feels even going in and out
  const z = Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * t);
  const cover = Math.max(vw / IMG_W, vh / IMG_H);
  const scale = cover * z;
  const w = IMG_W * scale, h = IMG_H * scale;
  const tx = clamp(mix('sx') * vw - mix('fx') * w, vw - w, 0);
  const ty = clamp(mix('sy') * vh - mix('fy') * h, vh - h, 0);
  return { scale, tx, ty };
}

let current = 0, target = 0, raf = 0;
function draw() {
  const { scale, tx, ty } = frameAt(current);
  frame.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(5)})`;
  const u = current / (chapters.length - 1);   // the day, 0 = first light, 1 = dusk
  tintMorning.style.opacity = (1 - clamp(u / 0.4, 0, 1)).toFixed(3);
  tintDusk.style.opacity = clamp((u - 0.6) / 0.4, 0, 1).toFixed(3);
  updateDial(u);
  // Keep the dial clear of the chapter's panel: on chapters whose panel sits left, it moves right
  const near = chapters[Math.round(current)];
  dialEl.classList.toggle('is-right', !!near && near.classList.contains('chapter-left'));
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

window.__kottamba = { frameAt, progressToStop, get current() { return current; } };
