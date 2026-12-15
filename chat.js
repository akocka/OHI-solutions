/* The contact form at the end of the page, as a short chat.
   OHI asks, the visitor taps an answer or types it. At the end it is sent
   with window.ohiSend (forms.js), the same way as the other forms.
   window.ohiChat.open({ msg }) starts it from elsewhere (the hero note). */
(function () {
  var host = document.querySelector('[data-ohi-chat]'); if (!host) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var NEEDS = ['Site de la zero', 'Magazin online', 'Aplicație web', 'Automatizări', 'Suport clienți', 'Soluții AI', 'Altceva'];

  host.innerHTML =
    '<div class="ch">' +
      '<div class="ch-top"><span class="ch-av" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M62 14H24Q14 14 14 24V58Q14 68 24 68H40" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/><path d="M38 86H76Q86 86 86 76V42Q86 32 76 32H60" fill="none" stroke="#E0662C" stroke-width="11" stroke-linecap="round"/></svg></span>' +
        '<div><b>Creative OHI</b><small><i></i>Îți răspunde un om, de obicei în aceeași zi</small></div>' +
        '<button type="button" class="ch-re" hidden>De la capăt</button></div>' +
      '<div class="ch-log" role="log" aria-live="polite" aria-label="Conversația cu Creative OHI"></div>' +
      '<div class="ch-act"></div>' +
      '<input class="ch-hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<p class="ch-note">Folosim datele doar ca să te contactăm. Sau sună: <a href="tel:+40740267706">0740 267 706</a></p>' +
    '</div>';
  var log = host.querySelector('.ch-log'), act = host.querySelector('.ch-act'), re = host.querySelector('.ch-re'), hp = host.querySelector('.ch-hp');
  var A = {}, started = false, busy = false;

  function scroll() { log.scrollTo({ top: log.scrollHeight, behavior: still ? 'auto' : 'smooth' }); }
  function bubble(who, html) { var m = document.createElement('div'); m.className = 'ch-m ' + who; m.innerHTML = html; log.appendChild(m); scroll(); return m; }
  /* OHI "types" for a moment, then the message appears */
  function say(lines, then) {
    lines = [].concat(lines); act.innerHTML = '';
    (function one(i) {
      if (i >= lines.length) { if (then) then(); return; }
      var t = bubble('ohi typing', '<i></i><i></i><i></i>');
      setTimeout(function () { t.classList.remove('typing'); t.innerHTML = lines[i]; scroll(); setTimeout(function () { one(i + 1); }, 260); }, still ? 0 : 550 + Math.min(900, lines[i].length * 12));
    })(0);
  }
  function me(text) { bubble('me', esc(text)); }
  function chips(list, pick, extra) {
    act.innerHTML = '<div class="ch-chips">' + list.map(function (c) { return '<button type="button" class="ch-c">' + esc(c) + '</button>'; }).join('') + '</div>' + (extra || '');
    act.querySelectorAll('.ch-c').forEach(function (b) { b.addEventListener('click', function () { if (busy) return; me(b.textContent); pick(b.textContent); }); });
  }
  function ask(o) {
    act.innerHTML = '<form class="ch-in" novalidate><label class="sr">' + o.label + '</label><input name="v" ' + (o.attrs || '') + ' placeholder="' + o.ph + '"><button type="submit" aria-label="Trimite"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>' +
      (o.skip ? '<button type="button" class="ch-skip">' + o.skip + '</button>' : '') + '<p class="ch-err" role="alert"></p>';
    var f = act.querySelector('form'), inp = f.v, err = act.querySelector('.ch-err');
    if (o.val) inp.value = o.val;
    if (matchMedia('(hover:hover)').matches || o.focus) setTimeout(function () { inp.focus({ preventScroll: true }); }, 50);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var v = inp.value.trim(), bad = o.check ? o.check(v) : '';
      if (bad) { err.textContent = bad; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
      me(o.show ? o.show(v) : v); o.done(v);
    });
    var sk = act.querySelector('.ch-skip'); if (sk) sk.addEventListener('click', function () { me('Nu, atât'); o.done(''); });
  }
  var telOk = function (v) { var d = v.replace(/[^\d+]/g, ''); return /^(\+?40|0)\d{9}$/.test(d) ? '' : 'Scrie un număr de telefon valid, de ex. 0740 123 456.'; };

  /* the conversation */
  function start(pre) {
    started = true; A = { msg: pre && pre.msg ? pre.msg : '' }; log.innerHTML = ''; re.hidden = true;
    if (A.msg) { me(A.msg); say(['Mulțumim pentru mesaj!', 'Ca să te sunăm pregătiți: ce vrei să construim?'], stepNeed); }
    else say(['Salut! Sunt de la Creative OHI.', 'Ce vrei să construim pentru afacerea ta?'], stepNeed);
  }
  function stepNeed() { chips(NEEDS, function (v) { A.need = v; say(v === 'Altceva' ? 'Sigur. Spune-ne în câteva cuvinte la final.' : 'Bună alegere. Ai deja un site acum?', stepHas); }); }
  function stepHas() { chips(['Da, am un site', 'Nu, pornim de la zero'], function (v) { A.has = v; say('Cum te cheamă?', stepName); }); }
  function stepName() {
    ask({ label: 'Numele tău', ph: 'Numele tău', attrs: 'autocomplete="name" maxlength="80"', check: function (v) { return v.length < 2 ? 'Scrie-ne numele, ca să știm cum să ți ne adresăm.' : ''; },
      done: function (v) { A.name = v; say('Încântat, ' + esc(v.split(' ')[0]) + '! La ce număr te sunăm?', stepTel); } });
  }
  function stepTel() {
    ask({ label: 'Telefon', ph: '07xx xxx xxx', attrs: 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20"', check: telOk,
      done: function (v) { A.tel = v; if (A.msg) return send(); say('Mai vrei să ne spui ceva despre proiect?', stepMsg); } });
  }
  function stepMsg() {
    ask({ label: 'Detalii', ph: 'ex. ce faci, ce vrei pe site…', attrs: 'maxlength="600"', skip: 'Nu, atât',
      done: function (v) { A.msg = v; send(); } });
  }
  function send() {
    busy = true; act.innerHTML = '';
    var t = bubble('ohi typing', '<i></i><i></i><i></i>');
    if (hp.value) { setTimeout(function () { t.remove(); finish(); }, 600); return; }
    var go = window.ohiSend ? window.ohiSend({ src: 'site-chat', name: A.name, tel: A.tel, need: 'Chat: ' + A.need, type: A.has,
      msg: 'Vrea: ' + A.need + '\n' + A.has + '\n' + (A.msg ? 'Mesaj: ' + A.msg + '\n' : '') }) : Promise.reject();
    Promise.resolve(go).then(function () { t.remove(); finish(); }, function () {
      t.remove(); busy = false;
      say(['Nu a mers trimiterea. Verifică internetul și încearcă din nou, sau sună-ne la <a href="tel:+40740267706">0740 267 706</a>.'], function () { chips(['Încearcă din nou'], function () { send(); }); });
    });
  }
  function finish() {
    busy = false;
    say(['Gata, am primit tot! ✓', 'Te sunăm la ' + esc(A.tel) + ', de obicei în aceeași zi. Pe curând, ' + esc(A.name.split(' ')[0]) + '!'], function () {
      bubble('sum', '<b>Ce ne-ai trimis</b><span>' + esc(A.need) + ' · ' + esc(A.has) + '</span>' + (A.msg ? '<span>„' + esc(A.msg) + '”</span>' : ''));
      re.hidden = false;
    });
  }
  re.addEventListener('click', function () { start(); });

  /* starts when the chat comes into view, so the visitor sees it "typing" */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting && !started) { start(); io.disconnect(); } }, { threshold: .35 });
    io.observe(host);
  } else start();

  window.ohiChat = { open: function (pre) { if (io) io.disconnect(); if (busy || (started && !pre)) return; start(pre); } };
})();
