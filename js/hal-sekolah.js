/* hal-sekolah.js — Dashboard per peran, manajemen guru/siswa/orang tua, pengumuman, berita, galeri, pengaturan, laporan, akun. */
(function (W) {
  'use strict';
  var E = W.EP, esc = E.esc, F = E.F, $ = E.$, $$ = E.$$, ik = W.ik, UI = E.UI;
  function peran() { return E.Sesi.me ? E.Sesi.me.peran : ''; }
  function ikonAksi(teks) { var t = String(teks).toLowerCase(); return /kumpul/.test(t) ? ['file', 'c2'] : /nilai|menilai/.test(t) ? ['bintang', 'c4'] : /berita|pengumuman/.test(t) ? ['koran', 'c3'] : /tagihan|bayar|kwitansi/.test(t) ? ['dompet', 'c5'] : ['tugas', 'c1']; }
  function kartuPengumuman(list) {
    if (!list.length) return UI.kosong('Belum ada pengumuman', '', '', 'toa');
    return '<div class="tumpuk rapat" style="gap:12px">' + list.map(function (x) { return '<div class="peng-item"><div class="baris"><span class="pil ' + ({ Akademik: 'pink', Guru: 'ungu', Sekolah: 'ok', Kelas: 'info' }[x.kategori] || 'net') + '">' + esc(x.kategori || 'Info') + '</span><span class="kecil redup">' + F.tgl(x.terbit_pada) + '</span></div><h3>' + esc(x.judul) + '</h3><p class="dua-baris">' + esc(x.isi) + '</p></div>'; }).join('') + '</div>';
  }
  E.kartuPengumuman = kartuPengumuman;

  /* ============================== DASHBOARD */
  E.daftar('dasbor', { judul: function () { return { siswa: 'Beranda', orang_tua: 'Pantauan Anak', guru: 'Beranda Guru' }[peran()] || 'Dashboard'; }, kerangka: 'dasbor',
    muat: function (st) { return [['dasbor.data', st.anak ? { anak: st.anak } : {}]]; },
    render: function (ctx, d) {
      var x = d[0];
      if (x.peran === 'super_admin') return dasborAdmin(x);
      if (x.peran === 'guru') return dasborGuru(x);
      return dasborSiswa(x, ctx);
    },
    setelah: function (ctx) { G.pasang(ctx.el); },
    aksi: {
      unduhTugas: function (el, ctx) { var t = ctx.data[0].tugas_mendatang; E.Berkas.csv('tugas-mendatang.csv', ['Judul', 'Kelas', 'Guru', 'Tenggat', 'Status'], t.map(function (r) { return [r.judul, r.kelas, r.guru, r.tenggat, r.status]; })); },
      pilihAnak: function (el, ctx) { ctx.atur({ anak: el.getAttribute('data-id') }); }
    }
  });
  function dasborAdmin(x) {
    var s = x.statistik, r = x.ringkas, tren = x.tren, warna = ['#E84A8A', '#8E5CE6', '#F9A03F', '#3FB8F0', '#3DD68C'];
    var totalK = x.komposisi.reduce(function (a, b) { return a + b.nilai; }, 0);
    return '<section class="grid g4 dua-hp">' + UI.stat('g1', 'Total Siswa', F.angka(s.siswa), '+' + s.siswa_baru + ' siswa baru bulan ini', G.hiasBatang()) + UI.stat('g2', 'Total Guru', F.angka(s.guru), 'Tenaga pengajar aktif', G.hiasGaris()) +
      UI.stat('g3', 'Kelas Aktif', F.angka(s.kelas), s.tingkat ? 'Tingkat ' + s.tingkat : '', G.hiasZigzag()) + UI.stat('g4', 'Tugas Hari Ini', F.angka(s.kumpul_hari_ini), s.tepat_pct + '% tepat waktu', G.hiasBatang()) + '</section>' +
      '<section class="grid g-2-1"><div class="kartu"><div class="kartu-kepala"><div><h2>Tren Pengumpulan Tugas</h2><p>Perbandingan pengumpulan tepat waktu vs terlambat</p></div><div class="legenda"><span><i style="background:#E84A8A"></i>Tepat Waktu</span><span><i style="background:#8E5CE6"></i>Terlambat</span></div></div>' +
      '<div class="grid" style="grid-template-columns:minmax(0,170px) minmax(0,1fr);gap:16px" id="trenGrid"><div class="tumpuk" style="align-content:start"><div><div class="angka-besar">' + String(s.tepat_pct).replace('.', ',') + '%</div><div class="kecil redup">Rata-rata ketepatan bulan ini</div></div><div><div class="angka-besar" style="font-size:24px">' + F.angka(r.dinilai_minggu) + '</div><div class="kecil redup">Tugas dinilai minggu ini</div></div><a class="btn utama kecil" style="justify-self:start" href="#/a/laporan">Lihat Laporan</a></div>' +
      G.area({ seri: [{ nama: 'Tepat', warna: '#E84A8A', nilai: tren.map(function (t) { return t.tepat; }) }, { nama: 'Terlambat', warna: '#8E5CE6', nilai: tren.map(function (t) { return t.terlambat; }) }], label: tren.map(function (t) { return F.bulanPendek(t.bulan); }), maks: 100, sufiks: '%', tinggi: 210 }) + '</div>' +
      '<div class="pemisah"></div><div class="grid g4" style="gap:12px">' + [['cekBulat', 'c1', 'Tepat Waktu', F.angka(r.tepat)], ['jam', 'c2', 'Terlambat', F.angka(r.terlambat)], ['bintang', 'c3', 'Rata-rata Nilai', String(r.rata_nilai).replace('.', ',')], ['buku', 'c4', 'Materi Aktif', F.angka(r.materi)]].map(function (m) {
        return '<div class="baris"><span class="ikon-bulat ' + m[1] + '" style="width:34px;height:34px">' + ik(m[0], 's') + '</span><div><div class="kecil redup">' + m[2] + '</div><b style="font-size:15px">' + m[3] + '</b></div></div>'; }).join('') + '</div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><div><h2>Komposisi Kelas</h2><p>Distribusi ' + totalK + ' rombongan belajar</p></div></div>' + G.donat(x.komposisi.map(function (k, i) { return { label: k.label, nilai: k.nilai, warna: warna[i % warna.length] }; }), { angka: totalK, label: 'Total Kelas' }) +
      '<div class="pemisah"></div><div class="grid" style="grid-template-columns:repeat(' + Math.max(1, Math.min(3, x.komposisi.length)) + ',1fr);gap:8px;text-align:center">' + x.komposisi.slice(0, 3).map(function (k, i) { return '<div><div class="angka-besar" style="font-size:22px">' + Math.round(k.nilai / Math.max(1, totalK) * 100) + '%</div><div class="legenda" style="justify-content:center"><span><i style="background:' + warna[i] + '"></i>' + esc(k.label) + '</span></div></div>'; }).join('') + '</div></div></section>' +
      '<section class="grid g-1-1"><div class="kartu"><div class="kartu-kepala"><h2>Aktivitas Terbaru</h2><span class="kecil redup">Terkini</span></div>' +
      (x.aktivitas.length ? '<div class="daftar-aktivitas">' + x.aktivitas.map(function (a) { var ic = ikonAksi(a.aksi); return '<div class="item"><span class="ikon-bulat ' + ic[1] + '">' + ik(ic[0], 's') + '</span><div><div><b>' + esc(a.nama) + '</b> ' + esc(a.aksi.charAt(0).toLowerCase() + a.aksi.slice(1)) + '</div><div class="waktu">' + F.relatif(a.waktu) + '</div></div></div>'; }).join('') + '</div>' : UI.kosong('Belum ada aktivitas', '', '', 'riwayat')) + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><h2>Pengumuman</h2><a href="#/a/pengumuman" class="tebal">Lihat Semua</a></div>' + kartuPengumuman(x.pengumuman) + '</div></section>' +
      '<section class="kartu"><div class="kartu-kepala"><div><h2>Tugas Mendatang</h2><p>Menampilkan ' + x.tugas_mendatang.length + ' tugas dengan tenggat terdekat</p></div><div class="baris"><a class="btn utama kecil" href="#/a/tugas">' + ik('tambah', 's') + 'Tambah Tugas</a><button class="btn garis kecil" data-aksi="unduhTugas">' + ik('unduh', 's') + 'Unduh CSV</button></div></div>' +
      UI.tabel({ kolom: [{ l: 'Judul', utama: true, isi: function (t) { return '<a href="#/a/tugas/' + encodeURIComponent(t.id) + '" class="tebal" style="color:var(--teks)">' + esc(t.judul) + '</a>'; } }, { l: 'Kelas', isi: function (t) { return esc(t.kelas); } }, { l: 'Guru', isi: function (t) { return esc(t.guru); } }, { l: 'Tenggat', isi: function (t) { return F.tgl(t.tenggat); } }, { l: 'Status', isi: function (t) { return UI.pil(t.status); } }],
        baris: x.tugas_mendatang, kosong: UI.kosong('Tidak ada tugas mendatang', '', '', 'tugas') }) + '</section>' +
      '<section class="kartu rapat"><div class="baris antara bungkus"><div class="baris">' + ik('dompet') + '<b>Keuangan</b><span class="redup">Tunggakan ' + F.rp(x.keuangan.belum) + '</span></div><a class="btn garis kecil" href="#/a/keuangan">' + (x.keuangan.menunggu ? '<span class="lencana">' + x.keuangan.menunggu + '</span> bukti menunggu verifikasi' : 'Buka Keuangan') + '</a></div></section>';
  }
  function dasborGuru(x) {
    var s = x.statistik, tren = x.tren;
    return '<section class="grid g4 dua-hp">' + UI.stat('g1', 'Kelas Diampu', s.kelas, 'Rombel aktif', G.hiasBatang()) + UI.stat('g2', 'Total Siswa', F.angka(s.siswa), 'Di kelas Anda', G.hiasGaris()) +
      UI.stat('g3', 'Tugas Aktif', s.tugas_aktif, 'Belum lewat tenggat', G.hiasZigzag()) + UI.stat('g4', 'Perlu Dinilai', s.perlu_dinilai, 'Jawaban menunggu nilai', G.hiasBatang()) + '</section>' +
      '<section class="grid g-2-1"><div class="kartu"><div class="kartu-kepala"><div><h2>Tren Pengumpulan Kelas Anda</h2><p>Persentase tepat waktu vs terlambat</p></div><div class="legenda"><span><i style="background:#E84A8A"></i>Tepat</span><span><i style="background:#8E5CE6"></i>Terlambat</span></div></div>' +
      G.area({ seri: [{ nama: 'Tepat', warna: '#E84A8A', nilai: tren.map(function (t) { return t.tepat; }) }, { nama: 'Terlambat', warna: '#8E5CE6', nilai: tren.map(function (t) { return t.terlambat; }) }], label: tren.map(function (t) { return F.bulanPendek(t.bulan); }), maks: 100, sufiks: '%' }) + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><h2>Perlu Dinilai</h2><a href="#/a/tugas?status=perlu_dinilai" class="tebal">Semua</a></div>' + (x.perlu_dinilai.length ? '<div class="tumpuk rapat">' + x.perlu_dinilai.map(function (t) {
        return '<a class="tugas-kartu" href="#/a/tugas/' + encodeURIComponent(t.id) + '" style="box-shadow:none;background:var(--bg2)"><div class="baris antara"><b class="potong">' + esc(t.judul) + '</b><span class="lencana">' + t.jumlah + '</span></div><span class="kecil redup">' + esc(t.kelas) + ' · tenggat ' + F.tgl(t.tenggat) + '</span></a>'; }).join('') + '</div>' : UI.kosong('Semua sudah dinilai', 'Kerja bagus!', '', 'cekBulat')) + '</div></section>' +
      '<section><div class="bagian-kepala"><div><h2>Kelas Saya</h2></div><a href="#/a/kelas" class="tebal">Lihat semua</a></div><div class="grid g3">' + x.kelas.map(kartuKelasMini).join('') + '</div></section>' +
      '<section class="kartu"><div class="kartu-kepala"><h2>Pengumuman</h2><a href="#/a/pengumuman" class="tebal">Lihat Semua</a></div>' + kartuPengumuman(x.pengumuman) + '</section>';
  }
  function kartuKelasMini(k) { return '<a class="kelas-kartu" href="#/a/kelas/' + encodeURIComponent(k.id) + '"><div class="pita-warna" style="background:' + esc(k.warna || '#E84A8A') + '"></div><div class="badan"><h3>' + esc(k.nama) + '</h3><span class="redup kecil">' + esc(k.mapel || '') + '</span><span class="baris kecil">' + ik('siswa', 's') + k.jumlah_siswa + ' siswa</span></div></a>'; }
  function dasborSiswa(x, ctx) {
    var s = x.statistik, ortu = x.peran === 'orang_tua', anak = (E.Sesi.boot && E.Sesi.boot.anak) || [];
    var minggu = Math.ceil((new Date().getDate()) / 7);
    var pilihAnak = ortu && anak.length > 1 ? '<div class="chips">' + anak.map(function (a) { return '<button class="chip ' + (a.id === x.siswa.id ? 'aktif' : '') + '" data-aksi="pilihAnak" data-id="' + esc(a.id) + '">' + ik('pengguna', 's') + esc(a.nama) + '</button>'; }).join('') + '</div>' : '';
    if (ortu && !anak.length) return '<div class="kartu">' + UI.kosong('Belum ada anak tertaut', 'Masukkan kode undangan dari wali kelas untuk menautkan akun anak.', '<a class="btn utama" href="#/a/akun?tab=anak">' + ik('tambah', 's') + 'Tautkan anak</a>', 'keluarga') + '</div>';
    var nilaiHtml = x.nilai.length ? '<div class="tumpuk rapat" style="gap:14px">' + x.nilai.slice(0, 5).map(function (m, i) { return '<div><div class="baris antara"><span class="tebal">' + esc(m.mapel) + '</span><b>' + String(m.rata).replace('.', ',') + '</b></div><div class="progres ' + (i % 2 ? 'ungu' : '') + '" style="margin-top:6px"><i style="width:' + Math.min(100, m.rata) + '%"></i></div></div>'; }).join('') + '</div>' : UI.kosong('Belum ada nilai', '', '', 'bintang');
    return pilihAnak + '<section class="sapa"><small>' + esc(x.siswa.kelas) + ' · Minggu ' + minggu + '</small><h2>' + (ortu ? 'Pantauan ' + esc(x.siswa.nama.split(' ')[0]) : 'Halo, ' + esc(x.siswa.nama) + '!') + '</h2><p>' + (s.belum ? 'Ada ' + s.belum + ' tugas yang perlu ' + (ortu ? 'dikumpulkan anak Anda.' : 'dikumpulkan.') : 'Semua tugas sudah dikumpulkan. Hebat!') + '</p></section>' +
      '<section class="grid g4 dua-hp">' + UI.stat('g1', 'Tugas Terkumpul', s.terkumpul + '/' + s.tugas_total, 'Semester ini', G.hiasBatang()) + UI.stat('g2', 'Nilai Rata-rata', s.rata === null ? '-' : String(s.rata).replace('.', ','), 'Semua mapel', G.hiasGaris()) +
      UI.stat('g3', 'Belum Dikumpul', s.belum, 'Masih bisa dikumpulkan', G.hiasZigzag()) + (ortu ? UI.stat('g4', 'Tagihan', x.tagihan.jumlah ? F.rp(x.tagihan.total) : 'Lunas', x.tagihan.jumlah ? x.tagihan.jumlah + ' tagihan belum dibayar' : 'Tidak ada tunggakan', G.hiasBatang()) : UI.stat('g4', 'Agenda', x.agenda.length, 'Kegiatan mendatang', G.hiasBatang())) + '</section>' +
      '<section><div class="bagian-kepala"><h2>Tugas ' + (ortu ? 'Mendatang' : 'Hari Ini') + '</h2><a href="#/a/tugas" class="tebal">Semua tugas</a></div>' + (x.tugas.length ? '<div class="gulir-x">' + x.tugas.map(function (t) {
        var dekat = (E.keTanggal(t.tenggat) - Date.now()) < 86400000 * 1.5;
        return '<a class="tugas-kartu" href="#/a/tugas/' + encodeURIComponent(t.id) + '"><span class="pil ' + (t.lewat ? 'bad' : dekat ? 'pink' : 'warn') + '" style="justify-self:start">' + esc(F.sisa(t.tenggat)) + '</span><h3>' + esc(t.judul) + '</h3><span class="kecil redup">' + esc(t.mapel || '-') + ' · ' + esc(t.guru) + '</span></a>'; }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Tidak ada tugas tertunda', '', '', 'cekBulat') + '</div>') + '</section>' +
      '<section class="grid g-1-1"><div class="kartu"><div class="kartu-kepala"><h2>Nilai Rata-rata</h2><span class="angka-besar" style="color:var(--c1-gelap)">' + (s.rata === null ? '-' : String(s.rata).replace('.', ',')) + '</span></div>' + nilaiHtml + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><h2>' + (ortu ? 'Nilai Terbaru' : 'Agenda') + '</h2><a href="#/a/' + (ortu ? 'nilai' : 'kalender') + '" class="tebal">Lihat</a></div>' + (ortu ? (x.nilai_terbaru.length ? UI.tabel({ kolom: [{ l: 'Tugas', utama: true, isi: function (n) { return '<b>' + esc(n.judul) + '</b><div class="kecil redup">' + esc(n.mapel) + '</div>'; } }, { l: 'Nilai', kelas: 'angka', isi: function (n) { return '<b>' + n.nilai + '</b>/' + n.nilai_maks; } }], baris: x.nilai_terbaru }) : UI.kosong('Belum ada nilai', '', '', 'bintang'))
        : (x.agenda.length ? '<div class="tumpuk rapat">' + x.agenda.map(function (a) { return '<div class="baris"><span class="ikon-bulat j-' + esc(a.jenis) + '" style="width:34px;height:34px">' + ik('kalender', 's') + '</span><div><b>' + esc(a.judul) + '</b><div class="kecil redup">' + F.hariTgl(a.mulai) + '</div></div></div>'; }).join('') + '</div>' : UI.kosong('Tidak ada agenda', '', '', 'kalender'))) + '</div></section>' +
      '<section class="kartu"><div class="kartu-kepala"><h2>Pengumuman</h2><a href="#/a/pengumuman" class="tebal">Lihat Semua</a></div>' + kartuPengumuman(x.pengumuman) + '</section>';
  }

  /* ============================== PENGGUNA (guru / siswa / orang tua) */
  function halPengguna(id, peranTarget, judul, label) {
    E.daftar(id, { judul: judul, kerangka: 'tabel',
      muat: function (st) { return [['pengguna.list', { peran: peranTarget, q: st.q || '', status: st.status || '', kelas_id: st.kelas_id || '', hal: st.hal || 1 }], ['kelas.list', {}]]; },
      render: function (ctx, d) {
        var x = d[0], kelas = d[1], st = ctx.st, admin = peran() === 'super_admin';
        var kol = [{ l: label, utama: true, isi: function (u) { return '<div class="baris"><span class="avatar kecil">' + esc(F.inisial(u.nama)) + '</span><div class="potong"><b>' + esc(u.nama) + '</b><div class="kecil redup">' + esc(u.email || (u.nomor_induk ? 'NIS ' + u.nomor_induk : '-')) + '</div></div></div>'; } }];
        if (peranTarget === 'siswa') kol.push({ l: 'Kelas', isi: function (u) { return esc(u.kelas); } }, { l: 'NIS', isi: function (u) { return '<span class="mono">' + esc(u.nomor_induk || '-') + '</span>'; } }, { l: 'Orang tua', isi: function (u) { return u.ortu.length ? esc(u.ortu.join(', ')) : (u.kode.length ? '<span class="kunci-salin">' + esc(u.kode[0]) + '</span>' : '<span class="redup">-</span>'); } });
        if (peranTarget === 'guru') kol.push({ l: 'Mapel', isi: function (u) { return esc(u.mapel || '-'); } }, { l: 'Kelas', isi: function (u) { return '<span class="kecil">' + esc(u.kelas || '-') + '</span>'; } });
        if (peranTarget === 'orang_tua') kol.push({ l: 'Anak', isi: function (u) { return esc(u.anak.join(', ') || '-'); } }, { l: 'HP', isi: function (u) { return esc(u.hp || '-'); } });
        kol.push({ l: 'Status', isi: function (u) { return UI.pil(u.status); } }, { l: 'Terakhir masuk', isi: function (u) { return u.terakhir_login ? F.relatif(u.terakhir_login) : '<span class="redup">Belum</span>'; } });
        if (admin) kol.push({ l: '', kelas: 'aksi', isi: function (u) {
          return (u.status === 'menunggu' ? '<button class="btn kecil sukses" data-aksi="setujui" data-id="' + u.id + '">' + ik('cek', 's') + 'Setujui</button> ' : '') +
            '<button class="btn ikon kecil hantu" title="Ubah" data-aksi="ubah" data-id="' + u.id + '">' + ik('edit', 's') + '</button><button class="btn ikon kecil hantu" title="Menu" data-aksi="menu" data-id="' + u.id + '">' + ik('lainnya', 's') + '</button>'; } });
        var filter = '<div class="baris bungkus antara" style="margin-bottom:16px"><div class="chips">' + [['', 'Semua'], ['aktif', 'Aktif'], ['menunggu', 'Menunggu' + (x.ringkas.menunggu ? ' (' + x.ringkas.menunggu + ')' : '')], ['nonaktif', 'Nonaktif']].map(function (c) { return '<button class="chip ' + ((st.status || '') === c[0] ? 'aktif' : '') + '" data-aksi="status" data-v="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
          '<div class="baris bungkus">' + (peranTarget === 'siswa' ? '<select class="inp" style="width:auto;height:40px" data-ubah="kelas"><option value="">Semua kelas</option>' + kelas.map(function (k) { return '<option value="' + k.id + '"' + (st.kelas_id === k.id ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select>' : '') +
          '<div class="inp-ikon" style="width:min(260px,100%)">' + ik('cari', 's') + '<input class="inp cari" data-cari placeholder="Cari nama, email, NIS…" value="' + esc(st.q || '') + '"></div></div></div>';
        return '<section class="kartu"><div class="kartu-kepala"><div><h2>' + judul + '</h2><p>' + F.angka(x.ringkas.aktif) + ' aktif' + (x.ringkas.menunggu ? ' · ' + x.ringkas.menunggu + ' menunggu persetujuan' : '') + '</p></div><div class="baris bungkus">' +
          (admin ? '<button class="btn utama kecil" data-aksi="tambah">' + ik('tambah', 's') + 'Tambah ' + label + '</button>' + (peranTarget !== 'orang_tua' ? '<button class="btn garis kecil" data-aksi="impor">' + ik('impor', 's') + 'Impor CSV</button>' : '') : '') +
          '<button class="btn garis kecil" data-aksi="unduh">' + ik('unduh', 's') + 'Unduh CSV</button></div></div>' + filter +
          UI.tabel({ kolom: kol, baris: x.items, kosong: UI.kosong('Belum ada ' + label.toLowerCase(), st.q ? 'Tidak ada yang cocok dengan pencarian.' : (admin ? 'Tambahkan satu per satu atau impor dari CSV.' : ''), admin && !st.q ? '<button class="btn utama" data-aksi="tambah">' + ik('tambah', 's') + 'Tambah ' + label + '</button>' : '', 'siswa') }) + UI.kakiTabel(x, label.toLowerCase()) + '</section>' +
          (peranTarget === 'orang_tua' && admin ? '<div class="catatan info">' + ik('info') + '<span>Cara termudah menambah orang tua: buka menu <b>Siswa</b> → ⋯ → <b>Buat kode undangan</b>, lalu bagikan kodenya. Orang tua mendaftar sendiri di halaman Daftar dan langsung tertaut ke anaknya.</span></div>' : '');
      },
      ubah: { kelas: function (el, ctx) { ctx.atur({ kelas_id: el.value }); } },
      aksi: {
        status: function (el, ctx) { ctx.atur({ status: el.getAttribute('data-v') }); },
        tambah: function (el, ctx) { formPengguna(ctx, null); },
        ubah: function (el, ctx) { formPengguna(ctx, ctx.data[0].items.find(function (u) { return u.id === el.getAttribute('data-id'); })); },
        setujui: function (el) { E.simpanLalu('pengguna.status', { id: el.getAttribute('data-id'), status: 'aktif' }); },
        unduh: function (el, ctx) {
          E.T('pengguna.list', { peran: peranTarget, q: ctx.st.q || '', status: ctx.st.status || '', kelas_id: ctx.st.kelas_id || '', per: 200 }).then(function (x) {
            E.Berkas.csv(peranTarget + '.csv', ['Nama', 'Email', 'Nomor induk', 'HP', 'Kelas', 'Status', 'Terakhir masuk'], x.items.map(function (u) { return [u.nama, u.email, u.nomor_induk, u.hp, u.kelas || u.mapel || (u.anak || []).join(' / '), u.status, u.terakhir_login]; }));
          }, function (e) { E.toast(e.message, 'bad'); });
        },
        impor: function (el, ctx) { imporCsv(peranTarget, label); },
        menu: function (el, ctx) {
          var u = ctx.data[0].items.find(function (x) { return x.id === el.getAttribute('data-id'); });
          var d = E.Dialog.buka({ judul: u.nama, ukuran: 'sempit', isi: '<div class="tumpuk rapat">' +
            (peranTarget === 'siswa' ? '<button class="btn garis penuh" data-m="kode">' + ik('keluarga', 's') + 'Buat kode undangan orang tua</button>' : '') +
            '<button class="btn garis penuh" data-m="reset">' + ik('kunci', 's') + 'Reset kata sandi</button>' +
            (u.status === 'aktif' ? '<button class="btn garis penuh" data-m="nonaktif">' + ik('daya', 's') + 'Nonaktifkan akun</button>' : '<button class="btn garis penuh" data-m="aktif">' + ik('cek', 's') + 'Aktifkan akun</button>') +
            '<button class="btn bahaya-garis penuh" data-m="hapus">' + ik('hapus', 's') + 'Hapus akun</button></div>' });
          d.el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-m]'); if (!b) return; var m = b.getAttribute('data-m'); d.tutup();
            if (m === 'kode') E.T('ortu.buatKode', { siswa_id: u.id }).then(function (r) { E.Data.setelahTulis(); E.tampilkanKredensial('Kode undangan orang tua', [['Siswa', r.siswa], ['Kode', r.kode], ['Kode sekolah', E.Sesi.me.sekolah]], 'Bagikan ke orang tua. Orang tua mendaftar di halaman Daftar dengan kode ini (sekali pakai).'); E.Router.tampilkan({ diam: true }); }, function (e) { E.toast(e.message, 'bad'); });
            if (m === 'reset') E.konfirmasi({ judul: 'Reset kata sandi?', pesan: 'Kata sandi lama ' + u.nama + ' tidak berlaku lagi.', tombol: 'Reset' }).then(function (ya) { if (ya) E.T('pengguna.resetSandi', { id: u.id }).then(function (r) { E.tampilkanKredensial('Kata sandi baru', [['Masuk dengan', r.login], ['Kata sandi', r.sandi_awal], ['Kode sekolah', E.Sesi.me.sekolah]]); }, function (e) { E.toast(e.message, 'bad'); }); });
            if (m === 'nonaktif' || m === 'aktif') E.simpanLalu('pengguna.status', { id: u.id, status: m }).catch(function (e) { E.toast(e.message, 'bad'); });
            if (m === 'hapus') E.konfirmasi({ judul: 'Hapus akun ' + u.nama + '?', pesan: 'Akun tidak bisa dipakai lagi. Riwayat nilai & tugas tetap tersimpan.', ketik: 'HAPUS', bahaya: true, tombol: 'Hapus' }).then(function (k) { if (k) E.simpanLalu('pengguna.hapus', { id: u.id, konfirmasi: k }).catch(function (e) { E.toast(e.message, 'bad'); }); });
          });
        }
      }
    });
    function formPengguna(ctx, u) {
      var kelas = ctx.data[1], isian = [{ nama: 'nama', label: 'Nama lengkap', wajib: true, penuh: true }, { nama: 'email', label: 'Email', jenis: 'email', bantu: peranTarget === 'siswa' ? 'Boleh kosong bila siswa masuk dengan NIS.' : '' },
        { nama: 'nomor_induk', label: peranTarget === 'siswa' ? 'NIS' : peranTarget === 'guru' ? 'NIP / NUPTK' : 'Nomor induk (opsional)' }, { nama: 'hp', label: 'Nomor HP / WA', jenis: 'tel' }];
      if (peranTarget === 'siswa') isian.push({ nama: 'kelas_id', label: 'Kelas', jenis: 'pilih', kosong: '— Belum ada kelas —', pilihan: kelas.map(function (k) { return [k.id, k.nama]; }) });
      if (!u) isian.push({ nama: 'sandi', label: 'Kata sandi awal (opsional)', jenis: 'text', bantu: 'Kosongkan agar dibuat otomatis.' });
      E.Form.dialog({ judul: (u ? 'Ubah ' : 'Tambah ') + label, isian: isian, nilai: u, diamPesan: true,
        simpan: function (data) {
          data.peran = peranTarget; if (u) data.id = u.id;
          return E.simpanLalu('pengguna.simpan', data).then(function (r) { if (r.sandi_awal) E.tampilkanKredensial('Akun ' + data.nama + ' dibuat', [['Masuk dengan', r.login], ['Kata sandi awal', r.sandi_awal], ['Kode sekolah', E.Sesi.me.sekolah]]); return r; });
        } });
    }
  }
  halPengguna('siswa', 'siswa', 'Siswa', 'Siswa');
  halPengguna('guru', 'guru', 'Guru', 'Guru');
  halPengguna('ortu', 'orang_tua', 'Orang Tua / Wali', 'Orang Tua');

  function imporCsv(peranTarget, label) {
    var baris = [];
    var d = E.Dialog.buka({ judul: 'Impor ' + label + ' dari CSV', ukuran: 'lebar',
      isi: '<div class="catatan info">' + ik('info') + '<span>Kolom yang dikenali: <b>nama</b>, <b>email</b>, <b>nis</b>/<b>nip</b>, <b>hp</b>' + (peranTarget === 'siswa' ? ', <b>kelas</b> (nama kelas persis, mis. "Kelas 7A")' : '') + '. Baris pertama = judul kolom. Maks. 500 baris.</span></div>' +
        '<button class="btn garis kecil" style="justify-self:start" data-x="templat">' + ik('unduh', 's') + 'Unduh templat CSV</button><label class="zona" for="csvIn">' + ik('unggah', 'l') + '<b>Pilih berkas CSV</b><span class="kecil redup" id="csvNama">Bisa dari Excel: Simpan sebagai CSV</span></label><input type="file" id="csvIn" accept=".csv,text/csv" hidden><div id="csvPratinjau"></div>',
      kaki: '<button class="btn garis" data-tutup>Batal</button><button class="btn utama" id="csvGo" disabled>' + ik('impor', 's') + 'Impor</button>' });
    $('[data-x=templat]', d.el).onclick = function () { E.Berkas.csv('templat-' + peranTarget + '.csv', ['nama', 'email', peranTarget === 'guru' ? 'nip' : 'nis', 'hp'].concat(peranTarget === 'siswa' ? ['kelas'] : []), [['Contoh Nama', '', peranTarget === 'guru' ? '19800101' : '2026101', '081234567890'].concat(peranTarget === 'siswa' ? ['Kelas 7A'] : [])]); };
    $('#csvIn', d.el).onchange = function () {
      var f = this.files[0]; if (!f) return; $('#csvNama', d.el).textContent = f.name;
      f.text().then(function (t) {
        var r = E.Berkas.bacaCsv(t), h = (r[0] || []).map(function (x) { return x.trim().toLowerCase(); });
        var idx = function (n) { for (var i = 0; i < n.length; i++) { var j = h.indexOf(n[i]); if (j > -1) return j; } return -1; };
        var c = { nama: idx(['nama', 'nama lengkap', 'name']), email: idx(['email', 'e-mail']), nomor_induk: idx(['nis', 'nisn', 'nip', 'nomor induk', 'nomor_induk']), hp: idx(['hp', 'no hp', 'whatsapp', 'wa', 'telepon']), kelas: idx(['kelas', 'rombel']) };
        if (c.nama < 0) { $('#csvPratinjau', d.el).innerHTML = '<div class="catatan bad">' + ik('peringatan') + '<span>Kolom "nama" tidak ditemukan di baris pertama.</span></div>'; return; }
        baris = r.slice(1, 501).map(function (x) { var o = {}; Object.keys(c).forEach(function (k) { if (c[k] > -1) o[k] = (x[c[k]] || '').trim(); }); return o; });
        $('#csvPratinjau', d.el).innerHTML = '<p><b>' + baris.length + '</b> baris siap diimpor. Contoh:</p>' + UI.tabel({ kolom: [{ l: 'Nama', isi: function (x) { return esc(x.nama); } }, { l: 'Email', isi: function (x) { return esc(x.email || '-'); } }, { l: 'Nomor induk', isi: function (x) { return esc(x.nomor_induk || '-'); } }, { l: 'Kelas', isi: function (x) { return esc(x.kelas || '-'); } }], baris: baris.slice(0, 5) });
        $('#csvGo', d.el).disabled = !baris.length;
      });
    };
    $('#csvGo', d.el).onclick = function () {
      var b = this; b.classList.add('memuat');
      E.simpanLalu('pengguna.impor', { peran: peranTarget, baris: baris }, { pesan: false }).then(function (r) {
        d.tutup(); E.toast(r.pesan, r.gagal.length ? 'warn' : 'ok');
        var h = E.Dialog.buka({ judul: 'Hasil impor', ukuran: 'lebar', isi: '<div class="catatan warn">' + ik('peringatan') + '<span>Unduh daftar akun sekarang. Kata sandi awal hanya ditampilkan sekali.</span></div>' + (r.gagal.length ? '<p><b>Dilewati:</b> ' + r.gagal.map(function (g) { return 'baris ' + g.baris + ' (' + esc(g.alasan) + ')'; }).join('; ') + '</p>' : '') +
          UI.tabel({ kolom: [{ l: 'Nama', isi: function (x) { return esc(x.nama); } }, { l: 'Masuk dengan', isi: function (x) { return '<span class="mono">' + esc(x.login) + '</span>'; } }, { l: 'Kata sandi', isi: function (x) { return '<span class="mono">' + esc(x.sandi_awal) + '</span>'; } }], baris: r.berhasil.slice(0, 50) }),
          kaki: '<button class="btn utama" data-x="kartu">' + ik('unduh', 's') + 'Unduh daftar akun (CSV)</button>' });
        $('[data-x=kartu]', h.el).onclick = function () { E.Berkas.csv('akun-' + peranTarget + '.csv', ['Nama', 'Masuk dengan', 'Kata sandi awal', 'Kelas', 'Kode sekolah'], r.berhasil.map(function (x) { return [x.nama, x.login, x.sandi_awal, x.kelas, E.Sesi.me.sekolah]; })); };
      }, function (e) { b.classList.remove('memuat'); E.toast(e.message, 'bad'); });
    };
  }

  /* ============================== PENGUMUMAN */
  E.daftar('pengumuman', { judul: 'Pengumuman', kerangka: 'kartu',
    muat: function (st) { return [['pengumuman.list', { q: st.q || '', hal: st.hal || 1 }]]; },
    render: function (ctx, d) {
      var x = d[0];
      return '<section class="kartu"><div class="kartu-kepala"><div><h2>Pengumuman</h2><p>Informasi sekolah dan kelas</p></div><div class="baris"><div class="inp-ikon sembunyi-hp" style="width:240px">' + ik('cari', 's') + '<input class="inp cari" data-cari placeholder="Cari…" value="' + esc(ctx.st.q || '') + '"></div>' + (x.boleh_buat ? '<button class="btn utama kecil" data-aksi="buat">' + ik('tambah', 's') + 'Buat</button>' : '') + '</div></div>' +
        (x.items.length ? '<div class="tumpuk" style="gap:12px">' + x.items.map(function (p) {
          return '<div class="peng-item"><div class="baris antara"><div class="baris bungkus"><span class="pil ' + ({ Akademik: 'pink', Guru: 'ungu', Sekolah: 'ok', Kelas: 'info' }[p.kategori] || 'net') + '">' + esc(p.kategori || 'Info') + '</span>' + (p.target === 'kelas' ? '<span class="pil net">' + esc(p.kelas) + '</span>' : p.target === 'publik' ? '<span class="pil info">Publik</span>' : '') + (p.status === 'draf' ? UI.pil('draf') : '') + '<span class="kecil redup">' + F.tglJam(p.terbit_pada) + ' · ' + esc(p.oleh) + '</span></div>' +
            (p.milik || peran() === 'super_admin' ? '<div class="baris"><button class="btn ikon kecil hantu" data-aksi="ubah" data-id="' + p.id + '">' + ik('edit', 's') + '</button><button class="btn ikon kecil hantu" data-aksi="hapus" data-id="' + p.id + '">' + ik('hapus', 's') + '</button></div>' : '') + '</div><h3>' + esc(p.judul) + '</h3><p class="pre">' + esc(p.isi) + '</p></div>'; }).join('') + '</div>' + UI.kakiTabel(x, 'pengumuman') : UI.kosong('Belum ada pengumuman', '', '', 'toa')) + '</section>';
    },
    aksi: {
      buat: function (el, ctx) { formPengumuman(ctx, null); },
      ubah: function (el, ctx) { formPengumuman(ctx, ctx.data[0].items.find(function (p) { return p.id === el.getAttribute('data-id'); })); },
      hapus: function (el) { E.konfirmasi({ judul: 'Hapus pengumuman?', bahaya: true, tombol: 'Hapus' }).then(function (y) { if (y) E.simpanLalu('pengumuman.hapus', { id: el.getAttribute('data-id') }).catch(function (e) { E.toast(e.message, 'bad'); }); }); }
    }
  });
  function formPengumuman(ctx, p) {
    var guru = peran() === 'guru', kelas = ctx.data[0].kelas;
    var isian = [{ nama: 'judul', label: 'Judul', wajib: true, penuh: true }, { nama: 'isi', label: 'Isi pengumuman', jenis: 'teks-panjang', wajib: true, penuh: true, baris: 5 }];
    if (guru) isian.push({ nama: 'kelas_id', label: 'Kelas', jenis: 'pilih', wajib: true, pilihan: kelas.map(function (k) { return [k.id, k.nama]; }) });
    else {
      isian.push({ nama: 'target', label: 'Ditujukan ke', jenis: 'pilih', pilihan: [['sekolah', 'Seluruh warga sekolah'], ['publik', 'Publik (tampil di portal)'], ['kelas', 'Satu kelas']] }, { nama: 'kategori', label: 'Kategori', jenis: 'pilih', pilihan: ['Sekolah', 'Akademik', 'Guru', 'Kelas'] });
      isian.push({ nama: 'kelas_id', label: 'Kelas (bila satu kelas)', jenis: 'pilih', kosong: '—', pilihan: [] });
    }
    isian.push({ nama: 'status', label: 'Status', jenis: 'pilih', pilihan: [['terbit', 'Terbitkan sekarang'], ['draf', 'Simpan sebagai draf']] });
    E.Form.dialog({ judul: p ? 'Ubah pengumuman' : 'Buat pengumuman', isian: isian, nilai: p, diamPesan: true,
      siap: function (dlg) { if (!guru) E.Q('kelas.list', {}).then(function (k) { var s = $('[name=kelas_id]', dlg.el); s.innerHTML = '<option value="">—</option>' + k.map(function (x) { return '<option value="' + x.id + '"' + (p && p.kelas_id === x.id ? ' selected' : '') + '>' + esc(x.nama) + '</option>'; }).join(''); }); },
      simpan: function (data) { if (p) data.id = p.id; return E.simpanLalu('pengumuman.simpan', data); } });
  }

  /* ============================== BERITA (CMS) */
  E.daftar('berita', { judul: 'Berita', kerangka: 'tabel',
    muat: function (st) { return [['berita.list', { q: st.q || '', hal: st.hal || 1 }]]; },
    render: function (ctx, d) {
      var x = d[0];
      return '<section class="kartu"><div class="kartu-kepala"><div><h2>Berita Sekolah</h2><p>Tampil di portal publik sekolah</p></div><div class="baris"><a class="btn garis kecil" href="#/berita" target="_blank">' + ik('mata', 's') + 'Lihat portal</a><button class="btn utama kecil" data-aksi="tulis">' + ik('tambah', 's') + 'Tulis Berita</button></div></div>' +
        UI.tabel({ kolom: [{ l: 'Judul', utama: true, isi: function (b) { return '<div class="baris"><div style="width:64px;height:42px;border-radius:8px;overflow:hidden;flex:none" class="sembunyi-hp">' + E.gambar(b.gambar_id, 200) .replace('class="gbr ', 'style="height:100%" class="gbr ') + '</div><div class="potong"><b>' + esc(b.judul) + '</b><div class="kecil redup potong">' + esc(b.ringkasan) + '</div></div></div>'; } },
          { l: 'Status', isi: function (b) { return UI.pil(b.status); } }, { l: 'Terbit', isi: function (b) { return F.tgl(b.terbit_pada); } }, { l: 'Penulis', isi: function (b) { return esc(b.penulis); } },
          { l: '', kelas: 'aksi', isi: function (b) { return '<button class="btn ikon kecil hantu" data-aksi="ubah" data-id="' + b.id + '">' + ik('edit', 's') + '</button><button class="btn ikon kecil hantu" data-aksi="hapus" data-id="' + b.id + '">' + ik('hapus', 's') + '</button>'; } }],
          baris: x.items, kosong: UI.kosong('Belum ada berita', 'Tulis berita pertama agar portal sekolah terlihat hidup.', '<button class="btn utama" data-aksi="tulis">' + ik('tambah', 's') + 'Tulis Berita</button>', 'koran') }) + UI.kakiTabel(x, 'berita') + '</section>';
    },
    aksi: {
      tulis: function (el, ctx) { formBerita(null); },
      ubah: function (el, ctx) { formBerita(ctx.data[0].items.find(function (b) { return b.id === el.getAttribute('data-id'); })); },
      hapus: function (el) { E.konfirmasi({ judul: 'Hapus berita?', pesan: 'Berita dan gambarnya akan dihapus.', bahaya: true, tombol: 'Hapus' }).then(function (y) { if (y) E.simpanLalu('berita.hapus', { id: el.getAttribute('data-id') }).catch(function (e) { E.toast(e.message, 'bad'); }); }); }
    }
  });
  function formBerita(b) {
    E.Form.dialog({ judul: b ? 'Ubah berita' : 'Tulis berita', ukuran: 'lebar', diamPesan: true,
      isian: [{ nama: 'judul', label: 'Judul', wajib: true, penuh: true }, { nama: 'ringkasan', label: 'Ringkasan (tampil di kartu)', penuh: true, bantu: 'Kosongkan agar diambil dari awal isi.' },
        { nama: 'isi', label: 'Isi berita', jenis: 'teks-panjang', wajib: true, penuh: true, baris: 9 }, { nama: 'gambar', label: 'Gambar utama', jenis: 'berkas', terima: 'image/*', teksZona: b && b.gambar_id ? 'Ganti gambar' : 'Pilih gambar', bantuZona: 'JPG/PNG, otomatis diperkecil' },
        { nama: 'status', label: 'Status', jenis: 'pilih', pilihan: [['terbit', 'Terbitkan'], ['draf', 'Draf']] }],
      nilai: b, simpan: function (data) { if (b) data.id = b.id; if (!data.gambar) delete data.gambar; return E.simpanLalu('berita.simpan', data); } });
  }

  /* ============================== GALERI */
  E.daftar('galeri', { judul: 'Galeri', kerangka: 'kartu',
    muat: function (st, params) { return params[0] ? [['galeri.album', { id: params[0] }]] : [['galeri.list', {}]]; },
    render: function (ctx, d) {
      if (ctx.params[0]) {
        var a = d[0];
        return '<section class="kartu"><div class="kartu-kepala"><div><a href="#/a/galeri" class="tebal kecil">' + ik('kiri', 's') + ' Semua album</a><h2 style="margin-top:6px">' + esc(a.album.judul) + '</h2><p>' + a.foto.length + ' foto · ' + esc(a.album.deskripsi || '') + '</p></div><div class="baris"><button class="btn garis kecil" data-aksi="ubahAlbum">' + ik('edit', 's') + 'Ubah</button><label class="btn utama kecil" for="fotoIn">' + ik('unggah', 's') + 'Unggah Foto</label><input type="file" id="fotoIn" accept="image/*" multiple hidden data-ubah="unggah"></div></div>' +
          '<div id="progresUnggah"></div>' + (a.foto.length ? '<div class="foto-grid">' + a.foto.map(function (f) { return '<div style="position:relative">' + E.gambar(f.file_id, 500) + '<div class="baris" style="position:absolute;top:8px;right:8px"><button class="btn ikon kecil garis" title="Jadikan sampul" data-aksi="sampul" data-f="' + f.file_id + '">' + ik('bintang', 's') + '</button><button class="btn ikon kecil garis" title="Hapus" data-aksi="hapusFoto" data-id="' + f.id + '">' + ik('hapus', 's') + '</button></div></div>'; }).join('') + '</div>' :
          '<label class="zona" for="fotoIn">' + ik('foto', 'l') + '<b>Unggah foto pertama</b><span class="kecil redup">Bisa pilih banyak sekaligus · otomatis diperkecil</span></label>') + '</section>';
      }
      return '<section><div class="bagian-kepala"><div><h2>Album Galeri</h2><p>Album dengan foto tampil di portal publik</p></div><button class="btn utama kecil" data-aksi="albumBaru">' + ik('tambah', 's') + 'Album Baru</button></div>' +
        (d[0].length ? '<div class="grid g3">' + d[0].map(function (a) { return '<a class="berita-kartu" href="#/a/galeri/' + encodeURIComponent(a.id) + '">' + E.gambar(a.sampul_id, 700) + '<div class="badan"><h3>' + esc(a.judul) + '</h3><p>' + a.jumlah + ' foto · ' + F.tgl(a.dibuat_pada) + '</p></div></a>'; }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Belum ada album', 'Buat album lalu unggah foto kegiatan.', '<button class="btn utama" data-aksi="albumBaru">' + ik('tambah', 's') + 'Album Baru</button>', 'foto') + '</div>') + '</section>';
    },
    ubah: {
      unggah: function (el, ctx) {
        var files = Array.prototype.slice.call(el.files), id = ctx.params[0], ok = 0, box = $('#progresUnggah', ctx.el);
        if (!files.length) return;
        var langkah = function (i) {
          if (i >= files.length) { box.innerHTML = ''; E.toast(ok + ' foto diunggah.'); E.Data.setelahTulis(); E.Router.tampilkan({ diam: true, tetapGulir: true }); return; }
          box.innerHTML = '<div class="catatan info" style="margin-bottom:14px">' + ik('unggah') + '<span>Mengunggah ' + (i + 1) + ' dari ' + files.length + '…</span></div>';
          E.Berkas.baca(files[i], { maks: 1800 }).then(function (b) { return E.T('galeri.unggah', { album_id: id, berkas: b }, { diam: true }); }).then(function () { ok++; langkah(i + 1); }, function (e) { E.toast(files[i].name + ': ' + e.message, 'bad'); langkah(i + 1); });
        };
        langkah(0);
      }
    },
    aksi: {
      albumBaru: function () { E.Form.dialog({ judul: 'Album baru', isian: [{ nama: 'judul', label: 'Judul album', wajib: true, penuh: true }, { nama: 'deskripsi', label: 'Deskripsi', jenis: 'teks-panjang', penuh: true, baris: 3 }], diamPesan: true, simpan: function (d) { return E.T('galeri.simpanAlbum', d).then(function (r) { E.Router.ke('#/a/galeri/' + r.id); return r; }); } }); },
      ubahAlbum: function (el, ctx) { var a = ctx.data[0].album; E.Form.dialog({ judul: 'Ubah album', nilai: a, isian: [{ nama: 'judul', label: 'Judul album', wajib: true, penuh: true }, { nama: 'deskripsi', label: 'Deskripsi', jenis: 'teks-panjang', penuh: true, baris: 3 }, { nama: 'hapus', jenis: 'html', penuh: true, html: '<button type="button" class="btn bahaya-garis kecil" id="hapusAlbum">' + ik('hapus', 's') + 'Hapus album beserta fotonya</button>' }], diamPesan: true,
        siap: function (dlg) { $('#hapusAlbum', dlg.el).onclick = function () { dlg.tutup(); E.konfirmasi({ judul: 'Hapus album?', pesan: 'Semua foto di album ini ikut terhapus.', ketik: 'HAPUS', bahaya: true, tombol: 'Hapus' }).then(function (k) { if (k) E.T('galeri.hapusAlbum', { id: a.id }).then(function (r) { E.toast(r.pesan); E.Router.ke('#/a/galeri'); }, function (e) { E.toast(e.message, 'bad'); }); }); }; },
        simpan: function (d) { d.id = a.id; return E.simpanLalu('galeri.simpanAlbum', d); } }); },
      sampul: function (el, ctx) { E.simpanLalu('galeri.simpanAlbum', { id: ctx.params[0], judul: ctx.data[0].album.judul, sampul_id: el.getAttribute('data-f') }, { pesan: false }).then(function () { E.toast('Sampul album diganti.'); }); },
      hapusFoto: function (el) { E.konfirmasi({ judul: 'Hapus foto ini?', bahaya: true, tombol: 'Hapus' }).then(function (y) { if (y) E.simpanLalu('galeri.hapusFoto', { id: el.getAttribute('data-id') }).catch(function (e) { E.toast(e.message, 'bad'); }); }); }
    }
  });

  /* ============================== PENGATURAN */
  E.daftar('pengaturan', { judul: 'Pengaturan Sekolah', kerangka: 'tabel',
    muat: function () { return [['pengaturan.data', {}]]; },
    render: function (ctx, d) {
      var x = d[0], v = x.nilai, tab = ctx.st.tab || 'profil';
      var tabs = [['profil', 'Profil', 'sekolah'], ['branding', 'Branding', 'foto'], ['akses', 'Akun & Akses', 'kunci'], ['keuangan', 'Keuangan', 'dompet'], ['paket', 'Paket', 'perisai'], ['impor', 'Impor Data', 'impor']];
      var isi = '';
      var bidang = function (list) { return '<form class="form-grid" id="fSet">' + list.map(function (f) { return E.htmlIsian(f, v); }).join('') + '</form><div class="baris" style="justify-content:flex-end;margin-top:18px"><button class="btn utama" data-aksi="simpan">' + ik('cek', 's') + 'Simpan</button></div>'; };
      if (tab === 'profil') isi = bidang([{ nama: 'nama_sekolah', label: 'Nama sekolah', wajib: true }, { nama: 'tagline', label: 'Tagline' }, { nama: 'hero_judul', label: 'Judul besar beranda', penuh: true }, { nama: 'hero_teks', label: 'Teks beranda', jenis: 'teks-panjang', penuh: true, baris: 3 },
        { nama: 'akreditasi', label: 'Akreditasi' }, { nama: 'kurikulum', label: 'Kurikulum' }, { nama: 'alamat', label: 'Alamat', penuh: true }, { nama: 'telepon', label: 'Telepon' }, { nama: 'email', label: 'Email sekolah', jenis: 'email' },
        { nama: 'wa_sekolah', label: 'WhatsApp sekolah', jenis: 'tel' }, { nama: 'tahun_berdiri', label: 'Tahun berdiri', jenis: 'number' }, { nama: 'visi', label: 'Visi', jenis: 'teks-panjang', penuh: true, baris: 2 },
        { nama: 'misi', label: 'Misi (satu baris satu poin)', jenis: 'teks-panjang', penuh: true, baris: 4 }, { nama: 'sejarah', label: 'Sejarah singkat', jenis: 'teks-panjang', penuh: true, baris: 4 }]);
      if (tab === 'branding') isi = '<div class="grid g-1-1"><div>' + bidang([{ nama: 'logo', label: 'Logo sekolah', jenis: 'berkas', terima: 'image/*', teksZona: 'Pilih logo', bantuZona: 'Persegi, PNG/JPG', penuh: true }, { nama: 'hero', label: 'Foto utama beranda', jenis: 'berkas', terima: 'image/*', teksZona: 'Pilih foto', bantuZona: 'Lanskap, min. 1200px', penuh: true },
        { nama: 'warna_utama', label: 'Warna utama', jenis: 'color' }, { nama: 'warna_kedua', label: 'Warna kedua', jenis: 'color' }]) + '</div><div class="tumpuk"><span class="label">Pratinjau</span><div class="stat g1" id="pvStat" style="background:linear-gradient(135deg,' + esc(v.warna_utama) + ',' + esc(v.warna_kedua) + ')"><div class="lbl">Total Siswa</div><div class="angka">' + x.ringkas.siswa + '</div><div class="sub">Contoh kartu statistik</div></div>' +
        '<button class="btn utama" id="pvBtn" style="background:linear-gradient(135deg,' + esc(v.warna_utama) + ',' + esc(v.warna_kedua) + ')">Contoh tombol utama</button><div class="baris"><div style="width:64px;height:64px;border-radius:16px;overflow:hidden">' + E.gambar(v.logo_id, 200).replace('class="gbr ', 'style="height:100%" class="gbr ') + '</div><div class="redup kecil">Logo saat ini</div></div></div></div>';
      if (tab === 'akses') isi = bidang([{ nama: 'mode_persetujuan', label: 'Persetujuan akun baru', jenis: 'sakelar', teksSakelar: 'Akun yang mendaftar sendiri harus disetujui admin', penuh: true },
        { nama: 'daftar_mandiri', label: 'Pendaftaran mandiri', jenis: 'sakelar', teksSakelar: 'Siswa boleh mendaftar sendiri di halaman Daftar', penuh: true },
        { nama: 'satu_perangkat', label: 'Satu akun satu perangkat (siswa)', jenis: 'sakelar', teksSakelar: 'Masuk di perangkat baru mengeluarkan perangkat lama — cocok untuk ujian', penuh: true },
        { nama: 'mode_presensi', label: 'Pola presensi', jenis: 'pilih', penuh: true, pilihan: [['keduanya', 'Harian dan per jam (guru memilih sesuai kebutuhan)'], ['harian', 'Harian saja, dicatat wali kelas'], ['per_jam', 'Per jam pelajaran saja, dicatat guru mapel']] }]);
      if (tab === 'keuangan') isi = bidang([{ nama: 'rekening', label: 'Rekening tujuan pembayaran', penuh: true, contoh: 'BSI 7123456789 a.n. Yayasan …' }, { nama: 'spp_bawaan', label: 'Nominal SPP bulanan bawaan (Rp)', jenis: 'number' }, { nama: 'jatuh_tempo_tgl', label: 'Tanggal jatuh tempo tiap bulan', jenis: 'number', min: 1, max: 28 }]);
      if (tab === 'paket') { var p = x.paket, sisa = p.masa_aktif ? Math.ceil((E.keTanggal(p.masa_aktif) - Date.now()) / 86400000) : null;
        isi = '<div class="grid g-1-1"><div class="stat g1" style="min-height:180px"><div class="lbl">Paket aktif</div><div class="angka">' + esc(p.nama || '-') + '</div><div class="sub">Masa aktif sampai ' + F.tgl(p.masa_aktif) + '</div>' + (sisa !== null ? '<div class="progres" style="margin-top:14px;background:rgba(255,255,255,.3)"><i style="background:#fff;width:' + Math.max(3, Math.min(100, sisa / 365 * 100)) + '%"></i></div><div class="sub" style="margin-top:6px">' + (sisa >= 0 ? sisa + ' hari lagi' : 'Sudah habis') + '</div>' : '') + '</div>' +
          '<div class="tumpuk"><div class="panel"><div class="kecil redup">Kode sekolah (dipakai saat masuk)</div><div class="baris antara"><b class="mono" style="font-size:18px">' + esc(p.kode) + '</b><button class="btn kecil garis" data-aksi="salinKode">' + ik('salin', 's') + 'Salin</button></div></div>' +
          '<div class="panel"><div class="kecil redup">Alamat portal sekolah</div><div class="baris antara"><span class="mono potong" id="urlPortal">' + esc(location.origin + location.pathname + '?s=' + p.kode) + '</span><button class="btn kecil garis" data-aksi="salinUrl">' + ik('salin', 's') + 'Salin</button></div></div>' +
          (p.domain ? '<div class="panel"><div class="kecil redup">Domain sendiri</div><b>' + esc(p.domain) + '</b></div>' : '') + '<div class="catatan info">' + ik('info') + '<span>Perpanjangan paket dilakukan oleh pengelola platform. Pengingat dikirim sebelum masa aktif habis.</span></div></div></div>'; }
      if (tab === 'impor') isi = '<div class="tumpuk"><div class="catatan info">' + ik('info') + '<span>Pindahkan data siswa/guru dari spreadsheet lama tanpa mengubah spreadsheet tersebut. Bagikan spreadsheet lama ke email pemilik aplikasi sebagai <b>Viewer</b>, lalu tempel tautannya. Jalankan <b>Pindai</b> dulu untuk melihat hasilnya; impor aman diulang (tidak membuat data ganda).</span></div>' +
        '<form class="form-grid" id="fImpor">' + E.htmlIsian({ nama: 'sumber', label: 'Tautan spreadsheet lama', penuh: true, contoh: 'https://docs.google.com/spreadsheets/d/…' }, ctx.st) + E.htmlIsian({ nama: 'tab', label: 'Nama tab (lembar)', jenis: 'pilih', kosong: '— pindai dulu —', pilihan: (ctx.st.tabs || []) }, ctx.st) +
        E.htmlIsian({ nama: 'peran', label: 'Jenis data', jenis: 'pilih', pilihan: [['siswa', 'Siswa'], ['guru', 'Guru'], ['orang_tua', 'Orang tua']] }, ctx.st) + '</form>' +
        '<div class="baris" style="justify-content:flex-end"><button class="btn garis" data-aksi="pindai">' + ik('cari', 's') + 'Pindai</button><button class="btn utama" data-aksi="imporGo" ' + (ctx.st.siapImpor ? '' : 'disabled') + '>' + ik('impor', 's') + 'Impor sekarang</button></div><div id="hasilPindai">' + (ctx.st.hasil || '') + '</div></div>';
      return '<section class="kartu"><div class="tab">' + tabs.map(function (t) { return '<button class="' + (t[0] === tab ? 'aktif' : '') + '" data-aksi="tab" data-t="' + t[0] + '">' + ik(t[2], 's') + t[1] + '</button>'; }).join('') + '</div>' + isi + '</section>';
    },
    setelah: function (ctx) {
      var f = $('#fSet', ctx.el); if (!f) return;
      var pv = function () { var a = $('[name=warna_utama]', f), b = $('[name=warna_kedua]', f); if (!a) return; var g = 'linear-gradient(135deg,' + a.value + ',' + b.value + ')'; $('#pvStat', ctx.el).style.background = g; $('#pvBtn', ctx.el).style.background = g; };
      f.addEventListener('input', pv);
    },
    aksi: {
      tab: function (el, ctx) { ctx.atur({ tab: el.getAttribute('data-t') }, false); },
      salinKode: function (el, ctx) { E.salin(ctx.data[0].paket.kode); },
      salinUrl: function (el, ctx) { E.salin($('#urlPortal', ctx.el).textContent); },
      simpan: function (el, ctx) {
        var f = $('#fSet', ctx.el), isian = $$('[name]', f).map(function (i) { return { nama: i.name, jenis: i.type === 'checkbox' ? 'sakelar' : i.type === 'file' ? 'berkas' : i.type === 'number' ? 'text' : 'text' }; });
        el.classList.add('memuat');
        E.bacaForm(f, isian).then(function (d) {
          var payload = { nilai: {} }; Object.keys(d).forEach(function (k) { if (k === 'logo' || k === 'hero') { if (d[k]) payload[k] = d[k]; } else payload.nilai[k] = d[k]; });
          if (payload.logo && payload.logo.tipe === 'image/jpeg') { /* logo tetap JPG terkompresi */ }
          return E.simpanLalu('pengaturan.simpan', payload);
        }).then(function () { el.classList.remove('memuat'); }, function (e) { el.classList.remove('memuat'); if (e.fields) E.tandaiSalah(f, e.fields); E.toast(e.message, 'bad'); });
      },
      pindai: function (el, ctx) {
        var f = $('#fImpor', ctx.el), sumber = $('[name=sumber]', f).value.trim(), tab = $('[name=tab]', f).value, pr = $('[name=peran]', f).value;
        el.classList.add('memuat');
        E.T('migrasi.pindai', { sumber: sumber, tab: tab, peran: pr }).then(function (r) {
          el.classList.remove('memuat');
          var st = { sumber: sumber, peran: pr, tabs: r.tabs, tab: tab || r.tabs[0] };
          if (r.tambah !== undefined) {
            st.siapImpor = r.tambah + r.perbarui > 0;
            st.hasil = '<div class="grid g4" style="gap:12px">' + [['Baris dibaca', r.jumlah_baris], ['Akan ditambah', r.tambah], ['Akan diperbarui', r.perbarui], ['Dilewati', r.lewati]].map(function (k) { return '<div class="panel"><div class="kecil redup">' + k[0] + '</div><div class="angka-besar" style="font-size:24px">' + k[1] + '</div></div>'; }).join('') + '</div>' +
              '<p class="kecil redup" style="margin-top:10px">Kolom dikenali: ' + esc(r.kolom_dikenali.join(', ')) + (r.kelas_tak_dikenal.length ? ' · <b>Kelas belum ada:</b> ' + esc(r.kelas_tak_dikenal.join(', ')) + ' (buat dulu di menu Kelas agar siswa langsung masuk kelasnya)' : '') + '</p>';
          } else st.hasil = '<div class="catatan ok">' + ik('cekBulat') + '<span>Spreadsheet "' + esc(r.judul) + '" terbaca. Pilih tab lalu klik Pindai lagi.</span></div>';
          ctx.atur(st);
        }, function (e) { el.classList.remove('memuat'); E.tandaiSalah(f, e.fields || {}); E.toast(e.message, 'bad'); });
      },
      imporGo: function (el, ctx) {
        var st = ctx.st; el.classList.add('memuat');
        E.T('migrasi.impor', { sumber: st.sumber, tab: st.tab, peran: st.peran }).then(function (r) {
          el.classList.remove('memuat'); E.toast(r.pesan);
          if (r.kartu.length) E.Berkas.csv('akun-impor-' + st.peran + '.csv', ['Nama', 'Masuk dengan', 'Kata sandi awal', 'Kelas', 'Kode sekolah'], r.kartu.map(function (k) { return [k.nama, k.login, k.sandi_awal, k.kelas, E.Sesi.me.sekolah]; }));
          ctx.atur({ siapImpor: false, hasil: '<div class="catatan ok">' + ik('cekBulat') + '<span>' + esc(r.pesan) + (r.kartu.length ? ' Daftar akun baru (beserta kata sandi awal) sudah diunduh sebagai CSV.' : '') + '</span></div>' });
        }, function (e) { el.classList.remove('memuat'); E.toast(e.message, 'bad'); });
      }
    }
  });

  /* ============================== LAPORAN */
  E.daftar('laporan', { judul: 'Laporan', kerangka: 'tabel',
    muat: function (st) { var j = st.jenis || (peran() === 'bendahara' ? 'keuangan' : 'pengumpulan'); return [['laporan.data', { jenis: j, dari: st.dari || '', sampai: st.sampai || '', kelas_id: st.kelas_id || '', mode: st.mode || '' }]]; },
    render: function (ctx, d) {
      var x = d[0], p = peran();
      var jenis = [['pengumpulan', 'Pengumpulan Tugas'], ['nilai', 'Nilai Siswa'], ['presensi', 'Kehadiran'], ['keaktifan', 'Keaktifan Kelas'], ['keuangan', 'Keuangan']].filter(function (j) { return p === 'super_admin' || (p === 'guru' && j[0] !== 'keuangan') || (p === 'bendahara' && j[0] === 'keuangan'); });
      var sufiks = x.jenis === 'nilai' ? '' : '%', judulG = { pengumpulan: 'Tingkat pengumpulan per kelas', presensi: 'Persentase kehadiran per kelas', nilai: 'Rata-rata nilai per kelas', keaktifan: 'Siswa yang masuk dalam periode', keuangan: 'Persentase lunas per kelas' }[x.jenis];
      var fmtSel = function (v, i) { return x.jenis === 'keuangan' && i >= 2 ? F.rp(v) : (typeof v === 'number' ? F.angka(v) : esc(v)); };
      return '<section class="kartu"><div class="tab">' + jenis.map(function (j) { return '<button class="' + (j[0] === x.jenis ? 'aktif' : '') + '" data-aksi="jenis" data-j="' + j[0] + '">' + j[1] + '</button>'; }).join('') + '</div>' +
        '<div class="baris bungkus antara"><div class="baris bungkus"><div class="isian"><span class="label kecil">Dari</span><input type="date" class="inp" data-ubah="dari" value="' + esc(x.dari) + '"></div><div class="isian"><span class="label kecil">Sampai</span><input type="date" class="inp" data-ubah="sampai" value="' + esc(x.sampai) + '"></div>' +
        '<div class="isian"><span class="label kecil">Kelas</span><select class="inp" data-ubah="kelas"><option value="">Semua kelas</option>' + x.kelas.map(function (k) { return '<option value="' + k.id + '"' + (ctx.st.kelas_id === k.id ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select></div></div>' +
        (x.jenis === 'presensi' ? '<div class="chips">' + [['harian', 'Harian'], ['jam', 'Per jam']].map(function (m) { return '<button class="chip ' + ((x.mode === 'jam' ? 'jam' : 'harian') === m[0] ? 'aktif' : '') + '" data-aksi="mode" data-m="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' : '') + '<div class="baris"><button class="btn garis" data-aksi="csv">' + ik('unduh', 's') + 'Unduh CSV</button><button class="btn utama" data-aksi="pdf">' + ik('file', 's') + 'Unduh PDF</button></div></div></section>' +
        '<section class="grid g-1-1"><div class="kartu"><div class="kartu-kepala"><h2>' + judulG + '</h2></div>' + (x.grafik.length ? G.barH(x.grafik, sufiks, x.jenis === 'nilai' ? 100 : 100) : UI.kosong('Tidak ada data', '', '', 'grafik')) + '</div>' +
        '<div class="kartu"><div class="kartu-kepala"><h2>Ringkasan</h2><span class="kecil redup">' + F.tgl(x.dari) + ' – ' + F.tgl(x.sampai) + '</span></div><div class="grid g2" style="gap:12px">' + ringkasLaporan(x) + '</div></div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Rincian</h2><span class="kecil redup">' + x.baris.length + ' baris</span></div>' +
        UI.tabel({ kolom: x.kolom.map(function (k, i) { return { l: k, utama: i === 0, kelas: i > 0 && typeof (x.baris[0] || [])[i] === 'number' ? 'angka' : '', isi: function (r) { return fmtSel(r[i], i); } }; }), baris: x.baris, kosong: UI.kosong('Tidak ada data pada periode ini', '', '', 'grafik') }) + '</section>';
    },
    ubah: { dari: function (el, ctx) { ctx.atur({ dari: el.value }); }, sampai: function (el, ctx) { ctx.atur({ sampai: el.value }); }, kelas: function (el, ctx) { ctx.atur({ kelas_id: el.value }); } },
    aksi: {
      jenis: function (el, ctx) { ctx.atur({ jenis: el.getAttribute('data-j') }, false); },
      mode: function (el, ctx) { ctx.atur({ mode: el.getAttribute('data-m') }, false); },
      csv: function (el, ctx) { var x = ctx.data[0]; E.Berkas.csv('laporan-' + x.jenis + '-' + x.dari + '_' + x.sampai + '.csv', x.kolom, x.baris); },
      pdf: function (el, ctx) { var x = ctx.data[0]; el.classList.add('memuat'); pdfTabel('Laporan ' + x.jenis.charAt(0).toUpperCase() + x.jenis.slice(1), F.tgl(x.dari) + ' – ' + F.tgl(x.sampai), x.kolom, x.baris.map(function (r) { return r.map(function (v, i) { return x.jenis === 'keuangan' && i >= 2 ? F.rp(v) : String(v); }); }), 'laporan-' + x.jenis + '.pdf').then(function () { el.classList.remove('memuat'); }, function (e) { el.classList.remove('memuat'); E.toast(e.message, 'bad'); }); }
    }
  });
  function ringkasLaporan(x) {
    var jml = function (i) { return x.baris.reduce(function (s, r) { return s + (Number(r[i]) || 0); }, 0); };
    var k = x.jenis === 'pengumpulan' ? [['Tugas', F.angka(jml(1))], ['Terkumpul', F.angka(jml(3))], ['Tepat waktu', F.angka(jml(4))], ['Terlambat', F.angka(jml(5))]]
      : x.jenis === 'nilai' ? [['Siswa', F.angka(x.baris.length)], ['Tugas dinilai', F.angka(jml(3))], ['Rata-rata', (function () { var v = x.baris.filter(function (r) { return r[4] !== '-'; }); return v.length ? (v.reduce(function (s, r) { return s + r[4]; }, 0) / v.length).toFixed(1).replace('.', ',') : '-'; })()], ['Kelas', F.angka(x.grafik.length)]]
        : x.jenis === 'presensi' ? [['Hadir', F.angka(jml(3))], ['Izin', F.angka(jml(4))], ['Sakit', F.angka(jml(5))], ['Alpa', F.angka(jml(6))]] : x.jenis === 'keaktifan' ? [['Siswa', F.angka(jml(1))], ['Aktif masuk', F.angka(jml(2))], ['Materi baru', F.angka(jml(3))], ['Tugas baru', F.angka(jml(4))]]
          : [['Total tagihan', F.rp(jml(2))], ['Terbayar', F.rp(jml(3))], ['Menunggu', F.rp(jml(4))], ['Tunggakan', F.rp(jml(5))]];
    return k.map(function (a) { return '<div class="panel"><div class="kecil redup">' + a[0] + '</div><div class="angka-besar" style="font-size:20px">' + a[1] + '</div></div>'; }).join('');
  }
  /* PDF tabel memakai jsPDF + autotable yang dimuat hanya saat dibutuhkan (berkas lokal, tanpa CDN) */
  function pdfTabel(judul, sub, kolom, baris, nama) {
    return E.Berkas.muatSkrip('js/vendor/jspdf.umd.min.js').then(function () { return E.Berkas.muatSkrip('js/vendor/jspdf.plugin.autotable.min.js'); }).then(function () {
      var doc = new W.jspdf.jsPDF({ orientation: kolom.length > 5 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
      var sek = (E.Sesi.boot && E.Sesi.boot.sekolah && E.Sesi.boot.sekolah.nama) || 'EduPortal';
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(sek, 40, 46);
      doc.setFontSize(12); doc.text(judul, 40, 66); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(120); doc.text(sub + ' · dicetak ' + F.tglJam(new Date().toISOString().slice(0, 16).replace('T', ' ')), 40, 80);
      doc.autoTable({ head: [kolom], body: baris, startY: 92, styles: { fontSize: 9, cellPadding: 5 }, headStyles: { fillColor: [45, 47, 62], textColor: 255 }, alternateRowStyles: { fillColor: [253, 244, 248] }, margin: { left: 40, right: 40 } });
      doc.save(nama);
    });
  }
  E.pdfTabel = pdfTabel;

  /* ============================== AKUN SAYA */
  E.daftar('akun', { judul: 'Akun Saya', bebas: true,
    render: function (ctx) {
      var me = (E.Sesi.boot && E.Sesi.boot.me) || E.Sesi.me || {}, builder = me.peran === 'builder', ortu = me.peran === 'orang_tua';
      return '<div class="grid g-1-1"><section class="kartu"><div class="kartu-kepala"><h2>Profil</h2></div><div class="baris" style="margin-bottom:16px"><span class="avatar" style="width:56px;height:56px;font-size:18px">' + esc(F.inisial(me.nama)) + '</span><div><b style="font-size:16px">' + esc(me.nama) + '</b><div class="redup">' + esc(E.Shell.labelPeran(me.peran)) + (me.nomor_induk ? ' · ' + esc(me.nomor_induk) : '') + '</div></div></div>' +
        (builder ? '<p class="redup">Email Builder: <b>' + esc(me.email) + '</b></p>' : '<form class="form-grid" id="fProfil">' + [{ nama: 'nama', label: 'Nama lengkap', wajib: true, penuh: true }, { nama: 'email', label: 'Email', jenis: 'email' }, { nama: 'hp', label: 'Nomor HP', jenis: 'tel' }].map(function (f) { return E.htmlIsian(f, me); }).join('') + '</form><div class="baris" style="justify-content:flex-end;margin-top:16px"><button class="btn utama" data-aksi="simpanProfil">Simpan profil</button></div>') + '</section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Ganti kata sandi</h2></div><form class="tumpuk" id="fSandi">' + E.htmlIsian({ nama: 'lama', label: 'Kata sandi lama', jenis: 'password' }, {}) + E.htmlIsian({ nama: 'baru', label: 'Kata sandi baru', jenis: 'password', bantu: 'Minimal 8 karakter' }, {}) + E.htmlIsian({ nama: 'ulang', label: 'Ulangi kata sandi baru', jenis: 'password' }, {}) + '</form><div class="baris" style="justify-content:flex-end;margin-top:16px"><button class="btn utama" data-aksi="gantiSandi">' + ik('kunci', 's') + 'Ganti kata sandi</button></div></section>' +
        (ortu ? '<section class="kartu" id="anak"><div class="kartu-kepala"><div><h2>Anak tertaut</h2><p>Masukkan kode undangan dari wali kelas untuk menambah anak.</p></div></div><div class="chips" style="margin-bottom:14px">' + ((E.Sesi.boot && E.Sesi.boot.anak) || []).map(function (a) { return '<span class="chip">' + ik('pengguna', 's') + esc(a.nama) + ' · ' + esc(a.kelas) + '</span>'; }).join('') + '</div><form class="baris" id="fAnak"><input class="inp" name="kode" placeholder="Kode undangan, mis. RIZKY1" style="text-transform:uppercase"><button class="btn utama" data-aksi="tautkan">' + ik('tambah', 's') + 'Tautkan</button></form></section>' : '') +
        '<section class="kartu"><div class="kartu-kepala"><h2>Aplikasi</h2></div><div class="tumpuk rapat"><button class="btn garis" data-aksi="shell.pasang">' + ik('hp', 's') + 'Pasang di HP / komputer</button><button class="btn bahaya-garis" data-aksi="__keluar">' + ik('keluar', 's') + 'Keluar</button><p class="kecil redup">Versi server ' + esc(E.API.versiServer || '-') + ' · respons terakhir ' + E.API.lastMs + ' ms</p></div></section></div>';
    },
    aksi: {
      simpanProfil: function (el, ctx) { var f = $('#fProfil', ctx.el); E.bacaForm(f, [{ nama: 'nama' }, { nama: 'email' }, { nama: 'hp' }]).then(function (d) { el.classList.add('memuat'); return E.simpanLalu('auth.profilSimpan', d, { sesudah: [] }); }).then(function () { el.classList.remove('memuat'); E.Shell.jenis = null; E.Router.tampilkan(); }, function (e) { el.classList.remove('memuat'); E.tandaiSalah(f, e.fields || {}); E.toast(e.message, 'bad'); }); },
      gantiSandi: function (el, ctx) {
        var f = $('#fSandi', ctx.el), v = function (n) { return $('[name=' + n + ']', f).value; };
        if (v('baru') !== v('ulang')) return E.tandaiSalah(f, { ulang: 'Tidak sama dengan kata sandi baru.' });
        el.classList.add('memuat');
        E.T('auth.gantiSandi', { lama: v('lama'), baru: v('baru') }).then(function (r) { el.classList.remove('memuat'); f.reset(); E.toast(r.pesan); }, function (e) { el.classList.remove('memuat'); E.tandaiSalah(f, e.fields || {}); E.toast(e.message, 'bad'); });
      },
      tautkan: function (el, ctx) { var i = $('#fAnak [name=kode]', ctx.el); el.classList.add('memuat'); E.simpanLalu('auth.tautkanAnak', { kode: i.value.trim() }, { sesudah: [] }).then(function () { el.classList.remove('memuat'); E.Shell.jenis = null; E.Router.tampilkan(); }, function (e) { el.classList.remove('memuat'); E.toast(e.message, 'bad'); }); }
    }
  });
})(window);
