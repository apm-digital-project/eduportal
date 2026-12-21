/* inti.js — mesin aplikasi: utilitas, klien API (POST text/plain, ulang otomatis untuk baca), lapisan data SWR
 * (cache 30 dtk, dedupe, batch per tik, prefetch, epoch tulis), sesi, router instan, shell, dialog, formulir, berkas. */
(function (W) {
  'use strict';
  var CFG = W.CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(v) { return v === null || v === undefined ? '' : String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  function simpanLokal(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { } }
  function bacaLokal(k, json) { try { var v = localStorage.getItem(k); return json ? (v ? JSON.parse(v) : null) : v; } catch (e) { return null; } }

  /* ---------------- format Indonesia */
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var BLN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  function keTanggal(s) { if (!s) return null; if (s instanceof Date) return s; var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null; }
  var F = {
    angka: function (n) { return (Number(n) || 0).toLocaleString('id-ID'); },
    rp: function (n) { return 'Rp ' + (Number(n) || 0).toLocaleString('id-ID'); },
    tgl: function (s) { var d = keTanggal(s); return d ? d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear() : '-'; },
    tglJam: function (s) { var d = keTanggal(s); if (!d) return '-'; var j = String(s).length > 10 ? ', ' + ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2) : ''; return F.tgl(s) + j; },
    hariTgl: function (s) { var d = keTanggal(s); return d ? HARI[d.getDay()] + ', ' + F.tgl(s) : '-'; },
    bulan: function (ym) { var m = String(ym).match(/^(\d{4})-(\d{2})/); return m ? BLN_P[+m[2] - 1] + ' ' + m[1] : ym; },
    bulanPendek: function (ym) { var m = String(ym).match(/^(\d{4})-(\d{2})/); return m ? BLN[+m[2] - 1] : ym; },
    relatif: function (s) {
      var d = keTanggal(s); if (!d) return '-'; var df = (Date.now() - d.getTime()) / 1000;
      if (df < 60) return 'baru saja'; if (df < 3600) return Math.floor(df / 60) + ' menit lalu'; if (df < 86400) return Math.floor(df / 3600) + ' jam lalu';
      if (df < 86400 * 7) return Math.floor(df / 86400) + ' hari lalu'; return F.tgl(s);
    },
    sisa: function (s) {
      var d = keTanggal(s); if (!d) return ''; var df = (d.getTime() - Date.now()) / 1000;
      if (df < 0) return 'Lewat ' + F.relatif(s).replace(' lalu', '');
      if (df < 3600) return 'Sisa ' + Math.max(1, Math.floor(df / 60)) + ' menit'; if (df < 86400) return 'Sisa ' + Math.floor(df / 3600) + ' jam';
      var h = Math.ceil(df / 86400); return h === 1 ? 'Besok · ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) : h + ' hari lagi';
    },
    ukuran: function (b) { b = Number(b) || 0; return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; },
    inisial: function (n) { return String(n || '?').replace(/[,.].*$/, '').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); },
    hariIni: function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  };
  function gambar(id, sz, kelas, alt) {
    var img = id ? '<img loading="lazy" decoding="async" alt="' + esc(alt || '') + '" src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (sz || 800) + '" onload="this.classList.add(\'ok\')" onerror="this.remove()">' : '';
    return '<div class="gbr ' + (kelas || '') + '"><div class="ganti">' + ik('foto') + '</div>' + img + '</div>';
  }
  function urlBerkas(id) { return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view'; }

  /* ---------------- warna merek sekolah */
  function campur(hex, ke, p) { var a = hex.replace('#', ''), b = ke.replace('#', ''); var o = '#'; for (var i = 0; i < 3; i++) { var x = parseInt(a.substr(i * 2, 2), 16), y = parseInt(b.substr(i * 2, 2), 16); o += ('0' + Math.round(x + (y - x) * p).toString(16)).slice(-2); } return o; }
  function terapkanWarna(c1, c2) {
    if (!/^#[0-9a-f]{6}$/i.test(c1 || '')) c1 = '#E84A8A'; if (!/^#[0-9a-f]{6}$/i.test(c2 || '')) c2 = '#8E5CE6';
    var r = document.documentElement.style;
    r.setProperty('--c1', c1); r.setProperty('--c2', c2); r.setProperty('--c1-gelap', campur(c1, '#000000', .16)); r.setProperty('--c1-muda', campur(c1, '#ffffff', .88)); r.setProperty('--c2-muda', campur(c2, '#ffffff', .88));
    var m = $('meta[name=theme-color]'); if (m) m.setAttribute('content', c1);
  }

  /* ---------------- bilah progres & toast */
  var Muat = { n: 0, t: null,
    mulai: function () { var b = $('#bilah'); if (!b) return; this.n++; b.classList.add('jalan'); b.style.width = '30%'; clearTimeout(this.t); this.t = setTimeout(function () { b.style.width = '70%'; }, 400); },
    selesai: function () { var b = $('#bilah'); if (!b) return; this.n = Math.max(0, this.n - 1); if (!this.n) { b.style.width = '100%'; setTimeout(function () { if (!Muat.n) { b.classList.remove('jalan'); b.style.width = '0'; } }, 250); } }
  };
  function toast(pesan, jenis) {
    var w = $('#toast'); if (!w) return;
    var el = document.createElement('div'); el.className = 'toast ' + (jenis || 'ok'); el.setAttribute('role', jenis === 'bad' ? 'alert' : 'status');
    el.innerHTML = ik(jenis === 'bad' ? 'peringatan' : jenis === 'info' ? 'info' : jenis === 'warn' ? 'peringatan' : 'cekBulat') + '<span>' + esc(pesan) + '</span>';
    w.appendChild(el); setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 300); }, jenis === 'bad' ? 5200 : 3200);
  }

  /* ---------------- klien API */
  var BACA = {};
  function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
  aksiBaca('auth.boot dasbor.data kelas.list kelas.detail tugas.list tugas.detail nilai.saya kalender.list pengumuman.list pengguna.list berita.list galeri.list galeri.album ' +
    'pengaturan.data laporan.data tagihan.list tagihan.saya tagihan.calon tagihan.antrean tagihan.kwitansi potongan.list publik.beranda publik.profil publik.berita publik.beritaDetail ' +
    'publik.galeri publik.album publik.platform kwitansi.verify builder.tenants builder.leads builder.audit builder.setelan migrasi.pindai');
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);
  var API = {
    token: '', putus: false, lastMs: 0, versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      if (!CFG.GAS_API_URL || /XXXX|TEMPEL/.test(CFG.GAS_API_URL)) return Promise.reject(new ApiError('CONFIG', 'Konfigurasi belum lengkap: isi GAS_API_URL di js/config.js.'));
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          if (er.code === 'TENANT_OFF' && action !== 'auth.login' && Sesi.me) Sesi.sekolahMati(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = W.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new ApiError('SERVER', 'Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          self.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (err instanceof ApiError) throw err;
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true;
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa internet Anda.');
        });
    },
    hangatkan: function (lingkup) {
      try { if (!CFG.GAS_API_URL) return; var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + encodeURIComponent(lingkup), { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    }
  };
  var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

  /* ---------------- lapisan data: SWR + dedupe + epoch + batcher + prefetch */
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false);
    },
    ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return !!(e && !e.tulis); },
    _jaringan: function (a, p, k, latar) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
                if (r.ok) j.ok(r.data);
                else {
                  var e = r.error || {};
                  if (e.code === 'AUTH_REQUIRED') Sesi.berakhir(e.message);
                  if (e.code === 'TENANT_OFF') Sesi.sekolahMati(e.message);
                  j.gagal(new ApiError(e.code, e.message, e.fields));
                }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; if (k.indexOf('publik.') !== 0) c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid()); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { (daftar || []).forEach(function (x) { var k = self.kunci(x[0], x[1] || {}); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (W.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { if (!Data.c[k].tulis) o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid(), JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid()) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  /* ---------------- sesi */
  var Sesi = {
    me: null, boot: null,
    uid: function () { return this.me ? this.me.id + '@' + (this.me.sekolah || '') : 'anon'; },
    sekolah: function () {                                                // kode sekolah konteks publik
      var u = new URLSearchParams(location.search).get('s');
      if (u) { u = u.toLowerCase(); simpanLokal('ep_s', u); return u; }
      if (this.me && this.me.sekolah) return this.me.sekolah;
      return bacaLokal('ep_s') || CFG.SEKOLAH_BAWAAN || '';
    },
    konteksPublik: function () { var s = this.sekolah(); return s ? { s: s } : { host: location.hostname }; },
    muat: function () { API.token = bacaLokal('ep_tok') || ''; this.me = bacaLokal('ep_me', true); return !!(API.token && this.me); },
    simpan: function (token, me) { API.token = token; this.me = me; simpanLokal('ep_tok', token); simpanLokal('ep_me', me); if (me.sekolah) simpanLokal('ep_s', me.sekolah); },
    simpanToken: function (t) { simpanLokal('ep_tok', t); },
    bootTersimpan: function () { return bacaLokal('ep_boot_' + this.uid(), true); },
    terapkanBoot: function (b) {
      this.boot = b; simpanLokal('ep_boot_' + this.uid(), b);
      if (b.sekolah) terapkanWarna(b.sekolah.warna_utama, b.sekolah.warna_kedua); else terapkanWarna();
    },
    hapus: function () { simpanLokal('ep_boot_' + this.uid(), null); Data.hapusSemua(); API.token = ''; this.me = null; this.boot = null; simpanLokal('ep_tok', null); simpanLokal('ep_me', null); HST = {}; },
    berakhir: function (msg) { if (!this.me) return; this.hapus(); toast(msg || 'Sesi berakhir. Silakan masuk kembali.', 'warn'); Router.ke('#/masuk'); },
    sekolahMati: function (msg) { Router.layarMati(msg); },
    masuk: function (s, id, sandi) {
      Data.hapusSemua();
      var dv = bacaLokal('ep_dv'); if (!dv) { dv = 'DV' + Math.random().toString(36).slice(2, 12); simpanLokal('ep_dv', dv); }
      return T('auth.login', { s: s, id: id, sandi: sandi, dv: dv }, { lengkap: true, sesudah: [['auth.boot', {}], ['dasbor.data', {}]] }).then(function (res) {   // login → beranda: 1 panggilan
        Sesi.simpan(res.data.token, res.data.me);
        var boot = res.sesudah && res.sesudah[0];
        if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); Data.c[Data.kunci('auth.boot', {})] = { d: boot.data, t: Date.now(), h: hashData(boot.data) }; }
        else return Sesi.muatBoot();
        Data.prefetch(Router.prefetchPeran(), true);
        return boot.data;
      });
    },
    muatBoot: function () { return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
    keluar: function () { this.hapus(); Router.ke('#/'); toast('Anda telah keluar.', 'info'); }
  };

  /* ---------------- dialog & konfirmasi */
  var Dialog = {
    buka: function (o) {
      var lapis = document.createElement('div'); lapis.className = 'lapis';
      lapis.innerHTML = '<div class="dialog ' + (o.ukuran || '') + '" role="dialog" aria-modal="true"><div class="dialog-kepala"><h2>' + esc(o.judul || '') + '</h2><button class="btn-bulat" data-tutup aria-label="Tutup">' + ik('x') + '</button></div>' +
        '<div class="dialog-badan">' + (o.isi || '') + '</div>' + (o.kaki !== undefined ? '<div class="dialog-kaki">' + o.kaki + '</div>' : '') + '</div>';
      document.body.appendChild(lapis);
      var fokusLama = document.activeElement;
      var tutup = function (hasil) { if (!lapis.parentNode) return; lapis.remove(); document.removeEventListener('keydown', esc_); if (fokusLama && fokusLama.focus) fokusLama.focus(); if (o.saatTutup) o.saatTutup(hasil); };
      var esc_ = function (e) { if (e.key === 'Escape') tutup(); };
      document.addEventListener('keydown', esc_);
      lapis.addEventListener('click', function (e) { if (e.target === lapis || e.target.closest('[data-tutup]')) tutup(); });
      var f = $('input:not([type=hidden]),select,textarea,button.utama', lapis.querySelector('.dialog-badan')); if (f && !('ontouchstart' in W)) setTimeout(function () { f.focus(); }, 50);
      return { el: lapis, badan: $('.dialog-badan', lapis), kaki: $('.dialog-kaki', lapis), tutup: tutup };
    }
  };
  function konfirmasi(o) {
    return new Promise(function (ok) {
      var d = Dialog.buka({ judul: o.judul || 'Konfirmasi', ukuran: 'sempit',
        isi: '<p>' + (o.html || esc(o.pesan || 'Lanjutkan?')) + '</p>' + (o.ketik ? '<div class="isian"><label>Ketik <b>' + esc(o.ketik) + '</b> untuk melanjutkan</label><input class="inp" id="kfk" autocomplete="off"></div>' : ''),
        kaki: '<button class="btn garis" data-tutup>Batal</button><button class="btn ' + (o.bahaya ? 'bahaya' : 'utama') + '" id="kfy">' + esc(o.tombol || 'Ya, lanjutkan') + '</button>',
        saatTutup: function (h) { ok(h === true ? (o.ketik ? d._nilai : true) : false); } });
      $('#kfy', d.el).onclick = function () {
        if (o.ketik) { var v = $('#kfk', d.el).value.trim(); if (v.toUpperCase() !== o.ketik.toUpperCase()) { $('#kfk', d.el).classList.add('err'); return; } d._nilai = v; }
        d.tutup(true);
      };
    });
  }

  /* ---------------- berkas: baca → base64 (gambar dikompres di browser agar unggahan cepat) */
  var Berkas = {
    MAKS: 10 * 1024 * 1024,
    baca: function (file, opsi) {
      opsi = opsi || {};
      return new Promise(function (ok, gagal) {
        if (!file) return ok(null);
        if (file.size > Berkas.MAKS) return gagal(new ApiError('VALIDATION', 'Ukuran berkas maksimal 10 MB.'));
        if (/^image\/(jpeg|png|webp)$/.test(file.type) && opsi.kompres !== false) {
          var img = new Image(), url = URL.createObjectURL(file);
          img.onload = function () {
            var m = opsi.maks || 1600, s = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
            c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
            var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
            var data = c.toDataURL('image/jpeg', .82);
            ok({ nama: file.name.replace(/\.\w+$/, '') + '.jpg', tipe: 'image/jpeg', data: data.split(',')[1], ukuran: Math.round(data.length * .75) });
          };
          img.onerror = function () { URL.revokeObjectURL(url); gagal(new ApiError('VALIDATION', 'Gambar tidak bisa dibaca.')); };
          img.src = url; return;
        }
        var r = new FileReader();
        r.onload = function () { ok({ nama: file.name, tipe: file.type || 'application/octet-stream', data: String(r.result).split(',')[1], ukuran: file.size }); };
        r.onerror = function () { gagal(new ApiError('VALIDATION', 'Berkas tidak bisa dibaca.')); };
        r.readAsDataURL(file);
      });
    },
    unduh: function (nama, isi, tipe) { var b = new Blob([isi], { type: tipe || 'text/plain' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); },
    csv: function (nama, kolom, baris) {
      var s = function (v) { v = v === null || v === undefined ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var isi = '\ufeff' + [kolom].concat(baris).map(function (r) { return r.map(s).join(','); }).join('\r\n');
      Berkas.unduh(nama, isi, 'text/csv;charset=utf-8');
    },
    bacaCsv: function (teks) {
      var baris = [], r = [], v = '', q = false, sep = (teks.split('\n')[0].match(/;/g) || []).length > (teks.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
      for (var i = 0; i < teks.length; i++) {
        var c = teks[i];
        if (q) { if (c === '"' && teks[i + 1] === '"') { v += '"'; i++; } else if (c === '"') q = false; else v += c; }
        else if (c === '"') q = true; else if (c === sep) { r.push(v); v = ''; } else if (c === '\n') { r.push(v.replace(/\r$/, '')); baris.push(r); r = []; v = ''; } else v += c;
      }
      if (v || r.length) { r.push(v.replace(/\r$/, '')); baris.push(r); }
      return baris.filter(function (x) { return x.join('').trim() !== ''; });
    },
    muatSkrip: function (src) {
      Berkas._s = Berkas._s || {};
      if (!Berkas._s[src]) Berkas._s[src] = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete Berkas._s[src]; gagal(new ApiError('JARINGAN', 'Gagal memuat ' + src)); }; document.head.appendChild(s); });
      return Berkas._s[src];
    }
  };

  /* ---------------- formulir dialog generik */
  function htmlIsian(f, nilai) {
    var v = nilai && nilai[f.nama] !== undefined && nilai[f.nama] !== null ? nilai[f.nama] : (f.awal !== undefined ? f.awal : '');
    var id = 'f_' + f.nama, wajib = f.wajib ? ' required' : '', inp;
    if (f.jenis === 'pilih') inp = '<select class="inp" id="' + id + '" name="' + f.nama + '"' + wajib + '>' + (f.kosong !== undefined ? '<option value="">' + esc(f.kosong) + '</option>' : '') +
      (f.pilihan || []).map(function (p) { var pv = Array.isArray(p) ? p[0] : p, pl = Array.isArray(p) ? p[1] : p; return '<option value="' + esc(pv) + '"' + (String(pv) === String(v) ? ' selected' : '') + '>' + esc(pl) + '</option>'; }).join('') + '</select>';
    else if (f.jenis === 'teks-panjang') inp = '<textarea class="inp" id="' + id + '" name="' + f.nama + '" rows="' + (f.baris || 4) + '"' + wajib + ' placeholder="' + esc(f.contoh || '') + '">' + esc(v) + '</textarea>';
    else if (f.jenis === 'berkas') inp = '<label class="zona" for="' + id + '">' + ik('unggah', 'l') + '<b>' + esc(f.teksZona || 'Pilih berkas') + '</b><span class="kecil redup" data-nama-berkas>' + esc(f.bantuZona || 'Maks. 10 MB') + '</span></label><input type="file" id="' + id + '" name="' + f.nama + '" hidden accept="' + esc(f.terima || '') + '">';
    else if (f.jenis === 'sakelar') inp = '<label class="baris"><span class="sakelar"><input type="checkbox" id="' + id + '" name="' + f.nama + '"' + (v === true || v === 'on' || v === 'ya' ? ' checked' : '') + '><span></span></span><span>' + esc(f.teksSakelar || '') + '</span></label>';
    else if (f.jenis === 'html') return '<div class="' + (f.penuh ? 'penuh' : '') + '">' + f.html + '</div>';
    else inp = '<input class="inp" id="' + id + '" name="' + f.nama + '" type="' + (f.jenis || 'text') + '" value="' + esc(v) + '"' + wajib + (f.contoh ? ' placeholder="' + esc(f.contoh) + '"' : '') + (f.min !== undefined ? ' min="' + f.min + '"' : '') + (f.max !== undefined ? ' max="' + f.max + '"' : '') + (f.jenis === 'email' ? ' autocomplete="email"' : '') + '>';
    return '<div class="isian ' + (f.penuh ? 'penuh' : '') + '" data-isian="' + f.nama + '"><label for="' + id + '">' + esc(f.label) + (f.wajib ? ' <span style="color:var(--c1)">*</span>' : '') + '</label>' + inp + (f.bantu ? '<span class="bantu">' + esc(f.bantu) + '</span>' : '') + '<span class="salah" hidden></span></div>';
  }
  function bacaForm(el, isian) {
    var o = {}, tunggu = [];
    isian.forEach(function (f) {
      if (f.jenis === 'html') return;
      var x = $('[name="' + f.nama + '"]', el); if (!x) return;
      if (f.jenis === 'sakelar') o[f.nama] = x.checked ? (f.nilaiOn || 'on') : (f.nilaiOff || 'off');
      else if (f.jenis === 'berkas') { if (x.files && x.files[0]) tunggu.push(Berkas.baca(x.files[0], f.opsiBerkas).then(function (b) { o[f.nama] = b; })); }
      else if (f.jenis === 'number') o[f.nama] = x.value === '' ? '' : Number(x.value);
      else o[f.nama] = x.value.trim();
    });
    return Promise.all(tunggu).then(function () { return o; });
  }
  function tandaiSalah(el, fields) {
    $$('.salah', el).forEach(function (s) { s.hidden = true; }); $$('.inp.err', el).forEach(function (i) { i.classList.remove('err'); });
    var pertama = null;
    Object.keys(fields || {}).forEach(function (k) {
      if (!fields[k]) return;
      var box = $('[data-isian="' + k + '"]', el); if (!box) return;
      var s = $('.salah', box); s.textContent = fields[k]; s.hidden = false;
      var i = $('.inp', box); if (i) { i.classList.add('err'); if (!pertama) pertama = i; }
    });
    if (pertama) pertama.focus();
  }
  function pasangZona(el) {
    $$('input[type=file]', el).forEach(function (inp) {
      var zona = inp.previousElementSibling; if (!zona || !zona.classList.contains('zona')) return;
      inp.addEventListener('change', function () { var f = inp.files[0]; if (f) { $('[data-nama-berkas]', zona).textContent = f.name + ' · ' + F.ukuran(f.size); zona.classList.add('aktif'); } });
      ['dragover', 'dragenter'].forEach(function (e) { zona.addEventListener(e, function (ev) { ev.preventDefault(); zona.classList.add('aktif'); }); });
      zona.addEventListener('drop', function (ev) { ev.preventDefault(); if (ev.dataTransfer.files[0]) { inp.files = ev.dataTransfer.files; inp.dispatchEvent(new Event('change')); } });
    });
  }
  /* Form.dialog({ judul, isian, nilai, tombol, simpan(data) → Promise, ukuran, pengantar }) */
  var Form = {
    dialog: function (o) {
      var d = Dialog.buka({ judul: o.judul, ukuran: o.ukuran,
        isi: (o.pengantar || '') + '<form class="form-grid" novalidate>' + o.isian.map(function (f) { return htmlIsian(f, o.nilai); }).join('') + '</form>' + (o.catatan || ''),
        kaki: '<button class="btn garis" type="button" data-tutup>Batal</button><button class="btn utama" type="button" data-simpan>' + (o.ikonTombol ? ik(o.ikonTombol) : '') + esc(o.tombol || 'Simpan') + '</button>' });
      pasangZona(d.el);
      if (o.siap) o.siap(d);
      var tombol = $('[data-simpan]', d.el), form = $('form', d.el);
      var kirim = function () {
        var kosong = {}; o.isian.forEach(function (f) { if (f.wajib && f.jenis !== 'berkas') { var x = $('[name="' + f.nama + '"]', form); if (x && !x.value.trim()) kosong[f.nama] = 'Wajib diisi.'; } });
        if (Object.keys(kosong).length) { tandaiSalah(d.el, kosong); return; }
        tombol.classList.add('memuat');
        bacaForm(form, o.isian).then(function (data) { return o.simpan(data, d); }).then(function (r) {
          tombol.classList.remove('memuat');
          if (r !== false) { d.tutup(true); if (r && r.pesan && !o.diamPesan && !r._sudahToast) toast(r.pesan); }
        }, function (e) { tombol.classList.remove('memuat'); if (e.fields) tandaiSalah(d.el, e.fields); toast(e.message, 'bad'); });
      };
      tombol.onclick = kirim;
      form.addEventListener('submit', function (e) { e.preventDefault(); kirim(); });
      form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'file') { e.preventDefault(); kirim(); } });
      return d;
    }
  };
  /* Kotak tampil-sekali untuk kata sandi awal */
  function tampilkanKredensial(judul, baris, catatan) {
    var d = Dialog.buka({ judul: judul, ukuran: 'sempit',
      isi: '<div class="catatan warn">' + ik('peringatan') + '<span>' + esc(catatan || 'Catat sekarang. Kata sandi hanya ditampilkan sekali.') + '</span></div>' +
        baris.map(function (b) { return '<div class="isian"><span class="label">' + esc(b[0]) + '</span><div class="baris antara panel"><b class="mono" style="font-size:15px">' + esc(b[1]) + '</b><button class="btn kecil garis" data-salin="' + esc(b[1]) + '">' + ik('salin', 's') + 'Salin</button></div></div>'; }).join(''),
      kaki: '<button class="btn utama" data-tutup>Sudah saya catat</button>' });
    d.el.addEventListener('click', function (e) { var b = e.target.closest('[data-salin]'); if (b) salin(b.getAttribute('data-salin')); });
  }
  function salin(t) { try { navigator.clipboard.writeText(t).then(function () { toast('Tersalin.'); }, function () { prompt('Salin teks ini:', t); }); } catch (e) { prompt('Salin teks ini:', t); } }

  /* ---------------- komponen tampilan */
  var UI = {
    kosong: function (judul, pesan, tombol, ikon) { return '<div class="kosong"><div class="ilus">' + ik(ikon || 'buku') + '</div><h3>' + esc(judul) + '</h3>' + (pesan ? '<p class="redup">' + esc(pesan) + '</p>' : '') + (tombol || '') + '</div>'; },
    galat: function (e, ulang) { return '<div class="kartu"><div class="kosong"><div class="ilus">' + ik('peringatan') + '</div><h3>Gagal memuat</h3><p class="redup">' + esc(e && e.message || e) + '</p><button class="btn utama" data-aksi="__ulang">' + ik('segarkan') + 'Coba lagi</button></div></div>'; },
    pil: function (status) {
      var m = { 'Terkumpul': 'ok', 'terkumpul': 'ok', 'Aktif': 'ok', 'aktif': 'ok', 'Lunas': 'ok', 'dinilai': 'ok', 'Dinilai': 'ok', 'Terverifikasi': 'ok', 'terbit': 'ok', 'Terbit': 'ok', 'jadi': 'ok', 'Gratis': 'info',
        'Menunggu': 'warn', 'menunggu': 'warn', 'Menunggu Verifikasi': 'warn', 'terlambat': 'warn', 'Terlambat': 'bad', 'tenggat': 'warn', 'dihubungi': 'info', 'baru': 'pink', 'belum': 'net', 'Belum Bayar': 'net',
        'Ditolak': 'bad', 'ditolak': 'bad', 'nonaktif': 'bad', 'Nonaktif': 'bad', 'lewat': 'bad', 'batal': 'net', 'Draf': 'net', 'draf': 'net', 'arsip': 'net' };
      var label = { terkumpul: 'Terkumpul', aktif: 'Aktif', dinilai: 'Dinilai', terbit: 'Terbit', menunggu: 'Menunggu', terlambat: 'Terlambat', tenggat: 'Masa tenggang', belum: 'Belum dikumpulkan', nonaktif: 'Nonaktif', lewat: 'Lewat tenggat', draf: 'Draf', arsip: 'Arsip', baru: 'Baru', dihubungi: 'Dihubungi', jadi: 'Jadi klien', batal: 'Batal' }[status] || status;
      return '<span class="pil ' + (m[status] || 'net') + '">' + esc(label) + '</span>';
    },
    halaman: function (d) {
      var n = Math.max(1, Math.ceil((d.total || 0) / (d.per || 25))); if (n <= 1) return '';
      var h = d.hal || 1, b = '<div class="halaman"><button data-aksi="__hal" data-hal="' + (h - 1) + '"' + (h <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">‹</button>';
      var dari = Math.max(1, Math.min(h - 2, n - 4)), sampai = Math.min(n, dari + 4);
      for (var i = dari; i <= sampai; i++) b += '<button data-aksi="__hal" data-hal="' + i + '" class="' + (i === h ? 'aktif' : '') + '">' + i + '</button>';
      return b + '<button data-aksi="__hal" data-hal="' + (h + 1) + '"' + (h >= n ? ' disabled' : '') + ' aria-label="Berikutnya">›</button></div>';
    },
    kakiTabel: function (d, label) { var dari = d.total ? (d.hal - 1) * d.per + 1 : 0, ke = Math.min(d.total, d.hal * d.per); return '<div class="kaki-tabel"><span>Menampilkan ' + dari + '–' + ke + ' dari ' + F.angka(d.total) + ' ' + (label || 'data') + '</span>' + UI.halaman(d) + '</div>'; },
    /* tabel({ kolom:[{l, isi(r), kelas, utama}], baris, klik(r)→href|aksi, kosong }) — otomatis jadi kartu di HP */
    tabel: function (o) {
      if (!o.baris || !o.baris.length) return o.kosong || UI.kosong('Belum ada data', '');
      return '<div class="tabel-bungkus"><table class="tbl kartu-hp"><thead><tr>' + o.kolom.map(function (k) { return '<th class="' + (k.kelas || '') + '">' + esc(k.l) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        o.baris.map(function (r, i) {
          var atr = o.atribut ? o.atribut(r, i) : '';
          return '<tr ' + atr + '>' + o.kolom.map(function (k) { return '<td data-l="' + esc(k.l) + '" class="' + (k.kelas || '') + (k.utama ? ' utama-hp' : '') + '">' + k.isi(r, i) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
    },
    stat: function (g, label, angka, sub, hias) { return '<div class="stat ' + g + '"><div class="lbl">' + esc(label) + '</div><div class="angka">' + angka + '</div>' + (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + (hias ? '<div class="hias">' + hias + '</div>' : '') + '</div>'; },
    kerangka: function (jenis) {
      var t = function (w) { return '<div class="sk t" style="width:' + w + '"></div>'; };
      if (jenis === 'tabel') return '<div class="kartu">' + t('30%') + t('20%') + '<div style="height:16px"></div>' + [1, 2, 3, 4, 5, 6].map(function () { return '<div class="sk" style="height:42px;margin:8px 0"></div>'; }).join('') + '</div>';
      if (jenis === 'kartu') return '<div class="grid g3">' + [1, 2, 3, 4, 5, 6].map(function () { return '<div class="sk blok" style="height:170px"></div>'; }).join('') + '</div>';
      if (jenis === 'publik') return '<div class="sk blok" style="height:360px"></div><div class="grid g4">' + [1, 2, 3, 4].map(function () { return '<div class="sk kartu-sk"></div>'; }).join('') + '</div>';
      return '<div class="grid g4 dua-hp">' + [1, 2, 3, 4].map(function () { return '<div class="sk kartu-sk"></div>'; }).join('') + '</div><div class="grid g-2-1"><div class="sk blok"></div><div class="sk blok"></div></div>';
    }
  };

  /* ---------------- router */
  var Hal = {}, HST = {};
  function daftar(id, def) { def.id = id; Hal[id] = def; }
  var Router = {
    seq: 0, kini: null, ctx: null,
    rute: function () {
      var h = location.hash.replace(/^#\/?/, ''), q = {}, bag = h.split('?');
      if (bag[1]) new URLSearchParams(bag[1]).forEach(function (v, k) { q[k] = v; });
      var p = bag[0].split('/').filter(Boolean).map(decodeURIComponent);
      if (p[0] === 'a' || p[0] === 'b') return { area: p[0] === 'a' ? 'app' : 'builder', id: (p[0] === 'b' ? 'b-' : '') + (p[1] || (p[0] === 'b' ? 'tenant' : 'dasbor')), params: p.slice(2), q: q };
      return { area: 'publik', id: p[0] ? 'p-' + p[0] : 'p-beranda', params: p.slice(1), q: q };
    },
    ke: function (h) { if (location.hash === h) this.tampilkan(); else location.hash = h; },
    tampilkan: function (opsi) {
      opsi = opsi || {};
      var r = this.rute(), self = this, seq = ++this.seq;
      var def = Hal[r.id];
      if (r.area !== 'publik' && !Sesi.me) { simpanLokal('ep_tujuan', location.hash); return this.ke('#/masuk'); }
      if (r.area === 'app' && Sesi.me && Sesi.me.peran === 'builder') return this.ke('#/b/tenant');
      if (r.area === 'builder' && Sesi.me && Sesi.me.peran !== 'builder') return this.ke('#/a/dasbor');
      if (!def) def = Hal['p-404'];
      if (r.area === 'app' && Sesi.boot && !Sesi.boot.menu.some(function (m) { return m.id === r.id; }) && !def.bebas) def = Hal['p-404'];
      var shellBerubah = Shell.pasang(def.area || r.area, def, r);
      var wadah = $('#isi');
      var st = HST[def.id] = HST[def.id] || {};
      Object.keys(r.q).forEach(function (k) { st[k] = r.q[k]; });
      var ctx = { id: def.id, params: r.params, q: r.q, st: st, seq: seq, basi: function () { return seq !== self.seq; },
        atur: function (patch, diam) { if (patch.hal === undefined) st.hal = 1; Object.keys(patch).forEach(function (k) { st[k] = patch[k]; }); self.tampilkan({ diam: diam !== false, tetapGulir: diam !== false }); } };
      this.kini = def; this.ctx = ctx;
      Shell.judul(typeof def.judul === 'function' ? def.judul(ctx) : def.judul);
      var muat = def.muat ? def.muat(st, r.params) : [];
      var siap = muat.every(function (x) { return Data.ada(x[0], x[1] || {}); });
      var lama = $('.isi-hal', wadah);
      var skeleton = null;
      if (opsi.diam && lama && !shellBerubah) lama.classList.add('meredup');
      else if (!siap) skeleton = setTimeout(function () { if (seq === self.seq) { wadah.innerHTML = '<div class="isi-hal">' + UI.kerangka(def.kerangka) + '</div>'; } }, 90);
      Promise.all(muat.map(function (x) { var pr = Q(x[0], x[1] || {}, x[2]); return x[2] && x[2].opsional ? pr.catch(function (e) { return { __galat: e }; }) : pr; })).then(function (data) {
        clearTimeout(skeleton); if (seq !== self.seq) return;
        var y = W.scrollY, el = document.createElement('div'); el.className = 'isi-hal'; if (opsi.diam) el.style.animation = 'none';
        ctx.el = el; ctx.data = data;
        el.innerHTML = def.render(ctx, data);
        wadah.innerHTML = ''; wadah.appendChild(el);
        if (def.setelah) def.setelah(ctx, data);
        pasangZona(el);
        if (opsi.diam) W.scrollTo(0, y); else if (!opsi.tetapGulir) W.scrollTo(0, 0);
        Shell.aktifkan(def.id);
      }, function (e) {
        clearTimeout(skeleton); if (seq !== self.seq) return;
        if (e.code === 'AUTH_REQUIRED' || e.code === 'TENANT_OFF') return;
        var el = document.createElement('div'); el.className = 'isi-hal'; ctx.el = el; el.innerHTML = UI.galat(e); wadah.innerHTML = ''; wadah.appendChild(el);
      });
    },
    segarkanDiam: debounce(function () { if (Router.kini && !$('.lapis')) Router.tampilkan({ diam: true }); }, 120),
    muatSekarang: function () { var d = this.kini; return d && d.muat ? d.muat(HST[d.id] || {}, this.ctx ? this.ctx.params : []) : []; },
    prefetchPeran: function () {
      var b = Sesi.boot; if (!b) return [];
      return b.menu.slice(0, 5).reduce(function (a, m) { var d = Hal[m.id] || Hal['b-' + m.id.replace(/^b-/, '')]; return d && d.muat ? a.concat(d.muat(HST[d.id] || {}, [])) : a; }, []);
    },
    layarMati: function (msg) {
      Shell.pasang('polos'); var w = $('#isi');
      w.innerHTML = '<div class="isi-hal" style="min-height:80vh;display:grid;place-items:center"><div class="kartu" style="max-width:460px">' + UI.kosong('Layanan sekolah nonaktif', msg || 'Hubungi admin sekolah atau pengelola platform.', '<button class="btn garis" data-aksi="__keluar">' + ik('keluar') + 'Keluar</button>', 'kunci') + '</div></div>';
    }
  };
  /* Simpan (tulis) lalu render ulang dari hasil _sesudah — 1 perjalanan jaringan */
  function simpanLalu(aksi, payload, opsi) {
    opsi = opsi || {};
    var minta = (opsi.sesudah || Router.muatSekarang()).slice(0, 5).concat([['auth.boot', {}]]);   // daftar terbaru + lencana menu, tetap 1 panggilan
    return T(aksi, payload, { sesudah: minta, lengkap: true }).then(function (res) {
      if (opsi.pesan !== false && res.data && res.data.pesan) { toast(res.data.pesan); res.data._sudahToast = true; }
      var b = res.sesudah && res.sesudah[minta.length - 1];
      if (b && b.ok) { Sesi.terapkanBoot(b.data); Shell.lencana(); }
      if (opsi.ke) Router.ke(opsi.ke); else Router.tampilkan({ diam: true, tetapGulir: true });
      return res.data;
    });
  }

  /* klik terdelegasi: data-aksi → def.aksi[nama](el, ctx, ev); data-ubah untuk <select>/input change */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-aksi]'); if (!a) return;
    var n = a.getAttribute('data-aksi'), ctx = Router.ctx, def = Router.kini;
    if (n === '__ulang') { e.preventDefault(); return Router.tampilkan(); }
    if (n === '__keluar') { e.preventDefault(); return Sesi.keluar(); }
    if (n === '__hal') { e.preventDefault(); if (ctx) ctx.atur({ hal: Number(a.getAttribute('data-hal')) }, false); return; }
    if (n.indexOf('shell.') === 0) { e.preventDefault(); return Shell.aksi(n, a, e); }
    if (def && def.aksi && def.aksi[n]) { e.preventDefault(); def.aksi[n](a, ctx, e); }
  });
  document.addEventListener('change', function (e) {
    var a = e.target.closest('[data-ubah]'); if (!a) return;
    var def = Router.kini, n = a.getAttribute('data-ubah');
    if (def && def.ubah && def.ubah[n]) def.ubah[n](a, Router.ctx, e);
  });
  document.addEventListener('input', debounce(function (e) {
    var a = e.target.closest && e.target.closest('[data-cari]'); if (!a || !Router.ctx) return;
    var ctx = Router.ctx; ctx.st.q = a.value.trim(); ctx.st.hal = 1; Router.tampilkan({ diam: true, tetapGulir: true });
    setTimeout(function () { var i = $('[data-cari]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0);
  }, 350));

  /* prefetch niat: kursor/jari mendekati tautan menu */
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/a/"], a[href^="#/b/"]'); if (!a || !Sesi.me) return;
      var bag = a.getAttribute('href').slice(2).split(/[?]/)[0].split('/'), id = (bag[0] === 'b' ? 'b-' : '') + (bag[1] || 'dasbor'), d = Hal[id];
      if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat(HST[id] || {}, bag.slice(2)), true);
    }, { passive: true });
  });

  /* ---------------- shell (publik / app / builder) */
  var Shell = {
    jenis: null,
    pasang: function (area, def, r) {
      var root = $('#root');
      if (area === 'publik') { var s = Sesi.sekolah(); if (this.jenis === 'publik' && this.s === s) { this.navPublik(def.id); return false; } this.jenis = 'publik'; this.s = s; root.innerHTML = Publik.shell(); this.navPublik(def.id); return true; }
      if (area === 'polos') { if (this.jenis === 'polos') return false; this.jenis = 'polos'; root.innerHTML = '<main id="isi" class="konten" style="padding:0"></main>'; return true; }
      if (this.jenis === area && this.u === Sesi.uid()) return false;
      this.jenis = area; this.u = Sesi.uid();
      var b = Sesi.boot || { menu: [], me: Sesi.me || {}, badge: {} };
      var sek = b.sekolah || {}, plat = b.platform || {};
      var merek = area === 'builder' ? '<div class="logo">' + ik('perisai') + '</div><div><b>Konsol Builder</b><small>' + esc(plat.nama || 'EduPortal') + '</small></div>'
        : '<div class="logo">' + (sek.logo_id ? '<img src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(sek.logo_id) + '&sz=w120" alt="">' : ik('topi')) + '</div><div class="potong"><b class="potong">EduPortal</b><small class="potong">' + esc(sek.nama || '') + '</small></div>';
      var pre = area === 'builder' ? '#/b/' : '#/a/';
      var link = function (m) { return pre + m.id.replace(/^b-/, ''); };
      var mode = sek.mode === 'tenggat' ? '<div class="pita">' + ik('peringatan', 's') + 'Masa aktif sekolah telah habis — aplikasi dalam mode baca saja. Hubungi pengelola untuk perpanjangan.</div>' : '';
      var bn = b.menu.slice(0, b.menu.length > 5 ? 4 : 5);
      root.innerHTML = '<div class="app"><aside class="sb" aria-label="Navigasi utama"><a class="sb-merek" href="' + pre + (b.menu[0] ? b.menu[0].id.replace(/^b-/, '') : '') + '">' + merek + '</a>' +
        '<nav>' + b.menu.map(function (m) { return '<a href="' + link(m) + '" data-menu="' + m.id + '">' + ik(m.ikon) + '<span>' + esc(m.label) + '</span><i class="lencana" data-lencana="' + m.id + '" hidden></i></a>'; }).join('') + '</nav>' +
        '<div class="sb-kaki"><div class="kartu-user"><div class="avatar kecil">' + esc(F.inisial(b.me.nama)) + '</div><div class="potong" style="flex:1"><b class="potong">' + esc(b.me.nama) + '</b><small>' + esc(Shell.labelPeran(b.me.peran)) + '</small></div><button class="btn-bulat" style="width:34px;height:34px" data-aksi="__keluar" title="Keluar">' + ik('keluar', 's') + '</button></div></div></aside>' +
        '<div class="kolom-utama">' + mode + '<header class="hdr"><a class="merek merek-hp" href="' + pre + (b.menu[0] ? b.menu[0].id.replace(/^b-/, '') : '') + '"><span class="logo" style="width:36px;height:36px;border-radius:10px">' + (sek.logo_id ? '<img src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(sek.logo_id) + '&sz=w120" alt="">' : ik(area === 'builder' ? 'perisai' : 'topi')) + '</span></a>' +
        '<h1 id="judul" class="potong"></h1>' + (area === 'app' ? '<a class="btn-bulat" href="#/a/pengumuman" title="Pengumuman" data-menu-x="pengumuman">' + ik('lonceng', 's') + '<i class="titik-merah" id="titikNotif" hidden></i></a>' : '') +
        '<div class="pembungkus-rel"><button class="avatar" data-aksi="shell.menuUser" aria-label="Menu akun">' + esc(F.inisial(b.me.nama)) + '</button></div></header>' +
        '<main id="isi" class="konten"></main></div>' +
        '<nav class="bn" aria-label="Navigasi bawah">' + bn.map(function (m) { return '<a href="' + link(m) + '" data-menu="' + m.id + '">' + ik(m.ikon) + '<span>' + esc(m.label.split(' ')[0]) + '</span><i class="lencana" data-lencana="' + m.id + '" hidden></i></a>'; }).join('') +
        (b.menu.length > 5 ? '<button data-aksi="shell.lainnya">' + ik('menu') + '<span>Lainnya</span></button>' : '') + '</nav></div>';
      this.lencana();
      return true;
    },
    labelPeran: function (p) { return { builder: 'Pemilik Platform', super_admin: 'Super Admin', bendahara: 'Bendahara', guru: 'Guru', siswa: 'Siswa', orang_tua: 'Orang Tua / Wali' }[p] || p; },
    judul: function (t) { var j = $('#judul'); if (j) j.textContent = t || ''; document.title = (t ? t + ' — ' : '') + 'EduPortal'; },
    aktifkan: function (id) { $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-menu') === id || (Hal[id] && Hal[id].induk === a.getAttribute('data-menu'))); }); },
    lencana: function () {
      var b = (Sesi.boot && Sesi.boot.badge) || {};
      $$('[data-lencana]').forEach(function (x) { var n = b[x.getAttribute('data-lencana')]; x.hidden = !n; x.textContent = n > 99 ? '99+' : n; });
    },
    navPublik: function (id) { $$('[data-pub]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-pub') === id); }); },
    aksi: function (n, el) {
      if (n === 'shell.menuUser') {
        var ada = $('.menu-tarik'); if (ada) { ada.remove(); return; }
        var b = Sesi.boot || { me: Sesi.me || {} }, pre = Sesi.me && Sesi.me.peran === 'builder' ? '#/b/' : '#/a/';
        var m = document.createElement('div'); m.className = 'menu-tarik';
        m.innerHTML = '<div class="kepala"><b>' + esc(b.me.nama) + '</b><div class="kecil redup">' + esc(b.me.email || b.me.nomor_induk || '') + ' · ' + esc(Shell.labelPeran(b.me.peran)) + '</div></div>' +
          '<a href="' + pre + 'akun">' + ik('pengguna', 's') + 'Akun & kata sandi</a>' + (pre === '#/a/' ? '<a href="#/">' + ik('sekolah', 's') + 'Lihat portal sekolah</a>' : '') +
          (PWA.bisa() ? '<button data-aksi="shell.pasang">' + ik('hp', 's') + 'Pasang aplikasi</button>' : '') + '<button data-aksi="__keluar">' + ik('keluar', 's') + 'Keluar</button>';
        el.parentNode.appendChild(m);
        setTimeout(function () { document.addEventListener('click', function tutup(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', tutup); } }); }, 0);
      }
      if (n === 'shell.lainnya') {
        var bb = Sesi.boot, pre2 = Sesi.me && Sesi.me.peran === 'builder' ? '#/b/' : '#/a/';
        var d = Dialog.buka({ judul: 'Menu', isi: '<div class="grid g3" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">' + bb.menu.map(function (m) {
          return '<a href="' + pre2 + m.id.replace(/^b-/, '') + '" class="kartu rapat interaktif" style="text-align:center;display:grid;gap:6px;justify-items:center;box-shadow:none;background:var(--bg2)">' + ik(m.ikon) + '<span class="kecil tebal">' + esc(m.label) + '</span></a>';
        }).join('') + '</div><a class="btn garis penuh" href="' + pre2 + 'akun">' + ik('pengguna', 's') + 'Akun saya</a><button class="btn bahaya-garis penuh" data-aksi="__keluar">' + ik('keluar', 's') + 'Keluar</button>' });
        d.el.addEventListener('click', function (e) { if (e.target.closest('a,[data-aksi]')) d.tutup(); });
      }
      if (n === 'shell.pasang') PWA.pasang();
    }
  };

  /* ---------------- PWA: pasang aplikasi */
  var PWA = {
    ev: null,
    bisa: function () { return !!this.ev; },
    pasang: function () {
      if (this.ev) { this.ev.prompt(); this.ev.userChoice.then(function () { PWA.ev = null; }); return; }
      Dialog.buka({ judul: 'Pasang di HP', ukuran: 'sempit', isi: '<p><b>Android (Chrome):</b> menu ⋮ → <b>Instal aplikasi</b> / Tambahkan ke layar utama.</p><p><b>iPhone (Safari):</b> tombol Bagikan ⬆ → <b>Tambahkan ke Layar Utama</b>.</p>', kaki: '<button class="btn utama" data-tutup>Mengerti</button>' });
    }
  };
  W.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PWA.ev = e; });

  var Publik = { shell: function () { return '<main id="isi"></main>'; } };   // diganti oleh hal-publik.js

  W.EP = { $: $, $$: $$, esc: esc, F: F, gambar: gambar, urlBerkas: urlBerkas, toast: toast, API: API, Data: Data, Q: Q, T: T, Sesi: Sesi, Router: Router, Shell: Shell, Hal: Hal, HST: function () { return HST; },
    daftar: daftar, Dialog: Dialog, konfirmasi: konfirmasi, Form: Form, Berkas: Berkas, UI: UI, simpanLalu: simpanLalu, tampilkanKredensial: tampilkanKredensial, salin: salin,
    terapkanWarna: terapkanWarna, ApiError: ApiError, PWA: PWA, Publik: Publik, debounce: debounce, hashData: hashData, bacaLokal: bacaLokal, simpanLokal: simpanLokal, htmlIsian: htmlIsian, bacaForm: bacaForm, tandaiSalah: tandaiSalah, keTanggal: keTanggal };
})(window);
