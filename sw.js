// Rede primeiro; a cópia guardada só entra quando o servidor não responde. A API nunca é guardada.
const COPIA = 'raspou-2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== COPIA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/') || u.pathname.endsWith('.apk')) return;
  e.respondWith(fetch(e.request.url, {cache: 'no-cache'}).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(COPIA).then(async k => { for (const v of await k.keys()) if (new URL(v.url).pathname === u.pathname && v.url !== e.request.url) await k.delete(v); await k.put(e.request, c); })); } return r; })
    .catch(async x => { const g = await caches.match(e.request); if (g) return g; throw x; }));
});
