/* OHI account area: a very small Supabase client (Auth + REST) using plain fetch, so no outside script is needed.
   The public project address and public key come from /api/config (both are meant to be public; the database
   itself decides what each person may see, through row level security). The login session is kept in this
   browser only, and refreshed before it runs out. */
(function () {
  'use strict';
  var KEY = 'ohi-session', cfg = null, sess = null;
  try { sess = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { sess = null; }
  var keep = function (s) { sess = s; try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) { /* private mode */ } };

  function config() {
    if (cfg) return Promise.resolve(cfg);
    return fetch('/api/config', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) { if (!j.url || !j.anon) throw err('not_configured'); cfg = j; return cfg; });
  }
  function err(code, status, detail) { var e = new Error(code); e.code = code; e.status = status || 0; e.detail = detail || ''; return e; }

  function call(path, opt) {
    opt = opt || {};
    return config().then(function (c) {
      var h = { apikey: c.anon, 'Content-Type': 'application/json', Accept: 'application/json' };
      if (opt.auth !== false && sess && sess.access_token) h.Authorization = 'Bearer ' + sess.access_token;
      if (opt.prefer) h.Prefer = opt.prefer;
      return fetch(c.url + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined })
        .then(function (r) {
          return r.text().then(function (t) {
            var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
            if (!r.ok) throw err((j && (j.error_code || j.code || j.error)) || 'http_' + r.status, r.status, (j && (j.msg || j.message || j.error_description)) || '');
            return j;
          });
        });
    });
  }
  function stamp(j) { if (j && j.access_token) { j.expires_at = Math.floor(Date.now() / 1000) + (j.expires_in || 3600); keep(j); } return j; }

  /* refresh a session that is about to run out; one refresh at a time */
  var refreshing = null;
  function fresh() {
    if (!sess) return Promise.resolve(null);
    if (sess.expires_at - 60 > Date.now() / 1000) return Promise.resolve(sess);
    if (!refreshing) refreshing = call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: sess.refresh_token } })
      .then(stamp, function (e) { if (e && (e.status === 400 || e.status === 401 || e.status === 403)) keep(null); throw e; })   /* only a real refusal ends the session; a lost connection does not */
     .then(function (s) { refreshing = null; return s; }, function (e) { refreshing = null; throw e; });
    return refreshing;
  }
  var rest = function (path, opt) { return fresh().then(function () { return call('/rest/v1/' + path, opt); }); };

  window.OHI_SB = {
    config: config,
    session: function () { return sess; },
    user: function () { return sess && sess.user; },
    signUp: function (email, password, name) {
      return call('/auth/v1/signup', { method: 'POST', auth: false, body: { email: email, password: password, data: { full_name: name }, options: { emailRedirectTo: location.origin + '/app/' } } })
        .then(function (j) { if (j && j.access_token) stamp(j); return j; });
    },
    signIn: function (email, password) { return call('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email: email, password: password } }).then(stamp); },
    recover: function (email) { return call('/auth/v1/recover', { method: 'POST', auth: false, body: { email: email, redirect_to: location.origin + '/app/#/parola-noua' } }); },
    setPassword: function (password) { return fresh().then(function () { return call('/auth/v1/user', { method: 'PUT', body: { password: password } }); }); },
    /* links from e-mails (confirm, reset) come back with the session in the address after # */
    fromLink: function () {
      var h = location.hash; if (h.indexOf('access_token=') < 0) return null;
      var p = {}; h.replace(/^#\/?[^&]*?(?=access_token)|^#/, '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) p[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); });
      if (!p.access_token) return null;
      var s = { access_token: p.access_token, refresh_token: p.refresh_token, expires_in: +p.expires_in || 3600, token_type: 'bearer' };
      stamp(s); return p.type || 'login';
    },
    loadUser: function () { return fresh().then(function () { return call('/auth/v1/user'); }).then(function (u) { if (sess) { sess.user = u; keep(sess); } return u; }); },
    signOut: function () { var s = sess; keep(null); if (s) call('/auth/v1/logout', { method: 'POST' }).catch(function () {}); },
    select: function (table, q) { return rest(table + '?' + q); },
    update: function (table, q, body) { return rest(table + '?' + q, { method: 'PATCH', body: body, prefer: 'return=representation' }); },
    remove: function (table, q) { return rest(table + '?' + q, { method: 'DELETE', prefer: 'return=minimal' }); },
    insert: function (table, body) { return rest(table, { method: 'POST', body: body, prefer: 'return=representation' }); },
    rpc: function (fn, args) { return rest('rpc/' + fn, { method: 'POST', body: args || {} }); },
    /* private files (Supabase Storage): upload, short-lived view links, delete */
    upload: function (bucket, path, file) {
      return fresh().then(config).then(function (c) {
        return fetch(c.url + '/storage/v1/object/' + bucket + '/' + path.split('/').map(encodeURIComponent).join('/'), { method: 'POST',
          headers: { apikey: c.anon, Authorization: 'Bearer ' + (sess && sess.access_token), 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' }, body: file })
          .then(function (r) { if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw err(j.error || j.statusCode || 'upload_' + r.status, r.status, j.message || ''); }); return true; });
      });
    },
    signed: function (bucket, paths) {
      if (!paths.length) return Promise.resolve({});
      return fresh().then(function () { return call('/storage/v1/object/sign/' + bucket, { method: 'POST', body: { expiresIn: 3600, paths: paths } }); })
        .then(function (list) { var o = {}; return config().then(function (c) { (list || []).forEach(function (x) { if (x.signedURL) o[x.path] = c.url + '/storage/v1' + x.signedURL; }); return o; }); });
    },
    removeFile: function (bucket, path) { return fresh().then(function () { return call('/storage/v1/object/' + bucket, { method: 'DELETE', body: { prefixes: [path] } }); }); },

    /* our own server functions (publish, domains, AI) get the login token too */
    api: function (path, body) {
      return fresh().then(function () {
        return fetch('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (sess && sess.access_token) }, body: JSON.stringify(body || {}) })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw err(j.error || 'http_' + r.status, r.status); return j; }); });
      });
    }
  };
})();
