/* After the hero: marquee that slides with scroll, a statement whose words light up,
   five stacked panels (each new one covers the last), a thick brush line drawn by scroll
   with an orange ball riding its tip, and a small step bar while the panels are on screen. */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var mq = document.querySelector('.mq'), mqt = mq && mq.querySelector('.mq-t');
  var st = document.querySelector('.st'), wd = document.querySelector('.wd');
  var stack = wd && wd.querySelector('.wd-stack'), panels = stack ? [].slice.call(stack.querySelectorAll('.wd-p')) : [];
  var nav = wd && wd.querySelector('.wd-nav'), links = nav ? [].slice.call(nav.querySelectorAll('a')) : [];

  /* statement: wrap each word so it can light up */
  var words = [];
  if (st) [].forEach.call(st.querySelectorAll('h2 > span'), function (sp) {
    sp.innerHTML = sp.textContent.split(' ').map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
    words = words.concat([].slice.call(sp.querySelectorAll('.w')));
  });

  /* a brush = its svg path + the ball that rides the tip */
  function brush(host) {
    var path = host.querySelector(':scope > .br path'), ball = host.querySelector(':scope > .br-ball');
    return path ? { host: host, path: path, ball: ball, L: 0 } : null;
  }
  var brushes = [];
  if (st) brushes.push(brush(st));
  panels.forEach(function (p) { brushes.push(brush(p)); });
  function draw(b, d) {
    if (!b) return;
    b.path.style.setProperty('--bd', (1 - d).toFixed(4));
    if (!b.ball) return;
    var on = d > .02 && d < .995; b.ball.classList.toggle('on', on);
    if (!on) return;
    try {
      if (!b.L) b.L = b.path.getTotalLength();
      var pt = b.path.getPointAtLength(b.L * d), m = b.path.getScreenCTM(), r = b.host.getBoundingClientRect();
      var x = m.a * pt.x + m.c * pt.y + m.e - r.left, y = m.b * pt.x + m.d * pt.y + m.f - r.top;
      b.ball.style.setProperty('--bx', x.toFixed(1) + 'px'); b.ball.style.setProperty('--by', y.toFixed(1) + 'px');
    } catch (e) {}
  }

  if (still) { words.forEach(function (w) { w.classList.add('on'); }); brushes.forEach(function (b) { draw(b, 1); }); }

  var ticking = false, cur = -1;
  function frame() {
    ticking = false; var vh = innerHeight;
    if (mq && !still) {
      var r = mq.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) { var p = (vh - r.top) / (vh + r.height); mqt.style.setProperty('--mqx', (-p * mqt.scrollWidth * .3).toFixed(1) + 'px'); }
    }
    if (st && !still) {
      var s = st.getBoundingClientRect();
      if (s.bottom > 0 && s.top < vh) {
        var n = Math.round(cl((vh * .8 - s.top) / (s.height * .55)) * words.length);
        words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
        draw(brushes[0], cl((vh - s.top) / (vh + s.height * .7)));
      }
    }
    if (stack) {
      var k = stack.getBoundingClientRect(), sc = -k.top, inView = k.top < vh * .5 && k.bottom > vh * .5;
      if (!still) panels.forEach(function (pn, i) {
        var d = cl((sc - (i - 1) * vh) / (2 * vh)), c = i < panels.length - 1 ? cl((sc - i * vh) / vh) : 0;
        draw(brushes[i + 1], d);
        pn.style.setProperty('--sk', (1 - .06 * c).toFixed(4)); pn.style.setProperty('--dk', (1 - .35 * c).toFixed(3));
        pn.style.setProperty('--vy', ((1 - cl((sc - (i - 1) * vh) / vh)) * 60).toFixed(1) + 'px');
      });
      if (nav) {
        nav.classList.toggle('on', inView);
        var now = Math.max(0, Math.min(panels.length - 1, Math.round(sc / vh)));
        if (now !== cur) { cur = now; links.forEach(function (a, i) { a.classList.toggle('on', i === now); if (i === now) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); }); }
      }
    }
  }
  function kick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', function () { brushes.forEach(function (b) { if (b) b.L = 0; }); kick(); });
  kick();

  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); var top = stack.getBoundingClientRect().top + scrollY + i * innerHeight;
      scrollTo({ top: top, behavior: still ? 'auto' : 'smooth' });
    });
  });
})();

