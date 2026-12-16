/* DIMIYA coin icons — "variant 1" recipe, extracted from the Why DIMIYA icons.
   Two parts:
   1. sample(): turns a 24-unit line icon (SVG elements) into coins [x, y, size] in a 0–100 box,
      using the rules measured on the five original icons.
   2. CoinRenderer: draws coin lists with three.js exactly as variant 1 does (same geometry,
      material, studio environment, gradient and motion).                                      */
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

/* ---------- 1. the look (variant 1, unchanged) ---------- */
export const RECIPE = {
  coin: { H: 0.42, B: 0.2, size: 1 },                 // thickness and rim radius, as fractions of the coin radius
  material: { rough: 0.12, trans: 0.35, thickness: 0.6, ior: 1.5, irid: 0.35, iridIOR: 1.3,
              glow: 0.12, coat: 1, coatRough: 0.05, env: 1.1, dim: 1 },
  light: { dir: 2.2, dirPos: [2, 3, 4] },
  studio: { bg: '#1a1238', boxes: [                     // soft boxes baked into the environment map
    { w: 10, h: 5,  color: '#ffffff', k: 6, pos: [4, 6, 6] },
    { w: 4,  h: 10, color: '#ffd9f0', k: 3, pos: [-7, 0, 3] },
    { w: 8,  h: 3,  color: '#9fd0ff', k: 3, pos: [0, -5, 4] } ] },
  gradient: ['#FF9500', '#EF0091', '#0094FF'],        // along the icon diagonal: t = (x + y) / 200
  camera: { fov: 30, z: 4 },
  tone: 'Neutral',
  motion: { swayY: [0.6, 0.45], swayX: [0.45, 0.22, 1], wave: { speed: 1.4, phX: 0.07, phY: 0.05, z: 0.08, rotY: 0.35 } },
  stillTime: 0.8                                        // frame used under prefers-reduced-motion
};

/* ---------- 2. how a line icon becomes coins (measured on the originals) ---------- */
export const RULES = {
  scale: 4,          // 24-unit icon → 100 box: x100 = 50 + (x24 - 12) * 4  (2..22 → 10..90)
  step: 8.5,         // distance between coin centres along a stroke (originals: 8.2–9.2)
  min: 2.0,          // smallest coin radius (originals: 1.8–2.2)
  max: 5.4,          // largest coin radius on a stroke (originals: 4.6–5.6)
  accent: 6.2,       // single accent dot (originals: centre coins 6.2–6.5)
  angle: -35,        // direction of the size ramp, degrees (0 = grows to the right, -90 = grows upward)
  alternate: true,   // nested strokes ramp the opposite way (the originals' inner rings), which reads as depth
  merge: 0.55        // drop a coin closer than merge·step to one already placed (joins between strokes)
};

let host;
function svgHost() {
  if (!host) {
    host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    host.setAttribute('viewBox', '0 0 24 24');
    host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    document.body.appendChild(host);
  }
  return host;
}

/* split "M.. M.." paths into one element per subpath so each stroke gets its own ramp */
function strokes(markup) {
  const h = svgHost(); h.innerHTML = markup; const out = [];
  for (const el of [...h.children]) {
    if (el.tagName === 'path') {
      const parts = el.getAttribute('d').match(/M[^M]*/g) || [];
      for (const d of parts) { const p = document.createElementNS(h.namespaceURI, 'path'); p.setAttribute('d', d); h.appendChild(p); out.push(p); }
      el.remove();
    } else out.push(el);
  }
  return out;
}

export function sample(markup, opt = {}) {
  const R = { ...RULES, ...opt }, k = R.scale, step24 = R.step / k;
  const a = R.angle * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
  const coins = [];
  const near = (x, y) => coins.some(c => Math.hypot(c[0] - x, c[1] - y) < R.merge * R.step);
  strokes(markup).forEach((el, si) => {
    const len = el.getTotalLength();
    if (len < step24 * 0.9) {                                   // a dot or a tiny mark → one accent coin
      const p = el.getPointAtLength(len / 2), x = 50 + (p.x - 12) * k, y = 50 + (p.y - 12) * k;
      if (!near(x, y)) coins.push([x, y, R.accent]);
      return;
    }
    const s = el.getPointAtLength(0), e = el.getPointAtLength(len);
    const closed = ['circle', 'ellipse', 'rect', 'polygon'].includes(el.tagName) || Math.hypot(s.x - e.x, s.y - e.y) < 0.05;
    const n = Math.max(2, Math.round(len / step24));
    const pts = [];
    for (let i = 0; i < (closed ? n : n + 1); i++) {
      const p = el.getPointAtLength(len * i / n);
      pts.push([50 + (p.x - 12) * k, 50 + (p.y - 12) * k]);
    }
    const pr = pts.map(([x, y]) => x * dx + y * dy), lo = Math.min(...pr), hi = Math.max(...pr);
    const flip = R.alternate && si % 2 === 1;
    pts.forEach(([x, y], i) => {
      let f = hi - lo < 1 ? 0.5 : (pr[i] - lo) / (hi - lo);
      if (flip) f = 1 - f;
      if (!near(x, y)) coins.push([+x.toFixed(1), +y.toFixed(1), +(R.min + (R.max - R.min) * f).toFixed(2)]);
    });
  });
  return coins;
}

