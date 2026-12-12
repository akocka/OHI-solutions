/* OHI hero: a client website shown as its own parts in 3D (menu, opening, services, form, phone view).
   The parts sit apart in layers and float gently; scrolling turns the whole group a little.
   The sample site ("Lemn Bun", a fictional furniture workshop) is drawn on canvas, so it is sharp and light.
   Transparent background. Reduced motion: drawn once, still. No WebGL: the space stays empty. */
import * as T from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const box = document.getElementById('h3d'), cv = document.getElementById('h3c');
if (box && cv) (document.fonts ? document.fonts.load('700 64px "Schibsted Grotesk"').catch(() => {}) : Promise.resolve()).then(() => { try { start(); } catch (e) { box.classList.add('no3d'); } });

/* the sample site's own colours (independent of the OHI theme) */
const C = { bg: '#FBF8F4', ink: '#211A14', mute: '#7A6E64', wood: '#A8683A', wood2: '#D9A777', line: '#E9E1D7', card: '#F3EDE5' };
const F = '"Schibsted Grotesk", Inter, system-ui, sans-serif';

function tex(w, h, draw) {
  const s = 2, c = document.createElement('canvas'); c.width = w * s; c.height = h * s;
  const g = c.getContext('2d'); g.scale(s, s); draw(g, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const rr = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
const tx = (g, s, x, y, size, color, weight = 700, align = 'left') => { g.font = `${weight} ${size}px ${F}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };
const wood = (g, x, y, w, h, r) => { const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#C98F5E'); gr.addColorStop(.55, '#9C5F35'); gr.addColorStop(1, '#6E4024'); rr(g, x, y, w, h, r, gr);
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); g.globalAlpha = .12; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) { g.beginPath(); const yy = y + h * (i / 14); g.moveTo(x, yy); g.bezierCurveTo(x + w * .3, yy + 10, x + w * .6, yy - 8, x + w, yy + 6); g.stroke(); } g.restore(); };

const PARTS = {
  nav: [900, 96, (g, w, h) => { rr(g, 0, 0, w, h, 22, C.bg); tx(g, 'Lemn Bun', 34, 60, 30, C.ink);
    ['Lucrări', 'Servicii', 'Despre', 'Contact'].forEach((s, i) => tx(g, s, 330 + i * 110, 58, 20, C.mute, 500));
    rr(g, w - 176, 24, 146, 48, 24, C.ink); tx(g, 'Cere ofertă', w - 103, 55, 18, C.bg, 600, 'center'); }],
  hero: [900, 520, (g, w, h) => { rr(g, 0, 0, w, h, 26, C.bg);
    tx(g, 'Atelier de mobilier · Reghin', 44, 78, 18, C.wood, 600);
    tx(g, 'Mobilier făcut', 44, 150, 56, C.ink); tx(g, 'pe măsura casei', 44, 212, 56, C.ink); tx(g, 'tale.', 44, 274, 56, C.ink);
    tx(g, 'Bucătării, dulapuri și mese, din lemn masiv.', 44, 322, 19, C.mute, 400);
    rr(g, 44, 360, 180, 56, 28, C.ink); tx(g, 'Vezi lucrările', 134, 395, 18, C.bg, 600, 'center');
    rr(g, 236, 360, 150, 56, 28, C.card); tx(g, 'Sună-ne', 311, 395, 18, C.ink, 600, 'center');
    wood(g, 520, 44, 336, 432, 20); rr(g, 548, 404, 180, 46, 23, 'rgba(255,255,255,.9)'); tx(g, 'Bucătărie, stejar', 638, 434, 16, C.ink, 600, 'center'); }],
  cards: [900, 330, (g, w, h) => { rr(g, 0, 0, w, h, 24, C.bg); tx(g, 'Ce facem', 36, 58, 28, C.ink);
    ['Bucătării', 'Dulapuri', 'Mese'].forEach((s, i) => { const x = 36 + i * 282; rr(g, x, 86, 262, 214, 18, C.card); wood(g, x + 12, 98, 238, 132, 12); tx(g, s, x + 20, 266, 22, C.ink); tx(g, 'La comandă', x + 20, 290, 15, C.mute, 400); }); }],
  form: [420, 380, (g, w, h) => { rr(g, 0, 0, w, h, 24, C.ink); tx(g, 'Cere ofertă', 32, 62, 28, C.bg);
    tx(g, 'Răspundem în aceeași zi.', 32, 92, 16, '#BFB3A8', 400);
    ['Nume', 'Telefon', 'Ce vrei să facem?'].forEach((s, i) => { rr(g, 32, 118 + i * 64, w - 64, 50, 12, '#33291F'); tx(g, s, 50, 149 + i * 64, 16, '#A89A8D', 400); });
    rr(g, 32, 314, w - 64, 46, 23, C.wood2); tx(g, 'Trimite', w / 2, 343, 17, C.ink, 700, 'center'); }],
  phone: [300, 620, (g, w, h) => { rr(g, 0, 0, w, h, 44, '#141110'); rr(g, 10, 10, w - 20, h - 20, 36, C.bg);
    rr(g, w / 2 - 44, 22, 88, 24, 12, '#141110'); tx(g, 'Lemn Bun', 30, 92, 20, C.ink);
    g.fillStyle = C.ink; [0, 8].forEach(d => g.fillRect(w - 56, 80 + d, 24, 2.5));
    tx(g, 'Mobilier făcut', 30, 150, 28, C.ink); tx(g, 'pe măsura', 30, 184, 28, C.ink); tx(g, 'casei tale.', 30, 218, 28, C.ink);
    wood(g, 30, 244, w - 60, 200, 16); rr(g, 30, 466, w - 60, 52, 26, C.ink); tx(g, 'Cere ofertă', w / 2, 499, 17, C.bg, 600, 'center');
    rr(g, 30, 534, (w - 72) / 2, 54, 12, C.card); rr(g, 42 + (w - 72) / 2, 534, (w - 72) / 2, 54, 12, C.card); }]
};

function start() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.setClearColor(0, 0);
  const S = new T.Scene();
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .9;
  const cam = new T.PerspectiveCamera(30, 1, .1, 100);
  const U = 1 / 250; // canvas px -> world units

  const shape = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const edge = new T.MeshStandardMaterial({ color: '#d8d2ca', roughness: .5, metalness: .1 });
  function panel(key, radius) {
    const [pw, ph, draw] = PARTS[key], w = pw * U, h = ph * U, d = .05;
    const g = new T.ExtrudeGeometry(shape(w, h, radius * U), { depth: d, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 3, curveSegments: 12 });
    g.translate(0, 0, -d);
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
    const face = new T.MeshStandardMaterial({ map: tex(pw, ph, draw), roughness: .55, metalness: 0 });
    const m = new T.Mesh(g, [face, edge]);
    const holder = new T.Group(); holder.add(m); return holder;
  }
  const G = new T.Group(); S.add(G);
  /* layout: a page taken apart, each part on its own depth; the phone in front */
  const P = [
    { o: panel('nav', 22), x: -.15, y: 1.55, z: -.2, ph: 0 },
    { o: panel('hero', 26), x: -.35, y: .2, z: 0, ph: 1.3 },
    { o: panel('cards', 24), x: .05, y: -1.45, z: .45, ph: 2.4 },
    { o: panel('form', 24), x: 1.55, y: -.55, z: .95, ph: 3.6 },
    { o: panel('phone', 44), x: -1.75, y: -.75, z: 1.15, ph: 4.7 }
  ];
  P.forEach(q => { q.o.position.set(q.x, q.y, q.z); G.add(q.o); });
  /* soft daylight */
  const key = new T.DirectionalLight('#ffffff', 1.6); key.position.set(-3, 4, 6); S.add(key);
  S.add(new T.AmbientLight('#ffffff', .35));

  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - Math.pow(1 - cl(x), 3);
  let W = 1, H = 1, tx0 = 0, ty0 = 0, cx = 0, cy = 0, raf = 0, sp = 0; const t0 = performance.now();
  function size() { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  function frame(now) {
    const t = still ? 10 : (now - t0) / 1000, intro = still ? 1 : ease(t / 1.8);
    const p = cl(scrollY / Math.max(1, innerHeight)); sp += (p - sp) * .08;
    cx += (tx0 - cx) * .04; cy += (ty0 - cy) * .04;
    /* each part floats on its own, slowly */
    P.forEach(q => { q.o.position.y = q.y + Math.sin(t * .6 + q.ph) * .045 + (1 - intro) * (q.z + .5) * -.25; q.o.position.z = q.z * (.4 + .6 * intro);
      q.o.rotation.x = Math.sin(t * .45 + q.ph) * .025; q.o.rotation.y = Math.cos(t * .4 + q.ph) * .03; });
    /* the group: a three-quarter view that turns a little with scroll and the mouse */
    G.rotation.y = -.42 + sp * .3 + cx * .12; G.rotation.x = .1 + sp * .08 + cy * .06;
    const dist = W / H < .9 ? 10.2 : 8.4; cam.position.set(0, .1, dist); cam.lookAt(0, -.05, 0);
    R.render(S, cam);
  }
  function loop(now) { frame(now); raf = requestAnimationFrame(loop); }
  size(); frame(performance.now());
  if (!still) new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); } else { cancelAnimationFrame(raf); raf = 0; } }).observe(box);
  addEventListener('resize', () => { size(); frame(performance.now()); });
  addEventListener('pointermove', e => { tx0 = e.clientX / innerWidth - .5; ty0 = e.clientY / innerHeight - .5; }, { passive: true });
  requestAnimationFrame(() => box.classList.add('on'));
}
