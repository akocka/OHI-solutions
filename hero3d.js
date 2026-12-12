/* OHI hero: a real laptop and phone in 3D, showing a site made by OHI.
   As you scroll the hero, the camera turns around the devices and they sink with the page; on load they settle in.
   Transparent background, so the page's orange shows through. Off for reduced motion (stays still, still visible). */
import * as T from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const box = document.getElementById('h3d'), cv = document.getElementById('h3c'), sec = document.getElementById('hero');
if (box && cv) { try { start(); } catch (e) { box.classList.add('no3d'); } }

function start() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setClearColor(0x000000, 0);
  const S = new T.Scene();
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .7;
  const cam = new T.PerspectiveCamera(30, 1, .05, 60);
  const ld = new T.TextureLoader();
  const tex = src => { const t = ld.load(src, () => draw()); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  const rr = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const slab = (w, d, th, r, m) => { const g = new T.ExtrudeGeometry(rr(w, d, r), { depth: th, bevelEnabled: true, bevelThickness: th * .25, bevelSize: Math.min(r * .4, th * .3), bevelSegments: 4, curveSegments: 16 }); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, m); o.castShadow = true; return o; };
  const plane = (w, h, r, m) => { const g = new T.ShapeGeometry(rr(w, h, r)); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return new T.Mesh(g, m); };
  const keys = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#1c1d20'; g.fillRect(0, 0, 1024, 512); const kw = 1024 / 15.4;
    [14, 14, 13, 12, 9].forEach((n, ri) => { const y = 12 + ri * 488 / 5.6; let x = 12 + (15 - n) * kw / 2 * (ri === 4 ? 0 : .3); for (let k = 0; k < n; k++) { const w = ri === 4 && k === 4 ? kw * 5 : kw - 8; g.fillStyle = '#0e0e10'; g.beginPath(); g.roundRect(x, y, w, 488 / 5.6 - 10, 6); g.fill(); x += w + 8; } });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();

  const alu = new T.MeshPhysicalMaterial({ color: '#c6c8cc', metalness: 1, roughness: .42 });
  const dark = new T.MeshPhysicalMaterial({ color: '#2a2b2f', metalness: .85, roughness: .4 });
  const blk = new T.MeshPhysicalMaterial({ color: '#050505', roughness: .15, clearcoat: .6 });
  const G = new T.Group(); S.add(G);
  /* laptop */
  const LW = 3.4, LD = 2.36, lap = new T.Group(); G.add(lap);
  lap.add(slab(LW, LD, .07, .12, alu));
  const kb = new T.Mesh(new T.PlaneGeometry(LW * .86, LD * .42), new T.MeshStandardMaterial({ map: keys, roughness: .7 })); kb.rotation.x = -Math.PI / 2; kb.position.set(0, .106, -LD * .16); lap.add(kb);
  const tp = new T.Mesh(new T.PlaneGeometry(LW * .36, LD * .3), new T.MeshPhysicalMaterial({ color: '#b8babe', metalness: 1, roughness: .25 })); tp.rotation.x = -Math.PI / 2; tp.position.set(0, .105, LD * .26); lap.add(tp);
  const hinge = new T.Mesh(new T.CylinderGeometry(.045, .045, LW * .78, 24), dark); hinge.rotation.z = Math.PI / 2; hinge.position.set(0, .1, -LD / 2 + .03); lap.add(hinge);
  const lid = new T.Group(); lid.position.set(0, .09, -LD / 2 + .02); lap.add(lid);
  const lb = slab(LW, LD, .045, .12, alu); lb.rotation.x = Math.PI / 2; lb.position.set(0, LD / 2, -.05); lid.add(lb);
  const bz = plane(LW - .03, LD - .03, .1, blk); bz.position.set(0, LD / 2, .058); lid.add(bz);
  const SW = LW - .14, SH = SW / 1.6;
  const scr = plane(SW, SH, .05, new T.MeshBasicMaterial({ map: tex('/img/hero-lap.webp'), toneMapped: false })); scr.position.set(0, LD / 2 + .01, .06); lid.add(scr);
  lid.rotation.x = -.3;
  /* phone, leaning beside it */
  const ph = new T.Group(); G.add(ph);
  const PW = .78, PH = 1.62;
  const pb = slab(PW, PH, .07, .13, dark); pb.rotation.x = Math.PI / 2; ph.add(pb);
  const pg = plane(PW - .02, PH - .02, .12, blk); pg.position.z = .096; ph.add(pg);
  const ps = plane(PW - .08, PH - .08, .1, new T.MeshBasicMaterial({ map: tex('/img/hero-ph.webp'), toneMapped: false })); ps.position.z = .098; ph.add(ps);
  const isl = plane(.2, .06, .03, new T.MeshBasicMaterial({ color: '#000' })); isl.position.set(0, PH / 2 - .1, .1); ph.add(isl);
  ph.position.set(2.45, .84, .5); ph.rotation.set(-.18, -.45, 0);
  const st = slab(.5, .34, .05, .06, dark); st.position.set(2.45, 0, .6); G.add(st);
  /* soft shadow on the page itself */
  const fl = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: .28 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl);
  G.position.x = -.6;
  /* lights */
  const key = new T.DirectionalLight('#fff4e8', 2.4); key.position.set(-4, 9, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; key.shadow.bias = -.0003;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); S.add(key);
  const rim = new T.DirectionalLight('#ffe2cc', .7); rim.position.set(5, 3, -6); S.add(rim);

  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), io = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, oE = x => x >= 1 ? 1 : 1 - 2 ** (-10 * x);
  const target = new T.Vector3(.3, .7, -.3);
  let W = 1, H = 1, t0 = performance.now(), mx = 0, my = 0, raf = 0;
  function size() { W = box.clientWidth; H = box.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W / H < .9 ? 46 : 30; cam.updateProjectionMatrix(); }
  function draw() {
    const r = sec.getBoundingClientRect(), p = still ? 0 : cl(-r.top / Math.max(1, r.height - innerHeight));
    const intro = still ? 1 : oE(cl((performance.now() - t0) / 1600));
    /* orbit: from a low three-quarter view, around to the front, then a little past; the devices sink as the page scrolls */
    const ang = (-38 + 70 * io(p)) * Math.PI / 180 + mx * .12, el = .26 - .1 * io(p) + my * .05;
    const dist = (W / H < 1 ? 10.8 : 7.6) * (1.12 - .12 * intro) * (1 + .08 * p);
    cam.position.set(target.x + Math.sin(ang) * dist * Math.cos(el), target.y + Math.sin(el) * dist + 1.2, target.z + Math.cos(ang) * dist * Math.cos(el));
    cam.lookAt(target.x, target.y + p * .9, target.z);
    G.rotation.y = (1 - intro) * -.5;
    R.render(S, cam);
  }
  function loop() { draw(); raf = requestAnimationFrame(loop); }
  size(); draw();
  const io2 = new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!raf) loop(); } else { cancelAnimationFrame(raf); raf = 0; } });
  io2.observe(box);
  addEventListener('resize', () => { size(); draw(); });
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  box.classList.add('on');
}
