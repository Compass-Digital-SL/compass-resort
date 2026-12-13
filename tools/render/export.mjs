// Builds the Kottamba scene with the site's own scene code (real three.js, fake renderer) and dumps it as a triangle soup.
import { JSDOM } from 'jsdom';
import fs from 'fs';
// SCENE_DIR: a checkout of commit 245c585, whose script.js holds the three.js scene.
const R = process.env.SCENE_DIR.replace(/\/?$/, '/');
const html = fs.readFileSync(R + 'index.html', 'utf8');
const dom = new JSDOM(html, { url: 'http://127.0.0.1:4173/', pretendToBeVisual: true, runScripts: 'outside-only' });
const w = dom.window;
Object.defineProperty(w, 'innerWidth', { value: 1600 }); Object.defineProperty(w, 'innerHeight', { value: 1000 });
w.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
w.HTMLCanvasElement.prototype.getContext = () => ({});
w.WebGLRenderingContext = function () {};
w.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe() {} disconnect() {} };
w.eval(fs.readFileSync(R + 'assets/vendor/gsap.min.js', 'utf8'));
w.eval(fs.readFileSync(R + 'assets/vendor/ScrollTrigger.min.js', 'utf8'));
for (const k of ['window','document','navigator','matchMedia','IntersectionObserver','WebGLRenderingContext','HTMLCanvasElement','FormData','Intl','location','requestAnimationFrame']) {
  try { globalThis[k] = k === 'window' ? w : (w[k] ?? globalThis[k]); } catch (e) { Object.defineProperty(globalThis, k, { value: w[k], configurable: true }); }
}
globalThis.addEventListener = w.addEventListener.bind(w);
Object.defineProperty(globalThis, 'innerWidth', { get: () => w.innerWidth }); Object.defineProperty(globalThis, 'innerHeight', { get: () => w.innerHeight });
Object.defineProperty(globalThis, 'scrollY', { get: () => w.scrollY });
globalThis.devicePixelRatio = 1;
const src = fs.readFileSync(R + 'script.js', 'utf8').replace("import('three')", "import('../three-shim.mjs')").replace('const SEG = isSmall ? 170 : 260;', 'const SEG = 720;').replace('window.__rathgala = { renderer, scene, camera, state };', 'window.__rathgala = { renderer, scene, camera, state, heightAt, shoreZ, poolSpot };');
fs.writeFileSync('./out/script-under-test.mjs', src);
await import('./out/script-under-test.mjs');
await new Promise((r) => setTimeout(r, 1500));
const THREE = await import('./three-shim.mjs');
const { scene } = w.__rathgala;
scene.updateMatrixWorld(true);

let terrain; const pavs = [];
scene.traverse((o) => {
  if (o.isMesh && o.material.vertexColors) terrain = o;
  if (o.isInstancedMesh && o.geometry.parameters && o.geometry.parameters.width === 5.2) {
    const m = new THREE.Matrix4(), v = new THREE.Vector3();
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); pavs.push(v.setFromMatrixPosition(m).clone()); }
  }
});
const ray = new THREE.Raycaster();
const ground = (x, z) => w.__rathgala.heightAt(x, z);

// Kottamba (tropical almond) trees: a trunk and flat tiers of leaves, some turned red
let seed = 77; const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const lin = (h) => new THREE.Color(h);
const greens = ['#4F6B2E', '#5E7A35', '#46602A'].map(lin), reds = ['#B5462A', '#C8673A', '#A63B24', '#D08A3E'].map(lin);
const placed = [];
const kottamba = new THREE.Group();
const trunkMat = new THREE.MeshStandardMaterial({ color: '#5E4636' });
for (let i = 0; i < 4000 && placed.length < 22; i++) {
  const x = -45 + rand() * 130, z = -12 + rand() * 66;
  const h = ground(x, z);
  if (h < 0.7 || h > 34) continue;
  const flat = [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([dx, dz]) => Math.abs(ground(x + dx, z + dz) - h) < 0.8);
  if (!flat) continue;
  if (pavs.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue;
  if (Math.hypot(x - 52, z - 24) < 12) continue;
  if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < 8)) continue;
  placed.push({ x, z });
  const sc = 0.8 + rand() * 0.45;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 7, 6).translate(0, 3.5, 0), trunkMat));
  const redness = rand();
  [[4.4, 3.4], [3.5, 4.9], [2.4, 6.2], [1.2, 7.1]].forEach(([r, y], k) => {
    const pal = rand() < redness * 0.8 ? reds : greens;
    const c = pal[Math.floor(rand() * pal.length)].clone();
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, 0.75, 9).translate((rand() - 0.5) * 0.6, y, (rand() - 0.5) * 0.6), new THREE.MeshStandardMaterial({ color: c }));
    tier.rotation.y = rand() * 3;
    g.add(tier);
  });
  g.position.set(x, h - 0.1, z); g.scale.setScalar(sc); g.rotation.y = rand() * 6;
  kottamba.add(g);
}
scene.add(kottamba); scene.updateMatrixWorld(true);
console.error('kottamba trees', placed.length, 'pavilions', pavs.length);

const P = [], Cc = [], Cast = [];
const tmpM = new THREE.Matrix4(), full = new THREE.Matrix4(), v = new THREE.Vector3(), col = new THREE.Color();
function emit(geo, matrix, color, vertexColors, cast) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position, vc = g.attributes.color;
  for (let i = 0; i < pos.count; i += 3) {
    for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, i + k).applyMatrix4(matrix); P.push(v.x, v.y, v.z); }
    if (vertexColors) Cc.push(vc.getX(i), vc.getY(i), vc.getZ(i)); else Cc.push(color.r, color.g, color.b);
    Cast.push(cast ? 1 : 0);
  }
}
scene.traverse((o) => {
  if (!o.isMesh || o.material.isShaderMaterial) return;
  const cast = o.castShadow || o === terrain || o.parent === kottamba || (o.parent && o.parent.parent === kottamba) || o.material.color?.getHexString() === 'd58a5e';
  if (o.isInstancedMesh) {
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, tmpM); full.multiplyMatrices(o.matrixWorld, tmpM);
      col.copy(o.material.color); if (o.instanceColor) { const ic = new THREE.Color(); o.getColorAt(i, ic); col.multiply(ic); }
      emit(o.geometry, full, col, false, cast);
    }
  } else emit(o.geometry, o.matrixWorld, o.material.color, !!o.material.vertexColors, cast || o.parent?.parent === kottamba);
});
fs.writeFileSync('./out/pos.f32', Buffer.from(new Float32Array(P).buffer));
fs.writeFileSync('./out/col.f32', Buffer.from(new Float32Array(Cc).buffer));
fs.writeFileSync('./out/cast.u8', Buffer.from(new Uint8Array(Cast)));
const ks = placed.map((p) => [+p.x.toFixed(1), +p.z.toFixed(1)]);
fs.writeFileSync('./out/meta.json', JSON.stringify({ tris: Cast.length, pavs: pavs.map((p) => [p.x, p.y, p.z]), kottamba: ks }));
console.error('tris', Cast.length);
const H = w.__rathgala.heightAt, S = w.__rathgala.shoreZ; const pt = (x, z) => [x, +H(x, z).toFixed(2), z]; const sz = S(22); fs.writeFileSync('./out/pts.json', JSON.stringify({ stepsFoot: pt(22, sz - 3), stepsTop: pt(38, sz - 25), pool: [52, 13.8, 24], beach: pt(-6, S(-6) - 6), westBay: [-45, 1, 45], bay: [0, 0, 40] }));
process.exit(0);
