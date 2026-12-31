// Service worker : garde une copie de l'application pour l'ouvrir sans connexion.
// Stratégie : on sert la copie tout de suite, et on la rafraîchit en arrière-plan pour le lancement suivant.
const CACHE = 'app-perso-v3';
const FICHIERS = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/programme.js', 'js/regles.js', 'js/store.js', 'js/bilan.js', 'js/courses.js', 'js/progression.js', 'js/soins.js', 'js/medias.js',
  'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png', 'icones/icone-180.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return; // polices et autres sites : réseau direct
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const enCache = await cache.match(e.request, { ignoreSearch: true });
    const reseau = fetch(e.request).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; }).catch(() => enCache);
    return enCache || reseau;
  }));
});
