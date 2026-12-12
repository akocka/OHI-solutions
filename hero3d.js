/* OHI hero: a sculpture. It starts drawn (anime style) and turns realistic as you scroll; it travels with the
   scroll and sideways across the page, then fades when the dark section arrives.
   Two canvases (drawn and realistic) render the same motion and cross-fade.
   Originally: a sculpture. An endless ribbon with one half twist (a Möbius loop), soft ivory ceramic,
   with a glossy orange ball that rolls along it forever, over both faces: built once, looked after always.
   The piece turns slowly; scrolling turns it further and lowers it a little. Soft shadow on the page.
   Transparent background. Reduced motion: drawn once, still. No WebGL: the space stays empty. */
import * as T from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const box = document.getElementById('h3d'), layer = document.getElementById('h3f'), cvR = document.getElementById('h3r'), cvT = document.getElementById('h3t');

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

function scene(toon, hot) {
  const S = new T.Scene(), ballR = .15;
  let bandMat, ballMat;
  if (toon) {
    const ramp = new T.DataTexture(new Uint8Array([70, 64, 60, 255, 165, 160, 155, 255, 255, 255, 255, 255]), 3, 1); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
    bandMat = new T.MeshToonMaterial({ color: '#F6EEDF', gradientMap: ramp, side: T.DoubleSide });
    ballMat = new T.MeshToonMaterial({ color: hot, gradientMap: ramp });
  } else {
    bandMat = new T.MeshPhysicalMaterial({ color: '#F1EADF', roughness: .3, clearcoat: .9, clearcoatRoughness: .12, sheen: .25, sheenColor: new T.Color('#fff4e6'), side: T.DoubleSide });
    ballMat = new T.MeshPhysicalMaterial({ color: hot, roughness: .22, clearcoat: 1, clearcoatRoughness: .03 });
  }
  const band = new T.Mesh(GEO.band, bandMat); band.castShadow = true; band.receiveShadow = !toon;
  const ball = new T.Mesh(GEO.ball, ballMat); ball.castShadow = true;
  const piece = new T.Group(); piece.add(band, ball); piece.rotation.set(.35, 0, -.18);
  const holder = new T.Group(); holder.add(piece); S.add(holder);
  let hl = null;
  if (toon) {
    const line = w => { const m = new T.MeshBasicMaterial({ color: '#2B2118', side: T.BackSide }); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normal * ${w};`); }; return m; };
    band.add(new T.Mesh(GEO.band, line(.014))); ball.add(new T.Mesh(GEO.ball, line(.012)));
    hl = new T.Mesh(new T.CircleGeometry(.035, 24), new T.MeshBasicMaterial({ color: '#fff' })); piece.add(hl);
  }
  piece.updateMatrixWorld(true);
  const low = new T.Box3().setFromObject(band).min.y - (toon ? .005 : .32);
  const floor = new T.Mesh(new T.PlaneGeometry(24, 24), new T.ShadowMaterial({ opacity: toon ? .16 : .2, color: '#2a1d10' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = low; floor.receiveShadow = true; holder.add(floor);
  const key = new T.DirectionalLight('#fff3e4', toon ? 2.6 : 2.2); key.castShadow = true; key.shadow.bias = -.0005;
  key.shadow.mapSize.set(toon ? 2048 : 512, toon ? 2048 : 512); key.shadow.radius = toon ? 1 : 22; key.shadow.blurSamples = 24;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 30 });
  S.add(key, key.target);
  if (!toon) {
    const rim = new T.DirectionalLight('#ffd6b0', 1.1); rim.position.set(3.5, 2, -4); S.add(rim);
    const fill = new T.DirectionalLight('#fff0dc', .8); fill.position.set(-4, 2.5, 5); S.add(fill);
  }
  S.add(new T.AmbientLight('#ffffff', toon ? .55 : .18));
  /* the shadow light follows the piece across the page */
  const keyOff = toon ? new T.Vector3(-3, 7, 3.5) : new T.Vector3(-.6, 10, 1.2);
  return { S, holder, piece, ball, hl, key, keyOff, ballR };
}
const GEO = {};

function start() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hot = (getComputedStyle(document.documentElement).getPropertyValue('--dotc') || '').trim() || '#E0662C';
  GEO.band = ribbon(); GEO.ball = new T.SphereGeometry(.15, 64, 48);
  const mk = (cv, toon) => { const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0);
    r.shadowMap.enabled = true; r.shadowMap.type = toon ? T.BasicShadowMap : T.VSMShadowMap; return r; };
  const RR = mk(cvR, false), RT = mk(cvT, true);
  const real = scene(false, hot), draw = scene(true, hot);
  const pm = new T.PMREMGenerator(RR); real.S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; real.S.environmentIntensity = .85;
  const cam = new T.PerspectiveCamera(28, 1, .1, 100);
  const hero = document.getElementById('hero'), stage = hero.querySelector('.hero-st');

  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - Math.pow(1 - cl(x), 3), smooth = x => { x = cl(x); return x * x * (3 - 2 * x); };
  let W = 1, H = 1, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, sp = 0, home = { x: 0, y: 0, w: 1 }, end = 1; const t0 = performance.now();
  function size() {
    W = layer.clientWidth; H = layer.clientHeight; RR.setSize(W, H, false); RT.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    const r = box.getBoundingClientRect(), l = layer.getBoundingClientRect(); home = { x: r.left - l.left + r.width / 2, y: r.top - l.top + r.height / 2, w: Math.min(r.width, r.height || r.width) };
  }
  const tmp = new T.Vector3(), ndc = new T.Vector3(), dir = new T.Vector3();
  /* screen point (px) -> world point on the plane z = 0 */
  const toWorld = (x, y) => { ndc.set(x / W * 2 - 1, -(y / H) * 2 + 1, .5).unproject(cam); dir.copy(ndc).sub(cam.position).normalize(); const k = -cam.position.z / dir.z; return cam.position.clone().addScaledVector(dir, k); };
  const DIST = 9;
  function pose(o, t, intro, u, wp, scale, m) {
    const f = frameAt(u); tmp.copy(f.c).addScaledVector(f.face, TH + o.ballR * .96); o.ball.position.copy(tmp); o.ball.rotation.z = -u * R / o.ballR;
    if (o.hl) { o.hl.position.copy(o.ball.position).add(new T.Vector3(-.05, .06, .13)); o.hl.lookAt(cam.position); }
    o.holder.position.copy(wp); o.holder.scale.setScalar(scale * (.85 + .15 * intro));
    o.holder.rotation.y = t * .12 + sp * 2.2 + cx * .3 + (1 - intro) * 1.6;
    o.piece.position.y = Math.sin(t * .8) * .05 * m;
    o.key.position.copy(wp).add(o.keyOff); o.key.target.position.copy(wp);
  }
  function frame(now) {
    const t = still ? 3 : (now - t0) / 1000, intro = still ? 1 : ease(t / 2.4);
    const hr = hero.getBoundingClientRect(), p = cl(-hr.top / Math.max(1, hr.height - stage.clientHeight)); sp += (p - sp) * (still ? 1 : .1);
    cx += (tx - cx) * .04; cy += (ty - cy) * .04;
    const e = smooth(sp), phone = W < 720;
    /* path on screen: from its place in the hero, with the scroll and sideways to the other side */
    hero.style.setProperty('--p', sp.toFixed(3)); hero.style.setProperty('--q', cl((sp - .55) * 3).toFixed(3));
    const x0 = home.x, y0 = home.y, x1 = phone ? W * .5 : W * .34, y1 = phone ? H * .55 : H * .44;
    const sx = x0 + (x1 - x0) * e, sy = y0 + (y1 - y0) * e;
    cam.position.set(0, 1.2 + cy * .15, DIST); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const wp = toWorld(sx, sy); wp.y -= .55;
    const hv = 2 * DIST * Math.tan(cam.fov * Math.PI / 360), want = home.w * (phone ? .74 : .82) * (1 + .2 * e);
    const scale = want / H * hv / 3.3;
    const m = smooth((sp - .08) / .55);          // 0 = drawn, 1 = realistic
    const u = (t / 14) * Math.PI * 2 + .6;
    /* fade out as the dark section comes up */
    cvT.style.opacity = (1 - m).toFixed(3); cvR.style.opacity = m.toFixed(3);
    if (hr.bottom < 0) return;
    if (m < .999) { pose(draw, t, intro, u, wp, scale, m); RT.render(draw.S, cam); }
    if (m > .001) { pose(real, t, intro, u, wp, scale, m); RR.render(real.S, cam); }
  }
  function loop(now) { frame(now); raf = requestAnimationFrame(loop); }
  size(); frame(performance.now());
  if (!still) loop(performance.now()); else addEventListener('scroll', () => frame(performance.now()), { passive: true });
  addEventListener('resize', () => { size(); frame(performance.now()); });
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  requestAnimationFrame(() => layer.classList.add('on'));
}

if (box && layer && cvR && cvT) { try { start(); } catch (e) { box.classList.add('no3d'); } }
