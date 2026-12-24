// Service worker: gioco disponibile offline dopo la prima apertura.
// Pagina: prima la rete (così gli aggiornamenti arrivano), poi la copia. File con hash: prima la copia.
const CACHE = 'closed-v14';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const put = (res) => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then((k) => k.put(r, c)); } return res; };
  if (r.mode === 'navigate') e.respondWith(fetch(r).then(put).catch(() => caches.match(r).then((m) => m || caches.match('./index.html'))));
  else e.respondWith(caches.match(r).then((m) => m || fetch(r).then(put)));
});
