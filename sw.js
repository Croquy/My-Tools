// Service worker de My Tools : réseau d'abord, cache en secours (hors ligne).
const CACHE = 'mytools-v4'; // depuis v3 : on revalide toujours auprès du serveur (sinon le cache HTTP de 10 min sert une vieille version)
// croquy.github.io héberge aussi Crogame (les jeux) : les caches sont communs à tout le domaine, donc on n'efface que les nôtres.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('mytools-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    // cache: 'no-cache' : le navigateur redemande toujours au serveur (réponse 304 légère si rien n'a changé).
    fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || caches.match(new URL('index.html', self.registration.scope).href)))
  );
});
