/* OHI Design (demo), optional helper for people who don't know where to start (#gust): the visitor types the business name, taps the design they like in 8 pairs, and gets a direction
   drawn for a website, a profile, an assistant and an ad. All drawings are made here from one small "taste" object.
   A finished result lives in the link itself (#r=...), so OHI can open exactly what the visitor saw. */
(function () {
  'use strict';
  var root = document.getElementById('studio'); if (!root) return;
  var HOOK = 'https://hook.eu2.make.com/pjyknr3dp5tb8b5stpbit53yqluizecy', LIVE = /(^|\.)vercel\.app$|\.ro$/.test(location.hostname);
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = Date.now();
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var DOM = {
    salon: { l: 'Salon sau estetică', n: 'Salon Mira', h: 'O oră doar pentru tine.', c: 'Programează-te', i: ['Tuns', 'Vopsit', 'Coafat', 'Manichiură'] },
    food: { l: 'Restaurant sau cafenea', n: 'Bistro Nord', h: 'Masa e gata. Voi veniți?', c: 'Rezervă o masă', i: ['Supe', 'Paste', 'La grătar', 'Desert'] },
    shop: { l: 'Magazin', n: 'Casa Lina', h: 'Lucruri alese cu grijă.', c: 'Vezi produsele', i: ['Noutăți', 'Cadouri', 'Pentru casă', 'Reduceri'] },
    work: { l: 'Construcții sau meserii', n: 'Atelier Pop', h: 'Facem treaba bine, din prima.', c: 'Cere o ofertă', i: ['Reparații', 'Renovări', 'Montaj', 'Urgențe'] },
    care: { l: 'Sănătate', n: 'Cabinet Alba', h: 'Ai grijă de tine. Te ajutăm noi.', c: 'Programează-te', i: ['Consultații', 'Analize', 'Tratament', 'Control'] },
    other: { l: 'Altceva', n: 'Firma ta', h: 'Ne bucurăm că ești aici.', c: 'Scrie-ne', i: ['Servicii', 'Despre noi', 'Prețuri', 'Contact'] } };
  var NEED = { web: 'Website', prof: 'Profil social', bot: 'Asistent pentru site', ad: 'Reclame' };
  var AX = ['dark', 'serif', 'warm', 'loud', 'img', 'round', 'dense', 'play'];
  var WORD = { dark: ['luminos', 'întunecat'], serif: ['modern', 'elegant'], warm: ['rece', 'cald'], loud: ['discret', 'îndrăzneț'], img: ['cu text mare', 'cu imagini mari'], round: ['cu linii drepte', 'rotunjit'], dense: ['aerisit', 'plin de detalii'], play: ['serios', 'jucăuș'] };
  var TONE = { cald: ['Cald', 'Bună! Mă bucur că ai venit. Cu ce te ajut?'], elegant: ['Elegant', 'Bine ați venit. Vă ajut cu plăcere.'], amuzant: ['Amuzant', 'Salut! Eu nu dorm niciodată. Ce căutăm azi?'], direct: ['Direct', 'Salut. Preț, program sau programare?'] };
  var st = { n: '', d: '', w: [], s: {}, t: 'cald' }, seq = [];

  /* ---------- taste -> colours, type, shape ---------- */
  function look(s) {
    var d = s.dark > 0, w = s.warm > 0, l = s.loud > 0, p = s.play > 0, c;
    if (l) c = d ? (w ? ['#4A0E1C', '#FFE9DC', '#FF7A3D', '#7A1B2E'] : ['#12106B', '#EEF0FF', '#C6FF4A', '#2A27A8']) : (w ? ['#FFC23D', '#28140A', '#D4331B', '#FF9A5A'] : ['#BFE3FF', '#0B1A4A', '#2B3CFF', '#8CC4FF']);
    else c = d ? (w ? ['#211713', '#F3E6DA', '#DDA36B', '#3A2A22'] : ['#0E1722', '#E6EEF6', '#7FB2E5', '#1C2A3A']) : (w ? ['#FAEEE6', '#331A14', '#A23B2A', '#F0D6C8'] : ['#F1F5F6', '#14252B', '#1F6F78', '#D5E3E5']);
    if (p && !l) c = [c[0], c[1], d ? '#FF9E7A' : (w ? '#E0527A' : '#6A4DFF'), c[3]];
    var f = s.serif > 0 ? (p ? 'DsFr' : 'DsBo') : p ? 'DsBr' : l ? 'DsAr' : 'DsJo';
    return { bg: c[0], ink: c[1], acc: c[2], soft: c[3], on: lum(c[2]) > .42 ? '#14110E' : '#fff', f: f, r: s.round > 0 ? 1 : 0, k: { DsBo: 1, DsFr: .94, DsBr: .96, DsAr: .88, DsJo: 1 }[f] };
  }
  function lum(h) { var v = [1, 3, 5].map(function (i) { var x = parseInt(h.substr(i, 2), 16) / 255; return x <= .04 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
  var uid = 0;
  /* still-life drawing per kind of business, painted in the design's own colours */
  function art(k, c, v) {
    var a = 'g' + (++uid), g = '<defs><linearGradient id="' + a + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c.soft + '"/><stop offset="1" stop-color="' + c.acc + '" stop-opacity=".62"/></linearGradient><linearGradient id="' + a + 'b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + c.acc + '"/><stop offset="1" stop-color="' + c.ink + '"/></linearGradient><radialGradient id="' + a + 'c" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="' + c.bg + '"/></radialGradient></defs>';
    var A = 'url(#' + a + ')', B = 'url(#' + a + 'b)', C = 'url(#' + a + 'c)', I = c.ink, R = c.acc, S = c.soft, sh = function (x, y, w) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + w * .13 + '" fill="' + I + '" opacity=".2"/>'; }, tb = '<rect y="232" width="400" height="68" fill="' + I + '" opacity=".13"/>';
    var P = {
      salon: '<path d="M118 236V120a72 72 0 0 1 144 0v116z" fill="' + B + '"/><path d="M130 236V122a60 60 0 0 1 120 0v114z" fill="' + C + '"/><path d="M150 214 226 96" stroke="#fff" stroke-width="9" opacity=".75"/>' + tb + sh(306, 252, 40) + '<rect x="282" y="172" width="48" height="80" rx="9" fill="' + R + '"/><rect x="297" y="146" width="18" height="28" fill="' + I + '"/>' + sh(82, 254, 32) + '<circle cx="82" cy="226" r="28" fill="' + C + '"/>',
      food: '<circle cx="206" cy="152" r="112" fill="' + C + '"/><circle cx="206" cy="152" r="84" fill="none" stroke="' + I + '" stroke-opacity=".16" stroke-width="3"/><path d="M150 158a56 56 0 0 1 112 0c0 26-112 26-112 0z" fill="' + B + '"/><circle cx="184" cy="138" r="13" fill="' + R + '"/><circle cx="222" cy="128" r="16" fill="' + S + '"/><path d="M226 150c20-46 50-44 58-40-4 34-30 50-58 40z" fill="' + R + '"/><rect x="50" y="62" width="9" height="180" rx="4" fill="' + I + '"/><path d="M40 62v46q0 14 14 14t14-14V62" fill="none" stroke="' + I + '" stroke-width="6"/><path d="M350 62q18 40 0 92v88h-9V62z" fill="' + I + '"/>',
      shop: tb + sh(170, 252, 92) + '<path d="M86 116h160l14 136H72z" fill="' + B + '"/><path d="M126 130V96a40 40 0 0 1 80 0v34" fill="none" stroke="' + I + '" stroke-width="8"/><circle cx="166" cy="186" r="25" fill="' + C + '"/>' + sh(312, 254, 46) + '<rect x="272" y="182" width="80" height="72" fill="' + C + '"/><path d="M272 208h80M312 182v72" stroke="' + R + '" stroke-width="10"/><path d="M312 182c-34-32-40 4 0 0 40 4 34-32 0 0" fill="' + R + '"/>',
      work: '<circle cx="316" cy="82" r="38" fill="' + C + '"/><path d="M56 254V146l104-78 104 78v108z" fill="' + C + '"/><path d="M36 156 160 60l124 96" fill="none" stroke="' + I + '" stroke-width="17"/><rect x="138" y="176" width="46" height="78" fill="' + B + '"/><rect x="86" y="170" width="34" height="34" fill="' + S + '"/><rect x="202" y="170" width="34" height="34" fill="' + S + '"/>' + tb + '<path d="M296 254l24-134M344 254l-10-134M300 232h43M305 204h36M310 176h29M314 148h24" stroke="' + R + '" stroke-width="8" fill="none"/>',
      care: '<circle cx="152" cy="146" r="92" fill="' + C + '"/><path d="M128 84h48v38h38v48h-38v38h-48v-38H90v-48h38z" fill="' + R + '"/>' + tb + sh(306, 254, 40) + '<path d="M276 194h60l-8 60h-44z" fill="' + B + '"/><path d="M306 194c-4-62-54-70-54-70-2 42 22 64 54 70zM306 194c0-74 44-94 44-94 14 48-12 82-44 94z" fill="' + I + '" opacity=".85"/>',
      other: '<path d="M52 254V134a62 62 0 0 1 124 0v120z" fill="' + B + '"/><path d="M80 254V140a34 34 0 0 1 68 0v114z" fill="' + S + '"/>' + tb + '<path d="M200 254v-36h42v-36h42v-36h64v108z" fill="' + C + '"/>' + sh(312, 146, 24) + '<circle cx="312" cy="116" r="30" fill="' + R + '"/><circle cx="222" cy="198" r="19" fill="' + I + '"/>' };
    var vb = v ? { 1: '40 60 210 200', 2: '210 90 160 170', 3: '100 90 150 140', 4: '180 60 200 180' }[v] : '0 0 400 300';
    return '<svg class="art" viewBox="' + vb + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + g + '<rect width="400" height="300" fill="' + A + '"/>' + P[k] + '</svg>';
  }
  function vars(c) { return '--bg:' + c.bg + ';--in:' + c.ink + ';--ac:' + c.acc + ';--so:' + c.soft + ';--on:' + c.on + ';--ff:' + c.f + ';--k:' + c.k + ';--rd:' + c.r; }
  function name() { return st.n || DOM[st.d || 'other'].n; }
  function web(s, nm) {
    var c = look(s), k = st.d || 'other', D = DOM[k], n = esc(nm || name()), b = '<i class="d-b">' + D.c + '</i>', h = '<b class="d-h">' + D.h + '</b>', nl = (nm || name()).length;
    var bar = '<span class="d-bar"><em>' + n + '</em><span>' + D.i[0] + '</span><span>' + D.i[1] + '</span></span>', m;
    if (s.dense > 0) m = '<span class="d-main l-dense"><span class="d-tx">' + h + b + '</span><span class="d-gr">' + D.i.map(function (x, i) { return '<span><span class="ph">' + art(k, c, i + 1) + '</span><small>' + x + '</small></span>'; }).join('') + '</span></span>';
    else if (s.img > 0) m = '<span class="d-main l-photo"><span class="ph">' + art(k, c) + '</span><span class="d-tx">' + h + b + '</span></span>';
    else if (s.img < 0) m = '<span class="d-main l-type"><b class="d-big" style="--n:' + Math.max(5, Math.min(nl, 22)) + '">' + n + '</b><span class="d-row">' + h + b + '</span></span>';
    else m = '<span class="d-main l-split"><span class="d-tx">' + h + b + '</span><span class="ph">' + art(k, c) + '</span></span>';
    return '<span class="ds' + (s.play > 0 ? ' is-play' : '') + (s.loud > 0 ? ' is-loud' : '') + '" style="' + vars(c) + '" aria-hidden="true">' + bar + m + '</span>';
  }
  function prof(s) { var c = look(s), k = st.d || 'other', D = DOM[k], n = name(); return '<span class="ds pf" style="' + vars(c) + '" aria-hidden="true"><span class="pf-c">' + art(k, c) + '</span><span class="pf-a">' + esc(n.trim().charAt(0).toUpperCase()) + '</span><b>' + esc(n) + '</b><span class="pf-g"><i class="q1"><b>' + D.h + '</b></i><i>' + art(k, c, 3) + '</i><i class="q3"><b>' + D.i[0] + '</b></i></span></span>'; }
  function ad(s) { var c = look(s), k = st.d || 'other', D = DOM[k]; return '<span class="ds adv" style="' + vars(c) + '" aria-hidden="true"><b class="d-h">' + D.h + '</b><span class="ph">' + art(k, c) + '</span><span class="ad-f"><em>' + esc(name()) + '</em><i class="d-b">' + D.c + '</i></span></span>'; }
  /* the assistant: the first letter of the name, alive */
  function bot(s) { var c = look(s), L = esc(name().trim().charAt(0).toUpperCase()), sq = s.round > 0 ? 46 : 14;
    var body = s.play > 0 ? '<path d="M60 6c14 0 18 10 28 14s22 4 26 17-6 20-6 31 2 24-10 31-19-1-30 3-19 13-31 8-10-18-17-27S6 62 10 49s18-14 25-23S46 6 60 6z" fill="var(--ac)"/>' : '<rect x="8" y="8" width="104" height="104" rx="' + sq + '" fill="var(--ac)"/>';
    return '<span class="ds bt" style="' + vars(c) + '"><svg class="bt-c" viewBox="0 0 120 120" aria-hidden="true">' + body + '<text x="60" y="103" text-anchor="middle" font-size="42" fill="var(--on)" style="font-family:var(--ff),sans-serif;font-weight:800">' + L + '</text><g class="eyes"><circle cx="42" cy="44" r="14" fill="#fff"/><circle cx="78" cy="44" r="14" fill="#fff"/><g class="pu"><circle cx="42" cy="44" r="6.5" fill="#14110E"/><circle cx="78" cy="44" r="6.5" fill="#14110E"/></g></g></svg><span class="bt-m">' + TONE[st.t][1] + '</span><span class="bt-r"><i>' + DOM[st.d || 'other'].c + '</i><i>Program</i></span></span>'; }

  /* ---------- screens ---------- */
  var stage = document.createElement('div'); stage.className = 'su';
  function show(html, cls, focus) { if (stage.parentNode !== root) { root.innerHTML = ''; root.appendChild(stage); } stage.className = 'su ' + cls; stage.innerHTML = html.replace(/(>[^<]*?)?\b(ce-ți|să-l|Ia-o)(?=[\s.?,<])/g, function (m, a, w) { return (a || '') + '<span class="nb">' + w + '</span>'; }); if (focus !== false) { var h = stage.querySelector('h1,h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } if (root.getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); } }
  var DEMO = '<span class="demo">Demo</span>', timer = 0;
  var REEL = [{ warm: 1, serif: 1, img: 1 }, { dark: 1, loud: 1, play: 1, round: 1, img: -1 }, { serif: -1, img: 0, round: 1 }, { dark: 1, warm: 1, serif: 1, img: 0 }, { loud: 1, warm: 1, img: -1 }, { loud: 1, play: 1, round: 1, dense: 1 }];

  function start(f) {
    var doms = ['salon', 'food', 'shop', 'work', 'care'], i = 0;
    show('<div class="s0-t"><h1>Arată-ne ce-ți place. <span class="nb">Noi îl facem.' + DEMO + '</span></h1><p>Nu trebuie să știi să explici. Scrie numele afacerii și atinge designul care îți place mai mult. La final îl poți edita cum vrei.</p>' +
      '<form class="s0-f" novalidate><label for="dnm">Numele afacerii tale</label><div><input id="dnm" maxlength="26" autocomplete="organization" placeholder="ex. Salon Mira" value="' + esc(st.n) + '"><button type="submit">Începe</button></div><p class="er" role="status"></p></form></div><div class="s0-r" aria-hidden="true"></div>', 's0', f);
    var r = stage.querySelector('.s0-r'), inp = stage.querySelector('#dnm');
    function next() { if (!r.isConnected) return clearInterval(timer); var o = r.lastElementChild, e = document.createElement('div'); st.d = inp.value ? 'other' : doms[i % 5]; e.innerHTML = web(REEL[i % REEL.length], inp.value.trim()); st.d = ''; r.appendChild(e); if (o) setTimeout(function () { o.remove(); }, 900); i++; }
    clearInterval(timer); next(); if (!still) timer = setInterval(function () { if (!document.hidden) next(); }, 2600);
    inp.addEventListener('input', function () { r.querySelectorAll('.d-bar em,.d-big').forEach(function (e) { e.textContent = inp.value.trim() || 'Firma ta'; if (e.classList.contains('d-big')) e.style.setProperty('--n', Math.max(5, Math.min(e.textContent.length, 22))); }); });
    stage.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value.trim(); if (v.length < 2) { stage.querySelector('.er').textContent = 'Scrie numele, ca să-l punem pe designuri.'; inp.focus(); return; } st.n = v; clearInterval(timer); about(); });
  }
  function about() {
    show('<h2>Ce face ' + esc(st.n) + '?</h2><div class="ch" data-g="d">' + Object.keys(DOM).map(function (k) { return '<button type="button" data-v="' + k + '" aria-pressed="' + (st.d === k) + '">' + DOM[k].l + '</button>'; }).join('') + '</div><h3>De ce ai nevoie? <small>Poți alege mai multe.</small></h3><div class="ch" data-g="w">' + Object.keys(NEED).map(function (k) { return '<button type="button" data-v="' + k + '" aria-pressed="' + (st.w.indexOf(k) > -1) + '">' + NEED[k] + '</button>'; }).join('') + '</div><p class="er" role="status"></p><div class="nx"><button type="button" class="bk">Înapoi</button><button type="button" class="go">Arată-mi designurile</button></div>', 's1');
    stage.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var g = b.parentNode.dataset.g, v = b.dataset.v;
      if (g === 'd') { st.d = v; b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }
      else if (g === 'w') { var i = st.w.indexOf(v); if (i > -1) st.w.splice(i, 1); else st.w.push(v); b.setAttribute('aria-pressed', i < 0); }
      else if (b.className === 'bk') { stage.onclick = null; start(); }
      else if (b.className === 'go') { if (!st.d || !st.w.length) { stage.querySelector('.er').textContent = !st.d ? 'Alege ce faci, ca să potrivim designurile.' : 'Alege măcar un lucru de care ai nevoie.'; return; } stage.onclick = null; seq = []; st.s = {}; duel(0); } };
  }
  /* what is not known yet varies from pair to pair, but stays the same inside a pair, so only one thing is compared */
  var BASE = [{ img: 0, serif: 1, warm: 1 }, { img: -1, warm: 1 }, { img: 0, loud: 1 }, { img: 0 }, {}, {}, { img: 0 }, { round: 1 }];
  var FORCE = { 5: { img: 0 } }; /* corners can only be judged with a picture in view */
  function duel(i) {
    if (i >= AX.length) return st.w.indexOf('bot') > -1 ? tone() : result();
    var ax = AX[i], mk = function (v) { return Object.assign({}, BASE[i], st.s, FORCE[i] || {}, (function () { var o = {}; o[ax] = v; return o; })()); }, flip = (i * 7 + st.n.length) % 2, a = flip ? 1 : -1, busy = false;
    show('<div class="du-h"><h2>Care îți place mai mult?</h2><span aria-live="polite">' + (i + 1) + ' din ' + AX.length + '</span></div><div class="du"><button type="button" data-v="' + a + '" aria-label="Primul design, ' + WORD[ax][a > 0 ? 1 : 0] + '">' + web(mk(a)) + '</button><button type="button" data-v="' + (-a) + '" aria-label="Al doilea design, ' + WORD[ax][a > 0 ? 0 : 1] + '">' + web(mk(-a)) + '</button></div><div class="nx"><button type="button" class="bk">Înapoi</button><button type="button" class="no">Niciunul</button></div>', 's2');
    stage.onclick = function (e) { var b = e.target.closest('button'); if (!b || busy) return; if (b.className === 'bk') { stage.onclick = null; if (!i) return about(); delete st.s[AX[i - 1]]; return duel(i - 1); }
      var v = b.className === 'no' ? 0 : +b.dataset.v; st.s[ax] = v; busy = true; if (v) { b.classList.add('win'); b.parentNode.classList.add('done'); } else stage.querySelector('.du').classList.add('nope');
      setTimeout(function () { stage.onclick = null; duel(i + 1); }, still ? 0 : 520); };
  }
  function tone() {
    show('<h2>Cum să vorbească asistentul tău?</h2><div class="tn"><div class="tn-b">' + bot(st.s) + '</div><div class="ch" data-g="t">' + Object.keys(TONE).map(function (k) { return '<button type="button" data-v="' + k + '" aria-pressed="' + (st.t === k) + '">' + TONE[k][0] + '</button>'; }).join('') + '</div></div><div class="nx"><button type="button" class="bk">Înapoi</button><button type="button" class="go">Vezi direcția ta</button></div>', 's3');
    stage.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.v) { st.t = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); var m = stage.querySelector('.bt-m'); m.textContent = TONE[st.t][1]; m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); }
      else if (b.className === 'bk') { stage.onclick = null; delete st.s.play; duel(AX.length - 1); } else { stage.onclick = null; result(); } };
  }
  function taste() { return AX.filter(function (a) { return st.s[a]; }).map(function (a) { return WORD[a][st.s[a] > 0 ? 1 : 0]; }); }
  function pack() { var j = JSON.stringify({ n: st.n, d: st.d, w: st.w, s: AX.map(function (a) { return (st.s[a] || 0) + 1; }).join(''), t: st.t }); return btoa(unescape(encodeURIComponent(j))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unpack(h) { try { var o = JSON.parse(decodeURIComponent(escape(atob(h.replace(/-/g, '+').replace(/_/g, '/'))))); if (typeof o.n !== 'string' || !DOM.hasOwnProperty(o.d) || !/^[012]{8}$/.test(o.s) || !Array.isArray(o.w)) return false;
    st = { n: o.n.slice(0, 26), d: o.d, w: o.w.filter(function (x) { return NEED.hasOwnProperty(x); }), t: TONE.hasOwnProperty(o.t) ? o.t : 'cald', s: {} }; AX.forEach(function (a, i) { st.s[a] = +o.s[i] - 1; }); return true; } catch (e) { return false; } }

  /* the chosen direction as a normal, fully editable design (one page per need) */
  function toDoc() {
    var c = look(st.s), D = DOM[st.d], n = name(), f = { DsBo: 5, DsFr: 6, DsBr: 4, DsAr: 3, DsJo: 0 }[c.f], k = c.k, R = c.r, d = { n: n, fm: 'Site', w: 1280, h: 800, im: {}, pg: [] };
    var pic = function (v) { var i = 'a' + (v || 0); d.im[i] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art(st.d, c, v).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" ')); return i; };
    var T = function (x, y, w, s, t, ff, col, al) { return { t: 'text', x: x, y: y, w: w, s: s, tx: t, f: ff == null ? 0 : ff, c: col || c.ink, al: al || 'left', lh: 1.06 }; }, B = function (x, y, w, h, s) { return { t: 'btn', x: x, y: y, w: w, h: h, tx: D.c, f: 0, s: s, c: c.on, b: c.acc, rd: R ? h / 2 : 0 }; };
    var e = [], bar = [T(56, 34, 500, 38, n, f), T(760, 42, 464, 24, D.i[0] + '      ' + D.i[1], 1, c.ink, 'right')];
    if (st.s.dense > 0) { e.push(T(56, 270, 470, 72 * k, D.h, f), B(56, 520, 250, 66, 26)); D.i.forEach(function (t, i) { var x = 600 + (i % 2) * 320, y = 116 + (i > 1 ? 330 : 0); e.push({ t: 'img', src: pic(i + 1), x: x, y: y, w: 300, h: 270, rd: R * 30 }, T(x, y + 280, 300, 24, t, 0)); }); }
    else if (st.s.img > 0) e.push({ t: 'img', src: pic(0), x: 0, y: 108, w: 1280, h: 692 }, { t: 'shape', k: 'rect', x: 48, y: 500, w: 720, h: 250, b: c.bg, rd: R * 36 }, T(92, 534, 640, 62 * k, D.h, f), B(92, 660, 230, 60, 25));
    else if (st.s.img < 0) e.push(T(56, 330, 1180, Math.min(230, 1900 / Math.max(5, n.length)) * k, n, f, c.acc), T(56, 660, 620, 46 * k, D.h, f), B(974, 672, 250, 70, 27));
    else e.push({ t: 'img', src: pic(0), x: 650, y: 108, w: 630, h: 692, rd: R * 60 }, T(56, 290, 540, 80 * k, D.h, f), B(56, 520, 260, 70, 27));
    d.pg.push({ b: c.bg, els: bar.concat(e) }); return d;
  }

  function result(shared) {
    var w = taste(), txt = w.length ? w.slice(0, -1).join(', ') + (w.length > 1 ? ' și ' : '') + w[w.length - 1] : 'încă nedecis', c = look(st.s), code = pack();
    if (!shared) history.replaceState(null, '', '#r=' + code);
    show('<div class="re-h"><h2>Așa ar putea arăta ' + esc(st.n) + '.' + DEMO + '</h2><p>Îți place un design ' + txt + '.</p><button type="button" class="go ed">Deschide-l și editează-l</button></div><div class="re-w">' + web(st.s) + '</div><div class="re-g n' + st.w.filter(function (x) { return x !== 'web'; }).length + '">' + (st.w.indexOf('prof') > -1 ? '<figure>' + prof(st.s) + '<figcaption>Profil social</figcaption></figure>' : '') + (st.w.indexOf('bot') > -1 ? '<figure>' + bot(st.s) + '<figcaption>Asistentul site-ului</figcaption></figure>' : '') + (st.w.indexOf('ad') > -1 ? '<figure>' + ad(st.s) + '<figcaption>Reclamă</figcaption></figure>' : '') + '</div>' +
      '<div class="re-c" aria-label="Culorile alese">' + [c.bg, c.soft, c.acc, c.ink].map(function (x) { return '<span style="background:' + x + ';color:' + (lum(x) > .3 ? '#14110E' : '#fff') + '">' + x + '</span>'; }).join('') + '</div>' +
      '<div class="re-f"><div><h2>Vrei să-l facem pe bune?</h2><p>Ce vezi aici e un demo făcut automat, ca să înțelegem ce-ți place. Designul final îl facem noi, cu pozele și textele tale. Îți spunem prețul înainte să începem.</p><button type="button" class="ag">Ia-o de la capăt</button></div>' +
      '<form novalidate><label>Numele tău<input name="name" autocomplete="name" maxlength="80"></label><label>Telefon<input name="tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="07xx xxx xxx"></label><label>Site sau pagină veche <small>(opțional)</small><input name="site" inputmode="url" maxlength="160" placeholder="ex. facebook.com/firma"></label><label>Altceva important <small>(opțional)</small><textarea name="msg" rows="2" maxlength="600"></textarea></label><input class="fm-hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit">Trimite direcția mea</button><p class="er" role="status" aria-live="polite"></p><p class="nt">Folosim datele doar ca să te contactăm despre această cerere. <a href="/confidentialitate">Confidențialitate</a></p></form></div>', 's4', !shared);
    stage.querySelector('.go.ed').onclick = function () { history.replaceState(null, '', location.pathname); window.ohiEditor.open(toDoc()); };
    stage.querySelector('.ag').onclick = function () { history.replaceState(null, '', location.pathname + '#gust'); st = { n: st.n, d: '', w: [], s: {}, t: 'cald' }; start(); };
    var f = stage.querySelector('form'), sent = false;
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); if (sent) return; var g = function (n) { return f.elements[n].value.trim(); }, er = f.querySelector('.er'), say = function (t, el) { er.textContent = t; if (el) el.focus(); };
      if (g('name').length < 2) return say('Scrie-ne numele tău.', f.elements.name); if (g('tel').replace(/\D/g, '').length < 9) return say('Lasă un număr de telefon complet, ca să te putem suna.', f.elements.tel);
      var ok = function () { sent = true; f.innerHTML = '<p class="ty" role="status" tabindex="-1">Mulțumim, ' + esc(g0) + '! Avem direcția ta și te sunăm, de obicei în aceeași zi.' + (LIVE ? '' : ' (previzualizare: nu s-a trimis nimic)') + '</p>'; f.firstChild.focus(); }, g0 = g('name').split(' ')[0];
      if (g('company') || Date.now() - t0 < 2500) return ok();
      var need = st.w.map(function (x) { return NEED[x]; }).join(', '), data = new URLSearchParams({ created_at: new Date().toISOString(), source: 'site-design', request_id: 'OHI-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(), name: g('name'), business: st.n, phone: g('tel'), email: '', business_type: DOM[st.d].l, website: g('site'), need: 'OHI Design · ' + need,
        message: 'Vrea: ' + need + '\nÎi place: ' + txt + (st.w.indexOf('bot') > -1 ? '\nAsistent: ton ' + TONE[st.t][0].toLowerCase() : '') + '\nCulori: ' + [c.bg, c.soft, c.acc, c.ink].join(' ') + (g('msg') ? '\nMesaj: ' + g('msg') : '') + '\nVezi designul: ' + location.origin + '/design#r=' + code, page: '/design' });
      if (!LIVE) { console.log('[OHI design] preview, not sent:', Object.fromEntries(data)); return ok(); }
      var b = f.querySelector('button'); b.disabled = true; b.textContent = 'Se trimite…';
      try { var ct = new AbortController(), tm = setTimeout(function () { ct.abort(); }, 15000), r = await fetch(HOOK, { method: 'POST', body: data, signal: ct.signal }); clearTimeout(tm); if (!r.ok) throw 0; ok(); }
      catch (x) { b.disabled = false; b.textContent = 'Trimite direcția mea'; say('Nu s-a putut trimite. Sună-ne la 0740 267 706.'); }
    });
  }
  /* the assistant's eyes follow the pointer / finger */
  addEventListener('pointermove', function (e) { document.querySelectorAll('.pu').forEach(function (p) { var r = p.ownerSVGElement.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * .37, l = Math.hypot(x, y) || 1, k = Math.min(1, l / 90) * 6; p.setAttribute('transform', 'translate(' + (x / l * k).toFixed(1) + ' ' + (y / l * k).toFixed(1) + ')'); }); }, { passive: true });
  function boot() { var m = location.hash.match(/^#r=([\w-]+)$/); if (m && unpack(m[1])) result(true); else if (m || location.hash === '#gust') start(false); }
  addEventListener('hashchange', boot); boot();
})();
