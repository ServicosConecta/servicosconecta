/* ServiçosConecta — service worker (v1, cache do app shell)
   v11 (31/12/2026): página, CSS e JS passaram a "rede primeiro".
   Antes era stale-while-revalidate para tudo: na primeira abertura
   depois de publicar, o aparelho mostrava a versão antiga (foi assim
   que o ajuste do cabeçalho não apareceu no celular de Patrick).
   Agora, com internet, a versão nova entra na hora; sem internet,
   responde do cache. Imagens seguem cache primeiro. */
const CACHE = 'servicosconecta-v16';
const SHELL = [
  './',
  'index.html',
  'app.css?v=16',
  'data.js?v=16',
  'app.js?v=16',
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
  'bombeiro-hidraulico/',
  'dedetizacao/',
  'diarista/',
  'ar-condicionado/',
  'pintor/',
  'montador-de-moveis/',
  'marido-de-aluguel/',
  'chaveiro/',
  'frete-e-mudanca/',
  'motorista-particular/',
  'motoboy/',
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
  const url = new URL(event.request.url);
  const mesmoDominio = url.origin === self.location.origin;
  const codigo = mesmoDominio && (
    event.request.mode === 'navigate' ||
    /\.(html|css|js|webmanifest)$/.test(url.pathname) ||
    url.pathname.endsWith('/')
  );

  if (codigo) {
    /* Rede primeiro: versão nova na hora; cache só como reserva offline. */
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request, { ignoreSearch: true })
          .then((cached) => cached || caches.match('index.html')))
    );
    return;
  }

  /* Imagens e demais arquivos: cache primeiro, atualiza em segundo plano. */
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((res) => {
          if (res && res.ok && mesmoDominio) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
