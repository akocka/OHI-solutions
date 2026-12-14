// POST /api/invite { siteId, email, role } — an admin adds someone to their business.
// New people get Supabase's invitation e-mail (they choose a password from the link); people who already
// have an OHI account are added straight away. Nobody can be made owner this way.
'use strict';
const L = require('./_lib');

module.exports = L.guard(async (req, res) => {
  if (req.method !== 'POST') return L.send(res, 405, { error: 'method' });
  if (!L.sameOrigin(req)) return L.send(res, 403, { error: 'origin' });
  if (L.missing('SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY').length) return L.send(res, 503, { error: 'not_configured' });

  const u = await L.user(req);
  if (!u) return L.send(res, 401, { error: 'login' });
  if (L.limited('inv:' + u.id, 20, 60 * 60 * 1000)) return L.send(res, 429, { error: 'slow_down' });

  const b = await L.readJson(req, 4 * 1024);
  const email = L.clean(b.email, 200).toLowerCase();
  const role = ['admin', 'editor', 'viewer'].includes(b.role) ? b.role : 'editor';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return L.send(res, 400, { error: 'email' });

  const r = await L.siteRole(u, b.siteId);
  if (!r || !r.atLeast('admin')) return L.send(res, 403, { error: 'forbidden' });
  const org = r.site.org_id;

  let uid = await L.db('rpc/ohi_user_id', { method: 'POST', body: { p_email: email } });
  const existing = !!uid;
  if (!uid) {
    const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
    const inv = await fetch(L.env('SUPABASE_URL') + '/auth/v1/invite?redirect_to=' + encodeURIComponent(origin + '/app/'), {
      method: 'POST', headers: { apikey: L.env('SUPABASE_SERVICE_ROLE_KEY'), Authorization: 'Bearer ' + L.env('SUPABASE_SERVICE_ROLE_KEY'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const j = await inv.json().catch(() => ({}));
    if (!inv.ok) { console.error('[ohi] invite', inv.status, j.msg || j.error_code); return L.send(res, inv.status === 429 ? 429 : 502, { error: inv.status === 429 ? 'slow_down' : 'invite' }); }
    uid = j.id || (j.user && j.user.id);
  }
  const have = await L.db('memberships?select=role&org_id=eq.' + org + '&user_id=eq.' + uid);
  if (have[0]) return L.send(res, 409, { error: 'member' });
  await L.db('memberships', { method: 'POST', body: { org_id: org, user_id: uid, role }, prefer: 'return=minimal' });
  L.send(res, 200, { ok: true, existing });
});
