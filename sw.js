/* sw.js — aset statis: cache dulu + segarkan di latar; navigasi: jaringan dulu, cadangan offline.
 * API Google Apps Script & gambar Drive TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'eduportal-1.1.0';
var ASET = ['./', './index.html', './css/style.css?v=1.0.0', './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/inti.js?v=1.0.0', './js/grafik.js?v=1.0.0',
  './js/hal-publik.js?v=1.0.0', './js/hal-sekolah.js?v=1.0.0', './js/hal-kelas.js?v=1.0.0', './js/hal-keuangan.js?v=1.0.0', './js/hal-builder.js?v=1.0.0', './js/app.js?v=1.0.0',
  './fonts/nunito.woff2', './fonts/poppins-600.woff2', './fonts/poppins-700.woff2', './img/ikon-192.png', './img/ikon-512.png', './manifest.json'];

self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;           // GAS, Drive, dll: langsung ke jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put('./index.html', salin); }); return r; }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (ada) {
    var jaringan = fetch(req).then(function (r) { if (r.ok) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); } return r; }).catch(function () { return ada; });
    return ada || jaringan;
  }));
});
