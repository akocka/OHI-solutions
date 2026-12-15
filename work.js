/* Portfolio scroll story: turns the page's scroll into the stage's progress (CSS variables on .wk). */
(function () {
  'use strict';
  var wk = document.querySelector('.wk'); if (!wk) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { wk.querySelectorAll('.wk-steps li').forEach(function (li) { li.classList.add('on'); }); return; }
  var steps = [].slice.call(wk.querySelectorAll('.wk-steps li')), cur = -1, raf = 0;
  var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (t) { t = cl(t); return 1 - Math.pow(1 - t, 3); };
  function set(k, v) { wk.style.setProperty(k, v.toFixed(4)); }
  function frame() {
    raf = 0;
    var r = wk.getBoundingClientRect(), vh = innerHeight;
    if (r.bottom < -50 || r.top > vh + 50) return;
    var e = cl(1 - r.top / vh);                                 // 0 when the section's top enters, 1 when it reaches the top
    var p = cl(-r.top / Math.max(1, r.height - vh));            // 0..1 while pinned
    set('--in', ease((e - .25) / .4)); set('--in2', ease((e - .33) / .4)); set('--in3', ease((e - .41) / .4));
    set('--lap', ease((e - .15) / .85));
    set('--zoom', cl(p / .3));
    set('--ph', ease((p - .2) / .18));
    set('--casa', ease((p - .52) / .24));
    set('--p', p);
    /* arriving: the dark card grows from a rounded card to full screen; leaving: it shrinks back,
       the laptop zooms toward you and the content lifts away */
    var o = cl((vh - r.bottom) / (vh * .8)), ei = ease(e), S = wk.style;
    if (o > 0) { S.setProperty('--card', (1 - .1 * ease(o)).toFixed(4)); S.setProperty('--rad', (40 * ease(o)).toFixed(1) + 'px'); S.setProperty('--org', '100%'); }
    else { S.setProperty('--card', (.9 + .1 * ei).toFixed(4)); S.setProperty('--rad', (40 * (1 - ei)).toFixed(1) + 'px'); S.setProperty('--org', '0%'); }
    set('--fade', 1 - Math.min(1, o * 1.3)); S.setProperty('--lift', (-70 * ease(o)).toFixed(1) + 'px'); set('--zo', ease(o));
    S.setProperty('--bgx', (-38 * (p * .85 + e * .15)).toFixed(2) + '%');
    var s = p < .22 ? 0 : p < .52 ? 1 : 2;
    if (s !== cur) { cur = s; steps.forEach(function (li, i) { li.classList.toggle('on', i === s); }); }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  /* the laptop leans a little toward the pointer */
  var stage = wk.querySelector('.wk-stage'), tx = 0, ty = 0, gx = 0, gy = 0, traf = 0;
  function tilt() { traf = 0; gx += (tx - gx) * .12; gy += (ty - gy) * .12; wk.style.setProperty('--tx', gx.toFixed(2) + 'deg'); wk.style.setProperty('--ty', gy.toFixed(2) + 'deg'); if (Math.abs(tx - gx) > .02 || Math.abs(ty - gy) > .02) traf = requestAnimationFrame(tilt); }
  if (stage && matchMedia('(hover: hover)').matches) {
    wk.addEventListener('pointermove', function (e) { var b = stage.getBoundingClientRect(); ty = ((e.clientX - b.left) / b.width - .5) * 10; tx = -((e.clientY - b.top) / b.height - .5) * 7; if (!traf) traf = requestAnimationFrame(tilt); });
    wk.addEventListener('pointerleave', function () { tx = ty = 0; if (!traf) traf = requestAnimationFrame(tilt); });
  }
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); kick();
  /* clicking a step scrolls to that part of the story */
  steps.forEach(function (li, i) {
    li.style.cursor = 'pointer';
    li.addEventListener('click', function () {
      var r = wk.getBoundingClientRect(), span = r.height - innerHeight, at = [.08, .36, .82][i];
      scrollTo({ top: scrollY + r.top + span * at, behavior: 'smooth' });
    });
  });
})();
