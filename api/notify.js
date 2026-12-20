// POST /api/notify — called by the account area right after someone creates a business.
// Looks for businesses not announced yet (the database marks each one, so nothing is sent twice)
// and sends a phone alert to the OHI team. The caller only needs to be signed in.
'use strict';
const L = require('./_lib');
const Push = require('./_push');

async function alertStaff(title, body) {
  if (L.missing('VAPID_PUBLIC', 'VAPID_PRIVATE').length) return 0;
  const subs = (await L.db('rpc/admin_push_list', { method: 'POST', body: {} })) || [];
  const env = { pub: L.env('VAPID_PUBLIC'), priv: L.env('VAPID_PRIVATE'), subject: 'mailto:creativeohi2026@gmail.com' };
  let sent = 0;
  for (const s of subs) {
    const r = await Push.send(s, { title, body, url: '/admin/' }, env);
    if (r === 'gone') await L.db('rpc/admin_push_drop', { method: 'POST', body: { p_endpoint: s.endpoint } });
    if (r === 'ok') sent++;
  }
  return sent;
}

const handler = L.guard(async (req, res) => {
  if (req.method !== 'POST') return L.send(res, 405, { error: 'method' });
  if (!L.sameOrigin(req)) return L.send(res, 403, { error: 'origin' });
  if (L.missing('SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY').length) return L.send(res, 503, { error: 'not_configured' });
  const u = await L.user(req);
  if (!u) return L.send(res, 401, { error: 'login' });
  if (L.limited('ntf:' + u.id, 10, 60 * 60 * 1000)) return L.send(res, 429, { error: 'slow_down' });

  const fresh = (await L.db('rpc/admin_take_new_clients', { method: 'POST', body: {} })) || [];
  for (const c of fresh) {
    await alertStaff('Client nou: ' + String(c.name).slice(0, 60), c.build_mode === 'ohi' ? 'Vrea să-i faceți voi site-ul. Sună-l azi.' : 'S-a înscris și își face singur site-ul.');
  }
  L.send(res, 200, { ok: true });
});
handler.alertStaff = alertStaff;
module.exports = handler;
