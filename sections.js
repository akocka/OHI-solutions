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
