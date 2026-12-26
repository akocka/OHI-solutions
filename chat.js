/* The request form: five clear questions, one at a time. Above them a small website builds itself from the answers
   (what they need, their firm's name, their own name, the phone number). Used at the end of the page and in the
   pop-up (forms.js). Sent with window.ohiSend. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var telOk = function (v) { var d = v.replace(/[^\d+]/g, ''); return /^(\+?40|0)\d{9}$/.test(d) ? '' : 'Scrie un număr valid, de ex. 0740\u00a0123\u00a0456.'; };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, still ? 0 : ms); }); };

  /* the answer, its icon, what the little site becomes, the next question */
  var NEED = [
    { t: 'Să fiu găsit și sunat', tag: 'Site', c: 'a', h: 'Sună-ne chiar azi.', b: 'Sună acum', ic: '<path d="M6 3h4l2 5-2.500 2a12 12 0 0 0 5 5L17 12.500l4 2V19q0 2-2 2C10 21 3 14 4 5q0-2 2-2z"/>', q: 'Cum te găsesc clienții acum?', o: ['Din recomandări', 'Pe Facebook sau Instagram', 'Am deja un site', 'Nu prea mă găsesc'] },
    { t: 'Să vând online', tag: 'Magazin', c: 'b', h: 'Alege, noi livrăm.', b: 'Cumpără', ic: '<path d="M2 4h3l2.500 11h11L21 7.500H6"/><circle cx="9" cy="19.500" r="1.500"/><circle cx="17" cy="19.500" r="1.500"/>', q: 'Câte produse ai?', o: ['Sub 20', 'Între 20 și 50', 'Peste 50', 'Nu știu încă'] },
    { t: 'Ceva făcut special', tag: 'Personalizat', c: 'c', h: 'Alege ziua ta.', b: 'Rezervă', ic: '<path d="M12 3l2.200 6.300L21 12l-6.800 2.700L12 21l-2.200-6.300L3 12l6.800-2.700z"/>', q: 'Ce vrei să poată face?', o: ['Programări online', 'Conturi pentru clienți', 'Mesaje trimise automat', 'Altceva'] },
    { t: 'Nu știu încă', tag: 'Vorbim', c: 'd', h: 'Aici vine site-ul tău.', b: 'Contact', ic: '<path d="M8 9a4 4 0 1 1 5.500 3.700Q12 13.400 12 15.500"/><path d="M12 19.500v.01"/>', q: 'Ce te încurcă cel mai mult?', o: ['Nu mă sună destui clienți', 'Răspund mereu la aceleași întrebări', 'Site-ul meu e vechi', 'Altceva'] }
  ];
  function needOf(pre) {
    var p = (pre || '').toLowerCase(); if (!p) return -1;
    return /^magazin/.test(p) ? 1 : /^(personalizat|aplica|automat|suport|ai\b|solu)/.test(p) ? 2 : 0;
  }
  var CK = '<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="m6 12.500 4 4 8-9"/></svg>', AR = '<path d="M5 12h14M13 6l6 6-6 6"/>';
  var knob = function (ic) { return '<i class="kf" aria-hidden="true"></i><b class="kn" aria-hidden="true"><svg class="ic" viewBox="0 0 24 24">' + ic + '</svg>' + CK + '</b>'; };
  /* fine engraved lines across the little site */
  var LINES = (function () { var s = '', k; for (k = 0; k < 26; k++) s += '<path d="M' + (-30 + k * 3) + ' 230C' + (40 + k * 5) + ' ' + (20 + k * 2) + ' ' + (170 + k * 3) + ' ' + (-30 + k * 5) + ' 340 ' + (60 + k * 7) + '"/><path d="M' + (60 + k * 4) + ' 230C' + (90 + k * 3) + ' ' + (110 - k) + ' ' + (200 + k * 2) + ' ' + (10 + k * 2) + ' 340 ' + (150 - k * 5) + '"/>'; return '<svg class="sc-li" viewBox="0 0 300 200" preserveAspectRatio="none">' + s + '</svg>'; })();
  var RINGS = '<i class="rg"></i><i class="rg"></i><i class="rg"></i>';
  var SCENE = '<div class="ks" aria-hidden="true"><i class="sc-gl"></i><i class="sc-lip"></i>' +
    '<div class="sc-w">' + LINES + '<p class="sc-bar"><i></i><i></i><i></i><span class="sc-url"></span></p><div class="sc-in">' +
      '<div class="sc-nav"><b class="sc-n"></b><s></s><s></s><s></s></div>' +
      '<div class="sc-hero"><div class="sc-t"><b class="sc-h"></b><u></u><u></u><em class="sc-cta"></em></div>' +
        '<div class="sc-v v-a"><i class="pin"></i></div>' +
        '<div class="sc-v v-b"><i></i><i></i><i></i><i></i><em>1</em></div>' +
        '<div class="sc-v v-c">' + new Array(21).join('<i></i>') + '</div>' +
        '<div class="sc-v v-d"><svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice"><circle cx="88" cy="26" r="11"/><path d="M0 90V62l28-26 26 25 18-15 48 44z"/></svg></div>' +
      '</div></div></div>' +
    '<span class="sc-has"></span><span class="sc-hi"></span>' +
    '<span class="sc-ph">' + RINGS + '<svg class="r" viewBox="0 0 60 60"><circle cx="30" cy="30" r="27"/><circle class="p" cx="30" cy="30" r="27" pathLength="1"/></svg><svg class="h" viewBox="0 0 24 24">' + NEED[0].ic + '</svg></span>' +
    '<span class="sc-ok">' + RINGS + '<svg class="r" viewBox="0 0 60 60"><circle class="p" cx="30" cy="30" r="27" pathLength="1"/></svg><span class="dt"><u></u><u></u><u></u></span>' + CK + '</span></div>';

  function make(host, o) {
    o = o || {};
    var A = { need: -1 }, i = 0, busy = false, seen = o.pre || '', id = o.pop ? 'p' : '';
    var Q = [
      { q: 'Ce ai nevoie?', pick: function () { return NEED.map(function (n) { return n.t; }); }, get: function () { return A.need < 0 ? '' : NEED[A.need].t; },
        set: function (v, k) { if (k !== A.need) { A.has = ''; seen = ''; } A.need = k; } },
      { q: function () { return NEED[A.need].q; }, pick: function () { return NEED[A.need].o; }, get: function () { return A.has; }, set: function (v) { A.has = v; } },
      { q: 'Cum se numește firma ta?', k: 'biz', ph: 'Numele firmei', at: 'autocomplete="organization" maxlength="60"', skip: 'Nu am încă o firmă', check: function (v) { return v.length < 2 ? 'Scrie numele firmei sau apasă mai jos.' : ''; } },
      { q: 'Cum te cheamă?', k: 'name', ph: 'Numele tău', at: 'autocomplete="name" maxlength="60"', check: function (v) { return v.length < 2 ? 'Scrie-ne numele, ca să știm cum să ți ne adresăm.' : ''; } },
      { q: 'La ce număr te sunăm?', h: 'De obicei în aceeași zi. Nu plătești nimic acum.', k: 'tel', ph: '07xx xxx xxx', at: 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20"', check: telOk }
    ];
    host.innerHTML = '<form class="ak" novalidate>' + SCENE + '<div class="ak-box"><i class="scw"></i><i class="scw"></i><i class="ak-bar" aria-hidden="true"></i>' +
      '<div class="ak-top"><button type="button" class="ak-back" aria-label="Înapoi" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button><span class="ak-no"></span></div>' +
      '<div class="ak-st"></div><input class="ak-hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true"></div>' +
      '<p class="ak-note">Folosim datele doar ca să te sunăm. <a href="/confidentialitate">Confidențialitate</a></p></form>';
    var $ = function (s) { return host.querySelector(s); }, form = $('.ak'), sc = $('.ks'), st = $('.ak-st'), back = $('.ak-back'), no = $('.ak-no'), hp = form.elements.company;

    /* the little site shows what we know so far */
    function first() { return (A.name || '').split(' ')[0]; }
    function paint() {
      var n = NEED[A.need], b = A.biz || (A.nobiz ? A.name : ''), slug = (b || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 22);
      form.dataset.n = sc.dataset.n = n ? n.c : ''; $('.sc-n').textContent = b || 'Firma ta'; $('.sc-h').textContent = n ? n.h : 'Aici vine site-ul tău.'; $('.sc-cta').textContent = n ? n.b : 'Contact'; $('.sc-n').classList.toggle('no', !b);
      $('.sc-url').textContent = (slug || 'firma-ta') + '.ro';
      $('.sc-has').textContent = A.has || ''; $('.sc-hi').textContent = first() ? 'Salut, ' + first() + '!' : 'Salut!';
      sc.style.setProperty('--tel', Math.min(1, (A.tel || '').replace(/\D/g, '').replace(/^40/, '0').length / 10).toFixed(2));
    }
    function pulse(sel, k) { var e = $(sel); if (!still && e.animate) e.animate([{ scale: 1 }, { scale: k || 1.06, offset: .35 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(.3,1.5,.5,1)' }); }

    function view(html, dir) {
      var old = st.lastElementChild, s = document.createElement('div'); s.className = 'ak-s'; s.innerHTML = html; s.style.setProperty('--d', dir);
      if (old && !still) { old.style.setProperty('--d', dir); old.classList.add('out'); old.inert = true; setTimeout(function () { old.remove(); }, 200); s.classList.add('in'); } else if (old) old.remove();
      st.appendChild(s); return s;
    }
    var words = function (t) { return esc(t).split(' ').map(function (w, k) { return '<span class="w" style="--k:' + k + '"><span>' + w + '</span></span>'; }).join(' '); };
    var val = function (x) { return typeof x === 'function' ? x() : x; };
    function step(n) { form.style.setProperty('--q', Math.min(1, n / Q.length)); no.textContent = n <= Q.length ? n + ' din ' + Q.length : ''; }

    function go(n, dir, focus) {
      i = n; back.hidden = n === 0; step(n + 1); sc.dataset.i = n; paint();
      var q = Q[n], s, pick = q.pick && q.pick();
      if (pick) {
        s = view('<p class="ak-q" tabindex="-1">' + words(val(q.q)) + '</p><div class="ak-o">' + pick.map(function (p, k) {
          return '<button type="button" style="--k:' + k + '" aria-pressed="' + (q.get() === p) + '">' + knob(n === 0 ? NEED[k].ic : AR) + '<span>' + esc(p) + '</span></button>'; }).join('') + '</div>', dir);
        [].forEach.call(s.querySelectorAll('button'), function (b, k) { b.addEventListener('click', function () {
          if (i !== n || s.inert) return; q.set(pick[k], k); [].forEach.call(s.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b); });
          paint(); if (n === 1) sc.dataset.i = 1.5; pulse('.sc-w', 1.03); s.inert = true; setTimeout(function () { go(n + 1, 1, b.matches(':focus-visible')); }, still ? 0 : 760);
        }); });
        if (focus) s.querySelector('.ak-q').focus({ preventScroll: true });
        return;
      }
      var lastQ = n === Q.length - 1;
      s = view('<label class="ak-q" for="ak-' + q.k + id + '">' + words(val(q.q)) + '</label>' + (q.h ? '<p class="ak-h">' + q.h + '</p>' : '') + '<input class="ak-in" id="ak-' + q.k + id + '" ' + q.at + ' placeholder="' + q.ph + '"><p class="ak-err" role="alert"></p><button type="submit" class="ak-go">' + knob(AR) + '<span>' + (lastQ ? 'Trimite cererea' : 'Continuă') + '</span></button>' + (q.skip ? '<button type="button" class="ak-skip">' + q.skip + '</button>' : ''), dir);
      var inp = s.querySelector('input'); inp.value = A[q.k] || '';
      inp.addEventListener('input', function () { A[q.k] = inp.value.trim(); if (q.k === 'biz') A.nobiz = false; paint(); inp.removeAttribute('aria-invalid'); s.querySelector('.ak-err').textContent = ''; });
      if (focus || matchMedia('(hover:hover)').matches && host.contains(document.activeElement)) inp.focus({ preventScroll: true });
      var sk = s.querySelector('.ak-skip'); if (sk) sk.addEventListener('click', function () { A.biz = ''; A.nobiz = true; go(n + 1, 1, true); });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var q = Q[i]; if (busy || !q || !q.k) return;
      var s = st.lastElementChild, inp = s.querySelector('.ak-in'), v = inp.value.trim(), bad = q.check(v);
      if (bad) { s.querySelector('.ak-err').textContent = bad; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
      A[q.k] = v; if (i < Q.length - 1) go(i + 1, 1, true); else { inp.blur(); send(); }
    });
    back.addEventListener('click', function () { if (i > 0 && !busy) go(i - 1, -1); });

    function send() {
      var n = NEED[A.need], s = st.lastElementChild, bt = s.querySelector('.ak-go'), lb = bt.querySelector('span'), inp = s.querySelector('.ak-in');
      busy = true; back.hidden = true; inp.readOnly = true; s.querySelector('.ak-err').textContent = ''; bt.setAttribute('aria-pressed', 'true'); lb.textContent = 'Se trimite…'; lb.setAttribute('role', 'status'); sc.dataset.i = 'send';
      var job = hp.value ? wait(600) : window.ohiSend ? window.ohiSend({ src: o.src || 'site-formular', name: A.name, biz: A.biz, tel: A.tel, need: (o.label || 'Formular') + ': ' + (seen || n.tag), type: A.has,
        msg: 'Vrea: ' + n.t + '\n' + n.q + ' ' + A.has + '\n' + (A.biz ? 'Firma: ' + A.biz + '\n' : 'Nu are încă firmă\n') + (seen ? 'A ales pe site: ' + seen + '\n' : '') + (A.msg ? 'Mesaj: ' + A.msg + '\n' : '') }) : Promise.reject();
      Promise.all([job, wait(1700)]).then(function () {
        sc.dataset.i = 'ok'; lb.textContent = 'Trimis'; bt.classList.add('done');
        return wait(1250).then(function () {
          busy = false; no.textContent = ''; sc.dataset.i = 'up'; $('.sc-hi').textContent = 'Te sunăm, ' + first() + '!';
          var f = view('<p class="ak-q" tabindex="-1" role="status">' + words('Gata, ' + first() + '. Te sunăm noi.') + '</p><p class="ak-h">De obicei în aceeași zi, la <b>' + esc(A.tel) + '</b>.</p><button type="button" class="ak-skip">Trimite altă cerere</button>', 1);
          f.querySelector('.ak-q').focus({ preventScroll: true });
          f.querySelector('.ak-skip').addEventListener('click', function () { A = { need: -1 }; seen = ''; go(0, -1); });
        });
      }, function () {
        busy = false; back.hidden = false; inp.readOnly = false; bt.removeAttribute('aria-pressed'); lb.textContent = 'Trimite cererea'; sc.dataset.i = Q.length - 1;
        s.querySelector('.ak-err').innerHTML = 'Nu a mers trimiterea. Verifică internetul și încearcă din nou, sau sună-ne la <a href="tel:+40740267706">0740 267 706</a>.';
      });
    }

    /* phones: when the keyboard opens, line up the form so the little site, the question and the button are all visible */
    var vv = window.visualViewport;
    if (vv && !o.pop && matchMedia('(hover:none)').matches) vv.addEventListener('resize', function () {
      var a = document.activeElement; if (!a || !form.contains(a) || !a.classList.contains('ak-in') || vv.height > innerHeight * .8 && vv.height > 560) return;
      var t = form.getBoundingClientRect().top - vv.offsetTop, g = st.lastElementChild.querySelector('.ak-go').getBoundingClientRect().bottom - vv.offsetTop, d = Math.max(t - 6, g + 10 - vv.height);
      if (Math.abs(d) > 8) scrollBy({ top: d, behavior: still ? 'auto' : 'smooth' });
    });

    A.need = needOf(o.pre); go(A.need >= 0 ? 1 : 0, 1);
    return { open: function (x) { if (!busy && x && x.msg) A.msg = x.msg; } };
  }
  window.ohiQF = make;
  var main = document.querySelector('[data-ohi-chat]');
  if (main) window.ohiChat = make(main);
})();
