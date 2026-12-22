// POST /api/admin { action, ... } — the OHI team's admin page. Every call checks the login token,
// then checks in the database that this person is OHI staff (private.staff). Clients get 403.
//   me                                   -> { staff: true }
//   clients                              -> all client businesses with plan, payment, deadline, notes
//   update  { org, plan, billing, started, due, note, stage, custom_url }
//   materials { org }                    -> what the client sent (files get 30-minute view links)
//   tickets                              -> open support tickets with their messages
//   reply   { ticket, body, close }      -> answer as OHI
//   overview                             -> money, deliveries, requests, tasks at a glance
//   payments { org } | pay_add { org, amount, period YYYY-MM, paid_on, method, note } | pay_del { id }
//   task_save { id?, org?, title, due, done } | task_del { id }
//   site    { site }                     -> one client site with its draft (for preview)
//   publish { site, mode: live|preview } -> OHI publishes the draft; unpublish { site } -> takes it offline
//   push_save { endpoint, p256dh, auth } -> this phone gets new-client alerts
//   push_test                            -> send a test alert to every registered phone
'use strict';
const L = require('./_lib');
const Notify = require('./notify');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PLANS = ['trial', 'basic', 'pro', 'ultra'];
const BILLING = ['none', 'pending', 'active', 'past_due', 'cancelled'];
const STAGES = ['nou', 'discutie', 'constructie', 'verificare', 'live'];
const day = (v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v + 'T12:00:00Z' : null);

