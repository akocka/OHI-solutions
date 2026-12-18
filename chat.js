/* The contact form at the end of the page: one question at a time.
   Progress bar, back button, answers slide in. Sent with window.ohiSend (forms.js).
   window.ohiChat.open({ msg }) starts it from the hero note, with the message filled in. */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var telOk = function (v) { var d = v.replace(/[^\d+]/g, ''); return /^(\+?40|0)\d{9}$/.test(d) ? '' : 'Scrie un număr valid, de ex. 0740 123 456.'; };

  var NEEDS = ['Site de la zero', 'Magazin online', 'Aplicație web', 'Automatizări', 'Suport clienți', 'Soluții AI', 'Design web', 'Altceva'];
  /* o: { pick, q0, pre, src, label } — the first question's options can change (e.g. the plans) */
  function make(host, o) {
  o = o || {};
  var Q = [
    { k: 'need', q: o.q0 || 'Ce vrei să construim?', hint: 'Alege ce se potrivește cel mai bine.', pick: o.pick || NEEDS },
    { k: 'has', q: 'Ai deja un site acum?', pick: ['Da, am un site', 'Nu, pornim de la zero'] },
    { k: 'name', q: 'Cum te cheamă?', ph: 'Numele tău', attrs: 'autocomplete="name" maxlength="80"', check: function (v) { return v.length < 2 ? 'Scrie-ne numele, ca să știm cum să ți ne adresăm.' : ''; } },
    { k: 'tel', q: function () { return 'La ce număr te sunăm' + (A.name ? ', ' + esc(A.name.split(' ')[0]) : '') + '?'; }, hint: 'Te sunăm noi, de obicei în aceeași zi.', ph: '07xx xxx xxx', attrs: 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20"', check: telOk },
    { k: 'msg', q: 'Vrei să ne spui mai multe?', hint: 'Opțional: ce faci, ce vrei pe site, un exemplu care îți place.', area: true, ph: 'Scrie aici…', last: true }
  ];

  host.innerHTML =
    '<form class="qf" novalidate>' +
      '<div class="qf-top"><button type="button" class="qf-back" aria-label="Înapoi" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>' +
        '<div class="qf-bar" role="progressbar" aria-valuemin="1" aria-valuemax="' + Q.length + '"><i></i></div><span class="qf-n"></span></div>' +
      '<div class="qf-stage" aria-live="polite"></div>' +
      '<input class="ch-hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<p class="ch-note">Folosim datele doar ca să te contactăm. Sau sună: <a href="tel:+40740267706">0740 267 706</a> · <a href="mailto:creativeohi2026@gmail.com">creativeohi2026@gmail.com</a></p>' +
    '</form>';
  var form = host.querySelector('.qf'), stage = host.querySelector('.qf-stage'), back = host.querySelector('.qf-back'),
      bar = host.querySelector('.qf-bar'), num = host.querySelector('.qf-n'), hp = form.company;
  var A = {}, i = 0, busy = false;

  function show(html, dir) {
    var old = stage.firstElementChild, s = document.createElement('div');
    s.className = 'qf-s'; s.innerHTML = html;
    if (old && !still) {
      old.classList.add(dir < 0 ? 'out-r' : 'out-l'); s.classList.add(dir < 0 ? 'in-l' : 'in-r');
      setTimeout(function () { old.remove(); }, 320);
    } else if (old) old.remove();
    stage.appendChild(s); return s;
  }
  function progress(n) {
    bar.style.setProperty('--qp', (n / Q.length).toFixed(3)); bar.setAttribute('aria-valuenow', Math.min(n, Q.length));
    num.textContent = n <= Q.length ? n + ' / ' + Q.length : '';
  }
  function go(n, dir) {
    i = n; var o = Q[n], title = typeof o.q === 'function' ? o.q() : o.q;
    back.hidden = n === 0; progress(n + 1);
    var html = '<p class="qf-q">' + title + '</p>' + (o.hint ? '<p class="qf-h">' + o.hint + '</p>' : '');
    if (o.pick) html += '<div class="qf-opts">' + o.pick.map(function (p) { return '<button type="button" class="qf-o' + (A[o.k] === p ? ' on' : '') + '">' + esc(p) + '</button>'; }).join('') + '</div>';
    else html += (o.area ? '<textarea class="qf-in" name="v" rows="3" maxlength="600" placeholder="' + o.ph + '"></textarea>'
                         : '<input class="qf-in" name="v" ' + o.attrs + ' placeholder="' + o.ph + '">') +
      '<p class="qf-err" role="alert"></p>' +
      '<div class="qf-go"><button type="submit" class="qf-next">' + (o.last ? 'Trimite cererea' : 'Continuă') + '</button>' +
      (o.last ? '<button type="button" class="qf-skip">Trimite fără detalii</button>' : '<span class="qf-kb">sau apasă Enter</span>') + '</div>';
    var s = show(html, dir || 1);
    var inp = s.querySelector('.qf-in');
    if (inp) {
      if (A[o.k]) inp.value = A[o.k];
      if (matchMedia('(hover:hover)').matches || dir === 'focus') setTimeout(function () { inp.focus({ preventScroll: true }); }, 60);
    }
    s.querySelectorAll('.qf-o').forEach(function (b) {
      b.addEventListener('click', function () {
        A[o.k] = b.textContent; s.querySelectorAll('.qf-o').forEach(function (x) { x.classList.toggle('on', x === b); });
        setTimeout(function () { go(n + 1); }, still ? 0 : 220);
      });
    });
    var sk = s.querySelector('.qf-skip'); if (sk) sk.addEventListener('click', function () { A.msg = ''; send(); });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return;
    var o = Q[i]; if (!o || o.pick) return;
    var inp = stage.lastElementChild.querySelector('.qf-in'), err = stage.lastElementChild.querySelector('.qf-err'), v = inp.value.trim(), bad = o.check ? o.check(v) : '';
    if (bad) { err.textContent = bad; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
    A[o.k] = v; if (o.last) send(); else go(i + 1, 'focus');
  });
  back.addEventListener('click', function () { if (i > 0 && !busy) go(i - 1, -1); });

  function send() {
    busy = true; back.hidden = true; progress(Q.length + 1); num.textContent = '';
    show('<div class="qf-wait"><i class="qf-spin"></i><p class="qf-q">Se trimite…</p></div>', 1);
    var done = function () { busy = false; finish(); };
    if (hp.value) { setTimeout(done, 700); return; }
    var p = window.ohiSend ? window.ohiSend({ src: o.src || 'site-formular', name: A.name, tel: A.tel, need: (o.label || 'Formular') + ': ' + A.need, type: A.has,
      msg: 'Vrea: ' + A.need + '\n' + A.has + '\n' + (A.msg ? 'Mesaj: ' + A.msg + '\n' : '') }) : Promise.reject();
    Promise.resolve(p).then(function () { setTimeout(done, still ? 0 : 500); }, function () {
      busy = false; back.hidden = false;
      var s = show('<p class="qf-q">Nu a mers trimiterea.</p><p class="qf-h">Verifică internetul și încearcă din nou, sau sună-ne la <a href="tel:+40740267706">0740 267 706</a>.</p><div class="qf-go"><button type="button" class="qf-next">Încearcă din nou</button></div>', 1);
      s.querySelector('.qf-next').addEventListener('click', send);
    });
  }
  function finish() {
    var s = show('<div class="qf-ok"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7.5"/></svg></i>' +
      '<p class="qf-q">Gata, am primit cererea!</p><p class="qf-h">Te sunăm la ' + esc(A.tel) + ', de obicei în aceeași zi. Pe curând, ' + esc(A.name.split(' ')[0]) + '!</p>' +
      '<p class="qf-sum">' + esc(A.need) + ' · ' + esc(A.has) + (A.msg ? '<br>„' + esc(A.msg) + '”' : '') + '</p>' +
      '<button type="button" class="qf-skip">Trimite altă cerere</button></div>', 1);
    s.querySelector('.qf-skip').addEventListener('click', function () { A = {}; go(0, -1); });
  }
  /* a choice made before opening (e.g. the chip they tapped) skips the first question; back still shows it */
  var pre = (o.pre || '').trim(), hit = pre && Q[0].pick.filter(function (p) { var x = p.toLowerCase(), y = pre.toLowerCase(); return x === y || x.indexOf(y) === 0 || x.slice(-y.length - 1) === ' ' + y; })[0];
  if (hit) { A.need = hit; go(1); } else go(0);
  return { open: function (pre) { if (busy) return; if (pre && pre.msg) A.msg = pre.msg; go(A.need ? i : 0); } };
  }
  window.ohiQF = make;
  var main = document.querySelector('[data-ohi-chat]');
  if (main) window.ohiChat = make(main);
})();
