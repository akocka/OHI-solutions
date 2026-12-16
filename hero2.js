/* Home hero: the lens that follows the cursor (outlined letters inside), the card that
   turns through what we build, and the message that types itself. On touch screens the lens drifts on
   its own and follows your finger. */
(function () {
  'use strict';
  var st = document.getElementById('hzst'); if (!st) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* lens */
  var R = 120, x = -999, y = -999, lx = -999, ly = -999, r = 0, tr = 0, inside = false, raf = 0, t0 = performance.now(), drift = !fine;
  function frame(now) {
    raf = 0;
    if (drift) {                               // touch: a slow figure-eight over the words
      var t = (now - t0) / 1000, w = st.clientWidth, h = Math.min(st.clientHeight, w * .55);
      x = w * (.5 + .32 * Math.sin(t * .45)); y = h * (.42 + .22 * Math.sin(t * .9)); tr = R * .8;
    }
    var k = still ? 1 : .5;
    lx += (x - lx) * k; ly += (y - ly) * k; r += (tr - r) * (still ? 1 : .28);
    st.style.setProperty('--mx', lx.toFixed(1) + 'px'); st.style.setProperty('--my', ly.toFixed(1) + 'px'); st.style.setProperty('--r', r.toFixed(1) + 'px');
    if (drift && !still || Math.abs(x - lx) > .3 || Math.abs(y - ly) > .3 || Math.abs(tr - r) > .3) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function at(e) { var b = st.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  st.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') { drift = false; }
    var p = at(e); x = p.x; y = p.y;
    if (!inside) { lx = x; ly = y; }
    inside = true;
    var over = e.target.closest('a,button,.hz-note');
    tr = over ? R * .35 : R;
    kick();
  });
  st.addEventListener('pointerleave', function () { inside = false; if (fine) { tr = 0; kick(); } else { drift = true; kick(); } });
  st.addEventListener('pointerdown', function (e) { if (!e.target.closest('a,button')) { tr = R * 1.35; kick(); } });
  addEventListener('pointerup', function () { if (inside) { tr = R; kick(); } });
  if (drift) kick();
  /* the lens grows a little when the page first appears, as a hint */
  if (fine && !still) setTimeout(function () { if (!inside) { var b = st.getBoundingClientRect(); x = lx = b.width * .42; y = ly = b.height * .3; tr = R * .9; kick(); setTimeout(function () { if (!inside) { tr = 0; kick(); } }, 1600); } }, 1300);

  /* scroll: the two words merge into one line, the sculpture shrinks (desktop only) */
  var hz = st.parentElement, w1 = st.querySelector('.hz-words .hz-w1'), w2 = st.querySelector('.hz-words .hz-w2'), wide = matchMedia('(min-width: 1001px)'), geo = null, sraf = 0;
  function measure() {
    var W = st.clientWidth, H = st.clientHeight, f1 = parseFloat(getComputedStyle(w1).fontSize), f2 = parseFloat(getComputedStyle(w2).fontSize), g = parseFloat(getComputedStyle(w1).left);
    var r = f1 / f2, gap = f1 * .28, need = w1.offsetWidth + gap + w2.offsetWidth * r, s = Math.min(1, (W - 2 * g) / need), T = need * s, x0 = (W - T) / 2, yc = H * .5;
    geo = { a1: { x: x0 - w1.offsetLeft, y: yc - w1.offsetHeight * s / 2 - w1.offsetTop, s: s },
            a2: { x: x0 + (w1.offsetWidth + gap) * s - w2.offsetLeft, y: yc - w2.offsetHeight * s * r / 2 - w2.offsetTop, s: s * r }, H: H,
            down: Math.max(0, H - yc - w1.offsetHeight * s / 2 - 28) };
  }
  function merge() {
    sraf = 0;
    if (still) return;
    if (!wide.matches) return mobile();
    if (hz.style.height) { hz.style.height = ''; hz.style.marginBottom = ''; st.style.setProperty('--up', '0px'); }
    if (!geo) measure();
    var b = hz.getBoundingClientRect(), L = innerHeight * .7, span = b.height - geo.H - L; if (span <= 0) return;
    var q = Math.max(0, Math.min(1, (76 - b.top) / span)), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
    /* after the merge the whole hero becomes the screen of a laptop */
    var lz = Math.max(0, Math.min(1, (76 - b.top - span) / L)); lz = lz < .5 ? 4 * lz * lz * lz : 1 - Math.pow(-2 * lz + 2, 3) / 2;
    lap(lz, 0, geo.H, .34, 18);
    var down = 0;
    var S = st.style, px = function (v) { return v.toFixed(1) + 'px'; };
    S.setProperty('--a1x', px(geo.a1.x * e)); S.setProperty('--a1y', px(geo.a1.y * e + down)); S.setProperty('--a1s', (1 + (geo.a1.s - 1) * e).toFixed(4));
    S.setProperty('--a2x', px(geo.a2.x * e)); S.setProperty('--a2y', px(geo.a2.y * e + down)); S.setProperty('--a2s', (1 + (geo.a2.s - 1) * e).toFixed(4));
    S.setProperty('--ss', (1 - .2 * e).toFixed(4)); S.setProperty('--sy', px(geo.H * .2 * e + down)); S.setProperty('--so', 1);
    st.classList.toggle('back', e > .5);   // past halfway the sculpture slips behind the words
    /* the words land with a small bounce when they meet (once per arrival) */
    if (e > .98 && !landed) { landed = true; bounce(); } else if (e < .6) landed = false;
    var f = Math.min(1, q / .45); S.setProperty('--fo', (1 - f).toFixed(3)); S.setProperty('--fy', px(-30 * f));
    st.classList.toggle('merged', q > .02);
  }
  /* phones: no pinning; as you scroll, CREATIVE comes down and OHI comes up to meet in one line across the
     middle of the sculpture, which shrinks and slips behind them */
  var mgeo = null, s3 = st.querySelector('.hz-3d');
  function mmeasure() {
    var W = st.clientWidth, f1 = parseFloat(getComputedStyle(w1).fontSize), f2 = parseFloat(getComputedStyle(w2).fontSize), g = parseFloat(getComputedStyle(w1).left) || 16;
    var r = f1 / f2, gap = f1 * .28, need = w1.offsetWidth + gap + w2.offsetWidth * r, s = Math.min(1, (W - 2 * g) / need), T = need * s, x0 = (W - T) / 2, yc = s3.offsetTop + s3.offsetHeight * .5;
    var tx = st.querySelector('.hz-txt'), P = 460 + 380, hzTop = hz.getBoundingClientRect().top + scrollY;

    /* the browser pins the stage itself (sticky), so it never lags behind the finger */
    st.style.setProperty('--stt', Math.max(0, Math.round(hzTop)) + 'px');
    mgeo = { a1: { x: x0 - w1.offsetLeft, y: yc - w1.offsetHeight * s / 2 - w1.offsetTop, s: s },
             a2: { x: x0 + (w1.offsetWidth + gap) * s - w2.offsetLeft, y: yc - w2.offsetHeight * s * r / 2 - w2.offsetTop, s: s * r },
             top: hzTop - Math.max(0, Math.round(hzTop)), P: P, yc: yc, W: W,
             /* the text below rises into the space OHI leaves behind */
             up: tx ? Math.max(0, tx.offsetTop - 14 - (yc + s3.offsetHeight * .4)) : 0 };
    /* room for the hold, minus the space the text closes up, so nothing is left empty below */
    hz.style.height = (st.offsetHeight + P) + 'px'; hz.style.marginBottom = -Math.round(mgeo.up) + 'px';
  }
  /* phone: the hero holds still while CREATIVE comes down and OHI comes up, then the page scrolls on */
  function mobile() {
    if (!mgeo) mmeasure();
    var t = Math.max(0, Math.min(mgeo.P, scrollY - mgeo.top)), q = Math.min(1, t / 368), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
    var lz = Math.max(0, Math.min(1, (t - 400) / 360)); lz = lz < .5 ? 4 * lz * lz * lz : 1 - Math.pow(-2 * lz + 2, 3) / 2;
    var wh = mgeo.W * .74; lap(lz, mgeo.yc - wh * .5, wh, .14, 11);
    var S = st.style, px = function (v) { return v.toFixed(1) + 'px'; };
    S.setProperty('--a1x', px(mgeo.a1.x * e)); S.setProperty('--a1y', px(mgeo.a1.y * e)); S.setProperty('--a1s', (1 + (mgeo.a1.s - 1) * e).toFixed(4));
    S.setProperty('--a2x', px(mgeo.a2.x * e)); S.setProperty('--a2y', px(mgeo.a2.y * e)); S.setProperty('--a2s', (1 + (mgeo.a2.s - 1) * e).toFixed(4));
    S.setProperty('--ss', (1 - .2 * e).toFixed(4));
    S.setProperty('--up', px(-mgeo.up * e));
    st.classList.toggle('back', e > .5);
    if (e > .98 && !landed) { landed = true; bounce(); } else if (e < .6) landed = false;
  }
  /* the laptop: the stage shrinks a little, a dark bezel and a base appear around the "screen" part
     (desktop: the whole stage; phone: a landscape window around the line and the shape),
     everything outside the screen fades, and the floating pieces push out past the bezel */
  var lapEl = null;
  function lap(lz, wy, wh, k, bz) {
    hz.style.setProperty('--lz', lz.toFixed(4));
    st.classList.toggle('lap', lz > 0.001);
    if (!lapEl) { lapEl = document.createElement('div'); lapEl.className = 'hz-lap'; lapEl.setAttribute('aria-hidden', 'true'); lapEl.innerHTML = '<i class="hz-lap-b"></i>'; hz.appendChild(lapEl); }
    if (lz <= 0.001) { lapEl.style.opacity = 0; st.style.transform = ''; st.style.background = ''; return; }
    var s = 1 - k * lz, W = st.offsetWidth, ox = W / 2, oy = wy + wh / 2;
    st.style.transformOrigin = ox + 'px ' + oy + 'px'; st.style.transform = 'scale(' + s.toFixed(4) + ')';
    if (wy > 0) st.style.background = 'linear-gradient(transparent ' + wy + 'px,var(--bg) ' + wy + 'px,var(--bg) ' + (wy + wh) + 'px,transparent ' + (wy + wh) + 'px)';
    var r = st.getBoundingClientRect(), b = bz * lz;
    var x = r.left, y = r.top + wy * s, w = W * s, h = wh * s;
    lapEl.style.opacity = Math.min(1, lz * 1.6).toFixed(3);
    lapEl.style.left = (x - b).toFixed(1) + 'px'; lapEl.style.top = (y - b).toFixed(1) + 'px';
    lapEl.style.width = (w + 2 * b).toFixed(1) + 'px'; lapEl.style.height = (h + 2 * b).toFixed(1) + 'px';
    lapEl.style.borderWidth = b.toFixed(1) + 'px'; lapEl.style.borderRadius = (b * 1.2 + 6 * lz).toFixed(1) + 'px';
  }
  var landed = false;
  function bounce() {
    if (!Element.prototype.animate) return;
    var K = [{ translate: '0 0' }, { translate: '0 -16px', offset: .22 }, { translate: '0 0', offset: .45 }, { translate: '0 -6px', offset: .65 }, { translate: '0 0', offset: .82 }, { translate: '0 -1.5px', offset: .92 }, { translate: '0 0' }];
    st.querySelectorAll('.hz-w1').forEach(function (el) { el.animate(K, { duration: 820, easing: 'ease-out' }); });
    st.querySelectorAll('.hz-w2').forEach(function (el) { el.animate(K, { duration: 820, delay: 70, easing: 'ease-out' }); });
  }
  function mkick() { if (!sraf) sraf = requestAnimationFrame(merge); }
  if (!still) {
    hz.classList.add('mg');
    addEventListener('scroll', mkick, { passive: true });
    var lastW = innerWidth;
    /* phones fire resize when the address bar hides: only re-measure when the width really changes */
    addEventListener('resize', function () { geo = null; if (innerWidth !== lastW) { lastW = innerWidth; mgeo = null; } mkick(); });
    document.fonts && document.fonts.ready.then(function () { geo = null; mgeo = null; mkick(); });
    mkick();
  }

  /* card: what we build */
  var KINDS = [['site', 'Site de prezentare', 'Design / Cod / Găzduire'], ['shop', 'Magazin online', 'Produse / Plăți / Livrare'], ['app', 'Aplicație web', 'Conturi / Date / Automatizări']];
  var card = st.querySelector('.hz-card'), mocks = card ? [].slice.call(card.querySelectorAll('.hz-m')) : [], ct = card && card.querySelector('.hz-ct'), cs = card && card.querySelector('.hz-cs'), ki = 0, hold = false;
  function turn() {
    if (!card || hold || document.hidden) return;
    var prev = mocks[ki]; ki = (ki + 1) % KINDS.length; var next = mocks[ki];
    prev.classList.remove('on'); prev.classList.add('out'); setTimeout(function () { prev.classList.remove('out'); }, 700);
    next.classList.add('on'); ct.textContent = KINDS[ki][1]; cs.textContent = KINDS[ki][2];
  }
  if (card && !still) { setInterval(turn, 3400); card.addEventListener('pointerenter', function () { hold = true; }); card.addEventListener('pointerleave', function () { hold = false; }); }

  /* the message types itself */
  var MSG = ['am un salon în Târgu Mureș și vreau programări online.', 'am o pensiune în Sovata și vreau rezervări direct pe site.', 'fac mobilier la comandă și vreau un magazin online.',
    'am un service auto și vreau ca oamenii să sune mai des.', 'am un restaurant și vreau meniul și rezervările pe telefon.'];
  var ty = st.querySelector('.hz-type'), seal = st.querySelector('.hz-seal');
  var mine = false, note = st.querySelector('.hz-note');
  if (ty && !still) {
    var mi = 0, ci = MSG[0].length, phase = 'hold';
    (function step() {
      if (mine) return;
      var wait;
      if (phase === 'hold') { phase = 'del'; wait = 2800; seal.classList.remove('idle'); }
      else if (phase === 'del') { ci -= 2; wait = 16; if (ci <= 0) { ci = 0; phase = 'type'; mi = (mi + 1) % MSG.length; wait = 450; seal.classList.add('idle'); } }
      else { ci++; wait = 32 + Math.random() * 45; if (ci >= MSG[mi].length) { ci = MSG[mi].length; phase = 'hold'; wait = 0; } }
      ty.textContent = MSG[mi].slice(0, ci) || '\u00a0';
      setTimeout(step, wait);
    })();
  }

  /* tap the note to write your own message; the seal sends it into the chat at the end of the page */
  if (note && ty) {
    var ta = null;
    var write = function () {
      if (mine) return; mine = true; note.classList.add('mine');
      var p = ty.parentNode; p.innerHTML = '<span>Salut OHI,</span>';
      ta = document.createElement('textarea'); ta.className = 'hz-ta'; ta.rows = 3; ta.maxLength = 500; ta.setAttribute('aria-label', 'Mesajul tău pentru OHI');
      ta.placeholder = 'scrie aici ce vrei să facem pentru tine…'; p.appendChild(ta); seal.classList.remove('idle'); ta.focus();
    };
    note.addEventListener('click', function (e) { if (!e.target.closest('.hz-seal')) write(); });
    seal.addEventListener('click', function (e) {
      var msg = ta && ta.value.trim();
      e.preventDefault();
      var end = document.querySelector('.ch-box') || document.getElementById('start'); if (end) end.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      if (window.ohiChat) setTimeout(function () { window.ohiChat.open(msg ? { msg: msg } : null); }, still ? 0 : 500);
    });
  }
})();
