/* OHI · the 3D sculpture behind the hero.
   A glossy navy knot with a violet-pink sheen, lit like a studio object (three.js r160, served from /vendor).
   Loads after the page is drawn, turns slowly and leans a little toward the mouse (or the phone tilt).
   Stops when the tab is hidden or the hero is off screen. With "reduce motion" it is drawn once and stays still.
   No WebGL: nothing is added and the page looks exactly as before. */
(function () {
  'use strict';
  var host = document.querySelector('.vk-plat');
  if (!host) return;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (saveData) return;
  var ok = (function () { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  if (!ok) return;

  function start() {
    Promise.all([import('/vendor/three/three.module.js'), import('/vendor/three/RoomEnvironment.js')]).then(function (m) {
      var T = m[0], RoomEnvironment = m[1].RoomEnvironment;
      var wrap = document.createElement('div'); wrap.className = 'sc3'; wrap.setAttribute('aria-hidden', 'true');
      var small = window.innerWidth < 900, box = host.querySelector('.vk-plbox');
      // computer: behind the form card, to the right of the headline · phone: its own band just above the form card
      if (small && box) box.parentNode.insertBefore(wrap, box); else host.insertBefore(wrap, host.firstChild);
      var renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
      wrap.appendChild(renderer.domElement);

      var scene = new T.Scene();
      var pmrem = new T.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
      var cam = new T.PerspectiveCamera(32, 1, 0.1, 100); cam.position.set(0, 0, 10.2);

      // the sculpture: a smooth trefoil knot, dark lacquer with a violet-pink thin-film sheen
      var geo = new T.TorusKnotGeometry(1.55, 0.52, small ? 220 : 360, small ? 36 : 56, 2, 3);
      var mat = new T.MeshPhysicalMaterial({
        color: 0x1d1438, metalness: 0.6, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06,
        iridescence: 0.7, iridescenceIOR: 1.45, iridescenceThicknessRange: [380, 480], envMapIntensity: 1.1
      });
      // shader extras: the surface slowly breathes (waves along the knot) and a violet-pink rim glows at the edges
      var U = { uTime: { value: 0 }, uAmp: { value: small ? 0.07 : 0.09 }, uRim: { value: new T.Color(0xc04cff) }, uRimI: { value: 1.1 }, uPulse: { value: 0 } };
      mat.onBeforeCompile = function (sh) {
        Object.keys(U).forEach(function (k) { sh.uniforms[k] = U[k]; });
        sh.vertexShader = 'uniform float uTime; uniform float uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n  float w = sin(position.x * 1.7 + uTime * 1.3) * sin(position.y * 1.5 - uTime * 1.0) * sin(position.z * 1.9 + uTime * 0.8);\n  transformed += normal * w * uAmp;');
        sh.fragmentShader = 'uniform vec3 uRim; uniform float uRimI; uniform float uPulse;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n  float fres = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.6);\n  totalEmissiveRadiance += mix(uRim, vec3(1.0, 0.36, 0.78), fres) * fres * (uRimI + uPulse);');
      };
      var knot = new T.Mesh(geo, mat);
      var group = new T.Group(); group.add(knot); scene.add(group);

      // the focus: a small violet-pink light that orbits the knot and sweeps a bright highlight across it
      var orbit = new T.PointLight(0xd25bff, small ? 45 : 70, 9);
      var spark = new T.Mesh(new T.SphereGeometry(0.045, 16, 16), new T.MeshBasicMaterial({ color: 0xf3b6ff }));
      orbit.add(spark); scene.add(orbit);

      // coloured studio lights: violet-pink key, warm orange rim from the page around it
      var key = new T.PointLight(0xb64dff, 70, 30); key.position.set(-4, 3, 5); scene.add(key);
      var pink = new T.PointLight(0xff4fc0, 45, 30); pink.position.set(4, -2, 4); scene.add(pink);
      var rim = new T.DirectionalLight(0xff8a3d, 1.8); rim.position.set(3, 4, -4); scene.add(rim);

      function size() {
        var w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
        renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
        var s = small ? 0.78 : 1; group.scale.setScalar(s);
      }
      size(); window.addEventListener('resize', size);

      var tx = 0, ty = 0, cx = 0, cy = 0;
      window.addEventListener('pointermove', function (e) { tx = (e.clientX / window.innerWidth - 0.5); ty = (e.clientY / window.innerHeight - 0.5); }, { passive: true });
      window.addEventListener('deviceorientation', function (e) { if (e.gamma == null) return; tx = Math.max(-0.5, Math.min(0.5, e.gamma / 60)); ty = Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 90)); }, { passive: true });

      var on = true, raf = 0, t0 = performance.now();
      // scroll gives an extra twist
      var sy = 0; window.addEventListener('scroll', function () { sy = window.scrollY || 0; }, { passive: true });
      var ease = function (x) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4); };
      function frame(now) {
        raf = 0;
        var t = (now - t0) / 1000, intro = ease(t / 2.2);
        cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05;
        U.uTime.value = t;
        U.uPulse.value = 0.45 * (0.5 + 0.5 * Math.sin(t * 1.6));          // the rim breathes
        // entrance: grows from smaller and unwinds a full turn, then keeps turning
        group.scale.setScalar((small ? 0.78 : 0.9) * (0.6 + 0.4 * intro));
        knot.rotation.x = 0.5 + t * 0.16 + (1 - intro) * 2.4;
        knot.rotation.y = 0.7 + t * 0.24 + sy * 0.0015;
        knot.rotation.z = Math.sin(t * 0.35) * 0.25;
        group.rotation.y = cx * 0.8; group.rotation.x = cy * 0.5;
        group.position.y = Math.sin(t * 0.7) * 0.12;
        // the focus light circles the knot on a tilted orbit
        var a = t * 0.9;
        orbit.position.set(Math.cos(a) * 2.3, Math.sin(a * 1.3) * 1.0, Math.sin(a) * 2.3);
        renderer.render(scene, cam);
        if (on && !still) raf = requestAnimationFrame(frame);
      }
      function run() { if (!raf && on && !still) raf = requestAnimationFrame(frame); }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { on = es[0].isIntersecting && document.visibilityState === 'visible'; if (on) run(); }).observe(host);
      document.addEventListener('visibilitychange', function () { on = document.visibilityState === 'visible'; if (on) run(); });
      knot.rotation.set(0.5, 0.7, 0); orbit.position.set(-2.2, 1, 2.2);
      renderer.render(scene, cam);
      requestAnimationFrame(function () { wrap.classList.add('in'); });
      run();
    }).catch(function () { /* no 3D: the page stays as it is */ });
  }
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1500 }); else setTimeout(start, 400);
})();
