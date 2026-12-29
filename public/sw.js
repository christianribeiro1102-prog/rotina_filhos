// Cache somente da interface pública estática. Os dados do perfil são gerenciados
// separadamente pelo app: nenhuma resposta de API é interceptada ou compartilhada.
const CACHE = 'rotina-shell-v2';
const shells = ['/', '/ativar'];
const assets = ['/art/tarefas.webp', '/rotina-180.png', '/rotina-192.png', '/rotina-512.png', '/manifest.webmanifest',
  ...['aventura', 'turma', 'dino', 'gato', 'robo', 'polvo', 'coelho', 'unicornio', 'telefone', 'estrela', 'paisagem'].map(name => `/art/${name}.webp`)];
const isStatic = path => path.startsWith('/_next/static/') || assets.includes(path);

async function fill() {
  const cache = await caches.open(CACHE);
  const add = new Set(assets);
  for (const page of shells) {
    const response = await fetch(page, { cache: 'reload', credentials: 'omit' });
    if (!response.ok) continue;
    const text = await response.clone().text();
    if (!text.includes('/_next/static/')) continue;
    for (const match of text.matchAll(/(?:href|src)="(\/_next\/static\/[^"\s]+)"/g)) add.add(match[1]);
    await cache.put(page, response);
  }
  await Promise.allSettled([...add].map(url => cache.add(url)));
}
self.addEventListener('install', event => event.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('rotina-shell-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('message', event => {
  if (event.data?.type !== 'preload') return;
  const files = (event.data.files || []).slice(0, 100).filter(file => {
    const url = new URL(file, self.location.origin);
    return url.origin === self.location.origin && isStatic(url.pathname);
  });
  event.waitUntil(caches.open(CACHE).then(cache => Promise.allSettled(files.map(async file => {
    if (!(await cache.match(file))) await cache.add(file);
  }))));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.searchParams.has('_rsc')) return;
  if (req.mode === 'navigate' && shells.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(req);
        if (response.ok && !response.redirected) {
          await cache.put(url.pathname, response.clone());
          return response;
        }
        return (await cache.match(url.pathname)) || response;
      } catch {
        return (await cache.match(url.pathname)) || (await cache.match('/')) || Response.error();
      }
    })());
    return;
  }
  if (!isStatic(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const found = await cache.match(req);
    if (found) return found;
    const response = await fetch(req);
    if (response.ok) await cache.put(req, response.clone());
    return response;
  })());
});
