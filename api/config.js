// GET /api/config — the account area's public settings: the Supabase project address and its public (anon) key.
// Both are designed to be public; access is controlled by row level security in the database.
// The secret service-role key is never sent.
'use strict';
const L = require('./_lib');

module.exports = L.guard(async (req, res) => {
  if (req.method !== 'GET') return L.send(res, 405, { error: 'method' });
  if (L.missing('SUPABASE_URL', 'SUPABASE_ANON_KEY').length) return L.send(res, 503, { error: 'not_configured' });
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ url: L.env('SUPABASE_URL').replace(/\/+$/, ''), anon: L.env('SUPABASE_ANON_KEY'), vapid: L.env('VAPID_PUBLIC') || null }));
});