module.exports = L.guard(async (req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method !== 'POST') return L.send(res, 405, { error: 'method' });
  if (!L.sameOrigin(req)) return L.send(res, 403, { error: 'origin' });
  if (L.missing('SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY').length) return L.send(res, 503, { error: 'not_configured' });

  const u = await L.user(req);
  if (!u) return L.send(res, 401, { error: 'login' });
  if (L.limited('adm:' + u.id, 240, 10 * 60 * 1000)) return L.send(res, 429, { error: 'slow_down' });
  const staff = await L.db('rpc/admin_is_staff', { method: 'POST', body: { p_user: u.id } });
  if (staff !== true) return L.send(res, 403, { error: 'forbidden' });

  const b = await L.readJson(req, 16 * 1024);
  switch (b.action) {
    case 'me':
      return L.send(res, 200, { staff: true });

    case 'clients': {
      const list = await L.db('rpc/admin_clients', { method: 'POST', body: { p_user: u.id } });
      return L.send(res, 200, { clients: list || [] });
    }

    case 'update': {
      if (!UUID.test(b.org || '')) return L.send(res, 400, { error: 'org' });
      const plan = PLANS.includes(b.plan) ? b.plan : null;
      const billing = BILLING.includes(b.billing) ? b.billing : null;
      const note = b.note == null ? null : L.clean(b.note, 4000);
      await L.db('rpc/admin_update_client', { method: 'POST', body: {
        p_user: u.id, p_org: b.org, p_plan: plan, p_billing: billing, p_started: day(b.started), p_due: day(b.due), p_note: note } });
      if (STAGES.includes(b.stage)) await L.db('rpc/admin_set_stage', { method: 'POST', body: { p_user: u.id, p_org: b.org, p_stage: b.stage } });
      if (typeof b.custom_url === 'string') {
        const cu = b.custom_url.trim();
        if (cu && (cu.length > 300 || !/^https:\/\/[A-Za-z0-9.-]+(:[0-9]+)?(\/[^\s<>"']*)?$/.test(cu))) return L.send(res, 400, { error: 'custom_url' });
        await L.db('rpc/admin_set_custom_url', { method: 'POST', body: { p_user: u.id, p_org: b.org, p_url: cu } });
      }
      return L.send(res, 200, { ok: true });
    }

    /* ---- OHI's own business: overview, payments, tasks ---- */
    case 'overview': {
      const ov = await L.db('rpc/admin_overview', { method: 'POST', body: { p_user: u.id } });
      return L.send(res, 200, { overview: ov });
    }
    case 'payments': {
      if (!UUID.test(b.org || '')) return L.send(res, 400, { error: 'org' });
      const list = await L.db('rpc/admin_payments', { method: 'POST', body: { p_user: u.id, p_org: b.org } });
      return L.send(res, 200, { payments: list || [] });
    }
    case 'pay_add': {
      if (!UUID.test(b.org || '')) return L.send(res, 400, { error: 'org' });
      const amount = Math.round(Number(String(b.amount).replace(',', '.')) * 100) / 100;
      if (!(amount > 0 && amount < 1000000)) return L.send(res, 400, { error: 'amount' });
      const period = /^\d{4}-\d{2}$/.test(b.period || '') ? b.period + '-01' : null;
      const paidOn = /^\d{4}-\d{2}-\d{2}$/.test(b.paid_on || '') ? b.paid_on : null;
      const method = ['transfer', 'cash', 'card', 'other'].includes(b.method) ? b.method : 'transfer';
      const id = await L.db('rpc/admin_payment_add', { method: 'POST', body: { p_user: u.id, p_org: b.org, p_amount: amount, p_paid_on: paidOn, p_period: period, p_method: method, p_note: L.clean(b.note, 500) } });
      return L.send(res, 200, { ok: true, id });
    }
    case 'pay_del': {
      if (!UUID.test(b.id || '')) return L.send(res, 400, { error: 'id' });
      await L.db('rpc/admin_payment_delete', { method: 'POST', body: { p_user: u.id, p_id: b.id } });
      return L.send(res, 200, { ok: true });
    }
    case 'task_save': {
      const id = b.id && UUID.test(b.id) ? b.id : null, org = b.org && UUID.test(b.org) ? b.org : null;
      const title = L.clean(b.title, 300);
      if (!id && !title) return L.send(res, 400, { error: 'title' });
      const due = /^\d{4}-\d{2}-\d{2}$/.test(b.due || '') ? b.due : null;
      const r = await L.db('rpc/admin_task_save', { method: 'POST', body: { p_user: u.id, p_id: id, p_org: org, p_title: title || null, p_due: due, p_done: typeof b.done === 'boolean' ? b.done : null } });
      return L.send(res, 200, { ok: true, id: r });
    }
    case 'task_del': {
      if (!UUID.test(b.id || '')) return L.send(res, 400, { error: 'id' });
      await L.db('rpc/admin_task_delete', { method: 'POST', body: { p_user: u.id, p_id: b.id } });
      return L.send(res, 200, { ok: true });
    }
    /* ---- client sites: OHI publishes, the client asks ---- */
    case 'site': {
      if (!UUID.test(b.site || '')) return L.send(res, 400, { error: 'site' });
      const r = await L.db('sites?select=id,org_id,slug,name,status,draft,published_at,updated_at,custom_url,domains(hostname,status)&id=eq.' + b.site);
      if (!r[0]) return L.send(res, 404, { error: 'site' });
      return L.send(res, 200, { site: r[0] });
    }
    case 'publish': {
      if (!UUID.test(b.site || '')) return L.send(res, 400, { error: 'site' });
      const mode = b.mode === 'preview' ? 'preview' : 'live';
      const r = await L.db('sites?select=id,draft&id=eq.' + b.site);
      if (!r[0]) return L.send(res, 404, { error: 'site' });
      if (!r[0].draft || !Array.isArray(r[0].draft.blocks) || !r[0].draft.blocks.length) return L.send(res, 400, { error: 'empty' });
      const now = new Date().toISOString();
      await L.db('site_versions', { method: 'POST', body: { site_id: r[0].id, model: r[0].draft, note: mode === 'live' ? 'publicat de OHI' : 'previzualizare OHI', created_by: u.id }, prefer: 'return=minimal' });
      await L.db('sites?id=eq.' + r[0].id, { method: 'PATCH', body: { published: r[0].draft, published_at: now, status: mode }, prefer: 'return=minimal' });
      return L.send(res, 200, { ok: true, status: mode, publishedAt: now });
    }
    case 'unpublish': {
      if (!UUID.test(b.site || '')) return L.send(res, 400, { error: 'site' });
      await L.db('sites?id=eq.' + b.site, { method: 'PATCH', body: { status: 'paused' }, prefer: 'return=minimal' });
      return L.send(res, 200, { ok: true, status: 'paused' });
    }
    case 'materials': {
      if (!UUID.test(b.org || '')) return L.send(res, 400, { error: 'org' });
      const list = (await L.db('rpc/admin_materials', { method: 'POST', body: { p_user: u.id, p_org: b.org } })) || [];
      const paths = list.filter((m) => m.path && m.path.indexOf(b.org + '/') === 0).map((m) => m.path);
      if (paths.length) {
        const r = await fetch(L.env('SUPABASE_URL') + '/storage/v1/object/sign/materials', { method: 'POST',
          headers: Object.assign({ 'Content-Type': 'application/json' }, L.keyHeaders(L.env('SUPABASE_SERVICE_ROLE_KEY'))), body: JSON.stringify({ expiresIn: 1800, paths }) });
        const signed = r.ok ? await r.json() : [];
        const map = {}; (signed || []).forEach((x) => { if (x.signedURL) map[x.path] = L.env('SUPABASE_URL') + '/storage/v1' + x.signedURL; });
        list.forEach((m) => { if (m.path) m.url = map[m.path] || null; });
      }
      return L.send(res, 200, { materials: list });
    }

        case 'tickets': {
      const t = await L.db('tickets?select=id,org_id,subject,status,created_at,orgs(name),ticket_messages(id,body,staff,created_at)'
        + '&status=neq.closed&order=created_at.desc&limit=100&ticket_messages.order=created_at.asc');
      return L.send(res, 200, { tickets: t || [] });
    }

    case 'reply': {
      if (!UUID.test(b.ticket || '')) return L.send(res, 400, { error: 'ticket' });
      const body = L.clean(b.body, 8000);
      if (body.length < 1 && !b.close) return L.send(res, 400, { error: 'body' });
      if (body) await L.db('ticket_messages', { method: 'POST', body: { ticket_id: b.ticket, author: u.id, body, staff: true }, prefer: 'return=minimal' });
      await L.db('tickets?id=eq.' + b.ticket, { method: 'PATCH', body: { status: b.close ? 'closed' : 'waiting' }, prefer: 'return=minimal' });
      return L.send(res, 200, { ok: true });
    }

    case 'push_save': {
      const ep = String(b.endpoint || '');
      if (!/^https:\/\/[^\s]{10,790}$/.test(ep) || !/^[A-Za-z0-9_-]{40,200}$/.test(b.p256dh || '') || !/^[A-Za-z0-9_-]{10,100}$/.test(b.auth || '')) return L.send(res, 400, { error: 'subscription' });
      await L.db('rpc/admin_push_save', { method: 'POST', body: { p_user: u.id, p_endpoint: ep, p_p256dh: b.p256dh, p_auth: b.auth } });
      return L.send(res, 200, { ok: true });
    }

    case 'push_test': {
      const n = await Notify.alertStaff('Alertele OHI merg', 'Așa vei afla când se înscrie un client nou.');
      return L.send(res, 200, { sent: n });
    }

    default:
      return L.send(res, 400, { error: 'action' });
  }
});
