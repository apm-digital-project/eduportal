/* hal-kelas.js — Kelas (kelola & ruang kelas), tugas (buat, kumpulkan, nilai), rekap nilai, kalender akademik. */
(function (W) {
  'use strict';
  var E = W.EP, esc = E.esc, F = E.F, $ = E.$, $$ = E.$$, ik = W.ik, UI = E.UI;
  function peran() { return E.Sesi.me ? E.Sesi.me.peran : ''; }
  var WARNA = ['#E84A8A', '#8E5CE6', '#3FB8F0', '#F9A03F', '#3DD68C', '#C82368'];

  /* ============================== KELAS */
  E.daftar('kelas', { judul: function (ctx) { return ctx.params[0] ? 'Kelas' : (peran() === 'super_admin' ? 'Manajemen Kelas' : 'Kelas Saya'); }, kerangka: 'kartu',
    muat: function (st, params) { if (params[0]) return [['kelas.detail', { id: params[0], anak: st.anak || undefined }]].concat(st.tabKelas === 'presensi' ? [['presensi.kelas', presensiQ(st, params[0])]] : []); return [['kelas.list', { arsip: st.arsip ? 1 : undefined }]].concat(peran() === 'super_admin' ? [['pengguna.list', { peran: 'guru', per: 200 }]] : []); },
    render: function (ctx, d) { return ctx.params[0] ? detailKelas(ctx, d[0], d[1]) : daftarKelas(ctx, d); },
    ubah: { pTgl: function (el, ctx) { ctx.atur({ pTgl: el.value }); }, pSesi: function (el, ctx) { ctx.atur({ pSesi: Number(el.value) }); }, pMapel: function (el, ctx) { ctx.atur({ pMapel: el.value }); } },
    aksi: {
      tambah: function (el, ctx) { formKelas(ctx, null); },
      ubah: function (el, ctx) { formKelas(ctx, ctx.data[0].find(function (k) { return k.id === el.getAttribute('data-id'); })); },
      anggota: function (el, ctx) { kelolaAnggota(ctx, ctx.data[0].find(function (k) { return k.id === el.getAttribute('data-id'); })); },
      arsip: function (el, ctx) { ctx.atur({ arsip: !ctx.st.arsip }); },
      tab: function (el, ctx) { ctx.st.tabKelas = el.getAttribute('data-t'); E.Router.tampilkan({ diam: true, tetapGulir: true }); },
      materi: function (el, ctx) { formMateri(ctx); },
      hapusMateri: function (el) { E.konfirmasi({ judul: 'Hapus materi?', bahaya: true, tombol: 'Hapus' }).then(function (y) { if (y) E.simpanLalu('materi.hapus', { id: el.getAttribute('data-id') }).catch(function (e) { E.toast(e.message, 'bad'); }); }); },
      tugasBaru: function (el, ctx) { formTugas(ctx, null, ctx.params[0]); },
      pMode: function (el, ctx) { ctx.atur({ pMode: el.getAttribute('data-m') }); },
      pStatus: function (el, ctx) { var d = Object.assign({}, ctx.st.pDraf || {}); d[el.getAttribute('data-siswa')] = el.getAttribute('data-s'); ctx.st.pDraf = d; E.Router.tampilkan({ diam: true, tetapGulir: true }); },
      pSemua: function (el, ctx) { var p = ctx.data[1]; if (!p) return; var d = {}; p.siswa.forEach(function (s) { d[s.id] = 'H'; }); ctx.st.pDraf = d; E.Router.tampilkan({ diam: true, tetapGulir: true }); },
      pSimpan: function (el, ctx) {
        var p = ctx.data[1]; if (!p) return; var draf = ctx.st.pDraf || {};
        var daftar = p.siswa.map(function (s) { return { siswa_id: s.id, status: draf[s.id] !== undefined ? draf[s.id] : s.status }; }).filter(function (x) { return x.status; });
        if (!daftar.length) return E.toast('Tandai dulu kehadiran siswa.', 'bad');
        E.simpanLalu('presensi.simpan', { kelas_id: p.kelas.id, tanggal: p.tanggal, mode: p.mode, sesi: p.sesi, mapel: p.mapel, daftar: daftar }).catch(function (e) { E.toast(e.message, 'bad'); });
      },
      pengumumanKelas: function (el, ctx) {
        E.Form.dialog({ judul: 'Pengumuman kelas', diamPesan: true, isian: [{ nama: 'judul', label: 'Judul', wajib: true, penuh: true }, { nama: 'isi', label: 'Isi', jenis: 'teks-panjang', wajib: true, penuh: true }],
          simpan: function (dd) { dd.target = 'kelas'; dd.kelas_id = ctx.params[0]; dd.kategori = 'Kelas'; return E.simpanLalu('pengumuman.simpan', dd); } });
      }
    }
  });
  function daftarKelas(ctx, d) {
    var kelas = d[0];
    if (peran() === 'super_admin') {
      return '<section class="kartu"><div class="kartu-kepala"><div><h2>Daftar Kelas</h2><p>' + kelas.length + ' rombongan belajar ' + (ctx.st.arsip ? '(termasuk arsip)' : 'aktif') + '</p></div><div class="baris"><button class="btn garis kecil" data-aksi="arsip">' + ik('riwayat', 's') + (ctx.st.arsip ? 'Sembunyikan arsip' : 'Tampilkan arsip') + '</button><button class="btn utama kecil" data-aksi="tambah">' + ik('tambah', 's') + 'Tambah Kelas</button></div></div>' +
        UI.tabel({ kolom: [{ l: 'Nama kelas', utama: true, isi: function (k) { return '<div class="baris"><i style="width:10px;height:10px;border-radius:50%;background:' + esc(k.warna || '#E84A8A') + ';display:inline-block"></i><a href="#/a/kelas/' + encodeURIComponent(k.id) + '" class="tebal" style="color:var(--teks)">' + esc(k.nama) + '</a></div>'; } },
          { l: 'Tingkat', isi: function (k) { return esc(k.tingkat); } }, { l: 'Wali kelas', isi: function (k) { return esc(k.wali); } }, { l: 'Siswa', kelas: 'angka', isi: function (k) { return F.angka(k.jumlah_siswa); } },
          { l: 'Mapel', isi: function (k) { return '<span class="kecil">' + esc(k.pengampu.map(function (p) { return p.mapel; }).join(', ') || '-') + '</span>'; } }, { l: 'Status', isi: function (k) { return UI.pil(k.status); } },
          { l: '', kelas: 'aksi', isi: function (k) { return '<button class="btn kecil garis" data-aksi="anggota" data-id="' + k.id + '">' + ik('siswa', 's') + 'Anggota</button> <button class="btn ikon kecil hantu" data-aksi="ubah" data-id="' + k.id + '" title="Ubah">' + ik('edit', 's') + '</button>'; } }],
          baris: kelas, kosong: UI.kosong('Belum ada kelas', 'Buat kelas, lalu tambahkan guru pengampu dan siswa.', '<button class="btn utama" data-aksi="tambah">' + ik('tambah', 's') + 'Tambah Kelas</button>', 'buku') }) + '</section>';
    }
    if (!kelas.length) return '<div class="kartu">' + UI.kosong('Belum ada kelas', peran() === 'guru' ? 'Minta admin menambahkan Anda sebagai pengampu.' : 'Hubungi wali kelas atau admin sekolah.', '', 'buku') + '</div>';
    return '<section class="grid g3">' + kelas.map(function (k) {
      return '<a class="kelas-kartu" href="#/a/kelas/' + encodeURIComponent(k.id) + '"><div class="pita-warna" style="background:linear-gradient(90deg,' + esc(k.warna || '#E84A8A') + ',var(--c2))"></div><div class="badan"><div class="baris antara"><h3>' + esc(k.nama) + '</h3>' + (k.tugas_aktif ? '<span class="pil pink">' + k.tugas_aktif + ' tugas</span>' : '') + '</div>' +
        '<span class="kecil redup">Wali: ' + esc(k.wali) + ' · ' + esc(k.tahun_ajaran || '') + ' ' + esc(k.semester || '') + '</span><div class="chips">' + k.pengampu.slice(0, 4).map(function (p) { return '<span class="pil net">' + esc(p.mapel) + '</span>'; }).join('') + '</div>' +
        '<div class="baris antara kecil"><span class="baris">' + ik('siswa', 's') + k.jumlah_siswa + ' siswa</span>' + (k.tenggat_terdekat ? '<span class="redup potong">' + ik('jam', 's') + ' ' + esc(F.sisa(k.tenggat_terdekat.tenggat)) + '</span>' : '') + '</div></div></a>';
    }).join('') + '</section>';
  }
  function formKelas(ctx, k) {
    var guru = (ctx.data[1] && ctx.data[1].items) || [], opsGuru = guru.map(function (g) { return [g.id, g.nama]; });
    var thn = new Date().getFullYear(), bl = new Date().getMonth() + 1, ta = bl >= 7 ? thn + '/' + (thn + 1) : (thn - 1) + '/' + thn;
    var baris = function (p) { return '<div class="baris" data-pg><select class="inp" name="pg_guru"><option value="">— Guru —</option>' + opsGuru.map(function (o) { return '<option value="' + o[0] + '"' + (p && p.guru_id === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select><input class="inp" name="pg_mapel" placeholder="Mata pelajaran" value="' + esc(p ? p.mapel : '') + '"><button type="button" class="btn ikon hantu" data-hapus-pg>' + ik('x', 's') + '</button></div>'; };
    E.Form.dialog({ judul: k ? 'Ubah ' + k.nama : 'Tambah kelas', ukuran: 'lebar', diamPesan: true, nilai: k || { tahun_ajaran: ta, semester: bl >= 7 ? 'Ganjil' : 'Genap', warna: WARNA[Math.floor(Math.random() * WARNA.length)] },
      isian: [{ nama: 'nama', label: 'Nama kelas', wajib: true, contoh: 'Kelas 7A' }, { nama: 'tingkat', label: 'Tingkat', wajib: true, contoh: 'VII' }, { nama: 'tahun_ajaran', label: 'Tahun ajaran' }, { nama: 'semester', label: 'Semester', jenis: 'pilih', pilihan: ['Ganjil', 'Genap'] },
        { nama: 'wali_kelas_id', label: 'Wali kelas', jenis: 'pilih', kosong: '— Pilih guru —', pilihan: opsGuru }, { nama: 'warna', label: 'Warna kartu', jenis: 'color' },
        { nama: 'status', label: 'Status', jenis: 'pilih', pilihan: [['aktif', 'Aktif'], ['arsip', 'Arsip (tahun ajaran lalu)']] },
        { nama: 'pengampu', jenis: 'html', penuh: true, html: '<div class="isian"><span class="label">Guru pengampu & mata pelajaran</span><div class="tumpuk rapat" id="daftarPg">' + ((k && k.pengampu) || []).map(baris).join('') + (k && k.pengampu.length ? '' : baris(null)) + '</div><button type="button" class="btn garis kecil" style="justify-self:start" id="tambahPg">' + ik('tambah', 's') + 'Tambah mapel</button></div>' }],
      siap: function (dlg) {
        $('#tambahPg', dlg.el).onclick = function () { $('#daftarPg', dlg.el).insertAdjacentHTML('beforeend', baris(null)); };
        dlg.el.addEventListener('click', function (e) { var b = e.target.closest('[data-hapus-pg]'); if (b) b.parentNode.remove(); });
      },
      simpan: function (data, dlg) {
        data.pengampu = $$('[data-pg]', dlg.el).map(function (r) { return { guru_id: $('[name=pg_guru]', r).value, mapel: $('[name=pg_mapel]', r).value.trim() }; }).filter(function (x) { return x.guru_id && x.mapel; });
        if (k) data.id = k.id; return E.simpanLalu('kelas.simpan', data);
      } });
  }
  function kelolaAnggota(ctx, k) {
    var d = E.Dialog.buka({ judul: 'Anggota ' + k.nama, ukuran: 'lebar', isi: '<div class="sk" style="height:220px"></div>', kaki: '<button class="btn garis" data-tutup>Tutup</button><button class="btn utama" id="simpanAng">' + ik('cek', 's') + 'Simpan</button>' });
    E.Q('pengguna.list', { peran: 'siswa', status: 'aktif', per: 200 }).then(function (x) {
      var awal = {}; x.items.forEach(function (s) { if (s.kelas_id === k.id) awal[s.id] = 1; });
      d.badan.innerHTML = '<div class="baris antara bungkus"><div class="inp-ikon" style="flex:1;min-width:200px">' + ik('cari', 's') + '<input class="inp cari" id="cariAng" placeholder="Cari siswa…"></div><span class="kecil redup">Siswa yang dicentang masuk kelas ini (pindah dari kelas lamanya).</span></div>' +
        '<div class="tumpuk rapat" style="max-height:50vh;overflow:auto" id="listAng">' + x.items.map(function (s) { return '<label class="cek panel" style="padding:10px 12px" data-nama="' + esc((s.nama + ' ' + s.nomor_induk).toLowerCase()) + '"><input type="checkbox" value="' + s.id + '"' + (awal[s.id] ? ' checked' : '') + '><span style="flex:1"><b>' + esc(s.nama) + '</b> <span class="kecil redup">' + esc(s.nomor_induk || '') + '</span></span><span class="pil ' + (s.kelas_id === k.id ? 'pink' : 'net') + '">' + esc(s.kelas) + '</span></label>'; }).join('') + '</div>';
      $('#cariAng', d.el).oninput = function () { var q = this.value.toLowerCase(); $$('#listAng label', d.el).forEach(function (l) { l.hidden = l.getAttribute('data-nama').indexOf(q) < 0; }); };
      $('#simpanAng', d.el).onclick = function () {
        var tambah = [], keluarkan = [];
        $$('#listAng input', d.el).forEach(function (i) { if (i.checked && !awal[i.value]) tambah.push(i.value); if (!i.checked && awal[i.value]) keluarkan.push(i.value); });
        if (!tambah.length && !keluarkan.length) return d.tutup();
        this.classList.add('memuat');
        E.simpanLalu('kelas.anggota', { kelas_id: k.id, tambah: tambah, keluarkan: keluarkan }).then(function () { d.tutup(); }, function (e) { E.toast(e.message, 'bad'); });
      };
    }, function (e) { d.badan.innerHTML = UI.galat(e); });
  }
  function detailKelas(ctx, x, pres) {
    var k = x.kelas, tab = ctx.st.tabKelas || 'tugas', ubah = x.boleh_ubah;
    var tabs = [['tugas', 'Tugas', x.tugas.length], ['materi', 'Materi', x.materi.length]].concat(ubah ? [['anggota', 'Anggota', x.jumlah_siswa], ['presensi', 'Presensi', x.jumlah_siswa]] : []).concat([['pengumuman', 'Pengumuman', x.pengumuman.length]]);
    var isi = '';
    if (tab === 'tugas') isi = (ubah ? '<div class="baris" style="justify-content:flex-end;margin-bottom:12px"><button class="btn utama kecil" data-aksi="tugasBaru">' + ik('tambah', 's') + 'Buat Tugas</button></div>' : '') + (x.tugas.length ? '<div class="tumpuk rapat">' + x.tugas.map(function (t) {
      return '<a class="tugas-kartu" style="box-shadow:none;background:var(--bg2)" href="#/a/tugas/' + encodeURIComponent(t.id) + '"><div class="baris antara"><b class="potong">' + esc(t.judul) + '</b>' + (ubah ? (t.status === 'draf' ? UI.pil('draf') : '<span class="pil ' + (t.dinilai >= t.terkumpul && t.terkumpul ? 'ok' : 'pink') + '">' + t.terkumpul + '/' + t.total + ' terkumpul</span>') : UI.pil(t.status_saya)) + '</div>' +
        '<div class="baris antara kecil redup"><span>' + esc(t.mapel || '-') + '</span><span>' + ik('jam', 's') + ' ' + F.tglJam(t.tenggat) + (t.nilai !== '' && t.nilai !== undefined ? ' · nilai <b style="color:var(--teks)">' + t.nilai + '</b>' : '') + '</span></div>' + (ubah && t.terkumpul ? '<div class="progres"><i style="width:' + Math.round(t.terkumpul / Math.max(1, t.total) * 100) + '%"></i></div>' : '') + '</a>'; }).join('') + '</div>' : UI.kosong('Belum ada tugas', '', '', 'tugas'));
    if (tab === 'materi') isi = (ubah ? '<label class="zona" data-aksi="materi" style="margin-bottom:14px">' + ik('unggah', 'l') + '<b>Tambah materi</b><span class="kecil redup">Dokumen (PDF/Word/PPT, maks 10 MB) atau tautan video</span></label>' : '') + (x.materi.length ? '<div class="tumpuk rapat">' + x.materi.map(function (m) {
      var href = m.jenis === 'tautan' ? m.url : E.urlBerkas(m.file_id);
      return '<div class="baris panel"><span class="ikon-kotak">' + ik(m.jenis === 'tautan' ? 'tautan' : 'file') + '</span><div class="potong" style="flex:1"><a href="' + esc(href) + '" target="_blank" rel="noopener" class="tebal" style="color:var(--teks)">' + esc(m.judul) + '</a><div class="kecil redup potong">' + esc([m.mapel, m.nama_file ? m.nama_file + ' · ' + F.ukuran(m.ukuran) : 'Tautan', F.tgl(m.dibuat_pada), m.oleh].filter(Boolean).join(' · ')) + '</div>' + (m.deskripsi ? '<div class="kecil">' + esc(m.deskripsi) + '</div>' : '') + '</div>' +
        '<a class="btn ikon kecil garis" href="' + esc(href) + '" target="_blank" rel="noopener" title="Buka">' + ik(m.jenis === 'tautan' ? 'tautan' : 'unduh', 's') + '</a>' + (ubah ? '<button class="btn ikon kecil hantu" data-aksi="hapusMateri" data-id="' + m.id + '">' + ik('hapus', 's') + '</button>' : '') + '</div>'; }).join('') + '</div>' : UI.kosong('Belum ada materi', '', '', 'buku'));
    if (tab === 'anggota') isi = UI.tabel({ kolom: [{ l: 'Nama', utama: true, isi: function (s, i) { return '<div class="baris"><span class="redup kecil" style="width:22px">' + (i + 1) + '</span><span class="avatar kecil">' + esc(F.inisial(s.nama)) + '</span><b>' + esc(s.nama) + '</b></div>'; } }, { l: 'NIS', isi: function (s) { return '<span class="mono">' + esc(s.nomor_induk || '-') + '</span>'; } }], baris: x.siswa, kosong: UI.kosong('Belum ada siswa', 'Admin menambahkan siswa dari menu Kelas → Anggota.', '', 'siswa') });
    if (tab === 'presensi') isi = panelPresensi(ctx, x, pres);
    if (tab === 'pengumuman') isi = (ubah ? '<div class="baris" style="justify-content:flex-end;margin-bottom:12px"><button class="btn utama kecil" data-aksi="pengumumanKelas">' + ik('tambah', 's') + 'Pengumuman</button></div>' : '') + E.kartuPengumuman(x.pengumuman.map(function (p) { p.kategori = 'Kelas'; return p; }));
    return '<section class="kelas-kartu" style="cursor:default"><div class="pita-warna" style="height:10px;background:linear-gradient(90deg,' + esc(k.warna || '#E84A8A') + ',var(--c2))"></div><div class="badan" style="padding:22px"><a href="#/a/kelas" class="tebal kecil">' + ik('kiri', 's') + ' Semua kelas</a><div class="baris antara bungkus"><div><h1>' + esc(k.nama) + '</h1><p class="redup">Wali kelas: ' + esc(k.wali) + ' · ' + esc(k.tahun_ajaran || '') + ' ' + esc(k.semester || '') + ' · ' + x.jumlah_siswa + ' siswa</p></div></div>' +
      '<div class="chips">' + x.pengampu.map(function (p) { return '<span class="pil net">' + esc(p.mapel) + ' · ' + esc(p.nama.split(',')[0]) + '</span>'; }).join('') + '</div></div></section>' +
      '<section class="kartu"><div class="tab">' + tabs.map(function (t) { return '<button class="' + (t[0] === tab ? 'aktif' : '') + '" data-aksi="tab" data-t="' + t[0] + '">' + t[1] + ' <span class="pil net" style="height:18px">' + t[2] + '</span></button>'; }).join('') + '</div>' + isi + '</section>';
  }
  function formMateri(ctx) {
    var x = ctx.data[0], mapel = x.pengampu.map(function (p) { return p.mapel; });
    E.Form.dialog({ judul: 'Tambah materi', diamPesan: true,
      isian: [{ nama: 'judul', label: 'Judul materi', wajib: true, penuh: true }, { nama: 'mapel', label: 'Mata pelajaran', jenis: 'pilih', pilihan: mapel.length ? mapel : ['Umum'] },
        { nama: 'url', label: 'Tautan (YouTube / Drive / web)', contoh: 'https://…' }, { nama: 'berkas', label: 'Atau unggah dokumen', jenis: 'berkas', penuh: true, terima: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*', teksZona: 'Pilih dokumen', bantuZona: 'PDF, Word, PowerPoint, Excel, gambar · maks 10 MB', opsiBerkas: { kompres: false } },
        { nama: 'deskripsi', label: 'Keterangan', jenis: 'teks-panjang', penuh: true, baris: 2 }],
      simpan: function (d) { d.kelas_id = x.kelas.id; if (!d.berkas) delete d.berkas; return E.simpanLalu('materi.simpan', d); } });
  }

  /* ============================== TUGAS */
  function formTugas(ctx, t, kelasId) {
    E.Q('kelas.list', {}).then(function (kelas) {
      var opsKelas = kelas.map(function (k) { return [k.id, k.nama]; });
      var mapelDari = function (kid) { var k = kelas.find(function (x) { return x.id === kid; }); var me = E.Sesi.me.id; var m = k ? k.pengampu.filter(function (p) { return peran() === 'super_admin' || p.guru_id === me; }).map(function (p) { return p.mapel; }) : []; return m.length ? m : (k ? k.pengampu.map(function (p) { return p.mapel; }) : []); };
      var awal = t ? { kelas_id: t.kelas_id, mapel: t.mapel, judul: t.judul, deskripsi: t.deskripsi, tenggat: String(t.tenggat).replace(' ', 'T').slice(0, 16), nilai_maks: t.nilai_maks, bobot: t.bobot, izinkan_terlambat: t.izinkan_terlambat, status: t.status }
        : { kelas_id: kelasId || (opsKelas[0] || [])[0], nilai_maks: 100, bobot: 1, tenggat: (function () { var d = new Date(Date.now() + 7 * 864e5); return d.toISOString().slice(0, 10) + 'T23:59'; })(), status: 'terbit' };
      E.Form.dialog({ judul: t ? 'Ubah tugas' : 'Buat tugas', ukuran: 'lebar', diamPesan: true, nilai: awal,
        isian: [{ nama: 'kelas_id', label: 'Kelas', jenis: 'pilih', wajib: true, pilihan: opsKelas }, { nama: 'mapel', label: 'Mata pelajaran', jenis: 'pilih', pilihan: mapelDari(awal.kelas_id) },
          { nama: 'judul', label: 'Judul tugas', wajib: true, penuh: true, contoh: 'Latihan Persamaan Linear' }, { nama: 'deskripsi', label: 'Petunjuk', jenis: 'teks-panjang', penuh: true, baris: 5 },
          { nama: 'tenggat', label: 'Tenggat', jenis: 'datetime-local', wajib: true }, { nama: 'nilai_maks', label: 'Nilai maksimal', jenis: 'number', min: 1 },
          { nama: 'bobot', label: 'Bobot (untuk rata-rata)', jenis: 'number', min: 1 }, { nama: 'izinkan_terlambat', label: 'Pengumpulan terlambat', jenis: 'sakelar', teksSakelar: 'Terima (ditandai terlambat)', nilaiOn: 'ya', nilaiOff: 'tidak' },
          { nama: 'berkas', label: 'Lampiran soal (opsional)', jenis: 'berkas', penuh: true, terima: '.pdf,.doc,.docx,.ppt,.pptx,image/*', teksZona: t && t.lampiran_nama ? 'Ganti lampiran (' + t.lampiran_nama + ')' : 'Pilih lampiran', opsiBerkas: { kompres: false } },
          { nama: 'status', label: 'Status', jenis: 'pilih', pilihan: [['terbit', 'Terbitkan (siswa diberi tahu)'], ['draf', 'Simpan draf']] }],
        siap: function (dlg) { $('[name=kelas_id]', dlg.el).onchange = function () { $('[name=mapel]', dlg.el).innerHTML = mapelDari(this.value).map(function (m) { return '<option>' + esc(m) + '</option>'; }).join(''); }; },
        simpan: function (d) { if (t) d.id = t.id; if (!d.berkas) delete d.berkas; return E.simpanLalu('tugas.simpan', d); } });
    }, function (e) { E.toast(e.message, 'bad'); });
  }
  E.formTugas = formTugas;

  E.daftar('tugas', { judul: function (ctx) { return ctx.params[0] ? 'Detail Tugas' : { siswa: 'Tugas Saya', orang_tua: 'Tugas Anak' }[peran()] || 'Tugas & Penilaian'; }, kerangka: 'tabel',
    muat: function (st, params) {
      if (params[0]) return [['tugas.detail', { id: params[0], anak: st.anak || undefined }]];
      return [['tugas.list', { status: st.status || '', kelas_id: st.kelas_id || '', q: st.q || '', hal: st.hal || 1, anak: st.anak || undefined }]].concat(['super_admin', 'guru'].indexOf(peran()) > -1 ? [['kelas.list', {}]] : []);
    },
    render: function (ctx, d) { return ctx.params[0] ? detailTugas(ctx, d[0]) : (['super_admin', 'guru'].indexOf(peran()) > -1 ? daftarTugasGuru(ctx, d) : daftarTugasSiswa(ctx, d[0])); },
    setelah: function (ctx, d) {
      var f = $('#fNilai', ctx.el); if (!f) return;
      f.addEventListener('input', function () { $('#barSimpan', ctx.el).hidden = false; });
    },
    ubah: { kelas: function (el, ctx) { ctx.atur({ kelas_id: el.value }); } },
    aksi: {
      status: function (el, ctx) { ctx.atur({ status: el.getAttribute('data-v') }); },
      baru: function (el, ctx) { formTugas(ctx, null, ctx.st.kelas_id); },
      ubahTugas: function (el, ctx) { formTugas(ctx, ctx.data[0]); },
      hapusTugas: function (el, ctx) { E.konfirmasi({ judul: 'Hapus tugas?', pesan: 'Tugas yang sudah ada pengumpulan tidak bisa dihapus.', bahaya: true, tombol: 'Hapus' }).then(function (y) { if (y) E.T('tugas.hapus', { id: el.getAttribute('data-id') || ctx.params[0] }).then(function (r) { E.toast(r.pesan); E.Router.ke('#/a/tugas'); }, function (e) { E.toast(e.message, 'bad'); }); }); },
      simpanNilai: function (el, ctx) {
        var nilai = $$('#fNilai tr[data-s]', ctx.el).map(function (tr) { return { siswa_id: tr.getAttribute('data-s'), nilai: $('[name=nilai]', tr).value.trim(), catatan: $('[name=catatan]', tr).value.trim() }; })
          .filter(function (x) { var awal = ctx.data[0].siswa.find(function (s) { return s.siswa_id === x.siswa_id; }); return x.nilai !== '' && (String(awal.nilai) !== x.nilai || String(awal.catatan || '') !== x.catatan); });
        if (!nilai.length) return E.toast('Belum ada nilai yang berubah.', 'info');
        el.classList.add('memuat');
        E.simpanLalu('nilai.simpan', { tugas_id: ctx.params[0], nilai: nilai }).then(function () { el.classList.remove('memuat'); }, function (e) { el.classList.remove('memuat'); E.toast(e.message, 'bad'); if (e.fields) Object.keys(e.fields).forEach(function (s) { var i = $('tr[data-s="' + s + '"] [name=nilai]', ctx.el); if (i) i.classList.add('err'); }); });
      },
      kumpul: function (el, ctx) {
        var inp = $('#jawabBerkas', ctx.el), teks = $('#jawabTeks', ctx.el).value.trim(), f = inp.files[0];
        if (!f && !teks) return E.toast('Pilih berkas jawaban atau tulis jawaban.', 'warn');
        el.classList.add('memuat');
        E.Berkas.baca(f, { maks: 2000 }).then(function (b) { return E.simpanLalu('tugas.kumpul', { tugas_id: ctx.params[0], berkas: b || undefined, teks: teks }); })
          .then(function () { el.classList.remove('memuat'); }, function (e) { el.classList.remove('memuat'); E.toast(e.message, 'bad'); });
      },
      isiSemua: function (el, ctx) { var v = prompt('Isi nilai untuk semua yang sudah mengumpulkan dan belum dinilai:', '100'); if (v === null) return; $$('#fNilai tr[data-s]', ctx.el).forEach(function (tr) { var i = $('[name=nilai]', tr); if (!i.value && tr.getAttribute('data-st') !== 'belum') i.value = v; }); $('#barSimpan', ctx.el).hidden = false; }
    }
  });
  function daftarTugasGuru(ctx, d) {
    var x = d[0], kelas = d[1] || [], st = ctx.st;
    return '<section class="kartu"><div class="kartu-kepala"><div><h2>Tugas</h2><p>' + x.total + ' tugas' + (peran() === 'guru' ? ' di kelas Anda' : '') + '</p></div><button class="btn utama kecil" data-aksi="baru">' + ik('tambah', 's') + 'Buat Tugas</button></div>' +
      '<div class="baris bungkus antara" style="margin-bottom:16px"><div class="chips">' + [['', 'Semua'], ['perlu_dinilai', 'Perlu dinilai'], ['terbit', 'Terbit'], ['draf', 'Draf']].map(function (c) { return '<button class="chip ' + ((st.status || '') === c[0] ? 'aktif' : '') + '" data-aksi="status" data-v="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="baris bungkus"><select class="inp" style="width:auto;height:40px" data-ubah="kelas"><option value="">Semua kelas</option>' + kelas.map(function (k) { return '<option value="' + k.id + '"' + (st.kelas_id === k.id ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select><div class="inp-ikon" style="width:min(240px,100%)">' + ik('cari', 's') + '<input class="inp cari" data-cari placeholder="Cari tugas…" value="' + esc(st.q || '') + '"></div></div></div>' +
      UI.tabel({ kolom: [{ l: 'Judul', utama: true, isi: function (t) { return '<a href="#/a/tugas/' + encodeURIComponent(t.id) + '" class="tebal" style="color:var(--teks)">' + esc(t.judul) + '</a><div class="kecil redup">' + esc(t.mapel || '-') + (peran() === 'super_admin' ? ' · ' + esc(t.guru) : '') + '</div>'; } },
        { l: 'Kelas', isi: function (t) { return esc(t.kelas); } }, { l: 'Tenggat', isi: function (t) { return '<span class="' + (t.lewat ? 'redup' : '') + '">' + F.tglJam(t.tenggat) + '</span>'; } },
        { l: 'Terkumpul', isi: function (t) { return '<div style="min-width:110px"><div class="kecil"><b>' + t.terkumpul + '</b>/' + t.total + '</div><div class="progres"><i style="width:' + Math.round(t.terkumpul / Math.max(1, t.total) * 100) + '%"></i></div></div>'; } },
        { l: 'Perlu dinilai', kelas: 'angka', isi: function (t) { return t.perlu_dinilai ? '<span class="lencana">' + t.perlu_dinilai + '</span>' : '<span class="redup">0</span>'; } },
        { l: 'Status', isi: function (t) { return UI.pil(t.status === 'terbit' ? (t.lewat ? 'Selesai' : 'Terbit') : t.status); } }],
        baris: x.items, atribut: function (t) { return 'class="klik" onclick="location.hash=\'#/a/tugas/' + encodeURIComponent(t.id) + '\'"'; }, kosong: UI.kosong('Belum ada tugas', 'Buat tugas pertama untuk kelas Anda.', '<button class="btn utama" data-aksi="baru">' + ik('tambah', 's') + 'Buat Tugas</button>', 'tugas') }) + UI.kakiTabel(x, 'tugas') + '</section>';
  }
  function daftarTugasSiswa(ctx, x) {
    var st = ctx.st, anak = (E.Sesi.boot && E.Sesi.boot.anak) || [];
    return (peran() === 'orang_tua' && anak.length > 1 ? '<div class="chips">' + anak.map(function (a) { return '<button class="chip ' + ((st.anak || anak[0].id) === a.id ? 'aktif' : '') + '" data-aksi="anak" data-id="' + a.id + '">' + esc(a.nama) + '</button>'; }).join('') + '</div>' : '') +
      '<section class="kartu"><div class="chips" style="margin-bottom:16px">' + [['', 'Semua'], ['belum', 'Belum dikumpulkan'], ['terkumpul', 'Terkumpul'], ['dinilai', 'Dinilai'], ['lewat', 'Lewat tenggat']].map(function (c) { return '<button class="chip ' + ((st.status || '') === c[0] ? 'aktif' : '') + '" data-aksi="status" data-v="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      (x.items.length ? '<div class="grid g2" style="gap:12px">' + x.items.map(function (t) {
        return '<a class="tugas-kartu" style="box-shadow:none;border-color:var(--garis)" href="#/a/tugas/' + encodeURIComponent(t.id) + '"><div class="baris antara">' + UI.pil(t.status_saya) + (t.status_saya === 'belum' ? '<span class="pil ' + (t.lewat ? 'bad' : 'warn') + '">' + esc(F.sisa(t.tenggat)) + '</span>' : t.nilai !== '' ? '<b style="font-size:18px;color:var(--c1-gelap)">' + t.nilai + '<span class="kecil redup">/' + (t.nilai_maks || 100) + '</span></b>' : '') + '</div>' +
          '<h3>' + esc(t.judul) + '</h3><span class="kecil redup">' + esc(t.mapel || '-') + ' · ' + esc(t.guru) + ' · tenggat ' + F.tglJam(t.tenggat) + '</span></a>'; }).join('') + '</div>' + UI.kakiTabel(x, 'tugas') : UI.kosong('Tidak ada tugas', st.status ? 'Coba filter lain.' : '', '', 'tugas')) + '</section>';
  }
  E.Hal.tugas.aksi.anak = function (el, ctx) { ctx.atur({ anak: el.getAttribute('data-id') }); };
  function infoTugas(t, ubah) {
    return '<section class="kartu"><a href="#/a/tugas" class="tebal kecil">' + ik('kiri', 's') + ' Semua tugas</a><div class="baris antara bungkus atas" style="margin-top:8px"><div><div class="baris bungkus"><span class="pil pink">' + esc(t.mapel || 'Umum') + '</span><span class="pil net">' + esc(t.kelas) + '</span>' + (t.status === 'draf' ? UI.pil('draf') : '') + '</div><h1 style="margin-top:8px">' + esc(t.judul) + '</h1><p class="redup" style="margin-top:4px">' + esc(t.guru) + ' · tenggat <b style="color:var(--teks)">' + F.hariTgl(t.tenggat) + ', ' + String(t.tenggat).slice(11, 16) + '</b> · nilai maks ' + t.nilai_maks + (String(t.izinkan_terlambat) === 'ya' ? ' · terlambat diterima' : '') + '</p></div>' +
      (ubah ? '<div class="baris"><button class="btn garis kecil" data-aksi="ubahTugas">' + ik('edit', 's') + 'Ubah</button><button class="btn ikon kecil bahaya-garis" data-aksi="hapusTugas" title="Hapus">' + ik('hapus', 's') + '</button></div>' : '<span class="pil ' + (t.lewat ? 'bad' : 'warn') + '">' + esc(F.sisa(t.tenggat)) + '</span>') + '</div>' +
      (t.deskripsi ? '<div class="pemisah"></div><p class="pre" style="line-height:1.65">' + esc(t.deskripsi) + '</p>' : '') + (t.lampiran_id ? '<a class="baris panel" style="margin-top:14px;color:var(--teks)" target="_blank" rel="noopener" href="' + E.urlBerkas(t.lampiran_id) + '"><span class="ikon-kotak">' + ik('file') + '</span><b class="potong">' + esc(t.lampiran_nama) + '</b>' + ik('unduh', 's') + '</a>' : '') + '</section>';
  }
  function detailTugas(ctx, t) {
    var ubah = ['super_admin', 'guru'].indexOf(peran()) > -1;
    if (ubah) {
      var kumpul = t.siswa.filter(function (s) { return s.status !== 'belum'; }).length, dinilai = t.siswa.filter(function (s) { return s.status === 'dinilai'; }).length;
      return infoTugas(t, true) + '<section class="grid g4 dua-hp">' + UI.stat('g1', 'Terkumpul', kumpul + '/' + t.siswa.length, Math.round(kumpul / Math.max(1, t.siswa.length) * 100) + '% siswa', G.hiasBatang()) + UI.stat('g2', 'Dinilai', dinilai, 'dari ' + kumpul + ' jawaban', G.hiasGaris()) +
        UI.stat('g3', 'Terlambat', t.siswa.filter(function (s) { return s.status === 'terlambat'; }).length, 'Melewati tenggat', G.hiasZigzag()) + UI.stat('g4', 'Rata-rata', (function () { var n = t.siswa.filter(function (s) { return s.nilai !== ''; }); return n.length ? (n.reduce(function (a, s) { return a + Number(s.nilai); }, 0) / n.length).toFixed(1).replace('.', ',') : '-'; })(), 'Nilai yang sudah masuk', G.hiasBatang()) + '</section>' +
        '<section class="kartu"><div class="kartu-kepala"><div><h2>Penilaian</h2><p>Isi nilai 0–' + t.nilai_maks + ' dan catatan, lalu simpan sekaligus.</p></div><button class="btn garis kecil" data-aksi="isiSemua">' + ik('centangDaftar', 's') + 'Isi cepat</button></div><form id="fNilai" onsubmit="return false">' +
        UI.tabel({ kolom: [{ l: 'Siswa', utama: true, isi: function (s) { return '<b>' + esc(s.nama) + '</b><div class="kecil redup">' + esc(s.nomor_induk || '') + '</div>'; } }, { l: 'Status', isi: function (s) { return UI.pil(s.status) + (s.waktu_kumpul ? '<div class="kecil redup">' + F.tglJam(s.waktu_kumpul) + '</div>' : ''); } },
          { l: 'Jawaban', isi: function (s) { return (s.file_id ? '<a target="_blank" rel="noopener" href="' + E.urlBerkas(s.file_id) + '" class="baris tebal">' + ik('file', 's') + '<span class="potong" style="max-width:160px">' + esc(s.nama_file) + '</span></a>' : '') + (s.teks ? '<div class="kecil dua-baris" style="max-width:240px">' + esc(s.teks) + '</div>' : (!s.file_id ? '<span class="redup">-</span>' : '')); } },
          { l: 'Nilai', isi: function (s) { return '<input class="inp" name="nilai" type="number" min="0" max="' + t.nilai_maks + '" inputmode="decimal" style="width:84px;height:38px" value="' + esc(s.nilai) + '">'; } },
          { l: 'Catatan', isi: function (s) { return '<input class="inp" name="catatan" style="min-width:160px;height:38px" placeholder="Catatan untuk siswa" value="' + esc(s.catatan) + '">'; } }],
          baris: t.siswa, atribut: function (s) { return 'data-s="' + s.siswa_id + '" data-st="' + s.status + '"'; }, kosong: UI.kosong('Belum ada siswa di kelas ini', '', '', 'siswa') }) +
        '</form><div id="barSimpan" hidden style="position:sticky;bottom:calc(var(--bn) + 12px);margin-top:14px"><div class="baris antara kartu rapat" style="box-shadow:var(--bayang2)"><span class="tebal">Ada perubahan nilai</span><button class="btn utama" data-aksi="simpanNilai">' + ik('cek', 's') + 'Simpan Nilai</button></div></div></section>';
    }
    var s = t.saya;
    var kotak = s ? '<section class="kartu"><div class="kartu-kepala"><h2>' + (peran() === 'orang_tua' ? 'Pengumpulan anak' : 'Jawaban Anda') + '</h2>' + UI.pil(s.status) + '</div><div class="tumpuk rapat"><div class="kecil redup">Dikumpulkan ' + F.tglJam(s.waktu_kumpul) + '</div>' +
      (s.file_id ? '<a class="baris panel" style="color:var(--teks)" target="_blank" rel="noopener" href="' + E.urlBerkas(s.file_id) + '"><span class="ikon-kotak">' + ik('file') + '</span><b class="potong">' + esc(s.nama_file) + '</b></a>' : '') + (s.teks ? '<p class="pre panel">' + esc(s.teks) + '</p>' : '') +
      (s.status === 'dinilai' ? '<div class="sapa" style="margin-top:8px"><small>Nilai</small><h2 style="font-size:34px">' + s.nilai + ' <span style="font-size:16px;opacity:.85">/ ' + t.nilai_maks + '</span></h2>' + (s.catatan ? '<p>"' + esc(s.catatan) + '"</p>' : '') + '</div>' : '') + '</div></section>'
      : (peran() === 'orang_tua' ? '<section class="kartu">' + UI.kosong('Belum dikumpulkan', t.lewat ? 'Tenggat sudah lewat.' : 'Ingatkan anak untuk mengumpulkan sebelum ' + F.tglJam(t.tenggat) + '.', '', 'tugas') + '</section>' : '');
    var form = t.boleh_kumpul ? '<section class="kartu"><div class="kartu-kepala"><h2>' + (s ? 'Kumpulkan ulang' : 'Kumpulkan Jawaban') + '</h2><span class="pil pink">' + esc(F.sisa(t.tenggat)) + '</span></div><div class="tumpuk">' +
      '<p class="redup">Unggah berkas PDF atau foto jawaban, atau tulis jawaban singkat.</p><label class="zona" for="jawabBerkas">' + ik('file', 'l') + '<b>Pilih berkas jawaban</b><span class="kecil redup" data-nama-berkas>Maks 10 MB · foto otomatis diperkecil</span></label><input type="file" id="jawabBerkas" hidden accept="image/*,.pdf,.doc,.docx,.ppt,.pptx">' +
      '<textarea class="inp" id="jawabTeks" rows="3" placeholder="Tulis jawaban (opsional)"></textarea><button class="btn utama besar penuh" data-aksi="kumpul">' + ik('kirim', 's') + 'Kumpulkan Tugas</button></div></section>' : '';
    return infoTugas(t, false) + '<div class="grid g-1-1">' + kotak + form + '</div>';
  }

  /* ============================== NILAI (siswa / orang tua) */
  E.daftar('nilai', { judul: 'Nilai', kerangka: 'tabel',
    muat: function (st) { return [['nilai.saya', st.anak ? { anak: st.anak } : {}]]; },
    render: function (ctx, d) {
      var x = d[0], anak = (E.Sesi.boot && E.Sesi.boot.anak) || [];
      return (peran() === 'orang_tua' && anak.length > 1 ? '<div class="chips">' + anak.map(function (a) { return '<button class="chip ' + (x.siswa.id === a.id ? 'aktif' : '') + '" data-aksi="anak" data-id="' + a.id + '">' + esc(a.nama) + '</button>'; }).join('') + '</div>' : '') +
        '<section class="grid g-1-1"><div class="sapa" style="align-content:center"><small>' + esc(x.siswa.nama) + '</small><h2 style="font-size:44px">' + (x.rata === null ? '-' : String(x.rata).replace('.', ',')) + '</h2><p>Nilai rata-rata dari ' + x.riwayat.length + ' tugas yang sudah dinilai</p></div>' +
        '<div class="kartu"><div class="kartu-kepala"><h2>Per mata pelajaran</h2></div>' + (x.mapel.length ? G.barH(x.mapel.map(function (m) { return { label: m.mapel, nilai: m.rata }; }), '', 100) : UI.kosong('Belum ada nilai', '', '', 'bintang')) + '</div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Riwayat nilai</h2><button class="btn garis kecil" data-aksi="unduh">' + ik('unduh', 's') + 'Unduh CSV</button></div>' +
        UI.tabel({ kolom: [{ l: 'Tugas', utama: true, isi: function (n) { return '<a href="#/a/tugas/' + encodeURIComponent(n.tugas_id) + '" class="tebal" style="color:var(--teks)">' + esc(n.judul) + '</a>'; } }, { l: 'Mapel', isi: function (n) { return esc(n.mapel); } }, { l: 'Nilai', kelas: 'angka', isi: function (n) { return '<b>' + n.nilai + '</b><span class="redup">/' + n.nilai_maks + '</span>'; } }, { l: 'Catatan guru', isi: function (n) { return esc(n.catatan || '-'); } }, { l: 'Dinilai', isi: function (n) { return F.tgl(n.dinilai_pada); } }],
          baris: x.riwayat, kosong: UI.kosong('Belum ada nilai', '', '', 'bintang') }) + '</section>';
    },
    aksi: { anak: function (el, ctx) { ctx.atur({ anak: el.getAttribute('data-id') }); }, unduh: function (el, ctx) { var x = ctx.data[0]; E.Berkas.csv('nilai-' + x.siswa.nama + '.csv', ['Tugas', 'Mapel', 'Nilai', 'Nilai maks', 'Catatan', 'Dinilai'], x.riwayat.map(function (n) { return [n.judul, n.mapel, n.nilai, n.nilai_maks, n.catatan, n.dinilai_pada]; })); } }
  });

  /* ============================== PRESENSI
   * Harian dicatat wali kelas; per jam dicatat guru yang mengampu mapel. Admin dapat mencatat keduanya. */
  var STATUS_PRES = { H: ['Hadir', 'ok'], I: ['Izin', 'info'], S: ['Sakit', 'warn'], A: ['Alpa', 'bad'] };
  function presensiQ(st, kelasId) { return { kelas_id: kelasId, tanggal: st.pTgl || F.hariIni(), mode: st.pMode || 'harian', sesi: st.pSesi || 1, mapel: st.pMapel || '' }; }
  function pilStatus(kode) { return '<span class="pil ' + STATUS_PRES[kode][1] + '">' + STATUS_PRES[kode][0] + '</span>'; }
  function panelPresensi(ctx, x, p) {
    if (!p) return UI.kosong('Memuat presensi…', '', '', 'cek');
    var setelan = p.mode_setelan, mode = p.mode === 'jam' ? 'jam' : 'harian';
    var kunci = [p.tanggal, p.mode, p.sesi, p.mapel].join('|');
    if (ctx.st.pKunci !== kunci) { ctx.st.pKunci = kunci; ctx.st.pDraf = {}; }
    var draf = ctx.st.pDraf || {};
    var statusOf = function (s) { return draf[s.id] !== undefined ? draf[s.id] : s.status; };
    var hitung = { H: 0, I: 0, S: 0, A: 0, belum: 0 };
    p.siswa.forEach(function (s) { var v = statusOf(s); if (STATUS_PRES[v]) hitung[v]++; else hitung.belum++; });
    var pilihMode = setelan === 'keduanya' ? [['harian', 'Harian (wali kelas)'], ['jam', 'Per jam (guru mapel)']] : setelan === 'harian' ? [['harian', 'Harian (wali kelas)']] : [['jam', 'Per jam (guru mapel)']];
    var kontrol = '<div class="baris bungkus antara" style="margin-bottom:14px"><div class="baris bungkus">' +
      '<div class="isian"><span class="label kecil">Tanggal</span><input type="date" class="inp" data-ubah="pTgl" max="' + F.hariIni() + '" value="' + esc(p.tanggal) + '"></div>' +
      (pilihMode.length > 1 ? '<div class="chips">' + pilihMode.map(function (m) { return '<button class="chip ' + (m[0] === mode ? 'aktif' : '') + '" data-aksi="pMode" data-m="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' : '') +
      (mode === 'jam' && p.mode_aktif ? '<div class="isian"><span class="label kecil">Jam ke</span><select class="inp" data-ubah="pSesi">' + Array.apply(null, Array(p.jam_maks)).map(function (_, i) { return '<option value="' + (i + 1) + '"' + (Number(String(p.sesi).slice(4)) === i + 1 ? ' selected' : '') + '>Jam ' + (i + 1) + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><span class="label kecil">Mata pelajaran</span><select class="inp" data-ubah="pMapel">' + p.opsi_mapel.map(function (m) { return '<option' + (m === p.mapel ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></div>' : '') +
      '</div></div>';
    if (!p.mode_aktif) return kontrol + '<div class="catatan info">' + ik('info') + '<span>Pola presensi ini dinonaktifkan di Pengaturan → Akun &amp; Akses. Pilih pola lain yang tersedia.</span></div>';
    var info = !p.boleh_catat ? '<div class="catatan info">' + ik('info') + '<span>' + (mode === 'harian' ? 'Presensi harian dicatat oleh wali kelas. Anda hanya dapat melihatnya.' : 'Anda tidak mengampu mata pelajaran ini di kelas ini, jadi hanya dapat melihatnya.') + '</span></div>' : '';
    var ringkas = '<div class="chips" style="margin-bottom:12px">' + ['H', 'I', 'S', 'A'].map(function (k) { return '<span class="pil ' + STATUS_PRES[k][1] + '">' + STATUS_PRES[k][0] + ' ' + hitung[k] + '</span>'; }).join('') + '<span class="pil net">Belum ditandai ' + hitung.belum + '</span></div>';
    var dis = p.boleh_catat ? '' : ' disabled';
    var tabel = UI.tabel({ kolom: [
      { l: 'Nama siswa', utama: true, isi: function (s, i) { return '<div class="baris"><span class="redup kecil" style="width:22px">' + (i + 1) + '</span><span class="avatar kecil">' + esc(F.inisial(s.nama)) + '</span><b>' + esc(s.nama) + '</b></div>'; } },
      { l: 'NIS', isi: function (s) { return '<span class="mono">' + esc(s.nomor_induk || '-') + '</span>'; } },
      { l: 'Kehadiran', kelas: 'aksi', isi: function (s) { var cur = statusOf(s); return '<div class="baris" style="gap:4px;flex-wrap:wrap">' + ['H', 'I', 'S', 'A'].map(function (k) { return '<button class="btn kecil ' + (cur === k ? 'utama' : 'garis') + '" data-aksi="pStatus" data-siswa="' + s.id + '" data-s="' + k + '"' + dis + '>' + k + '</button>'; }).join('') + '</div>'; } }],
      baris: p.siswa, kosong: UI.kosong('Belum ada siswa di kelas ini', '', '', 'siswa') });
    var bawah = '<div class="baris antara bungkus" style="margin-top:14px"><span class="kecil redup">' + (p.sudah ? 'Sudah ada catatan untuk sesi ini; menyimpan akan memperbarui.' : 'Belum ada catatan untuk sesi ini.') + ' · H Hadir · I Izin · S Sakit · A Alpa</span>' +
      '<div class="baris"><button class="btn garis kecil" data-aksi="pSemua"' + dis + '>Tandai semua hadir</button><button class="btn utama" data-aksi="pSimpan"' + dis + '>' + ik('cek', 's') + 'Simpan presensi</button></div></div>';
    return kontrol + info + ringkas + tabel + bawah;
  }
  E.daftar('presensi', { judul: 'Presensi', kerangka: 'tabel',
    muat: function (st) { return [['presensi.saya', st.anak ? { anak: st.anak } : {}]]; },
    render: function (ctx, d) {
      var x = d[0], anak = (E.Sesi.boot && E.Sesi.boot.anak) || [];
      var pers = function (v) { return v === null ? '–' : String(v).replace('.', ',') + '%'; };
      var rincian = function (r) { return r.total ? r.total + ' tercatat · Hadir ' + r.H + ' · Izin ' + r.I + ' · Sakit ' + r.S + ' · Alpa ' + r.A : 'Belum ada catatan'; };
      var kartu = function (judul, r) { return '<div class="panel"><div class="kecil redup">' + judul + '</div><div class="angka-besar" style="font-size:30px">' + pers(r.persen) + '</div><div class="kecil redup">' + rincian(r) + '</div></div>'; };
      return (peran() === 'orang_tua' && anak.length > 1 ? '<div class="chips">' + anak.map(function (a) { return '<button class="chip ' + (x.siswa.id === a.id ? 'aktif' : '') + '" data-aksi="anak" data-id="' + a.id + '">' + esc(a.nama) + '</button>'; }).join('') + '</div>' : '') +
        '<section class="grid g-1-1">' + kartu('Kehadiran harian (wali kelas)', x.harian) + kartu('Kehadiran per jam pelajaran', x.jam) + '</section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Riwayat ' + esc(x.siswa.nama) + '</h2><span class="kecil redup">40 hari ajar terakhir</span></div>' +
        UI.tabel({ kolom: [
          { l: 'Tanggal', utama: true, isi: function (r) { return F.tgl(r.tanggal); } },
          { l: 'Harian', isi: function (r) { return r.harian ? pilStatus(r.harian) : '<span class="redup">–</span>'; } },
          { l: 'Per jam pelajaran', isi: function (r) { return r.jam.length ? '<div style="display:grid;gap:6px;min-width:200px">' + r.jam.map(function (j) { return '<div class="baris antara" style="gap:10px;flex-wrap:nowrap"><span class="kecil">Jam ' + j.jam + ' · ' + esc(j.mapel) + '</span>' + pilStatus(j.status) + '</div>'; }).join('') + '</div>' : '<span class="redup">–</span>'; } }],
          baris: x.riwayat, kosong: UI.kosong('Belum ada catatan presensi', 'Presensi muncul setelah guru mencatatnya.', '', 'cek') }) + '</section>';
    },
    aksi: { anak: function (el, ctx) { ctx.atur({ anak: el.getAttribute('data-id') }); } }
  });

  /* ============================== KALENDER */
  function bulanIni() { return F.hariIni().slice(0, 7); }
  function geserBulan(ym, n) { var d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  E.daftar('kalender', { judul: 'Kalender Akademik', kerangka: 'tabel',
    muat: function (st) { return [['kalender.list', { bulan: st.bulan || bulanIni() }]]; },
    render: function (ctx, d) {
      var x = d[0], ym = x.bulan, awal = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1), mulai = (awal.getDay() + 6) % 7, jmlHari = new Date(awal.getFullYear(), awal.getMonth() + 1, 0).getDate(), hari = F.hariIni();
      var pilih = ctx.st.tgl && ctx.st.tgl.slice(0, 7) === ym ? ctx.st.tgl : (hari.slice(0, 7) === ym ? hari : ym + '-01');
      var acaraHari = function (tgl) { return x.acara.filter(function (a) { var m = String(a.mulai).slice(0, 10), s = String(a.selesai || a.mulai).slice(0, 10); return tgl >= m && tgl <= s; }); };
      var sel = '';
      for (var i = 0; i < mulai; i++) sel += '<div class="sel luar"></div>';
      for (var t = 1; t <= jmlHari; t++) {
        var tgl = ym + '-' + ('0' + t).slice(-2), ac = acaraHari(tgl);
        sel += '<div class="sel' + (tgl === hari ? ' hari-ini' : '') + (tgl === pilih ? ' dipilih' : '') + '" data-aksi="tgl" data-t="' + tgl + '"><span class="tgl">' + t + '</span>' + ac.slice(0, 2).map(function (a) { return '<span class="lbl-acara j-' + esc(a.jenis) + '">' + esc(a.judul) + '</span>'; }).join('') + (ac.length ? '<span class="titik hanya-hp">' + ac.slice(0, 4).map(function (a) { return '<i class="j-' + esc(a.jenis) + '"></i>'; }).join('') + '</span>' : '') + (ac.length > 2 ? '<span class="kecil redup sembunyi-hp">+' + (ac.length - 2) + '</span>' : '') + '</div>';
      }
      var daftar = acaraHari(pilih);
      return '<section class="grid g-2-1"><div class="kartu"><div class="kartu-kepala"><div class="baris"><button class="btn-bulat" data-aksi="geser" data-n="-1" aria-label="Bulan sebelumnya">' + ik('kiri', 's') + '</button><h2 style="min-width:150px;text-align:center">' + F.bulan(ym) + '</h2><button class="btn-bulat" data-aksi="geser" data-n="1" aria-label="Bulan berikutnya">' + ik('kanan', 's') + '</button></div>' +
        '<div class="baris">' + (ym !== bulanIni() ? '<button class="btn garis kecil" data-aksi="kini">Hari ini</button>' : '') + (x.boleh_ubah ? '<button class="btn utama kecil" data-aksi="tambah">' + ik('tambah', 's') + 'Agenda</button>' : '') + '</div></div>' +
        '<div class="legenda" style="margin-bottom:12px">' + [['tugas', 'Tenggat tugas'], ['ujian', 'Ujian'], ['kegiatan', 'Kegiatan'], ['rapat', 'Rapat'], ['libur', 'Libur']].map(function (j) { return '<span><i class="j-' + j[0] + '"></i>' + j[1] + '</span>'; }).join('') + '</div>' +
        '<div class="kal">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (h) { return '<div class="hari-nama">' + h + '</div>'; }).join('') + sel + '</div></div>' +
        '<div class="kartu"><div class="kartu-kepala"><div><h2>' + F.hariTgl(pilih) + '</h2><p>' + daftar.length + ' agenda</p></div></div>' + (daftar.length ? '<div class="tumpuk rapat">' + daftar.map(function (a) {
          return '<div class="panel baris atas"><span class="ikon-bulat j-' + esc(a.jenis) + '" style="width:36px;height:36px">' + ik(a.jenis === 'tugas' ? 'tugas' : 'kalender', 's') + '</span><div style="flex:1;min-width:0">' + (a.sumber === 'tugas' ? '<a href="#/a/tugas/' + encodeURIComponent(a.id) + '" class="tebal" style="color:var(--teks)">' + esc(a.judul) + '</a>' : '<b>' + esc(a.judul) + '</b>') +
            '<div class="kecil redup">' + (String(a.mulai).length > 10 ? String(a.mulai).slice(11, 16) : 'Sepanjang hari') + (a.kelas ? ' · ' + esc(a.kelas) : '') + (a.keterangan ? ' · ' + esc(a.keterangan) : '') + '</div></div>' +
            (x.boleh_ubah && a.sumber === 'kalender' ? '<button class="btn ikon kecil hantu" data-aksi="ubah" data-id="' + a.id + '">' + ik('edit', 's') + '</button>' : '') + '</div>'; }).join('') + '</div>' : UI.kosong('Tidak ada agenda', '', '', 'kalender')) + '</div></section>';
    },
    aksi: {
      geser: function (el, ctx) { ctx.atur({ bulan: geserBulan(ctx.data[0].bulan, +el.getAttribute('data-n')), tgl: '' }, false); },
      kini: function (el, ctx) { ctx.atur({ bulan: bulanIni(), tgl: '' }, false); },
      tgl: function (el, ctx) { ctx.st.tgl = el.getAttribute('data-t'); E.Router.tampilkan({ diam: true, tetapGulir: true }); },
      tambah: function (el, ctx) { formAgenda(ctx, null); },
      ubah: function (el, ctx) { formAgenda(ctx, ctx.data[0].acara.find(function (a) { return a.id === el.getAttribute('data-id'); })); }
    }
  });
  function formAgenda(ctx, a) {
    var x = ctx.data[0], guru = peran() === 'guru', tgl = ctx.st.tgl || F.hariIni();
    E.Q('kelas.list', {}).then(function (kelas) {
      E.Form.dialog({ judul: a ? 'Ubah agenda' : 'Tambah agenda', diamPesan: true,
        nilai: a ? { judul: a.judul, jenis: a.jenis, mulai: String(a.mulai).replace(' ', 'T').slice(0, 16), selesai: String(a.selesai || a.mulai).replace(' ', 'T').slice(0, 16), kelas_id: a.kelas_id, keterangan: a.keterangan } : { mulai: tgl + 'T07:30', selesai: tgl + 'T12:00', jenis: 'kegiatan' },
        isian: [{ nama: 'judul', label: 'Judul', wajib: true, penuh: true }, { nama: 'jenis', label: 'Jenis', jenis: 'pilih', pilihan: [['kegiatan', 'Kegiatan'], ['ujian', 'Ujian'], ['rapat', 'Rapat'], ['libur', 'Libur']] },
          { nama: 'kelas_id', label: 'Untuk kelas', jenis: 'pilih', kosong: guru ? undefined : 'Semua kelas', pilihan: kelas.map(function (k) { return [k.id, k.nama]; }) },
          { nama: 'mulai', label: 'Mulai', jenis: 'datetime-local', wajib: true }, { nama: 'selesai', label: 'Selesai', jenis: 'datetime-local' }, { nama: 'keterangan', label: 'Keterangan', penuh: true },
          a ? { nama: 'hapus', jenis: 'html', penuh: true, html: '<button type="button" class="btn bahaya-garis kecil" id="hapusAgenda">' + ik('hapus', 's') + 'Hapus agenda</button>' } : { nama: 'x', jenis: 'html', html: '' }],
        siap: function (dlg) { var h = $('#hapusAgenda', dlg.el); if (h) h.onclick = function () { dlg.tutup(); E.simpanLalu('kalender.hapus', { id: a.id }).catch(function (e) { E.toast(e.message, 'bad'); }); }; },
        simpan: function (d) { if (a) d.id = a.id; return E.simpanLalu('kalender.simpan', d); } });
    });
  }
})(window);
