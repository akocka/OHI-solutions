/* "Site la comandă": drag between the sketch and the finished site. Plays one slow sweep the first time it comes into view. */
(function () {
  var box = document.getElementById('cuba'); if (!box) return;
  var view = box.querySelector('.ba-view'), range = box.querySelector('.ba-range'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var set = function (v) { view.style.setProperty('--p', v + '%'); range.value = v; };
  var touched = false;
  range.addEventListener('input', function () { touched = true; view.style.setProperty('--p', range.value + '%'); });
  /* line the invisible slider up with the picture */
  var fit = function () { var b = box.querySelector('.ba-bar'); box.style.setProperty('--bar', b.offsetHeight + 'px'); range.style.height = view.offsetHeight + 'px'; };
  fit(); addEventListener('resize', fit);
  if (still || !('IntersectionObserver' in window)) return;
  set(100);
  var io = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return; io.disconnect();
    var t0 = performance.now(), D = 2600;
    (function step(now) {
      if (touched) return;
      var k = Math.min(1, (now - t0) / D), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      set(Math.round(100 - 50 * e)); if (k < 1) requestAnimationFrame(step);
    })(t0);
  }, { threshold: .5 });
  io.observe(box);
})();