/* hero floating pieces: follow the pointer by depth; the loading pill turns into "Trimis" and back */
(function () {
  var fl = document.querySelector('.hz-fl'); if (!fl) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, f3 = fl.querySelector('.f3');
  if (f3 && !still) setInterval(function () { if (!document.hidden) f3.classList.toggle('ok'); }, 2200);
  if (still || !matchMedia('(hover:hover)').matches) return;
  var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  addEventListener('pointermove', function (e) {
    tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1;
    if (!raf) raf = requestAnimationFrame(function loop() {
      x += (tx - x) * .08; y += (ty - y) * .08;
      fl.style.setProperty('--px', x.toFixed(3)); fl.style.setProperty('--py', y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > .002 ? requestAnimationFrame(loop) : 0;
    });
  }, { passive: true });
})();

/* statement: a cursor comes in and clicks "folosite." — the words press like a button, a ripple goes out,
   and what that click brings in arrives: a booking, an order, a quote request (the three things the text names). Repeats while the statement is on screen. */
(function () {
  var st = document.querySelector('.st'), w = st && st.querySelector('.st-w'), tgt = st && st.querySelector('.st-b');
  if (!tgt || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  w.insertAdjacentHTML('beforeend', '<span class="st-cur" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10 19z" fill="#2A251B" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></span><span class="st-rip" aria-hidden="true"></span><div class="st-res" aria-hidden="true"><p class="st-n"><i class="a"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg></i><span><b>Programare nouă</b>Joi, 14:30 · Tuns și coafat</span></p><p class="st-n"><i class="b"><svg viewBox="0 0 24 24"><path d="M6 6h15l-1.5 9h-12zM6 6 5 3H2"/><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/></svg></i><span><b>Comandă nouă</b>2 produse · plată cu cardul</span></p><p class="st-n"><i class="c"><svg viewBox="0 0 24 24"><path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h4"/></svg></i><span><b>Cerere de ofertă</b>Renovare baie · te sună azi</span></p></div>');
  var cur = w.querySelector('.st-cur'), rip = w.querySelector('.st-rip'), res = w.querySelector('.st-res'), on = false, tm = [];
  function at(el, x, y) { el.style.left = x + 'px'; el.style.top = y + 'px'; }
  function run() {
    if (!on) return;
    var r = tgt.getBoundingClientRect(), b = w.getBoundingClientRect();
    /* aim at the last word ("folosite.") */
    var range = document.createRange(), last = tgt.lastChild; while (last && last.lastChild) last = last.lastChild;
    var R = r; if (last) { range.selectNodeContents(last); var rs = range.getClientRects(); if (rs.length) R = rs[rs.length - 1]; }
    var x = R.left - b.left + R.width * .55, y = R.top - b.top + R.height * .6;
    cur.classList.remove('go'); at(cur, x + 140, y + 110); cur.style.opacity = 0;
    tm.push(setTimeout(function () { cur.classList.add('go'); cur.style.opacity = 1; at(cur, x, y); }, 60));
    tm.push(setTimeout(function () {
      cur.classList.add('press'); tgt.classList.add('press'); at(rip, x, y); rip.classList.remove('on'); void rip.offsetWidth; rip.classList.add('on');
      res.classList.add('on');
    }, 1000));
    tm.push(setTimeout(function () { cur.classList.remove('press'); tgt.classList.remove('press'); }, 1220));
    tm.push(setTimeout(function () { cur.style.opacity = 0; }, 2000));
    tm.push(setTimeout(function () { res.classList.remove('on'); }, 4600));
    tm.push(setTimeout(run, 5600));
  }
  new IntersectionObserver(function (es) {
    var v = es[0].isIntersecting;
    if (v && !on) { on = true; tm.push(setTimeout(run, 900)); }
    else if (!v) { on = false; tm.forEach(clearTimeout); tm = []; }
  }, { threshold: .55 }).observe(st);
})();
