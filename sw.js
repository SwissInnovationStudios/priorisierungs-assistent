// Network-first: online immer die aktuelle Version, offline die zuletzt geladene.
// Wichtig für den Workshop (WLAN) und «Zum Home-Bildschirm».
const CACHE = 'priorisierungs-assistent-v10';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    // cache: 'no-cache' → immer beim Server nachfragen (ETag), damit ein installierter Client beim nächsten Öffnen
    // die aktuelle Version lädt und nicht bis zu 10 Minuten lang den HTTP-Cache von GitHub Pages sieht.
    fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./')))
  );
});
