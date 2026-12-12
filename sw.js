// Guarda la app en el aparato para que funcione sin internet.
// Al publicar cambios, subir VERSION para que los aparatos tomen la versión nueva.
var VERSION = 'velvety-v10';
var ARCHIVOS = ['./', 'index.html', 'css/app.css', 'js/menu.js', 'js/impresora.js', 'js/ticket.js', 'js/db.js', 'js/acceso.js', 'js/app.js',
  'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Primero la red (para recibir cambios); si no hay internet, lo guardado.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copia = r.clone();
    caches.open(VERSION).then(function (c) { c.put(e.request, copia); });
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
