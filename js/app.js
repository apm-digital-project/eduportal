/* app.js — boot aplikasi: F5 tanpa menunggu (boot tersimpan), satu panggilan boot di latar, polling adaptif lencana, service worker. */
(function (W) {
  'use strict';
  var E = W.EP;
  if ('serviceWorker' in navigator && /^https:$/.test(location.protocol)) {
    W.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }
  function terapkanBootBaru(b, lama) {
    if (E.hashData(b) === E.hashData(lama)) return;
    var menuBerubah = E.hashData(b.menu) !== E.hashData((lama || {}).menu) || E.hashData(b.sekolah) !== E.hashData((lama || {}).sekolah);
    E.Sesi.terapkanBoot(b);
    if (menuBerubah) { E.Shell.jenis = null; E.Router.tampilkan({ diam: true, tetapGulir: true }); } else E.Shell.lencana();
  }
  function mulai() {
    var punya = E.Sesi.muat();
    W.addEventListener('hashchange', function () { var m = document.querySelector('.menu-tarik'); if (m) m.remove(); E.Router.tampilkan(); });
    if (!punya) { E.terapkanWarna(); E.Router.tampilkan(); return; }
    var lama = E.Sesi.bootTersimpan();
    if (lama) {                                                     // 0 menunggu: gambar dari boot tersimpan, segarkan diam-diam
      E.Sesi.terapkanBoot(lama); E.Data.pulihkanSesi(); E.Router.tampilkan();
      E.API.panggil('auth.boot', {}, { diam: true }).then(function (b) { E.Data.c[E.Data.kunci('auth.boot', {})] = { d: b, t: Date.now(), h: E.hashData(b) }; terapkanBootBaru(b, lama); }).catch(function () { });
    } else {
      E.Sesi.muatBoot().then(function () { E.Data.pulihkanSesi(); E.Router.tampilkan(); }, function (e) {
        if (e.code === 'AUTH_REQUIRED' || e.code === 'TENANT_OFF') return;
        document.getElementById('root').innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;padding:20px"><div class="kartu" style="max-width:420px">' + E.UI.kosong('Tidak dapat terhubung', e.message, '<button class="btn utama" onclick="location.reload()">Coba lagi</button>', 'peringatan') + '</div></div>';
      });
    }
    setTimeout(function () { E.Data.prefetch(E.Router.prefetchPeran()); }, 1500);
    pollingAdaptif();
  }
  /* cek lencana hanya saat tab terlihat: 60 dtk saat aktif, 180 dtk saat diam > 2 menit */
  var terakhirAktif = Date.now();
  ['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { W.addEventListener(ev, function () { terakhirAktif = Date.now(); }, { passive: true }); });
  function pollingAdaptif() {
    var jeda = Date.now() - terakhirAktif > 120000 ? 180000 : 60000;
    setTimeout(function () {
      if (E.Sesi.me && document.visibilityState === 'visible' && !document.querySelector('.lapis')) {
        var lama = E.Sesi.boot;
        E.API.panggil('auth.boot', {}, { diam: true }).then(function (b) { terapkanBootBaru(b, lama); }).catch(function () { });
      }
      pollingAdaptif();
    }, jeda);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && E.Sesi.me) E.API.hangatkan(E.Sesi.me.sekolah || 'platform'); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})(window);
