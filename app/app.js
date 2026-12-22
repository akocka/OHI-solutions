/* OHI account area. Real accounts: Supabase Auth + database (see sb.js), our server functions in /api.
   Only small view preferences (menu folded, last business) are kept in this browser. */
(function () {
  'use strict';
  var SB = window.OHI_SB, UIKEY = 'ohi-ui';
  var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  var S = { sites: [], loaded: false, me: null, notes: {} };
  try { var ui = JSON.parse(localStorage.getItem(UIKEY) || '{}'); ['sbc', 'sbg', 'rotOk', 'siteId'].forEach(function (k) { if (k in ui) S[k] = ui[k]; }); } catch (e) { /* no storage */ }
  var save = function () { try { localStorage.setItem(UIKEY, JSON.stringify({ sbc: S.sbc, sbg: S.sbg, rotOk: S.rotOk, siteId: S.siteId })); } catch (e) { /* private mode */ } };
  var draft = null, filter = 'toate', ltab = 'oferte', ofilter = 'toate', tab = 'texte', device = 'desk', menuOpen = false, authMode = 'in', busy = false;
  if (/^#\/cont-nou/.test(location.hash)) { authMode = 'up'; try { history.replaceState(null, '', '/app/'); } catch (e) {} }   // from the site's "Înscrie-te"

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var site = function () { return S.sites.filter(function (x) { return x.id === S.siteId; })[0] || S.sites[0] || null; };
  /* every site has a block model (made by the visual editor); quick edits are copied into it */
  var modelOf = function (x) {
    if (x.model) return window.OHIModel.normalize(copy(x.model));   /* the saved model is the truth; quick edits now change it directly */
    if (x._gen) return copy(x._gen);   /* a site with no saved design: build the starting one once, so section ids stay the same */
    var src = window.OHIModel.fromSite(x), c = x.content || {};
    var first = function (t) { return src.blocks.filter(function (b) { return b.type === t; })[0]; };
    var h = first('hero'), pr = first('prices'), ho = first('hours');
    if (h) { h.d.title = c.heroTitle; h.d.text = c.heroText; }
    if (pr) pr.d.items = copy(c.prices || []);
    if (ho) { ho.d.hours = copy(c.hours || []); ho.d.address = c.address; ho.d.phone = c.phone; }
    try { Object.defineProperty(x, '_gen', { value: copy(src), writable: true, configurable: true }); } catch (e) {}
    return src;
  };
  var initials = function (n) { return String(n || '?').trim().split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); };
  var when = function (iso) {
    var d = new Date(iso), m = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    return d.getDate() + ' ' + m[d.getMonth()] + ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  var fail = function (e) { toast(e && e.code === 'not_configured' ? 'Contul nu e încă legat la baza de date.' : 'Nu s-a putut salva. Verifică internetul și încearcă din nou.'); if (window.console) console.error(e); };
  var toast = function (t) { var old = $('.toast'); if (old) old.remove(); var d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); };

  var LOGO = '<svg viewBox="0 18 359 170" aria-hidden="true"><rect x="24" y="46" width="112" height="112" rx="30" fill="none" stroke="currentColor" stroke-width="26" transform="rotate(-10 80 102)"/><path d="M233.9 160V61h21.45v99ZM168.95 160V61h21.6v99ZM181.7 118.75v-17.7h60.75v17.7ZM277.4 160V61h22.05v99Z" fill="currentColor"/><circle cx="332.4" cy="150" r="13" fill="#FF6B1A"/></svg>';
  var I = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    inbox: '<path d="M4 4h16v16H4z"/><path d="M4 14h5l1 2h4l1-2h5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    plug: '<path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5V14M12 17h.01"/>',
    photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    form: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    lang: '<path d="M4 5h9M8 3v2M6 5c0 4 3 7 6 8M11 5c-1 4-4 7-7 8"/><path d="M13 21l4-9 4 9M14.5 18h5"/>',
    bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    chevl: '<path d="M14.5 6l-6 6 6 6"/>',
    chevr: '<path d="M9.5 6l6 6-6 6"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    chevd: '<path d="M6 9.5l6 6 6-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    out: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H4"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'
  };
  var ic = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>'; };
  var STATUS = { nou: 'Nou', sunat: 'Sunat', oferta: 'Ofertă trimisă', client: 'Client', inchis: 'Închis' };
  var OSTATUS = { noua: 'Nouă', lucru: 'În lucru', gata: 'Gata', livrata: 'Livrată', anulata: 'Anulată' };
  /* what the Requests page shows follows the business type chosen at sign-up: quotes for work done to order,
     orders for things sold; most small businesses get both */
  function kinds(x) { return (x.kinds || ['quotes']).map(function (k) { return k === 'orders' ? 'comenzi' : 'oferte'; }); }
  function orders(x) { return x.orders || []; }
  function total(o) { return o.items.reduce(function (a, i) { return a + i[1] * i[2]; }, 0); }
  function lei(n) { return n.toLocaleString('ro-RO') + ' lei'; }
  var SITE_ST = { live: 'Online', preview: 'Previzualizare publicată', progress: 'Nepublicat' };
  var ROUTES = [
    ['acasa', 'Acasă', 'home'], ['cereri', 'Cereri', 'inbox'], ['site', 'Site-ul meu', 'edit'], ['reguli', 'Reguli pentru clienți', 'form', 1], ['materiale', 'Materiale', 'photo', 1], ['functii', 'Pluginuri', 'plug'],
    ['gazduire', 'Domeniu și găzduire', 'globe', 1], ['echipa', 'Echipă', 'users', 1], ['facturi', 'Plan și facturi', 'card', 1], ['ajutor', 'Ajutor', 'help']
  ];
  var route = function () { var r = (location.hash || '').replace(/^#\/?/, ''); return ROUTES.some(function (x) { return x[0] === r; }) || r === 'parola-noua' || r === 'setari' ? r : 'acasa'; };

  /* ---------- sign in, sign up, forgotten password ---------- */
  var AUTH_ERR = { invalid_credentials: 'E-mailul sau parola nu se potrivesc.', email_not_confirmed: 'Confirmă întâi adresa: ți-am trimis un link pe e-mail.', user_already_exists: 'Există deja un cont cu acest e-mail. Intră în cont sau resetează parola.',
    weak_password: 'Parola e prea slabă: folosește cel puțin 8 caractere, cu litere și cifre.', over_email_send_rate_limit: 'Am trimis deja un e-mail. Încearcă din nou peste un minut.', over_request_rate_limit: 'Prea multe încercări. Încearcă din nou peste un minut.', not_configured: 'Contul nu e încă legat la baza de date. Revino în curând.' };
  var authErr = function (e) { return AUTH_ERR[e && e.code] || (e && e.status === 429 ? AUTH_ERR.over_request_rate_limit : 'Nu a mers. Verifică datele și încearcă din nou.'); };
  /* the moving 3D piece on the login screens: ?look=ohi shows the character, otherwise the ribbon sculpture */
  function vis(on) {
    document.body.classList.toggle('auth', !!on);
    if (!on) return;
    var look = /[?&]look=ohi\b/.test(location.search) ? 'ohi' : 'sculpt', el = $('#lgv');
    if (!el) { el = document.createElement('div'); el.id = 'lgv'; el.className = 'lgv lgv-' + look; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
      var sc = document.createElement('script'); sc.type = 'module'; sc.src = look === 'ohi' ? '/mascot3d.js' : '/sculpt3d.js'; document.head.appendChild(sc); }
    var go = function () { var m = window.OHI3D && window.OHI3D[look === 'ohi' ? 'mascot' : 'sculpt']; if (m) m(el); else setTimeout(go, 120); };
    setTimeout(go, 0);
  }
  function login(note) {
    vis(true);
    document.title = (authMode === 'up' ? 'Cont nou' : authMode === 'forgot' ? 'Parolă uitată' : 'Conectare') + ' | OHI';
    var f = {
      in: '<h1>Intră în cont</h1><p>Cu e-mailul și parola contului tău OHI.</p>' +
        '<label class="fl"><span>E-mail</span><input class="in" type="email" name="email" autocomplete="email" required placeholder="nume@firma.ro"></label>' +
        '<label class="fl"><span>Parola <button type="button" class="lk" data-auth="forgot">Ai uitat parola?</button></span><input class="in" type="password" name="pw" autocomplete="current-password" required minlength="8"></label>' +
        '<button class="bt bt-p bt-w" type="submit">Intră în cont</button><p class="lg-alt">Nu ai cont? <button type="button" class="lk" data-auth="up">Creează unul</button></p>',
      up: '<h1>Cont nou</h1><p>Durează un minut. Apoi îți adaugi firma și site-ul.</p>' +
        '<label class="fl"><span>Numele tău</span><input class="in" name="name" autocomplete="name" required maxlength="80" placeholder="Ana Pop"></label>' +
        '<label class="fl"><span>E-mail</span><input class="in" type="email" name="email" autocomplete="email" required placeholder="nume@firma.ro"></label>' +
        '<label class="fl"><span>Parolă <small>cel puțin 8 caractere</small></span><input class="in" type="password" name="pw" autocomplete="new-password" required minlength="8"></label>' +
        '<label class="ck"><input type="checkbox" name="ok" required> Am citit <a href="/confidentialitate" target="_blank" rel="noopener">politica de confidențialitate</a>.</label>' +
        '<button class="bt bt-p bt-w" type="submit">Creează contul</button><p class="lg-alt">Ai deja cont? <button type="button" class="lk" data-auth="in">Intră în cont</button></p>',
      forgot: '<h1>Parolă uitată</h1><p>Îți trimitem pe e-mail un link cu care îți alegi o parolă nouă.</p>' +
        '<label class="fl"><span>E-mail</span><input class="in" type="email" name="email" autocomplete="email" required placeholder="nume@firma.ro"></label>' +
        '<button class="bt bt-p bt-w" type="submit">Trimite linkul</button><p class="lg-alt"><button type="button" class="lk" data-auth="in">Înapoi la conectare</button></p>'
    }[authMode];
    $('#app').innerHTML =
      '<div class="lg"><aside class="lg-side"><a class="logo" href="/">' + LOGO + '</a>' +
      '<div><h2>Site-ul tău, <em>într-un singur loc.</em></h2><p>Vezi cererile și comenzile clienților, schimbă textele și prețurile, pornește funcții noi. Noi ne ocupăm de găzduire, siguranță și actualizări.</p></div>' +
      '<p style="font-size:13px">© 2026 Creative OHI</p></aside>' +
      '<main class="lg-main"><form class="lg-box" id="lf" data-mode="' + authMode + '" novalidate><a class="logo lg-ml" href="/">' + LOGO + '</a>' + f + '<p class="lg-msg" role="status" aria-live="polite">' + esc(note || '') + '</p></form></main></div>';
  }
  function authSubmit(form) {
    var mode = form.dataset.mode, msg = $('.lg-msg'), btn = form.querySelector('[type=submit]');
    var email = (form.email.value || '').trim().toLowerCase(), pw = form.pw ? form.pw.value : '';
    var say = function (t) { msg.textContent = t; };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say('Scrie o adresă de e-mail validă.'); form.email.focus(); return; }
    if (mode !== 'forgot' && pw.length < 8) { say('Parola are cel puțin 8 caractere.'); form.pw.focus(); return; }
    if (mode === 'up' && form.name.value.trim().length < 2) { say('Scrie-ți numele.'); form.name.focus(); return; }
    if (mode === 'up' && !form.ok.checked) { say('Bifează că ai citit politica de confidențialitate.'); return; }
    btn.disabled = true; say('Un moment…');
    var done = function () { btn.disabled = false; };
    if (mode === 'in') SB.signIn(email, pw).then(function () { done(); boot(); }, function (e) { done(); say(authErr(e)); });
    if (mode === 'up') SB.signUp(email, pw, form.name.value.trim()).then(function (j) { done(); if (j && j.access_token) boot(); else { authMode = 'in'; login('Ți-am trimis un e-mail de confirmare la ' + email + '. Deschide linkul din el, apoi intră în cont.'); } }, function (e) { done(); say(authErr(e)); });
    if (mode === 'forgot') SB.recover(email).then(function () { done(); say('Dacă există un cont cu ' + email + ', ți-am trimis linkul. Verifică și folderul Spam.'); }, function (e) { done(); say(authErr(e)); });
  }
  /* after a reset link: choose a new password */
  function newPassword() {
    vis(true);
    document.title = 'Parolă nouă | OHI';
    $('#app').innerHTML = '<div class="lg"><aside class="lg-side"><a class="logo" href="/">' + LOGO + '</a><div><h2>Încă un pas.</h2><p>Alege parola nouă pentru contul tău.</p></div><p></p></aside>' +
      '<main class="lg-main"><form class="lg-box" id="npf" novalidate><h1>Parolă nouă</h1><p>Cel puțin 8 caractere.</p><label class="fl"><span>Parola nouă</span><input class="in" type="password" name="pw" autocomplete="new-password" required minlength="8"></label>' +
      '<button class="bt bt-p bt-w" type="submit">Salvează parola</button><p class="lg-msg" role="status" aria-live="polite"></p></form></main></div>';
  }

  /* ---------- load everything this person may see (the database filters by account) ---------- */
  var LST = { new: 'nou', contacted: 'sunat', quoted: 'oferta', won: 'client', lost: 'inchis' }, LST_DB = {}; Object.keys(LST).forEach(function (k) { LST_DB[LST[k]] = k; });
  var OST = { new: 'noua', in_progress: 'lucru', ready: 'gata', delivered: 'livrata', cancelled: 'anulata' }, OST_DB = {}; Object.keys(OST).forEach(function (k) { OST_DB[OST[k]] = k; });
  var KIND_NAME = { salon: 'Salon și înfrumusețare', pensiune: 'Pensiune sau cazare', restaurant: 'Restaurant sau cafenea', auto: 'Service auto', atelier: 'Atelier, construcții, meșteri', magazin: 'Magazin', firma: 'Firmă' };
  var PLAN_NAME = { trial: 'Probă', basic: 'Basic', pro: 'Pro', ultra: 'Ultra', start: 'Basic', agency: 'Ultra' };
  var PLAN_INFO = {
    basic: { price: 155, days: '7–11 zile', inc: ['Site cu mai multe pagini', 'Găzduire rapidă și securizată', 'Administrare și mentenanță lunară', 'Formular de contact, telefon și hartă'] },
    pro: { price: 345, days: '7–8 zile', inc: ['Tot ce e în Basic', 'Magazin online standard', 'Actualizări în fiecare săptămână', 'SEO și blog administrate de noi'] },
    ultra: { price: 1160, days: '5–6 zile', inc: ['Tot ce e în Pro', 'Design și dezvoltare personalizate', 'Magazin online construit pe nevoile tale', 'Prioritate la livrare și la cereri'] } };
  var STAGES = [['nou', 'Am primit cererea'], ['discutie', 'Discutăm ce vrei'], ['constructie', 'Construim site-ul'], ['verificare', 'Verifici tu'], ['live', 'Site-ul e live']];
  var BILL_TXT = { none: 'Neplătit încă', pending: 'Plata e în așteptare', active: 'Plătit', past_due: 'Plată întârziată', cancelled: 'Plan oprit' };
  function contentOf(m) {
    var first = function (t) { return (m.blocks || []).filter(function (b) { return b.type === t; })[0]; };
    var h = first('hero'), pr = first('prices'), ho = first('hours');
    return { heroTitle: h ? h.d.title || '' : '', heroText: h ? h.d.text || '' : '', prices: pr ? copy(pr.d.items || []) : [], hours: ho ? copy(ho.d.hours || []) : [], phone: ho ? ho.d.phone || '' : '', address: ho ? ho.d.address || '' : '' };
  }
  function mapSite(r, orgs, leads, ords) {
    var model = r.draft && r.draft.blocks ? r.draft : null, dom = (r.domains || []).filter(function (d) { return d.status === 'active'; })[0];
    var addons = {}; (r.plugins || []).forEach(function (p) { addons[p.key] = p.enabled; });
    var org = orgs[r.org_id] || {};
    return { id: r.id, slug: r.slug, org: r.org_id, custom: /^https:\/\//.test(r.custom_url || '') ? r.custom_url : '', role: org.role, plan: PLAN_NAME[org.plan] || 'Probă', planKey: org.plan === 'start' ? 'basic' : org.plan === 'agency' ? 'ultra' : org.plan, billing: org.billing, due: org.due, stage: org.stage, mode: org.mode, name: r.name, kind: r.kind, kinds: r.kinds, type: KIND_NAME[r.kind] || 'Firmă',
      status: r.status === 'live' ? 'live' : r.status === 'preview' ? 'preview' : 'progress', publishedAt: r.published_at,
      domain: dom ? dom.hostname : location.host + '/s/' + r.slug, domainRows: r.domains || [], plugins: r.plugins || [], addons: addons,
      model: model, content: model ? contentOf(model) : { heroTitle: '', heroText: '', prices: [], hours: [], phone: '', address: '' },
      leads: leads.filter(function (l) { return l.site_id === r.id; }).map(function (l) { return { id: l.id, name: l.name || 'Fără nume', phone: l.phone || '', email: l.email || '', what: l.message || '', when: l.created_at, status: LST[l.status] || 'nou', source: l.source || 'formular', note: l.note || '' }; }),
      orders: ords.filter(function (o) { return o.site_id === r.id; }).map(function (o) { return { id: o.id, no: o.number, name: o.name || 'Fără nume', phone: o.phone || '', email: o.email || '', items: (o.items || []).map(function (i) { return [String(i.n || ''), +i.q || 1, (+i.p || 0) / 100]; }), when: o.created_at, status: OST[o.status] || 'noua', pay: o.payment || '—', ship: o.delivery || '—', address: o.address || '' }; }) };
  }
  function loadAll() {
    return Promise.all([
      SB.loadUser(),
      SB.select('memberships', 'select=org_id,role,orgs(name,plan,billing,plan_started_at,delivery_due,stage,stage_at,build_mode)&user_id=eq.' + SB.user().id),
      SB.select('sites', 'select=id,org_id,slug,name,status,kind,kinds,draft,published_at,custom_url,domains(hostname,status),plugins(key,enabled,settings)&order=created_at'),
      SB.select('leads', 'select=id,site_id,name,phone,email,message,source,status,note,created_at&order=created_at.desc&limit=500'),
      SB.select('orders', 'select=id,site_id,number,name,phone,email,items,total_cents,payment,delivery,address,status,created_at&order=created_at.desc&limit=500')
    ]).then(function (r) {
      var u = r[0] || {}, orgs = {};
      (r[1] || []).forEach(function (m) { var o = m.orgs || {}; orgs[m.org_id] = { role: m.role, name: o.name, plan: o.plan, billing: o.billing || 'none', due: o.delivery_due, started: o.plan_started_at, stage: o.stage || 'nou', stageAt: o.stage_at, mode: o.build_mode }; });
      S.me = { id: u.id, email: u.email, name: (u.user_metadata && u.user_metadata.full_name) || (u.email || '').split('@')[0] };
      S.orgs = orgs;
      S.sites = (r[2] || []).map(function (x) { return mapSite(x, orgs, r[3] || [], r[4] || []); });
      if (!S.sites.some(function (x) { return x.id === S.siteId; })) S.siteId = S.sites[0] && S.sites[0].id;
      S.loaded = true; save();
    });
  }
  function boot() {
    var kind = SB.fromLink();
    if (kind === 'recovery' || kind === 'invite') { history.replaceState(null, '', '/app/#/parola-noua'); }
    else if (kind) history.replaceState(null, '', '/app/#/acasa');
    if (!SB.session()) { S.loaded = false; return login(); }
    if (route() === 'parola-noua') return newPassword();
    vis(false); $('#app').innerHTML = '<div class="boot" role="status"><span class="spin"></span>Se încarcă contul…</div>';
    loadAll().then(function () { render(); if (!S.sites.length) SB.api('admin', { action: 'me' }).then(function () { location.replace('/admin/'); }, function () { newSiteDialog(true); }); }, function (e) {
      if (e && (e.status === 401 || e.code === 'refresh_token_not_found' || e.code === 'bad_jwt')) { SB.signOut(); return login('Sesiunea a expirat. Intră din nou în cont.'); }
      $('#app').innerHTML = '<div class="boot"><p>' + (e && e.code === 'not_configured' ? 'Contul nu e încă legat la baza de date.' : 'Nu am putut încărca contul.') + '</p><button class="bt bt-p" type="button" data-act="retry">Încearcă din nou</button></div>';
    });
  }

  var isClient = function () { return false; };
  var me = function () { var s = site(), roles = { owner: 'Proprietar', admin: 'Administrator', editor: 'Editor', viewer: 'Doar vizualizare' }; return { name: (S.me && S.me.name) || '', email: (S.me && S.me.email) || '', label: s ? roles[s.role] || '' : '' }; };
  var can = function (min) { var s = site(), R = { owner: 0, admin: 1, editor: 2, viewer: 3 }; return !!s && R[s.role] <= R[min]; };

  /* ---------- shell ---------- */
  /* account menu: the business you are in, your other businesses, add one, settings, log out */
  function switcher() {
    var s = site(), cl = isClient();
    var others = cl ? [] : S.sites.filter(function (x) { return x.id !== s.id; });
    return '<div class="sw"><button class="sw-b" type="button" aria-label="' + esc('Firma: ' + s.name) + '" aria-haspopup="true" aria-expanded="' + menuOpen + '" data-act="menu"><span class="av">' + initials(s.name) + '</span><span><b>' + esc(s.name) + '</b><small>' + esc(s.domain) + '</small></span><i>▾</i></button>' +
      (menuOpen ? '<div class="sw-m" role="menu">' +
        '<div class="sw-cur"><span class="av">' + initials(s.name) + '</span><span><small>Contul principal</small><b>' + esc(s.name) + '</b><em><span class="hm-dot ' + s.status + '"></span>' + SITE_ST[s.status] + ' · ' + esc(s.domain) + '</em></span></div>' +
        (others.length ? '<p class="sw-l">Celelalte firme</p>' + others.map(function (x) {
          return '<button type="button" role="menuitem" data-site="' + x.id + '"><span class="av">' + initials(x.name) + '</span><span>' + esc(x.name) + '<small>' + SITE_ST[x.status] + '</small></span></button>';
        }).join('') : '') +
        '<div class="sw-sep"></div>' +
        (cl ? '' : '<button type="button" role="menuitem" class="sw-a" data-act="newclient">' + ic('plus') + '<span>Adaugă o altă firmă</span></button>') +
        '<a role="menuitem" class="sw-a" href="#/setari" data-act="menuclose">' + ic('gear') + '<span>Setări</span></a>' +
        '<button type="button" role="menuitem" class="sw-a sw-out" data-act="logout">' + ic('out') + '<span>Ieși din cont</span></button>' +
        '<p class="sw-me">' + esc(me().email) + '</p>' +
      '</div>' : '') + '</div>';
  }
  /* sidebar: a floating panel that folds into an icon rail (state kept in S.sbc); the open page becomes a tab
     joined to the light quick-action rail; settings pages sit in one group that opens like a drawer */
  function shell(r, html) {
    var newLeads = site().leads.filter(function (l) { return l.status === 'nou'; }).length + (kinds(site()).indexOf('comenzi') > -1 ? orders(site()).filter(function (o) { return o.status === 'noua'; }).length : 0);
    var more = ROUTES.filter(function (x) { return x[3]; }), inMore = more.some(function (x) { return x[0] === r; });
    if (S.sbg === undefined) S.sbg = inMore;
    var grpOpen = S.sbg || inMore, col = !!S.sbc;
    var link = function (x, sub) {
      var full = x[0] === 'site' ? 'Site' : x[1];
      return '<a href="#/' + x[0] + '"' + (x[3] ? ' class="more' + (sub ? ' sub' : '') + '"' : '') + (x[0] === r ? ' aria-current="page"' : '') + ' data-nm="' + esc(x[1].toLowerCase()) + '" title="' + esc(x[1]) + '">' +
        '<span class="ib">' + (x[0] === 'acasa' ? '<svg class="wv-s" viewBox="0 0 60 60" aria-hidden="true"><defs><linearGradient id="wvg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A5E"/><stop offset=".45" stop-color="#E0662C"/><stop offset="1" stop-color="#9E3E14"/></linearGradient></defs><g class="wv-lv"><g class="wv-b"><path d="M0 30 C10 26 20 26 30 30 S50 34 60 30 S80 26 90 30 S110 34 120 30 V80 H0Z" fill="#FFB27E" opacity=".45"/></g><g class="wv-f"><path d="M0 30 C10 26 20 26 30 30 S50 34 60 30 S80 26 90 30 S110 34 120 30 V80 H0Z" fill="url(#wvg)"/><path d="M0 30 C10 26 20 26 30 30 S50 34 60 30 S80 26 90 30 S110 34 120 30" fill="none" stroke="#FFD3B4" stroke-width="1.2" opacity=".8"/></g></g></svg>' : '') + ic(x[2]) + '</span><span class="lbl">' + (x[0] === 'site' ? 'Site' : x[1].split(' ')[0]) + '</span><span class="lbl-f">' + esc(full) + '</span>' +
        (x[0] === 'cereri' && newLeads ? '<span class="cnt">' + newLeads + '</span>' : '') + '</a>';
    };
    var nav = ROUTES.filter(function (x) { return !x[3] && x[0] !== 'ajutor'; }).map(function (x) { return link(x); }).join('') +
      '<div class="nv-g' + (grpOpen ? ' open' : '') + (inMore ? ' has' : '') + '"><button type="button" class="nv-gb" data-act="sbgrp" aria-expanded="' + grpOpen + '" title="Setări"><span class="ib">' + ic('gear') + '</span><span class="lbl-f">Setări</span><i>' + ic('chevd') + '</i></button>' +
      '<div class="nv-sub">' + more.map(function (x) { return link(x, 1); }).join('') + '</div></div>' +
      ROUTES.filter(function (x) { return x[0] === 'ajutor'; }).map(function (x) { return link(x); }).join('');
    var rail = '<button type="button" class="rb hot" data-act="newclient" title="Adaugă o firmă">' + ic('plus') + '</button>' +
      '<a class="rb" href="/s/' + encodeURIComponent(site().slug) + '" target="_blank" rel="noopener" title="Vezi site-ul publicat">' + ic('eye') + '</a>' +
      '<a class="rb" href="#/ajutor" title="Ajutor">' + ic('help') + '</a>';
    $('#app').innerHTML =
      '<div class="sh' + (col ? ' sbc' : '') + '"><aside class="sb sb2"><div class="sb2-p"><div class="sb2-main">' +
      '<div class="sb2-top">' + switcher() + '<button type="button" class="sb2-tg" data-act="sbtog" aria-label="' + (col ? 'Deschide meniul' : 'Strânge meniul') + '" aria-expanded="' + !col + '">' + ic('chevl') + '</button></div>' +
      '<label class="sb2-q"><span class="ib">' + ic('search') + '</span><input type="search" data-q placeholder="Caută…" aria-label="Caută în meniu" autocomplete="off"><kbd>⌘K</kbd></label>' +
      '<nav class="nv" aria-label="Meniu"><span class="nv-blob" aria-hidden="true"></span>' + nav + '</nav>' +
      '<div class="sb-ft"><span class="av">' + initials(me().name) + '</span><span class="sb-me">' + esc(me().name) + '<small>' + esc(me().label) + '</small></span><button type="button" data-act="logout" title="Ieși">' + ic('out') + '<span>Ieși</span></button></div></div>' +
      '<div class="sb2-rail">' + rail + '</div></div></aside>' +
      (S.rotOk ? '' : '<div class="rot" role="dialog" aria-modal="true" aria-labelledby="rot-h"><div class="rot-c"><div class="rot-ph" aria-hidden="true"><i></i></div><h2 id="rot-h">Întoarce telefonul</h2><p>Contul tău arată cel mai bine pe orizontală sau pe calculator.</p><button type="button" data-act="rotok">Continuă pe verticală</button></div></div>') +
      '<div><header class="mh"><a class="logo" href="#/acasa" aria-label="OHI">' + LOGO + '</a>' + switcher() + '</header>' +
      '<main class="mn" id="main">' + html + '</main></div></div>';
    sbWire();
  }
  /* search filters the menu; Enter opens the first match; Cmd/Ctrl+K jumps to it. In the folded rail, icons swell
     near the pointer like a dock. */
  function sbWire() {
    var q = $('.sb2 [data-q]'), links = $$('.sb2 .nv a');
    if (q) {
      q.addEventListener('input', function () {
        var v = q.value.trim().toLowerCase(), g = $('.sb2 .nv-g');
        links.forEach(function (a) { a.hidden = !!v && a.dataset.nm.indexOf(v) < 0; });
        if (g) { g.classList.toggle('q', !!v); g.hidden = !!v && !$$('.nv-sub a', g).some(function (a) { return !a.hidden; }); }
      });
      q.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { var f = links.filter(function (a) { return !a.hidden; })[0]; if (f) { location.hash = f.getAttribute('href'); } }
        if (e.key === 'Escape') { q.value = ''; q.dispatchEvent(new Event('input')); q.blur(); }
      });
      q.addEventListener('focus', function () { if (S.sbc) { S.sbc = false; save(); $('.sh').classList.remove('sbc'); } });
    }
    swim();
    var nv = $('.sb2 .nv'); if (!nv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var items = $$('.sb2 .nv > a .ib, .sb2 .nv-gb .ib');
    nv.addEventListener('pointermove', function (e) {
      if (!$('.sh.sbc')) return;
      items.forEach(function (b) { var r = b.getBoundingClientRect(), d = Math.abs(e.clientY - (r.top + r.height / 2)); b.style.setProperty('--z', (1 + .32 * Math.max(0, 1 - d / 84)).toFixed(3)); });
    });
    nv.addEventListener('pointerleave', function () { items.forEach(function (b) { b.style.setProperty('--z', 1); }); });
  }
  /* phone bar: a drop of water slides from the last tab to the new one, stretching on the way and splashing when it lands */
  var nvPrev = null;
  function swim() {
    var blob = $('.sb2 .nv-blob'), cur = $('.sb2 .nv a[aria-current=page]');
    if (!blob || !cur || !matchMedia('(max-width:760px)').matches) return;
    var nav = blob.parentNode, home = cur.getAttribute('href') === '#/acasa';
    blob.style.setProperty('--w', Math.min(cur.offsetWidth - 6, 74) + 'px'); blob.style.setProperty('--h', (cur.offsetHeight + 6) + 'px'); blob.style.setProperty('--t', (cur.offsetTop - 3) + 'px');
    var tx = cur.offsetLeft + cur.offsetWidth / 2, quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
    blob.classList.toggle('home', home);
    if (nvPrev === null || quiet || nvPrev === tx) {
      blob.style.transition = 'none'; blob.style.setProperty('--x', tx + 'px'); nvPrev = tx;
      /* measure again once layout and fonts have settled, still without animating */
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        var c2 = $('.sb2 .nv a[aria-current=page]'); if (!c2 || !blob.isConnected) return;
        blob.style.setProperty('--w', Math.min(c2.offsetWidth - 6, 74) + 'px'); blob.style.setProperty('--h', (c2.offsetHeight + 6) + 'px'); blob.style.setProperty('--t', (c2.offsetTop - 3) + 'px');
        nvPrev = c2.offsetLeft + c2.offsetWidth / 2; blob.style.setProperty('--x', nvPrev + 'px');
        requestAnimationFrame(function () { blob.style.transition = ''; });
      }); });
      return;
    }
    blob.style.setProperty('--x', nvPrev + 'px'); blob.style.setProperty('--d', (tx > nvPrev ? 1 : -1));
    void blob.offsetWidth;
    blob.classList.add('go'); blob.style.setProperty('--x', tx + 'px');
    setTimeout(function () { blob.classList.remove('go'); blob.classList.add('splash'); cur.classList.add('landed'); setTimeout(function () { blob.classList.remove('splash'); }, 700); }, 520);
    nvPrev = tx; nav.dataset.ok = 1;
  }
  addEventListener('resize', function () { nvPrev = null; swim(); });
  document.addEventListener('keydown', function (e) { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { var q = $('.sb2 [data-q]'); if (q && q.offsetParent) { e.preventDefault(); q.focus(); } } });

  /* ---------- pages ---------- */
  function pageHome() {
    var s = site(), K = kinds(s), O = orders(s), shop = K.indexOf('comenzi') > -1, offers = K.indexOf('oferte') > -1 || !shop;
    var nl = s.leads.filter(function (l) { return l.status === 'nou'; }), no = O.filter(function (o) { return o.status === 'noua'; });
    var h = new Date().getHours(), hello = h < 11 ? 'Bună dimineața' : h < 18 ? 'Bună ziua' : 'Bună seara';
    var today = new Date().toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
    var news = (offers ? nl.length : 0) + (shop ? no.length : 0);
    /* last 7 days, day by day */
    var days = [], D = 86400000, start = new Date(); start.setHours(0, 0, 0, 0);
    for (var i = 6; i >= 0; i--) days.push({ t: start.getTime() - i * D, n: 0 });
    var put = function (when) { var t = new Date(when).getTime(); for (var j = 0; j < 7; j++) if (t >= days[j].t && t < days[j].t + D) { days[j].n++; return; } };
    s.leads.forEach(function (l) { put(l.when); }); O.forEach(function (o) { put(o.when); });
    var week = days.reduce(function (a, d) { return a + d.n; }, 0), max = Math.max(1, Math.max.apply(null, days.map(function (d) { return d.n; })));
    var l7 = s.leads.filter(function (l) { return Date.now() - new Date(l.when) < 7 * D; }).length, o7 = O.filter(function (o) { return Date.now() - new Date(o.when) < 7 * D; }).length;
    var tile = function (label, val, sub, cls) { return '<div class="h2-t' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><b>' + val + '</b><small>' + sub + '</small></div>'; };
    var dn = ['D', 'L', 'Ma', 'Mi', 'J', 'V', 'S'];
    var chart = '<div class="h2-ch" role="img" aria-label="' + week + ' cereri și comenzi în ultimele 7 zile">' + days.map(function (d, k) {
      return '<div class="h2-bar' + (k === 6 ? ' now' : '') + '"><i style="height:' + Math.max(4, Math.round(d.n / max * 100)) + '%"></i><span>' + dn[new Date(d.t).getDay()] + '</span><em>' + d.n + '</em></div>'; }).join('') + '</div>';
    /* one-tap changes: everything a client usually wants to change */
    var Q = [
      ['go', 'site', 'texte', 'edit', 'Texte', 'Titluri și descrieri'], ['go', 'site', 'preturi', 'tag', 'Prețuri', 'Servicii și tarife'],
      ['go', 'site', 'program', 'clock', 'Program', 'Ore și zile libere'], ['go', 'site', 'contact', 'phone', 'Contact', 'Telefon și adresă'],
      ['go', 'site', 'galerie', 'photo', 'Poze', 'Galerie și poza principală'], ['href', '#/reguli', '', 'form', 'Reguli', 'Retur, livrare, plată'],
      ['href', '#/materiale', '', 'spark', 'Materiale', 'Logo, poze, date'], ['href', '#/functii', '', 'plug', 'Pluginuri', 'Programări, magazin'],
      ['href', '#/gazduire', '', 'globe', 'Domeniu', 'Adresa site-ului'], ['href', '#/echipa', '', 'users', 'Echipă', 'Cine are acces'],
      ['ext', '/s/' + encodeURIComponent(s.slug), '', 'eye', 'Vezi site-ul', 'Se deschide separat'], ['href', '#/ajutor', '', 'help', 'Cere ajutor', 'O schimbăm noi']];
    var quick = Q.map(function (q) {
      var inner = '<span class="h2-qi">' + ic(q[3]) + '</span><span class="h2-qt"><b>' + q[4] + '</b><small>' + q[5] + '</small></span>';
      return q[0] === 'go' ? '<button type="button" class="h2-q" data-go="' + q[1] + '" data-tab="' + q[2] + '">' + inner + '</button>'
        : '<a class="h2-q" href="' + q[1] + '"' + (q[0] === 'ext' ? ' target="_blank" rel="noopener"' : '') + '>' + inner + '</a>'; }).join('');
    var latest = s.leads.slice(0, 5).map(leadRow).join('') || '<p class="empty">Încă nu ai cereri. Când cineva completează un formular pe site, apare aici.</p>';
    var stTxt = s.status === 'live' ? 'Publicat' : s.status === 'preview' ? 'Previzualizare' : 'Nepublicat';
    return '<header class="h2-h"><div><p class="h2-d">' + esc(today.charAt(0).toUpperCase() + today.slice(1)) + '</p><h1>' + hello + ', ' + esc(me().name.split(' ')[0]) + '</h1></div>' +
        '<a class="h2-chip' + (news ? ' new' : '') + '" href="#/cereri"><i></i>' + (news ? news + ' ' + (news === 1 ? 'lucru nou' : 'lucruri noi') : 'Totul e la zi') + '</a></header>' +
      projectCard(s) +
      '<section class="h2-c h2-data" aria-label="Pe scurt"><div class="h2-ct"><h2>Ultimele 7 zile</h2><span class="h2-site"><i class="hm-dot ' + s.status + '"></i>' + esc(s.domain) + ' · ' + stTxt + '</span></div>' +
        '<div class="h2-tiles">' + tile('Vizitatori', '—', 'apar după ce site-ul e public', 'mute') +
          (offers ? tile('Cereri', l7, nl.length ? nl.length + ' noi de citit' : 'nimic nou de citit') : '') +
          (shop ? tile('Comenzi', o7, no.length ? no.length + ' noi' : 'nimic nou') : '') +
          tile('Total cereri', s.leads.length + O.length, s.leads.filter(function (l) { return l.status === 'client'; }).length + ' devenite clienți') + '</div>' + chart + '</section>' +
      '<div class="h2-cols"><section class="h2-c"><div class="h2-ct"><h2>Ultimele cereri</h2><a href="#/cereri">Vezi toate</a></div><div class="ll">' + latest + '</div></section>' +
        '<section class="h2-c"><div class="h2-ct"><h2>Schimbă singur</h2><span class="h2-hint">un clic și ești acolo</span></div><div class="h2-qg">' + quick + '</div></section></div>';
  }
  function leadRow(l) {
    return '<button type="button" class="lr" data-lead="' + l.id + '"><span class="lr-top"><span class="st ' + l.status + '">' + STATUS[l.status] + '</span><b>' + esc(l.name) + '</b></span><small>' + when(l.when) + '</small><p>' + esc(l.what) + '</p></button>';
  }
  /* Cereri: one list for quote requests and orders, filtered by type, status and period */
  var LF = { type: 'toate', st: 'toate', per: 'oricand', from: '', to: '' };
  var PERIODS = [['oricand', 'Oricând'], ['azi', 'Azi'], ['7', 'Ultimele 7 zile'], ['30', 'Ultimele 30 de zile'], ['luna', 'Luna aceasta'], ['interval', 'Alege intervalul']];
  function inPeriod(when) {
    var t = new Date(when).getTime(), now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    switch (LF.per) {
      case 'azi': return t >= d0;
      case '7': return t >= d0 - 6 * 864e5;
      case '30': return t >= d0 - 29 * 864e5;
      case 'luna': return t >= new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      case 'interval': var a = LF.from ? new Date(LF.from + 'T00:00:00').getTime() : -Infinity, b = LF.to ? new Date(LF.to + 'T23:59:59').getTime() : Infinity; return t >= a && t <= b;
      default: return true;
    }
  }
  function pageLeads() {
    var s = site(), K = kinds(s), O = orders(s), hasQ = K.indexOf('oferte') > -1, hasO = K.indexOf('comenzi') > -1;
    if (LF.type === 'oferte' && !hasQ || LF.type === 'comenzi' && !hasO) LF.type = 'toate';
    var types = [['toate', 'Toate']].concat(hasQ ? [['oferte', 'Cereri de ofertă']] : []).concat(hasO ? [['comenzi', 'Comenzi']] : []);
    var stOpts = LF.type === 'oferte' ? [['toate', 'Toate stările']].concat(Object.keys(STATUS).map(function (k) { return [k, STATUS[k]]; }))
      : LF.type === 'comenzi' ? [['toate', 'Toate stările']].concat(Object.keys(OSTATUS).map(function (k) { return [k, OSTATUS[k]]; }))
      : [['toate', 'Toate stările'], ['noi', 'Doar cele noi']];
    if (!stOpts.some(function (o) { return o[0] === LF.st; })) LF.st = 'toate';
    var rows = [];
    if (hasQ && LF.type !== 'comenzi') s.leads.forEach(function (l) { rows.push({ k: 'q', when: l.when, st: l.status, isNew: l.status === 'nou', html: leadRow(l) }); });
    if (hasO && LF.type !== 'oferte') O.forEach(function (o) { rows.push({ k: 'o', when: o.when, st: o.status, isNew: o.status === 'noua', html: orderRow(o) }); });
    rows = rows.filter(function (r) { return inPeriod(r.when) && (LF.st === 'toate' || (LF.st === 'noi' ? r.isNew : r.st === LF.st)); })
      .sort(function (a, b) { return new Date(b.when) - new Date(a.when); });
    var nNew = (hasQ ? s.leads.filter(function (l) { return l.status === 'nou'; }).length : 0) + (hasO ? O.filter(function (o) { return o.status === 'noua'; }).length : 0);
    var sel = function (key, label, opts, val) { return '<label class="lf-s"><span>' + label + '</span><select class="in" data-lf="' + key + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; };
    var any = LF.type !== 'toate' || LF.st !== 'toate' || LF.per !== 'oricand';
    var sub = hasQ && hasO ? 'Cererile de ofertă și comenzile de pe site, într-un singur loc.' : hasO ? 'Ce cumpără clienții de pe site, de la plată până la livrare.' : 'Ce îți cer clienții prin formularele de pe site: oferte, programări, întrebări.';
    return '<header class="h2-h"><div><p class="h2-d">' + esc(sub) + '</p><h1>Cereri</h1></div>' +
        '<span class="h2-chip' + (nNew ? ' new' : '') + '"><i></i>' + (nNew ? nNew + ' ' + (nNew === 1 ? 'nouă de citit' : 'noi de citit') : 'Nimic nou de citit') + '</span></header>' +
      '<section class="h2-c lf"><div class="lf-row">' + sel('type', 'Tip', types, LF.type) + sel('st', 'Stare', stOpts, LF.st) + sel('per', 'Perioadă', PERIODS, LF.per) + '</div>' +
        (LF.per === 'interval' ? '<div class="lf-row lf-d"><label class="lf-s"><span>De la</span><input class="in" type="date" data-lf="from" value="' + esc(LF.from) + '"></label><label class="lf-s"><span>Până la</span><input class="in" type="date" data-lf="to" value="' + esc(LF.to) + '"></label></div>' : '') + '</section>' +
      '<section class="h2-c"><div class="h2-ct"><h2>' + rows.length + ' ' + (rows.length === 1 ? 'rezultat' : 'rezultate') + '</h2>' + (any ? '<button type="button" class="lk" data-act="lfreset">Arată tot</button>' : '') + '</div>' +
        '<div class="ll">' + (rows.map(function (r) { return r.html; }).join('') || '<p class="empty">' + (s.leads.length || O.length ? 'Nimic pentru filtrele alese.' : 'Încă nu ai cereri. Când cineva completează un formular sau cumpără de pe site, apare aici.') + '</p>') + '</div></section>';
  }
  function orderRow(o) {
    return '<button type="button" class="lr" data-order="' + o.id + '"><span class="lr-top"><span class="st o-' + o.status + '">' + OSTATUS[o.status] + '</span><b>' + esc(o.name) + '</b><span class="lr-k">Comandă</span></span><small>' + when(o.when) + '</small>' +
      '<p>' + esc(o.items.map(function (i) { return (i[1] > 1 ? i[1] + ' × ' : '') + i[0]; }).join(', ')) + ' · <b>' + lei(total(o)) + '</b></p></button>';
  }
  function openOrder(id) {
    var o = orders(site()).filter(function (x) { return x.id === id; })[0]; if (!o) return;
    var bg = document.createElement('div'); bg.className = 'dw-bg';
    var d = document.createElement('aside'); d.className = 'dw'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Comanda ' + o.id);
    d.innerHTML = '<div class="dw-h"><div><small style="color:var(--mute)">Comanda nr. ' + esc(o.no) + ' · ' + when(o.when) + '</small><h2>' + esc(o.name) + '</h2></div><button class="x" type="button" aria-label="Închide">×</button></div>' +
      '<table class="tbl" style="margin:0 0 16px"><tbody>' + o.items.map(function (i) { return '<tr><td>' + esc(i[0]) + '</td><td style="text-align:right;white-space:nowrap">' + i[1] + ' × ' + lei(i[2]) + '</td></tr>'; }).join('') +
      '<tr><td><b>Total</b></td><td style="text-align:right"><b>' + lei(total(o)) + '</b></td></tr></tbody></table>' +
      '<dl class="dl">' + (o.phone ? '<dt>Telefon</dt><dd>' + esc(o.phone) + '</dd>' : '') + (o.email ? '<dt>E-mail</dt><dd>' + esc(o.email) + '</dd>' : '') + '<dt>Plată</dt><dd>' + esc(o.pay) + '</dd><dt>Livrare</dt><dd>' + esc(o.ship) + '</dd>' + (o.address ? '<dt>Adresă</dt><dd>' + esc(o.address) + '</dd>' : '') + '</dl>' +
      '<div class="tb-a" style="margin:0 0 20px">' + (o.phone ? '<a class="bt bt-p" href="tel:' + esc(o.phone.replace(/\s/g, '')) + '">' + ic('phone') + 'Sună</a>' : '') + (o.email ? '<a class="bt bt-s" href="mailto:' + esc(o.email) + '">E-mail</a>' : '') + '</div>' +
      '<p style="font-size:13px;font-weight:600;margin:0 0 8px">Stare</p><div class="seg" role="group">' + Object.keys(OSTATUS).map(function (k) {
        return '<button type="button" data-ost="' + k + '" aria-pressed="' + (o.status === k) + '">' + OSTATUS[k] + '</button>'; }).join('') + '</div>';
    var close = function () { bg.remove(); d.remove(); document.removeEventListener('keydown', key); render(); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    bg.addEventListener('click', close); d.querySelector('.x').addEventListener('click', close); document.addEventListener('keydown', key);
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-ost]'); if (!b || !can('editor')) return; var old = o.status; o.status = b.dataset.ost; $$('[data-ost]', d).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      SB.update('orders', 'id=eq.' + o.id, { status: OST_DB[o.status] }).then(function () { toast('Comanda: ' + OSTATUS[o.status]); }, function (er) { o.status = old; $$('[data-ost]', d).forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.ost === old); }); fail(er); }); });
    document.body.appendChild(bg); document.body.appendChild(d); d.querySelector('.x').focus();
  }
  function openLead(id) {
    var s = site(), l = s.leads.filter(function (x) { return x.id === id; })[0]; if (!l) return;
    var digits = l.phone.replace(/\D/g, ''), wa = digits ? 'https://wa.me/' + (digits.indexOf('40') === 0 ? digits : '4' + digits) : '';
    var bg = document.createElement('div'); bg.className = 'dw-bg';
    var d = document.createElement('aside'); d.className = 'dw'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Cererea ' + l.id);
    d.innerHTML = '<div class="dw-h"><div><small style="color:var(--mute)">' + esc(l.source) + '</small><h2>' + esc(l.name) + '</h2></div><button class="x" type="button" aria-label="Închide">×</button></div>' +
      '<p style="margin:0 0 18px;font-size:16px">' + esc(l.what) + '</p>' +
      '<dl class="dl">' + (l.phone ? '<dt>Telefon</dt><dd>' + esc(l.phone) + '</dd>' : '') + (l.email ? '<dt>E-mail</dt><dd>' + esc(l.email) + '</dd>' : '') + '<dt>Primită</dt><dd>' + when(l.when) + '</dd></dl>' +
      '<div class="tb-a" style="margin:0 0 20px">' + (l.phone ? '<a class="bt bt-p" href="tel:' + esc(l.phone.replace(/\s/g, '')) + '">' + ic('phone') + 'Sună</a>' : '') + (wa ? '<a class="bt bt-s" href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') + (l.email ? '<a class="bt bt-s" href="mailto:' + esc(l.email) + '">E-mail</a>' : '') + '</div>' +
      '<p style="font-size:13px;font-weight:600;margin:0 0 8px">Stare</p><div class="seg" role="group">' + Object.keys(STATUS).map(function (k) {
        return '<button type="button" data-st="' + k + '" aria-pressed="' + (l.status === k) + '">' + STATUS[k] + '</button>'; }).join('') + '</div>' +
      '<label class="fl"><span>Notițe <small>(le vede doar echipa ta)</small></span><textarea class="in" id="ln" maxlength="4000" placeholder="ex. A cerut programare vineri la 17:00"' + (can('editor') ? '' : ' disabled') + '>' + esc(l.note) + '</textarea></label>' +
      (can('admin') ? '<button class="bt bt-g lk-del" type="button" data-del>Șterge cererea (la cererea clientului)</button>' : '');
    var close = function () { bg.remove(); d.remove(); document.removeEventListener('keydown', key); render(); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    bg.addEventListener('click', close); d.querySelector('.x').addEventListener('click', close); document.addEventListener('keydown', key);
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-del]')) { confirmBox('Ștergi definitiv cererea de la ' + l.name + '?', 'Folosește asta când clientul îți cere să-i ștergi datele. Nu se poate anula.', 'Șterge', function () { SB.remove('leads', 'id=eq.' + l.id).then(function () { s.leads = s.leads.filter(function (x) { return x !== l; }); close(); toast('Cererea a fost ștearsă.'); }, fail); }); return; }
      var b = e.target.closest('[data-st]'); if (!b || !can('editor')) return; var old = l.status; l.status = b.dataset.st;
      $$('[data-st]', d).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      SB.update('leads', 'id=eq.' + l.id, { status: LST_DB[l.status] }).then(function () { toast('Stare: ' + STATUS[l.status]); }, function (er) { l.status = old; $$('[data-st]', d).forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.st === old); }); fail(er); });
    });
    var nt; d.querySelector('#ln').addEventListener('input', function (e) { l.note = e.target.value; clearTimeout(nt); nt = setTimeout(function () { SB.update('leads', 'id=eq.' + l.id, { note: l.note }).then(function () { toast('Notița a fost salvată.'); }, fail); }, 900); });
    document.body.appendChild(bg); document.body.appendChild(d); d.querySelector('.x').focus();
  }

  /* ---------- Site-ul meu: a guided editor for people who build the site themselves ---------- */
  var scOpen = false;
  var SITE_TABS = [['inceput', 'Început'], ['oferta', ''], ['galerie', 'Poze'], ['contact', 'Contact'], ['sectiuni', 'Secțiuni'], ['aspect', 'Culori și fonturi']];
  var TAB_ALIAS = { texte: 'inceput', preturi: 'oferta', program: 'contact' };
  var DEFAULTS = { title: 'Titlul care spune ce faci', phone: '07xx xxx xxx', address: 'Strada, număr, oraș' };
  var siteModel = function (s) { s = s || site(); return draft && draft.id === s.id ? draft.m : modelOf(s); };
  var ensureDraft = function () { var s = site(); if (!draft || draft.id !== s.id) draft = { id: s.id, m: modelOf(s) }; return draft.m; };
  var isDirty = function () { var s = site(); return !!(draft && draft.id === s.id && JSON.stringify(draft.m) !== JSON.stringify(modelOf(s))); };
  var blk = function (m, type) { return m.blocks.filter(function (b) { return b.type === type; })[0]; };
  var blkById = function (m, id) { return m.blocks.filter(function (b) { return b.id === id; })[0]; };
  var realRows = function (rows, bad) { return (rows || []).filter(function (r) { var n = Array.isArray(r) ? r[0] : r.t; return n && String(n).trim() && bad.indexOf(String(n).trim()) < 0; }); };
  /* what still needs doing before the site looks finished */
  function siteChecks(s, m) {
    var K = kinds(s), h = blk(m, 'hero'), pr = blk(m, 'prices'), pd = blk(m, 'products'), g = blk(m, 'gallery'), ho = blk(m, 'hours');
    var C = [];
    C.push(['Titlul principal', 'Spune într-o frază ce faci', 'inceput', !!(h && h.d.title && h.d.title.trim().length > 3 && h.d.title !== DEFAULTS.title)]);
    C.push(['Poza principală', 'Prima imagine pe care o vede clientul', 'inceput', !!(h && h.d.img)]);
    if (K.indexOf('oferte') > -1) C.push(['Prețuri', 'Cel puțin un serviciu cu preț', 'oferta', !!(pr && !pr.hidden && realRows(pr.d.items, ['Serviciu', 'Alt serviciu']).length)]);
    if (K.indexOf('comenzi') > -1) C.push(['Produse', 'Cel puțin un produs cu preț și poză', 'oferta', !!(pd && !pd.hidden && (pd.d.items || []).some(function (p) { return p.t && p.t !== 'Produsul tău' && p.t !== 'Alt produs' && p.p && p.img; }))]);
    C.push(['Poze cu munca ta', 'Cel puțin 3 poze în galerie', 'galerie', !!(g && !g.hidden && (g.d.imgs || []).length >= 3)]);
    C.push(['Telefon', 'Numărul la care te sună clienții', 'contact', !!(ho && /\d{6,}/.test(String(ho.d.phone || '').replace(/\D/g, '')))]);
    C.push(['Adresă', 'Unde te găsesc clienții', 'contact', !!(ho && ho.d.address && ho.d.address !== DEFAULTS.address && ho.d.address.trim().length > 4)]);
    C.push(['Program', 'Zilele și orele în care lucrezi', 'contact', !!(ho && realRows(ho.d.hours, []).length)]);
    C.push(['Publicat', 'Noi îl punem online după ce verificăm', 'publish', !!s.publishedAt]);
    return C;
  }
  function checksHtml(s, m) {
    var C = siteChecks(s, m), done = C.filter(function (c) { return c[3]; }).length, next = C.filter(function (c) { return !c[3]; })[0];
    return '<div class="h2-ct"><h2>' + (done === C.length ? 'Site-ul e complet' : 'Ce mai lipsește') + '</h2><span class="h2-hint">' + done + ' din ' + C.length + ' gata</span></div>' +
      '<span class="pj-bar sc-bar"><i style="width:' + Math.round(done / C.length * 100) + '%"></i></span>' +
      '<ul class="sc">' + C.filter(function (c) { return scOpen || !c[3]; }).filter(function (c, i) { return scOpen || i < 3; }).map(function (c) {
        return '<li class="' + (c[3] ? 'ok' : '') + (next === c ? ' nx' : '') + '"><button type="button" ' + (c[2] === 'publish' ? 'data-act="publish"' : 'data-tab2="' + c[2] + '"') + '><i aria-hidden="true">' + (c[3] ? '✓' : '') + '</i><span><b>' + c[0] + '</b><small>' + c[1] + '</small></span><em>' + (c[3] ? 'Gata' : c[2] === 'publish' ? 'Cere publicarea' : 'Completează') + '</em></button></li>'; }).join('') + '</ul>' +
      (scOpen ? '<button type="button" class="sc-more" data-act="scmore">Arată doar ce lipsește</button>' : C.length > 3 || done ? '<button type="button" class="sc-more" data-act="scmore">Vezi toată lista (' + C.length + ')' + (done ? ', ' + done + ' gata' : '') + '</button>' : '');
  }
  var fl = function (label, inner, hint) { return '<label class="fl"><span>' + label + '</span>' + inner + (hint ? '<small class="fl-h">' + hint + '</small>' : '') + '</label>'; };
  var inp = function (b, k, ph, extra) { return '<input class="in" data-bf="' + b.id + '|' + k + '" value="' + esc(b.d[k] || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (extra || '') + '>'; };
  var imgPick = function (b, k, label) {
    var v = b.d[k];
    return '<div class="fl"><span>' + label + '</span>' + (v ? '<div class="si-img"><img src="' + esc(v) + '" alt=""><div><label class="bt bt-s si-up"><input type="file" accept="image/*" data-bimg="' + b.id + '|' + k + '">Schimbă poza</label><button type="button" class="bt bt-g" data-brmimg="' + b.id + '|' + k + '">Scoate</button></div></div>'
      : '<label class="si-drop"><input type="file" accept="image/*" data-bimg="' + b.id + '|' + k + '">' + ic('photo') + '<b>Încarcă o poză</b><small>JPG sau PNG, din telefon sau calculator</small></label>') + '</div>';
  };
  var addBlockBtn = function (type, label, why) { return '<div class="si-empty"><p>' + why + '</p><button type="button" class="bt bt-p" data-baddtype="' + type + '">' + label + '</button></div>'; };
  function sitePanel(s, m, t) {
    var K = kinds(s), h = blk(m, 'hero'), pr = blk(m, 'prices'), pd = blk(m, 'products'), g = blk(m, 'gallery'), ho = blk(m, 'hours'), L = window.OHIModel.LIB;
    if (t === 'inceput') return !h ? addBlockBtn('hero', 'Adaugă începutul', 'Site-ul nu are o secțiune de început.') :
      '<p class="si-lead">Primul lucru pe care îl vede un client când îți deschide site-ul.</p>' +
      fl('Titlul mare', inp(h, 'title', 'Ex.: Tunsori și vopsit în Reghin, fără așteptare', ' maxlength="90"'), 'O frază: ce faci și unde.') +
      fl('Textul de sub titlu', '<textarea class="in" rows="3" maxlength="220" data-bf="' + h.id + '|text">' + esc(h.d.text || '') + '</textarea>', 'De ce să te aleagă pe tine.') +
      '<div class="si-2">' + fl('Butonul principal', inp(h, 'btn', 'Ex.: Cere ofertă', ' maxlength="30"')) + fl('Al doilea buton', inp(h, 'btn2', 'Lasă gol ca să nu apară', ' maxlength="30"')) + '</div>' +
      imgPick(h, 'img', 'Poza principală');
    if (t === 'oferta') {
      var out = '';
      var both = K.length > 1;
      if (K.indexOf('oferte') > -1) out += (both ? '<h3 class="si-h">Prețuri</h3>' : '') + (!pr ? addBlockBtn('prices', 'Adaugă lista de prețuri', 'Clienții vor să știe cât costă înainte să te sune.') :
        (pr.hidden ? '<p class="si-warn">Secțiunea e ascunsă pe site. <button type="button" class="lnk" data-bhide="' + pr.id + '">Arat-o</button></p>' : '') +
        fl('Titlul secțiunii', inp(pr, 'title', 'Prețuri')) +
        '<div class="rows">' + (pr.d.items || []).map(function (r, i) {
          return '<div class="row2"><input class="in" data-br="' + pr.id + '|items|' + i + '|0" value="' + esc(r[0]) + '" placeholder="Serviciu" aria-label="Serviciu"><input class="in" data-br="' + pr.id + '|items|' + i + '|1" value="' + esc(r[1]) + '" placeholder="Ex.: 80 lei" aria-label="Preț"><button type="button" class="rm" data-brm="' + pr.id + '|items|' + i + '" aria-label="Șterge rândul">×</button></div>'; }).join('') + '</div>' +
        '<button type="button" class="bt bt-s" data-badd="' + pr.id + '|items|pair">+ Adaugă serviciu</button>');
      if (K.indexOf('comenzi') > -1) out += (both ? '<h3 class="si-h">Produse</h3>' : '') + (!pd ? addBlockBtn('products', 'Adaugă produsele', 'Arată ce vinzi, cu poză și preț, ca lumea să poată comanda.') :
        (pd.hidden ? '<p class="si-warn">Secțiunea e ascunsă pe site. <button type="button" class="lnk" data-bhide="' + pd.id + '">Arat-o</button></p>' : '') +
        '<div class="si-prods">' + (pd.d.items || []).map(function (p, i) {
          return '<div class="si-prod"><label class="si-pimg">' + (p.img ? '<img src="' + esc(p.img) + '" alt="">' : ic('photo') + '<small>Poză</small>') + '<input type="file" accept="image/*" data-bimg="' + pd.id + '|items.' + i + '.img" aria-label="Poza produsului"></label>' +
            '<div class="si-pf"><input class="in" data-br="' + pd.id + '|items|' + i + '|t" value="' + esc(p.t) + '" placeholder="Numele produsului" aria-label="Numele produsului">' +
            '<input class="in" data-br="' + pd.id + '|items|' + i + '|p" value="' + esc(p.p) + '" placeholder="Preț, ex.: 120 lei" aria-label="Preț">' +
            '<input class="in" data-br="' + pd.id + '|items|' + i + '|x" value="' + esc(p.x) + '" placeholder="O frază despre produs" aria-label="Descriere"></div>' +
            '<button type="button" class="rm" data-brm="' + pd.id + '|items|' + i + '" aria-label="Șterge produsul">×</button></div>'; }).join('') + '</div>' +
        '<button type="button" class="bt bt-s" data-badd="' + pd.id + '|items|prod">+ Adaugă produs</button>');
      return out;
    }
    if (t === 'galerie') return !g ? addBlockBtn('gallery', 'Adaugă galeria', 'Pozele cu munca ta conving mai mult decât orice text.') :
      (g.hidden ? '<p class="si-warn">Galeria e ascunsă pe site. <button type="button" class="lnk" data-bhide="' + g.id + '">Arat-o</button></p>' : '') +
      '<p class="si-lead">Poze reale cu munca ta, locul tău sau produsele tale. Cel puțin 3, cel mult 12.</p>' +
      fl('Titlul galeriei', inp(g, 'title', 'Ex.: Lucrări recente')) +
      '<div class="si-gal">' + (g.d.imgs || []).map(function (src, i) { return '<div class="si-g"><img src="' + esc(src) + '" alt=""><button type="button" data-brmg="' + g.id + '|imgs|' + i + '" aria-label="Scoate poza">×</button></div>'; }).join('') +
        ((g.d.imgs || []).length < 12 ? '<label class="si-g si-add"><input type="file" accept="image/*" multiple data-bimgs="' + g.id + '|imgs">' + ic('photo') + '<small>Adaugă poze</small></label>' : '') + '</div>';
    if (t === 'contact') return !ho ? addBlockBtn('hours', 'Adaugă programul și contactul', 'Clienții trebuie să știe când și unde te găsesc.') :
      '<div class="si-2">' + fl('Telefon', '<input class="in" inputmode="tel" data-bf="' + ho.id + '|phone" value="' + esc(ho.d.phone === DEFAULTS.phone ? '' : ho.d.phone || '') + '" placeholder="07xx xxx xxx">') +
        fl('Adresă', '<input class="in" data-bf="' + ho.id + '|address" value="' + esc(ho.d.address === DEFAULTS.address ? '' : ho.d.address || '') + '" placeholder="Strada, număr, oraș">') + '</div>' +
      '<label class="si-chk"><input type="checkbox" data-bchk="' + ho.id + '|map"' + (ho.d.map ? ' checked' : '') + '><span>Arată harta lângă adresă</span></label>' +
      '<h3 class="si-h">Program</h3><div class="rows">' + (ho.d.hours || []).map(function (r, i) {
        return '<div class="row2"><input class="in" data-br="' + ho.id + '|hours|' + i + '|0" value="' + esc(r[0]) + '" placeholder="Ex.: Luni – Vineri" aria-label="Zile"><input class="in" data-br="' + ho.id + '|hours|' + i + '|1" value="' + esc(r[1]) + '" placeholder="09:00 – 18:00 sau Închis" aria-label="Ore"><button type="button" class="rm" data-brm="' + ho.id + '|hours|' + i + '" aria-label="Șterge rândul">×</button></div>'; }).join('') + '</div>' +
      '<button type="button" class="bt bt-s" data-badd="' + ho.id + '|hours|pair">+ Adaugă zile</button>';
    if (t === 'sectiuni') {
      var list = m.blocks.filter(function (b) { return b.type !== 'nav' && b.type !== 'footer'; });
      return '<p class="si-lead">Ordinea de pe pagina principală. Ascunde ce nu folosești; nu se șterge nimic.</p><ul class="si-secs">' + list.map(function (b, i) {
        var nm = (L[b.type] || {}).name || b.type, sub = b.d.title || b.d.navLabel || '';
        return '<li class="' + (b.hidden ? 'off' : '') + '"><span class="si-sn"><b>' + esc(nm) + '</b>' + (sub && sub !== nm ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
          '<button type="button" class="si-mv" data-bmove="' + b.id + '|-1" aria-label="Mută mai sus"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" class="si-mv" data-bmove="' + b.id + '|1" aria-label="Mută mai jos"' + (i === list.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button type="button" class="si-tg" role="switch" aria-checked="' + !b.hidden + '" data-bhide="' + b.id + '" aria-label="' + esc((b.hidden ? 'Arată ' : 'Ascunde ') + nm) + '"><i></i></button></li>'; }).join('') + '</ul>' +
        '<p class="mini-t">Secțiuni noi, pagini separate și stiluri avansate: în <a href="/app/builder.html?site=' + encodeURIComponent(s.id) + '">editorul vizual</a>.</p>';
    }
    if (t === 'aspect') {
      var P = window.OHIModel.PALETTES, F = window.OHIModel.FONT_PAIRS, cur = m.brand.palette, cf = m.brand.fontPair;
      return '<h3 class="si-h" style="margin-top:0">Culori</h3><div class="si-pals" role="radiogroup" aria-label="Culori">' + P.map(function (p) {
          var c = p.colors; return '<button type="button" role="radio" aria-checked="' + (cur === p.id) + '" data-pal="' + p.id + '"><span class="si-sw"><i style="background:' + c.bg + '"></i><i style="background:' + c.surface + '"></i><i style="background:' + c.accent + '"></i><i style="background:' + c.ink + '"></i></span>' + esc(p.name) + '</button>'; }).join('') + '</div>' +
        '<h3 class="si-h">Fonturi</h3><div class="si-pals" role="radiogroup" aria-label="Fonturi">' + F.map(function (f) {
          return '<button type="button" role="radio" aria-checked="' + (cf === f.id) + '" data-fonts="' + f.id + '"><span class="si-fa">Aa</span>' + esc(f.name) + '</button>'; }).join('') + '</div>' +
        '<p class="mini-t">Vezi rezultatul în previzualizare. Nimic nu apare pe site până nu îl publicăm noi.</p>';
    }
    return '';
  }
  function saveBarHtml(dirty) {
    return dirty ? '<span>Ai modificări nesalvate</span><button class="bt bt-g" type="button" data-act="discard">Renunță</button><button class="bt bt-s" type="button" data-act="savedraft">Salvează</button><button class="bt bt-p" type="button" data-act="publish">Cere publicarea</button>' : '';
  }
  /* Ultra: the site is coded by OHI, so there is no editor here; the client sees it and asks for changes */
  var CR = 'Modificare site: ';
  var TK_ST = { open: ['Trimisă', 'progress'], waiting: ['Așteptăm răspunsul tău', 'edit'], closed: ['Gata', 'live'] };
  function pageSiteUltra(s) {
    var st = STAGES.filter(function (x) { return x[0] === s.stage; })[0] || STAGES[0], live = s.stage === 'live';
    var host = s.custom ? s.custom.replace(/^https:\/\//, '').replace(/\/$/, '') : '';
    var tk = lazy('tk:' + s.org, function () { return SB.select('tickets', 'select=id,subject,status,created_at&org_id=eq.' + s.org + '&order=created_at.desc&limit=50'); });
    var mine = Array.isArray(tk) ? tk.filter(function (t) { return t.subject.indexOf(CR) === 0; }) : tk;
    return '<header class="h2-h"><div><p class="h2-d">Site-ul tău · plan Ultra</p><h1>' + esc(s.name) + '</h1></div></header>' +
      '<section class="h2-c si-st"><div class="si-st-l"><i class="hm-dot ' + (live ? 'live' : 'progress') + '"></i><div><b>' + (live ? 'Site-ul e live' : 'În lucru') + '</b><small>' + (live ? 'Îl construim și îl întreținem noi, pe măsură.' : 'Etapa acum: ' + esc(st[1]) + (s.due ? ' · gata estimat ' + esc(new Date(s.due).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' })) : '')) + '</small></div></div>' +
        (host ? '<div class="si-url"><span>' + esc(host) + '</span><button type="button" class="bt bt-g" data-act="copycustom">Copiază linkul</button></div><div class="si-st-a"><a class="bt bt-p" href="' + esc(s.custom) + '" target="_blank" rel="noopener">' + ic('eye') + 'Deschide site-ul</a></div>'
          : '<p class="si-note">Adresa site-ului apare aici când îl punem online.</p>') + '</section>' +
      '<section class="h2-c"><div class="h2-ct"><h2>Cere o modificare</h2></div>' +
        '<p class="si-lead">Scrie ce vrei schimbat: un text, un preț, o poză, o pagină nouă. Ne ocupăm noi și îți spunem când e gata.</p>' +
        '<form id="cmf" class="cmf"><label class="fl"><span>Ce să schimbăm?</span><textarea class="in" name="t" rows="4" maxlength="3000" required placeholder="Ex.: Pe pagina Contact, schimbați programul de sâmbătă în 10:00 – 14:00."></textarea></label>' +
        '<label class="si-drop cmf-f"><input type="file" name="f" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" multiple>' + ic('photo') + '<b>Atașează poze sau PDF</b><small>Opțional, până la 10 MB fiecare</small></label><p class="cmf-n" aria-live="polite"></p>' +
        '<button class="bt bt-p" type="submit">Trimite cererea</button></form></section>' +
      '<section class="h2-c"><div class="h2-ct"><h2>Cererile tale</h2></div>' +
        (mine === undefined ? '<p class="mini-t">Se încarcă…</p>' : mine === null ? '<p class="mini-t">Nu am putut încărca cererile.</p>' : !mine.length ? '<p class="mini-t">Nicio cerere încă. Când trimiți una, o vezi aici cu stadiul ei.</p>' :
          '<ul class="cr">' + mine.map(function (t) { var x = TK_ST[t.status] || TK_ST.open; return '<li><span><b>' + esc(t.subject.slice(CR.length)) + '</b><small>' + esc(when(t.created_at)) + '</small></span><em class="cr-s ' + x[1] + '"><i class="hm-dot ' + x[1] + '"></i>' + x[0] + '</em></li>'; }).join('') + '</ul>') + '</section>';
  }
  function sendChange(f, btn) {
    var s = site(), v = f.t.value.trim(), fs = Array.prototype.slice.call(f.f.files || []);
    if (v.length < 5) { toast('Scrie pe scurt ce vrei schimbat.'); f.t.focus(); return; }
    var bad = fs.filter(function (x) { return x.size > 10485760 || MAT_TYPES.indexOf(x.type) < 0; });
    if (bad.length) { toast('Doar poze (JPG, PNG, WEBP, HEIC) sau PDF, de până la 10 MB.'); return; }
    if (fs.length > 10) { toast('Cel mult 10 fișiere odată.'); return; }
    btn.disabled = true; btn.textContent = fs.length ? 'Se încarcă fișierele…' : 'Se trimite…';
    var safe = function (n) { return n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').slice(-80) || 'fisier'; };
    var up = function (x) { var id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)), path = s.org + '/altele/' + id + '-' + safe(x.name);
      return SB.upload('materials', path, x).then(function () { return SB.insert('materials', { org_id: s.org, kind: 'altele', name: ('Modificare: ' + x.name).slice(0, 200), path: path, size: x.size }); }); };
    fs.reduce(function (p, x) { return p.then(function () { return up(x); }); }, Promise.resolve())
      .then(function () { return SB.insert('tickets', { org_id: s.org, site_id: s.id, subject: (CR + v.replace(/\s+/g, ' ')).slice(0, 200) }); })
      .then(function (tk) { return SB.insert('ticket_messages', { ticket_id: tk[0].id, body: v + (fs.length ? '\n\nFișiere atașate (în Materiale): ' + fs.map(function (x) { return x.name; }).join(', ') : '') }); })
      .then(function () { delete cache['tk:' + s.org]; delete cache['mat:' + s.org]; render(); toast('Am primit cererea. Îți spunem când e gata.'); },
        function (er) { btn.disabled = false; btn.textContent = 'Trimite cererea'; fail(er); });
  }
  function pageSite() {
    var s = site(); if (s.planKey === 'ultra') return pageSiteUltra(s);
    var m = siteModel(s), dirty = isDirty(), K = kinds(s), url = '/s/' + encodeURIComponent(s.slug);
    tab = TAB_ALIAS[tab] || tab; if (!SITE_TABS.some(function (x) { return x[0] === tab; })) tab = 'inceput';
    var offerName = K.indexOf('comenzi') > -1 ? (K.indexOf('oferte') > -1 ? 'Prețuri și produse' : 'Produse') : 'Prețuri';
    var st = dirty ? ['edit', 'Ai modificări nesalvate', 'Salvează-le, apoi cere publicarea când sunt gata.'] : s.publishedAt ? ['live', 'Publicat', 'Ultima dată: ' + when(s.publishedAt)] : ['progress', 'Nepublicat încă', 'Completează ce lipsește, apoi cere publicarea. Noi verificăm și îl punem online.'];
    if (!can('editor')) return '<header class="h2-h"><div><h1>Site-ul tău</h1><p class="h2-d">Ai acces doar pentru vizualizare. Cere unui administrator să-ți schimbe rolul ca să poți edita.</p></div><a class="bt bt-s" href="' + url + '" target="_blank" rel="noopener">' + ic('eye') + 'Vezi site-ul</a></header>';
    var weBuild = s.mode === 'ohi';
    return '<header class="h2-h"><div><p class="h2-d">Site-ul tău</p><h1>' + esc(s.name) + '</h1></div>' +
        '<a class="h2-chip" href="/app/builder.html?site=' + encodeURIComponent(s.id) + '">' + ic('edit') + 'Editor avansat <span class="beta">Beta</span></a></header>' +
      '<section class="h2-c si-st"><div class="si-st-l"><i class="hm-dot ' + st[0] + '"></i><div><b>' + st[1] + '</b><small>' + st[2] + '</small></div></div>' +
        '<div class="si-url"><span>' + esc(s.domain) + '</span>' + (s.publishedAt ? '<button type="button" class="bt bt-g" data-act="copyurl">Copiază linkul</button><a class="bt bt-g" href="' + url + '" target="_blank" rel="noopener">Deschide</a>' : '') + '</div>' +
        '<div class="si-st-a"><button type="button" class="bt bt-s si-pvb" data-act="preview">' + ic('eye') + 'Previzualizează</button><button type="button" class="bt bt-p" data-act="publish"' + (busy ? ' disabled' : '') + '>' + (s.publishedAt ? 'Cere publicarea modificărilor' : 'Cere publicarea') + '</button></div>' +
        (weBuild ? '<p class="si-note">Site-ul îl construim noi. Poți schimba oricând textele, prețurile și pozele de aici.</p>' : '') + '</section>' +
      '<div class="si-cols"><div class="si-main">' +
        '<section class="h2-c" id="sck">' + checksHtml(s, m) + '</section>' +
        '<section class="h2-c si-ed"><div class="si-tabs" role="tablist" aria-label="Ce schimbi">' + SITE_TABS.map(function (x) {
          return '<button type="button" role="tab" data-tab2="' + x[0] + '" aria-selected="' + (tab === x[0]) + '">' + (x[1] || offerName) + '</button>'; }).join('') + '</div>' +
          '<div id="edp" role="tabpanel">' + sitePanel(s, m, tab) + '</div></section>' +
      '</div><section class="pv si-pv" aria-label="Previzualizare"><div class="pv-bar"><b>Previzualizare</b><div class="pv-dev" role="group" aria-label="Dispozitiv"><button type="button" data-dev="desk" aria-pressed="' + (device === 'desk') + '">Calculator</button><button type="button" data-dev="mob" aria-pressed="' + (device === 'mob') + '">Telefon</button></div></div>' +
        '<div class="pv-fr' + (device === 'mob' ? ' mob' : '') + '"><iframe src="/app/render.html" title="Previzualizare site" data-pv="draft" loading="lazy"></iframe></div></section></div>' +
      '<div class="save si-save" id="sv"' + (dirty ? '' : ' hidden') + '>' + saveBarHtml(dirty) + '</div>';
  }
  function updateDraftUI() {
    var s = site(), dirty = isDirty(), sv = $('#sv'), ck = $('#sck');
    if (sv && sv.dataset.d !== String(dirty)) { sv.dataset.d = dirty; sv.hidden = !dirty; sv.innerHTML = saveBarHtml(dirty); }
    if (ck) ck.innerHTML = checksHtml(s, siteModel(s));
    $$('[data-pv="draft"]').forEach(function (f) { if (f.contentWindow && f.contentWindow.OHIRender) f.contentWindow.OHIRender.render(siteModel(s), {}); });
  }
  /* phone: the preview opens as a full-screen sheet */
  function previewSheet() {
    var s = site(), b = document.createElement('div'); b.className = 'pvs'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Previzualizare');
    b.innerHTML = '<div class="pvs-bar"><b>Previzualizare</b><span>' + esc(s.domain) + '</span><button type="button" class="bt bt-s" data-pvclose>Închide</button></div><iframe src="/app/render.html" title="Previzualizare site" data-pv="draft"></iframe>';
    document.body.appendChild(b); document.body.style.overflow = 'hidden';
    var f = b.querySelector('iframe'), go = function () { try { if (f.contentWindow.OHIRender) f.contentWindow.OHIRender.render(siteModel(), {}); } catch (e) {} };
    f.addEventListener('load', go);
    var close = function () { b.remove(); document.body.style.overflow = ''; removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') close(); };
    b.querySelector('[data-pvclose]').addEventListener('click', close); addEventListener('keydown', key); b.querySelector('[data-pvclose]').focus();
  }
  /* edits from the Site page go straight into the draft model */
  function siteEdit(t) {
    var m = ensureDraft(), p;
    if (t.dataset.bf) { p = t.dataset.bf.split('|'); var b = blkById(m, p[0]); if (b) b.d[p[1]] = t.value; return true; }
    if (t.dataset.br) { p = t.dataset.br.split('|'); var b2 = blkById(m, p[0]), row = b2 && b2.d[p[1]] && b2.d[p[1]][+p[2]]; if (row) row[/^\d+$/.test(p[3]) ? +p[3] : p[3]] = t.value; return true; }
    return false;
  }
  function siteClick(t) {
    var m, p, b;
    if (t.dataset.badd) { m = ensureDraft(); p = t.dataset.badd.split('|'); b = blkById(m, p[0]); if (!b) return true; b.d[p[1]] = b.d[p[1]] || []; b.d[p[1]].push(p[2] === 'prod' ? { t: '', p: '', x: '', img: '' } : ['', '']); render();
      var ins = $$('[data-br^="' + p[0] + '|' + p[1] + '|' + (b.d[p[1]].length - 1) + '|"]'); if (ins[0]) ins[0].focus(); return true; }
    if (t.dataset.brm) { m = ensureDraft(); p = t.dataset.brm.split('|'); b = blkById(m, p[0]); if (b) b.d[p[1]].splice(+p[2], 1); render(); return true; }
    if (t.dataset.brmimg) { m = ensureDraft(); p = t.dataset.brmimg.split('|'); b = blkById(m, p[0]); if (b) b.d[p[1]] = ''; render(); return true; }
    if (t.dataset.brmg) { m = ensureDraft(); p = t.dataset.brmg.split('|'); b = blkById(m, p[0]); if (b) b.d[p[1]].splice(+p[2], 1); render(); return true; }
    if (t.dataset.bhide) { m = ensureDraft(); b = blkById(m, t.dataset.bhide); if (b) b.hidden = !b.hidden; render(); return true; }
    if (t.dataset.bmove) { m = ensureDraft(); p = t.dataset.bmove.split('|'); var i = m.blocks.findIndex(function (x) { return x.id === p[0]; }), j = i + (+p[1]);
      while (m.blocks[j] && (m.blocks[j].type === 'nav' || m.blocks[j].type === 'footer') && j > 0 && j < m.blocks.length - 1) j += +p[1];
      if (i < 0 || !m.blocks[j] || m.blocks[j].type === 'nav' || m.blocks[j].type === 'footer') return true;
      var x = m.blocks.splice(i, 1)[0]; m.blocks.splice(j, 0, x); render(); var mv = $('[data-bmove="' + p[0] + '|' + p[1] + '"]'); if (mv && !mv.disabled) mv.focus(); return true; }
    if (t.dataset.baddtype) { m = ensureDraft(); var ty = t.dataset.baddtype, OM = window.OHIModel;
      var nb = ty === 'products' ? OM.block('products', { items: [] }) : ty === 'prices' ? OM.block('prices', { items: [] }, { bg: 'surface' }) : ty === 'gallery' ? OM.block('gallery', {}, {}, 'masonry') : OM.block(ty, {});
      var at = m.blocks.findIndex(function (x) { return x.type === 'hours' || x.type === 'cta' || x.type === 'footer'; }); if (ty === 'hero') at = m.blocks[0] && m.blocks[0].type === 'nav' ? 1 : 0;
      m.blocks.splice(at < 0 ? m.blocks.length : at, 0, nb); window.OHIModel.normalize(m); render(); toast('Am adăugat secțiunea. Completeaz-o mai jos.'); return true; }
    if (t.dataset.pal || t.dataset.fonts) { m = ensureDraft(); var OM2 = window.OHIModel, keep = m.brand;
      var nbr = OM2.brand(keep.name, t.dataset.pal || keep.palette, t.dataset.fonts || keep.fontPair);
      if (t.dataset.pal) { keep.palette = nbr.palette; keep.colors = nbr.colors; } else { keep.fontPair = nbr.fontPair; keep.headFont = nbr.headFont; keep.bodyFont = nbr.bodyFont; }
      render(); return true; }
    return false;
  }
  /* photos are shrunk in the browser before they go into the site */
  function shrinkImg(file, max, cb) {
    if (!/^image\//.test(file.type)) { toast('Alege o poză (JPG sau PNG).'); return; }
    var r = new FileReader();
    r.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', .82)); };
      im.onerror = function () { toast('Poza nu a putut fi citită. Încearcă alta.'); }; im.src = r.result; };
    r.readAsDataURL(file);
  }
  function siteFile(t) {
    var m, p, b;
    if (t.dataset.bimg && t.files[0]) { p = t.dataset.bimg.split('|'); shrinkImg(t.files[0], 1400, function (u) { m = ensureDraft(); b = blkById(m, p[0]); if (!b) return;
      var path = p[1].split('.'); if (path.length === 3) { if (b.d[path[0]][+path[1]]) b.d[path[0]][+path[1]][path[2]] = u; } else b.d[p[1]] = u; render(); }); return true; }
    if (t.dataset.bimgs && t.files.length) { p = t.dataset.bimgs.split('|'); m = ensureDraft(); b = blkById(m, p[0]); if (!b) return true;
      var room = 12 - (b.d[p[1]] || []).length, fs = [].slice.call(t.files, 0, Math.max(0, room)), out = [];
      if (t.files.length > room) toast('Galeria ține cel mult 12 poze.');
      fs.forEach(function (f, i) { shrinkImg(f, 1200, function (u) { out[i] = u; if (out.filter(Boolean).length === fs.length) { b.d[p[1]] = (b.d[p[1]] || []).concat(out); render(); } }); }); return true; }
    return false;
  }
  /* plugins: each one is a feature OHI builds and maintains; some also add a section to the site */
  var PLUG = [
    ['Clienți', [
      ['form', 'form', 'Formular de cereri', 'Cererile clienților apar aici, în Cereri.', 'Gratuit', 'form'],
      ['booking', 'cal', 'Programări online', 'Clienții aleg serviciul și ora; tu confirmi.', 'În plan', 'booking'],
      ['reviews', 'star', 'Recenzii Google', 'Cere recenzii după fiecare client și arată-le pe site.', 'În plan'],
      ['whatsapp', 'chat', 'WhatsApp', 'Buton de WhatsApp și cererile trimise pe WhatsApp.', 'Gratuit'],
      ['newsletter', 'mail', 'Newsletter', 'Strânge adrese de e-mail și trimite noutăți.', 'În plan']]],
    ['Vânzări și plăți', [
      ['payments', 'card', 'Plăți online', 'Avans sau plată integrală cu cardul, direct pe site.', 'Comision procesator', null, 1],
      ['shop', 'bag', 'Magazin', 'Produse cu poză și preț, pe care clienții le comandă.', 'Gratuit', 'products'],
      ['rates', 'calc', 'Calculator rate', 'Rata lunară orientativă și cerere de ofertă.', 'Gratuit', 'calc'],
      ['vouchers', 'tag', 'Vouchere cadou', 'Vinzi carduri cadou pe care clienții le folosesc la tine.', 'Curând', null, 0, 1]]],
    ['Conținut', [
      ['prices', 'tag', 'Prețuri sau meniu', 'Liste de prețuri, meniuri, pe categorii.', 'Gratuit', 'prices'],
      ['map', 'pin', 'Hartă și program', 'Adresa, harta și orele de lucru.', 'Gratuit', 'hours'],
      ['langs', 'lang', 'Trei limbi', 'Site-ul în română, maghiară și engleză.', 'În plan'],
      ['blog', 'edit', 'Noutăți (blog)', 'Articole scurte, bune și pentru Google.', 'Gratuit', 'blog']]],
    ['Marketing', [
      ['seo', 'search', 'SEO local', 'Pagini și texte ca să te găsească lumea din oraș.', 'În plan'],
      ['gbp', 'pin', 'Profil Google', 'Program, poze și postări sincronizate cu Google.', 'Curând', null, 0, 1],
      ['stats', 'chart', 'Statistici', 'Vizite și cereri, fără cookie-uri de urmărire.', 'Gratuit']]],
    ['AI și automatizări', [
      ['aibuild', 'spark', 'Construiește cu AI', 'Descrii afacerea și primești site-ul gata făcut.', 'Gratuit'],
      ['ai', 'spark', 'Asistent pe site', 'Răspunde vizitatorilor din textele tale.', 'Curând', null, 0, 1],
      ['make', 'link', 'Make, Google Sheets, Calendar', 'Trimite cererile unde lucrezi deja.', 'În plan']]]
  ];
  var IC2 = { lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>', users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', chat: '<path d="M4 20l1.5-4A8 8 0 1 1 8 19z"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>' };
  Object.keys(IC2).forEach(function (k) { I[k] = IC2[k]; });
  var plugQ = '', plugCat = 'Toate';
  function pageAddons() {
    var s = site(), on = function (k) { return !!s.addons[k]; };
    var cats = ['Toate', 'Instalate'].concat(PLUG.map(function (c) { return c[0]; }));
    var list = [];
    PLUG.forEach(function (c) { c[1].forEach(function (p) { list.push({ cat: c[0], p: p }); }); });
    list = list.filter(function (x) { return (plugCat === 'Toate' || (plugCat === 'Instalate' ? on(x.p[0]) : x.cat === plugCat)) && (!plugQ || (x.p[2] + ' ' + x.p[3]).toLowerCase().indexOf(plugQ.toLowerCase()) > -1); });
    var card = function (x) {
      var p = x.p, inst = on(p[0]), soon = p[7], req = !p[5] && (s.plugins.filter(function (r) { return r.key === p[0]; })[0] || {}).settings, asked = req && req.requested;
      return '<div class="pg' + (inst ? ' on' : '') + '"><div class="pg-h"><span class="ao-ic">' + ic(p[1]) + '</span><div><h3>' + esc(p[2]) + '</h3><small>' + esc(x.cat) + ' · ' + esc(p[4]) + '</small></div></div><p>' + esc(p[3]) + '</p><div class="pg-a">' +
        (soon ? '<span class="soon" style="margin:0">În curând</span>' : !can('admin') ? (inst ? '<span class="st live">Instalat</span>' : '<span class="mini-t">Doar administratorii pot instala</span>') :
          inst ? '<span class="st live">Instalat</span><button class="bt bt-g" type="button" data-plug="' + p[0] + '">Dezinstalează</button>' :
          p[5] ? '<button class="bt bt-p" type="button" data-plug="' + p[0] + '">Instalează</button>' :
          asked ? '<span class="st progress">Cerut · îl pornim noi</span>' : '<button class="bt bt-s" type="button" data-plug="' + p[0] + '">Cere activarea</button>') + '</div></div>';
    };
    return '<div class="tb"><div><h1>Pluginuri</h1><p>Funcții noi pentru site, instalate cu un click. Le facem și le întreținem noi, așa că nu strică nimic.</p></div></div>' +
      '<div class="pg-bar"><input class="in" type="search" placeholder="Caută: plăți, recenzii, WhatsApp…" value="' + esc(plugQ) + '" data-plq aria-label="Caută pluginuri"><div class="flt" role="group" aria-label="Categorii">' + cats.map(function (c) { return '<button type="button" data-plcat="' + esc(c) + '" aria-pressed="' + (plugCat === c) + '">' + esc(c) + '</button>'; }).join('') + '</div></div>' +
      '<div class="pg-grid">' + (list.map(card).join('') || '<p class="empty">Niciun plugin găsit.</p>') + '</div>';
  }
  /* a plugin with its own section is switched on/off here (saved, and the section added to the draft);
     the others need setting up by OHI, so the button opens a request to the team instead */
  function plugToggle(k) {
    var s = site(), meta; PLUG.forEach(function (c) { c[1].forEach(function (p) { if (p[0] === k) meta = p; }); });
    if (!meta || !can('admin') || busy) return;
    var row = s.plugins.filter(function (r) { return r.key === k; })[0], was = !!s.addons[k], bt = meta[5];
    var write = function (body) { return row ? SB.update('plugins', 'site_id=eq.' + s.id + '&key=eq.' + k, body) : SB.insert('plugins', Object.assign({ site_id: s.id, key: k }, body)); };
    busy = true;
    if (!bt) {
      return SB.insert('tickets', { org_id: s.org, site_id: s.id, subject: 'Activare plugin: ' + meta[2] }).then(function (t) {
        return SB.insert('ticket_messages', { ticket_id: t[0].id, body: 'Vreau să pornesc pluginul „' + meta[2] + '” pentru ' + s.name + '.' }).then(function () { return write({ enabled: false, settings: { requested: true } }); });
      }).then(function (r) { busy = false; if (!row) s.plugins.push(r[0]); else row.settings = { requested: true }; render(); toast('Am primit cererea pentru ' + meta[2] + '. Te anunțăm când e pornit.'); }, function (e) { busy = false; fail(e); });
    }
    var m = s.model ? copy(s.model) : window.OHIModel.fromSite(s), ex = m.blocks.filter(function (b) { return b.type === bt; })[0];
    if (!was && !ex) m.blocks.splice(Math.max(1, m.blocks.length - 2), 0, window.OHIModel.block(bt, {}, { bg: 'surface', align: 'center' }));
    else if (ex) ex.hidden = was;
    write({ enabled: !was }).then(function (r) {
      return SB.update('sites', 'id=eq.' + s.id, { draft: m }).then(function () {
        busy = false; s.addons[k] = !was; if (!row) s.plugins.push(r[0]); s.model = m; s.content = contentOf(m); draft = null; render();
        toast((was ? 'Dezinstalat: ' : 'Instalat: ') + meta[2] + (!was ? '. Secțiunea apare pe site după ce publici.' : '. Dispare de pe site după ce publici.'));
      });
    }).catch(function (e) { busy = false; fail(e); });
  }

  /* domains: the client keeps their own domain; OHI hosts the site and the certificate (via /api/domain) */
  var DOM_ERR = { plan_required: 'Domeniul propriu e inclus în planurile plătite. Până atunci site-ul are adresa de previzualizare.', taken: 'Domeniul e deja legat de alt site.', hostname: 'Scrie domeniul așa: firmata.ro', forbidden: 'Doar administratorii firmei pot lega domenii.', not_configured: 'Legarea domeniilor nu e încă pornită pe server.', slow_down: 'Prea multe încercări. Încearcă peste câteva minute.' };
  var domFail = function (e) { toast(DOM_ERR[e && e.code] || 'Nu a mers. Încearcă din nou.'); };
  function pageHosting() {
    var s = site(), rows = s.domainRows, prev = location.host + '/s/' + s.slug;
    var row = function (d) {
      return '<tr><td><b>' + esc(d.hostname) + '</b></td>' +
        '<td>' + (d.status === 'active' ? '<span class="st live">Conectat · HTTPS activ</span>' : d.status === 'error' ? '<span class="st inchis">Eroare</span>' : '<span class="st preview">Așteaptă setările DNS</span>') + '</td>' +
        '<td style="text-align:right">' + (can('admin') ? (d.status !== 'active' ? '<button class="bt bt-s" type="button" data-dns="' + esc(d.hostname) + '">Instrucțiuni</button> ' : '') + '<button class="bt bt-g" type="button" data-rmdom="' + esc(d.hostname) + '">Scoate</button>' : '') + '</td></tr>';
    };
    return '<div class="tb"><div><h1>Domeniu și găzduire</h1><p>Domeniul rămâne al tău. Noi găzduim site-ul, certificatul HTTPS și actualizările.</p></div>' + (can('admin') ? '<div class="tb-a"><button class="bt bt-p" type="button" data-act="adddom">+ Conectează un domeniu</button></div>' : '') + '</div>' +
      '<section class="cd" style="margin:0 0 16px"><h2>Domeniile tale</h2>' + (rows.length ? '<table class="tbl team"><thead><tr><th>Domeniu</th><th>Stare</th><th></th></tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table>' : '<p class="empty">Niciun domeniu legat încă. Site-ul merge oricum pe adresa de previzualizare de mai jos.</p>') + '</section>' +
      '<div class="g g3"><section class="cd"><h2>Găzduire inclusă</h2><ul class="chk"><li>Certificat HTTPS automat</li><li>Site rapid, servit din rețea globală</li><li>Protecție anti-atac inclusă</li></ul></section>' +
      '<section class="cd"><h2>Adresa de previzualizare</h2><p class="sub">Merge și fără domeniu, după ce publici.</p><p style="margin:0;font-weight:600;word-break:break-all"><a href="/s/' + encodeURIComponent(s.slug) + '" target="_blank" rel="noopener">' + esc(prev) + '</a></p></section>' +
      '<section class="cd"><h2>Nu ai domeniu?</h2><p class="sub">Te ajutăm să cumperi unul pe numele firmei tale, ca să rămână al tău.</p><a class="bt bt-s" href="#/ajutor">Scrie-ne</a></section></div>';
  }
  function domainDialog(name) {
    var s = site(), isNew = !name;
    var bg = document.createElement('div'); bg.className = 'dw-bg';
    var w = document.createElement('aside'); w.className = 'dw'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Conectează domeniul');
    var step2 = function (host, ver) {
      var apex = host.split('.').length === 2;
      return '<p style="margin:0 0 14px">Intră în contul unde ai cumpărat <b>' + esc(host) + '</b> (de ex. ROTLD, GoDaddy, Namecheap) și adaugă înregistrarea DNS:</p>' +
        '<table class="tbl" style="margin:0 0 14px"><thead><tr><th>Tip</th><th>Nume</th><th>Valoare</th></tr></thead><tbody>' +
        (apex ? '<tr><td>A</td><td><code>@</code></td><td><code>76.76.21.21</code></td></tr>' : '<tr><td>CNAME</td><td><code>' + esc(host.split('.')[0]) + '</code></td><td><code>cname.vercel-dns.com</code></td></tr>') +
        (ver || []).map(function (v) { return '<tr><td>' + esc(v.type) + '</td><td><code>' + esc(v.domain) + '</code></td><td><code>' + esc(v.value) + '</code></td></tr>'; }).join('') + '</tbody></table>' +
        '<p style="margin:0 0 18px;color:var(--mute);font-size:13.5px">Valorile sunt cele recomandate de Vercel, unde e găzduit site-ul. Schimbarea poate dura până la 48 de ore. Apasă „Verifică” după ce ai salvat.</p>' +
        '<button class="bt bt-p bt-w" type="button" data-domcheck="' + esc(host) + '">Am făcut setările, verifică</button>';
    };
    w.innerHTML = '<div class="dw-h"><div><small style="color:var(--mute)">Domeniu</small><h2>' + (isNew ? 'Conectează un domeniu' : esc(name)) + '</h2></div><button class="x" type="button" aria-label="Închide">×</button></div><div id="dstep">' +
      (isNew ? '<label class="fl"><span>Domeniul tău</span><input class="in" id="dname" placeholder="firmata.ro" autocomplete="off" spellcheck="false"></label><button class="bt bt-p bt-w" type="button" data-domadd>Continuă</button>' : step2(name)) + '</div>';
    var close = function () { bg.remove(); w.remove(); document.removeEventListener('keydown', key); boot(); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    bg.addEventListener('click', close); w.querySelector('.x').addEventListener('click', close); document.addEventListener('keydown', key);
    w.addEventListener('click', function (e) {
      var add = e.target.closest('[data-domadd]'), chk = e.target.closest('[data-domcheck]');
      if (add) {
        var v = w.querySelector('#dname').value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
        if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(v)) { toast(DOM_ERR.hostname); return; }
        add.disabled = true; add.textContent = 'Se adaugă…';
        SB.api('domain', { siteId: s.id, hostname: v, action: 'add' }).then(function (j) { w.querySelector('#dstep').innerHTML = step2(v, j.verification); }, function (er) { add.disabled = false; add.textContent = 'Continuă'; domFail(er); });
      }
      if (chk) {
        chk.disabled = true; chk.textContent = 'Se verifică…';
        SB.api('domain', { siteId: s.id, hostname: chk.dataset.domcheck, action: 'check' }).then(function (j) {
          if (j.verified) { toast(chk.dataset.domcheck + ' e conectat.'); close(); } else { chk.disabled = false; chk.textContent = 'Verifică din nou'; toast('Încă nu vedem setările. Poate dura până la 48 de ore.'); }
        }, function (er) { chk.disabled = false; chk.textContent = 'Verifică din nou'; domFail(er); });
      }
    });
    document.body.appendChild(bg); document.body.appendChild(w); (w.querySelector('#dname') || w.querySelector('.x')).focus();
  }
  var cache = {};
  /* things not loaded up front (invoices, tickets, team) are fetched when their page opens */
  function lazy(key, fn) {
    if (cache[key] && cache[key].state === 'ok') return cache[key].data;
    if (!cache[key]) { cache[key] = { state: 'wait' }; fn().then(function (d) { cache[key] = { state: 'ok', data: d }; render(); }, function (e) { cache[key] = { state: 'err' }; render(); if (window.console) console.error(e); }); }
    return cache[key].state === 'err' ? 'err' : null;
  }
  var waitBox = function (d) { return d === 'err' ? '<p class="empty">Nu am putut încărca. <button class="lk" type="button" data-act="retry">Încearcă din nou</button></p>' : '<p class="empty">Se încarcă…</p>'; };
  function pageBilling() {
    var s = site(), inv = can('admin') ? lazy('inv:' + s.org, function () { return SB.select('invoices', 'select=number,amount_cents,currency,status,issued_at&org_id=eq.' + s.org + '&order=issued_at.desc'); }) : [];
    var stN = { draft: 'Ciornă', open: 'De plată', paid: 'Plătită', void: 'Anulată' };
    var P = PLAN_INFO[s.planKey], pc = function (k) { var x = PLAN_INFO[k]; return '<div class="pl-o' + (k === 'pro' ? ' rec' : '') + '"><b>' + PLAN_NAME[k] + '</b><span class="pl-p">' + x.price.toLocaleString('ro-RO') + ' lei<small>/lună</small></span><ul>' +
      x.inc.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul><span class="sub">Gata în ' + x.days + '</span>' + (can('admin') ? '<button class="bt ' + (k === 'pro' ? 'bt-p' : 'bt-s') + '" type="button" data-act="pickplan" data-plan="' + k + '">Vreau ' + PLAN_NAME[k] + '</button>' : '') + '</div>'; };
    var dueTxt = s.due ? new Date(s.due).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' }) : '';
    var pays = can('admin') ? lazy('pay:' + s.org, function () { return SB.rpc('my_payments', { p_org: s.org }); }) : [];
    var PM = { transfer: 'Transfer bancar', cash: 'Numerar', card: 'Card', other: 'Altfel' };
    var mon = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('ro-RO', { month: 'long', year: 'numeric' }); };
    var thisM = new Date(); thisM = thisM.getFullYear() + '-' + String(thisM.getMonth() + 1).padStart(2, '0') + '-01';
    var paidNow = Array.isArray(pays) && pays.some(function (x) { return x.period === thisM; });
    /* payments: shown only once the list loads; if it can't load (e.g. not set up yet) the section stays hidden */
    var payBox = Array.isArray(pays) && pays.length ? '<section class="cd" style="margin:0 0 16px"><h2>Plățile tale</h2><p class="sub">Ce am primit de la tine, lună de lună.</p><div class="pay-l">' +
      pays.map(function (x) { return '<div class="pay-r"><span><b>' + esc(mon(x.period)) + '</b><small>' + esc(PM[x.method] || '') + ' · ' + esc(new Date(x.paid_on + 'T12:00:00').toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' })) + '</small></span><b>' + Number(x.amount).toLocaleString('ro-RO') + ' lei</b></div>'; }).join('') + '</div></section>' : '';
    return '<div class="tb"><div><h1>Plan și facturi</h1><p>Ce plan are firma, ce include și facturile emise de Creative OHI.</p></div></div>' +
      (P ? '<div class="g g2" style="margin:0 0 16px"><section class="cd"><h2>Planul ' + esc(s.plan) + '</h2><p class="pl-p">' + P.price.toLocaleString('ro-RO') + ' lei<small>/lună</small></p><ul class="pl-inc">' + P.inc.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' +
          '<p class="sub">Fără taxă de pornire. Site-ul e al tău: dacă pleci, primești codul și datele.</p></section>' +
        '<section class="cd"><h2>Stare</h2><div class="pl-kv"><span>Plată</span><b class="' + (s.billing === 'active' ? 'ok' : s.billing === 'past_due' ? 'bad' : '') + '">' + (BILL_TXT[s.billing] || '—') + '</b>' +
          (Array.isArray(pays) && s.billing === 'active' ? '<span>Luna asta</span><b class="' + (paidNow ? 'ok' : '') + '">' + (paidNow ? 'Plătită' : 'De plată') + '</b>' : '') + '<span>Livrare</span><b>' + (dueTxt ? 'până pe ' + esc(dueTxt) : 'în ' + P.days + ' de la pornire') + '</b><span>Proiect</span><b>' + esc((STAGES.filter(function (x) { return x[0] === s.stage; })[0] || STAGES[0])[1]) + '</b></div>' +
          '<p class="sub">Plata se face pe factură, prin transfer bancar. Plata cu cardul vine în curând.</p><a class="bt bt-s" href="#/ajutor">Schimbă planul</a></section></div>'
        : '<section class="cd" style="margin:0 0 16px"><h2>Alege un plan</h2><p class="sub">Încă nu ai un plan activ. Alege unul și te sunăm ca să-l pornim. Fără taxă de pornire.</p><div class="pl-row">' + ['basic', 'pro', 'ultra'].map(pc).join('') + '</div></section>') +
      payBox +
      '<section class="cd"><h2>Facturi</h2>' + (!can('admin') ? '<p class="empty">Facturile le văd doar administratorii firmei.</p>' : !inv || inv === 'err' ? waitBox(inv) : inv.length ? '<table class="tbl"><thead><tr><th>Număr</th><th class="hide-m">Data</th><th>Sumă</th><th>Stare</th></tr></thead><tbody>' +
        inv.map(function (f) { return '<tr><td>' + esc(f.number) + '</td><td class="hide-m">' + esc(new Date(f.issued_at).toLocaleDateString('ro-RO')) + '</td><td>' + (f.amount_cents / 100).toLocaleString('ro-RO') + ' ' + esc(f.currency) + '</td><td' + (f.status === 'paid' ? ' class="ok"' : '') + '>' + (stN[f.status] || esc(f.status)) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="empty">Nicio factură încă.</p>') + '</section>';
  }
  function pageHelp() {
    var s = site(), tk = lazy('tk:' + s.org, function () { return SB.select('tickets', 'select=id,subject,status,created_at&org_id=eq.' + s.org + '&order=created_at.desc&limit=50'); });
    var stN = { open: 'Primit', waiting: 'Așteptăm răspunsul tău', closed: 'Rezolvat' };
    return '<div class="tb"><div><h1>Ajutor</h1><p>Spune-ne ce vrei schimbat și ne ocupăm noi. Îți răspunde un om, de obicei în aceeași zi.</p></div></div>' +
      '<div class="g g2"><section class="cd"><h2>Cere o modificare</h2><p class="sub">ex. o pagină nouă, poze noi, un text de schimbat, alt plan</p>' +
      '<form id="hf" novalidate><label class="fl"><span>Ce ai nevoie?</span><textarea class="in" name="t" maxlength="2000" required></textarea></label><button class="bt bt-p" type="submit">Trimite</button></form>' +
      '<div class="hp-c"><p>Sau direct, dacă e grabă:</p><a class="bt bt-s" href="tel:+40740267706">' + ic('phone') + '0740 267 706</a><a class="bt bt-g" href="mailto:creativeohi2026@gmail.com">creativeohi2026@gmail.com</a></div></section>' +
      '<section class="cd"><h2>Cererile tale</h2><p class="sub">Starea modificărilor cerute</p><div class="ll">' + (!tk || tk === 'err' ? waitBox(tk) : tk.map(function (t) {
        return '<div class="lr" style="cursor:default"><span class="lr-top"><b>' + esc(t.subject) + '</b></span><small>' + (stN[t.status] || esc(t.status)) + '</small><p style="color:var(--mute)">' + when(t.created_at) + '</p></div>';
      }).join('') || '<p class="empty">Nicio cerere încă.</p>') + '</div></section></div>';
  }
  /* ---------- project progress (stage set by OHI) and materials the client sends ---------- */
  var MAT_ITEMS = [
    ['logo', 'Logo', 'O poză sau un PDF cu logo-ul. Dacă nu ai, îl facem noi.'],
    ['poze', 'Poze', 'Poze cu locul, echipa, produsele sau lucrările tale.'],
    ['texte', 'Despre firmă', 'Câteva rânduri: ce faci, de când, ce te face diferit.'],
    ['date', 'Datele firmei', 'Denumire, CUI, adresă, program și contact.'],
    ['reguli', 'Reguli pentru clienți', 'Retur, livrare, plată, programări.'],
    ['domeniu', 'Domeniul', 'Adresa site-ului, de ex. firmata.ro.']];
  var MAT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];
  function mats(s) { return lazy('mat:' + s.org, function () { return SB.select('materials', 'select=id,kind,name,path,body,size,created_at&org_id=eq.' + s.org + '&order=created_at.desc'); }); }
  function matDone(s, list) {
    var has = function (k) { return (list || []).some(function (m) { return m.kind === k; }); };
    return { logo: has('logo'), poze: has('poze'), texte: has('texte'), date: has('date'),
      reguli: !!(s.model && s.model.policies), domeniu: (s.domainRows || []).some(function (d) { return d.status === 'active' || d.status === 'pending'; }) };
  }
  function projectCard(s) {
    if (s.stage === 'live' && s.status === 'live') return '';
    var idx = Math.max(0, STAGES.map(function (x) { return x[0]; }).indexOf(s.stage || 'nou'));
    var msg = { nou: 'Te sunăm în curând ca să stabilim ce vrei pe site.', discutie: 'Stabilim împreună paginile, textele și stilul.',
      constructie: 'Lucrăm la site. Cu cât trimiți mai repede materialele, cu atât e gata mai repede.', verificare: 'Site-ul e gata de verificat. Uită-te pe el și spune-ne ce schimbăm.',
      live: 'Site-ul e live. Felicitări!' }[s.stage || 'nou'];
    var due = '';
    if (s.due && s.stage !== 'live') { var d = Math.ceil((new Date(s.due) - Date.now()) / 86400000);
      due = d > 1 ? 'Gata în ' + d + ' zile' : d === 1 ? 'Gata mâine' : d === 0 ? 'Gata azi' : 'Puțin întârziat, revenim azi'; }
    var list = mats(s), done = matDone(s, Array.isArray(list) ? list : []), n = Object.keys(done).filter(function (k) { return done[k]; }).length;
    return '<section class="pj" aria-label="Proiectul tău"><div class="pj-h"><div><span class="pj-l">Proiectul tău' + (s.planKey && s.planKey !== 'trial' ? ' · plan ' + esc(s.plan) : '') + '</span><h2>' + esc(STAGES[idx][1]) + '</h2><p>' + msg + '</p></div>' +
      (due ? '<span class="pj-due">' + due + '</span>' : '') + '</div>' +
      '<ol class="pj-st">' + STAGES.map(function (x, i) { return '<li class="' + (i < idx ? 'ok' : i === idx ? 'now' : '') + '"' + (i === idx ? ' aria-current="step"' : '') + '><i></i><span>' + (i === idx ? '<b class="pj-n">Pasul ' + (i + 1) + ' din ' + STAGES.length + ' · </b>' : '') + esc(x[1]) + '</span></li>'; }).join('') + '</ol>' +
      (s.stage !== 'live' ? '<a class="pj-m" href="#/materiale"><span><b>Materiale pentru site</b>' + n + ' din ' + MAT_ITEMS.length + ' gata</span><span class="pj-bar"><i style="width:' + Math.round(n / MAT_ITEMS.length * 100) + '%"></i></span>' + ic('chevr') + '</a>' : '') + '</section>';
  }
  function pageMaterials() {
    var s = site(), list = mats(s), ed = can('editor');
    if (!Array.isArray(list)) return '<div class="tb"><div><h1>Materiale pentru site</h1></div></div>' + waitBox(list);
    var done = matDone(s, list), n = Object.keys(done).filter(function (k) { return done[k]; }).length;
    var files = list.filter(function (m) { return m.path; }), imgs = files.filter(function (m) { return !/\.pdf$/i.test(m.path); });
    var urls = imgs.length ? lazy('sig:' + s.org + ':' + imgs.map(function (m) { return m.id; }).join(','), function () { return SB.signed('materials', imgs.map(function (m) { return m.path; })); }) : {};
    urls = urls && typeof urls === 'object' ? urls : {};
    var one = function (k) { return list.filter(function (m) { return m.kind === k; })[0]; };
    var thumbs = function (k) { var fs = files.filter(function (m) { return m.kind === k; }); if (!fs.length) return '';
      return '<div class="mt-th">' + fs.map(function (m) { var u = urls[m.path];
        return '<figure>' + (u ? '<img src="' + esc(u) + '" alt="' + esc(m.name) + '" loading="lazy">' : '<span class="mt-pdf">' + (/\.pdf$/i.test(m.path) ? 'PDF' : '…') + '</span>') +
          '<figcaption>' + esc(m.name) + '</figcaption>' + (ed ? '<button type="button" class="mt-x" data-mdel="' + m.id + '" aria-label="Șterge ' + esc(m.name) + '">×</button>' : '') + '</figure>'; }).join('') + '</div>'; };
    var up = function (k, multi) { return ed ? '<label class="bt bt-s mt-up">' + ic('plus') + (multi ? 'Adaugă poze' : 'Încarcă') + '<input type="file" data-mup="' + k + '" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"' + (multi ? ' multiple' : '') + ' hidden></label>' : ''; };
    var dt = {}; try { dt = JSON.parse((one('date') || {}).body || '{}'); } catch (e) { dt = {}; }
    var fld = function (k, label, ph, t) { return '<label class="fl"><span>' + label + '</span><input class="in" name="' + k + '" maxlength="160" value="' + esc(dt[k] || '') + '" placeholder="' + ph + '"' + (t ? ' ' + t : '') + (ed ? '' : ' disabled') + '></label>'; };
    var item = function (k, title, hint, inner) { return '<section class="cd mt-i' + (done[k] ? ' done' : '') + '"><div class="mt-h"><span class="mt-c" aria-hidden="true">' + (done[k] ? '✓' : '') + '</span><div><h2>' + title + '</h2><p class="sub">' + hint + '</p></div>' +
      '<span class="mt-s">' + (done[k] ? 'Primit' : 'Lipsește') + '</span></div>' + inner + '</section>'; };
    return '<div class="tb"><div><h1>Materiale pentru site</h1><p>Trimite-ne ce ne trebuie ca să-ți facem site-ul. Fiecare punct se bifează singur când îl primim.</p></div></div>' +
      '<div class="mt-pr"><b>' + n + ' din ' + MAT_ITEMS.length + ' gata</b><span class="pj-bar"><i style="width:' + Math.round(n / MAT_ITEMS.length * 100) + '%"></i></span></div>' +
      '<div class="mt-g">' +
      item('logo', 'Logo', MAT_ITEMS[0][2], thumbs('logo') + up('logo', false)) +
      item('poze', 'Poze', MAT_ITEMS[1][2] + ' Până la 10 MB fiecare.', thumbs('poze') + up('poze', true)) +
      item('texte', 'Despre firmă', MAT_ITEMS[2][2], '<form data-mtext><textarea class="in" name="t" maxlength="8000" placeholder="ex. Suntem un salon de familie din Târgu Mureș, din 2015…"' + (ed ? '' : ' disabled') + '>' + esc((one('texte') || {}).body || '') + '</textarea>' + (ed ? '<button class="bt bt-p" type="submit">Salvează</button>' : '') + '</form>') +
      item('date', 'Datele firmei', MAT_ITEMS[3][2], '<form data-mdate class="mt-f">' + fld('firma', 'Denumirea firmei', 'ex. Salon Ana SRL') + fld('cui', 'CUI', 'ex. RO12345678') + fld('adresa', 'Adresa', 'Stradă, număr, oraș') +
        fld('program', 'Program', 'ex. L–V 9–18, S 9–13') + fld('tel', 'Telefon', '07xx xxx xxx', 'type="tel" inputmode="tel"') + fld('email', 'E-mail', 'contact@firma.ro', 'type="email"') + (ed ? '<button class="bt bt-p" type="submit">Salvează</button>' : '') + '</form>') +
      item('reguli', 'Reguli pentru clienți', MAT_ITEMS[4][2], '<a class="bt bt-s" href="#/reguli">' + (done.reguli ? 'Vezi regulile' : 'Completează pas cu pas') + '</a>') +
      item('domeniu', 'Domeniul', MAT_ITEMS[5][2], '<a class="bt bt-s" href="#/gazduire">' + (done.domeniu ? 'Vezi domeniul' : 'Alege domeniul') + '</a>') +
      '</div>';
  }
  function confirmDel(name) { return window.confirm('Ștergi „' + name + '”?'); }
  function matReload(s) { Object.keys(cache).forEach(function (k) { if (k.indexOf('mat:' + s.org) === 0 || k.indexOf('sig:' + s.org) === 0) delete cache[k]; }); render(); }
  function matUpload(input) {
    var s = site(), kind = input.dataset.mup, fs = Array.prototype.slice.call(input.files || []);
    var bad = fs.filter(function (f) { return f.size > 10485760 || MAT_TYPES.indexOf(f.type) < 0; });
    if (bad.length) { toast('Doar poze (JPG, PNG, WEBP, HEIC) sau PDF, de până la 10 MB.'); input.value = ''; return; }
    if (!fs.length) return;
    toast(fs.length > 1 ? 'Se încarcă ' + fs.length + ' fișiere…' : 'Se încarcă…');
    var safe = function (n) { return n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').slice(-80) || 'fisier'; };
    var one = function (f) {
      var id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)), path = s.org + '/' + kind + '/' + id + '-' + safe(f.name);
      return SB.upload('materials', path, f).then(function () {
        return SB.insert('materials', { org_id: s.org, kind: kind, name: f.name.slice(0, 200), path: path, size: f.size }).catch(function (e) { SB.removeFile('materials', path).catch(function () {}); throw e; });
      });
    };
    fs.reduce(function (p, f) { return p.then(function () { return one(f); }); }, Promise.resolve())
      .then(function () { toast('Gata, am primit.'); matReload(s); }, function (e) { fail(e); matReload(s); });
    input.value = '';
  }
  function matSaveBody(kind, body) {
    var s = site(), list = mats(s), ex = Array.isArray(list) ? list.filter(function (m) { return m.kind === kind; })[0] : null;
    var p = ex ? SB.update('materials', 'id=eq.' + ex.id, { body: body }) : SB.insert('materials', { org_id: s.org, kind: kind, name: kind === 'date' ? 'Datele firmei' : 'Despre firmă', body: body });
    return p.then(function () { toast('Salvat'); matReload(s); }, fail);
  }

  /* ---------- rules for customers (returns, delivery, payment, cancellations) ----------
     A small step-by-step window. The answers are kept on the site (model.policies) and turned into a
     "Livrare, retur și plată" questions-and-answers section (a faq block marked policy:true). */
  var POL_DEF = { sells: [], ret: { days: 14, cond: ['nefolosit', 'ambalaj'], ship: 'client', custom: true, shop: 'schimb' },
    del: { ways: ['curier'], area: '', cost: 'prag', costVal: '', prag: '', time: '2-4 zile lucrătoare' }, pay: { ways: ['numerar', 'card'] },
    book: { cancelH: 24, late: 15, deposit: false }, extra: '' };
  var POL_TXT = { online: 'Produse online', shop: 'Produse în magazin', services: 'Servicii cu programare',
    nefolosit: 'nefolosit', ambalaj: 'în ambalajul original', eticheta: 'cu etichetele atașate',
    curier: 'curier', ridicare: 'ridicare personală', propriu: 'transportul nostru',
    numerar: 'numerar', card: 'card la plată', online_p: 'card online', transfer: 'transfer bancar', ramburs: 'ramburs (plata la livrare)' };
  var deN = function (n, w) { n = +n || 0; var r = n % 100; return n + (r === 0 && n > 0 || r >= 20 ? ' de ' : ' ') + w; };
  var listRo = function (a) { return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' sau ' + a[a.length - 1]; };
  function policyItems(P) {
    var out = [], on = function (k) { return P.sells.indexOf(k) >= 0; };
    if (on('online')) {
      var cond = P.ret.cond.map(function (k) { return POL_TXT[k]; });
      out.push({ q: 'Pot returna un produs comandat online?', a: 'Da. Ai ' + deN(P.ret.days, 'zile') + ' de la primirea coletului ca să returnezi produsul, fără să ne spui motivul.' +
        (cond.length ? ' Produsul trebuie să fie ' + listRo(cond).replace(' sau ', ' și ') + '.' : '') +
        ' Banii îi primești înapoi în cel mult 14 zile de când ne anunți. ' + (P.ret.ship === 'noi' ? 'Transportul pentru retur e pe noi.' : 'Transportul pentru retur îl plătește clientul.') +
        (P.ret.custom ? ' Produsele făcute la comandă sau personalizate nu pot fi returnate.' : '') });
    }
    if (on('shop')) out.push({ q: 'Pot schimba un produs cumpărat din magazin?', a: P.ret.shop === 'schimb'
      ? 'Da, în ' + deN(P.ret.days, 'zile') + ', cu bonul fiscal și produsul nefolosit. Produsele cu defecte le reparăm, le înlocuim sau îți dăm banii înapoi.'
      : 'Produsele cu defecte le reparăm, le înlocuim sau îți dăm banii înapoi, conform garanției. Adu produsul și bonul fiscal.' });
    if (on('online')) {
      var c = P.del.cost === 'gratuit' ? 'Livrarea e gratuită.' : P.del.cost === 'fix' ? 'Livrarea costă ' + (P.del.costVal ? deN(P.del.costVal, 'lei') : '… lei') + '.' :
        P.del.cost === 'prag' ? 'Livrarea e gratuită pentru comenzi peste ' + (P.del.prag ? deN(P.del.prag, 'lei') : '… lei') + '; sub această sumă costă ' + (P.del.costVal ? deN(P.del.costVal, 'lei') : '… lei') + '.' : 'Costul livrării ți-l spunem la telefon, înainte să confirmi comanda.';
      out.push({ q: 'Cum livrați și cât durează?', a: 'Livrăm prin ' + listRo(P.del.ways.map(function (k) { return POL_TXT[k]; })) + (P.del.area ? ', în ' + P.del.area : '') + '. ' + c + (P.del.time ? ' Comanda ajunge de obicei în ' + P.del.time + '.' : '') });
    }
    if (P.pay.ways.length) out.push({ q: 'Cum pot plăti?', a: 'Poți plăti prin ' + listRo(P.pay.ways.map(function (k) { return POL_TXT[k === 'online' ? 'online_p' : k]; })) + '.' });
    if (on('services')) out.push({ q: 'Cum anulez sau mut o programare?', a: 'Anunță-ne cu cel puțin ' + deN(P.book.cancelH, 'ore') + ' înainte și o mutăm sau o anulăm fără probleme.' +
      (P.book.late ? ' Dacă întârzii mai mult de ' + deN(P.book.late, 'minute') + ', s-ar putea să trebuiască să mutăm programarea.' : '') + (P.book.deposit ? ' Pentru unele servicii cerem un avans, pe care îl returnăm dacă anulezi la timp.' : '') });
    if ((P.extra || '').trim()) out.push({ q: 'Alte reguli', a: P.extra.trim().slice(0, 1500) });
    return out;
  }
  function pageRules() {
    var s = site(), P = s.model && s.model.policies, items = P ? policyItems(P) : [];
    return '<div class="tb"><div><h1>Reguli pentru clienți</h1><p>Returul, livrarea, plata și programările, explicate clar pe site. Răspunzi la câteva întrebări și noi scriem textul.</p></div>' +
      (can('editor') ? '<button class="bt bt-p" type="button" data-act="rules">' + (P ? 'Modifică pas cu pas' : 'Începe pas cu pas') + '</button>' : '') + '</div>' +
      '<div class="g g2"><section class="cd"><h2>Ce văd clienții pe site</h2>' + (items.length ? '<div class="rq">' + items.map(function (it) { return '<p><b>' + esc(it.q) + '</b><br>' + esc(it.a) + '</p>'; }).join('') + '</div>' :
        '<p class="empty">Încă nu ai completat regulile. Durează cam 2 minute.</p>') + '</section>' +
      '<section class="cd"><h2>Bine de știut</h2><p class="sub" style="margin:0">Pentru vânzările online, legea dă clienților cel puțin 14 zile pentru retur, cu unele excepții (ex. produse făcute la comandă). Textul nostru e un punct de plecare, nu un sfat juridic: verifică-l cu un contabil sau un jurist.</p></section></div>';
  }
  function rulesWizard() {
    var s = site(); if (!can('editor')) return;
    var P = JSON.parse(JSON.stringify((s.model && s.model.policies) || POL_DEF)), at = 0;
    var ov = document.createElement('div'); ov.className = 'dw-bg';
    var w = document.createElement('div'); w.className = 'rw'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Reguli pentru clienți');
    var close = function () { ov.remove(); w.remove(); };
    ov.addEventListener('click', close);
    var steps = function () { var on = function (k) { return P.sells.indexOf(k) >= 0; }, a = ['ce'];
      if (on('online') || on('shop')) a.push('retur'); if (on('online')) a.push('livrare'); a.push('plata'); if (on('services')) a.push('programari'); a.push('alte', 'rezumat'); return a; };
    var chips = function (key, opts, multi, val) { return '<div class="rw-ch">' + opts.map(function (o) {
      var sel = multi ? val.indexOf(o[0]) >= 0 : val === o[0];
      return '<button type="button" class="rw-c" data-k="' + key + '" data-v="' + o[0] + '" data-m="' + (multi ? 1 : 0) + '" aria-pressed="' + sel + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
    var num = function (key, val, unit) { return '<label class="rw-n"><input class="in" type="number" inputmode="numeric" min="0" max="999" data-n="' + key + '" value="' + esc(String(val == null ? '' : val)) + '"><span>' + unit + '</span></label>'; };
    var txt = function (key, val, ph) { return '<input class="in" data-t="' + key + '" maxlength="80" value="' + esc(val || '') + '" placeholder="' + esc(ph) + '">'; };
    var body = {
      ce: function () { return '<h3>Ce vinzi?</h3><p>Alege tot ce se potrivește.</p>' + chips('sells', [['online', 'Produse online'], ['shop', 'Produse în magazin'], ['services', 'Servicii cu programare']], true, P.sells); },
      retur: function () { var on = P.sells.indexOf('online') >= 0, shop = P.sells.indexOf('shop') >= 0;
        return '<h3>Retur</h3>' + (on ? '<p>În câte zile poate clientul returna un produs comandat online? Legea cere cel puțin 14.</p>' + chips('ret.days', [[14, '14 zile'], [30, '30 de zile']], false, P.ret.days) +
          '<p>Cum trebuie să fie produsul?</p>' + chips('ret.cond', [['nefolosit', 'Nefolosit'], ['ambalaj', 'În ambalajul original'], ['eticheta', 'Cu etichete']], true, P.ret.cond) +
          '<p>Cine plătește transportul la retur?</p>' + chips('ret.ship', [['client', 'Clientul'], ['noi', 'Noi']], false, P.ret.ship) +
          '<p>Faci produse la comandă sau personalizate?</p>' + chips('ret.custom', [[true, 'Da, nu se returnează'], [false, 'Nu']], false, P.ret.custom) : '') +
          (shop ? '<p>' + (on ? 'Și pentru ce cumpără din magazin?' : 'Pentru ce cumpără din magazin:') + '</p>' + chips('ret.shop', [['schimb', 'Schimb sau retur cu bonul'], ['defecte', 'Doar pentru defecte']], false, P.ret.shop) + (!on ? '<p>În câte zile?</p>' + chips('ret.days', [[14, '14 zile'], [30, '30 de zile']], false, P.ret.days) : '') : ''); },
      livrare: function () { return '<h3>Livrare</h3><p>Cum ajung produsele la client?</p>' + chips('del.ways', [['curier', 'Curier'], ['ridicare', 'Ridicare personală'], ['propriu', 'Transportul nostru']], true, P.del.ways) +
        '<p>Unde livrezi? <small>(gol = în toată țara)</small></p>' + txt('del.area', P.del.area, 'ex. toată țara, județul Mureș') +
        '<p>Cât costă livrarea?</p>' + chips('del.cost', [['gratuit', 'Gratuit'], ['fix', 'Preț fix'], ['prag', 'Gratuit peste o sumă'], ['telefon', 'Spunem la telefon']], false, P.del.cost) +
        (P.del.cost === 'fix' || P.del.cost === 'prag' ? '<div class="rw-row">' + num('del.costVal', P.del.costVal, 'lei livrarea') + (P.del.cost === 'prag' ? num('del.prag', P.del.prag, 'lei pragul') : '') + '</div>' : '') +
        '<p>În cât timp ajunge?</p>' + txt('del.time', P.del.time, 'ex. 2-4 zile lucrătoare'); },
      plata: function () { return '<h3>Plată</h3><p>Cum pot plăti clienții?</p>' + chips('pay.ways', [['numerar', 'Numerar'], ['card', 'Card la plată'], ['online', 'Card online'], ['transfer', 'Transfer bancar'], ['ramburs', 'Ramburs']], true, P.pay.ways); },
      programari: function () { return '<h3>Programări</h3><p>Cu cât timp înainte se poate anula sau muta o programare?</p><div class="rw-row">' + num('book.cancelH', P.book.cancelH, 'ore înainte') + '</div>' +
        '<p>Cât aștepți dacă clientul întârzie?</p><div class="rw-row">' + num('book.late', P.book.late, 'minute') + '</div>' +
        '<p>Ceri avans pentru unele servicii?</p>' + chips('book.deposit', [[true, 'Da'], [false, 'Nu']], false, P.book.deposit); },
      alte: function () { return '<h3>Altceva?</h3><p>Orice altă regulă pe care vrei s-o știe clienții. <small>(poți sări peste)</small></p><textarea class="in" data-t="extra" maxlength="1500" placeholder="ex. Garanție 2 ani la toate produsele. Montajul se face în 3 zile de la livrare.">' + esc(P.extra || '') + '</textarea>'; },
      rezumat: function () { var it = policyItems(P); return '<h3>Așa apare pe site</h3><p>Verifică textul. Îl poți schimba oricând.</p><div class="rq rw-pv">' + (it.length ? it.map(function (x) { return '<p><b>' + esc(x.q) + '</b><br>' + esc(x.a) + '</p>'; }).join('') : '<p class="empty">Nu ai ales nimic încă.</p>') + '</div>'; }
    };
    var draw = function () {
      var st = steps(); if (at >= st.length) at = st.length - 1;
      var last = at === st.length - 1, need = st[at] === 'ce' && !P.sells.length;
      w.innerHTML = '<div class="rw-h"><div><small>Reguli pentru clienți · pasul ' + (at + 1) + ' din ' + st.length + '</small><div class="rw-bar"><i style="width:' + Math.round((at + 1) / st.length * 100) + '%"></i></div></div><button class="x" type="button" data-rw="x" aria-label="Închide">×</button></div>' +
        '<div class="rw-b">' + body[st[at]]() + '</div>' +
        '<div class="rw-f">' + (at ? '<button class="bt bt-g" type="button" data-rw="back">Înapoi</button>' : '<span></span>') +
        (last ? '<button class="bt bt-p" type="button" data-rw="save">Salvează pe site</button>' : '<button class="bt bt-p" type="button" data-rw="next"' + (need ? ' disabled' : '') + '>Continuă</button>') + '</div>';
    };
    var setv = function (path, v) { var p = path.split('.'), o = P; while (p.length > 1) o = o[p.shift()]; o[p[0]] = v; };
    var getv = function (path) { var p = path.split('.'), o = P; while (p.length) o = o[p.shift()]; return o; };
    w.addEventListener('click', function (e) {
      var c = e.target.closest('.rw-c'), b = e.target.closest('[data-rw]');
      if (c) { var k = c.dataset.k, raw = c.dataset.v, v = raw === 'true' ? true : raw === 'false' ? false : /^\d+$/.test(raw) ? +raw : raw;
        if (c.dataset.m === '1') { var a = getv(k).slice(), i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); setv(k, a); } else setv(k, v);
        draw(); var f = w.querySelector('[data-k="' + k + '"][data-v="' + raw + '"]'); if (f) f.focus(); return; }
      if (!b) return;
      if (b.dataset.rw === 'x') return close();
      if (b.dataset.rw === 'back') { at--; return draw(); }
      if (b.dataset.rw === 'next') { at++; draw(); var h = w.querySelector('h3'); if (h) { h.tabIndex = -1; h.focus(); } return; }
      if (b.dataset.rw === 'save') {
        b.disabled = true;
        var m = s.model ? copy(s.model) : window.OHIModel.fromSite(s), items = policyItems(P);
        m.policies = P;
        var ex = m.blocks.filter(function (x) { return x.type === 'faq' && x.d && x.d.policy; })[0];
        var title = P.sells.indexOf('online') >= 0 ? 'Livrare, retur și plată' : P.sells.indexOf('services') >= 0 && P.sells.length === 1 ? 'Programări și plată' : 'Retur și plată';
        if (ex) { ex.d.items = items; ex.d.title = title; ex.hidden = !items.length; }
        else if (items.length) { var at2 = m.blocks.map(function (x) { return x.type; }).indexOf('hours'); if (at2 < 1) at2 = Math.max(1, m.blocks.length - 1);
          m.blocks.splice(at2, 0, window.OHIModel.block('faq', { title: title, items: items, navLabel: 'Reguli', policy: true }, { bg: 'surface' })); }
        SB.update('sites', 'id=eq.' + s.id, { draft: m }).then(function () {
          s.model = m; s.content = contentOf(m); draft = null; close(); render(); toast('Regulile sunt salvate. Apar pe site după ce publici.');
        }, function (er) { b.disabled = false; fail(er); });
      }
    });
    w.addEventListener('input', function (e) {
      var t = e.target; if (t.dataset.n) setv(t.dataset.n, t.value === '' ? '' : Math.max(0, Math.min(999, parseInt(t.value, 10) || 0)));
      if (t.dataset.t) setv(t.dataset.t, t.value);
    });
    w.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    draw(); document.body.appendChild(ov); document.body.appendChild(w);
    var f0 = w.querySelector('.rw-c,button'); if (f0) f0.focus();
  }

  /* settings: your name, password, and the business name */
  function pageSettings() {
    var s = site();
    return '<div class="tb"><div><h1>Setări</h1><p>Contul tău și datele firmei.</p></div></div>' +
      '<div class="g g2"><section class="cd"><h2>Contul tău</h2><p class="sub">' + esc(me().email) + '</p><form id="pf" novalidate><label class="fl"><span>Numele tău</span><input class="in" name="n" maxlength="80" value="' + esc(me().name) + '"></label><button class="bt bt-p" type="submit">Salvează</button></form>' +
        '<form id="pwf" novalidate style="margin-top:22px"><label class="fl"><span>Parolă nouă <small>cel puțin 8 caractere</small></span><input class="in" type="password" name="pw" autocomplete="new-password" minlength="8"></label><button class="bt bt-s" type="submit">Schimbă parola</button></form></section>' +
      '<section class="cd"><h2>Firma</h2><p class="sub">' + esc(s.type) + ' · plan ' + esc(s.plan) + '</p>' + (can('admin') ? '<form id="of" novalidate><label class="fl"><span>Numele firmei</span><input class="in" name="n" maxlength="120" value="' + esc(s.name) + '"></label><button class="bt bt-p" type="submit">Salvează</button></form>' : '<p class="mini-t">Doar administratorii pot schimba datele firmei.</p>') +
        (can('admin') ? '<div class="tgl2" style="margin-top:22px"><span>Primesc comenzi pe site</span><button class="tg" role="switch" type="button" aria-checked="' + (kinds(s).indexOf('comenzi') > -1) + '" data-kind="orders" aria-label="Comenzi"></button></div><div class="tgl2"><span>Primesc cereri de ofertă</span><button class="tg" role="switch" type="button" aria-checked="' + (kinds(s).indexOf('oferte') > -1) + '" data-kind="quotes" aria-label="Cereri de ofertă"></button></div>' : '') + '</section></div>';
  }

  /* ---------- new site from a template ---------- */
  /* the starting site follows what the business sells */
  function shapeForSells(m, sells, name) {
    var M = window.OHIModel, B = m.blocks, at = function (t) { for (var i = 0; i < B.length; i++) if (B[i].type === t) return i; return -1; };
    var prod = M.block('products', { title: 'Produsele noastre', text: 'Alegi ce îți place și comanzi direct de pe site. Te sunăm să confirmăm.', btn: 'Comandă', navLabel: 'Produse' }, { pad: 'l' });
    var hero = B[at('hero')], nav = B[at('nav')], faq = B[at('faq')];
    if (sells === 'produse') {
      var bk = at('booking'); if (bk > -1) B.splice(bk, 1);
      var pi = at('prices'); if (pi > -1) B.splice(pi, 1, prod); else B.splice(Math.max(1, at('features') + 1), 0, prod);
      if (hero) { hero.d.btn = 'Vezi produsele'; hero.d.btn2 = 'Cum comanzi'; hero.d.text = 'Produse de la ' + name + ', comandate direct de pe site și livrate la tine.'; }
      if (nav) nav.d.btn = 'Comandă acum';
      if (faq) faq.d.items = [{ q: 'Cum comand?', a: 'Alegi produsul, apeși Comandă și lași numele și telefonul. Te sunăm să confirmăm.' },
        { q: 'Cum livrați?', a: 'Detaliile despre livrare, retur și plată le găsești la Reguli. Le poți completa din contul tău.' }];
    } else if (sells === 'ambele') {
      var pj = at('prices'); B.splice(pj > -1 ? pj + 1 : Math.max(1, at('features') + 1), 0, prod);
      if (faq) faq.d.items.push({ q: 'Pot comanda și produse?', a: 'Da. Le găsești la Produse și le comanzi direct de pe site.' });
    }
    if (sells !== 'servicii' && m.pages && !m.pages.some(function (p) { return p.slug === 'produse'; })) m.pages.push(M.page('magazin', m));
  }
  function newSiteDialog(first) {
    var M = window.OHIModel, ov = document.createElement('div'); ov.className = 'dw-bg nsd-bg';
    var w = document.createElement('div'); w.className = 'nsd'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Site nou');
    var pick = M.TEMPLATES[0].id;
    var ICO = {
      salon: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
      pensiune: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
      restaurant: '<path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3"/>',
      auto: '<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 1.3-1.3a4 4 0 0 1-5-5L3 9 9 3z"/>',
      atelier: '<path d="m14 7 3-3 3 3-3 3M17 10 7 20l-3-3L14 7"/><path d="M14 7 11 4"/>',
      firma: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'
    };
    var cards = function () { return M.TEMPLATES.map(function (t) {
      return '<button type="button" class="tpl" data-tpl="' + t.id + '" aria-pressed="' + (pick === t.id) + '"><i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICO[t.id] || ICO.firma) + '</svg></i><b>' + esc(t.name) + '</b><small>' + esc(t.desc) + '</small></button>'; }).join(''); };
    var CITIES = { 'Județul Mureș': ['Târgu Mureș', 'Reghin', 'Sighișoara', 'Târnăveni', 'Luduș', 'Sovata', 'Iernut', 'Miercurea Nirajului', 'Sângeorgiu de Mureș', 'Ungheni'],
      'Alte orașe': ['Alba Iulia', 'Alexandria', 'Arad', 'Bacău', 'Baia Mare', 'Bistrița', 'Botoșani', 'Brașov', 'Brăila', 'București', 'Buzău', 'Călărași', 'Cluj-Napoca', 'Constanța', 'Craiova', 'Deva', 'Drobeta-Turnu Severin', 'Focșani', 'Galați', 'Giurgiu', 'Iași', 'Miercurea Ciuc', 'Odorheiu Secuiesc', 'Oradea', 'Piatra Neamț', 'Pitești', 'Ploiești', 'Râmnicu Vâlcea', 'Reșița', 'Satu Mare', 'Sfântu Gheorghe', 'Sibiu', 'Slatina', 'Slobozia', 'Suceava', 'Târgoviște', 'Târgu Jiu', 'Timișoara', 'Tulcea', 'Vaslui', 'Zalău'] };
    var cityOpts = '<option value="" selected disabled>Alege orașul</option>' + Object.keys(CITIES).map(function (g) { return '<optgroup label="' + g + '">' + CITIES[g].map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</optgroup>'; }).join('') + '<option value="__alt">Alt oraș…</option>';
    w.innerHTML = '<div class="dw-h"><div><small style="color:var(--mute)">' + (first ? 'Bun venit! Primul pas' : 'Firmă nouă') + '</small><h2>' + (first ? 'Adaugă-ți firma' : 'Adaugă o altă firmă') + '</h2></div>' + (first ? '' : '<button class="x" type="button" aria-label="Închide">×</button>') + '</div>' +
      '<form id="nsf" novalidate><label class="fl"><span>Numele firmei</span><input class="in" name="n" required maxlength="60" autocomplete="organization" placeholder="Numele firmei tale"></label>' +
      '<div class="two-c"><label class="fl"><span>Orașul</span><select class="in" name="cs">' + cityOpts + '</select><input class="in" name="c" maxlength="40" placeholder="Scrie orașul" hidden style="margin-top:8px"></label><label class="fl"><span>Telefon</span><input class="in" name="t" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="07xx xxx xxx"></label></div>' +
      '<span class="lbl2">Cine face site-ul?</span><div class="who" role="radiogroup" aria-label="Cine face site-ul">' +
        '<button type="button" class="who-o" role="radio" data-who="voi" aria-checked="true"><b>Îl faceți voi</b><small>Ne spui ce vrei, noi îl construim și ți-l arătăm înainte să fie publicat.</small></button>' +
        '<button type="button" class="who-o" role="radio" data-who="eu" aria-checked="false"><b>Am o idee <span class="beta">Beta</span></b><small>Construiești un demo din telefon sau calculator, iar noi îl aducem la viață. Editorul e încă în teste.</small></button></div>' +
      '<span class="lbl2">Ce vinzi?</span><div class="who sells" role="radiogroup" aria-label="Ce vinzi">' +
        '<button type="button" class="who-o" role="radio" data-sells="produse" aria-checked="false"><b>Produse</b><small>Lucruri pe care clienții le cumpără: haine, mobilă, prăjituri, bijuterii.</small></button>' +
        '<button type="button" class="who-o" role="radio" data-sells="servicii" aria-checked="true"><b>Servicii</b><small>Ceva ce faci pentru clienți: tuns, reparații, cazare, consultanță.</small></button>' +
        '<button type="button" class="who-o" role="radio" data-sells="ambele" aria-checked="false"><b>Ambele</b><small>Și servicii, și produse de vânzare.</small></button></div>' +
      '<span class="lbl2">Ce fel de afacere ai?</span><div class="tpls" id="tpls">' + cards() + '</div>' +
      '<label class="fl" style="margin-top:14px"><span class="dl">Spune-ne pe scurt ce faci <em>(opțional)</em></span><textarea class="in" name="d" maxlength="500" placeholder="ce faci, ce vrei să găsească clienții pe site"></textarea></label>' +
      '<button class="bt bt-p bt-w" type="submit">Creează firma și site-ul</button><p class="note">Primești un site cu Acasă, Despre noi și Contact. Îl schimbi apoi cum vrei și îl publici când e gata.</p>' + (first ? '<p class="note"><button type="button" class="lk" data-act="logout">Ieși din cont</button></p>' : '') + '</form>';
    var close = function () { ov.remove(); w.remove(); document.removeEventListener('keydown', key); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    if (!first) { ov.addEventListener('click', close); w.querySelector('.x').addEventListener('click', close); document.addEventListener('keydown', key); }
    var who = 'voi', sells = 'servicii', fm = w.querySelector('#nsf');
    var setSells = function (v) { sells = v; $$('[data-sells]', w).forEach(function (x) { x.setAttribute('aria-checked', x.dataset.sells === v); }); };
    var setWho = function (v) { who = v; $$('[data-who]', w).forEach(function (x) { x.setAttribute('aria-checked', x.dataset.who === v); });
      var voi = v === 'voi'; fm.querySelector('.dl').innerHTML = voi ? 'Ce vrei să aibă site-ul? <em>(ne ajută să pornim)</em>' : 'Spune-ne pe scurt ce faci <em>(opțional)</em>';
      fm.d.placeholder = voi ? 'ex. programări online, galerie cu lucrări, prețuri, hartă' : 'ce faci, ce vrei să găsească clienții pe site';
      fm.querySelector('[type=submit]').textContent = voi ? 'Trimite cererea' : 'Creează firma și site-ul';
      fm.querySelector('.note').textContent = voi ? 'Îți creăm contul firmei acum, iar noi te contactăm pentru detalii. Vezi totul în cont, la Ajutor.' : 'Primești un site cu Acasă, Despre noi și Contact. Îl schimbi apoi cum vrei și îl publici când e gata.'; };
    setWho('voi');   /* we build by default; self-service is the beta option */
    w.addEventListener('click', function (e) { var sv = e.target.closest('[data-sells]'); if (sv) return setSells(sv.dataset.sells); var o = e.target.closest('[data-who]'); if (o) return setWho(o.dataset.who); var b = e.target.closest('[data-tpl]'); if (!b) return; pick = b.dataset.tpl; $$('[data-tpl]', w).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); });
    fm.cs.addEventListener('change', function () { var alt = fm.cs.value === '__alt'; fm.c.hidden = !alt; if (alt) fm.c.focus(); });
    w.querySelector('#nsf').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, name = f.n.value.trim(), city = (f.cs.value === '__alt' ? f.c.value : f.cs.value || '').trim(), tel = f.t.value.trim();
      if (name.length < 2) { f.n.classList.add('err'); f.n.focus(); toast('Scrie numele afacerii.'); return; }
      var T = M.TEMPLATES.filter(function (x) { return x.id === pick; })[0];
      var prompt = (f.d.value.trim() ? f.d.value.trim() + '. ' : '') + T.prompt.replace(/„[^”]*”/, '„' + name + '”').replace(/ din [A-ZĂÂÎȘȚ][^,]*/, '') + (city ? ' din ' + city : '') + (tel ? ', telefon ' + tel : '');
      var m = M.generate(prompt, true); m.brand.name = name;
      m.blocks.forEach(function (b) { if (b.type === 'nav') b.d.logo = name; if (b.type === 'footer') { b.d.name = name; b.d.line = city; } });
      var hero = m.blocks.filter(function (b) { return b.type === 'hero'; })[0], hrs = m.blocks.filter(function (b) { return b.type === 'hours'; })[0], pr = m.blocks.filter(function (b) { return b.type === 'prices'; })[0];
      shapeForSells(m, sells, name); var kindsFor = { produse: ['orders'], servicii: ['quotes'], ambele: ['quotes', 'orders'] }[sells];
      var base = (M.slugify(name) || 'firma').replace(/^-+|-+$/g, '').slice(0, 30); if (base.length < 3) base = (base + '-site').slice(0, 30);
      var btn = f.querySelector('[type=submit]'), label = btn.textContent; btn.disabled = true; btn.textContent = who === 'voi' ? 'Se trimite…' : 'Se creează…';
      var tries = 0, make = function () {
        var slug = tries ? base + '-' + Math.random().toString(36).slice(2, 6) : base;
        return SB.rpc('create_business', { p_name: name, p_kind: pick, p_slug: slug }).catch(function (er) { if (er && er.code === '23505' && tries++ < 4) return make(); throw er; });
      };
      var ask = function (sid) {
        if (who !== 'voi') return sid;
        var body = 'Vreau să-mi faceți voi site-ul.\nFirma: ' + name + '\nTip: ' + T.name + '\nVinde: ' + sells + (city ? '\nOraș: ' + city : '') + (tel ? '\nTelefon: ' + tel : '') + (f.d.value.trim() ? '\nCe vreau pe site: ' + f.d.value.trim() : '');
        return SB.select('sites', 'select=org_id&id=eq.' + sid).then(function (r) {
          SB.rpc('set_build_mode', { p_org: r[0].org_id, p_mode: 'ohi' }).catch(function () {});
          return SB.insert('tickets', { org_id: r[0].org_id, site_id: sid, subject: 'Vreau să-mi faceți site-ul' }).then(function (tk) { return SB.insert('ticket_messages', { ticket_id: tk[0].id, body: body }); });
        }).then(function () { return sid; }, function () { return sid; });
      };
      make().then(function (sid) { return SB.update('sites', 'id=eq.' + sid, { draft: m, kinds: kindsFor }).then(function () { return sid; }); }).then(ask).then(function (sid) {
        SB.api('notify', {}).catch(function () {});
        S.siteId = sid; save(); close(); location.hash = who === 'voi' ? '#/ajutor' : '#/acasa'; boot();
        toast(who === 'voi' ? 'Am primit cererea pentru „' + name + '”. Te contactăm noi pentru detalii.' : 'Firma „' + name + '” a fost creată. Completează site-ul și publică-l când e gata.');
      }, function (er) { btn.disabled = false; btn.textContent = label; toast(er && er.code === '54000' ? 'Poți avea cel mult 5 firme pe un cont.' : 'Nu am putut crea firma. Încearcă din nou.'); });
    });
    document.body.appendChild(ov); document.body.appendChild(w); w.querySelector('[name=n]').focus();
  }

  /* ---------- team ---------- */
  var ROLES = [['owner', 'Proprietar', 'Tot, inclusiv facturi, plăți și ștergerea site-ului.'], ['admin', 'Administrator', 'Tot, în afară de ștergerea contului. Poate porni pluginuri și conecta domenii.'], ['editor', 'Editor', 'Schimbă texte, poze și secțiuni; răspunde la cereri.'], ['viewer', 'Doar vizualizare', 'Vede site-ul și cererile, fără să schimbe ceva.']];
  function pageTeam() {
    var s = site(), team = lazy('team:' + s.org, function () {
      return SB.select('memberships', 'select=user_id,role&org_id=eq.' + s.org).then(function (ms) {
        return SB.select('profiles', 'select=id,full_name&id=in.(' + ms.map(function (m) { return m.user_id; }).join(',') + ')').then(function (ps) {
          var nm = {}; ps.forEach(function (p) { nm[p.id] = p.full_name; });
          return ms.map(function (m) { return { id: m.user_id, role: m.role, name: nm[m.user_id] || '', you: m.user_id === S.me.id }; });
        });
      });
    });
    var rname = function (r) { return (ROLES.filter(function (x) { return x[0] === r; })[0] || [0, r])[1]; };
    var admin = can('admin');
    return '<div class="tb"><div><h1>Echipă</h1><p>Cine are acces la ' + esc(s.name) + '. Fiecare intră cu e-mailul și parola lui, fără parole împărțite.</p></div></div>' +
      '<div class="g g2"><section class="cd"><h2>Oameni</h2>' + (!team || team === 'err' ? waitBox(team) : '<table class="tbl team"><thead><tr><th>Persoana</th><th>Rol</th><th></th></tr></thead><tbody>' + team.map(function (m) {
        return '<tr><td><b>' + esc(m.name || (m.you ? S.me.name : '') || 'Fără nume') + '</b>' + (m.you ? ' <span class="st">Tu</span>' : '') + '</td>' +
          '<td>' + (m.role === 'owner' || !admin || m.you ? rname(m.role) : '<select class="in sm" data-trole="' + m.id + '" aria-label="Rol">' + ROLES.slice(1).map(function (r) { return '<option value="' + r[0] + '"' + (m.role === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>') + '</td>' +
          '<td style="text-align:right">' + (m.role !== 'owner' && (admin || m.you) ? '<button class="bt bt-g" type="button" data-trm="' + m.id + '">' + (m.you ? 'Ieși din firmă' : 'Scoate') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table>') + '</section>' +
      '<section class="cd"><h2>Invită pe cineva</h2>' + (admin ? '<form id="tf" novalidate><label class="fl"><span>E-mail</span><input class="in" type="email" name="e" required placeholder="coleg@firma.ro"></label>' +
      '<label class="fl"><span>Rol</span><select class="in" name="r">' + ROLES.slice(1).map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === 'editor' ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></label><button class="bt bt-p" type="submit">Trimite invitația</button></form>' : '<p class="mini-t">Doar administratorii pot invita oameni.</p>') +
      '<ul class="roles">' + ROLES.map(function (r) { return '<li><b>' + r[1] + '</b><span>' + r[2] + '</span></li>'; }).join('') + '</ul></section></div>';
  }

  /* ---------- render + events ---------- */
  function render() {
    if (!SB.session()) return login();
    if (route() === 'parola-noua') return newPassword();
    if (!S.loaded) return boot();
    vis(false);
    if (!site()) { $('#app').innerHTML = '<div class="boot"></div>'; return; }
    var r = route(), titles = { setari: 'Setări' }; ROUTES.forEach(function (x) { titles[x[0]] = x[1]; });
    document.title = titles[r] + ' · ' + site().name + ' | OHI';
    shell(r, { acasa: pageHome, cereri: pageLeads, site: pageSite, reguli: pageRules, materiale: pageMaterials, functii: pageAddons, gazduire: pageHosting, facturi: pageBilling, ajutor: pageHelp, echipa: pageTeam, setari: pageSettings }[r]());
    $$('iframe[data-pv]').forEach(function (f) {
      var go = function () { try { if (f.contentWindow.OHIRender) f.contentWindow.OHIRender.render(f.dataset.pv === 'draft' ? siteModel() : modelOf(site()), {}); } catch (e) { /* not ready */ } };
      f.addEventListener('load', go); go();
    });
    var m = $('#main'); if (m) m.setAttribute('tabindex', '-1');
    countUp();
  }
  /* the live site window on the home page: draw the site at desktop width and scale it to fit */
  /* numbers count up once when the home page opens */
  function countUp() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $$('[data-count]').forEach(function (el) { var to = +el.dataset.count, t0 = performance.now(); if (!to) return;
      var step = function (t) { var p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  }
  window.__ohiRenderReady = function (w) { $$('iframe[data-pv]').forEach(function (f) { if (f.contentWindow === w) w.OHIRender.render(f.dataset.pv === 'draft' ? siteModel() : modelOf(site()), {}); }); };

  /* save the quick edits into the site's draft (and optionally publish it) */
  function saveDraft(publish) {
    var s = site(), m = siteModel(s);
    busy = true;
    return SB.update('sites', 'id=eq.' + s.id, { draft: m }).then(function () {
      s.model = m; s.content = contentOf(m); draft = null;
      if (!publish) return { saved: true };
      /* OHI publishes client sites: the client's button sends a publishing request to OHI's inbox */
      var subj = 'Publicare site: ' + s.name;
      return SB.select('tickets', 'select=id&org_id=eq.' + s.org + '&status=neq.closed&subject=eq.' + encodeURIComponent(subj) + '&limit=1').then(function (open) {
        if (open && open.length) return { asked: true, again: true };
        return SB.insert('tickets', { org_id: s.org, site_id: s.id, subject: subj }).then(function (tk) {
          return SB.insert('ticket_messages', { ticket_id: tk[0].id, body: 'Clientul cere publicarea site-ului ' + s.name + ' (' + s.slug + '). Ciorna e salvată; verific-o și public-o din admin.' }); }).then(function () { delete cache['tk:' + s.org]; return { asked: true }; });
      });
    }).then(function (j) { busy = false; render(); toast(j.saved ? 'Salvat. Când e gata, cere publicarea.' : j.asked ? (j.again ? 'Am salvat. Cererea de publicare e deja la noi.' : 'Am salvat și am trimis cererea. Îți spunem când e online.') : j.status === 'live' ? 'Publicat pe ' + s.domain + '.' : 'Publicat pe adresa de previzualizare: ' + location.host + '/s/' + s.slug); },
      function (e) { busy = false; toast(e && e.code === 'not_configured' ? 'Publicarea nu e încă pornită pe server.' : e && e.code === 'forbidden' ? 'Doar editorii și administratorii pot publica.' : 'Nu s-a putut salva. Încearcă din nou.'); });
  }
  function confirmBox(title, text, yes, fn) { var b = document.createElement('div'); b.className = 'dw-bg nsd-bg'; var w = document.createElement('div'); w.className = 'nsd'; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = '<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="bt bt-s" type="button" data-n>Renunță</button><button class="bt bt-p" type="button" data-y>' + esc(yes) + '</button></div>';
    var close = function () { b.remove(); w.remove(); }; b.addEventListener('click', close); w.querySelector('[data-n]').addEventListener('click', close); w.querySelector('[data-y]').addEventListener('click', function () { close(); fn(); });
    document.body.appendChild(b); document.body.appendChild(w); w.querySelector('[data-y]').focus(); }

  document.addEventListener('click', function (e) {
    var md = e.target.closest('[data-mdel]');
    if (md) { var ms = site(), ml = mats(ms), mm = Array.isArray(ml) ? ml.filter(function (x) { return x.id === md.dataset.mdel; })[0] : null; if (!mm || !confirmDel(mm.name)) return; md.disabled = true;
      SB.remove('materials', 'id=eq.' + mm.id).then(function () { return mm.path ? SB.removeFile('materials', mm.path).catch(function () {}) : null; }).then(function () { toast('Șters'); matReload(ms); }, fail); return; }
    var au = e.target.closest('[data-auth]'); if (au) { authMode = au.dataset.auth; login(); var i = $('#lf input'); if (i) i.focus(); return; }
    var t = e.target.closest('[data-trm],[data-act],[data-site],[data-lead],[data-filter],[data-ofilter],[data-ltab],[data-order],[data-go],[data-tab2],[data-dev],[data-badd],[data-brm],[data-brmimg],[data-brmg],[data-bhide],[data-bmove],[data-baddtype],[data-pal],[data-fonts],[data-plug],[data-plcat],[data-dns],[data-rmdom],[data-kind]');
    if (!t) { if (menuOpen && !e.target.closest('.sw')) { menuOpen = false; render(); } return; }
    var a = t.dataset.act, s = site();
    if (a === 'retry') { cache = {}; S.loaded = false; boot(); return; }
    if (a === 'menu') { menuOpen = !menuOpen; render(); return; }
    if (a === 'menuclose') { menuOpen = false; return; }
    if (a === 'rotok') { S.rotOk = true; save(); var rt = $('.rot'); if (rt) rt.remove(); return; }
    if (a === 'sbtog') { S.sbc = !S.sbc; menuOpen = false; save(); $('.sh').classList.toggle('sbc', S.sbc); t.setAttribute('aria-expanded', !S.sbc); t.setAttribute('aria-label', S.sbc ? 'Deschide meniul' : 'Strânge meniul'); return; }
    if (a === 'sbgrp') { if (S.sbc) { S.sbc = false; S.sbg = true; save(); render(); return; } S.sbg = !t.closest('.nv-g').classList.contains('open'); save(); t.closest('.nv-g').classList.toggle('open', S.sbg); t.setAttribute('aria-expanded', S.sbg); return; }
    if (a === 'logout') { SB.signOut(); S.loaded = false; S.sites = []; cache = {}; draft = null; menuOpen = false; $$('.nsd,.nsd-bg,.dw,.dw-bg').forEach(function (x) { x.remove(); }); history.replaceState(null, '', '/app/'); authMode = 'in'; login('Ai ieșit din cont.'); return; }
    if (a === 'newclient') { menuOpen = false; render(); newSiteDialog(); return; }
    if (a === 'rules') { rulesWizard(); return; }
    if (a === 'lfreset') { LF = { type: 'toate', st: 'toate', per: 'oricand', from: '', to: '' }; render(); return; }
    if (a === 'pickplan') { var pk = t.dataset.plan, s2 = site(); t.disabled = true;
      SB.insert('tickets', { org_id: s2.org, site_id: s2.id, subject: 'Vreau planul ' + (PLAN_NAME[pk] || pk) }).then(function () { t.disabled = false; delete cache['tk:' + s2.org]; toast('Am primit. Te sunăm ca să activăm planul ' + (PLAN_NAME[pk] || pk) + '.'); }, function (er) { t.disabled = false; fail(er); }); return; }
    if (a === 'adddom') { domainDialog(); return; }
    if (a === 'publish') { if (!busy) saveDraft(true); return; }
    if (a === 'savedraft') { if (!busy) saveDraft(false); return; }
    if (a === 'discard') { draft = null; render(); toast('Modificările au fost anulate.'); return; }
    if (a === 'preview') { previewSheet(); return; }
    if (a === 'copycustom') { var cc = site().custom; (navigator.clipboard ? navigator.clipboard.writeText(cc) : Promise.reject()).then(function () { toast('Linkul a fost copiat.'); }, function () { toast(cc); }); return; }
    if (a === 'scmore') { scOpen = !scOpen; updateDraftUI(); return; }
    if (a === 'copyurl') { var cu = location.protocol + '//' + site().domain; (navigator.clipboard ? navigator.clipboard.writeText(cu) : Promise.reject()).then(function () { toast('Linkul a fost copiat.'); }, function () { toast(cu); }); return; }
    if (!s) return;
    if (t.dataset.trm) { var you = t.dataset.trm === S.me.id; confirmBox(you ? 'Ieși din ' + s.name + '?' : 'Scoți accesul acestei persoane?', you ? 'Nu mai vezi firma în cont. Te poate invita din nou un administrator.' : 'Nu mai poate intra în contul firmei. O poți invita din nou oricând.', you ? 'Ieși' : 'Scoate', function () {
      SB.remove('memberships', 'org_id=eq.' + s.org + '&user_id=eq.' + t.dataset.trm).then(function () { cache = {}; if (you) { S.loaded = false; boot(); } else render(); toast(you ? 'Ai ieșit din firmă.' : 'Accesul a fost retras.'); }, fail); }); return; }
    if (t.dataset.kind) { var on = t.getAttribute('aria-checked') !== 'true', K = (s.kinds || []).filter(function (k) { return k !== t.dataset.kind; }); if (on) K.push(t.dataset.kind); K.sort(function (x, y) { return x === 'quotes' ? -1 : 1; });
      if (!K.length) { toast('Păstrează cel puțin una dintre ele.'); return; }
      SB.update('sites', 'id=eq.' + s.id, { kinds: K }).then(function () { s.kinds = K; render(); toast('Salvat.'); }, fail); return; }
    if (t.dataset.plug) { plugToggle(t.dataset.plug); return; }
    if (t.dataset.plcat) { plugCat = t.dataset.plcat; render(); return; }
    if (t.dataset.dns) { domainDialog(t.dataset.dns); return; }
    if (t.dataset.rmdom) { var hn = t.dataset.rmdom; confirmBox('Scoți ' + hn + '?', 'Site-ul nu va mai fi deschis pe acest domeniu. Domeniul rămâne al tău.', 'Scoate', function () { SB.api('domain', { siteId: s.id, hostname: hn, action: 'remove' }).then(function () { boot(); toast('Domeniul a fost scos.'); }, domFail); }); return; }
    if (t.dataset.site) { S.siteId = t.dataset.site; menuOpen = false; draft = null; filter = 'toate'; ofilter = 'toate'; LF = { type: 'toate', st: 'toate', per: 'oricand', from: '', to: '' }; save(); render(); return; }
    if (t.dataset.lead) { openLead(t.dataset.lead); return; }
    if (t.dataset.filter) { filter = t.dataset.filter; render(); return; }
    if (t.dataset.ofilter) { ofilter = t.dataset.ofilter; render(); return; }
    if (t.dataset.ltab) { ltab = t.dataset.ltab; render(); return; }
    if (t.dataset.order) { openOrder(t.dataset.order); return; }
    if (t.dataset.go) { tab = t.dataset.tab || tab; location.hash = '#/' + t.dataset.go; return; }
    if (t.dataset.tab2) { tab = t.dataset.tab2; render(); var tb = $('[data-tab2="' + tab + '"]'), ed = $('.si-ed'); if (tb) tb.focus({ preventScroll: true }); if (ed && ed.getBoundingClientRect().top < 0 || ed && ed.getBoundingClientRect().top > innerHeight * .6) ed.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (t.dataset.dev) { device = t.dataset.dev; render(); return; }
    if (siteClick(t)) return;
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.plq !== undefined) { plugQ = t.value; var pos = t.selectionStart; render(); var n = $('[data-plq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return; }
    if (siteEdit(t)) updateDraftUI();
  });
  document.addEventListener('change', function (e) {
    var t = e.target, s = site();
    if (t.dataset.mup) { matUpload(t); return; }
    if (siteFile(t)) return;
    if (t.name === 'f' && t.form && t.form.id === 'cmf') { var fnm = Array.prototype.map.call(t.files || [], function (x) { return x.name; }); var pn = t.form.querySelector('.cmf-n'); if (pn) pn.textContent = fnm.length ? fnm.length + (fnm.length === 1 ? ' fișier: ' : ' fișiere: ') + fnm.join(', ') : ''; return; }
    if (t.dataset.bchk) { var bp = t.dataset.bchk.split('|'), bb = blkById(ensureDraft(), bp[0]); if (bb) bb.d[bp[1]] = t.checked; updateDraftUI(); return; }
    if (t.dataset.lf) { LF[t.dataset.lf] = t.value; if (t.dataset.lf === 'type') LF.st = 'toate'; render(); var f = $('[data-lf="' + t.dataset.lf + '"]'); if (f) f.focus(); return; }
    if (t.dataset.trole) { var uid = t.dataset.trole; SB.update('memberships', 'org_id=eq.' + s.org + '&user_id=eq.' + uid, { role: t.value }).then(function () { delete cache['team:' + s.org]; toast('Rolul a fost schimbat.'); }, fail); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target, s = site(), btn = f.querySelector('[type=submit]');
    if (f.id === 'lf') { e.preventDefault(); authSubmit(f); return; }
    if (f.id === 'npf') { e.preventDefault(); var np = f.pw.value; if (np.length < 8) { f.querySelector('.lg-msg').textContent = 'Parola are cel puțin 8 caractere.'; return; } btn.disabled = true;
      SB.setPassword(np).then(function () { history.replaceState(null, '', '/app/#/acasa'); toast('Parola a fost schimbată.'); boot(); }, function (er) { btn.disabled = false; f.querySelector('.lg-msg').textContent = authErr(er); }); return; }
    if (!s) return;
    if (f.hasAttribute('data-mtext')) { e.preventDefault(); var tx = f.t.value.trim(); if (!tx) { toast('Scrie câteva rânduri despre firmă.'); return; } btn.disabled = true; matSaveBody('texte', tx).then(function () { btn.disabled = false; }); return; }
    if (f.hasAttribute('data-mdate')) { e.preventDefault(); var o = {}; ['firma', 'cui', 'adresa', 'program', 'tel', 'email'].forEach(function (k) { o[k] = f[k].value.trim().slice(0, 160); });
      if (!o.firma && !o.cui && !o.adresa) { toast('Completează măcar denumirea sau adresa.'); return; } btn.disabled = true; matSaveBody('date', JSON.stringify(o)).then(function () { btn.disabled = false; }); return; }
    if (f.id === 'tf') { e.preventDefault(); var em = f.e.value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { toast('Scrie o adresă de e-mail validă.'); return; } btn.disabled = true;
      SB.api('invite', { siteId: s.id, email: em, role: f.r.value }).then(function (j) { btn.disabled = false; f.reset(); delete cache['team:' + s.org]; render(); toast(j.existing ? em + ' are acum acces.' : 'Am trimis invitația la ' + em + '.'); },
        function (er) { btn.disabled = false; toast(er && er.code === 'member' ? 'Persoana are deja acces.' : er && er.code === 'not_configured' ? 'Invitațiile nu sunt încă pornite pe server.' : er && er.code === 'forbidden' ? 'Doar administratorii pot invita.' : 'Nu am putut trimite invitația.'); }); return; }
    if (f.id === 'cmf') { e.preventDefault(); sendChange(f, btn); return; }
    if (f.id === 'hf') { e.preventDefault(); var v = f.t.value.trim(); if (v.length < 3) { toast('Scrie pe scurt ce ai nevoie.'); return; } btn.disabled = true;
      SB.insert('tickets', { org_id: s.org, site_id: s.id, subject: v.slice(0, 200).replace(/\s+/g, ' ') }).then(function (tk) { return SB.insert('ticket_messages', { ticket_id: tk[0].id, body: v }); })
        .then(function () { delete cache['tk:' + s.org]; render(); toast('Am primit cererea. Îți răspundem în curând.'); }, function (er) { btn.disabled = false; fail(er); }); return; }
    if (f.id === 'pf') { e.preventDefault(); var nm = f.n.value.trim().slice(0, 80); btn.disabled = true;
      SB.update('profiles', 'id=eq.' + S.me.id, { full_name: nm }).then(function () { S.me.name = nm; btn.disabled = false; render(); toast('Numele a fost salvat.'); }, function (er) { btn.disabled = false; fail(er); }); return; }
    if (f.id === 'pwf') { e.preventDefault(); var pw = f.pw.value; if (pw.length < 8) { toast('Parola are cel puțin 8 caractere.'); return; } btn.disabled = true;
      SB.setPassword(pw).then(function () { btn.disabled = false; f.reset(); toast('Parola a fost schimbată.'); }, function (er) { btn.disabled = false; toast(authErr(er)); }); return; }
    if (f.id === 'of') { e.preventDefault(); var on2 = f.n.value.trim(); if (on2.length < 2) { toast('Scrie numele firmei.'); return; } btn.disabled = true;
      Promise.all([SB.update('orgs', 'id=eq.' + s.org, { name: on2 }), SB.update('sites', 'id=eq.' + s.id, { name: on2 })]).then(function () { s.name = on2; btn.disabled = false; render(); toast('Numele firmei a fost salvat.'); }, function (er) { btn.disabled = false; fail(er); }); return; }
  });
  addEventListener('hashchange', function () { menuOpen = false; if (SB.fromLink && location.hash.indexOf('access_token=') > -1) { boot(); return; } render(); window.scrollTo(0, 0); });
  boot();
})();
