// Keeps Fweather opening without signal, and shows alerts. Fresh files win whenever there is a connection.
const CACHE = 'fweather-2027-v17';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'core.js', 'content.js', 'config.js', 'archivo.woff2', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'advent-2026.html', '8a598cb2f310.jpg', 'face-rocky.jpg', 'face-walle.jpg', 'face-remy.jpg', 'face-orange.jpg', 'face-shrek.jpg'];
// The book photo is added by hand, so it is only kept once it has been seen.
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Only this app's own old caches go. The original Weather Hub may share the address.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fweather-2027-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), saved = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!saved) return net;
    return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(() => r(saved), 2500))]);
  })());
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch { /* show the plain one */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Fweather', { body: d.body || 'Something is changing. Have a look.', icon: 'icon-192.png', tag: d.tag || 'fweather' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => (cs[0] ? cs[0].focus() : self.clients.openWindow('./'))));
});
