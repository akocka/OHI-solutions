/* OHI intro: the chosen logo reveal, played once per visit, then handed over to the page.
   1. On orange: one cream line draws out from the centre (bright tips run ahead), folds into the two
      linked brackets, clicks together with a spark, and "creative ohi" springs out with a spark on the i.
   2. Hand-over: the orange curtain lifts, the logo shrinks and flies into the header's logo spot,
      takes the page colours, and the hero plays in underneath.
   Click, tap or any key skips. Reduced motion or a repeat visit in the same session: no intro. */
(function () {
  var html = document.documentElement;
  var seen = false; try { seen = sessionStorage.getItem('ohi-intro') === '1'; } catch (e) {}
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (seen || still) { html.classList.add('intro-done'); return; }
  try { sessionStorage.setItem('ohi-intro', '1'); } catch (e) {}
  html.classList.add('intro-on');

  var NS = 'http://www.w3.org/2000/svg';
  var cl = function (x, a, b) { a = a || 0; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, x)); }, L = function (a, b, k) { return a + (b - a) * k; };
  var oExpo = function (x) { x = cl(x); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };
  var oBack = function (x, c) { c = c || 1.7; x = cl(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  var io5 = function (x) { x = cl(x); return x < .5 ? 16 * Math.pow(x, 5) : 1 - Math.pow(-2 * x + 2, 5) / 2; };
  var ioC = function (x) { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var hex = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); };
  var mix = function (a, b, k) { var A = hex(a), B = hex(b); return 'rgb(' + A.map(function (v, i) { return Math.round(L(v, B[i], cl(k))); }).join(',') + ')'; };
  var T = function (p) { return 'M' + p[0] + ' ' + p[1] + 'L' + p[2] + ' ' + p[3] + 'Q' + p[4] + ' ' + p[5] + ' ' + p[6] + ' ' + p[7] + 'L' + p[8] + ' ' + p[9] + 'Q' + p[10] + ' ' + p[11] + ' ' + p[12] + ' ' + p[13] + 'L' + p[14] + ' ' + p[15]; };
  var AF = [62, 14, 24, 14, 14, 14, 14, 24, 14, 58, 14, 68, 24, 68, 40, 68], BF = [38, 86, 76, 86, 86, 86, 86, 76, 86, 42, 86, 32, 76, 32, 60, 32];
  var AL = [50, 50, 12, 50, 4.2, 50, -3.7, 50, -37.7, 50, -45.5, 50, -53.4, 50, -69.4, 50], BL = [50, 50, 88, 50, 95.8, 50, 103.7, 50, 137.7, 50, 145.5, 50, 153.4, 50, 169.4, 50];
  var lerpP = function (a, b, k) { return a.map(function (v, i) { return L(v, b[i], typeof k == 'function' ? k(i >> 1) : k); }); };

  var el = document.createElement('div'); el.className = 'ohi-intro'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i class="oi-bg"></i><svg class="oi-svg" xmlns="' + NS + '"><g id="oiAll"><g id="oiMark"><path id="oiA" fill="none" stroke-linecap="square" stroke-width="11" pathLength="1"/><path id="oiB" fill="none" stroke-linecap="square" stroke-width="11" pathLength="1"/></g>' +
    '<g id="oiS1"></g><rect id="oiTA"/><rect id="oiTB"/></g><g id="oiW"><defs><clipPath id="oiWc"><rect id="oiWcr"/></clipPath></defs><g clip-path="url(#oiWc)"><g id="oiWord"></g></g><g id="oiS2"></g></g></svg>' +
    '<button class="oi-skip" type="button">Sari peste</button>';
  var $ = function (id) { return el.querySelector('#' + id); };
  var W, H, V, cx, cy, MB, ML, F, GAP, wt, letters = [], wtw = 0, wx, mxL, yb, fA = .992, fD = .31, t0 = 0, raf = 0, done = false;

  function build() {
    W = innerWidth; H = innerHeight; V = Math.min(W, H) / 100; cx = W / 2; cy = H / 2;
    var P = H > W; MB = (P ? 40 : 34) * V; ML = 13.5 * V; F = (P ? 10 : 9.6) * V; GAP = 3 * V;
    var word = $('oiWord'); word.innerHTML = '';
    wt = document.createElementNS(NS, 'text'); wt.setAttribute('font-family', 'DM Sans'); wt.setAttribute('font-weight', '500'); wt.setAttribute('font-size', F); wt.setAttribute('dominant-baseline', 'alphabetic'); wt.setAttribute('letter-spacing', (-.02 * F).toFixed(2));
    letters = 'creative ohi'.split('').map(function (c) { var s = document.createElementNS(NS, 'tspan'); s.textContent = c; wt.appendChild(s); return s; });
    word.appendChild(wt); wtw = wt.getBBox().width;
    /* sit the text so its visible letters (tops of h, t, i down to the baseline) are centred on the logo, not the font's em box */
    yb = cy + F * .36;
    try {
      var cx2 = document.createElement('canvas').getContext('2d'); cx2.font = '500 ' + F + 'px "DM Sans"';
      var m = cx2.measureText('creative ohi');
      if (m.actualBoundingBoxAscent) yb = cy + (m.actualBoundingBoxAscent - (m.actualBoundingBoxDescent || 0)) / 2;
      if (m.fontBoundingBoxAscent) { fA = m.fontBoundingBoxAscent / F; fD = m.fontBoundingBoxDescent / F; }
    } catch (e) {}
    var lx = cx - (ML + GAP + wtw) / 2; mxL = lx + ML / 2; wx = lx + ML + GAP;
    var r = $('oiWcr'); r.setAttribute('y', cy - F); r.setAttribute('height', F * 2); r.setAttribute('x', wx - .2 * V); r.setAttribute('width', wtw + 3 * V);
  }
  function mark(x, y, size, rot) { $('oiMark').setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + size / 100 + ') translate(-50 -50)'); }
  function burst(id, x, y, t, R, len, col, n, w, rot) {
    var g = $(id); if (!g.childNodes.length) for (var i = 0; i < n; i++) { var l = document.createElementNS(NS, 'line'); l.setAttribute('stroke-linecap', 'square'); g.appendChild(l); }
    var p = oExpo(t / .5), on = t > 0 && t < .5;
    [].forEach.call(g.childNodes, function (l, i) { var an = (i / n) * Math.PI * 2 + rot, r1 = R * (1 + .7 * p), r2 = r1 + len * (1 - p);
      l.setAttribute('x1', x + Math.cos(an) * r1); l.setAttribute('y1', y + Math.sin(an) * r1); l.setAttribute('x2', x + Math.cos(an) * r2); l.setAttribute('y2', y + Math.sin(an) * r2);
      l.setAttribute('stroke', col); l.setAttribute('stroke-width', w * (1 - p * p)); l.style.opacity = on ? 1 : 0; });
  }
  var CR = '#F3EDE0', DK = '#2B2118';
  /* the reveal, t in seconds (0 .. 2.9) */
  function reveal(t) {
    var k = function (i) { return oBack((t - .42 - i * .05) / .5, 1.25); };
    $('oiA').setAttribute('d', T(lerpP(AL, AF, k))); $('oiB').setAttribute('d', T(lerpP(BL, BF, k)));
    $('oiA').setAttribute('stroke', CR); $('oiB').setAttribute('stroke', mix(CR, DK, (t - .5) / .4));
    var dr = oExpo(t / .38);
    ['oiA', 'oiB'].forEach(function (id) { var s = $(id).style; s.strokeDasharray = '1 1'; s.strokeDashoffset = 1 - dr; s.opacity = t > .02 ? 1 : 0; });
    var ms = MB * .62 / 100, tw = 2.2 * V, tipOn = t > .02 && t < .42;
    [['oiTA', -1], ['oiTB', 1]].forEach(function (a) { var e = $(a[0]), x = cx + a[1] * dr * 119.4 * ms; e.setAttribute('x', x - tw / 2); e.setAttribute('y', cy - tw / 2); e.setAttribute('width', tw); e.setAttribute('height', tw); e.setAttribute('fill', '#FFF8EC'); e.style.opacity = tipOn ? 1 : 0; e.setAttribute('transform', 'rotate(45 ' + x + ' ' + cy + ')'); });
    var tc = 1.02, punch = t > tc ? 1 + .16 * Math.exp(-(t - tc) * 9) * Math.cos((t - tc) * 22) : 1;
    var mv = io5((t - 1.45) / .55);
    mark(L(cx, mxL, mv), cy, L(MB * .62, ML, mv) * punch, t > tc && t < 1.4 ? -6 * Math.exp(-(t - tc) * 10) * Math.sin((t - tc) * 24) : 0);
    burst('oiS1', cx, cy, t - tc, MB * .62 * .62, 5 * V, CR, 10, 1.1 * V, .3);
    var s = oBack((t - 1.62) / .6, 1.4);
    wt.setAttribute('fill', CR); wt.setAttribute('x', wx - (1 - s) * (wtw * .55 + GAP));
    letters.forEach(function (l) { l.setAttribute('y', yb); l.setAttribute('fill-opacity', t > 1.62 ? 1 : 0); });
    var ix = wx + wtw, iy = cy - F * .42; try { var e = wt.getExtentOfChar(11); ix = e.x + e.width / 2; iy = e.y + e.height * .2; } catch (_) {}
    burst('oiS2', ix, iy, t - 2.35, 1.6 * V, 3.2 * V, CR, 8, .6 * V, .4);
  }
  /* the hand-over (u 0..1): logo flies into the header, takes the page colours; the curtain lifts */
  var dest = null;
  function handover(u) {
    if (!dest) {
      var cs = getComputedStyle(html), ink = (cs.getPropertyValue('--ink') || '').trim(), acc = (cs.getPropertyValue('--acc') || '').trim();
      dest = { ink: /^#[0-9a-f]{6}$/i.test(ink) ? ink : '#2A251B', acc: /^#[0-9a-f]{6}$/i.test(acc) ? acc : '#C4521F' };
    }
    /* measured every frame: the header is still sliding in while the logo flies, so it lands exactly where the header logo is */
    var lg = document.querySelector('.hx-logo svg'), wm = document.querySelector('.hx-wm');
    if (lg) { var r = lg.getBoundingClientRect(); dest.x = r.left + r.width / 2; dest.y = r.top + r.height / 2; dest.k = r.width / ML; } else { dest.x = mxL; dest.y = cy; dest.k = 1; }
    if (wm) { var q = wm.getBoundingClientRect(); dest.wx = q.left; var fs = parseFloat(getComputedStyle(wm).fontSize); dest.wy = q.top + (fs - (fA + fD) * fs) / 2 + fA * fs; dest.wk = fs / F; } else { dest.wx = wx; dest.wy = yb; dest.wk = 1; }
    if (!lg) {   /* a page without the new header (e.g. the waitlist page): the logo shrinks a little and fades, no flight */
      var f = ioC(u / .33), z = L(1, .85, f), svg = el.querySelector('.oi-svg');
      svg.style.opacity = (1 - f).toFixed(3);
      svg.style.transformOrigin = cx + 'px ' + cy + 'px'; svg.style.transform = 'scale(' + z.toFixed(4) + ')';
      return;
    }
    var e = ioC(u), k = L(1, dest.k, e), dx = (dest.x - mxL) * e, dy = (dest.y - cy) * e;
    $('oiAll').setAttribute('transform', 'translate(' + (mxL + dx) + ' ' + (cy + dy) + ') scale(' + k + ') translate(' + -mxL + ' ' + -cy + ')');
    var k2 = L(1, dest.wk, e), wx2 = L(wx, dest.wx, e), wy2 = L(yb, dest.wy, e);
    $('oiW').setAttribute('transform', 'translate(' + wx2 + ' ' + wy2 + ') scale(' + k2 + ') translate(' + -wx + ' ' + -yb + ')');
    $('oiA').setAttribute('stroke', mix(CR, dest.ink, u * 1.4)); $('oiB').setAttribute('stroke', mix(DK, dest.acc, u * 1.4));
    wt.setAttribute('fill', mix(CR, dest.ink, u * 1.4));
    letters.forEach(function (l, i) { if (i > 8) l.setAttribute('fill', mix(CR, dest.acc, u * 1.4)); });
  }
  var DUR = 2.9, HAND = 1.0;
  function tick(now) {
    if (!t0) t0 = now;
    var t = (now - t0) / 1000;
    if (t < DUR) reveal(t);
    else {
      reveal(DUR);
      /* no header to fly into: the logo fades on the orange first, then the curtain lifts over a clean page */
      var hdr = !!document.querySelector('.hx-logo svg'), lift = hdr ? 0 : .35, span = hdr ? HAND : HAND + .5;
      var u = cl((t - DUR) / span);
      if (!el.classList.contains('out') && u >= lift) { el.classList.add('out'); html.classList.remove('intro-on'); html.classList.add('intro-done', 'intro-hand'); }
      handover(u);
      if (u >= 1) return finish();
    }
    raf = requestAnimationFrame(tick);
  }
  function finish() {
    if (done) return; done = true; cancelAnimationFrame(raf);
    html.classList.remove('intro-on', 'intro-hand'); html.classList.add('intro-done');
    el.classList.add('gone'); setTimeout(function () { el.remove(); }, 450);
  }
  function skip() { if (done) return; if (t0 && (performance.now() - t0) / 1000 < DUR) t0 = performance.now() - DUR * 1000; }
  el.addEventListener('pointerdown', skip); addEventListener('keydown', function k(e) { if (done) return removeEventListener('keydown', k); skip(); });

  function start() {
    document.body.appendChild(el); html.classList.add('intro-m');
    var go = function () { try { build(); reveal(0); } catch (e) { return finish(); } raf = requestAnimationFrame(tick); };
    var f = document.fonts && document.fonts.load ? document.fonts.load('500 100px "DM Sans"') : Promise.resolve();
    Promise.race([f, new Promise(function (r) { setTimeout(r, 700); })]).then(go, go);
    setTimeout(finish, 9000);   // never block the page
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
