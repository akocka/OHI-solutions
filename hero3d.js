/* OHI hero: a sculpture. An endless ribbon with one half twist (a Möbius loop), soft ivory ceramic,
   with a glossy orange ball that rolls along it forever, over both faces: built once, looked after always.
   The piece turns slowly; scrolling turns it further and lowers it a little. Soft shadow on the page.
   Transparent background. Reduced motion: drawn once, still. No WebGL: the space stays empty. */
import * as T from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const box = document.getElementById('h3d'), cv = document.getElementById('h3c');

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

function start() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const Rr = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  Rr.setPixelRatio(Math.min(devicePixelRatio, 2)); Rr.outputColorSpace = T.SRGBColorSpace;
  Rr.toneMapping = T.ACESFilmicToneMapping; Rr.toneMappingExposure = 1.05; Rr.setClearColor(0, 0);
  Rr.shadowMap.enabled = true;
  const S = new T.Scene();
  const pm = new T.PMREMGenerator(Rr); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .85;
  const cam = new T.PerspectiveCamera(28, 1, .1, 100);

  const hot = (getComputedStyle(document.documentElement).getPropertyValue('--dotc') || '').trim() || '#E0662C';
  const toon = new URLSearchParams(location.search).get('s') === 'toon';
  const ballR = .15;
  let bandMat, ballMat;
  if (toon) {
    /* anime look: three flat tones, ink outlines, crisp shadow */
    const ramp = new T.DataTexture(new Uint8Array([70, 64, 60, 255, 165, 160, 155, 255, 255, 255, 255, 255]), 3, 1); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
    bandMat = new T.MeshToonMaterial({ color: '#F6EEDF', gradientMap: ramp, side: T.DoubleSide });
    ballMat = new T.MeshToonMaterial({ color: hot, gradientMap: ramp });
  } else {
    /* glazed ceramic and a lacquered ball */
    bandMat = new T.MeshPhysicalMaterial({ color: '#F1EADF', roughness: .3, clearcoat: .9, clearcoatRoughness: .12, sheen: .25, sheenColor: new T.Color('#fff4e6'), side: T.DoubleSide });
    ballMat = new T.MeshPhysicalMaterial({ color: hot, roughness: .22, clearcoat: 1, clearcoatRoughness: .03 });
  }
  const band = new T.Mesh(ribbon(), bandMat); band.castShadow = true; band.receiveShadow = !toon;
  const ball = new T.Mesh(new T.SphereGeometry(ballR, 64, 48), ballMat); ball.castShadow = true;
  const piece = new T.Group(); piece.add(band, ball);
  const holder = new T.Group(); holder.add(piece); S.add(holder);
  piece.rotation.set(.35, 0, -.18);
  if (toon) {
    /* outlines: the same shapes, pushed out along their normals, drawn from the back in dark brown */
    const line = w => { const m = new T.MeshBasicMaterial({ color: '#2B2118', side: T.BackSide }); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normal * ${w};`); }; return m; };
    band.add(new T.Mesh(band.geometry, line(.014)));
    ball.add(new T.Mesh(ball.geometry, line(.012)));
    const hl = new T.Mesh(new T.CircleGeometry(.035, 24), new T.MeshBasicMaterial({ color: '#fff' })); hl.position.set(-.05, .07, ballR * .95); ball.userData.hl = hl; piece.add(hl);
  }
  /* rest the piece on the page: find its lowest point, ball path included */
  piece.updateMatrixWorld(true);
  const low = new T.Box3().setFromObject(band).min.y - (toon ? .005 : .32);
  Rr.shadowMap.type = toon ? T.BasicShadowMap : T.VSMShadowMap;
  /* (the ball may pass under the ribbon; the page itself is invisible, only its shadow shows) */
  const floor = new T.Mesh(new T.PlaneGeometry(24, 24), new T.ShadowMaterial({ opacity: toon ? .16 : .2, color: '#2a1d10' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = low; floor.receiveShadow = true; holder.add(floor);
  const key = new T.DirectionalLight('#fff3e4', toon ? 2.6 : 2.2); key.position.set(toon ? -3 : -.6, toon ? 7 : 10, toon ? 3.5 : 1.2); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = toon ? 1 : 22; key.shadow.blurSamples = 24; if (!toon) key.shadow.mapSize.set(512, 512); key.shadow.bias = -.0005; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 20 }); S.add(key);
  if (!toon) {
    /* a soft light straight from above gives the dark contact line where the ribbon touches the page */
    const top = new T.DirectionalLight('#ffffff', .7); top.position.set(0, 9, .4); top.castShadow = false;
    top.shadow.mapSize.set(2048, 2048); top.shadow.radius = 3; top.shadow.bias = -.0004; Object.assign(top.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 20 }); S.add(top);
    const rim = new T.DirectionalLight('#ffd6b0', 1.1); rim.position.set(3.5, 2, -4); S.add(rim);
    const fill = new T.DirectionalLight('#fff0dc', .8); fill.position.set(-4, 2.5, 5); S.add(fill);
  }
  S.add(new T.AmbientLight('#ffffff', toon ? .55 : .18));
  if (toon) S.environment = null;

  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - Math.pow(1 - cl(x), 3);
  let W = 1, H = 1, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, sp = 0; const t0 = performance.now();
  function size() { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; Rr.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  const tmp = new T.Vector3();
  function frame(now) {
    const t = still ? 3 : (now - t0) / 1000, intro = still ? 1 : ease(t / 2.4);
    const p = cl(scrollY / Math.max(1, innerHeight)); sp += (p - sp) * .08;
    cx += (tx - cx) * .04; cy += (ty - cy) * .04;
    /* the ball rolls once round the loop every 14 s; twice round brings it back to the same face */
    const u = (t / 14) * Math.PI * 2 + .6, f = frameAt(u);
    tmp.copy(f.c).addScaledVector(f.face, TH + ballR * .96); ball.position.copy(tmp);
    ball.rotation.z = -u * R / ballR;
    if (ball.userData.hl) { ball.userData.hl.position.copy(ball.position).add(new T.Vector3(-.05, .06, .13)); ball.userData.hl.lookAt(cam.position); }
    /* the piece: slow turn, scroll turns it further and lowers it, the mouse leans it */
    holder.rotation.y = t * .12 + sp * 1.2 + cx * .3 + (1 - intro) * 1.6;
    holder.position.y = -sp * .5 + (1 - intro) * -.3;
    piece.position.y = toon ? 0 : Math.sin(t * .8) * .05;
    holder.scale.setScalar(.85 + .15 * intro);
    const wide = W / H, dist = wide < .9 ? 9.8 : wide < 1.15 ? 8 : 7.2;
    cam.position.set(0, 1.7 + cy * .2, dist); cam.lookAt(0, -.6, 0);
    Rr.render(S, cam);
  }
  function loop(now) { frame(now); raf = requestAnimationFrame(loop); }
  size(); frame(performance.now());
  if (!still) new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); } else { cancelAnimationFrame(raf); raf = 0; } }).observe(box);
  addEventListener('resize', () => { size(); frame(performance.now()); });
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  requestAnimationFrame(() => box.classList.add('on'));
}

if (box && cv) { try { start(); } catch (e) { box.classList.add("no3d"); } }
