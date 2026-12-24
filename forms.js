/* OHI forms: one module, several forms, each sent to the same Make webhook with its own `source`.
   Buttons:  <a href="/#oferta" data-form="automatizari">  open a pop-up form (falls back to the homepage form without JS).
   Inline:   <div data-ohi-form="intrebare"></div>         renders the form in place. */
(function () {
  if (window.__ohiForms) return; window.__ohiForms = 1;
  var HOOK = 'https://hook.eu2.make.com/pjyknr3dp5tb8b5stpbit53yqluizecy';
  var LIVE = /(^|\.)vercel\.app$|\.ro$/.test(location.hostname);
  var V = {
    automatizari: { k: 'Automatizări', t: 'Ce vrei să meargă <em>singur?</em>', s: 'Spune-ne ce faci acum de mână. Îți spunem ce se poate automatiza și cât costă, înainte să lucrăm.',
      q: 'Ce ai vrea să se facă singur?', chips: ['Cererile salvate în tabel', 'Răspuns automat pe email', 'Cerere de recenzii', 'Programări în calendar', 'Altceva'],
      f: ['biz', 'tel', 'site', 'msg'], src: 'site-automatizari', need: 'Automatizări', go: 'Trimite cererea', ok: 'Te sunăm să vorbim despre automatizări.' },
    personalizate: { k: 'Funcții personalizate', t: 'Primești <em>prețul fix</em> pentru ce ai ales', s: 'Verifică funcțiile, lasă-ne un telefon și te sunăm pentru un apel scurt de 15 minute.',
      q: 'Ce funcții vrei pe site?', chips: [], f: ['biz', 'tel', 'site', 'msg'], src: 'site-personalizate', need: 'Funcții personalizate', go: 'Trimite cererea', ok: 'Te sunăm cu oferta pentru funcțiile alese.' },
    abonament: { k: 'Abonamente (în curând)', t: 'Te anunțăm <em>primul</em>', s: 'Abonamentele pornesc după înregistrarea firmei. Lasă-ne un telefon și te sunăm când sunt gata.',
      q: 'Ce te interesează?', chips: ['Mentenanță', 'Asistent AI', 'Totul inclus'], f: ['name', 'tel'], src: 'site-abonamente', need: 'Abonament · anunță-mă', go: 'Anunță-mă', ok: 'Te anunțăm când pornesc abonamentele.' },
    platforma: { k: 'OHI Platform (în curând)', t: 'Alătură-te și fii <em>primul.</em>', s: 'Lasă-ne numele și telefonul. Când pornește platforma, primii înscriși primesc acces înaintea tuturor.',
      q: 'Tu ești:', chips: ['Am o afacere', 'Sunt freelancer sau agenție'], f: ['name', 'tel'], src: 'site-platforma', need: 'OHI Platform · listă de așteptare', go: 'Vreau să fiu primul', ok: 'Te anunțăm primii când pornește platforma.' },
    oferta: { k: 'Ofertă', t: 'Spune-ne ce <em>ai nevoie</em>', s: 'Te sunăm pentru o discuție de 15 minute și primești prețul fix înainte să începem.',
      q: 'Ce te interesează?', chips: ['Site de la zero', 'Design web', 'Aplicație web', 'Magazin online', 'Automatizări', 'Suport clienți', 'AI'],
      f: ['name', 'tel', 'msg'], src: 'site-oferta', need: 'Ofertă', go: 'Trimite cererea', ok: 'Te sunăm să vorbim despre proiect.' },
    plan: { k: 'Planuri de lansare', t: 'Pornim cu <em>planul tău</em>', s: 'Lasă-ne un telefon. Te sunăm, vorbim 15 minute și stabilim de ce ai nevoie. Nu plătești nimic acum.',
      q: 'Planul ales:', chips: ['Basic · 155 lei/lună', 'Pro · 345 lei/lună', 'Ultra · 1.160 lei/lună'], f: ['name', 'tel', 'msg'], src: 'site-plan', need: 'Plan de lansare', go: 'Trimite', ok: 'Te sunăm să pornim planul ales.' },
    concurs: { k: 'Concursuri de design (în curând)', t: 'Te anunțăm <em>primul</em>', s: 'Lasă numele și telefonul. Te anunțăm când se deschide primul concurs.',
      q: 'Tu ești:', chips: ['Designer', 'Firmă care vrea un concurs'], f: ['name', 'tel'], src: 'site-concurs', need: 'Concursuri de design · anunță-mă', go: 'Anunță-mă', ok: 'Te anunțăm când pornește primul concurs.' },
    intrebare: { k: 'Ajutor', t: 'Pune-ne o <em>întrebare</em>', s: 'Îți răspundem noi, un om din echipă, de obicei în aceeași zi.',
      f: ['name', 'tel', 'msgReq'], src: 'site-ajutor', need: 'Întrebare', go: 'Trimite întrebarea', ok: 'Îți răspundem cât mai repede.' }
  };
  var FIELD = {
    name: '<label class="fm-l"><span>Numele tău</span><input name="name" autocomplete="name" maxlength="80"></label>',
    biz: '<label class="fm-l"><span>Numele afacerii</span><input name="biz" autocomplete="organization" maxlength="80" placeholder="ex. Salon Ana"></label>',
    tel: '<label class="fm-l"><span>Telefon</span><input name="tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="07xx xxx xxx"></label>',
    site: '<label class="fm-l"><span>Site sau pagina de Facebook <small>(opțional)</small></span><input name="site" type="url" inputmode="url" maxlength="160" placeholder="https://"></label>',
    msg: '<label class="fm-l fm-w"><span>Detalii <small>(opțional)</small></span><textarea name="msg" rows="3" maxlength="800" placeholder="Cum lucrezi acum, ce te încurcă…"></textarea></label>',
    msgReq: '<label class="fm-l fm-w"><span>Întrebarea ta</span><textarea name="msg" rows="4" maxlength="800" placeholder="Scrie aici…"></textarea></label>'
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function build(key, opts) {
    var v = V[key]; opts = opts || {};
    var chips = (opts.chips && opts.chips.length ? opts.chips : v.chips) || [];
    var pre = opts.pre || [];
    var f = document.createElement('form'); f.className = 'fm-f'; f.noValidate = true; f.dataset.key = key;
    f.innerHTML =
      '<p class="fm-k">' + v.k + '</p><h3 class="fm-t">' + v.t + '</h3><p class="fm-s">' + v.s + '</p>' +
      (chips.length ? '<div class="fm-q"><span>' + v.q + '</span><div class="fm-chips">' + chips.map(function (c) {
        var on = pre.indexOf(c) > -1;
        return '<button type="button" class="fm-c" aria-pressed="' + on + '">' + esc(c) + '</button>'; }).join('') + '</div></div>' : '') +
      '<div class="fm-g">' + v.f.map(function (x) { return FIELD[x]; }).join('') + '</div>' +
      '<input class="fm-hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="fm-end"><button type="submit" class="fm-go"><span>' + v.go + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' +
      '<p class="fm-alt">sau sună-ne: <a href="tel:+40740267706">0740 267 706</a> · <a href="mailto:creativeohi2026@gmail.com">creativeohi2026@gmail.com</a></p></div>' +
      '<p class="fm-msg" role="status" aria-live="polite"></p>' +
      '<p class="fm-note">Folosim datele doar ca să te contactăm despre această cerere.</p>';
    var t0 = Date.now(), sent = false, msgEl = f.querySelector('.fm-msg'), go = f.querySelector('.fm-go');
    var say = function (t, bad) { msgEl.textContent = t; msgEl.classList.toggle('bad', !!bad); };
    f.addEventListener('click', function (e) { var c = e.target.closest('.fm-c'); if (c) c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); });
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); if (sent) return;
      var g = function (n) { var el = f.elements[n]; return el ? el.value.trim() : ''; };
      var picked = [].slice.call(f.querySelectorAll('.fm-c[aria-pressed="true"]')).map(function (c) { return c.textContent; });
      if (f.elements.biz && !g('biz')) { say('Scrie numele afacerii.', 1); f.elements.biz.focus(); return; }
      if (f.elements.name && !f.elements.biz && !g('name')) { say('Scrie-ne numele tău.', 1); f.elements.name.focus(); return; }
      if (g('tel').replace(/\D/g, '').length < 9) { say('Lasă un număr de telefon complet, ca să te putem suna.', 1); f.elements.tel.focus(); return; }
      if (v.f.indexOf('msgReq') > -1 && g('msg').length < 3) { say('Scrie întrebarea ta.', 1); f.elements.msg.focus(); return; }
      var done = function () { sent = true; f.classList.add('ok'); go.disabled = true; go.firstChild.textContent = 'Trimis ✓';
        say('Mulțumim' + (g('name') ? ', ' + g('name').split(' ')[0] : '') + '! ' + v.ok + (LIVE ? '' : ' (previzualizare: nu s-a trimis nimic)')); };
      if (g('company') || Date.now() - t0 < 2500) { done(); return; }
      var id = 'OHI-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      var data = new URLSearchParams({ created_at: new Date().toISOString(), source: v.src, request_id: id, name: g('name'), business: g('biz'), phone: g('tel'), email: '',
        business_type: '', website: g('site'), need: v.need + (picked.length ? ' · ' + picked.join(', ') : ''),
        message: (picked.length ? v.q + ': ' + picked.join(', ') + '\n' : '') + (g('msg') ? 'Mesaj: ' + g('msg') + '\n' : '') + 'Pagina: ' + location.pathname, page: location.pathname });
      if (!LIVE) { console.log('[OHI forms] preview, not sent:', Object.fromEntries(data)); done(); return; }
      go.disabled = true; var old = go.firstChild.textContent; go.firstChild.textContent = 'Se trimite…';
      try {
        var ctrl = new AbortController(), tm = setTimeout(function () { ctrl.abort(); }, 15000);
        var r = await fetch(HOOK, { method: 'POST', body: data, signal: ctrl.signal }); clearTimeout(tm);
        if (!r.ok) throw 0; done();
      } catch (x) { go.disabled = false; go.firstChild.textContent = old; say('Nu s-a putut trimite. Sună-ne la 0740 267 706 sau scrie-ne pe WhatsApp.', 1); }
    });
    return f;
  }

  /* inline forms */
  [].forEach.call(document.querySelectorAll('[data-ohi-form]'), function (box) { if (V[box.dataset.ohiForm]) box.appendChild(build(box.dataset.ohiForm)); });


  /* step form: one question at a time (chips -> name -> phone), same sending as the forms above */
  function buildSteps(key) {
    var v = V[key], chips = v.chips || [];
    var f = document.createElement('form'); f.className = 'st-f'; f.noValidate = true;
    var Q = [];
    if (chips.length) Q.push({ k: 'pick', q: v.q.replace(/:$/, '?'), h: '<div class="st-ch">' + chips.map(function (c) { return '<button type="button" class="st-c">' + esc(c) + '</button>'; }).join('') + '</div>' });
    Q.push({ k: 'name', q: 'Cum te cheamă?', h: '<input class="st-in" name="name" autocomplete="name" maxlength="80" placeholder="Numele tău" aria-label="Numele tău">', go: 'Continuă' });
    Q.push({ k: 'tel', q: 'Pe ce număr te anunțăm?', h: '<input class="st-in" name="tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="07xx xxx xxx" aria-label="Telefon">', go: v.go });
    f.innerHTML = '<div class="st-top"><span class="st-n" aria-live="polite"></span><span class="st-bar"><i></i></span></div>' +
      '<div class="st-vp">' + Q.map(function (x, i) { return '<fieldset class="st-s" data-i="' + i + '"' + (i ? ' hidden' : '') + '><legend class="st-q">' + x.q + '</legend>' + x.h + '</fieldset>'; }).join('') +
      '<div class="st-done" hidden><p class="st-q"></p><p class="st-sub"></p></div></div>' +
      '<input class="fm-hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<p class="st-msg" role="status" aria-live="polite"></p>' +
      '<div class="st-nav"><button type="button" class="st-back" aria-label="Înapoi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button><button type="submit" class="st-go fm-go"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>';
    var i = 0, picked = '', t0 = Date.now(), sent = false, busy = false;
    var $ = function (q) { return f.querySelector(q); }, msg = $('.st-msg'), go = $('.st-go'), back = $('.st-back');
    var say = function (t) { msg.textContent = t || ''; };
    var g = function (n) { return (f.elements[n] && f.elements[n].value || '').trim(); };
    function show(n) {
      var cur = f.querySelector('.st-s:not([hidden])'), nx = f.querySelector('.st-s[data-i="' + n + '"]');
      var dir = n > i ? 1 : -1; i = n; say('');
      if (cur && cur !== nx) cur.hidden = true;
      nx.hidden = false; nx.style.setProperty('--d', dir); nx.classList.remove('in'); void nx.offsetWidth; nx.classList.add('in');
      $('.st-n').textContent = (n + 1) + ' din ' + Q.length;
      $('.st-bar i').style.width = ((n + 1) / Q.length * 100) + '%';
      var q = Q[n]; go.hidden = !q.go; if (q.go) go.firstChild.textContent = q.go;
      back.style.visibility = n ? 'visible' : 'hidden';
      f.dispatchEvent(new CustomEvent('ohistep', { detail: n, bubbles: true }));
      var inp = nx.querySelector('input'); if (inp) setTimeout(function () { inp.focus({ preventScroll: true }); }, 220);
    }
    f.addEventListener('click', function (e) {
      var c = e.target.closest('.st-c'); if (c) { [].forEach.call(f.querySelectorAll('.st-c'), function (b) { b.setAttribute('aria-pressed', b === c); }); picked = c.textContent; setTimeout(function () { show(i + 1); }, 260); }
      if (e.target.closest('.st-back') && i > 0) show(i - 1);
    });
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); if (sent || busy) return;
      var q = Q[i];
      if (q.k === 'pick') { if (!picked) { say('Alege una dintre variante.'); return; } show(i + 1); return; }
      if (q.k === 'name') { if (g('name').length < 2) { say('Scrie-ne numele tău.'); f.elements.name.focus(); return; } show(i + 1); return; }
      if (g('tel').replace(/\D/g, '').length < 9) { say('Lasă un număr complet, ca să te putem suna.'); f.elements.tel.focus(); return; }
      var done = function () { sent = true; f.classList.add('ok');
        f.querySelector('.st-s:not([hidden])').hidden = true; var d = $('.st-done'); d.hidden = false; d.classList.add('in');
        d.querySelector('.st-q').textContent = 'Mulțumim, ' + g('name').split(' ')[0] + '!';
        d.querySelector('.st-sub').textContent = v.ok + (LIVE ? '' : ' (previzualizare: nu s-a trimis nimic)');
        $('.st-nav').hidden = true; $('.st-n').textContent = 'Gata'; f.dispatchEvent(new CustomEvent('ohistep', { detail: Q.length, bubbles: true })); $('.st-bar i').style.width = '100%'; };
      if (g('company') || Date.now() - t0 < 2500) { done(); return; }
      var id = 'OHI-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      var data = new URLSearchParams({ created_at: new Date().toISOString(), source: v.src, request_id: id, name: g('name'), business: '', phone: g('tel'), email: '',
        business_type: '', website: '', need: v.need + (picked ? ' · ' + picked : ''), message: (picked ? v.q + ' ' + picked + '\n' : '') + 'Pagina: ' + location.pathname, page: location.pathname });
      if (!LIVE) { console.log('[OHI forms] preview, not sent:', Object.fromEntries(data)); done(); return; }
      busy = true; go.disabled = true; var old = go.firstChild.textContent; go.firstChild.textContent = 'Se trimite…';
      try {
        var ctrl = new AbortController(), tm = setTimeout(function () { ctrl.abort(); }, 15000);
        var r = await fetch(HOOK, { method: 'POST', body: data, signal: ctrl.signal }); clearTimeout(tm);
        if (!r.ok) throw 0; done();
      } catch (x) { go.disabled = false; go.firstChild.textContent = old; say('Nu s-a putut trimite. Sună-ne la 0740 267 706.'); }
      busy = false;
    });
    show(0);
    return f;
  }
  [].forEach.call(document.querySelectorAll('[data-ohi-steps]'), function (box) { if (V[box.dataset.ohiSteps]) box.appendChild(buildSteps(box.dataset.ohiSteps)); });


  /* a plain sender for custom forms (same hook, same fields) */
  window.ohiSend = async function (o) {
    var id = 'OHI-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    var data = new URLSearchParams({ created_at: new Date().toISOString(), source: o.src, request_id: id, name: o.name || '', business: '', phone: o.tel || '', email: o.email || '',
      business_type: o.type || '', website: '', need: o.need || '', message: (o.msg || '') + 'Pagina: ' + location.pathname, page: location.pathname });
    if (!LIVE) { console.log('[OHI forms] preview, not sent:', Object.fromEntries(data)); return 'preview'; }
    var ctrl = new AbortController(), tm = setTimeout(function () { ctrl.abort(); }, 15000);
    var r = await fetch(HOOK, { method: 'POST', body: data, signal: ctrl.signal }); clearTimeout(tm);
    if (!r.ok) throw new Error('send'); return 'sent';
  };

  /* pop-up forms */
  var dlg = null, last = null;
  function open(key, src) {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'fm-d'; dlg.setAttribute('aria-label', 'Formular');
      dlg.innerHTML = '<div class="fm-p"><button type="button" class="fm-x" aria-label="Închide">×</button><div class="fm-body"></div></div>';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.fm-x')) close(); });
      dlg.addEventListener('close', function () { document.documentElement.classList.remove('fm-lock'); if (last) last.focus({ preventScroll: true }); });
    }
    var list = (src && src.dataset.chips || '').split('|').filter(Boolean);
    var body = dlg.querySelector('.fm-body'); body.innerHTML = '';
    var preTxt = (src && src.dataset.pre || '').split('|')[0];
    if ((key === 'oferta' || key === 'plan') && window.ohiQF) {
      /* the same one-question-at-a-time form as at the end of the page; the tapped choice is already filled in */
      var v = V[key], box = document.createElement('div'); box.className = 'fm-qf';
      box.innerHTML = '<p class="fm-k">' + v.k + '</p><h3 class="fm-t">' + v.t + '</h3><p class="fm-s">' + v.s + '</p><div class="fm-qh"></div>';
      body.appendChild(box);
      window.ohiQF(box.querySelector('.fm-qh'), key === 'plan'
        ? { pick: [].map.call(document.querySelectorAll('.pl-go[data-pre]'), function (b) { return b.dataset.pre; }).filter(Boolean).slice(0, 3).concat(v.chips).slice(0, 3), q0: 'Ce plan vrei?', pre: preTxt, src: v.src, label: v.need }
        : { pre: preTxt, src: v.src, label: v.need });
    } else body.appendChild(build(key, { chips: list.length ? list : null, pre: (src && src.dataset.pre || '').split('|') }));
    last = src; document.documentElement.classList.add('fm-lock');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var first = body.querySelector('input:not(.fm-hp),textarea'); if (first && matchMedia('(min-width: 700px)').matches) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
  }
  function close() { if (!dlg) return; dlg.classList.add('out'); setTimeout(function () { dlg.classList.remove("out"); dlg.close ? dlg.close() : dlg.removeAttribute("open"); }, 320); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-form]'); if (!a || !V[a.dataset.form]) return;
    e.preventDefault(); open(a.dataset.form, a);
  });
  window.ohiForm = open;
})();
