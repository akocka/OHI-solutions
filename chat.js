/* The request machine: five short questions. The client's business card fills in while they answer;
   sliding the knob feeds the card into the slot and a receipt of the request prints out.
   Used at the end of the page and in the pop-up (forms.js). Sent with window.ohiSend.
   A plain tap (or Enter) on the knob sends too, so nobody has to be able to drag. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var telOk = function (v) { var d = v.replace(/[^\d+]/g, ''); return /^(\+?40|0)\d{9}$/.test(d) ? '' : 'Scrie un număr valid, de ex. 0740 123 456.'; };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, still ? 0 : ms); }); };
  var EASE = 'cubic-bezier(.16,1,.3,1)';

  /* what they need: the answer, the word on the card, the next question */
  var NEED = [
    { t: 'Să fiu găsit și sunat', tag: 'Site', c: 'a', q: 'Cum te găsesc clienții acum?', o: ['Din vorbă în vorbă', 'Facebook sau Instagram', 'Am deja un site', 'Nu prea mă găsesc'] },
    { t: 'Să vând online', tag: 'Magazin', c: 'b', q: 'Câte produse ai?', o: ['Sub 20', '20–50', 'Peste 50', 'Nu știu încă'] },
    { t: 'Ceva făcut special', tag: 'Personalizat', c: 'c', q: 'Ce ar trebui să facă?', o: ['Programări', 'Conturi pentru clienți', 'Să lucreze singur ceva', 'Altceva'] },
    { t: 'Nu știu încă', tag: 'Vorbim', c: 'd', q: 'Ce te încurcă cel mai mult?', o: ['Nu mă sună destui', 'Răspund mereu la aceleași lucruri', 'Site-ul meu e vechi', 'Altceva'] }
  ];
  function needOf(pre) {
    var p = (pre || '').toLowerCase(); if (!p) return -1;
    return /^magazin/.test(p) ? 1 : /^(personalizat|aplica|automat|suport|ai\b|solu)/.test(p) ? 2 : 0;
  }

  function make(host, o) {
    o = o || {};
    var A = { need: -1 }, i = 0, busy = false, seen = o.pre || '';
    var Q = [
      { q: 'Ce ai nevoie?', pick: function () { return NEED.map(function (n) { return n.t; }); }, get: function () { return A.need < 0 ? '' : NEED[A.need].t; },
        set: function (v, k) { if (k !== A.need) { A.has = ''; seen = ''; } A.need = k; } },
      { q: function () { return NEED[A.need].q; }, pick: function () { return NEED[A.need].o; }, get: function () { return A.has; }, set: function (v) { A.has = v; } },
      { q: 'Cum se numește firma ta?', k: 'biz', ph: 'ex. Salon Ana', at: 'autocomplete="organization" maxlength="60"', skip: 'Nu am încă o firmă', check: function (v) { return v.length < 2 ? 'Scrie numele firmei sau apasă mai jos.' : ''; } },
      { q: 'Și pe tine cum te cheamă?', k: 'name', ph: 'Numele tău', at: 'autocomplete="name" maxlength="60"', check: function (v) { return v.length < 2 ? 'Scrie-ne numele, ca să știm cum să ți ne adresăm.' : ''; } },
      { q: function () { return 'La ce număr te sunăm' + (A.name ? ', ' + esc(A.name.split(' ')[0]) : '') + '?'; }, k: 'tel', ph: '07xx xxx xxx', at: 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20"', check: telOk }
    ];

    host.innerHTML =
      '<form class="ak" novalidate>' +
        '<div class="ak-air" aria-hidden="true">' +
          '<div class="ak-card"><svg viewBox="0 0 300 186" preserveAspectRatio="xMidYMid slice"><path d="M-20 150C60 60 130 190 200 104S290 20 330 60" /><path d="M-20 176C70 96 140 214 214 130S300 50 330 90" /></svg>' +
            '<b class="ak-biz"></b><em class="ak-tag"></em><span class="ak-who"></span><span class="ak-tel"></span></div>' +
          '<i class="ak-ring"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" pathLength="1"/><path pathLength="1" d="m15.500 24.500 6 6 11-12.500"/></svg></i>' +
          '<div class="ak-rec"></div>' +
        '</div>' +
        '<div class="ak-box"><i class="ak-slot" aria-hidden="true"></i>' +
          '<div class="ak-top"><button type="button" class="ak-back" aria-label="Înapoi" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button><p class="ak-led"><span class="ak-sr"></span>' + Q.map(function () { return '<i aria-hidden="true"></i>'; }).join('') + '</p></div>' +
          '<div class="ak-st"></div>' +
          '<input class="ak-hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true"></div>' +
        '<p class="ak-note">Folosim datele doar ca să te sunăm. <a href="/confidentialitate">Confidențialitate</a> · <a href="tel:+40740267706">0740 267 706</a></p>' +
      '</form>';
    var $ = function (s) { return host.querySelector(s); }, form = $('.ak'), st = $('.ak-st'), back = $('.ak-back'), air = $('.ak-air'), card = $('.ak-card'), ring = $('.ak-ring'), rec = $('.ak-rec'), leds = [].slice.call(host.querySelectorAll('.ak-led i')), sr = $('.ak-sr'), hp = form.elements.company;

    /* the card shows what we know so far */
    function put(sel, v, ph) { var e = $(sel); e.textContent = v || ph; e.classList.toggle('no', !v); }
    function paint() {
      var n = NEED[A.need], b = A.biz || (A.nobiz ? A.name : '');
      card.dataset.c = n ? n.c : ''; put('.ak-biz', b, 'Firma ta'); put('.ak-tag', n && n.tag, ''); put('.ak-who', A.name, 'Numele tău'); put('.ak-tel', A.tel, '07•• ••• •••');
      $('.ak-biz').style.setProperty('--fs', b && b.length > 26 ? '.62' : b && b.length > 13 ? '.78' : '1');
    }
    function hop() { if (!still && card.animate) card.animate([{ translate: '0 0' }, { translate: '0 -9px', offset: .35 }, { translate: '0 2px', offset: .7 }, { translate: '0 0' }], { duration: 480, easing: 'ease-out' }); }
    var feed = function (p) { form.style.setProperty('--p', p.toFixed(4)); };

    function view(html, dir) {
      var old = st.lastElementChild, s = document.createElement('div'); s.className = 'ak-s'; s.innerHTML = html;
      if (old && !still) { old.classList.add('out'); old.style.setProperty('--d', -dir); old.inert = true; setTimeout(function () { old.remove(); }, 240); s.classList.add('in'); s.style.setProperty('--d', dir); } else if (old) old.remove();
      st.appendChild(s); return s;
    }
    var val = function (x) { return typeof x === 'function' ? x() : x; };
    function lights(n) { leds.forEach(function (l, k) { l.className = k < n ? 'on' : k === n ? 'now' : ''; }); sr.textContent = n < Q.length ? 'Întrebarea ' + (n + 1) + ' din ' + Q.length : 'Gata de trimis'; }

    function go(n, dir, focus) {
      i = n; back.hidden = n === 0; lights(n); if (n >= Q.length) { ready(dir); return; }
      var q = Q[n], s, pick = q.pick && q.pick();
      if (pick) {
        s = view('<p class="ak-q" tabindex="-1">' + val(q.q) + '</p><div class="ak-keys">' + pick.map(function (p) { return '<button type="button" aria-pressed="' + (q.get() === p) + '">' + esc(p) + '</button>'; }).join('') + '</div>', dir);
        [].forEach.call(s.querySelectorAll('button'), function (b, k) { b.addEventListener('click', function () {
          if (i !== n || s.inert) return; q.set(pick[k], k); [].forEach.call(s.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b); });
          paint(); hop(); s.inert = true; setTimeout(function () { go(n + 1, 1, b.matches(':focus-visible')); }, still ? 0 : 260);
        }); });
        if (focus) s.querySelector('.ak-q').focus({ preventScroll: true });
        return;
      }
      s = view('<label class="ak-q" for="ak-' + q.k + (o.pop ? 'p' : '') + '">' + val(q.q) + '</label><div class="ak-f"><input id="ak-' + q.k + (o.pop ? 'p' : '') + '" ' + q.at + ' placeholder="' + q.ph + '"><button type="submit" aria-label="Continuă"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div><p class="ak-err" role="alert"></p>' + (q.skip ? '<button type="button" class="ak-skip">' + q.skip + '</button>' : ''), dir);
      var inp = s.querySelector('input'); inp.value = A[q.k] || '';
      inp.addEventListener('input', function () { A[q.k] = inp.value.trim(); paint(); inp.removeAttribute('aria-invalid'); s.querySelector('.ak-err').textContent = ''; });
      if (focus || matchMedia('(hover:hover)').matches && document.activeElement !== document.body) inp.focus({ preventScroll: true });
      var sk = s.querySelector('.ak-skip'); if (sk) sk.addEventListener('click', function () { A.biz = ''; A.nobiz = true; paint(); hop(); go(n + 1, 1, true); });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var q = Q[i]; if (busy || !q || !q.k) return;
      var s = st.lastElementChild, inp = s.querySelector('input'), v = inp.value.trim(), bad = q.check(v);
      if (bad) { s.querySelector('.ak-err').textContent = bad; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
      A[q.k] = v; if (q.k === 'biz') A.nobiz = false; paint(); hop(); if (i === Q.length - 1) inp.blur(); go(i + 1, 1, true);
    });
    back.addEventListener('click', function () { if (i > 0 && !busy) go(i - 1, -1); });

    /* slide to send */
    var track, knob;
    function ready(dir, msg) {
      feed(0); var s = view('<p class="ak-q">' + (msg ? 'Nu a mers trimiterea.' : 'Gata. O trimitem?') + '</p><p class="ak-h">' + (msg || 'Te sunăm, de obicei în aceeași zi. Nu plătești nimic acum.') + '</p>' +
        '<div class="ak-tr"><span class="ak-fill"></span><span class="ak-lb">Glisează ca să trimiți</span><button type="button" class="ak-kn" aria-label="Trimite cererea"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path class="ar" d="M5 12h14M13 6l6 6-6 6"/><path class="ck" pathLength="1" d="m5.500 12.500 4.500 4.500 9-10"/></svg></button></div>', dir || 1);
      track = s.querySelector('.ak-tr'); knob = s.querySelector('.ak-kn'); if (matchMedia('(hover:hover)').matches) knob.focus({ preventScroll: true });
      var x0 = null, max = 1, p = 0, moved = false, by = 0;
      track.addEventListener('pointerdown', function (e) { if (busy || e.button) return; x0 = e.clientX; moved = false; max = track.clientWidth - knob.offsetWidth - 12; track.setPointerCapture(e.pointerId); track.classList.add('drag'); });
      track.addEventListener('pointermove', function (e) { if (x0 === null) return; var d = e.clientX - x0; if (Math.abs(d) > 4) moved = true; p = Math.max(0, Math.min(1, d / max)); feed(p); });
      var up = function (e) {
        if (x0 === null) return; x0 = null; track.classList.remove('drag'); by = Date.now();
        if (p > .72) glide(p); else { var q = p; p = 0; run(q, 0, 380); if (!moved && e.type === 'pointerup') { var b = knob.getBoundingClientRect(); if (e.clientX >= b.left - 4 && e.clientX <= b.right + 4) glide(0); else nudge(); } }
      };
      track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
      knob.addEventListener('click', function () { if (!busy && Date.now() - by > 400) glide(0); });   // keyboard and screen readers
    }
    var nudge = function () { if (!still && knob.animate) knob.animate([{ translate: '0 0' }, { translate: '26px 0' }, { translate: '0 0' }], { duration: 520, easing: EASE }); };
    var tick = 0;
    function run(a, b, ms) {
      var me = ++tick; if (still) { feed(b); return Promise.resolve(); }
      return new Promise(function (ok) { var t0 = 0; requestAnimationFrame(function f(t) { if (me !== tick) return ok(); t0 = t0 || t; var q = Math.min(1, (t - t0) / ms); feed(a + (b - a) * (1 - Math.pow(1 - q, 3))); q < 1 ? requestAnimationFrame(f) : ok(); }); });
    }
    function glide(from) { if (busy) return; busy = true; back.hidden = true; run(from, 1, 260 + 520 * (1 - from)).then(send); }

    function send() {
      var n = NEED[A.need], lb = track.querySelector('.ak-lb'); lb.textContent = 'Se trimite…'; track.parentNode.querySelector('.ak-q').textContent = 'O clipă…'; track.parentNode.querySelector('.ak-h').textContent = 'Îți trimitem cererea.'; track.classList.add('full'); form.classList.add('ak-run');
      var job = hp.value ? wait(600) : window.ohiSend ? window.ohiSend({ src: o.src || 'site-formular', name: A.name, biz: A.biz, tel: A.tel, need: (o.label || 'Formular') + ': ' + (seen || n.tag), type: A.has,
        msg: 'Vrea: ' + n.t + '\n' + n.q + ' ' + A.has + '\n' + (A.biz ? 'Firma: ' + A.biz + '\n' : 'Nu are încă firmă\n') + (seen ? 'A ales pe site: ' + seen + '\n' : '') + (A.msg ? 'Mesaj: ' + A.msg + '\n' : '') }) : Promise.reject();
      Promise.all([job, wait(1100)]).then(paid, function () {
        busy = false; form.classList.remove('ak-run'); back.hidden = false;
        run(1, 0, 600); ready(1, 'Verifică internetul și încearcă din nou, sau sună-ne la <a href="tel:+40740267706">0740 267 706</a>.');
      });
    }
    function paid() {
      form.classList.add('ak-ok'); track.classList.add('done'); track.querySelector('.ak-lb').textContent = 'Trimis'; sr.textContent = 'Cererea a fost trimisă'; leds.forEach(function (l) { l.className = 'on ok'; });
      var n = NEED[A.need], d = new Date();
      rec.innerHTML = '<b>creative ohi</b><small>' + d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' }) + ', ' + d.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }) + '</small><dl>' +
        '<div><dt>' + (A.biz ? 'Firma' : 'Nume') + '</dt><dd>' + esc(A.biz || A.name) + '</dd></div><div><dt>Vrea</dt><dd>' + esc(n.t.charAt(0).toLowerCase() + n.t.slice(1)) + '</dd></div><div><dt>Telefon</dt><dd>' + esc(A.tel) + '</dd></div><div class="t"><dt>De plată acum</dt><dd>0 lei</dd></div></dl><i class="ak-stamp">Primit</i>';
      wait(750).then(function () {
        form.classList.add('ak-out'); var h = rec.offsetHeight; air.style.setProperty('--ah', h + 26 + 'px');
        if (!still && rec.animate) rec.animate([{ transform: 'translateY(102%)' }, { transform: 'translateY(74%)', offset: .16 }, { transform: 'translateY(74%)', offset: .24 }, { transform: 'translateY(48%)', offset: .42 }, { transform: 'translateY(48%)', offset: .5 }, { transform: 'translateY(16%)', offset: .74 }, { transform: 'translateY(16%)', offset: .81 }, { transform: 'none' }], { duration: 1900, easing: 'linear' });
        return wait(1500);
      }).then(function () {
        busy = false;
        var s = view('<p class="ak-q" tabindex="-1">Gata, ' + esc(A.name.split(' ')[0]) + '. Te sunăm noi.</p><p class="ak-h">De obicei în aceeași zi, la ' + esc(A.tel) + '.</p><button type="button" class="ak-skip">Trimite altă cerere</button>', 1);
        s.querySelector('.ak-q').focus({ preventScroll: true });
        s.querySelector('.ak-skip').addEventListener('click', function () { form.classList.remove('ak-ok', 'ak-out', 'ak-run'); air.style.removeProperty('--ah'); rec.innerHTML = ''; A = { need: -1 }; seen = ''; feed(0); paint(); go(0, -1); });
      });
    }

    A.need = needOf(o.pre); paint(); go(A.need >= 0 ? 1 : 0, 1);
    return { open: function (x) { if (busy) return; if (x && x.msg) A.msg = x.msg; } };
  }
  window.ohiQF = make;
  var main = document.querySelector('[data-ohi-chat]');
  if (main) window.ohiChat = make(main);
})();