/* ---------- 3. renderer: one WebGL context, many 2D canvases ---------- */
export class CoinRenderer {
  constructor(px = 400) {
    const r = RECIPE;
    this.px = px; this.dpr = Math.min(devicePixelRatio || 1, 2); this.items = []; this.paused = false;
    try { this.gl = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); }
    catch (e) { this.gl = null; return; }
    const gl = this.gl;
    gl.setPixelRatio(this.dpr); gl.setSize(px, px, false); gl.setClearColor(0, 0);
    gl.toneMapping = T.NeutralToneMapping; gl.outputColorSpace = T.SRGBColorSpace;
    const env = new T.Scene(); env.background = new T.Color(r.studio.bg);
    for (const b of r.studio.boxes) {
      const m = new T.Mesh(new T.PlaneGeometry(b.w, b.h), new T.MeshBasicMaterial({ color: new T.Color(b.color).multiplyScalar(b.k), side: T.DoubleSide }));
      m.position.set(...b.pos); m.lookAt(0, 0, 0); env.add(m);
    }
    const pm = new T.PMREMGenerator(gl); this.env = pm.fromScene(env, 0.04).texture; pm.dispose();
    const { H, B } = r.coin, q = [new T.Vector2(1e-4, -H / 2), new T.Vector2(1 - B, -H / 2)];
    for (let e = 0; e <= 12; e++) { const t = -Math.PI / 2 + e / 12 * Math.PI; q.push(new T.Vector2(1 - B + Math.cos(t) * B, Math.sin(t) * H / 2)); }
    q.push(new T.Vector2(1e-4, H / 2));
    this.geo = new T.LatheGeometry(q, 40); this.geo.rotateX(Math.PI / 2); this.geo.computeVertexNormals();
    this.cam = new T.PerspectiveCamera(r.camera.fov, 1, 0.1, 50); this.cam.position.set(0, 0, r.camera.z);
    this.stops = r.gradient.map(c => new T.Color(c)); this.mats = new Map();
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.clock = new T.Clock();
    if (!this.still) { const loop = () => { requestAnimationFrame(loop); if (!this.paused) this.frame(this.clock.getElapsedTime()); }; loop(); }
  }
  colour(f) {
    const [a, b, c] = this.stops; f = Math.min(1, Math.max(0, f));
    return f < 0.5 ? a.clone().lerp(b, f * 2) : b.clone().lerp(c, (f - 0.5) * 2);
  }
  material(f) {                                   // materials shared by gradient position (64 steps)
    const key = Math.round(f * 64); if (this.mats.has(key)) return this.mats.get(key);
    const m = RECIPE.material, col = this.colour(key / 64);
    const mat = new T.MeshPhysicalMaterial({ color: col.clone().multiplyScalar(m.dim), emissive: col, emissiveIntensity: m.glow,
      roughness: m.rough, transmission: m.trans, thickness: m.thickness, ior: m.ior, clearcoat: m.coat, clearcoatRoughness: m.coatRough,
      iridescence: m.irid, iridescenceIOR: m.iridIOR, envMapIntensity: m.env });
    this.mats.set(key, mat); return mat;
  }
  /* attach coins to a canvas; returns a handle with .set(coins) to redraw with new coins */
  mount(canvas, coins) {
    if (!this.gl) return null;
    canvas.width = canvas.height = this.px * this.dpr;
    const scene = new T.Scene(); scene.environment = this.env;
    const dl = new T.DirectionalLight('#ffffff', RECIPE.light.dir); dl.position.set(...RECIPE.light.dirPos); scene.add(dl);
    const group = new T.Group(); scene.add(group);
    const it = { canvas, ctx: canvas.getContext('2d'), scene, group, visible: false };
    it.set = cs => {
      group.clear();
      for (const [x, y, A] of cs) {
        const m = new T.Mesh(this.geo, this.material((x + y) / 200));
        m.scale.setScalar(A / 50 * RECIPE.coin.size); m.position.set((x - 50) / 50, -(y - 50) / 50, 0);
        m.userData.ph = x * RECIPE.motion.wave.phX + y * RECIPE.motion.wave.phY; group.add(m);
      }
      this.draw(it, this.still || this.paused ? RECIPE.stillTime : this.clock.getElapsedTime());
    };
    new IntersectionObserver(([e]) => { it.visible = e.isIntersecting; }, { rootMargin: '80px' }).observe(canvas);
    this.items.push(it); it.set(coins); return it;
  }
  draw(it, t) {
    const w = RECIPE.motion.wave, M = RECIPE.motion;
    it.group.rotation.y = Math.sin(t * M.swayY[0]) * M.swayY[1];
    it.group.rotation.x = Math.sin(t * M.swayX[0] + M.swayX[2]) * M.swayX[1];
    for (const c of it.group.children) { const o = Math.sin(t * w.speed - c.userData.ph); c.position.z = o * w.z; c.rotation.y = o * w.rotY; }
    this.gl.render(it.scene, this.cam);
    it.ctx.clearRect(0, 0, it.canvas.width, it.canvas.height);
    it.ctx.drawImage(this.gl.domElement, 0, 0, it.canvas.width, it.canvas.height);
  }
  frame(t) { for (const it of this.items) if (it.visible) this.draw(it, t); }
}
