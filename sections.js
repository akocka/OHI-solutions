/* "Cum lucrăm" line + steps, custom-site band (drifting words, button that leans to the pointer),
   and smooth opening for the questions. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  /* how we work */
  var hw = document.querySelector('.hw'), st = hw ? [].slice.call(hw.querySelectorAll('.hw-st li')) : [], line = hw && hw.querySelector('.hw-line'), list = hw && hw.querySelector('.hw-st');
  function placeLine() {   // the line runs through the step dots: across on desktop, down on phones
    if (!line || !st.length) return;
    var lr = list.getBoundingClientRect(), wr = hw.querySelector('.hw-w').getBoundingClientRect(), a = st[0].getBoundingClientRect(), z = st[st.length - 1].getBoundingClientRect();
    if (innerWidth > 900) { line.style.top = (a.top - wr.top) + 'px'; line.style.height = ''; line.style.bottom = ''; }
    else { line.style.top = (a.top - wr.top + 14) + 'px'; line.style.height = (z.top - a.top) + 'px'; }
  }
  var cu = document.querySelector('.cu'), raf = 0;
  function frame() {
    raf = 0; var vh = innerHeight;
    if (hw) {
      var r = list.getBoundingClientRect(), p = still ? 1 : cl((vh * .82 - r.top) / (r.height + vh * .35));
      hw.style.setProperty('--hw', p.toFixed(4));
      st.forEach(function (li, i) { li.classList.toggle('on', still || p >= i / st.length + .02); });
    }
    if (cu && !still) { var c = cu.getBoundingClientRect(), q = cl((vh - c.top) / (vh + c.height)); cu.style.setProperty('--cx', (-45 * q + 5).toFixed(2) + '%'); }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', function () { placeLine(); kick(); });
  placeLine(); kick();
  document.fonts && document.fonts.ready.then(function () { placeLine(); kick(); });

  /* the big button leans toward the pointer */
  var go = cu && cu.querySelector('.cu-go');
  if (go && !still && matchMedia('(hover: hover)').matches) {
    cu.addEventListener('pointermove', function (e) {
      var b = go.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = d < 220 ? (1 - d / 220) : 0;
      go.style.setProperty('--bx', (dx * .18 * k).toFixed(1) + 'px'); go.style.setProperty('--by', (dy * .25 * k).toFixed(1) + 'px');
    });
    cu.addEventListener('pointerleave', function () { go.style.setProperty('--bx', '0px'); go.style.setProperty('--by', '0px'); });
  }

  /* phones: the plans row starts centred on the recommended plan */
  var pls = document.querySelector('.pls'), pro = pls && pls.querySelector('.pl-pro');
  function centrePro() { if (!pls || !pro || pls.scrollWidth <= pls.clientWidth + 4) return; var l = pls.getBoundingClientRect(), r = pro.getBoundingClientRect(); pls.scrollLeft += (r.left + r.width / 2) - (l.left + l.width / 2); }
  centrePro(); addEventListener('load', centrePro);

  /* questions open and close smoothly; one open at a time */
  var qs = [].slice.call(document.querySelectorAll('.fq-l details'));
  qs.forEach(function (d) {
    var s = d.querySelector('summary'), a = d.querySelector('.fq-a');
    s.addEventListener('click', function (e) {
      if (still || !a.animate) return;
      e.preventDefault();
      if (d.open) { var h = a.offsetHeight; a.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = function () { d.open = false; }; }
      else {
        qs.forEach(function (o) { if (o !== d && o.open) o.querySelector('summary').click(); });
        d.open = true; var h2 = a.offsetHeight;
        a.animate([{ height: '0px', opacity: 0 }, { height: h2 + 'px', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });
})();

/* plans: monthly / 6 months / yearly. Changes the price, what you save, and what the request form receives. */
(function () {
  var sw = document.querySelector('.pl-sw'); if (!sw) return;
  var bs = [].slice.call(sw.querySelectorAll('button')), ps = [].slice.call(document.querySelectorAll('.pl-p[data-p]')), still = matchMedia('(prefers-reduced-motion: reduce)').matches, run = 0;
  var f = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'); }, T = { 1: ['pe lună', '/lună'], 6: ['la 6 luni', '/6 luni'], 12: ['pe an', '/an'] };
  function set(k, focus) {
    var per = +bs[k].dataset.per, me = ++run; sw.style.setProperty('--i', k);
    bs.forEach(function (b, j) { b.setAttribute('aria-checked', j === k); b.tabIndex = j === k ? 0 : -1; }); if (focus) bs[k].focus();
    ps.forEach(function (p) {
      var a = p.dataset.p.split(',').map(Number), to = a[k], b = p.querySelector('b'), from = +b.textContent.replace(/\./g, ''), t0 = 0, c = p.parentNode;
      p.querySelector('em').textContent = T[per][0];
      c.querySelector('.pl-sv').innerHTML = per === 1 ? 'Plătești lună de lună' : '<b>Economisești ' + f(a[0] * per - to) + ' lei</b>cam ' + f(to / per) + ' lei pe lună';
      c.querySelector('.pl-go').dataset.pre = p.dataset.plan + ' · ' + f(to) + ' lei' + T[per][1];
      if (still || from === to) { b.textContent = f(to); return; }
      requestAnimationFrame(function go(t) { if (me !== run) return; t0 = t0 || t; var q = Math.min(1, (t - t0) / 450); b.textContent = f(from + (to - from) * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(go); });
    });
  }
  bs.forEach(function (b, k) { b.addEventListener('click', function () { set(k); }); b.addEventListener('keydown', function (e) { var d = /Right|Down/.test(e.key) ? 1 : /Left|Up/.test(e.key) ? -1 : 0; if (d) { e.preventDefault(); set((k + d + 3) % 3, true); } }); });
})();

/* "the next one" and "three steps": play once when they come into view; a tap on the search card plays it again */
(function () {
  var v = document.querySelector('.pb-v'), els = [v, document.querySelector('.pn')].filter(Boolean); if (!els.length || !('IntersectionObserver' in window)) return;
  var o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('go'); o.unobserve(e.target); } }); }, { threshold: .45 }); els.forEach(function (e) { o.observe(e); });
  if (v) v.addEventListener('click', function () { v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); });
})();
