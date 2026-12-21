/* hal-publik.js — Portal publik sekolah (beranda, profil, berita, galeri), halaman platform, masuk, daftar, cek kwitansi. */
(function (W) {
  'use strict';
  var E = W.EP, esc = E.esc, F = E.F, $ = E.$, ik = W.ik;
  function ctxPub(extra) { var o = E.Sesi.konteksPublik(); Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return o; }
  function pubCache() { return E.bacaLokal('ep_pub_' + (E.Sesi.sekolah() || location.hostname), true) || {}; }
  function simpanPub(profil) { E.simpanLokal('ep_pub_' + (E.Sesi.sekolah() || location.hostname), { nama: profil.nama_sekolah, logo_id: profil.logo_id, warna_utama: profil.warna_utama, warna_kedua: profil.warna_kedua, alamat: profil.alamat, telepon: profil.telepon, email: profil.email, daftar_mandiri: profil.daftar_mandiri }); }
  function merekHtml(p) {
    return '<a class="merek" href="#/"><span class="logo">' + (p.logo_id ? '<img src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(p.logo_id) + '&sz=w120" alt="">' : ik('topi')) + '</span><span class="potong"><b class="potong">' + esc(p.nama || 'EduPortal') + '</b><small>EduPortal Sekolah &amp; LMS</small></span></a>';
  }

  E.Publik.shell = function () {
    var p = pubCache(), s = E.Sesi.sekolah(), masuk = E.Sesi.me;
    if (p.warna_utama) E.terapkanWarna(p.warna_utama, p.warna_kedua);
    var nav = s ? [['p-beranda', '#/', 'Beranda'], ['p-profil', '#/profil', 'Profil'], ['p-berita', '#/berita', 'Berita'], ['p-galeri', '#/galeri', 'Galeri']] : [];
    return '<header class="pub-hdr"><div class="isi"><span id="pubMerek">' + merekHtml(p) + '</span>' +
      '<nav class="pub-nav" aria-label="Navigasi portal">' + nav.map(function (n) { return '<a href="' + n[1] + '" data-pub="' + n[0] + '">' + n[2] + '</a>'; }).join('') + '</nav>' +
      '<div class="baris" style="margin-left:auto"><button class="btn garis-pink sembunyi-hp" data-aksi="pub.demo">Minta Demo</button>' +
      (masuk ? '<a class="btn utama" href="' + (masuk.peran === 'builder' ? '#/b/tenant' : '#/a/dasbor') + '">' + ik('dasbor', 's') + 'Dashboard</a>' : '<a class="btn utama" href="#/masuk">' + ik('masuk', 's') + 'Masuk</a>') + '</div></div>' +
      (nav.length ? '<nav class="pub-nav-hp">' + nav.map(function (n) { return '<a href="' + n[1] + '" data-pub="' + n[0] + '">' + n[2] + '</a>'; }).join('') + '<a href="#" data-aksi="pub.demo">Minta Demo</a></nav>' : '') + '</header>' +
      '<main id="isi" class="pub-utama"></main>' +
      '<footer class="pub-kaki"><div class="isi" id="pubKaki"><div><b style="color:var(--teks);font-family:var(--f-judul)">' + esc(p.nama || 'EduPortal') + '</b><div>' + esc([p.alamat, p.telepon, p.email].filter(Boolean).join(' · ')) + '</div></div><div>© ' + new Date().getFullYear() + ' EduPortal Sekolah &amp; LMS. Hak cipta dilindungi.</div></div></footer>';
  };
  function perbaruiMerek(profil) {
    simpanPub(profil); E.terapkanWarna(profil.warna_utama, profil.warna_kedua);
    var m = $('#pubMerek'); if (m) m.innerHTML = merekHtml({ nama: profil.nama_sekolah, logo_id: profil.logo_id });
    var k = $('#pubKaki b'); if (k) k.textContent = profil.nama_sekolah;
    var k2 = $('#pubKaki div div'); if (k2) k2.textContent = [profil.alamat, profil.telepon, profil.email].filter(Boolean).join(' · ');
  }

  /* ---------------- Minta Demo (WhatsApp) */
  function bukaDemo() {
    E.Form.dialog({ judul: 'Minta Demo Web Sekolah', tombol: 'Kirim & buka WhatsApp', ikonTombol: 'wa',
      pengantar: '<p class="redup">Isi data singkat berikut. Tim kami akan menghubungi Anda lewat WhatsApp untuk jadwal demo.</p>',
      isian: [{ nama: 'nama', label: 'Nama Anda', wajib: true, contoh: 'Ibu Ratna' }, { nama: 'sekolah', label: 'Nama sekolah / yayasan', wajib: true, contoh: 'SMA Negeri 3 Nusantara' },
        { nama: 'hp', label: 'Nomor WhatsApp', wajib: true, jenis: 'tel', contoh: '0812xxxxxxx' }, { nama: 'email', label: 'Email (opsional)', jenis: 'email' },
        { nama: 'pesan', label: 'Kebutuhan / pertanyaan (opsional)', jenis: 'teks-panjang', penuh: true, baris: 3 }],
      simpan: function (d, dlg) {
        d.s = E.Sesi.sekolah();
        var jendela = null; try { jendela = W.open('', '_blank'); } catch (e) { }
        return E.T('publik.demo', d).then(function (r) {
          if (r.wa && jendela) { jendela.location = r.wa; }
          else { if (jendela) jendela.close(); if (r.wa) E.Dialog.buka({ judul: 'Lanjutkan ke WhatsApp', ukuran: 'sempit', isi: '<p>Permintaan Anda sudah tercatat.</p><a class="btn utama penuh" target="_blank" rel="noopener" href="' + esc(r.wa) + '">' + ik('wa') + 'Buka WhatsApp</a>', kaki: '' }); }
          return r;
        }, function (e) { if (jendela) jendela.close(); throw e; });
      } });
  }
  var aksiPub = { 'pub.demo': function () { bukaDemo(); } };

  /* ---------------- Beranda / platform */
  E.daftar('p-beranda', { area: 'publik', judul: 'Beranda', kerangka: 'publik',
    muat: function () { return E.Sesi.sekolah() ? [['publik.beranda', ctxPub()]] : [['publik.beranda', ctxPub(), { opsional: true }], ['publik.platform', {}]]; },
    render: function (ctx, d) {
      var b = d[0];
      if (!b || b.__galat) return renderPlatform(d[1] || {});
      perbaruiMerek(b.profil);
      var p = b.profil, s = b.statistik;
      return '<section class="hero"><div class="teks"><span class="lencana-hero">' + ik('cekBulat', 's') + esc([p.akreditasi, p.kurikulum].filter(Boolean).join(' · ') || 'Sekolah digital') + '</span>' +
        '<h1>' + esc(p.hero_judul || p.nama_sekolah) + '</h1><p>' + esc(p.hero_teks || p.tagline) + '</p>' +
        '<div class="baris bungkus"><button class="btn utama besar" data-aksi="pub.demo">' + ik('pesan', 's') + 'Minta Demo Web Sekolah</button><a class="btn garis besar" href="#/profil">Kenali Sekolah Kami</a></div></div>' +
        E.gambar(p.hero_id, 1400, '', p.nama_sekolah) + '</section>' +
        '<section class="grid g4 dua-hp">' + E.UI.stat('g1', 'Siswa Aktif', F.angka(s.siswa), 'Terdaftar tahun ajaran ini', G.hiasBatang()) + E.UI.stat('g2', 'Guru & Staf', F.angka(s.guru), 'Tenaga pendidik', G.hiasBatang()) +
        E.UI.stat('g3', 'Rombel Kelas', F.angka(s.kelas), s.tingkat ? 'Kelas ' + s.tingkat : '', G.hiasBatang()) + E.UI.stat('g4', 'Tahun Berdiri', s.usia ? s.usia + ' Th' : (s.tahun_berdiri || '-'), s.tahun_berdiri ? 'Mengabdi sejak ' + s.tahun_berdiri : '', G.hiasBatang()) + '</section>' +
        (b.pengumuman.length ? '<section><div class="bagian-kepala"><div><h2>Pengumuman</h2><p>Informasi resmi dari sekolah</p></div></div><div class="grid g3">' + b.pengumuman.map(function (x) { return '<div class="peng-item"><span class="kecil redup">' + F.tgl(x.terbit_pada) + '</span><h3>' + esc(x.judul) + '</h3><p class="dua-baris">' + esc(x.isi) + '</p></div>'; }).join('') + '</div></section>' : '') +
        '<section><div class="bagian-kepala"><div><h2>Berita Terbaru</h2><p>Kabar kegiatan dan prestasi terbaru dari sekolah</p></div><a href="#/berita" class="tebal">Lihat Semua Berita</a></div>' +
        (b.berita.length ? '<div class="grid g3">' + b.berita.map(kartuBerita).join('') + '</div>' : E.UI.kosong('Belum ada berita', 'Berita sekolah akan tampil di sini.', '', 'koran')) + '</section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Galeri Kegiatan</h2><a href="#/galeri" class="tebal">Buka Semua Album</a></div>' +
        (b.foto.length ? '<div class="galeri-strip">' + b.foto.slice(0, 4).map(function (f, i) { return '<div data-aksi="pub.lihat" data-i="' + i + '">' + E.gambar(f.file_id, 600, '', f.keterangan) + '</div>'; }).join('') + '</div>' : '<div class="galeri-strip">' + [1, 2, 3, 4].map(function () { return E.gambar('', 0); }).join('') + '</div><p class="redup kecil" style="margin-top:10px">Foto kegiatan akan tampil di sini setelah admin mengunggah ke Galeri.</p>') + '</section>';
    },
    setelah: function (ctx, d) { ctx.foto = d[0] && d[0].foto; },
    aksi: Object.assign({ 'pub.lihat': function (el, ctx) { lightbox(ctx.foto || [], +el.getAttribute('data-i')); } }, aksiPub)
  });
  function kartuBerita(x) {
    return '<a class="berita-kartu" href="#/berita/' + encodeURIComponent(x.id) + '">' + E.gambar(x.gambar_id, 900, '', x.judul) + '<div class="badan"><span class="pil biru" style="justify-self:start">' + F.tgl(x.terbit_pada) + '</span><h3>' + esc(x.judul) + '</h3><p class="dua-baris">' + esc(x.ringkasan) + '</p></div></a>';
  }
  function renderPlatform(pl) {
    var fitur = [['sekolah', 'Portal profil sekolah', 'Beranda, profil, berita, dan galeri dengan logo & warna sekolah sendiri.'], ['buku', 'Kelas digital', 'Materi, tugas bertenggat, pengumpulan online, dan penilaian dengan catatan.'],
      ['keluarga', 'Pantauan orang tua', 'Orang tua melihat tugas, nilai, dan pengumuman anak dari ponsel.'], ['dompet', 'Tagihan SPP', 'Tagihan bulanan, unggah bukti transfer, verifikasi, dan kwitansi ber-QR.'],
      ['grafik', 'Laporan siap unduh', 'Rekap keaktifan, pengumpulan tugas, nilai, dan keuangan ke CSV/PDF.'], ['hp', 'Bisa dipasang di HP', 'Aplikasi web (PWA) yang ringan, cepat, dan bisa dibuka seperti aplikasi.']];
    return '<section class="platform-hero kartu"><span class="lencana-hero">' + ik('topi', 's') + esc(pl.nama || 'EduPortal') + ' · Website Sekolah + E-Learning</span><h1>Satu ruang untuk sekolah, guru, siswa & orang tua</h1>' +
      '<p>Satukan profil sekolah, berita, galeri, ruang kelas digital, tugas, nilai, dan tagihan dalam satu platform yang mudah dipakai.</p>' +
      '<div class="baris bungkus" style="justify-content:center"><button class="btn utama besar" data-aksi="pub.demo">' + ik('wa', 's') + 'Minta Demo Web Sekolah</button><a class="btn garis besar" href="#/masuk">' + ik('masuk', 's') + 'Masuk</a></div></section>' +
      '<section class="fitur">' + fitur.map(function (f, i) { return '<div class="kartu"><div class="ikon-bulat c' + (i % 5 + 1) + '" style="margin-bottom:12px">' + ik(f[0]) + '</div><h3>' + f[1] + '</h3><p class="redup" style="margin-top:6px">' + f[2] + '</p></div>'; }).join('') + '</section>';
  }
  function lightbox(foto, i) {
    if (!foto.length) return;
    var lb = document.createElement('div'); lb.className = 'lightbox';
    var gambar = function () { lb.innerHTML = '<img src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(foto[i].file_id) + '&sz=w1600" alt="' + esc(foto[i].keterangan || '') + '"><button class="btn-bulat tutup" aria-label="Tutup">' + ik('x') + '</button>' + (foto.length > 1 ? '<button class="btn-bulat kiri" aria-label="Sebelumnya">' + ik('kiri') + '</button><button class="btn-bulat kanan" aria-label="Berikutnya">' + ik('kanan') + '</button>' : ''); };
    gambar(); document.body.appendChild(lb);
    var tutup = function () { lb.remove(); document.removeEventListener('keydown', kb); };
    var geser = function (n) { i = (i + n + foto.length) % foto.length; gambar(); };
    var kb = function (e) { if (e.key === 'Escape') tutup(); if (e.key === 'ArrowLeft') geser(-1); if (e.key === 'ArrowRight') geser(1); };
    document.addEventListener('keydown', kb);
    lb.addEventListener('click', function (e) { if (e.target.closest('.kiri')) geser(-1); else if (e.target.closest('.kanan')) geser(1); else if (e.target === lb || e.target.closest('.tutup')) tutup(); });
  }

  /* ---------------- Profil */
  E.daftar('p-profil', { area: 'publik', judul: 'Profil Sekolah',
    muat: function () { return [['publik.profil', ctxPub()]]; },
    render: function (ctx, d) {
      var p = d[0].profil, s = d[0].statistik; perbaruiMerek(p);
      var fakta = [['lokasi', 'Alamat', p.alamat], ['telepon', 'Telepon', p.telepon], ['email', 'Email', p.email], ['bendera', 'Tahun berdiri', p.tahun_berdiri], ['cekBulat', 'Akreditasi', p.akreditasi], ['buku', 'Kurikulum', p.kurikulum]].filter(function (f) { return f[2]; });
      var misi = String(p.misi || '').split(/\n+/).filter(Boolean);
      return '<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,2fr)" id="profilGrid"><div class="kartu tumpuk"><div class="merek"><span class="logo" style="width:64px;height:64px;border-radius:18px">' + (p.logo_id ? '<img src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(p.logo_id) + '&sz=w200" alt="">' : ik('topi', 'l')) + '</span><span><b style="font-size:18px">' + esc(p.nama_sekolah) + '</b><small>' + esc(p.tagline) + '</small></span></div>' +
        '<div class="pemisah"></div>' + fakta.map(function (f) { return '<div class="baris atas"><span class="ikon-kotak" style="width:36px;height:36px">' + ik(f[0], 's') + '</span><div><div class="kecil redup">' + f[1] + '</div><b>' + esc(f[2]) + '</b></div></div>'; }).join('') +
        '<div class="grid g2" style="gap:10px;margin-top:6px"><div class="panel"><div class="kecil redup">Siswa aktif</div><div class="angka-besar">' + F.angka(s.siswa) + '</div></div><div class="panel"><div class="kecil redup">Guru & staf</div><div class="angka-besar">' + F.angka(s.guru) + '</div></div></div></div>' +
        '<div class="tumpuk">' + (p.visi ? '<div class="kartu"><h2 style="color:var(--c1-gelap)">Visi</h2><p style="font-size:16px;margin-top:8px;line-height:1.65">' + esc(p.visi) + '</p></div>' : '') +
        (misi.length ? '<div class="kartu"><h2 style="color:var(--c1-gelap)">Misi</h2><ol style="margin:10px 0 0;padding-left:20px;display:grid;gap:6px;font-size:15px">' + misi.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ol></div>' : '') +
        (p.sejarah ? '<div class="kartu"><h2 style="color:var(--c1-gelap)">Sejarah singkat</h2><p class="pre" style="margin-top:8px;line-height:1.7">' + esc(p.sejarah) + '</p></div>' : '') +
        (!p.visi && !misi.length && !p.sejarah ? '<div class="kartu">' + E.UI.kosong('Profil belum diisi', 'Admin dapat mengisi visi, misi, dan sejarah di menu Pengaturan.', '', 'sekolah') + '</div>' : '') + '</div></div>';
    },
    setelah: function (ctx) { if (W.innerWidth < 1024) ctx.el.querySelector('#profilGrid').style.gridTemplateColumns = 'minmax(0,1fr)'; },
    aksi: aksiPub
  });

  /* ---------------- Berita (daftar & detail) */
  E.daftar('p-berita', { area: 'publik', judul: 'Berita', kerangka: 'kartu',
    muat: function (st, params) { return params[0] ? [['publik.beritaDetail', ctxPub({ id: params[0] })]] : [['publik.berita', ctxPub({ hal: st.hal || 1, q: st.q || '' })]]; },
    render: function (ctx, d) {
      if (ctx.params[0]) {
        var b = d[0];
        return '<article class="artikel kartu"><a href="#/berita" class="tebal">' + ik('kiri', 's') + ' Semua berita</a><h1 style="font-size:28px;margin-top:14px">' + esc(b.judul) + '</h1><div class="redup" style="margin-top:6px">' + F.hariTgl(b.terbit_pada) + (b.penulis ? ' · ' + esc(b.penulis) : '') + '</div>' +
          (b.gambar_id ? E.gambar(b.gambar_id, 1400, '', b.judul) : '<div style="height:16px"></div>') + '<div class="isi-artikel">' + esc(b.isi) + '</div></article>' +
          (b.lainnya.length ? '<section><div class="bagian-kepala"><h2>Berita lainnya</h2></div><div class="grid g3">' + b.lainnya.map(kartuBerita).join('') + '</div></section>' : '');
      }
      var x = d[0];
      return '<div class="bagian-kepala"><div><h1>Berita Sekolah</h1><p>Kabar kegiatan, prestasi, dan informasi terbaru</p></div><div class="inp-ikon" style="width:min(320px,100%)">' + ik('cari', 's') + '<input class="inp cari" data-cari placeholder="Cari berita…" value="' + esc(ctx.st.q || '') + '"></div></div>' +
        (x.items.length ? '<div class="grid g3">' + x.items.map(kartuBerita).join('') + '</div>' + E.UI.kakiTabel(x, 'berita') : E.UI.kosong('Belum ada berita', ctx.st.q ? 'Coba kata kunci lain.' : '', '', 'koran'));
    },
    aksi: aksiPub
  });

  /* ---------------- Galeri (album & foto) */
  E.daftar('p-galeri', { area: 'publik', judul: 'Galeri', kerangka: 'kartu',
    muat: function (st, params) { return params[0] ? [['publik.album', ctxPub({ id: params[0] })]] : [['publik.galeri', ctxPub()]]; },
    render: function (ctx, d) {
      if (ctx.params[0]) {
        var a = d[0];
        return '<div class="bagian-kepala"><div><a href="#/galeri" class="tebal">' + ik('kiri', 's') + ' Semua album</a><h1 style="margin-top:8px">' + esc(a.album.judul) + '</h1><p>' + esc(a.album.deskripsi || '') + '</p></div><span class="pil pink">' + a.foto.length + ' foto</span></div>' +
          (a.foto.length ? '<div class="foto-grid">' + a.foto.map(function (f, i) { return '<div data-aksi="pub.lihat" data-i="' + i + '">' + E.gambar(f.file_id, 700, '', f.keterangan) + '</div>'; }).join('') + '</div>' : E.UI.kosong('Album masih kosong', '', '', 'foto'));
      }
      return '<div class="bagian-kepala"><div><h1>Galeri Kegiatan</h1><p>Dokumentasi kegiatan sekolah</p></div></div>' +
        (d[0].length ? '<div class="grid g3">' + d[0].map(function (a) { return '<a class="berita-kartu" href="#/galeri/' + encodeURIComponent(a.id) + '">' + E.gambar(a.sampul_id, 900, '', a.judul) + '<div class="badan"><h3>' + esc(a.judul) + '</h3><p>' + a.jumlah + ' foto · ' + F.tgl(a.dibuat_pada) + '</p></div></a>'; }).join('') + '</div>' : E.UI.kosong('Belum ada album', 'Foto kegiatan sekolah akan tampil di sini.', '', 'foto'));
    },
    setelah: function (ctx, d) { ctx.foto = ctx.params[0] ? d[0].foto : []; },
    aksi: Object.assign({ 'pub.lihat': function (el, ctx) { lightbox(ctx.foto || [], +el.getAttribute('data-i')); } }, aksiPub)
  });

  /* ---------------- Masuk */
  E.daftar('p-masuk', { area: 'polos', judul: 'Masuk',
    render: function () {
      var s = E.Sesi.sekolah(), p = pubCache();
      return '<div class="masuk"><div class="sisi"><a class="merek" href="#/" style="color:#fff"><span class="logo" style="background:rgba(255,255,255,.2)">' + ik('topi') + '</span><b style="color:#fff">EduPortal</b></a><div><h2>Satu Ruang untuk Sekolah, Guru, Siswa & Orang Tua</h2><p>Masuk untuk mengakses kelas digital, pengumpulan tugas, rekap nilai, tagihan, dan pengumuman resmi ' + esc(p.nama || 'sekolah') + '.</p></div><small style="opacity:.8">© ' + new Date().getFullYear() + ' EduPortal Sekolah &amp; LMS</small></div>' +
        '<div class="form-sisi"><form class="kotak" id="fMasuk" novalidate><div class="hanya-hp" style="text-align:center"><span class="logo" style="width:56px;height:56px;border-radius:16px;background:var(--grad);display:inline-grid;place-items:center;color:#fff">' + ik('topi', 'l') + '</span></div>' +
        '<div><h1>Masuk ke Akun Anda</h1><p class="redup kecil" style="margin-top:4px">Gunakan email atau NIS yang terdaftar di sekolah.</p></div>' +
        E.htmlIsian({ nama: 's', label: 'Kode sekolah', contoh: 'mis. demo', bantu: s ? '' : 'Tanyakan ke admin sekolah. Pemilik platform: kosongkan.' }, { s: s }) +
        E.htmlIsian({ nama: 'id', label: 'Email atau NIS', contoh: 'nama@sekolah.sch.id' }, {}) +
        '<div class="isian" data-isian="sandi"><label for="f_sandi">Kata sandi</label><div class="inp-ikon">' + ik('kunci', 's') + '<input class="inp" id="f_sandi" name="sandi" type="password" autocomplete="current-password" placeholder="Masukkan kata sandi"><button type="button" class="btn ikon kecil hantu ujung" data-aksi="lihatSandi" aria-label="Tampilkan kata sandi">' + ik('mata', 's') + '</button></div><span class="salah" hidden></span></div>' +
        '<button class="btn utama besar penuh" type="submit" id="bMasuk">Masuk</button>' +
        '<div class="baris antara kecil"><a href="#/daftar">Daftar akun / kode orang tua</a><a href="#/">Kembali ke portal</a></div></form></div></div>';
    },
    setelah: function (ctx) {
      var f = $('#fMasuk', ctx.el);
      var idInp = $('[name=id]', f); if (E.bacaLokal('ep_id_terakhir')) idInp.value = E.bacaLokal('ep_id_terakhir');
      setTimeout(function () { (idInp.value ? $('[name=sandi]', f) : idInp).focus(); }, 60);
      E.API.hangatkan(E.Sesi.sekolah() || 'platform');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var s = $('[name=s]', f).value.trim().toLowerCase(), id = idInp.value.trim(), sandi = $('[name=sandi]', f).value, b = $('#bMasuk', f);
        var kosong = {}; if (!id) kosong.id = 'Wajib diisi.'; if (!sandi) kosong.sandi = 'Wajib diisi.';
        if (Object.keys(kosong).length) return E.tandaiSalah(f, kosong);
        b.classList.add('memuat'); b.textContent = 'Memeriksa…';
        E.Sesi.masuk(s, id, sandi).then(function (boot) {
          E.simpanLokal('ep_id_terakhir', id);
          var tujuan = E.bacaLokal('ep_tujuan'); E.simpanLokal('ep_tujuan', null);
          var awal = boot.me.peran === 'builder' ? '#/b/tenant' : '#/a/' + (boot.menu[0] ? boot.menu[0].id : 'dasbor');
          E.Router.ke(tujuan && tujuan.indexOf(boot.me.peran === 'builder' ? '#/b/' : '#/a/') === 0 ? tujuan : awal);
          E.toast('Selamat datang, ' + boot.me.nama.split(/[ ,]/)[0] + '!');
        }, function (er) { b.classList.remove('memuat'); b.textContent = 'Masuk'; E.tandaiSalah(f, er.fields || { sandi: er.message }); E.toast(er.message, 'bad'); });
      });
    },
    aksi: { lihatSandi: function (el) { var i = el.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; el.innerHTML = ik(i.type === 'password' ? 'mata' : 'mataTutup', 's'); } }
  });

  /* ---------------- Daftar (orang tua dengan kode / siswa bila dibuka sekolah) */
  E.daftar('p-daftar', { area: 'polos', judul: 'Daftar Akun',
    render: function () {
      return '<div class="masuk"><div class="sisi"><a class="merek" href="#/" style="color:#fff"><span class="logo" style="background:rgba(255,255,255,.2)">' + ik('topi') + '</span><b style="color:#fff">EduPortal</b></a><div><h2>Pantau belajar anak dari ponsel</h2><p>Orang tua: masukkan kode undangan dari wali kelas agar akun langsung tertaut ke anak.</p></div><span></span></div>' +
        '<div class="form-sisi"><form class="kotak" id="fDaftar" novalidate><div><h1>Daftar Akun</h1><p class="redup kecil" style="margin-top:4px">Sudah punya akun? <a href="#/masuk">Masuk</a></p></div>' +
        '<div class="form-grid">' + [{ nama: 's', label: 'Kode sekolah', wajib: true, penuh: true }, { nama: 'kode', label: 'Kode undangan orang tua', contoh: 'mis. RIZKY1', bantu: 'Kosongkan bila mendaftar sebagai siswa.', penuh: true },
          { nama: 'nama', label: 'Nama lengkap', wajib: true, penuh: true }, { nama: 'email', label: 'Email', jenis: 'email' }, { nama: 'nomor_induk', label: 'NIS (khusus siswa)' }, { nama: 'hp', label: 'Nomor HP', jenis: 'tel' },
          { nama: 'sandi', label: 'Kata sandi', jenis: 'password', wajib: true, bantu: 'Minimal 8 karakter' }].map(function (x) { return E.htmlIsian(x, { s: E.Sesi.sekolah() }); }).join('') + '</div>' +
        '<button class="btn utama besar penuh" type="submit">Daftar</button></form></div></div>';
    },
    setelah: function (ctx) {
      var f = $('#fDaftar', ctx.el);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var d = {}; ['s', 'kode', 'nama', 'email', 'nomor_induk', 'hp', 'sandi'].forEach(function (k) { d[k] = $('[name=' + k + ']', f).value.trim(); });
        d.s = d.s.toLowerCase();
        var b = $('button[type=submit]', f); b.classList.add('memuat');
        E.T('auth.daftar', d).then(function (r) { b.classList.remove('memuat'); E.toast(r.pesan, r.status === 'aktif' ? 'ok' : 'info'); E.simpanLokal('ep_s', d.s); E.simpanLokal('ep_id_terakhir', d.email || d.nomor_induk); E.Router.ke('#/masuk'); },
          function (er) { b.classList.remove('memuat'); E.tandaiSalah(f, er.fields || {}); E.toast(er.message, 'bad'); });
      });
    }
  });

  /* ---------------- Cek keaslian kwitansi (dari QR) */
  E.daftar('p-kwitansi', { area: 'publik', judul: 'Cek Kwitansi',
    muat: function (st, params) { return [['kwitansi.verify', { kode: params[0] || '' }]]; },
    render: function (ctx, d) {
      var r = d[0];
      return '<div class="kartu" style="max-width:560px;margin:0 auto;text-align:center;display:grid;gap:14px;justify-items:center"><div class="ikon-bulat ' + (r.asli ? 'c5' : 'c1') + '" style="width:72px;height:72px">' + ik(r.asli ? 'cekBulat' : 'peringatan', 'l') + '</div>' +
        '<h1>' + (r.asli ? 'Kwitansi Asli' : 'Kwitansi Tidak Valid') + '</h1><p class="redup">' + esc(r.pesan) + '</p>' +
        (r.asli ? '<div class="panel" style="width:100%;text-align:left;display:grid;gap:6px"><div class="baris antara"><span class="redup">Nomor</span><b class="mono">' + esc(r.no) + '</b></div><div class="baris antara"><span class="redup">Sekolah</span><b>' + esc(r.sekolah) + '</b></div><div class="baris antara"><span class="redup">Siswa</span><b>' + esc(r.siswa) + '</b></div><div class="baris antara"><span class="redup">Pembayaran</span><b>' + esc(r.item.join(', ')) + '</b></div><div class="baris antara"><span class="redup">Total</span><b>' + F.rp(r.total) + '</b></div><div class="baris antara"><span class="redup">Diverifikasi</span><b>' + F.tglJam(r.tanggal) + '</b></div></div>' : '') + '</div>';
    }
  });

  E.daftar('p-404', { judul: 'Tidak ditemukan', bebas: true,
    render: function () { return '<div class="kartu">' + E.UI.kosong('Halaman tidak ditemukan', 'Alamat yang Anda buka tidak tersedia untuk akun ini.', '<a class="btn utama" href="#/">Kembali</a>', 'peringatan') + '</div>'; } });
})(window);
