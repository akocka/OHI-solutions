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

  /* the paragraph comes in once the statement is on screen */
  if (st && 'IntersectionObserver' in window) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { st.classList.add('in'); o.disconnect(); } }, { rootMargin: '0px 0px -25% 0px' }).observe(st);
  else if (st) st.classList.add('in');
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
  w.insertAdjacentHTML('beforeend', '<span class="st-cur" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10 19z" fill="#2A251B" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></span><span class="st-rip" aria-hidden="true"></span><div class="st-res" aria-hidden="true"><p class="st-n"><i class="a"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg></i><span><b>Programare nouă</b>Joi, 14:30 · Tuns și coafat</span></p><p class="st-n"><i class="b"><svg viewBox="0 0 24 24"><path d="M6 6h15l-1.5 9h-12zM6 6 5 3H2"/><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/></svg></i><span><b>Comandă nouă</b>2 produse · plată cu cardul</span></p><p class="st-n"><i class="c"><svg viewBox="0 0 24 24"><path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h4"/></svg></i><span><b>Cerere de ofertă</b>Renovare baie · te sună azi</span></p></div><div class="st-pop" aria-hidden="true"></div>');
  var cur = w.querySelector('.st-cur'), rip = w.querySelector('.st-rip'), res = w.querySelector('.st-res'), pop = w.querySelector('.st-pop'), on = false, tm = [];
  /* what opens when the cursor taps each card: a small, real-looking window (example data) */
  var POPS = [
    { h: 'Programare nouă', t: 'acum 1 min', rows: [['Client', 'Andreea M.'], ['Serviciu', 'Tuns și coafat · 60 min'], ['Când', 'Joi, 14:30']],
      go: 'Confirmă', done: 'Confirmată ✓', alt: 'Altă oră', note: 'Andreea primește confirmarea pe SMS.' },
    { h: 'Comanda #1043', t: 'plătită cu cardul', rows: [['Cană glazurată × 1', '45 lei'], ['Bol mare × 1', '78 lei'], ['<b>Total</b>', '<b>123 lei</b>']],
      go: 'Pregătește coletul', done: 'În lucru ✓', alt: 'Detalii', note: 'Livrare prin curier, 2–3 zile.' },
    { h: 'Cerere de ofertă', t: 'Renovare baie · 6 m²', q: '„Aș vrea gresie nouă și cada înlocuită cu duș.”', rows: [['Telefon', '07•• ••• 214']],
      go: 'Sună acum', done: 'Se apelează…', alt: 'Răspunde', note: 'Răspunsul rapid aduce clientul.' }
  ];
  function popHtml(o) {
    return '<p class="sp-h"><b>' + o.h + '</b><small>' + o.t + '</small></p>' + (o.q ? '<p class="sp-q">' + o.q + '</p>' : '') +
      '<dl>' + o.rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' +
      '<p class="sp-a"><span class="sp-go">' + o.go + '</span><span class="sp-alt">' + o.alt + '</span></p><p class="sp-n">' + o.note + '</p>';
  }
  function rel(el) { var r = el.getBoundingClientRect(), b = w.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }; }
  /* the cursor visits card i: moves, taps it, the window opens, it taps the main button, the window closes */
  function visit(i, t0) {
    var card = res.children[i], o = POPS[i];
    tm.push(setTimeout(function () { var c = rel(card); cur.style.opacity = 1; at(cur, c.x + c.w * .62, c.y + c.h * .55); }, t0));
    tm.push(setTimeout(function () {
      var c = rel(card); cur.classList.add('press'); card.classList.add('press');
      at(rip, c.x + c.w * .62, c.y + c.h * .55); rip.classList.remove('on'); void rip.offsetWidth; rip.classList.add('on');
      pop.innerHTML = popHtml(o); pop.classList.remove('done');
      var pw = Math.min(300, w.clientWidth - 8), px = Math.max(0, Math.min(w.clientWidth - pw, c.x + c.w / 2 - pw / 2));
      pop.style.width = pw + 'px';
      /* below the card if it fits inside the section, otherwise above it */
      var ph = pop.offsetHeight, below = c.y + c.h + 10, room = st.getBoundingClientRect().bottom - w.getBoundingClientRect().top - 12;
      at(pop, px, below + ph <= room ? below : Math.max(0, c.y - ph - 10)); st.classList.add('st-popon'); pop.classList.add('on');
    }, t0 + 900));
    tm.push(setTimeout(function () { cur.classList.remove('press'); card.classList.remove('press'); }, t0 + 1120));
    tm.push(setTimeout(function () { var g = pop.querySelector('.sp-go'); if (!g) return; var c = rel(g); at(cur, c.x + c.w * .5, c.y + c.h * .6); }, t0 + 1700));
    tm.push(setTimeout(function () { var g = pop.querySelector('.sp-go'); if (!g) return; cur.classList.add('press'); g.classList.add('press');
      var c = rel(g); at(rip, c.x + c.w * .5, c.y + c.h * .6); rip.classList.remove('on'); void rip.offsetWidth; rip.classList.add('on'); }, t0 + 2550));
    tm.push(setTimeout(function () { cur.classList.remove('press'); var g = pop.querySelector('.sp-go'); if (g) { g.classList.remove('press'); g.textContent = o.done; } pop.classList.add('done'); }, t0 + 2750));
    tm.push(setTimeout(function () { pop.classList.remove('on'); }, t0 + 3900));
    tm.push(setTimeout(function () { if (!pop.classList.contains('on')) st.classList.remove('st-popon'); }, t0 + 4300));
  }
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
    /* then it goes down and opens each one */
    visit(0, 2300); visit(1, 6600); visit(2, 10900);
    tm.push(setTimeout(function () { cur.style.opacity = 0; }, 15000));
    tm.push(setTimeout(function () { res.classList.remove('on'); }, 15600));
    tm.push(setTimeout(run, 16800));
  }
  new IntersectionObserver(function (es) {
    var v = es[0].isIntersecting;
    if (v && !on) { on = true; tm.push(setTimeout(run, 900)); }
    else if (!v) { on = false; tm.forEach(clearTimeout); tm = []; pop.classList.remove('on'); res.classList.remove('on'); cur.style.opacity = 0; }
  }, { threshold: .3 }).observe(st);
})();
