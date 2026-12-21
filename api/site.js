// GET /s/<slug>[/<page> | /blog/<post>] (rewritten to /api/site?slug=&path=) — the public client site.
// Only the PUBLISHED copy is ever served (never the draft). 'live' sites are indexed; 'preview' sites
// are reachable by link but tell search engines not to index them; anything else is a 404.
'use strict';
const L = require('./_lib');

const SLUG = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// JSON placed inside <script type="application/json">: never let it close the tag
const safeJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

function page(res, code, html, cache) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.end(html);
}
const notFound = (res) => page(res, 404, '<!DOCTYPE html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Site negăsit</title><style>body{font:16px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#F4EFE8;color:#1A1714}main{max-width:36ch;padding:24px;text-align:center}</style></head><body><main><h1>Site-ul nu e publicat</h1><p>Adresa nu există sau site-ul nu e încă online.</p></main></body></html>');

module.exports = L.guard(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return L.send(res, 405, { error: 'method' });
  if (L.missing('SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY').length) return L.send(res, 503, { error: 'not_configured' });
  const q = new URL(req.url, 'http://x').searchParams;
  const slug = L.clean(q.get('slug'), 40).toLowerCase();
  if (!SLUG.test(slug)) return notFound(res);
  if (L.limited('site:' + L.ipOf(req), 300, 60 * 1000)) return L.send(res, 429, { error: 'slow_down' });

  const rows = await L.db('sites?select=id,slug,name,status,published,published_at&slug=eq.' + encodeURIComponent(slug));
  const s = rows && rows[0];
  if (!s || !['live', 'preview'].includes(s.status) || !s.published || !Array.isArray(s.published.blocks)) return notFound(res);
  const m = s.published;

  // which page: '' = home, '<page-slug>', or 'blog/<post-slug>'
  const parts = L.clean(q.get('path'), 200).toLowerCase().split('/').filter(Boolean);
  let pg = null, po = null, nf = false;
  if (parts[0] === 'blog' && parts[1]) { po = (m.posts || []).find((p) => p.slug === parts[1] && p.published); nf = !po; }
  else if (parts[0]) { pg = (m.pages || []).find((p) => p.slug === parts[0]); nf = !pg; }

  const brand = m.brand || {}, hero = (m.blocks.find((b) => b.type === 'hero') || {}).d || {};
  const seo = po ? { title: po.title, desc: po.excerpt } : pg ? (pg.seo || {}) : (m.seo || {});
  const title = (nf ? 'Pagina nu există · ' : '') + (seo.title || (pg ? pg.title + ' · ' : '') + (brand.name || s.name));
  const desc = seo.desc || hero.text || '';
  const img = /^https:\/\//.test(hero.img || '') ? hero.img : '';
  const base = '/s/' + s.slug;
  const url = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host || '') + base + (parts.length ? '/' + parts.join('/') : '');
  const index = s.status === 'live' && !nf;
  const lang = (m.settings && m.settings.lang) || 'ro';

  const data = { id: s.id, slug: s.slug, base, page: pg ? pg.slug : null, post: po ? po.slug : null, nf, model: m };
  const html = '<!DOCTYPE html><html lang="' + esc(lang) + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc.slice(0, 300)) + '">' +
    (index ? '<link rel="canonical" href="' + esc(url) + '">' : '<meta name="robots" content="noindex">') +
    '<meta property="og:type" content="website"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc.slice(0, 300)) + '">' +
    '<meta property="og:url" content="' + esc(url) + '">' + (img ? '<meta property="og:image" content="' + esc(img) + '">' : '') +
    '<link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/app/render.css"></head><body><main id="site"></main>' +
    '<script type="application/json" id="ohi-site">' + safeJson(data) + '</script><script src="/app/render.js"></script><script src="/app/site-boot.js"></script></body></html>';
  page(res, nf ? 404 : 200, html, 'public, s-maxage=60, stale-while-revalidate=300');
});
