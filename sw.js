/* ServiçosConecta — service worker (v1, cache do app shell) */
const CACHE = 'servicosconecta-v10';
const SHELL = [
  './',
  'index.html',
  'app.css',
  'data.js',
  'app.js',
  'manifest.webmanifest',
  'termos.html',
  'privacidade.html',
  '404.html',
  'favicon.ico',
  'img/cidade-muriae.jpg',
  'img/logo-principal.png',
  'img/simbolo.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'pedreiro/',
  'eletricista/',
  'encanador/',
  'diarista/',
  'ar-condicionado/',
  'pintor/',
  'montador-de-moveis/',
  'marido-de-aluguel/',
  'frete-e-mudanca/',
  'jardinagem/',
  'beleza/',
  'mecanico/',
  'celular-e-informatica/',
  'confeitaria/',
  'professor-particular/',
  'limpeza-de-estofados/',
  'hidraulica-e-pocos/'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((res) => {
          if (res && res.ok && new URL(event.request.url).origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      // stale-while-revalidate: responde do cache e atualiza em segundo plano
      return cached || network;
    })
  );
});
