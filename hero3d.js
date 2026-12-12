/* OHI hero: the OHI mark as a physical object, shot like a product.
   O, H and I in glossy dark-brown lacquer standing on the page; the dot is a glossy orange ball.
   The letters turn slowly on a turntable; every few seconds the ball hops and lands back on its spot.
   Scrolling turns the piece a little. Transparent background, soft shadow on the page.
   Reduced motion: drawn once, still. No WebGL: the space stays empty. */
import * as T from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const box = document.getElementById('h3d'), cv = document.getElementById('h3c');
if (box && cv) { try { start(); } catch (e) { box.classList.add('no3d'); } }

function start() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputColorSpace = T.SRGBColorSpace;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.setClearColor(0, 0);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene();
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .8;
  const cam = new T.PerspectiveCamera(28, 1, .1, 100);

  /* the mark, in logo units (the SVG viewBox), scaled to world: 1 unit = 1/100 */
  const k = .01, D = 46;           // depth of the letters
  const css = getComputedStyle(document.documentElement);
  const hot = (css.getPropertyValue('--dotc') || '#E0662C').trim() || '#E0662C';
  const lacquer = new T.MeshPhysicalMaterial({ color: '#EFE7D8', roughness: .5, metalness: 0, clearcoat: .35, clearcoatRoughness: .35, sheen: .3, sheenColor: new T.Color('#fff4e0') });
  const stone = new T.MeshPhysicalMaterial({ color: '#3A2D21', roughness: .38, clearcoat: .6, clearcoatRoughness: .25 });
  const ball = new T.MeshPhysicalMaterial({ color: hot, roughness: .18, clearcoat: 1, clearcoatRoughness: .05 });

  const rrect = (x, y, w, h, r, hole) => { const s = hole ? new T.Path() : new T.Shape(); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const ext = shp => { const g = new T.ExtrudeGeometry(shp, { depth: D, bevelEnabled: true, bevelThickness: 3, bevelSize: 2.5, bevelSegments: 5, curveSegments: 24 }); g.translate(0, 0, -D / 2); g.scale(k, k, k); return g; };
  const mesh = g => { const m = new T.Mesh(g, lacquer); m.castShadow = true; m.receiveShadow = true; return m; };
  /* logo coordinates are y-down; build in y-up by negating y. Centre of the mark ≈ (185, 102). */
  const Y = y => -(y - 102), X = x => x - 185;
  const O = (() => { const s = rrect(X(11), Y(171), 138, 138, 43); s.holes.push(rrect(X(37), Y(145), 86, 86, 17, true)); return mesh(ext(s)); })();
  const stadium = (x0, y0, x1, y1) => { const w = Math.max(26, x1 - x0 + 26), h = Math.max(26, y1 - y0 + 26); return rrect(X(x0 - 13), Y(y0 - 13) - h, w, h, 13); };
  const H = new T.Group(); [stadium(178, 40, 178, 164), stadium(254, 40, 254, 164), stadium(178, 102, 254, 102)].forEach(s => H.add(mesh(ext(s))));
  const I = mesh(ext(stadium(318, 40, 318, 164)));
  const dotR = 21, dot = new T.Mesh(new T.SphereGeometry(dotR * k, 64, 48), ball); dot.castShadow = true;
  const dotHome = new T.Vector3(X(345) * k, Y(158) * k, 0);

  const piece = new T.Group(); [O, H, I].forEach(m => piece.add(m)); piece.add(dot);
  /* stand the piece on its base: bottom of the letters at y = 0 */
  const lift = 78 * k + .09; piece.position.y = lift;
  const turn = new T.Group(); turn.add(piece); S.add(turn);
  /* the turntable: a low dark-brown plinth the mark stands on */
  const plinth = new T.Mesh(new T.CylinderGeometry(2.05, 2.1, .09, 96), stone); plinth.position.y = .045; plinth.castShadow = true; plinth.receiveShadow = true; turn.add(plinth);

  /* floor that only shows the shadow, tinted to the page */
  const floor = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShadowMaterial({ opacity: .26, color: '#2a1d10' }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  /* studio light: warm key from the upper left, soft fill, a rim from behind */
  const key = new T.DirectionalLight('#fff3e4', 2.2); key.position.set(-3.5, 6, 4); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; key.shadow.bias = -.0004; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 20 }); S.add(key);
  const rim = new T.DirectionalLight('#ffd9b8', 1.1); rim.position.set(3, 3, -4); S.add(rim);
  S.add(new T.AmbientLight('#ffffff', .25));

  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - Math.pow(1 - cl(x), 3);
  let W = 1, H0 = 1, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, sp = 0; const t0 = performance.now();
  function size() { W = box.clientWidth; H0 = box.clientHeight; if (!W || !H0) return; R.setSize(W, H0, false); cam.aspect = W / H0; cam.updateProjectionMatrix(); }
  function frame(now) {
    const t = still ? 2.6 : (now - t0) / 1000, intro = still ? 1 : ease(t / 2);
    const p = cl(scrollY / Math.max(1, innerHeight)); sp += (p - sp) * .08;
    cx += (tx - cx) * .04; cy += (ty - cy) * .04;
    /* turntable: a slow swing so the mark always reads, plus scroll and mouse */
    turn.rotation.y = Math.sin(t * .3) * .55 - .25 + sp * .7 + cx * .25 + (1 - intro) * -1.1;
    piece.position.y = lift + (1 - intro) * .6;
    /* the dot: rests on its spot, hops every 6 s (rising, a small spin, landing with a squash) */
    const c = t % 6, hop = c > 4.6 ? Math.sin((c - 4.6) / 1.4 * Math.PI) : 0;
    dot.position.set(dotHome.x, dotHome.y + hop * .55, dotHome.z + hop * .25);
    const land = c > 5.85 || c < .15 ? .1 : 0; dot.scale.set(1 + land * .6, 1 - land, 1 + land * .6);
    dot.rotation.x = hop * 2.2;
    /* camera: product angle, a little from above */
    const wide = W / H0, dist = wide < .9 ? 12.5 : wide < 1.15 ? 9.6 : 8.6;
    cam.position.set(0, 2.6 + cy * .3, dist); cam.lookAt(0, .7, 0);
    R.render(S, cam);
  }
  function loop(now) { frame(now); raf = requestAnimationFrame(loop); }
  size(); frame(performance.now());
  if (!still) new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); } else { cancelAnimationFrame(raf); raf = 0; } }).observe(box);
  addEventListener('resize', () => { size(); frame(performance.now()); });
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  requestAnimationFrame(() => box.classList.add('on'));
}
