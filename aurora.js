/* Aurora sign-up for the OHI waiting list: type buttons, one form, same Make hook as the rest of the site. */
(function () {
  var L = document.querySelector('.au-l'), v = document.querySelector('.au-v');
  if (v) { var bad = function () { L.classList.add('novid'); }; var s = v.querySelector('source'); if (s) s.addEventListener('error', bad); v.addEventListener('error', bad);
    v.addEventListener('playing', function () { L.classList.add('vid'); }); }
  var f = document.getElementById('auf'); if (!f) return;
  var t0 = Date.now(), type = '', msg = f.querySelector('.au-msg'), go = f.querySelector('.au-go');
  f.addEventListener('click', function (e) { var b = e.target.closest('.au-soc'); if (!b) return;
    [].forEach.call(f.querySelectorAll('.au-soc'), function (x) { x.setAttribute('aria-pressed', x === b); }); type = b.dataset.type; msg.textContent = ''; });
  var g = function (n) { return (f.elements[n].value || '').trim(); };
  f.addEventListener('submit', async function (e) {
    e.preventDefault(); msg.textContent = '';
    if (!type) { msg.textContent = 'Alege mai sus: afacere sau freelancer.'; return; }
    if (g('first').length < 2) { msg.textContent = 'Scrie-ne prenumele.'; f.elements.first.focus(); return; }
    if (g('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g('email'))) { msg.textContent = 'Adresa de e-mail nu pare corectă.'; f.elements.email.focus(); return; }
    if (g('tel').replace(/\D/g, '').length < 9) { msg.textContent = 'Lasă un număr de telefon complet.'; f.elements.tel.focus(); return; }
    var done = function (preview) { f.hidden = true; var ok = document.querySelector('.au-ok'); ok.hidden = false;
      ok.querySelector('h2').textContent = 'Mulțumim, ' + g('first') + '!'; if (preview) ok.querySelector('p').textContent += ' (previzualizare: nu s-a trimis nimic)'; };
    if (g('company') || Date.now() - t0 < 2500) { done(false); return; }
    go.disabled = true; go.textContent = 'Se trimite…';
    try { var r = await window.ohiSend({ src: 'site-platforma', name: (g('first') + ' ' + g('last')).trim(), email: g('email'), tel: g('tel'), type: type,
      need: 'OHI Platform · listă de așteptare · ' + type, msg: 'Tu ești: ' + type + '\n' }); done(r === 'preview'); }
    catch (x) { go.disabled = false; go.textContent = 'Rezervă-mi locul'; msg.textContent = 'Nu s-a putut trimite. Sună-ne la 0740 267 706.'; }
  });
})();
