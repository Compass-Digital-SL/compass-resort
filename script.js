// Rathgala concept landing page. Fill CONFIG before a real launch (see PROJECT-HANDOVER.md).
const CONFIG = {
  whatsapp: '',   // digits only, with country code
  email: '',
  phone: '',
  address: '',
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
  const value = CONFIG[el.dataset.config];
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
    'Hello Rathgala, I would like to plan a stay.',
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
    url = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Planning a stay at Rathgala')}&body=${encodeURIComponent(text)}`;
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

/* ---------- 3D scene ---------- */
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}
const isSmall = innerWidth < 768;
const lowPower = (navigator.hardwareConcurrency || 8) <= 4 && isSmall;

function useStill() {
  root.classList.add('no-3d');
}

function whenGsap() {
  return new Promise((resolve) => {
    if (window.gsap && window.ScrollTrigger) return resolve();
    addEventListener('DOMContentLoaded', () => resolve(), { once: true });
  });
}

if (reduceMotion || lowPower || !webglAvailable()) {
  useStill();
} else {
  import('three').then((THREE) => whenGsap().then(() => startScene(THREE))).catch(() => useStill());
}

function startScene(THREE) {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return useStill();
  gsap.registerPlugin(ScrollTrigger);

  const canvas = document.getElementById('scene');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isSmall, powerPreference: 'high-performance' });
  } catch (e) {
    return useStill();
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !isSmall;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(isSmall ? 58 : 46, 1, 0.5, 1600);
  scene.fog = new THREE.Fog(0xF3D2B5, 140, 620);

  /* Seeded randomness so the headland looks the same on every visit */
  let seed = 20261213;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const hash = (x, z) => {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z);
    const xf = x - xi, zf = z - zi;
    const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
    const u = smooth(xf), v = smooth(zf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, z) => noise(x, z) * 0.6 + noise(x * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3) * 0.12;
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const gauss = (x, w) => Math.exp(-(x / w) * (x / w));

  /* Terrain: the sea lies toward +z. The headland juts out at x = 45, the cove bay sits at x = -5. */
  const shoreZ = (x) => 8 + 46 * gauss(x - 45, 24) - 20 * gauss(x + 8, 26) + 18 * gauss(x + 82, 13) + (fbm(x * 0.05, 3.1) - 0.5) * 6;
  const TERRACE = 4.6;
  const POOL = { x: 52, z: 24, level: TERRACE * 3 };
  function heightAt(x, z) {
    const d = shoreZ(x) - z;                       // distance inland from the waterline
    if (d < 0) return Math.max(-14, -1.2 + d * 0.22);
    const beach = 1.3 * sstep(0, 9, d) + (fbm(x * 0.2, z * 0.2) - 0.5) * 0.25;
    const lat = Math.abs(x - 47);
    const headMass = 36 * Math.min(1, d / 58) * Math.pow(Math.max(0, 1 - lat / 46), 0.6) * (0.96 + 0.08 * fbm(x * 0.06, z * 0.06));
    const level = headMass / TERRACE;
    let terraced = (Math.floor(level) + sstep(0.84, 1.0, level - Math.floor(level))) * TERRACE;
    // The pool terrace is cut into the rock as one wide, level pad
    const pr = Math.hypot(x - POOL.x, z - POOL.z);
    if (terraced > 2) terraced += (POOL.level - terraced) * (1 - sstep(8, 11, pr));
    const westRock = 16 * gauss(x + 82, 15) * sstep(-1, 10, d) * (0.8 + 0.4 * fbm(x * 0.1, z * 0.1));
    const hills = (14 + 22 * fbm(x * 0.018 + 4, z * 0.018 + 9)) * sstep(14, 70, d);
    return Math.max(beach, terraced, westRock, hills);
  }

  const SEG = isSmall ? 170 : 260;
  const terrainGeo = new THREE.PlaneGeometry(720, 480, SEG, SEG).rotateX(-Math.PI / 2).toNonIndexed();
  terrainGeo.translate(0, 0, -90);
  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
  terrainGeo.computeVertexNormals();

  // Per-face colour from height, slope and noise: sand, laterite, terrace grass, hill green, sea bed.
  const C = (h) => new THREE.Color(h);
  const pal = {
    seabed: C('#C9B08A'), wetSand: C('#D7BE97'), sand: C('#EBD7B4'),
    laterite: C('#A8492D'), lateriteLight: C('#C2643E'), terraceGrass: C('#8C9455'),
    hill: C('#5B6B3A'), hillDark: C('#46552F'), rockPale: C('#B88A68')
  };
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  const nA = new THREE.Vector3(), nB = new THREE.Vector3(), nC = new THREE.Vector3();
  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), pC = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    pA.fromBufferAttribute(pos, i); pB.fromBufferAttribute(pos, i + 1); pC.fromBufferAttribute(pos, i + 2);
    nA.subVectors(pC, pB); nB.subVectors(pA, pB); nA.cross(nB).normalize();
    const cx = (pA.x + pB.x + pC.x) / 3, cy = (pA.y + pB.y + pC.y) / 3, cz = (pA.z + pB.z + pC.z) / 3;
    const flat = nA.y;
    const n = fbm(cx * 0.12, cz * 0.12);
    const d = shoreZ(cx) - cz;
    if (cy < -0.6) tmp.copy(pal.seabed).lerp(pal.wetSand, sstep(-6, -0.6, cy));
    else if (cy < 1.8 && d < 12) tmp.copy(pal.wetSand).lerp(pal.sand, sstep(0, 1.4, cy));
    else if (flat < 0.8) tmp.copy(pal.laterite).lerp(pal.lateriteLight, n);
    else if (cy > 3 && gauss(cx - 47, 24) > 0.25 && cy < 40) tmp.copy(pal.terraceGrass).lerp(pal.rockPale, n * 0.45);
    else if (cy > 4) tmp.copy(pal.hill).lerp(pal.hillDark, n);
    else tmp.copy(pal.sand).lerp(pal.rockPale, n * 0.5);
    for (let k = 0; k < 3; k++) { colors[(i + k) * 3] = tmp.r; colors[(i + k) * 3 + 1] = tmp.g; colors[(i + k) * 3 + 2] = tmp.b; }
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const terrain = new THREE.Mesh(terrainGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  /* Sky dome with the sun */
  const skyUniforms = {
    uZenith: { value: new THREE.Color('#C9CFD2') },
    uHorizon: { value: new THREE.Color('#F3D2B5') },
    uSunDir: { value: new THREE.Vector3(1, 0.1, -0.2).normalize() },
    uSunColor: { value: new THREE.Color('#FFC38A') }
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform vec3 uSunColor; varying vec3 vDir;
        void main(){
          float h = clamp(vDir.y, -0.2, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.7, h), 0.8));
          float s = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
          col += uSunColor * (pow(s, 12.0) * 0.35 + pow(s, 900.0) * 1.6);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
  );
  sky.renderOrder = -1;
  scene.add(sky);

  /* Sea: a gently moving surface with fresnel and sun glint */
  const waterUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color('#5E8C8A') },
    uShallow: { value: new THREE.Color('#9CC2B4') },
    uSky: { value: new THREE.Color('#F3D2B5') },
    uSunDir: skyUniforms.uSunDir,
    uSunColor: skyUniforms.uSunColor,
    uFogColor: { value: new THREE.Color('#F3D2B5') },
    uFogNear: { value: 140 }, uFogFar: { value: 620 }
  };
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1000, isSmall ? 80 : 140, isSmall ? 60 : 100).rotateX(-Math.PI / 2).translate(0, 0, 300),
    new THREE.ShaderMaterial({
      transparent: true, uniforms: waterUniforms,
      vertexShader: `uniform float uTime; varying vec3 vWorld; varying vec3 vNormal2;
        void main(){
          vec3 p = position;
          float w1 = sin(p.x * 0.11 + uTime * 0.9) * 0.18;
          float w2 = sin(p.z * 0.17 - uTime * 1.2 + p.x * 0.05) * 0.14;
          p.y += w1 + w2;
          float dx = cos(p.x * 0.11 + uTime * 0.9) * 0.11 * 0.18 + cos(p.z * 0.17 - uTime * 1.2 + p.x * 0.05) * 0.05 * 0.14;
          float dz = cos(p.z * 0.17 - uTime * 1.2 + p.x * 0.05) * 0.17 * 0.14;
          vNormal2 = normalize(vec3(-dx * 3.0, 1.0, -dz * 3.0));
          vec4 world = modelMatrix * vec4(p, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uSunDir; uniform vec3 uSunColor;
        uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar; uniform float uTime;
        varying vec3 vWorld; varying vec3 vNormal2;
        void main(){
          vec3 v = normalize(cameraPosition - vWorld);
          vec3 n = normalize(vNormal2 + vec3(sin(vWorld.x * 0.9 + uTime * 1.7), 0.0, cos(vWorld.z * 1.1 - uTime * 1.3)) * 0.035);
          float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          float shore = smoothstep(150.0, 30.0, vWorld.z);
          vec3 base = mix(uDeep, uShallow, shore * 0.6);
          vec3 col = mix(base, uSky, 0.25 + fres * 0.6);
          vec3 r = reflect(-normalize(uSunDir), n);
          col += uSunColor * pow(max(dot(r, v), 0.0), 140.0) * 1.4;
          float alpha = mix(0.72, 0.96, clamp(fres + (1.0 - shore) * 0.4, 0.0, 1.0));
          float dist = length(cameraPosition - vWorld);
          col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, dist));
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
  );
  scene.add(water);

  /* Light */
  const hemi = new THREE.HemisphereLight(0xF6E4CF, 0x8A6A4E, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xFFC38A, 2.2);
  sun.castShadow = !isSmall;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 600 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  sun.target.position.set(30, 0, 10);

  /* Find flat terrace spots on the headland for pavilions, pool and trees */
  const slopeAt = (x, z) => {
    const e = 1.2;
    return Math.abs(heightAt(x + e, z) - heightAt(x - e, z)) + Math.abs(heightAt(x, z + e) - heightAt(x, z - e));
  };
  const flatAround = (x, z, h, r) => {
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      if (Math.abs(heightAt(x + Math.cos(ang) * r, z + Math.sin(ang) * r) - h) > 0.35) return false;
    }
    return true;
  };
  const byLevel = new Map();
  for (let x = 4; x <= 92; x += 1.5) {
    for (let z = -40; z <= 60; z += 1.5) {
      const h = heightAt(x, z);
      if (h > 3.5 && h < 40 && flatAround(x, z, h, 2.1)) {
        const k = Math.round(h / TERRACE);
        if (!byLevel.has(k)) byLevel.set(k, []);
        byLevel.get(k).push(new THREE.Vector3(x, h, z));
      }
    }
  }
  const taken = [];
  const free = (p, r) => taken.every((q) => Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) > r);

  // Pool on its own pad, cut into the middle terrace
  const poolSpot = new THREE.Vector3(POOL.x, POOL.level, POOL.z);
  const headCenter = new THREE.Vector2(47, 14);
  const faceOut = (p) => Math.atan2(p.x - headCenter.x, p.z - headCenter.y);
  const poolGroup = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#E8D8C2', roughness: 0.9 }));
  const pool = new THREE.Mesh(new THREE.BoxGeometry(15, 0.2, 4.6), new THREE.MeshStandardMaterial({ color: '#86B6A6', roughness: 0.08, metalness: 0.1 }));
  deck.position.y = 0.15; pool.position.y = 0.45;
  deck.receiveShadow = true;
  poolGroup.add(deck, pool);
  poolGroup.position.copy(poolSpot);
  poolGroup.rotation.y = faceOut(poolSpot) + Math.PI / 2;
  scene.add(poolGroup);
  taken.push(poolSpot.clone(), new THREE.Vector3(POOL.x + 6, POOL.level, POOL.z), new THREE.Vector3(POOL.x - 6, POOL.level, POOL.z));

  // Pavilions: lime-washed walls, clay-tile hipped roofs, a dark verandah opening
  // Two or three per terrace level, seaward first, so they step down the rock
  const pavilionSpots = [];
  [...byLevel.keys()].sort((a, b) => a - b).forEach((k) => {
    const list = byLevel.get(k).sort((a, b) => b.z - a.z);
    let n = 0;
    for (const p of list) {
      if (n >= (k >= 7 ? 3 : 2)) break;
      if (free(p, 10)) { pavilionSpots.push(p); taken.push(p.clone()); n++; }
    }
  });
  const wallGeo = new THREE.BoxGeometry(5.2, 2.6, 4.2).translate(0, 1.3, 0);
  const roofGeo = new THREE.ConeGeometry(4.6, 2.2, 4, 1).rotateY(Math.PI / 4).scale(1.18, 1, 0.98).translate(0, 3.7, 0);
  const porchGeo = new THREE.BoxGeometry(3.4, 1.7, 0.2).translate(0, 0.95, 2.12);
  const wallMat = new THREE.MeshStandardMaterial({ color: '#F4EDE2', roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#B4432B', roughness: 0.7, flatShading: true });
  const porchMat = new THREE.MeshStandardMaterial({ color: '#4A3428', roughness: 1 });
  const walls = new THREE.InstancedMesh(wallGeo, wallMat, pavilionSpots.length);
  const roofs = new THREE.InstancedMesh(roofGeo, roofMat, pavilionSpots.length);
  const porches = new THREE.InstancedMesh(porchGeo, porchMat, pavilionSpots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  pavilionSpots.forEach((p, i) => {
    q.setFromAxisAngle(up, faceOut(p));
    const big = p.y > 26 ? 1.35 : 1;           // the headland house at the top is larger
    s3.set(big, 1, big);
    m4.compose(new THREE.Vector3(p.x, p.y - 0.1, p.z), q, s3);
    walls.setMatrixAt(i, m4); roofs.setMatrixAt(i, m4); porches.setMatrixAt(i, m4);
  });
  [walls, roofs].forEach((m) => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
  scene.add(porches);

  // Arrival steps from the sand up the west flank of the headland
  const stepPts = [];
  for (let i = 0; i <= 34; i++) {
    const t = i / 34;
    const x = 22 + t * 16 + Math.sin(t * 6) * 2;
    const z = shoreZ(22) - 3 - t * 22;
    stepPts.push(new THREE.Vector3(x, heightAt(x, z), z));
  }
  const steps = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.45, 1.3), new THREE.MeshStandardMaterial({ color: '#D58A5E', roughness: 0.9 }), stepPts.length);
  stepPts.forEach((p, i) => {
    const next = stepPts[Math.min(i + 1, stepPts.length - 1)];
    q.setFromAxisAngle(up, Math.atan2(next.x - p.x, next.z - p.z));
    m4.compose(new THREE.Vector3(p.x, p.y + 0.15, p.z), q, s3.set(1, 1, 1));
    steps.setMatrixAt(i, m4);
  });
  steps.receiveShadow = true;
  scene.add(steps);

  // Palms along the beach and on the terraces, round trees on the hills
  const palmSpots = [];
  for (let i = 0; i < 900 && palmSpots.length < (isSmall ? 70 : 120); i++) {
    const x = -110 + rand() * 210;
    const z = shoreZ(x) - 6 - rand() * 26;
    const h = heightAt(x, z);
    const p = new THREE.Vector3(x, h, z);
    if (h > 0.9 && slopeAt(x, z) < 1.6 && free(p, 4.5)) palmSpots.push(p);
  }
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 8, 5).translate(0, 4, 0);
  const crownGeo = new THREE.ConeGeometry(3.2, 1.3, 7).rotateX(Math.PI).translate(0, 8.2, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: '#7A6150', roughness: 1 }), palmSpots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: '#4E6B33', roughness: 0.9, flatShading: true }), palmSpots.length);
  const e = new THREE.Euler();
  palmSpots.forEach((p, i) => {
    e.set((rand() - 0.5) * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.35);
    q.setFromEuler(e);
    const sc = 0.8 + rand() * 0.5;
    m4.compose(p, q, s3.set(sc, sc, sc));
    trunks.setMatrixAt(i, m4); crowns.setMatrixAt(i, m4);
  });
  [trunks, crowns].forEach((m) => { m.castShadow = true; scene.add(m); });

  const treeSpots = [];
  for (let i = 0; i < 2500 && treeSpots.length < (isSmall ? 160 : 320); i++) {
    const x = -200 + rand() * 360;
    const z = -230 + rand() * 230;
    const h = heightAt(x, z);
    const insideResort = Math.abs(x - 47) < 30 && z > -20;
    if (h > 6 && !insideResort && slopeAt(x, z) < 3) treeSpots.push(new THREE.Vector3(x, h, z));
  }
  const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(3, 0), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, flatShading: true }), treeSpots.length);
  const treeColor = new THREE.Color();
  treeSpots.forEach((p, i) => {
    const sc = 1 + rand() * 1.4;
    q.setFromEuler(e.set(rand(), rand(), rand()));
    m4.compose(new THREE.Vector3(p.x, p.y + 1.6 * sc, p.z), q, s3.set(sc, sc * 0.85, sc));
    trees.setMatrixAt(i, m4);
    trees.setColorAt(i, treeColor.set('#5C7038').lerp(new THREE.Color('#3F5129'), rand()));
  });
  trees.castShadow = true;
  scene.add(trees);

  // Outrigger fishing boats in the bay
  const boats = [];
  const hullMat = new THREE.MeshStandardMaterial({ color: '#EFE7DA', roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#B4432B', roughness: 0.8 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6E5443', roughness: 1 });
  [[-12, 34, 0.4], [6, 52, -0.6], [-34, 70, 1.1]].forEach(([x, z, r]) => {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 6.2), hullMat);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.16, 6.24), trimMat);
    trim.position.y = 0.3;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.6, 6).rotateX(Math.PI / 2), woodMat);
    log.position.set(2.6, -0.1, 0);
    const boom1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.12), woodMat);
    const boom2 = boom1.clone();
    boom1.position.set(1.4, 0.3, 1.2); boom2.position.set(1.4, 0.3, -1.2);
    g.add(hull, trim, log, boom1, boom2);
    g.position.set(x, 0.2, z);
    g.rotation.y = r;
    hull.castShadow = true;
    scene.add(g);
    boats.push(g);
  });

  /* Camera flight: one path through the scene, one stop per chapter */
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const camPath = new THREE.CatmullRomCurve3([
    P(-34, 24, 128),   // hero: offshore at first light
    P(-6, 9, 64),      // arrival: low over the bay, facing the steps
    P(poolSpot.x - 34, poolSpot.y + 12, poolSpot.z + 26),  // pool terrace
    P(96, 40, 58),     // pavilions from the east
    P(92, 54, -30),    // dusk: on the top terrace edge, looking west over the bay
  ], false, 'centripetal');
  const lookPath = new THREE.CatmullRomCurve3([
    P(10, 14, 4),
    P(30, 10, 8),
    P(poolSpot.x, poolSpot.y, poolSpot.z),
    P(42, 14, 12),
    P(-40, 6, 90),
  ], false, 'centripetal');
  if (isSmall) {
    // Pull back on phones so the headland fits a tall screen
    camPath.points.forEach((p) => p.add(new THREE.Vector3(0, 8, 18)));
  }

  /* Time of day: dawn, midday, dusk */
  const keys = [
    { zenith: '#C9CFD2', horizon: '#F3D2B5', sun: '#FFC38A', sunI: 1.9, hemi: 0.85, deep: '#6A8F8B', dir: [1, 0.08, -0.25] },
    { zenith: '#A9C4D0', horizon: '#F1E7D9', sun: '#FFF3E0', sunI: 2.8, hemi: 1.05, deep: '#4F8784', dir: [0.25, 1, 0.35] },
    { zenith: '#9D93A8', horizon: '#F4A57F', sun: '#FF8F5A', sunI: 1.6, hemi: 0.7, deep: '#6C7C86', dir: [-1, 0.06, 0.8] }
  ].map((k) => ({ ...k, zenith: C(k.zenith), horizon: C(k.horizon), sun: C(k.sun), deep: C(k.deep), dir: new THREE.Vector3(...k.dir).normalize() }));
  const cA = new THREE.Color(), dirTmp = new THREE.Vector3();
  function setTimeOfDay(u) {
    const seg = u < 0.5 ? 0 : 1;
    const t = u < 0.5 ? u / 0.5 : (u - 0.5) / 0.5;
    const a = keys[seg], b = keys[seg + 1];
    skyUniforms.uZenith.value.lerpColors(a.zenith, b.zenith, t);
    skyUniforms.uHorizon.value.lerpColors(a.horizon, b.horizon, t);
    skyUniforms.uSunColor.value.lerpColors(a.sun, b.sun, t);
    dirTmp.lerpVectors(a.dir, b.dir, t).normalize();
    skyUniforms.uSunDir.value.copy(dirTmp);
    scene.fog.color.copy(skyUniforms.uHorizon.value);
    waterUniforms.uFogColor.value.copy(scene.fog.color);
    waterUniforms.uSky.value.copy(cA.lerpColors(skyUniforms.uHorizon.value, skyUniforms.uZenith.value, 0.4));
    waterUniforms.uDeep.value.lerpColors(a.deep, b.deep, t);
    sun.color.copy(skyUniforms.uSunColor.value);
    sun.intensity = a.sunI + (b.sunI - a.sunI) * t;
    hemi.intensity = a.hemi + (b.hemi - a.hemi) * t;
    sun.position.copy(dirTmp).multiplyScalar(260).add(sun.target.position);
  }

  /* Scroll mapping: each chapter's middle maps to its stop on the path */
  const story = document.getElementById('story');
  const chapters = [...story.querySelectorAll('.chapter')];
  let stops = chapters.map((_, i) => i / (chapters.length - 1));
  let scrollStops = stops.slice();
  function measure() {
    const len = story.offsetHeight - innerHeight;
    scrollStops = chapters.map((ch, i) => {
      if (i === 0) return 0;
      const mid = ch.offsetTop + ch.offsetHeight / 2 - innerHeight / 2;
      return Math.min(1, Math.max(0, mid / len));
    });
    scrollStops[scrollStops.length - 1] = Math.min(scrollStops[scrollStops.length - 1], 1);
  }
  function progressToU(p) {
    for (let i = 0; i < scrollStops.length - 1; i++) {
      const a = scrollStops[i], b = scrollStops[i + 1];
      if (p <= b) return stops[i] + (stops[i + 1] - stops[i]) * Math.min(1, Math.max(0, (p - a) / Math.max(b - a, 1e-4)));
    }
    return 1;
  }

  const state = { p: 0, u: 0 };
  const camPos = new THREE.Vector3(), look = new THREE.Vector3();
  let water_t = 0, seaPaused = false, onScreen = true, last = performance.now();

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    measure();
  }

  function render() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const target = progressToU(state.p);
    state.u += (target - state.u) * Math.min(1, dt * 4);
    const u = Math.min(1, Math.max(0, state.u));
    camPath.getPointAt(u, camPos);
    lookPath.getPointAt(u, look);
    camera.position.copy(camPos);
    camera.lookAt(look);
    setTimeOfDay(u);
    updateDial(u);
    if (!seaPaused) {
      water_t += dt;
      waterUniforms.uTime.value = water_t;
      boats.forEach((b, i) => { b.position.y = 0.2 + Math.sin(water_t * 1.3 + i * 2) * 0.12; b.rotation.z = Math.sin(water_t * 1.1 + i) * 0.04; });
    }
    renderer.render(scene, camera);
  }

  resize();
  let lastWidth = innerWidth;
  addEventListener('resize', () => {
    resize();
    if (innerWidth !== lastWidth) { lastWidth = innerWidth; ScrollTrigger.refresh(); }
  });

  ScrollTrigger.create({
    trigger: story, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => { state.p = self.progress; },
    onRefresh: () => measure()
  });

  // Only draw while the scene is on screen
  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) { last = performance.now(); gsap.ticker.add(render); } else gsap.ticker.remove(render);
  }, { rootMargin: '0px' });
  io.observe(story);
  gsap.ticker.add(render);

  // Pause control for the moving sea
  const toggle = document.getElementById('motion-toggle');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    seaPaused = !seaPaused;
    toggle.setAttribute('aria-pressed', String(seaPaused));
    toggle.textContent = seaPaused ? 'Move the sea' : 'Pause the sea';
  });

  /* Chapter entrances, inside the story only */
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.hero-copy > *', { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.1 });
    chapters.slice(1).forEach((ch) => {
      gsap.from(ch.querySelector('.panel'), {
        y: 48, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: ch, start: 'top 70%', toggleActions: 'play none none reverse' }
      });
    });
  });

  window.__rathgala = { renderer, scene, camera, state };
}
