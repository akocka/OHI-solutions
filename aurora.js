/* Aurora sign-up: the left steps follow the form; the video falls back to the sculpture if it cannot play. */
(function () {
  var steps = [].slice.call(document.querySelectorAll('.au-step'));
  document.addEventListener('ohistep', function (e) { var n = e.detail; steps.forEach(function (s, i) { s.classList.toggle('on', i === n); s.classList.toggle('done', i < n); }); });
  var v = document.querySelector('.au-v');
  if (v) { var bad = function () { document.querySelector('.au-l').classList.add('novid'); };
    v.addEventListener('error', bad, true); var src = v.querySelector('source'); if (src) src.addEventListener('error', bad);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) v.pause(); }
})();
