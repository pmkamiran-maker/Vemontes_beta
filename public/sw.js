// Never cache customer records, authentication, checkout or API requests.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).catch(() => new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vemontes</title><body style="font:18px system-ui;padding:32px"><h1>Vemontes</h1><p>Internet connection required. / Internet baglanyşygy gerek. / Требуется интернет.</p><button onclick="location.reload()">Retry / Gaýtala / Повторить</button></body></html>', {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'},status:503})));
});
