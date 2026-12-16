/* 1) A small animated black hole (our own drawing): a glowing disk that turns around a dark centre, a bright ring around it.
      Drawn on every <canvas class="bh">, only while it is on screen.
   2) The laptop section: the lid opens with scroll, then the floating pieces fly out of the screen. */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var ease = function (k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };

  /* ---------- black hole ---------- */
  function hole(cv) {
    var g = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W * .58, cy = H * .54, R = H * .17;
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(11);
    var stars = [], parts = [];
    for (var i = 0; i < 40; i++) stars.push([rnd() * W, rnd() * H, rnd() * .9 + .2]);
    for (var j = 0; j < 520; j++) { var r = R * (1.35 + Math.pow(rnd(), 1.6) * 2.4); parts.push({ r: r, a: rnd() * Math.PI * 2, s: .6 + rnd() * .5, w: rnd() }); }
    function draw(t) {
      g.globalCompositeOperation = 'source-over'; g.fillStyle = '#060403'; g.fillRect(0, 0, W, H);
      stars.forEach(function (s) { g.fillStyle = 'rgba(255,240,220,' + (s[2] * .5) + ')'; g.fillRect(s[0], s[1], 1, 1); });
      var glow = g.createRadialGradient(cx, cy, R * .9, cx, cy, R * 4.2);
      glow.addColorStop(0, 'rgba(255,190,120,.35)'); glow.addColorStop(.4, 'rgba(200,110,50,.12)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      var front = [];
      parts.forEach(function (p) {
        var a = p.a + t * .00055 * p.s * Math.pow(R * 1.4 / p.r, 1.5), x = cx + Math.cos(a) * p.r, y = cy + Math.sin(a) * p.r * .2 - p.r * .05;
        var heat = cl(1.9 - p.r / R * .5), col = 'rgba(255,' + (150 + heat * 90 | 0) + ',' + (70 + heat * 140 | 0) + ',' + (.22 + heat * .5) + ')';
        if (Math.sin(a) > 0) front.push([x, y, col, p.w]); else { g.fillStyle = col; g.fillRect(x, y, 1.6 + p.w, 1.2); }
      });
      /* the light bent over the top: a bright ring around the dark centre */
      g.lineWidth = R * .16; g.strokeStyle = 'rgba(255,225,185,.75)';
      g.beginPath(); g.ellipse(cx, cy, R * 1.12, R * 1.12, 0, 0, Math.PI * 2); g.stroke();
      g.lineWidth = R * .5; g.strokeStyle = 'rgba(255,170,100,.12)'; g.stroke();
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      g.globalCompositeOperation = 'lighter';
      front.forEach(function (f) { g.fillStyle = f[2]; g.fillRect(f[0], f[1], 1.8 + f[3], 1.3); });
      g.globalCompositeOperation = 'source-over';
    }
    var on = false, raf = 0, last = 0;
    function loop(t) { raf = 0; if (!on) return; if (t - last > 33) { last = t; draw(t); } raf = requestAnimationFrame(loop); }
    draw(0);
    if (still) return;
    var io = new IntersectionObserver(function (es) { on = es[0].isIntersecting; if (on && !raf) raf = requestAnimationFrame(loop); });
    io.observe(cv);
    document.addEventListener('visibilitychange', function () { if (document.hidden) on = false; });
  }
  if ('IntersectionObserver' in window) [].forEach.call(document.querySelectorAll('canvas.bh'), function (cv) {
    var d = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect();
    if (b.width) { cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d); }
    hole(cv);
  });

  /* ---------- laptop ---------- */
  var lp = document.querySelector('.lp'); if (!lp) return;
  var pin = lp.querySelector('.lp-pin'), o3 = lp.querySelector('.o3');
  if (o3 && !still) setInterval(function () { if (!document.hidden) o3.classList.toggle('ok'); }, 2200);
  if (still) { pin.style.setProperty('--o', 1); return; }
  var tick = false;
  function frame() {
    tick = false; var r = lp.getBoundingClientRect(), vh = innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    var p = cl(-r.top / (r.height - vh)), open = ease(cl((p + .12) / .45)), out = ease(cl((p - .36) / .4));
    pin.style.setProperty('--lr', (-86 * (1 - open)).toFixed(2) + 'deg');
    pin.style.setProperty('--ls', (.86 + .14 * open).toFixed(4));
    pin.style.setProperty('--o', out.toFixed(4));
  }
  function kick() { if (!tick) { tick = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); kick();
})();
