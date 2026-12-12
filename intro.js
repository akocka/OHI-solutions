/* OHI intro: a loader with big block numbers counting to 100% (middle left), then the brown curtain lifts and the page plays in.
   Shown once per visit (session). Reduced motion: no loader. */
(function () {
  var html = document.documentElement;
  var seen = false; try { seen = sessionStorage.getItem('ohi-intro') === '1'; } catch (e) {}
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (seen || still) { html.classList.add('intro-done'); return; }
  try { sessionStorage.setItem('ohi-intro', '1'); } catch (e) {}
  html.classList.add('intro-on');

  /* block digits: thick 7-segment shapes on a 60 x 100 grid */
  var T = 21, H = 100, W = 62, M = 50;
  var SEG = { a: [0, 0, W, T], b: [W - T, 0, T, M + T / 2], c: [W - T, M - T / 2, T, H - M + T / 2], d: [0, H - T, W, T], e: [0, M - T / 2, T, H - M + T / 2], f: [0, 0, T, M + T / 2], g: [0, M - T / 2, W, T] };
  var DIG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
  function digit(n, x) { return DIG[n].split('').map(function (s) { var r = SEG[s]; return '<rect x="' + (x + r[0]) + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '"/>'; }).join(''); }
  function pct(x) { /* small hollow boxes and a slash, like a stencil % */
    var o = function (bx, by) { return '<path fill-rule="evenodd" d="M' + bx + ' ' + by + 'h24v34h-24z M' + (bx + 9) + ' ' + (by + 9) + 'h6v16h-6z"/>'; };
    return o(x, 34) + '<polygon points="' + (x + 44) + ',34 ' + (x + 60) + ',34 ' + (x + 34) + ',100 ' + (x + 18) + ',100"/>' + o(x + 50, 66);
  }
  function svg(v) {
    var s = String(v), x = 0, body = '';
    for (var i = 0; i < s.length; i++) { body += digit(+s[i], x); x += W + 8; }
    body += pct(x + 4); x += 80;
    return '<svg viewBox="-6 0 ' + (x + 12) + ' 100" aria-hidden="true"><g transform="skewX(-9) translate(12 0)">' + body + '</g></svg>';
  }

  var el = document.createElement('div'); el.className = 'ohi-intro'; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-label', 'Se încarcă');
  el.innerHTML = '<div class="oi-n"></div><p class="oi-l">OHI</p><span class="oi-bar"><i></i></span>';
  var mount = function () { document.body.appendChild(el); html.classList.add('intro-m'); };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  var n = el.querySelector('.oi-n'), bar = el.querySelector('.oi-bar i'), t0 = performance.now(), loaded = false, last = -1;
  addEventListener('load', function () { loaded = true; });
  setTimeout(function () { loaded = true; }, 4000);          // never wait longer than 4 s
  function tick(now) {
    var t = (now - t0) / 1000;
    /* climbs quickly to 90 while the page loads, the last 10 once everything is in */
    var cap = loaded ? 100 : 90, v = Math.min(cap, Math.round(100 * (1 - Math.pow(1 - Math.min(1, t / 1.7), 3))));
    if (loaded && t > 1.7) v = Math.min(100, last + 3);
    if (v !== last) { last = v; n.innerHTML = svg(v); bar.style.width = v + '%'; el.setAttribute('aria-valuenow', v); }
    if (v < 100) requestAnimationFrame(tick); else setTimeout(out, 260);
  }
  function out() {
    el.classList.add('out');
    setTimeout(function () { html.classList.remove('intro-on'); html.classList.add('intro-done'); }, 520);
    setTimeout(function () { el.remove(); }, 1500);
  }
  requestAnimationFrame(tick);
})();
