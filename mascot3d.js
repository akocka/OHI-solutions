/* The OHI character "Ohi" (concept), live: a soft cream figure shaped like the O of OHI, with the two linked brackets
   on its belly and the orange ball floating above it. Waves, blinks and hops on a slow loop. Transparent background. */
import * as T from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';
function start(wrap) {
const P = new URLSearchParams(''), BG = 'none';
const r = new T.WebGLRenderer({ antialias: true, alpha: true });
r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setClearColor(0, 0); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
r.shadowMap.enabled = true; r.shadowMap.type = T.VSMShadowMap; r.domElement.className = 'au-3d'; r.domElement.setAttribute('aria-hidden', 'true'); wrap.appendChild(r.domElement);
const S = new T.Scene(); if (BG !== 'none') S.background = new T.Color(BG);
S.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .7;
const cam = new T.PerspectiveCamera(26, 1, .1, 100);
const CREAM = '#F2E4CF', INK = '#2B2118', ORANGE = '#E0662C';
const vinyl = c => new T.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .55, clearcoatRoughness: .25, sheen: .4, sheenColor: new T.Color('#fff1e0') });
const gloss = c => new T.MeshPhysicalMaterial({ color: c, roughness: .18, clearcoat: 1, clearcoatRoughness: .04 });
/* body: a soft rounded square (squircle) like the O in OHI */
function squircle(w, h, d, p) {
  const g = new T.SphereGeometry(1, 128, 96), a = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const f = x => Math.sign(x) * Math.pow(Math.abs(x), p);
    let y = f(v.y) * h; if (y < 0) y *= .93; a.setXYZ(i, f(v.x) * w * (1 - .06 * Math.max(0, v.y)), y, f(v.z) * d); }
  g.computeVertexNormals(); return g;
}
const W = .78, H = .86, D = .62;
const ch = new T.Group(); S.add(ch);
const body = new T.Mesh(squircle(W, H, D, .62), vinyl(CREAM)); body.castShadow = true; ch.add(body);
const front = D * .97;  // z of the flat-ish face
/* face parts */
const face = new T.Group(); face.position.z = front; ch.add(face);
const eyeMat = gloss(INK), hlMat = new T.MeshBasicMaterial({ color: '#fff' }), dark = new T.MeshStandardMaterial({ color: INK, roughness: .5 });
function eye(x) {
  const g = new T.Group(); g.position.set(x, .2, 0);
  const dot = new T.Mesh(new T.SphereGeometry(1, 32, 24), eyeMat); dot.scale.set(.075, .1, .05); g.add(dot);
  const h1 = new T.Mesh(new T.SphereGeometry(.024, 16, 12), hlMat); h1.position.set(-.022, .035, .045); g.add(h1);
  const h2 = new T.Mesh(new T.SphereGeometry(.011, 12, 8), hlMat); h2.position.set(.025, -.03, .045); g.add(h2);
  const arc = new T.Mesh(new T.TorusGeometry(.065, .017, 12, 32, Math.PI), dark); arc.position.y = -.02; g.add(arc);
  g.userData = { dot, h1, h2, arc }; face.add(g); return g;
}
const eL = eye(-.25), eR = eye(.25);
const smile = new T.Mesh(new T.TorusGeometry(.07, .016, 12, 32, Math.PI), dark); smile.rotation.z = Math.PI; smile.position.set(0, .0, .01); face.add(smile);
const oMouth = new T.Mesh(new T.SphereGeometry(1, 24, 16), dark); oMouth.scale.set(.05, .065, .03); oMouth.position.set(0, -.02, 0); face.add(oMouth);
const cheekMat = new T.MeshStandardMaterial({ color: ORANGE, roughness: .8, transparent: true, opacity: .55 });
[-.4, .4].forEach(x => { const c = new T.Mesh(new T.SphereGeometry(1, 24, 16), cheekMat); c.scale.set(.07, .04, .02); c.position.set(x, .04, -.012); face.add(c); });
/* belly: the two linked brackets of the logo, in orange */
const logo = new T.Group(); logo.position.set(0, -.36, front - .01); ch.add(logo);
function tube(parts) { const cp = new T.CurvePath(); parts.forEach(p => cp.add(p)); return new T.Mesh(new T.TubeGeometry(cp, 120, .032, 14, false), gloss(ORANGE)); }
const s = .0042, V = (x, y) => new T.Vector3((x - 50) * s, -(y - 50) * s, 0);
const L3 = (a, b) => new T.LineCurve3(V(...a), V(...b)), Q3 = (a, c, b) => new T.QuadraticBezierCurve3(V(...a), V(...c), V(...b));
logo.add(tube([L3([62, 14], [24, 14]), Q3([24, 14], [14, 14], [14, 24]), L3([14, 24], [14, 58]), Q3([14, 58], [14, 68], [24, 68]), L3([24, 68], [40, 68])]));
logo.add(tube([L3([38, 86], [76, 86]), Q3([76, 86], [86, 86], [86, 76]), L3([86, 76], [86, 42]), Q3([86, 42], [86, 32], [76, 32]), L3([76, 32], [60, 32])]));
logo.children.forEach(m => { m.material = gloss(ORANGE); });
logo.children[0].material = gloss(INK);
/* arms and feet */
const limb = vinyl(CREAM);
function arm(side) { const piv = new T.Group(); piv.position.set(side * (W - .04), -.08, 0); const m = new T.Mesh(new T.CapsuleGeometry(.105, .26, 12, 24), limb); m.position.y = -.2; m.castShadow = true; piv.add(m); ch.add(piv); return piv; }
const aL = arm(-1), aR = arm(1);
[-.3, .3].forEach(x => { const f = new T.Mesh(new T.SphereGeometry(1, 32, 24), vinyl('#EADFCF')); f.scale.set(.17, .1, .2); f.position.set(x, -H * .93, .08); f.castShadow = true; ch.add(f); });
/* the orange moon: the ball from the OHI sculpture */
const ball = new T.Mesh(new T.SphereGeometry(.15, 48, 32), gloss(ORANGE)); ball.castShadow = true; ch.add(ball);
/* light, floor */
const key = new T.DirectionalLight('#fff3e4', 2.4); key.position.set(-2.5, 4.5, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 14; key.shadow.blurSamples = 20;
Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); S.add(key);
const rim = new T.DirectionalLight('#ffc79a', 1.4); rim.position.set(3, 2.5, -3); S.add(rim);
S.add(new T.AmbientLight('#ffffff', .25));
const floor = new T.Mesh(new T.CircleGeometry(1.6, 64), new T.ShadowMaterial({ opacity: .18, color: '#2a1d10' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -H * 1.02; floor.receiveShadow = true; S.add(floor);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now();
  function frame(now) {
    const t = still ? 2.4 : (now - t0) / 1000, ph = t % 6, waving = ph > 1.8 && ph < 3.4, happy = ph > 3.7 && ph < 4.6;
    ch.rotation.y = -.25 + Math.sin(t * .9) * .28; ch.position.y = ph < 1.1 ? Math.abs(Math.sin(t * 5.7)) * .1 : 0;
    [eL, eR].forEach(e => { const u = e.userData, mode = happy ? 'happy' : 'dot'; u.dot.visible = u.h1.visible = u.h2.visible = mode === 'dot'; u.arc.visible = mode === 'happy';
      u.dot.scale.y = .1 * (ph > 5.2 && ph < 5.35 ? .12 : 1); });
    smile.visible = !waving; oMouth.visible = waving;
    aL.rotation.z = -(happy ? .9 : .35); aR.rotation.z = waving ? 2.4 + Math.sin(t * 9) * .35 : happy ? .9 : .35;
    const ba = t * 1.6; ball.position.set(.32 * Math.cos(ba), H + .3 + Math.sin(t * 2) * .05, .32 * Math.sin(ba) + .05);
    cam.position.set(0, .55, 6.2); cam.lookAt(0, .22, 0);
    r.render(S, cam);
  }
  const fit = () => { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1.1 ? 26 / Math.min(1, w / h * .95) : 26; cam.updateProjectionMatrix(); };
  let raf = 0; const loop = now => { frame(now); raf = requestAnimationFrame(loop); };
  fit(); frame(performance.now()); if (!still) raf = requestAnimationFrame(loop);
  addEventListener('resize', () => { fit(); frame(performance.now()); });
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && !still) raf = requestAnimationFrame(loop); });
}
const mount = w => { if (!w || w.dataset.on || !w.getClientRects().length) return; w.dataset.on = 1; try { start(w); } catch (e) { /* no WebGL */ } };
window.OHI3D = Object.assign(window.OHI3D || {}, { mascot: mount });
document.querySelectorAll('[data-mascot]').forEach(mount);
