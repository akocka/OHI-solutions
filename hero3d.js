/* OHI hero: the glossy 3D sculpture (dark lacquered metal knot, violet-pink sheen, orbiting light).
   On load it grows in and unwinds; then it keeps turning slowly. Scrolling the hero turns it further
   and carries it down the screen while the headline stays put. Leans toward the mouse / phone tilt.
   Transparent background (the page orange shows through). Reduced motion: drawn once, still. */
import * as T from './vendor/three/three.module.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const box = document.getElementById('h3d'), cv = document.getElementById('h3c'), sec = document.getElementById('hero');
if (box && cv) { try { start(); } catch (e) { box.classList.add('no3d'); } }

function start() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 720;
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 2)); R.outputColorSpace = T.SRGBColorSpace;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.setClearColor(0x000000, 0);
  const S = new T.Scene();
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const cam = new T.PerspectiveCamera(32, 1, .1, 100); cam.position.set(0, 0, 10.2);

  /* the sculpture: smooth trefoil knot, dark lacquer with a thin-film sheen */
  const geo = new T.TorusKnotGeometry(1.55, .52, small ? 240 : 380, small ? 40 : 60, 2, 3);
  const mat = new T.MeshPhysicalMaterial({
    color: 0x1a1226, metalness: .6, roughness: .14, clearcoat: 1, clearcoatRoughness: .06,
    iridescence: .7, iridescenceIOR: 1.45, iridescenceThicknessRange: [380, 480], envMapIntensity: 1.1
  });
  /* the surface breathes (waves along the knot) and a violet rim glows at the edges */
  const U = { uTime: { value: 0 }, uAmp: { value: small ? .07 : .09 }, uRim: { value: new T.Color(0x9A46DE) }, uRimI: { value: 1.1 }, uPulse: { value: 0 } };
  mat.onBeforeCompile = sh => {
    Object.keys(U).forEach(k => { sh.uniforms[k] = U[k]; });
    sh.vertexShader = 'uniform float uTime; uniform float uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n  float w = sin(position.x * 1.7 + uTime * 1.3) * sin(position.y * 1.5 - uTime * 1.0) * sin(position.z * 1.9 + uTime * 0.8);\n  transformed += normal * w * uAmp;');
    sh.fragmentShader = 'uniform vec3 uRim; uniform float uRimI; uniform float uPulse;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  float fres = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.6);\n  totalEmissiveRadiance += mix(uRim, vec3(0.78, 0.64, 0.95), fres) * fres * (uRimI + uPulse);');
  };
  const knot = new T.Mesh(geo, mat);
  const G = new T.Group(); G.add(knot); S.add(G);

  /* a small violet light orbits the knot and sweeps a highlight across it */
  const orbit = new T.PointLight(0xb46cff, small ? 45 : 70, 9);
  orbit.add(new T.Mesh(new T.SphereGeometry(.045, 16, 16), new T.MeshBasicMaterial({ color: 0xe9d6ff })));
  G.add(orbit);
  /* studio lights: violet key, lilac fill, warm orange rim from the page */
  const key = new T.PointLight(0x9A46DE, 70, 30); key.position.set(-4, 3, 5); S.add(key);
  const fill = new T.PointLight(0xC8A4F2, 40, 30); fill.position.set(4, -2, 4); S.add(fill);
  const rim = new T.DirectionalLight(0xff8a3d, 1.8); rim.position.set(3, 4, -4); S.add(rim);

  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - Math.pow(1 - cl(x), 4), io = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
  let W = 1, H = 1, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, sp = 0;
  const t0 = performance.now();
  /* how much world space one screen height is at the knot's depth, so "down the screen" is exact */
  const worldH = () => 2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.z;
  function size() { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }

  function frame(now) {
    const t = still ? 0 : (now - t0) / 1000, intro = still ? 1 : ease(t / 2.2);
    const r = sec.getBoundingClientRect(), p = still ? 0 : cl(-r.top / Math.max(1, r.height - innerHeight));
    sp += (p - sp) * .12;                       // smooth the scroll so the turn glides
    cx += (tx - cx) * .05; cy += (ty - cy) * .05;
    U.uTime.value = t; U.uPulse.value = .45 * (.5 + .5 * Math.sin(t * 1.6));
    const fit = Math.min(1, (W / H) / 1.1);       // narrow screens: keep the whole knot in frame
    G.scale.setScalar((small ? .78 : 1.18) * Math.max(.62, fit) * (.6 + .4 * intro));
    /* turning: idle spin + a big scroll-driven turn (one and a half turns over the hero) */
    knot.rotation.x = .5 + t * .14 + (1 - intro) * 2.4 + io(sp) * Math.PI * 1.1;
    knot.rotation.y = .7 + t * .2 + io(sp) * Math.PI * 1.9;
    knot.rotation.z = Math.sin(t * .35) * .25 + sp * .6;
    G.rotation.y = cx * .8; G.rotation.x = cy * .5;
    /* moving down: starts a little high, travels down about half the canvas height as you scroll */
    G.position.y = Math.sin(t * .7) * .1 + worldH() * (.04 - .5 * io(sp));
    G.position.x = small ? 0 : worldH() * cam.aspect * .12 * (1 - sp);
    box.style.setProperty('--hy', (50 - G.position.y / worldH() * 100).toFixed(2) + '%'); box.style.setProperty('--hx', (50 + G.position.x / (worldH() * cam.aspect) * 100).toFixed(2) + '%');
    const a = t * .9; orbit.position.set(Math.cos(a) * 2.3, Math.sin(a * 1.3) * 1.0, Math.sin(a) * 2.3);
    R.render(S, cam);
  }
  function loop(now) { frame(now); raf = requestAnimationFrame(loop); }
  size(); frame(performance.now());
  if (!still) new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); } else { cancelAnimationFrame(raf); raf = 0; } }).observe(sec);
  addEventListener('resize', () => { size(); frame(performance.now()); });
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; tx = cl(e.gamma / 60, -.5, .5); ty = cl((e.beta - 45) / 90, -.5, .5); }, { passive: true });
  requestAnimationFrame(() => box.classList.add('on'));
}
