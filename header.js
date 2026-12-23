/* Site header behaviour: glass pill on scroll, page progress, a hand-drawn loop that travels between the links,
   phone menu, and the logo that wakes up when the pointer comes close (brackets pull apart and lean
   toward it, the letters ripple under it; touching it snaps the brackets together). */
/* phones: the screen height is measured once (and again only when the width changes, e.g. rotating), so the
   tall pinned sections never resize when the browser's address bar hides or shows. That resize pushed the page. */
(function () {
  var de = document.documentElement, w = 0;
  function lock() { if (innerWidth === w) return; w = innerWidth; de.style.setProperty('--vh0', (innerHeight / 100).toFixed(2) + 'px'); }
  lock(); addEventListener('resize', lock);
})();
(function () {
  'use strict';
  var hx = document.getElementById('hd'); if (!hx) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* scroll: pill + progress */
  var tick = false;
  function onScroll() {
    tick = false;
    var y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    hx.classList.toggle('sc', y > 50);
    hx.style.setProperty('--p', h > 0 ? Math.min(1, y / h).toFixed(4) : 0);
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* links: a hand-drawn orange loop circles the hovered link and travels along a scribbled line to the
     next one, with the OHI ball riding its tip. At rest it circles the section you are reading. */
  var nav = hx.querySelector('.hx-nav'), links = nav ? [].slice.call(nav.querySelectorAll('a')) : [];
  var scr = hx.querySelector('.hx-scr'), sp = scr && scr.querySelector('path'), ball = scr && scr.querySelector('circle');
  var TAU = Math.PI * 2, DEG = Math.PI / 180;
  function rnd(seed) { var a = seed >>> 0; return function () { a = (a + 0x6d2b79f5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function nrm(x, y) { var l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; }
  function quad(a, c, b, n) { var o = []; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; o.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }); } return o; }
  function cub(a, b, c, d, n) { var o = []; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; o.push({ x: u*u*u*a.x + 3*u*u*t*b.x + 3*u*t*t*c.x + t*t*t*d.x, y: u*u*u*a.y + 3*u*u*t*b.y + 3*u*t*t*c.y + t*t*t*d.y }); } return o; }
  /* one loop per link: a lead-in, ~310° of a slightly wobbly ellipse that spirals out, and a little curl */
  function build(boxes) {
    var loopPts = [], starts = [], sDir = [], ends = [], eDir = [], loops = [];
    boxes.forEach(function (b, i) {
      var r = rnd(7 * 977 + i * 131 + 1), p1 = r() * TAU, p2 = r() * TAU, tj = r() - .5;
      var cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2 + 9, ry = b.h / 2 + 5;
      var th0 = 240 * DEG, th1 = th0 + 315 * DEG, tl = (-2 + tj * 4) * DEG, ct = Math.cos(tl), st = Math.sin(tl);
      function at(th, t) { var k = 1 + .035 * Math.sin(2 * th + p1) + .022 * Math.sin(3 * th + p2) + .05 * (t - .5), sn = Math.sin(th), cs = Math.cos(th);
        var dx = rx * k * cs, dy = ry * k * sn; if (sn < 0) dy *= 1 - .08 * -sn; if (sn > 0 && cs > 0) dy += ry * .06 * 2.6 * sn * cs * cs;
        return { x: cx + dx * ct - dy * st, y: cy + dx * st + dy * ct }; }
      var J = at(th0, 0), J2 = at(th0 + .01, 0), T0 = nrm(J2.x - J.x, J2.y - J.y), li = 12;
      var L0 = { x: J.x - .6 * li, y: J.y + .8 * li }, C0 = { x: J.x - T0.x * li * .45, y: J.y - T0.y * li * .45 };
      var body = []; for (var k = 1; k <= 90; k++) { var t = k / 90; body.push(at(th0 + (th1 - th0) * t, t)); }
      var E = at(th1, 1), E0 = at(th1 - .01, 1), T1 = nrm(E.x - E0.x, E.y - E0.y), cl = 9;
      var C2 = { x: E.x + T1.x * cl * .45, y: E.y + T1.y * cl * .45 }, TE = { x: E.x + cl * .95, y: E.y - cl * .45 };
      loops.push({ cx: cx, cy: cy, rx: rx, ry: ry });
      loopPts.push(quad(L0, C0, J, 10).concat(body, quad(E, C2, TE, 8).slice(1)));
      starts.push(L0); sDir.push(nrm(C0.x - L0.x, C0.y - L0.y)); ends.push(TE); eDir.push(nrm(TE.x - C2.x, TE.y - C2.y));
    });
    var segs = []; for (var i = 0; i < boxes.length; i++) { segs.push(loopPts[i]); if (i < boxes.length - 1) { var A = ends[i], B = starts[i + 1], D = Math.hypot(B.x - A.x, B.y - A.y);
      segs.push(cub(A, { x: A.x + eDir[i].x * D * .35, y: A.y + eDir[i].y * D * .35 + 3 }, { x: B.x - sDir[i + 1].x * D * .1, y: B.y - sDir[i + 1].y * D * .1 + 3 }, B, 24)); } }
    var all = [], idx = [];
    segs.forEach(function (sg) { if (!all.length) { idx.push(0); all = all.concat(sg); } else { idx.push(all.length - 1); for (var k = 1; k < sg.length; k++) all.push(sg[k]); } });
    idx.push(all.length - 1);
    var cum = [0]; for (var j = 1; j < all.length; j++) cum.push(cum[j - 1] + Math.hypot(all[j].x - all[j - 1].x, all[j].y - all[j - 1].y));
    return { p: all, cum: cum, bounds: idx.map(function (k) { return cum[k]; }), loops: loops };
  }
  function find(cum, s) { var lo = 0, hi = cum.length - 1; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (cum[m] <= s) lo = m; else hi = m - 1; } return lo; }
  function ptAt(ch, s) { var n = ch.cum.length, i = find(ch.cum, s); if (i >= n - 1) return ch.p[n - 1]; var f = Math.max(0, Math.min(1, (s - ch.cum[i]) / ((ch.cum[i + 1] - ch.cum[i]) || 1)));
    return { x: ch.p[i].x + (ch.p[i + 1].x - ch.p[i].x) * f, y: ch.p[i].y + (ch.p[i + 1].y - ch.p[i].y) * f }; }
  function uToS(ch, u) { var L = ch.bounds.length - 1, uu = Math.max(0, Math.min(L, u)), m = Math.min(Math.floor(uu), L - 1); return ch.bounds[m] + (uu - m) * (ch.bounds[m + 1] - ch.bounds[m]); }
  function sToU(ch, s) { var b = ch.bounds; if (s <= b[0]) return 0; for (var m = 0; m < b.length - 1; m++) if (s < b[m + 1]) return m + (s - b[m]) / ((b[m + 1] - b[m]) || 1); return b.length - 1; }
  function trace(ch, a, b) { var total = ch.cum[ch.cum.length - 1], lo = Math.max(0, Math.min(total, a)), hi = Math.max(0, Math.min(total, b)), p0 = ptAt(ch, lo), p1 = ptAt(ch, hi), f = function (v) { return v.toFixed(1); };
    var d = 'M' + f(p0.x) + ' ' + f(p0.y), j = find(ch.cum, lo) + 1;
    while (j < ch.cum.length && ch.cum[j] < hi) { var inn = j + 1 < ch.cum.length && ch.cum[j + 1] < hi, nx = inn ? ch.p[j + 1].x : p1.x, ny = inn ? ch.p[j + 1].y : p1.y;
      d += 'Q' + f(ch.p[j].x) + ' ' + f(ch.p[j].y) + ' ' + f((ch.p[j].x + nx) / 2) + ' ' + f((ch.p[j].y + ny) / 2); j++; }
    return d + 'L' + f(p1.x) + ' ' + f(p1.y); }
  /* each end of the drawn stroke glides with a Hermite curve that keeps its speed when retargeted */
  function End() { this.f = 0; this.t = 0; this.t0 = 0; this.d = 0; this.v = 0; }
  function endS(ch, e, now) { var to = uToS(ch, e.t); if (e.d <= 0 || now >= e.t0 + e.d) return to; var from = uToS(ch, e.f); if (now <= e.t0) return from;
    var s = (now - e.t0) / e.d, s2 = s * s, s3 = s2 * s; return from * (2 * s3 - 3 * s2 + 1) + to * (-2 * s3 + 3 * s2) + e.v * e.d * (s3 - 2 * s2 + s); }
  if (nav && scr && links.length) (function () {
    var ch = null, sig = '', head = new End(), tail = new End(), target = -1, hidden = true, hover = -1, current = -1, raf = 0, press = 0, down = false;
    var MOVE = still ? 0 : 620, DRAW = still ? 0 : 520, LAG = .35;
    function now() { return performance.now(); }
    function setE(e, u) { e.f = e.t = u; e.d = 0; e.v = 0; e.t0 = now(); }
    function aim(e, u, dur, delay) { var t = now(), cur = endS(ch, e, t), v = (cur - endS(ch, e, t - 8)) / 8; e.f = sToU(ch, cur); e.t = u; e.d = Math.max(0, dur); e.v = e.d > 0 ? v : 0; e.t0 = t + (Math.abs(v) > .001 ? 0 : delay); if (e.d <= 0) e.f = u; }
    function go(k) {
      if (!ch) return;
      if (hidden) { setE(tail, 2 * k); setE(head, 2 * k); aim(head, 2 * k + 1, DRAW, 0); hidden = false; target = k; return kick(); }
      if (k === target) return;
      var D = MOVE * (1 + .3 * (Math.abs(k - target) - 1)), cu = sToU(ch, endS(ch, tail, now()));
      if (2 * k > cu) { aim(head, 2 * k + 1, D, 0); aim(tail, 2 * k, D, D * LAG); } else { aim(tail, 2 * k, D, 0); aim(head, 2 * k + 1, D, D * LAG); }
      target = k; kick();
    }
    function hide() { if (hidden || !ch) return; hidden = true; aim(tail, head.t, DRAW, 0); kick(); }
    function rest() { if (current >= 0) go(current); else hide(); }
    function measure() {
      var nb = nav.getBoundingClientRect(), boxes = links.map(function (a) { var r = a.querySelector('span').getBoundingClientRect(); return { x: r.left - nb.left, y: r.top - nb.top, w: r.width, h: r.height }; });
      var ns = JSON.stringify(boxes.map(function (b) { return [Math.round(b.x), Math.round(b.y), Math.round(b.w)]; }));
      if (ns !== sig) { sig = ns; ch = build(boxes); }
    }
    function frame() {
      raf = 0; measure(); if (!ch) return;
      var t = now(), a = endS(ch, tail, t), b = endS(ch, head, t), lo = Math.min(a, b), hi = Math.max(a, b);
      sp.setAttribute('d', hi - lo > .5 ? trace(ch, lo, hi) : '');
      var tip = ptAt(ch, b); ball.setAttribute('cx', tip.x.toFixed(1)); ball.setAttribute('cy', tip.y.toFixed(1)); ball.style.opacity = hi - lo > 4 ? 1 : 0;
      press += ((down ? 1 : 0) - press) * .25;
      var L = ch.loops[Math.max(0, target)], q = press * .08;
      scr.style.transform = q > .002 ? 'translate(' + L.cx + 'px,' + L.cy + 'px) scale(' + (1 + q * .5) + ',' + (1 - q) + ') translate(' + -L.cx + 'px,' + -L.cy + 'px)' : '';
      var busy = t < Math.max(head.t0 + head.d, tail.t0 + tail.d) + 20 || Math.abs((down ? 1 : 0) - press) > .01;
      if (busy) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    measure();
    links.forEach(function (el, i) {
      el.addEventListener('pointerenter', function () { hover = i; go(i); });
      el.addEventListener('focus', function () { hover = i; go(i); });
      el.addEventListener('blur', function () { hover = -1; rest(); });
      el.addEventListener('pointerdown', function () { down = true; kick(); });
    });
    addEventListener('pointerup', function () { if (down) { down = false; kick(); } });
    nav.addEventListener('pointerleave', function () { hover = -1; rest(); });
    addEventListener('resize', function () { sig = ''; measure(); if (!hidden) { setE(tail, 2 * target); setE(head, 2 * target + 1); } kick(); });
    document.fonts && document.fonts.ready.then(function () { sig = ''; measure(); kick(); });
    if ('IntersectionObserver' in window) {
      var seen = {};
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
        current = -1; links.forEach(function (a, i) { var on = current < 0 && seen[a.hash.slice(1)]; a.classList.toggle('on', !!on); if (on) current = i; });
        if (hover < 0) rest();
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(function (a) { var s = a.hash && a.pathname === location.pathname && document.getElementById(a.hash.slice(1)); if (s) io.observe(s); });
    }
  })();

  /* "Toate soluțiile": opens on hover or click, closes on leave, Escape or a choice */
  var ddt = hx.querySelector('.hx-dd-t'), dd = hx.querySelector('.hx-dd'), ddTimer = 0;
  function dds(o) { if (!dd) return; clearTimeout(ddTimer); dd.classList.toggle('on', o); ddt.setAttribute('aria-expanded', o); }
  if (ddt && dd) {
    ddt.addEventListener('click', function (e) { if (innerWidth > 960) { e.preventDefault(); dds(!dd.classList.contains('on')); } });
    [ddt, dd].forEach(function (el) { el.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') dds(true); }); el.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') ddTimer = setTimeout(function () { dds(false); }, 180); }); });
    dd.addEventListener('click', function (e) { if (e.target.closest('a')) dds(false); });
    /* hovering a service shows its preview */
    var pvT = dd.querySelector('.pv-t'), pvD = dd.querySelector('.pv-d'), mocks = [].slice.call(dd.querySelectorAll('.pv-m')), items = [].slice.call(dd.querySelectorAll('.hx-dd-l a'));
    function pick(a) { items.forEach(function (x) { x.classList.toggle('on', x === a); }); mocks.forEach(function (m) { m.classList.toggle('on', m.dataset.k === a.dataset.k); }); pvT.textContent = a.querySelector('b').textContent; pvD.textContent = a.dataset.d; }
    items.forEach(function (a) { a.addEventListener('pointerenter', function () { pick(a); }); a.addEventListener('focus', function () { pick(a); }); });
    if (items[0]) pick(items[0]);
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && dd.classList.contains('on')) { dds(false); ddt.focus(); } });
    document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.hx-dd,.hx-dd-t')) dds(false); });
    /* place it under its link */
    function ddPos() { var b = hx.querySelector('.hx-bar').getBoundingClientRect(), t = ddt.getBoundingClientRect(); dd.style.left = (t.left + t.width / 2 - b.left) + 'px'; }
    ddt.addEventListener('pointerenter', ddPos); ddt.addEventListener('focus', ddPos); ddt.addEventListener('click', ddPos);
  }

  /* phone menu */
  var mb = hx.querySelector('.hx-m'), pn = hx.querySelector('.hx-pn');
  function setOpen(o) { hx.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? 'Închide meniul' : 'Deschide meniul'); document.body.classList.toggle('mopen', o); pn.inert = !o; }
  if (mb && pn) {
    pn.inert = true;
    mb.addEventListener('click', function () { setOpen(!hx.classList.contains('open')); });
    pn.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && hx.classList.contains('open')) { setOpen(false); mb.focus(); } });
    matchMedia('(min-width: 721px)').addEventListener('change', function (m) { if (m.matches) setOpen(false); });
  }

  /* the logo */
  var logo = hx.querySelector('.hx-logo'); if (!logo || still) return;
  var gA = logo.querySelector('.ga'), gB = logo.querySelector('.gb'), svg = logo.querySelector('svg');
  var letters = [].slice.call(logo.querySelectorAll('.hx-wm span'));
  var px = -1e4, py = -1e4, snap = 0, raf = 0;
  var s = { t: 0, ax: 0, ay: 0, tilt: 0 };          // smoothed values
  var lift = letters.map(function () { return 0; });
  function frame() {
    raf = 0;
    var r = svg.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy);
    var near = Math.max(0, 1 - d / 260); near = near * near * (3 - 2 * near);          // smooth step
    var tT = snap ? 0 : near, k = snap ? .3 : .12;
    s.t += (tT - s.t) * k;
    var ang = Math.atan2(dy, dx);
    s.ax += (Math.cos(ang) * near * 4 - s.ax) * .12; s.ay += (Math.sin(ang) * near * 4 - s.ay) * .12;
    s.tilt += ((snap ? 0 : Math.max(-1, Math.min(1, dx / 160)) * 14 * near) - s.tilt) * .12;
    var sp = s.t * 12 - snap * 4;                                                     // brackets pull apart, or click together
    gA.style.transform = 'translate(' + (-sp + s.ax).toFixed(2) + 'px,' + (-sp + s.ay).toFixed(2) + 'px) rotate(' + (-s.tilt * .5).toFixed(2) + 'deg)';
    gB.style.transform = 'translate(' + (sp + s.ax).toFixed(2) + 'px,' + (sp + s.ay).toFixed(2) + 'px) rotate(' + s.tilt.toFixed(2) + 'deg)';
    var moving = Math.abs(tT - s.t) > .002 || Math.abs(s.tilt) > .05 && near === 0;
    letters.forEach(function (el, i) {
      var b = el.getBoundingClientRect(), lx = b.left + b.width / 2;
      var w = near * Math.max(0, 1 - Math.abs(px - lx) / 70) * (py > b.top - 120 && py < b.bottom + 120 ? 1 : 0);
      lift[i] += (w - lift[i]) * .18;
      if (Math.abs(w - lift[i]) > .003) moving = true;
      el.style.transform = lift[i] > .002 ? 'translateY(' + (-lift[i] * 6).toFixed(2) + 'px) rotate(' + (-lift[i] * 6 * (lx < px ? -1 : 1)).toFixed(2) + 'deg)' : '';
    });
    if (moving || snap) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; px = e.clientX; py = e.clientY; kick(); }, { passive: true });
  document.addEventListener('pointerleave', function () { px = py = -1e4; kick(); });
  /* touching the logo: the brackets click together with a little bounce */
  logo.addEventListener('pointerenter', function (e) { if (e.pointerType === 'touch') return; snap = 1; kick(); setTimeout(function () { snap = 0; kick(); }, 260); });
  logo.addEventListener('pointerdown', function () { snap = 1; kick(); setTimeout(function () { snap = 0; kick(); }, 260); });
})();
