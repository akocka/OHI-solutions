/* OHI website: live demo in the hero (the real OHI engine builds a site) + phone menu. */
(function () {
  'use strict';
  var M = window.OHIModel;
  var $ = function (q) { return document.querySelector(q); };
  var $$ = function (q) { return [].slice.call(document.querySelectorAll(q)); };

  /* phone menu */
  var mb = $('.hd-m'), mn = $('#mnav');
  if (mb) mb.addEventListener('click', function () { var o = mb.getAttribute('aria-expanded') !== 'true'; mb.setAttribute('aria-expanded', o); mn.hidden = !o; document.body.classList.toggle('mopen', o); });
  if (mn) mn.addEventListener('click', function (e) { if (e.target.closest('a')) { mb.setAttribute('aria-expanded', 'false'); mn.hidden = true; document.body.classList.remove('mopen'); } });
  var hd = $('#hd'); addEventListener('scroll', function () { hd.classList.toggle('sc', scrollY > 8); }, { passive: true });

  if (!M || !$('#dfr')) return;
  var KINDS = {
    salon: { prompt: 'Salon de înfrumusețare numit „Salonul Tău” din Târgu Mureș, programări online', url: 'salonul-tau.ro', hero: 'h-editorial', pals: ['roz', 'lut', 'grafit', 'noapte'], words: 'Tunsori · Coafuri · Vopsit · Tratamente · Manichiură' },
    pensiune: { prompt: 'Pensiunea „Casa din Deal” din Sovata, camere și mic dejun', url: 'casadindeal.ro', hero: 'h-gradient', pals: ['padure', 'lut', 'mare', 'noapte'], words: 'Camere · Mic dejun · Liniște · Pădure · Lacul Ursu' },
    restaurant: { prompt: 'Restaurant numit „La Masă” din Cluj, rezervări', url: 'lamasa.ro', hero: 'h-minimal', pals: ['noapte', 'lut', 'roz', 'padure'], words: 'Prânz · Cină · Rezervări · Terasă · Meniul zilei' },
    auto: { prompt: 'Service auto numit „Auto Plus” din Reghin, programări', url: 'autoplus.ro', hero: 'h-gradient', pals: ['mare', 'grafit', 'noapte', 'lut'], words: 'Revizii · Frâne · Diagnoză · Anvelope · ITP' },
    atelier: { prompt: 'Atelier de tâmplărie numit „Lemn Bun” din Reghin, mobilier la comandă', url: 'lemnbun.ro', hero: 'h-editorial', pals: ['lut', 'padure', 'grafit', 'mare'], words: 'Bucătării · Dulapuri · Mese · Uși · La comandă' }
  };
  var state = { kind: 'salon', pal: null, mo: 'lively' }, win = null, win2 = null, model = null;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, tt = 0;
  function mirror() { if (!win2 || !win2.OHIRender || !model) return; var m2 = JSON.parse(JSON.stringify(model)); m2.brand.motion = 'calm'; win2.OHIRender.render(m2, { replay: false, keepTitle: true, siteId: 'demo2' }); setTimeout(function () { [].forEach.call(win2.document.querySelectorAll('.an'), function (e) { e.classList.add('in'); }); }, 60); }
  function type(txt) { var el = $('#ask'); if (!el) return; clearInterval(tt); if (still) { el.textContent = txt; return; } var i = 0; el.textContent = ''; tt = setInterval(function () { i += 2; el.textContent = txt.slice(0, i); if (i >= txt.length) clearInterval(tt); }, 28); }

  function build() {
    var K = KINDS[state.kind], m = M.generate(K.prompt, false);
    var pal = M.PALETTES.filter(function (p) { return p.id === (state.pal || K.pals[0]); })[0] || M.PALETTES[0];
    m.brand.palette = pal.id; m.brand.colors = JSON.parse(JSON.stringify(pal.colors)); m.brand.motion = state.mo;
    var c = m.brand.colors, src = m.blocks.filter(function (b) { return b.type === 'hero'; })[0];
    var hero = M.PRESETS.filter(function (p) { return p.id === K.hero; })[0].make(m.brand.name);
    hero.d.kicker = src.d.kicker; hero.d.title = src.d.title; hero.d.text = src.d.text; hero.d.btn = src.d.btn; hero.d.btn2 = src.d.btn2;
    if (hero.s.bgType === 'gradient') { hero.s.g1 = c.accent; hero.s.g2 = c.dark; }
    hero.e = hero.e || {}; hero.e.img = { hide: 1 };
    var keep = m.blocks.filter(function (b) { return ['nav', 'features', 'prices', 'faq', 'cta', 'footer'].indexOf(b.type) > -1; });
    var band = M.block('marquee', { words: K.words, speed: '34' }, { bg: 'accent' });
    var steps = M.PRESETS.filter(function (p) { return p.id === 'st-row'; })[0].make(m.brand.name);
    var cta = M.PRESETS.filter(function (p) { return p.id === 'c-gradient'; })[0].make(m.brand.name);
    cta.d = keep.filter(function (b) { return b.type === 'cta'; })[0].d; cta.s.g1 = c.accent; cta.s.g2 = c.dark;
    m.blocks = [keep[0], hero, band].concat(keep.filter(function (b) { return b.type === 'features' || b.type === 'prices'; }), [steps, cta], keep.filter(function (b) { return b.type === 'footer'; }));
    return m;
  }
  function draw(replay) {
    if (!win || !win.OHIRender) return;
    model = build(); win.OHIRender.render(model, { replay: replay !== false, keepTitle: true, siteId: 'demo' }); win.scrollTo(0, 0);
    mirror();
    if (replay !== false) type(KINDS[state.kind].prompt);
    $('#url').textContent = KINDS[state.kind].url;
    var K = KINDS[state.kind];
    $('#sw').innerHTML = K.pals.map(function (id) {
      var p = M.PALETTES.filter(function (x) { return x.id === id; })[0];
      return '<button type="button" data-pal="' + id + '" aria-pressed="' + ((state.pal || K.pals[0]) === id) + '" aria-label="Culori ' + p.name + '" title="' + p.name + '" style="--a:' + p.colors.accent + ';--b:' + p.colors.bg + '"></button>';
    }).join('');
  }
  function fit() {
    var v = $('#wv'), f = $('#dfr'); if (!v) return;
    var base = v.clientWidth < 640 ? 390 : 1280, sc = v.clientWidth / base;
    f.style.width = base + 'px'; f.style.transform = 'scale(' + sc + ')'; f.style.height = Math.ceil(v.clientHeight / sc) + 'px';
  }
  $('#demo').addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.kind) { state.kind = t.dataset.kind; state.pal = null; $$('[data-kind]').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); draw(); }
    if (t.dataset.pal) { state.pal = t.dataset.pal; draw(false); }
    if (t.dataset.mo) { state.mo = t.dataset.mo; $$('[data-mo]').forEach(function (b) { b.setAttribute('aria-pressed', b === t); }); draw(); }
  });
  var fr = $('#dfr'), fr2 = $('#dfr2');
  var ready = function () { win = fr.contentWindow; fit(); draw(); };
  if (fr.contentWindow && fr.contentWindow.OHIRender) ready(); else fr.addEventListener('load', ready);
  if (fr2) { var r2 = function () { win2 = fr2.contentWindow; mirror(); dev(); }; if (fr2.contentWindow && fr2.contentWindow.OHIRender) r2(); else fr2.addEventListener('load', r2); }
  addEventListener('resize', fit);

  /* same site on every screen: one device spins from phone to tablet to computer; the real site reflows inside */
  var rx = $('#ecrane'), dv = $('#dv'), front = $('#front'), back = $('#back'), scr = $('#scr'), isl = $('#island'), stand = $('#stand'), neck = $('#neck'), foot = $('#foot'), view = $('#view'), bar = $('#bar'), floor = $('#floor');
  if (!rx) return;
  var steps = $$('.step');
  var cl = function (x, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, x)); }, lerp = function (a, b, x) { return a + (b - a) * x; }, io = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var D = [{ w: 390, h: 844, r: 58, b: 13, isl: 1, st: 0, ry: -16 }, { w: 1112, h: 834, r: 38, b: 24, isl: 0, st: 0, ry: 10 }, { w: 1440, h: 900, r: 16, b: 18, isl: 0, st: 1, ry: -8 }];
  var seg = [[0, .27], [.36, .61], [.72, 1]], mx = 0, my = 0, shownW = 0;
  function phase(p) {
    for (var i = 0; i < 3; i++) { var a = seg[i][0], b = seg[i][1]; if (p <= b || i === 2) return (p < a && i > 0) ? { i: i - 1, t: (p - seg[i - 1][1]) / (a - seg[i - 1][1]) } : { i: i, t: -1, inner: cl((p - a) / (b - a)) }; }
  }
  function dev() {
    var r = rx.getBoundingClientRect(), p = cl(-r.top / (r.height - innerHeight));
    bar.style.width = (p * 100) + '%';
    var st = phase(p), A, B, k, inner;
    if (st.t >= 0) { A = D[st.i]; B = D[st.i + 1]; k = io(cl(st.t)); inner = 1; } else { A = B = D[st.i]; k = 0; inner = st.inner; }
    var cur = st.t >= 0 && k > .5 ? st.i + 1 : st.i, C = D[cur];
    steps.forEach(function (s, i) { s.classList.toggle('on', i === cur); });
    var w = lerp(A.w, B.w, k), h = lerp(A.h, B.h, k), rad = lerp(A.r, B.r, k), b = lerp(A.b, B.b, k), sv = lerp(A.st, B.st, k);
    var vw = view.clientWidth, vh = view.clientHeight || innerHeight * .5, sh = sv * .24 * h;
    var sc = Math.min(vw * .94 / (w + 2 * b), vh * .86 / (h + 2 * b + sh));
    dv.style.width = (w + 2 * b) + 'px'; dv.style.height = (h + 2 * b) + 'px';
    front.style.borderRadius = back.style.borderRadius = rad + 'px';
    scr.style.inset = b + 'px'; scr.style.borderRadius = Math.max(rad - b, 4) + 'px';
    isl.style.top = (b + 12) + 'px'; isl.style.opacity = lerp(A.isl, B.isl, k);
    stand.style.top = (h + 2 * b - 2) + 'px'; stand.style.opacity = sv; stand.style.width = (w * .5) + 'px';
    neck.style.width = (w * .12) + 'px'; neck.style.height = (h * .18 * sv) + 'px'; foot.style.width = (w * .36) + 'px'; foot.style.height = (h * .05) + 'px';
    /* the site inside renders at the real width of the device it is on; it only re-lays out when the device changes */
    if (fr2) { if (shownW !== C.w) { shownW = C.w; fr2.style.width = C.w + 'px'; } var s2 = w / C.w; fr2.style.transform = 'scale(' + s2 + ')'; fr2.style.transformOrigin = '0 0'; fr2.style.height = (h / s2) + 'px';
      if (win2) { var de = win2.document.documentElement, max = Math.max(0, de.scrollHeight - h / s2); win2.scrollTo(0, io(inner) * Math.min(max, h / s2 * 2.2)); } }
    /* it keeps turning with the scroll (a slow sway while showing, a full turn when it changes) and drifts down as you scroll */
    var sway = st.t >= 0 ? 0 : Math.sin(inner * Math.PI * 2) * 22;
    var spin = st.t >= 0 ? 360 * k : 0, ry = lerp(A.ry, B.ry, k) + spin + sway + (still ? 0 : mx * 10), rxv = (st.t >= 0 ? Math.sin(k * Math.PI) * 12 : 4 - inner * 8) + (still ? 0 : -my * 6);
    var drift = (st.t >= 0 ? lerp(1, -1, k) : lerp(-1, 1, inner)) * vh * .05;
    var lift = (st.t >= 0 ? Math.sin(k * Math.PI) * -30 : 0) + (still ? 0 : drift);
    dv.style.transform = 'translate(-50%,-50%) translateY(' + lift + 'px) scale(' + sc + ') rotateX(' + rxv + 'deg) rotateY(' + (still ? 0 : ry) + 'deg)';
    floor.style.opacity = 1 - .5 * Math.sin(k * Math.PI);
  }
  var tick = false, req = function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; dev(); }); } };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
  addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; req(); });
  dev();
})();
