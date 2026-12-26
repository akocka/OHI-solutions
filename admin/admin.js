/* OHI admin page. Login uses the same account system as /app/. Every request goes to /api/admin,
   which checks that the signed-in person is OHI staff. All text from the database is set with
   textContent (never as HTML). */
(function () {
  'use strict';
  var SB = window.OHI_SB, main = document.getElementById('main'), dlg = document.getElementById('dlg');
  var PLAN = { trial: 'Probă', basic: 'Site', pro: 'Magazin', ultra: 'Personalizat' };
  var PRICE = { basic: 155, pro: 345, ultra: 345 };
  var DAYS = { basic: 14, pro: 21, ultra: 42 };                     // promised delivery (upper end)
  var STAGE = { nou: 'Nou', discutie: 'Discuție', constructie: 'În construcție', verificare: 'De verificat', live: 'Live' };
  var MATK = { logo: 'Logo', poze: 'Poze', texte: 'Despre firmă', date: 'Datele firmei', altele: 'Altele' };
  var BILL = { none: 'Neplătit', pending: 'Plată în așteptare', active: 'Plătit', past_due: 'Restanță', cancelled: 'Anulat' };
  var state = { tab: 'today', filter: 'all', clients: [], tickets: [], ov: null };
  var METHOD = { transfer: 'Transfer bancar', cash: 'Numerar', card: 'Card', other: 'Altfel' };
  var lei = function (n) { return Number(n || 0).toLocaleString('ro-RO', { maximumFractionDigits: 2 }) + ' lei'; };
  var monthName = function (iso) { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('ro-RO', { month: 'long' }); } catch (e) { return ''; } };
  var monthNow = function () { return today().slice(0, 7); };

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { e.addEventListener(ev, attrs.on[ev]); });
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function toast(t) { var x = el('div', { class: 'toast', role: 'status', text: t }); document.body.appendChild(x); setTimeout(function () { x.remove(); }, 2600); }
  function api(action, extra) { var b = extra || {}; b.action = action; return SB.api('admin', b); }
  var dayStr = function (iso) { return iso ? String(iso).slice(0, 10) : ''; };
  var today = function () { return new Date().toISOString().slice(0, 10); };
  function addDays(d, n) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function fmt(iso) { try { return new Date(iso).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }

  /* ---------- login ---------- */
  function showLogin(msg) {
    document.getElementById('out').hidden = true;
    clear(main);
    var err = el('p', { class: 'err', role: 'alert', text: msg || '' });
    var email = el('input', { class: 'in', type: 'email', autocomplete: 'username', required: true });
    var pass = el('input', { class: 'in', type: 'password', autocomplete: 'current-password', required: true });
    var btn = el('button', { class: 'btn', type: 'submit', text: 'Intră' });
    var f = el('form', { class: 'login', on: { submit: function (e) {
      e.preventDefault(); btn.disabled = true; err.textContent = '';
      SB.signIn(email.value.trim(), pass.value).then(start, function () { err.textContent = 'E-mail sau parolă greșită.'; btn.disabled = false; });
    } } }, [el('h1', { text: 'Admin OHI' }), el('p', { class: 'muted', text: 'Intră cu contul de echipă OHI.' }),
      el('label', { class: 'fl' }, [el('span', { text: 'E-mail' }), email]),
      el('label', { class: 'fl' }, [el('span', { text: 'Parolă' }), pass]), err, btn]);
    main.appendChild(f); email.focus();
  }

  function start() {
    if (!SB.session()) return showLogin();
    api('me').then(function () {
      document.getElementById('out').hidden = false;
      load();
    }, function (e) {
      if (e.status === 401) { SB.signOut(); return showLogin('Sesiunea a expirat. Intră din nou.'); }
      if (e.status === 403) { clear(main); main.appendChild(el('div', { class: 'login' }, [el('h1', { text: 'Fără acces' }),
        el('p', { class: 'muted', text: 'Contul acesta nu face parte din echipa OHI.' }),
        el('button', { class: 'ghost', text: 'Ieși', on: { click: function () { SB.signOut(); showLogin(); } } })])); return; }
      clear(main); main.appendChild(el('p', { class: 'pad err', text: 'Serverul nu răspunde acum. Încearcă din nou peste un minut.' }));
    });
  }
  document.getElementById('out').addEventListener('click', function () { SB.signOut(); showLogin(); });

  /* ---------- data ---------- */
  function load() {
    Promise.all([api('clients'), api('tickets'), checkPush(), api('overview').catch(function () { return { overview: null }; })]).then(function (r) {
      state.clients = r[0].clients || []; state.tickets = r[1].tickets || []; state.ov = r[3].overview; render();
    }, function () { clear(main); main.appendChild(el('p', { class: 'pad err', text: 'Nu am putut încărca datele. Reîncarcă pagina.' })); });
  }

  function dueInfo(c) {
    if (!c.delivery_due) return null;
    var d = Math.ceil((new Date(c.delivery_due) - Date.now()) / 86400000);
    if (d < 0) return { t: 'Întârziat ' + (-d) + (d === -1 ? ' zi' : ' zile'), cls: 'late' };
    if (d === 0) return { t: 'Livrare azi', cls: 'soon' };
    return { t: 'Livrare în ' + d + (d === 1 ? ' zi' : ' zile'), cls: d <= 2 ? 'soon' : '' };
  }
  var FILTERS = [['all', 'Toți'], ['todo', 'De activat'], ['active', 'Activi'], ['late', 'Restanțe'], ['ohi', 'Îl facem noi']];
  function match(c, f) {
    if (f === 'todo') return c.billing === 'none' || c.billing === 'pending';
    if (f === 'active') return c.billing === 'active';
    if (f === 'late') return c.billing === 'past_due';
    if (f === 'ohi') return c.build_mode === 'ohi';
    return true;
  }

  function render() {
    clear(main);
    var w = el('div', { class: 'wrap' });
    var open = state.tickets.length;
    var tabs = el('div', { class: 'tabs', role: 'tablist' }, [
      el('button', { class: 'tab', role: 'tab', 'aria-selected': String(state.tab === 'today'), on: { click: function () { state.tab = 'today'; render(); } } }, ['Azi']),
      el('button', { class: 'tab', role: 'tab', 'aria-selected': String(state.tab === 'clients'), on: { click: function () { state.tab = 'clients'; render(); } } }, ['Clienți', el('b', { text: String(state.clients.length) })]),
      el('button', { class: 'tab', role: 'tab', 'aria-selected': String(state.tab === 'support'), on: { click: function () { state.tab = 'support'; render(); } } }, ['Suport', open ? el('b', { text: String(open) }) : null])
    ]);
    w.appendChild(tabs);
    w.appendChild(state.tab === 'today' ? todayView() : state.tab === 'clients' ? clientsView() : supportView());
    main.appendChild(w);
  }


  /* ---------- Azi: money, what's due, what clients asked for, your tasks ---------- */
  function byId(id) { return state.clients.filter(function (c) { return c.id === id; })[0]; }
  function payDialog(c, after) {
    clear(dlg);
    var amount = el('input', { class: 'in', type: 'number', inputmode: 'decimal', min: '1', step: '0.01', required: true, value: PRICE[c.plan] || '' });
    var period = el('input', { class: 'in', type: 'month', required: true, value: monthNow() });
    var paid = el('input', { class: 'in', type: 'date', value: today() });
    var method = el('select', { class: 'in' }, Object.keys(METHOD).map(function (k) { return el('option', { value: k, text: METHOD[k] }); }));
    var note = el('input', { class: 'in', maxlength: '500', placeholder: 'Ex.: nr. factură, cine a plătit' });
    var err = el('p', { class: 'err', role: 'alert' }), save = el('button', { class: 'btn o', type: 'submit', text: 'Salvează plata' });
    dlg.appendChild(el('form', { on: { submit: function (e) {
      e.preventDefault(); save.disabled = true; err.textContent = '';
      api('pay_add', { org: c.id, amount: amount.value, period: period.value, paid_on: paid.value, method: method.value, note: note.value })
        .then(function () { dlg.close(); toast('Plată salvată'); (after || load)(); }, function () { save.disabled = false; err.textContent = 'Nu s-a salvat. Verifică suma și încearcă din nou.'; });
    } } }, [
      el('div', { class: 'dh' }, [el('h2', { text: 'Plată de la ' + c.name }), el('button', { class: 'ghost', type: 'button', text: 'Închide', on: { click: function () { dlg.close(); } } })]),
      el('div', { class: 'db' }, [
        el('div', { class: 'row2' }, [el('label', { class: 'fl' }, [el('span', { text: 'Suma (lei)' }), amount]), el('label', { class: 'fl' }, [el('span', { text: 'Pentru luna' }), period])]),
        el('div', { class: 'row2' }, [el('label', { class: 'fl' }, [el('span', { text: 'Plătit pe' }), paid]), el('label', { class: 'fl' }, [el('span', { text: 'Cum' }), method])]),
        el('label', { class: 'fl' }, [el('span', { text: 'Notă (opțional)' }), note]),
        el('p', { class: 'muted', text: 'Clientul devine automat „Plătit”.' }), err, el('div', { class: 'actions' }, [save])
      ])
    ]));
    dlg.showModal(); amount.focus();
  }
  function todayView() {
    var o = state.ov, box = el('div', { class: 'today' });
    var ab = alertBox(); if (ab) box.appendChild(ab);
    if (!o) { box.appendChild(el('p', { class: 'muted', text: 'Nu am putut încărca rezumatul. Reîncarcă pagina.' })); return box; }
    var due = o.unpaid.reduce(function (a, x) { return a + Number(x.amount || 0); }, 0), mn = monthName(o.month);
    /* the money line */
    box.appendChild(el('section', { class: 'money' }, [
      el('div', {}, [el('small', { text: 'Încasat în ' + mn }), el('b', { text: lei(o.collected) })]),
      el('div', {}, [el('small', { text: 'Venit lunar din abonamente' }), el('b', { text: lei(o.mrr) }), el('small', { class: 'muted', text: 'clienți cu plata „Plătit”' })]),
      el('div', { class: due ? 'owed' : '' }, [el('small', { text: 'De încasat în ' + mn }), el('b', { text: lei(due) }), el('small', { class: 'muted', text: o.unpaid.length + (o.unpaid.length === 1 ? ' client' : ' clienți') })])
    ]));
    var max = Math.max.apply(null, o.months.map(function (m) { return Number(m.sum) || 0; }).concat([1]));
    box.appendChild(el('section', { class: 'bars', 'aria-label': 'Încasări pe ultimele 6 luni' }, o.months.map(function (m) {
      var v = Number(m.sum) || 0;
      return el('div', { class: 'bar' + (String(m.month).slice(0, 7) === String(o.month).slice(0, 7) ? ' now' : '') }, [el('span', { class: 'v', text: v ? lei(v) : '–' }), el('i', { style: 'height:' + Math.max(3, Math.round(v / max * 100)) + '%' }), el('span', { text: monthName(m.month).slice(0, 3) })]);
    })));
    function sec(title, count, kids, empty) {
      return el('section', { class: 'blk' }, [el('h2', {}, [title, count ? el('b', { text: String(count) }) : null])].concat(kids.length ? kids : [el('p', { class: 'muted', text: empty })]));
    }
    box.appendChild(sec('Nu au plătit luna asta', o.unpaid.length, o.unpaid.map(function (u) {
      var c = byId(u.id) || { id: u.id, name: u.name, plan: u.plan };
      return el('div', { class: 'ln' }, [el('span', {}, [el('b', { text: u.name }), el('small', { text: (PLAN[u.plan] || u.plan) + ' · ' + lei(u.amount) + (u.billing === 'past_due' ? ' · restanță' : '') })]),
        el('button', { class: 'btn sm', type: 'button', text: 'Marchează plata', on: { click: function () { payDialog(c); } } })]);
    }), 'Toți clienții activi au plătit luna asta.'));
    box.appendChild(sec('Cereri de la clienți', o.requests.length, o.requests.map(function (r) {
      var c = byId(r.org);
      return el('div', { class: 'ln' }, [el('span', {}, [el('b', { text: r.name }), el('small', { text: r.subject.replace(/^(Publicare|Modificare) site: /, function (m0) { return m0.indexOf('Publicare') === 0 ? 'Vrea publicarea · ' : 'Modificare · '; }) + ' · ' + fmt(r.at) })]),
        c ? el('button', { class: 'btn sm ghost2', type: 'button', text: 'Deschide', on: { click: function () { edit(c); } } }) : null]);
    }), 'Nicio cerere de publicare sau modificare.'));
    box.appendChild(sec('Livrări', o.deliveries.length, o.deliveries.map(function (d) {
      var c = byId(d.id), info = dueInfo({ delivery_due: d.due });
      return el('div', { class: 'ln' }, [el('span', {}, [el('b', { text: d.name }), el('small', { text: (STAGE[d.stage || 'nou'] || d.stage) + ' · ' + fmt(d.due) })]),
        info ? el('span', { class: 'due ' + info.cls, text: info.t }) : null, c ? el('button', { class: 'btn sm ghost2', type: 'button', text: 'Deschide', on: { click: function () { edit(c); } } }) : null]);
    }), 'Niciun site de livrat cu termen.'));
    /* tasks */
    var tTitle = el('input', { class: 'in', maxlength: '300', placeholder: 'Ce ai de făcut…', 'aria-label': 'Sarcină nouă' });
    var tDue = el('input', { class: 'in', type: 'date', 'aria-label': 'Termen' });
    var tOrg = el('select', { class: 'in', 'aria-label': 'Pentru clientul' }, [el('option', { value: '', text: 'General' })].concat(state.clients.map(function (c) { return el('option', { value: c.id, text: c.name }); })));
    var tAdd = el('form', { class: 'tadd', on: { submit: function (e) { e.preventDefault(); if (!tTitle.value.trim()) return tTitle.focus();
      api('task_save', { title: tTitle.value, due: tDue.value || null, org: tOrg.value || null }).then(function () { toast('Sarcină adăugată'); load(); }, function () { toast('Nu s-a salvat'); }); } } },
      [tTitle, tDue, tOrg, el('button', { class: 'btn o sm', type: 'submit', text: 'Adaugă' })]);
    box.appendChild(sec('Sarcinile tale', o.tasks.length, [tAdd].concat(o.tasks.map(function (k) {
      var late = k.due && k.due < today();
      var cb = el('input', { type: 'checkbox', 'aria-label': 'Gata: ' + k.title, on: { change: function () { cb.disabled = true; api('task_save', { id: k.id, due: k.due, done: true }).then(function () { toast('Bifat'); load(); }); } } });
      return el('div', { class: 'ln task' }, [el('label', { class: 'tk-l' }, [cb, el('span', {}, [el('b', { text: k.title }), el('small', { class: late ? 'late' : '', text: [k.name, k.due ? (late ? 'întârziat, ' : '') + fmt(k.due) : ''].filter(Boolean).join(' · ') || 'fără termen' })])]),
        el('button', { class: 'x', type: 'button', 'aria-label': 'Șterge sarcina', text: '×', on: { click: function () { if (confirm('Ștergi sarcina „' + k.title + '”?')) api('task_del', { id: k.id }).then(load); } } })]);
    })), ''));
    box.appendChild(el('p', { class: 'foot muted', text: o.clients + ' clienți · ' + o.new_7d + ' noi în 7 zile · ' + o.leads_30d + ' cereri pe site-urile clienților în 30 de zile · ' + o.open_tickets + ' tichete deschise' }));
    return box;
  }

  /* ---------- phone alerts ---------- */
  var pushState = 'unknown';   // unsupported | ios-home | off | on | denied
  function b64ToBytes(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); var raw = atob(s + '==='.slice((s.length + 3) % 4)), a = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i); return a; }
  function checkPush() {
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { pushState = ios && !standalone ? 'ios-home' : 'unsupported'; return Promise.resolve(); }
    if (Notification.permission === 'denied') { pushState = 'denied'; return Promise.resolve(); }
    return navigator.serviceWorker.getRegistration('/admin/').then(function (r) { return r ? r.pushManager.getSubscription() : null; })
      .then(function (sub) { pushState = sub ? 'on' : 'off'; }, function () { pushState = 'off'; });
  }
  function enablePush(btn) {
    btn.disabled = true;
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { pushState = p === 'denied' ? 'denied' : 'off'; render(); return; }
      return Promise.all([SB.config(), navigator.serviceWorker.register('/admin/sw.js', { scope: '/admin/' })]).then(function (r) {
        if (!r[0].vapid) throw new Error('no_key');
        return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(r[0].vapid) }); });
      }).then(function (sub) {
        var j = sub.toJSON();
        return api('push_save', { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
      }).then(function () { pushState = 'on'; render(); toast('Alertele sunt pornite pe acest telefon'); });
    }).catch(function () { btn.disabled = false; toast('Nu am putut porni alertele. Încearcă din nou.'); });
  }
  function alertBox() {
    if (pushState === 'on') return el('div', { class: 'alert on' }, [el('p', {}, [el('b', { text: 'Alertele sunt pornite pe acest dispozitiv' }), 'Primești o notificare când se înscrie un client nou.']),
      el('button', { class: 'ghost', type: 'button', text: 'Trimite o alertă de test', on: { click: function (e) { e.target.disabled = true; api('push_test').then(function (r) { toast(r.sent ? 'Alerta de test a plecat' : 'Nu a plecat nicio alertă'); e.target.disabled = false; }, function () { e.target.disabled = false; toast('Nu s-a trimis.'); }); } } })]);
    if (pushState === 'off') return el('div', { class: 'alert' }, [el('p', {}, [el('b', { text: 'Află imediat de clienții noi' }), 'Pornește notificările pe acest telefon.']),
      el('button', { class: 'btn', type: 'button', text: 'Activează alertele', on: { click: function (e) { enablePush(e.target); } } })]);
    if (pushState === 'ios-home') return el('div', { class: 'alert' }, [el('p', {}, [el('b', { text: 'Alerte pe iPhone' }), 'Apasă butonul Share, apoi „Add to Home Screen”. Deschide OHI Admin de pe ecranul principal și pornește alertele de acolo.'])]);
    if (pushState === 'denied') return el('div', { class: 'alert' }, [el('p', {}, [el('b', { text: 'Notificările sunt blocate' }), 'Pornește-le din setările telefonului pentru OHI Admin, apoi reîncarcă pagina.'])]);
    return null;
  }

  function clientsView() {
    var box = el('div');
    var chips = el('div', { class: 'chips' });
    FILTERS.forEach(function (f) {
      var n = state.clients.filter(function (c) { return match(c, f[0]); }).length;
      chips.appendChild(el('button', { class: 'chip', 'aria-pressed': String(state.filter === f[0]), text: f[1] + ' (' + n + ')',
        on: { click: function () { state.filter = f[0]; render(); } } }));
    });
    box.appendChild(chips);
    var list = el('div', { class: 'list' });
    var rows = state.clients.filter(function (c) { return match(c, state.filter); });
    if (!rows.length) list.appendChild(el('div', { class: 'empty', text: state.clients.length ? 'Niciun client în această listă.' : 'Încă nu ai clienți. Când cineva se înscrie, apare aici.' }));
    rows.forEach(function (c) {
      var due = dueInfo(c);
      list.appendChild(el('button', { class: 'cl', on: { click: function () { edit(c); } } }, [
        el('h3', { text: c.name }),
        due ? el('span', { class: 'due ' + due.cls, text: due.t }) : el('span', { class: 'due muted', text: 'Fără termen' }),
        el('span', { class: 'sub', text: (c.owner_email || 'fără e-mail') + ' · înscris ' + fmt(c.created_at) }),
        el('div', { class: 'tags' }, [
          el('span', { class: 'tg plan', text: PLAN[c.plan] || c.plan }),
          el('span', { class: 'tg', text: STAGE[c.stage || 'nou'] }),
          c.materials ? el('span', { class: 'tg', text: c.materials + ' materiale' }) : null,
          el('span', { class: 'tg ' + c.billing, text: BILL[c.billing] || c.billing }),
          c.build_mode === 'ohi' ? el('span', { class: 'tg ohi', text: 'Îl facem noi' }) : null,
          c.open_tickets ? el('span', { class: 'tg', text: c.open_tickets + (c.open_tickets === 1 ? ' tichet' : ' tichete') }) : null,
          c.leads_30d ? el('span', { class: 'tg', text: c.leads_30d + ' cereri / 30 zile' }) : null
        ])
      ]));
    });
    box.appendChild(list);
    return box;
  }

  /* ---- a client's site: status, preview of the draft, publish / take offline (OHI publishes, not the client) ---- */
  var SST = { live: ['Publicat', 'ok'], preview: ['Doar link de previzualizare', 'warn'], paused: ['Retras de pe internet', 'bad'], draft: ['Nepublicat', 'muted'] };
  function previewDraft(model, title) {
    var ov = el('div', { class: 'pv-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Previzualizare ' + title });
    var fr = el('iframe', { src: '/app/render.html', title: 'Previzualizare ' + title });
    var close = el('button', { class: 'btn', type: 'button', text: 'Închide' });
    ov.appendChild(el('div', { class: 'pv-bar' }, [el('b', { text: 'Ciorna: ' + title }), el('span', { class: 'muted', text: 'Așa va arăta după publicare.' }), close]));
    ov.appendChild(fr); (dlg.open ? dlg : document.body).appendChild(ov);   /* inside the open dialog, so it sits above it */
    fr.addEventListener('load', function () { try { fr.contentWindow.OHIRender.render(model, {}); } catch (e) { /* preview unavailable */ } });
    var done = function () { ov.remove(); removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') done(); };
    close.addEventListener('click', done); addEventListener('keydown', key); close.focus();
  }
  function siteBox(site) {
    var box = el('div', { class: 'sitebox' }, [el('p', { class: 'muted', text: 'Se încarcă site-ul…' })]);
    function draw(s) {
      clear(box);
      var st = SST[s.status] || SST.draft, url = '/s/' + s.slug;
      var dirty = s.published_at && s.updated_at && new Date(s.updated_at) - new Date(s.published_at) > 5000;
      var empty = !s.draft || !(s.draft.blocks || []).length;
      box.appendChild(el('div', { class: 'sb-st' }, [el('span', { class: 'tg ' + st[1], text: st[0] }),
        el('span', { class: 'muted', text: s.published_at ? 'ultima publicare ' + fmt(s.published_at) + (dirty ? ' · are modificări nepublicate' : '') : 'nepublicat încă' })]));
      if (s.status === 'live' || s.status === 'preview') box.appendChild(el('a', { href: url, target: '_blank', rel: 'noopener', class: 'sb-url', text: location.host + url }));
      var b1 = el('button', { class: 'btn', type: 'button', text: 'Vezi ciorna', disabled: empty ? 'disabled' : null, on: { click: function () { previewDraft(s.draft, s.name); } } });
      var b2 = el('button', { class: 'btn o', type: 'button', text: s.status === 'live' ? 'Publică modificările' : 'Publică', disabled: empty ? 'disabled' : null });
      var b3 = el('button', { class: 'btn', type: 'button', text: 'Doar previzualizare', title: 'Site accesibil doar prin link, ascuns de Google', disabled: empty ? 'disabled' : null });
      var b4 = (s.status === 'live' || s.status === 'preview') ? el('button', { class: 'btn danger', type: 'button', text: 'Retrage' }) : null;
      var msg = el('p', { class: 'muted', role: 'status' });
      function go(action, args, ok, btn) { btn.disabled = true; api(action, Object.assign({ site: s.id }, args)).then(function () { toast(ok); load(); return api('site', { site: s.id }); }).then(function (r) { draw(r.site); }, function (e) { btn.disabled = false; msg.textContent = e && e.error === 'empty' ? 'Ciorna e goală: nu ai ce publica.' : 'Nu a mers. Încearcă din nou.'; }); }
      b2.addEventListener('click', function () { if (confirm('Publici site-ul „' + s.name + '” pe internet, la ' + location.host + url + '?')) go('publish', { mode: 'live' }, 'Site publicat', b2); });
      b3.addEventListener('click', function () { go('publish', { mode: 'preview' }, 'Previzualizare publicată', b3); });
      if (b4) b4.addEventListener('click', function () { if (confirm('Retragi site-ul „' + s.name + '” de pe internet? Ciorna rămâne și îl poți publica din nou.')) go('unpublish', {}, 'Site retras', b4); });
      box.appendChild(el('div', { class: 'sb-act' }, [b1, b2, b3, b4]));
      if (empty) msg.textContent = 'Clientul nu are încă o ciornă de site.';
      if ((s.domains || []).length) box.appendChild(el('p', { class: 'muted', text: 'Domenii: ' + s.domains.map(function (d) { return d.hostname + ' (' + d.status + ')'; }).join(', ') }));
      box.appendChild(msg);
    }
    api('site', { site: site.id }).then(function (r) { draw(r.site); }, function () { clear(box); box.appendChild(el('p', { class: 'err', text: 'Nu am putut încărca site-ul.' })); });
    return box;
  }

  function payBox(c) {
    var box = el('div', { class: 'pays' }, [el('p', { class: 'muted', text: 'Se încarcă plățile…' })]);
    function draw() {
      api('payments', { org: c.id }).then(function (r) {
        clear(box);
        var list = r.payments || [];
        if (!list.length) box.appendChild(el('p', { class: 'muted', text: 'Nicio plată înregistrată.' }));
        list.forEach(function (p) {
          box.appendChild(el('div', { class: 'ln' }, [el('span', {}, [el('b', { text: lei(p.amount) + ' · ' + monthName(p.period) + ' ' + String(p.period).slice(0, 4) }), el('small', { text: (METHOD[p.method] || p.method) + ' · ' + fmt(p.paid_on) + (p.note ? ' · ' + p.note : '') })]),
            el('button', { class: 'x', type: 'button', 'aria-label': 'Șterge plata', text: '×', on: { click: function () { if (confirm('Ștergi plata de ' + lei(p.amount) + '?')) api('pay_del', { id: p.id }).then(function () { draw(); load(); }); } } })]));
        });
        box.appendChild(el('button', { class: 'btn sm ghost2', type: 'button', text: '+ Adaugă o plată', on: { click: function () { payDialog(c); } } }));
      }, function () { clear(box); box.appendChild(el('p', { class: 'err', text: 'Nu am putut încărca plățile.' })); });
    }
    draw(); return box;
  }

  function edit(c) {
    clear(dlg);
    var plan = el('select', { class: 'in' }, Object.keys(PLAN).map(function (k) { return el('option', { value: k, text: PLAN[k] + (PRICE[k] ? ' · ' + PRICE[k] + ' lei/lună' : ''), selected: c.plan === k ? 'selected' : null }); }));
    var bill = el('select', { class: 'in' }, Object.keys(BILL).map(function (k) { return el('option', { value: k, text: BILL[k], selected: c.billing === k ? 'selected' : null }); }));
    var stage = el('select', { class: 'in' }, Object.keys(STAGE).map(function (k) { return el('option', { value: k, text: STAGE[k], selected: (c.stage || 'nou') === k ? 'selected' : null }); }));
    var matBox = el('div', { class: 'mats' }, [el('p', { class: 'muted', text: c.materials ? 'Se încarcă materialele…' : 'Clientul nu a trimis încă materiale.' })]);
    if (c.materials) api('materials', { org: c.id }).then(function (r) {
      clear(matBox);
      (r.materials || []).forEach(function (m) {
        var head = el('b', { text: (MATK[m.kind] || m.kind) + (m.name && m.kind !== 'texte' && m.kind !== 'date' ? ': ' + m.name : '') });
        var body = null;
        if (m.kind === 'date' && m.body) { var d = {}; try { d = JSON.parse(m.body); } catch (e) { d = {}; }
          body = el('span', { text: ['firma', 'cui', 'adresa', 'program', 'tel', 'email'].map(function (k) { return d[k]; }).filter(Boolean).join(' · ') }); }
        else if (m.body) body = el('span', { text: m.body });
        var link = m.url && /^https:\/\//.test(m.url) ? el('a', { href: m.url, target: '_blank', rel: 'noopener', text: 'Deschide fișierul' }) : null;
        matBox.appendChild(el('div', { class: 'mat' }, [head, body, link]));
      });
    }, function () { clear(matBox); matBox.appendChild(el('p', { class: 'err', text: 'Nu am putut încărca materialele.' })); });
    var started = el('input', { class: 'in', type: 'date', value: dayStr(c.plan_started_at) });
    var due = el('input', { class: 'in', type: 'date', value: dayStr(c.delivery_due) });
    var note = el('textarea', { class: 'in', maxlength: '4000', placeholder: 'Ce ați vorbit, ce mai trebuie, când suni din nou…' });
    note.value = c.note || '';
    function autoDue() { if (!due.value && started.value && DAYS[plan.value]) due.value = addDays(started.value, DAYS[plan.value]); }
    plan.addEventListener('change', function () { if (started.value && DAYS[plan.value]) due.value = addDays(started.value, DAYS[plan.value]); });
    started.addEventListener('change', autoDue);
    var err = el('p', { class: 'err', role: 'alert' });
    var save = el('button', { class: 'btn o', type: 'submit', text: 'Salvează' });
    var site = (c.sites || [])[0];
    var curl = el('input', { class: 'in', type: 'url', inputmode: 'url', maxlength: '300', placeholder: 'https://firma-clientului.ro', value: (site && site.custom_url) || '' });
    var curlRow = el('label', { class: 'fl' }, [el('span', { text: 'Link site custom (Personalizat, îl vede clientul)' }), curl]);
    var showCurl = function () { curlRow.hidden = plan.value !== 'agency' && plan.value !== 'ultra' && !curl.value; };
    plan.addEventListener('change', showCurl); showCurl();
    var form = el('form', { on: { submit: function (e) {
      e.preventDefault(); err.textContent = '';
      var cu = curl.value.trim(); if (cu && !/^https:\/\/[A-Za-z0-9.-]+(:[0-9]+)?(\/[^\s<>"']*)?$/.test(cu)) { err.textContent = 'Linkul trebuie să înceapă cu https:// (ex.: https://firma.ro).'; curl.focus(); return; }
      save.disabled = true;
      api('update', { org: c.id, stage: stage.value, plan: plan.value, billing: bill.value, started: started.value || null, due: due.value || null, note: note.value, custom_url: site ? cu : undefined })
        .then(function () { dlg.close(); toast('Salvat'); load(); }, function () { err.textContent = 'Nu s-a salvat. Încearcă din nou.'; save.disabled = false; });
    } } }, [
      el('div', { class: 'dh' }, [el('h2', { text: c.name }), el('button', { class: 'ghost', type: 'button', text: 'Închide', on: { click: function () { dlg.close(); } } })]),
      el('div', { class: 'db' }, [
        el('div', { class: 'facts' }, [
          c.owner_email ? el('span', {}, ['E-mail: ', el('a', { href: 'mailto:' + c.owner_email, text: c.owner_email })]) : null,
          el('span', { text: 'Înscris: ' + fmt(c.created_at) + (c.build_mode === 'ohi' ? ' · vrea să-l facem noi' : ' · face singur un demo') }),
          site ? el('span', { text: 'Site: ' + site.name + ' (/s/' + site.slug + ')' }) : el('span', { text: 'Încă nu are site.' })
        ]),
        site ? el('div', { class: 'fl' }, [el('span', { text: 'Site-ul clientului' }), siteBox(site)]) : null,
        el('label', { class: 'fl' }, [el('span', { text: 'Etapa proiectului (o vede și clientul)' }), stage]),
        el('div', { class: 'row2' }, [el('label', { class: 'fl' }, [el('span', { text: 'Plan' }), plan]), el('label', { class: 'fl' }, [el('span', { text: 'Plată' }), bill])]),
        el('div', { class: 'row2' }, [el('label', { class: 'fl' }, [el('span', { text: 'Început plan' }), started]), el('label', { class: 'fl' }, [el('span', { text: 'Termen livrare' }), due])]),
        site ? curlRow : null,
        el('label', { class: 'fl' }, [el('span', { text: 'Notițele tale (clientul nu le vede)' }), note]),
        el('div', { class: 'fl' }, [el('span', { text: 'Plăți' }), payBox(c)]),
        el('div', { class: 'fl' }, [el('span', { text: 'Materiale trimise de client' }), matBox]),
        err, el('div', { class: 'actions' }, [save])
      ])
    ]);
    dlg.appendChild(form);
    dlg.showModal();
  }

  function supportView() {
    var list = el('div', { class: 'list' });
    if (!state.tickets.length) list.appendChild(el('div', { class: 'empty', text: 'Niciun tichet deschis.' }));
    state.tickets.forEach(function (t) {
      var box = el('div', { class: 'tk' }, [
        el('h3', { text: t.subject }),
        el('span', { class: 'muted', text: ((t.orgs && t.orgs.name) || 'Client') + ' · ' + fmt(t.created_at) + (t.status === 'waiting' ? ' · așteaptă clientul' : ' · nou') })
      ]);
      (t.ticket_messages || []).forEach(function (m) {
        box.appendChild(el('div', { class: 'msg' + (m.staff ? ' staff' : '') }, [el('small', { text: (m.staff ? 'OHI' : 'Client') + ' · ' + fmt(m.created_at) }), m.body]));
      });
      var ta = el('textarea', { class: 'in', maxlength: '8000', placeholder: 'Răspunsul tău…', 'aria-label': 'Răspuns' });
      function send(close) {
        if (!ta.value.trim() && !close) return;
        api('reply', { ticket: t.id, body: ta.value, close: !!close }).then(function () { toast(close ? 'Tichet închis' : 'Răspuns trimis'); load(); },
          function () { toast('Nu s-a trimis. Încearcă din nou.'); });
      }
      box.appendChild(ta);
      box.appendChild(el('div', { class: 'actions' }, [
        el('button', { class: 'btn o', type: 'button', text: 'Trimite', on: { click: function () { send(false); } } }),
        el('button', { class: 'ghost', type: 'button', text: 'Trimite și închide', on: { click: function () { send(true); } } })
      ]));
      list.appendChild(box);
    });
    return list;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
