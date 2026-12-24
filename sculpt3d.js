/* Sign-up page: the OHI sculpture, live. An endless ivory ribbon (three half turns) with an orange ball that rolls
   along it forever: built once, looked after always. It turns slowly, floats and leans toward the pointer.
   Grab it and pull: the ribbon stretches like soft rubber where you hold it and wobbles back when you let go.
   Drag the empty space around it to spin it.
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
  const pos = [], idx = [], uv = [];
  for (let i = 0; i < N; i++) { const { c, wide, face } = frameAt(i / N * Math.PI * 2);
    sec.forEach((_, j) => uv.push(i / N, j / M));
    for (const [x, y] of sec) pos.push(c.x + wide.x * x + face.x * y, c.y + wide.y * x + face.y * y, c.z + wide.z * x + face.z * y); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + (j + 1) % M;
    /* the last ring joins the first one turned by half (the Möbius seam) */
    const ni = i + 1 === N ? 0 : i + 1, off = i + 1 === N ? M / 2 : 0;
    const c2 = ni * M + (j + off) % M, d2 = ni * M + (j + 1 + off) % M;
    idx.push(a, c2, b, b, c2, d2);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* a fine glaze texture so the ceramic isn't perfectly smooth (a normal map made from soft noise) */
function grain(n = 256) {
  const h = new Float32Array(n * n); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < h.length; i++) h[i] = rnd();
  for (let pass = 0; pass < 2; pass++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {   // blur twice: soft orange-peel, not sand
    let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += h[((y + dy + n) % n) * n + (x + dx + n) % n]; h[y * n + x] = s / 9; }
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const gx = (h[y * n + (x + 1) % n] - h[y * n + (x - 1 + n) % n]) * 6, gy = (h[((y + 1) % n) * n + x] - h[((y - 1 + n) % n) * n + x]) * 6;
    const l = Math.hypot(gx, gy, 1), i = (y * n + x) * 4;
    d[i] = (-gx / l * .5 + .5) * 255; d[i + 1] = (-gy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(8, 2); t.needsUpdate = true; return t;
}

function start(wrap) {
  const cv = document.createElement('canvas'); cv.className = 'au-3d'; cv.setAttribute('aria-hidden', 'true'); wrap.appendChild(cv);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  const phone = matchMedia('(max-width: 760px)').matches;
  r.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2));   // phones: a bit softer, much lighter on the GPU while scrolling r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.setClearColor(0, 0);
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene();
  S.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
  /* three looks it moves through: cartoon (flat colours, ink outline) -> polished metal -> realistic glazed ceramic -> again.
     ?forma=anime | metal | ceramica holds one look. */
  let key = null, rim = null;
  const look = (new URLSearchParams(location.search).get('forma') || wrap.dataset.look || '').toLowerCase();
  const bandMat = new T.MeshPhysicalMaterial({ color: '#E9E1D3', roughness: .46, clearcoat: .55, clearcoatRoughness: .14, sheen: .15, sheenColor: new T.Color('#fff2e0'),
    normalMap: grain(), normalScale: new T.Vector2(.09, .09), side: T.DoubleSide });
  const band = new T.Mesh(ribbon(), bandMat); band.castShadow = band.receiveShadow = true;
  const steps = new Uint8Array([90, 175, 255]), grad = new T.DataTexture(steps, 3, 1, T.RedFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
  const toonMat = new T.MeshToonMaterial({ color: '#F3ECE1', gradientMap: grad, side: T.DoubleSide, transparent: true });
  const toon = new T.Mesh(band.geometry, toonMat);
  const inkMat = new T.MeshBasicMaterial({ color: '#2A251B', side: T.BackSide, transparent: true });
  inkMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * 0.03;'); };
  const ink = new T.Mesh(band.geometry, inkMat);
  const CER = { c: new T.Color('#E9E1D3'), m: 0, r: .46 }, MET = { c: new T.Color('#E8D4B2'), m: 1, r: .2 };
  let wT = -1, wM = -1;   // -1 forces the first setLook; weights: cartoon, metal (ceramic is what is left)
  function setLook(t, m) {
    wT = t; wM = m;
    bandMat.color.copy(CER.c).lerp(MET.c, m); bandMat.metalness = m; bandMat.roughness = CER.r + (MET.r - CER.r) * m;
    bandMat.normalScale.setScalar(.09 * (1 - m)); bandMat.sheen = .15 * (1 - m);
    const fade = t > .001 && t < .999;
    bandMat.transparent = fade; bandMat.opacity = 1 - t; bandMat.depthWrite = !fade || t < .5;
    toonMat.opacity = inkMat.opacity = t; toon.visible = ink.visible = t > .001; band.visible = t < .999;
    r.toneMappingExposure = .92 + .08 * m; S.environmentIntensity = .7 + .8 * m;
    if (key) { key.intensity = 2.8 - 1.2 * m; rim.intensity = 1.1 + .3 * m; }
  }
  /* the cycle: hold, morph, hold, morph… */
  const HOLD = 3.2, MORPH = 1.4, LOOP = 3 * (HOLD + MORPH);
  function lookAt(t) {
    if (look === 'anime') return [1, 0]; if (look === 'metal') return [0, 1]; if (look === 'ceramica' || look === 'ceramic') return [0, 0];
    const x = t % LOOP, seg = Math.floor(x / (HOLD + MORPH)), k = Math.max(0, (x - seg * (HOLD + MORPH) - HOLD) / MORPH), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    if (seg === 0) return [1 - e, e];          // cartoon -> metal
    if (seg === 1) return [0, 1 - e];          // metal -> ceramic
    return [e, 0];                             // ceramic -> cartoon
  }
  const ballR = .15, ball = new T.Mesh(new T.SphereGeometry(ballR, 64, 48), new T.MeshPhysicalMaterial({ color: '#D9601F', roughness: .28, clearcoat: 1, clearcoatRoughness: .04 }));
  ball.castShadow = ball.receiveShadow = true;
  const piece = new T.Group(); piece.add(band, toon, ink, ball); piece.rotation.set(.35, 0, -.18);
  const holder = new T.Group(); holder.add(piece); S.add(holder);
  /* light: a strong soft key that casts real shadows (the ribbon shades itself), a warm rim, a little fill */
  key = new T.DirectionalLight('#fff1df', 2.8); key.position.set(-3, 6, 4); key.castShadow = true;
  key.shadow.mapSize.set(phone ? 512 : 1024, phone ? 512 : 1024); key.shadow.radius = 6; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 });
  rim = new T.DirectionalLight('#ffb27a', 1.1); rim.position.set(3.5, 2, -4);
  const fill = new T.DirectionalLight('#fff0dc', .45); fill.position.set(-4, 2.5, 5);
  S.add(key, rim, fill, new T.AmbientLight('#ffffff', .08));
  /* the floor it hovers over: invisible, it only catches a soft shadow */
  const floor = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: .16 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  const cam = new T.PerspectiveCamera(28, 1, .1, 100); cam.position.set(0, 1.4, 9); cam.lookAt(0, 0, 0);
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, last = performance.now(), spin = 0, spinV = 0; const t0 = performance.now();
  let fw = 0, fh = 0;
  /* only rebuild the drawing surface when the box really changed size (phones fire resize when the address bar moves) */
  const fit = () => { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h || (w === fw && h === fh)) return; fw = w; fh = h; r.setSize(w, h, false); cam.aspect = w / h;
    /* keep the whole loop in view whatever the box shape (a little room for stretching) */
    const need = w < 600 ? 3.5 : 4.3, vf = 2 * 9 * Math.tan(cam.fov * Math.PI / 360); holder.scale.setScalar(Math.min(vf, vf * cam.aspect) / need); floor.position.y = -1.05 * holder.scale.x; cam.updateProjectionMatrix(); };

  /* stretch: vertices near the grabbed point follow the pointer, weighted by distance; a spring brings them back */
  const P = band.geometry.attributes.position, base = Float32Array.from(P.array), SIG2 = .9 * .9;
  const grab = new T.Vector3(), want = new T.Vector3(), cur = new T.Vector3(), vel = new T.Vector3();
  let mode = 0, pid = null, px = 0, py = 0, dirty = false;   // mode 0 idle, 1 stretching, 2 spinning
  const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(), hitW = new T.Vector3(), tv = new T.Vector3();
  const toNdc = e => { const b = cv.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); };
  const deform = () => {
    const a = P.array, k = cur.lengthSq() > 1e-7;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i], y = base[i + 1], z = base[i + 2];
      if (!k) { a[i] = x; a[i + 1] = y; a[i + 2] = z; continue; }
      const dx = x - grab.x, dy = y - grab.y, dz = z - grab.z, w = Math.exp(-(dx * dx + dy * dy + dz * dz) / SIG2);
      a[i] = x + cur.x * w; a[i + 1] = y + cur.y * w; a[i + 2] = z + cur.z * w;
    }
    P.needsUpdate = true; band.geometry.computeVertexNormals(); band.geometry.computeBoundingSphere();
  };
  /* touch screens: an up/down swipe scrolls the page (the browser cancels the grab); sideways drags still stretch and spin */
  cv.style.touchAction = matchMedia('(pointer: coarse)').matches ? 'pan-y' : 'none'; cv.style.pointerEvents = 'auto'; cv.style.cursor = 'grab';
  cv.addEventListener('pointerdown', e => {
    toNdc(e); ray.setFromCamera(ndc, cam); const hit = ray.intersectObject(band)[0];
    pid = e.pointerId; cv.setPointerCapture(pid); px = e.clientX; py = e.clientY; cv.style.cursor = 'grabbing';
    if (hit) { mode = 1; grab.copy(band.worldToLocal(hit.point.clone())).sub(cur); vel.set(0, 0, 0);
      plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(tv).negate(), hit.point); } else mode = 2;
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    if (mode === 2) { spinV = (e.clientX - px) * .012; spin += spinV; px = e.clientX; py = e.clientY; return; }
    toNdc(e); ray.setFromCamera(ndc, cam);
    if (ray.ray.intersectPlane(plane, hitW)) { want.copy(band.worldToLocal(hitW.clone())).sub(grab); if (want.length() > 1.7) want.setLength(1.7); }
  });
  const drop = e => { if (e.pointerId !== pid) return; mode = 0; pid = null; want.set(0, 0, 0); cv.style.cursor = 'grab'; };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);

  const tmp = new T.Vector3(), bw = new T.Vector3();
  function frame(now) {
    const t = still ? 3 : (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000), intro = still ? 1 : 1 - Math.pow(1 - Math.min(1, t / 2.4), 3); last = now;
    cx += (tx - cx) * .06; cy += (ty - cy) * .06;
    /* the stretch: follows the hand while held, then a soft wobbly spring home */
    if (mode === 1) { cur.lerp(want, .35); vel.set(0, 0, 0); dirty = true; }
    else if (dirty) { vel.addScaledVector(tv.copy(cur).negate(), .14).multiplyScalar(.86); cur.add(vel);
      if (cur.lengthSq() < 1e-6 && vel.lengthSq() < 1e-7) { cur.set(0, 0, 0); dirty = false; } }
    if (dirty || cur.lengthSq() > 0) deform();
    if (mode !== 2) { spinV *= .95; spin += spinV; }
    if (mode === 0 && !still) spin += dt * .16;
    const u = (t / 14) * Math.PI * 2 + .6, f = frameAt(u);
    tmp.copy(f.c).addScaledVector(f.face, TH + ballR * .96);
    bw.subVectors(tmp, grab); tmp.addScaledVector(cur, Math.exp(-bw.lengthSq() / SIG2));
    ball.position.copy(tmp); ball.rotation.z = -u * R / ballR;
    /* follows the pointer: leans and drifts toward it */
    holder.rotation.y = spin + cx * .9 + (1 - intro) * 1.8; holder.rotation.x = cy * .55;
    holder.position.x = cx * .5; holder.position.y = -cy * .3;
    piece.position.y = Math.sin(t * .8) * .06;
    const L = still && !look ? [0, 0] : lookAt(t); if (Math.abs(L[0] - wT) > 1e-4 || Math.abs(L[1] - wM) > 1e-4) setLook(L[0], L[1]);
    cv.style.opacity = intro.toFixed(3);
    r.render(S, cam);
  }
  /* skip all work while the box is hidden (e.g. the login screen is closed) */
  let shown = true;
  /* and while it is scrolled out of view */
  let onScreen = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; }, { rootMargin: '120px' }).observe(wrap);
  const loop = now => { const vis = onScreen && wrap.getClientRects().length > 0 && !(phone && wrap.closest('.hz') && scrollY > wrap.closest('.hz').offsetHeight);   /* on phones the next section covers it: stop drawing */ if (vis) { if (!shown) fit(); frame(now); } shown = vis; raf = requestAnimationFrame(loop); };
  fit();
  /* prepare all three looks up front, so switching look mid-scroll never stalls to build them */
  toon.visible = ink.visible = band.visible = true; try { r.compile(S, cam); } catch (e) { /* older three.js: compiles on first draw */ }
  wT = wM = -1; frame(performance.now());
  if (!still) raf = requestAnimationFrame(loop);
  else ['pointermove', 'pointerup'].forEach(n => cv.addEventListener(n, () => requestAnimationFrame(frame)));
  addEventListener('resize', () => { const w = fw, h = fh; fit(); if (fw !== w || fh !== h) frame(performance.now()); });
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && !still) raf = requestAnimationFrame(loop); });
  wrap.classList.add('on');
}
const mount = w => { if (!w || w.dataset.on || !w.getClientRects().length) return; w.dataset.on = 1; try { start(w); } catch (e) { /* no WebGL: the picture stays */ } };
window.OHI3D = Object.assign(window.OHI3D || {}, { sculpt: mount });
const run = () => document.querySelectorAll('[data-sculpt]').forEach(mount);
if (document.readyState === 'complete') run(); else addEventListener('load', run);
