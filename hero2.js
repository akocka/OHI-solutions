/* Home hero: the lens that follows the cursor (outlined letters + blueprint grid inside), the card that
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
    var k = still ? 1 : .16;
    lx += (x - lx) * k; ly += (y - ly) * k; r += (tr - r) * (still ? 1 : .12);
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
    st.style.setProperty('--dx', x + 'px'); st.style.setProperty('--dy', y + 'px'); st.style.setProperty('--ds', over ? 0 : 1);
    kick();
  });
  st.addEventListener('pointerleave', function () { inside = false; st.style.setProperty('--ds', 0); if (fine) { tr = 0; kick(); } else { drift = true; kick(); } });
  st.addEventListener('pointerdown', function (e) { if (!e.target.closest('a,button')) { tr = R * 1.35; kick(); } });
  addEventListener('pointerup', function () { if (inside) { tr = R; kick(); } });
  if (drift) kick();
  /* the lens grows a little when the page first appears, as a hint */
  if (fine && !still) setTimeout(function () { if (!inside) { var b = st.getBoundingClientRect(); x = lx = b.width * .42; y = ly = b.height * .3; tr = R * .9; kick(); setTimeout(function () { if (!inside) { tr = 0; kick(); } }, 1600); } }, 1300);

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
  if (ty && !still) {
    var mi = 0, ci = MSG[0].length, phase = 'hold';
    (function step() {
      var wait;
      if (phase === 'hold') { phase = 'del'; wait = 2800; seal.classList.remove('idle'); }
      else if (phase === 'del') { ci -= 2; wait = 16; if (ci <= 0) { ci = 0; phase = 'type'; mi = (mi + 1) % MSG.length; wait = 450; seal.classList.add('idle'); } }
      else { ci++; wait = 32 + Math.random() * 45; if (ci >= MSG[mi].length) { ci = MSG[mi].length; phase = 'hold'; wait = 0; } }
      ty.textContent = MSG[mi].slice(0, ci) || '\u00a0';
      setTimeout(step, wait);
    })();
  }
})();
