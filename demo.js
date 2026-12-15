/* "Site la comandă": a phone that plays what a custom site does —
   the page loads, a finger taps, buttons load, confirmations appear.
   Three examples (programări, magazin, cerere ofertă), each in its own colours.
   Runs only while on screen; reduced motion shows the finished screen, no movement. */
(function () {
  var box = document.getElementById('cudemo'); if (!box) return;
  var sc = box.querySelector('.dm-sc'), capN = box.querySelector('.dm-n'), capT = box.querySelector('.dm-t');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SPIN = '<i class="dm-spin"></i>', CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7.5"/></svg>';
  var top = function (name) { return '<div class="dm-bar"><i class="dm-logo"></i><b>' + name + '</b><span class="dm-cart"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6 5 3H2"/><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/></svg><em>0</em></span><i class="dm-burger"></i></div>'; };

  var SCREENS = {
    book: { c: '#B4476A', h:
      top('Salon Mira') +
      '<div class="dm-pg"><div class="dm-hero"><i></i></div><p class="dm-h">Programează-te online</p><p class="dm-p">Alegi ziua și ora. Confirmarea vine pe loc.</p>' +
      '<button class="dm-btn" data-t="open"><span>Programează-te</span></button>' +
      '<div class="dm-row"><i></i><i></i><i></i></div></div>' +
      '<div class="dm-sheet"><p class="dm-sh">Joi, 18 iunie</p><div class="dm-slots"><b>10:00</b><b>11:30</b><b data-t="slot">14:30</b><b>16:00</b><b class="off">17:30</b><b>18:00</b></div>' +
      '<button class="dm-btn" data-t="confirm"><span>Confirmă ora</span></button></div>' +
      '<div class="dm-ok"><i>' + CHECK + '</i><b>Te așteptăm joi, la 14:30</b><span>Ne vedem atunci.</span></div>',
      steps: [
        ['Pagina se încarcă', 1500, function () { sc.classList.add('ld'); }],
        ['Conținutul apare lin', 1300, function () { sc.classList.remove('ld'); }],
        ['Clientul apasă „Programează-te”', 900, function () { tap('open'); }],
        ['Se deschide calendarul', 1100, function () { sc.classList.add('sheet'); }],
        ['Alege o oră liberă', 1000, function () { tap('slot', function (el) { el.classList.add('on'); }); }],
        ['Apasă „Confirmă” și se trimite', 1500, function () { tap('confirm', function (el) { load(el); }); }],
        ['Confirmare pe loc', 2600, function () { sc.classList.add('done'); }]
      ] },
    shop: { c: '#2F6B4F', h:
      top('Lemn Bun') +
      '<div class="dm-pg"><p class="dm-h">Produse noi</p><div class="dm-grid">' +
      '<div class="dm-pr"><i></i><b>Masă de cafea</b><span>Stejar masiv</span><button class="dm-btn sm" data-t="add"><span>Adaugă în coș</span></button></div>' +
      '<div class="dm-pr"><i class="k2"></i><b>Raft perete</b><span>Nuc</span><button class="dm-btn sm ghost"><span>Adaugă în coș</span></button></div>' +
      '<div class="dm-pr"><i class="k3"></i><b>Bancă</b><span>Frasin</span><button class="dm-btn sm ghost"><span>Adaugă în coș</span></button></div>' +
      '<div class="dm-pr"><i class="k4"></i><b>Suport plante</b><span>Stejar</span><button class="dm-btn sm ghost"><span>Adaugă în coș</span></button></div></div></div>' +
      '<div class="dm-sheet"><p class="dm-sh">Coșul tău</p><div class="dm-li"><i></i><b>Masă de cafea</b><span>× 1</span></div><div class="dm-li tot"><b>Livrare</b><span>se calculează</span></div>' +
      '<button class="dm-btn" data-t="order"><span>Trimite comanda</span></button></div>' +
      '<div class="dm-ok"><i>' + CHECK + '</i><b>Comanda e trimisă</b><span>Te sunăm pentru livrare.</span></div>',
      steps: [
        ['Magazinul se încarcă', 1500, function () { sc.classList.add('ld'); }],
        ['Produsele apar', 1200, function () { sc.classList.remove('ld'); }],
        ['Clientul apasă „Adaugă în coș”', 1300, function () { tap('add', function (el) { load(el); setTimeout(function () { unload(el, 'Adăugat'); el.classList.add('good'); bump(); }, 900); }); }],
        ['Coșul se actualizează', 1100, function () { tap('cart'); }],
        ['Se deschide coșul', 1100, function () { sc.classList.add('sheet'); }],
        ['Trimite comanda', 1500, function () { tap('order', function (el) { load(el); }); }],
        ['Comanda e confirmată', 2600, function () { sc.classList.add('done'); }]
      ] },
    quote: { c: '#1F5FA8', h:
      top('Construct Plus') +
      '<div class="dm-pg"><div class="dm-hero alt"><i></i></div><p class="dm-h">Cere o ofertă</p><p class="dm-p">Răspundem în aceeași zi lucrătoare.</p>' +
      '<label class="dm-f"><span>Nume</span><em data-ty="Andrei Pop"></em></label>' +
      '<label class="dm-f"><span>Telefon</span><em data-ty="0722 000 000"></em></label>' +
      '<label class="dm-f"><span>Ce lucrare ai?</span><em data-ty="Renovare baie, 6 mp"></em></label>' +
      '<button class="dm-btn" data-t="send"><span>Trimite cererea</span><i class="dm-prog"></i></button></div>' +
      '<div class="dm-ok"><i>' + CHECK + '</i><b>Cererea a ajuns</b><span>Te sunăm azi pentru detalii.</span></div>',
      steps: [
        ['Pagina se încarcă', 1500, function () { sc.classList.add('ld'); }],
        ['Formularul apare', 1100, function () { sc.classList.remove('ld'); }],
        ['Clientul completează', 2600, function () { typeAll(); }],
        ['Apasă „Trimite cererea”', 700, function () { tap('send'); }],
        ['Bara arată cât mai e', 1500, function () { var b = q('[data-t=send]'); b.classList.add('prog'); }],
        ['Cererea e confirmată', 2600, function () { sc.classList.add('done'); }]
      ] }
  };

  var cur = 'book', si = 0, timer = 0, running = false, visible = false, timers = [];
  function q(s) { return sc.querySelector(s); }
  function later(fn, t) { timers.push(setTimeout(fn, t)); }
  function load(el) { el.classList.add('lo'); el.insertAdjacentHTML('beforeend', SPIN); }
  function unload(el, txt) { el.classList.remove('lo'); var s = el.querySelector('.dm-spin'); if (s) s.remove(); el.querySelector('span').textContent = txt; }
  function bump() { var c = q('.dm-cart'); c.querySelector('em').textContent = '1'; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump', 'has'); }
  function typeAll() {
    var fs = sc.querySelectorAll('[data-ty]'), t = 0;
    [].forEach.call(fs, function (f) {
      var s = f.dataset.ty; f.parentNode.classList.add('foc');
      for (var i = 1; i <= s.length; i++) (function (i, f, s) { later(function () { f.textContent = s.slice(0, i); }, t + i * 38); })(i, f, s);
      t += s.length * 38 + 160;
      (function (f) { later(function () { f.parentNode.classList.remove('foc'); }, t - 80); })(f);
    });
  }
  /* the finger moves to a target, presses, then calls back */
  function tap(name, then) {
    var el = name === 'cart' ? q('.dm-cart') : q('[data-t=' + name + ']'), dot = q('.dm-tap'); if (!el || !dot) return;
    var r = el.getBoundingClientRect(), b = sc.getBoundingClientRect(), k = b.width / sc.offsetWidth || 1;
    dot.style.transform = 'translate(' + ((r.left - b.left + r.width / 2) / k - 14) + 'px,' + ((r.top - b.top + r.height / 2) / k - 14) + 'px)';
    dot.classList.add('on');
    later(function () { dot.classList.add('press'); el.classList.add('press'); }, 480);
    later(function () { dot.classList.remove('press'); el.classList.remove('press'); if (then) then(el); }, 680);
  }
  function setCap(i, t) { capN.textContent = i + 1; capT.textContent = t; box.style.setProperty('--dmp', ((i + 1) / SCREENS[cur].steps.length).toFixed(3)); }
  function build(key) {
    timers.forEach(clearTimeout); timers = []; clearTimeout(timer);
    cur = key; si = 0; var S = SCREENS[key];
    sc.className = 'dm-sc dm-' + key; sc.style.setProperty('--dc', S.c);
    sc.innerHTML = S.h + '<i class="dm-tap"></i>';
    if (still) { sc.classList.add('done'); setCap(S.steps.length - 1, S.steps[S.steps.length - 1][0]); return; }
    if (running) next();
  }
  function next() {
    var S = SCREENS[cur];
    if (si >= S.steps.length) { timer = setTimeout(function () { build(cur); }, 400); return; }
    var st = S.steps[si]; setCap(si, st[0]); st[2](); si++;
    timer = setTimeout(next, st[1]);
  }
  function play() { if (running || still) return; running = true; build(cur); }
  function stop() { running = false; clearTimeout(timer); timers.forEach(clearTimeout); timers = []; }

  box.querySelector('.dm-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-dm]'); if (!b) return;
    [].forEach.call(box.querySelectorAll('[data-dm]'), function (x) { x.setAttribute('aria-selected', x === b); });
    build(b.dataset.dm);
  });
  build('book');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !document.hidden) play(); else stop(); }, { threshold: .25 }).observe(box);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (visible) play(); });
  } else play();
})();
