// Versus service worker : coquille hors ligne + cache des images de cartes
const V = 'versus-v85';
const SHELL = ['/', '/index.html', '/app.css?v=85', '/paysage.css?v=85', '/js/app.js?v=85', '/js/core.js', '/js/cards.js', '/js/ui.js', '/js/cosmetics.js', '/js/cosfx.js', '/js/booster.js', '/js/ogors.js', '/js/trades.js', '/js/screens.js', '/js/duel.js', '/js/frcard.js', '/js/fx.js', '/js/online.js', '/js/crest.js', '/js/gen.js', '/manifest.webmanifest', '/img/logo.webp', '/img/smoke.webp', '/img/frame.webp', '/img/splash.webp', '/img/nav.webp', '/fonts/cinzel-latin-700-normal.woff2', '/fonts/inter-latin-400-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'versus-cards').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.startsWith('/card-img/')) { // images de cartes : cache d'abord
    e.respondWith(caches.open('versus-cards').then(async c => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/labo/')) return; // recherche et page de test : toujours en ligne
  if (u.pathname.startsWith('/img/') || u.pathname.startsWith('/fonts/')) {
    e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(r => { if (r.ok) caches.open(V).then(c => c.put(e.request, r.clone())); return r; })));
    return;
  }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cl = r.clone(); caches.open(V).then(c => c.put(e.request, cl)); } return r; })
    .catch(() => caches.match(e.request).then(h => h || caches.match('/'))));
});
