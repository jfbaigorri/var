const cacheName = 'var-terreno-v28';
const files = ['./','./index.html','./style.css','./inter-latin.woff2','./i18n.js?v=save-link','./schema.js','./app.js?v=export-link','./fflate.min.js','./excel-export.js','./var-excel-template.xlsx','./dictation.js','./score.js','./pdf-lib.min.js','./pdf-export.js','./var-pdf-template.pdf','./var-pdf-cells.json','./jci-logo.png','./icon-32.png','./icon-180.png','./icon-192.png','./icon-512.png','./icon-maskable.png','./manifest.webmanifest'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files.map(path => new Request(path,{cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('var-terreno-') && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(event.request,{cache:'no-cache'});
        const path = new URL(event.request.url).pathname;
        const scope = new URL(self.registration.scope).pathname;
        if (response.ok && (path===scope || path===scope+'index.html')) {
          try { await cache.put('./',response.clone()); } catch {}
        }
        return response;
      } catch {
        return (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
});
