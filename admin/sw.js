/* OHI admin: shows new-client alerts. No caching, no other work. */
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = {}; }
  e.waitUntil(self.registration.showNotification(String(d.title || 'OHI').slice(0, 80), {
    body: String(d.body || 'Ai ceva nou în admin.').slice(0, 200), icon: '/admin/icon-192.png', badge: '/admin/icon-192.png',
    data: { url: '/admin/' }, tag: 'ohi-' + Date.now()
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if (cs[i].url.indexOf('/admin') >= 0 && 'focus' in cs[i]) return cs[i].focus();
    return self.clients.openWindow('/admin/');
  }));
});
