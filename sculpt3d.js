/* Sign-up page: the OHI sculpture, live. An endless ivory ribbon (three half turns) with an orange ball that rolls
   along it forever: built once, looked after always. It turns slowly, floats, and leans toward the pointer.
   Reduced motion: one still frame. No WebGL: the static picture stays. Pauses when the tab is hidden. */
import * as T from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

/* the ribbon's path and frame: a loop of radius R that rises and falls twice, the section turning half a turn */
const R = 1.45, WID = .34, TH = .07, LIFT = .32, TW = 1.5;  // TW: half turns per loop / 2 (3 half turns)
const center = u => new T.Vector3(R * Math.cos(u), LIFT * Math.sin(2 * u), R * Math.sin(u));
function frameAt(u) {
  const c = center(u), d = center(u + 1e-3).sub(center(u - 1e-3)).normalize();
  const out = new T.Vector3(Math.cos(u), 0, Math.sin(u));            // outward from the loop
  const up = new T.Vector3().crossVectors(out, d).normalize();      // across the ribbon's flat
  const side = new T.Vector3().crossVectors(d, up).normalize();
  const a = u * TW;                                                 // three half turns over the loop
  const wide = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));   // ribbon width direction
  const face = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, -Math.sin(a));  // face normal
  return { c, wide, face };
}
function ribbon(N = 420, M = 48) {
  /* section: a flat rounded slab (superellipse), M points, symmetric under a half turn so the loop closes */
  const sec = []; for (let j = 0; j < M; j++) { const t = j / M * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    sec.push([Math.sign(cs) * Math.pow(Math.abs(cs), .5) * WID, Math.sign(sn) * Math.pow(Math.abs(sn), .7) * TH]); }
  const pos = [], idx = [];
  for (let i = 0; i < N; i++) { const { c, wide, face } = frameAt(i / N * Math.PI * 2);
    for (const [x, y] of sec) pos.push(c.x + wide.x * x + face.x * y, c.y + wide.y * x + face.y * y, c.z + wide.z * x + face.z * y); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + (j + 1) % M;
    /* the last ring joins the first one turned by half (the Möbius seam) */
    const ni = i + 1 === N ? 0 : i + 1, off = i + 1 === N ? M / 2 : 0;
    const c2 = ni * M + (j + off) % M, d2 = ni * M + (j + 1 + off) % M;
    idx.push(a, c2, b, b, c2, d2);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}


function start(wrap) {
  const cv = document.createElement('canvas'); cv.className = 'au-3d'; cv.setAttribute('aria-hidden', 'true'); wrap.appendChild(cv);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0);
  const S = new T.Scene();
  S.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .9;
  const band = new T.Mesh(ribbon(), new T.MeshPhysicalMaterial({ color: '#F1EADF', roughness: .3, clearcoat: .9, clearcoatRoughness: .12, sheen: .25, sheenColor: new T.Color('#fff4e6'), side: T.DoubleSide }));
  const ballR = .15, ball = new T.Mesh(new T.SphereGeometry(ballR, 64, 48), new T.MeshPhysicalMaterial({ color: '#E0662C', roughness: .22, clearcoat: 1, clearcoatRoughness: .03 }));
  const piece = new T.Group(); piece.add(band, ball); piece.rotation.set(.35, 0, -.18);
  const holder = new T.Group(); holder.add(piece); S.add(holder);
  const key = new T.DirectionalLight('#fff3e4', 2.2); key.position.set(-3, 6, 4);
  const rim = new T.DirectionalLight('#ffb27a', 1.6); rim.position.set(3.5, 2, -4);
  const fill = new T.DirectionalLight('#fff0dc', .6); fill.position.set(-4, 2.5, 5);
  S.add(key, rim, fill, new T.AmbientLight('#ffffff', .15));
  const cam = new T.PerspectiveCamera(28, 1, .1, 100); cam.position.set(0, 1.4, 9); cam.lookAt(0, 0, 0);
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0; const t0 = performance.now();
  const fit = () => { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h;
    /* keep the whole loop in view whatever the box shape */
    const need = w < 600 ? 3.4 : 5.4, vf = 2 * 9 * Math.tan(cam.fov * Math.PI / 360); holder.scale.setScalar(Math.min(vf, vf * cam.aspect) / need); cam.updateProjectionMatrix(); };
  const tmp = new T.Vector3();
  function frame(now) {
    const t = still ? 3 : (now - t0) / 1000, intro = still ? 1 : 1 - Math.pow(1 - Math.min(1, t / 2.4), 3);
    cx += (tx - cx) * .05; cy += (ty - cy) * .05;
    const u = (t / 14) * Math.PI * 2 + .6, f = frameAt(u);
    tmp.copy(f.c).addScaledVector(f.face, TH + ballR * .96); ball.position.copy(tmp); ball.rotation.z = -u * R / ballR;
    holder.rotation.y = t * .16 + cx * .5 + (1 - intro) * 1.8; holder.rotation.x = cy * .25;
    piece.position.y = Math.sin(t * .8) * .06;
    cv.style.opacity = intro.toFixed(3);
    r.render(S, cam);
  }
  const loop = now => { frame(now); raf = requestAnimationFrame(loop); };
  fit(); frame(performance.now());
  if (!still) raf = requestAnimationFrame(loop);
  addEventListener('resize', () => { fit(); frame(performance.now()); });
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && !still) raf = requestAnimationFrame(loop); });
  wrap.classList.add('on');
}
const mount = w => { if (!w || w.dataset.on || !w.getClientRects().length) return; w.dataset.on = 1; try { start(w); } catch (e) { /* no WebGL: the picture stays */ } };
window.OHI3D = Object.assign(window.OHI3D || {}, { sculpt: mount });
const run = () => document.querySelectorAll('[data-sculpt]').forEach(mount);
if (document.readyState === 'complete') run(); else addEventListener('load', run);
