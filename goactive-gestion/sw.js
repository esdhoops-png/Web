// Service worker de GoActive Gestión:
// - permite instalar la app y abrirla sin conexión con la última versión descargada
// - recibe los avisos push y abre la pantalla de solicitudes al pulsarlos
const CACHE = 'goactive-gestion-v1';
const SHELL = [
  './', './index.html', './reservar.html', './styles.css', './config.js', './manifest.webmanifest',
  './app/main.js', './app/book.js', './app/data.js', './app/time.js', './app/ui.js', './app/push.js',
  './vendor/preact.module.js', './vendor/hooks.module.js', './vendor/htm.module.js', './vendor/supabase.js',
  './fonts/space-grotesk-latin-wght-normal.woff2', './fonts/inter-latin-wght-normal.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-64.png', './icons/logo.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Red primero para los ficheros propios (siempre la última versión); sin conexión, la copia guardada.
// Las llamadas a la base de datos no pasan por aquí.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});

self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(data.title || 'GoActive Gestión', {
    body: data.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/favicon-64.png',
    data: { link: data.link || '#/solicitudes' }
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const link = (e.notification.data && e.notification.data.link) || '#/solicitudes';
  const target = new URL('./' + link, self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope)) { await c.focus(); c.navigate(target); return; }
    }
    await self.clients.openWindow(target);
  })());
});
