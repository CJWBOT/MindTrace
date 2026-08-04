/* MindTrace — service worker.
   Verhoog CACHE bij elke wijziging, anders blijven toestellen de oude versie
   uit de cache serveren. */

// Wordt bij het uitrollen automatisch vervangen door de commit-hash
// (zie .github/workflows/deploy.yml). Lokaal blijft 'dev' staan.
const CACHE = 'mindtrace-dev';

const SHELL = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './icon-monochrome-512.png',
  './src/main.js',
  './src/core/model.js', './src/core/store.js', './src/core/sync.js',
  './src/core/analyse.js', './src/core/util.js',
  './src/data/catalog.js',
  './src/ui/components.js', './src/ui/charts.js', './src/ui/flow.js',
  './src/ui/qlog.js', './src/ui/dashboard.js', './src/ui/logboek.js',
  './src/ui/instellingen.js',
  './src/core/nav.js',
];

// De app vraagt zelf om over te nemen, zodat er nooit midden in een invoer
// herladen wordt.
self.addEventListener('message', ev => {
  if (ev.data && ev.data.type === 'NEEM_OVER') self.skipWaiting();
});

self.addEventListener('install', ev => {
  ev.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(SHELL))
      .catch(e => console.warn('Precache mislukt:', e))
  );
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function noodpagina() {
  return new Response(
    '<!doctype html><html lang="nl"><meta charset="utf-8"><title>MindTrace offline</title>' +
    '<body style="background:#12101A;color:#F2EFF7;font-family:-apple-system,sans-serif;padding:2rem;text-align:center">' +
    '<h1 style="color:#E8A87C">MindTrace is offline</h1>' +
    '<p>De app staat nog niet op dit apparaat. Open hem één keer met internetverbinding.</p></body></html>',
    { headers: { 'Content-Type': 'text/html;charset=utf-8' } }
  );
}

self.addEventListener('fetch', ev => {
  const req = ev.request;

  // POSTs naar Google Apps Script nooit onderscheppen.
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    ev.respondWith(
      fetch(req)
        .then(res => {
          const kopie = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', kopie)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html')
          .then(r => r || caches.match('./'))
          .then(r => r || noodpagina()))
    );
    return;
  }

  ev.respondWith(
    caches.match(req).then(cached => {
      const netwerk = fetch(req).then(res => {
        if (res && res.status === 200) {
          const kopie = res.clone();
          caches.open(CACHE).then(c => c.put(req, kopie)).catch(() => {});
        }
        return res;
      }).catch(() => cached || new Response('', { status: 504 }));
      return cached || netwerk;
    })
  );
});
