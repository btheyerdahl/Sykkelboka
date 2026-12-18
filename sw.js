// Service worker: gjør at appen åpner seg også uten dekning.
// Øk versjonsnummeret når du vil tvinge fram oppdatering av alle filer.
const CACHE = 'sykkelboka-v2';
const FILER = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'ikoner/ikon-192.png', 'ikoner/ikon-512.png', 'ikoner/apple-touch-icon.png',
  'js/app.js', 'js/tur.js', 'js/firebase.js', 'js/firebase-config.js', 'js/data.js', 'js/util.js', 'js/import.js', 'js/skjema.js',
  'js/sider/innlogging.js', 'js/sider/dashboard.js', 'js/sider/sykler.js', 'js/sider/sykkel.js', 'js/sider/ny-sykkel.js',
  'js/sider/logg.js', 'js/sider/handleliste.js', 'js/sider/sjekkliste.js', 'js/sider/data.js', 'js/sider/admin-seed.js',
  'js/sider/turer.js', 'js/sider/dekkoversikt.js',
  'konfig/innstillinger.js', 'konfig/komponentkatalog.js', 'konfig/sjekklister.js', 'konfig/verktoy.js', 'konfig/pakkeliste.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILER)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((n) => Promise.all(n.filter((x) => x !== CACHE).map((x) => caches.delete(x))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Firebase-biblioteket har versjonsnummer i adressen og endres aldri: hent fra lager først.
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.match(e.request).then((svar) => svar || fetch(e.request).then((r) => {
      const kopi = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, kopi));
      return r;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  // Egne filer: prøv nettet (maks 3 sekunder), ellers lagret kopi.
  e.respondWith((async () => {
    const lager = await caches.open(CACHE);
    try {
      const svar = await Promise.race([
        fetch(e.request),
        new Promise((_, nei) => setTimeout(() => nei(new Error('tidsavbrudd')), 3000)),
      ]);
      if (svar.ok) lager.put(e.request, svar.clone());
      return svar;
    } catch {
      return (await lager.match(e.request, { ignoreSearch: true })) || (await lager.match('index.html')) || Response.error();
    }
  })());
});
