import { WebGLRenderer, Scene, PerspectiveCamera, Group, Box3, Vector3, PMREMGenerator, Mesh, SphereGeometry, PlaneGeometry, MeshBasicMaterial, Color, DirectionalLight, ACESFilmicToneMapping, SRGBColorSpace, BackSide, DoubleSide } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
/* one real 3D model over the page; the site tells it where to stand for the current scroll */
async function mount(cv, url) {
  const R = new WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); R.toneMapping = ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.outputColorSpace = SRGBColorSpace;
  const S = new Scene(), C = new PerspectiveCamera(26, 1, .1, 100), D = 5 / Math.tan(13 * Math.PI / 180); C.position.z = D;
  const st = new Scene(); st.add(new Mesh(new SphereGeometry(20, 24, 12), new MeshBasicMaterial({ color: new Color('#8f8a84').multiplyScalar(.75), side: BackSide })));
  for (const [w, h, x, y, z, c, k] of [[9, 7, -9, 9, 6, '#fff3e0', 9], [4, 10, 12, 3, 3, '#dfe9ff', 3.4], [12, 3, 0, -3, 13, '#ffffff', 1.1], [3, 9, 6, 4, -12, '#ffffff', 6], [18, 18, 0, -12, 0, '#4a3a2c', .5]]) { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); }
  S.environment = new PMREMGenerator(R).fromScene(st, .02).texture; const l = new DirectionalLight('#fff1dc', 2.1); l.position.set(-4, 6, 6); S.add(l);
  const g = await new GLTFLoader().loadAsync(url), o = g.scene; o.traverse(n => { if (n.isLight) n.visible = false; if (n.isMesh) { n.frustumCulled = false; for (const m of [].concat(n.material)) { if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = .32; m.roughness = Math.min(m.roughness, .08); m.depthWrite = false; } } } });
  const b = new Box3().setFromObject(o), c = b.getCenter(new Vector3()), s = b.getSize(new Vector3()), k = 1 / Math.max(s.y * 1.15, Math.hypot(s.x, s.z) * .86); o.position.sub(c); const inn = new Group(); inn.add(o); const G = new Group(); inn.scale.setScalar(k); G.add(inn); S.add(G);
  let w = 0, h = 0, blank = false; const rad = Math.PI / 180;
  const draw = (P, idle, W, H) => { if (!P || P.k < .01) { if (!blank) { R.clear(); blank = true; } return; } blank = false; if (W !== w || H !== h) { w = W; h = H; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, 1700 / Math.max(W, H))); R.setSize(W, H, false); C.aspect = W / H; C.updateProjectionMatrix(); } const a = W / H; G.position.set((P.x - .5) * 10 * a, (.5 - P.y) * 10, 0); G.scale.setScalar(P.s * 10 * Math.min(1, a * .95) * (.2 + .8 * P.k)); G.rotation.set(P.rx * rad, (P.ry + idle) * rad, 0); cv.style.opacity = Math.min(1, P.k * 2.2); R.render(S, C); };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cv.style.display = 'none'; });
  return { draw, scene: S, snap: (P, W, H) => { draw(P, 0, W, H); return cv.toDataURL('image/webp', .9); } };
}
window.OHI3D = { mount };
