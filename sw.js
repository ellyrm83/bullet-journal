// Cache minima per aprire l'app anche senza rete (gli eventi richiedono connessione).
const C = 'bujo-v103';
const FILES = ['./', 'index.html', 'style.css', 'theme.js', 'icons.js', 'app.js', 'beauty.js', 'care.js', 'trainer.js', 'moon.js', 'glow.js', 'rituali.js', 'identita.js', 'anno.js', 'extra.js', 'cruscotto.js', 'manifesta.js', 'quaderno.js', 'ponti.js', 'crescita.js', 'vita.js', 'salute.js', 'stickers.js', 'ink.js', 'sync.js', 'print.js', 'menu.js', 'caratteri.js', 'scrivi.js', 'watch.js', 'spese-dati.js', 'spese.js', 'coach.js', 'spese/', 'spese/app.js', 'spese/stile.css', 'config.js', 'manifest.json', 'icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
