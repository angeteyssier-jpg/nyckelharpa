/* Service worker de nyckelharpa.html
   Avec réseau : on demande toujours à GitHub si les fichiers ont changé (pas d'attente de 10 min),
   puis on garde une copie. Sans réseau : on joue avec la copie gardée. */
const CACHE = 'nyckelharpa-v1';
const FILES = ['nyckelharpa.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('nyckelharpa-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const memeSite = new URL(r.url).origin === self.location.origin;
  /* fichiers de l'appli : revérifiés auprès du serveur à chaque fois ; police Google : requête normale */
  const requete = memeSite ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r);
  e.respondWith(
    requete.then(resp => {
      if (resp && (resp.ok || resp.type === 'opaque')) {
        const copie = resp.clone();
        caches.open(CACHE).then(c => c.put(r, copie));
      }
      return resp;
    }).catch(() => caches.match(r, { ignoreSearch: true }))
  );
});
