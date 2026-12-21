/* hal-keuangan.js — Tagihan SPP & biaya sekolah: terbitkan (banyak bulan sekali klik), verifikasi bukti (1 bukti banyak tagihan),
 * potongan/beasiswa, tagihan saya (siswa/orang tua), kwitansi PDF ber-QR yang dibuat di browser. */
(function (W) {
  'use strict';
  var E = W.EP, esc = E.esc, F = E.F, $ = E.$, $$ = E.$$, ik = W.ik, UI = E.UI;
  function peran() { return E.Sesi.me ? E.Sesi.me.peran : ''; }
  function kelola() { return ['super_admin', 'bendahara'].indexOf(peran()) > -1; }

  E.daftar('keuangan', { judul: function () { return kelola() ? 'Keuangan' : 'Tagihan'; }, kerangka: 'tabel',
    muat: function (st) {
      if (!kelola()) return [['tagihan.saya', st.anak ? { anak: st.anak } : {}]];
      var tab = st.tab || 'tagihan';
      if (tab === 'verifikasi') return [['tagihan.antrean', {}]];
      if (tab === 'potongan') return [['potongan.list', {}]];
      return [['tagihan.list', { status: st.status || '', kelas_id: st.kelas_id || '', periode: st.periode || '', q: st.q || '', hal: st.hal || 1 }], ['kelas.list', {}]];
    },
    render: function (ctx, d) { return kelola() ? halKelola(ctx, d) : halSaya(ctx, d[0]); },
    ubah: { kelas: function (el, ctx) { ctx.atur({ kelas_id: el.value }); }, periode: function (el, ctx) { ctx.atur({ periode: el.value }); },
      pilihSemua: function (el, ctx) { $$('[data-pilih]', ctx.el).forEach(function (c) { c.checked = el.checked; }); perbaruiPilihan(ctx); }, pilih: function (el, ctx) { perbaruiPilihan(ctx); } },
    aksi: {
      tab: function (el, ctx) { ctx.atur({ tab: el.getAttribute('data-t') }, false); },
      status: function (el, ctx) { ctx.atur({ status: el.getAttribute('data-v') }); },
      terbitkan: function () { wizardTerbit(); },
      unduh: function (el, ctx) { var x = ctx.data[0]; E.T('tagihan.list', { status: ctx.st.status || '', kelas_id: ctx.st.kelas_id || '', periode: ctx.st.periode || '', q: ctx.st.q || '', per: 200 }).then(function (r) { E.Berkas.csv('tagihan.csv', ['Siswa', 'NIS', 'Kelas', 'Tagihan', 'Jatuh tempo', 'Nominal awal', 'Potongan', 'Jumlah', 'Status', 'Lunas'], r.items.map(function (t) { return [t.siswa, t.nomor_induk, t.kelas, t.nama, t.jatuh_tempo, t.jumlah_asal, t.potongan, t.jumlah, t.status, t.lunas_pada]; })); }); },
      nominal: function (el, ctx) {
        var t = ctx.data[0].items.find(function (x) { return x.id === el.getAttribute('data-id'); });
        E.Form.dialog({ judul: 'Ubah nominal — ' + t.siswa, nilai: { jumlah: t.jumlah }, diamPesan: true, pengantar: '<p class="redup">' + esc(t.nama) + ' · nominal awal ' + F.rp(t.jumlah_asal) + '</p>',
          isian: [{ nama: 'jumlah', label: 'Nominal baru (Rp)', jenis: 'number', wajib: true, min: 0 }, { nama: 'alasan', label: 'Alasan perubahan', wajib: true, penuh: true, contoh: 'Keringanan khusus / koreksi' }],
          simpan: function (d) { d.id = t.id; return E.simpanLalu('tagihan.ubahNominal', d); } });
      },
      tunai: function (el, ctx) {
        var t = ctx.data[0].items.find(function (x) { return x.id === el.getAttribute('data-id'); });
        E.konfirmasi({ judul: 'Catat pembayaran tunai?', html: '<b>' + esc(t.siswa) + '</b> — ' + esc(t.nama) + '<br>' + F.rp(t.jumlah) + '. Kwitansi langsung terbit.', tombol: 'Catat lunas' }).then(function (y) {
          if (y) E.simpanLalu('tagihan.kirimBukti', { tagihan_ids: [t.id], metode: 'Tunai' }).then(function (r) { if (r.grup) lihatKwitansi(r.grup); }).catch(function (e) { E.toast(e.message, 'bad'); });
        });
      },
      batal: function (el, ctx) {
        var ids = el.getAttribute('data-id') ? [el.getAttribute('data-id')] : $$('[data-pilih]:checked', ctx.el).map(function (c) { return c.value; });
        if (!ids.length) return;
        E.konfirmasi({ judul: 'Batalkan ' + ids.length + ' tagihan?', pesan: 'Hanya tagihan yang belum dibayar dan belum ada bukti yang bisa dibatalkan.', bahaya: true, tombol: 'Batalkan' }).then(function (y) { if (y) E.simpanLalu('tagihan.batal', { ids: ids }).catch(function (e) { E.toast(e.message, 'bad'); }); });
      },
      verif: function (el, ctx) {
        var g = ctx.data[0].find(function (x) { return x.grup === el.getAttribute('data-g'); }), terima = el.getAttribute('data-v') === 'ya';
        if (terima) { el.classList.add('memuat'); E.simpanLalu('tagihan.verifikasi', { grup: g.grup, terima: true }).then(function () { }, function (e) { el.classList.remove('memuat'); E.toast(e.message, 'bad'); }); return; }
        E.Form.dialog({ judul: 'Tolak bukti pembayaran', tombol: 'Tolak', isian: [{ nama: 'catatan', label: 'Alasan penolakan (dikirim ke siswa/orang tua)', wajib: true, penuh: true, jenis: 'teks-panjang', baris: 3, contoh: 'Nominal tidak sesuai / bukti tidak terbaca' }],
          simpan: function (d) { return E.simpanLalu('tagihan.verifikasi', { grup: g.grup, terima: false, catatan: d.catatan }); } });
      },
      potonganBaru: function () { formPotongan(null); },
      potonganUbah: function (el, ctx) { formPotongan(ctx.data[0].find(function (p) { return p.id === el.getAttribute('data-id'); })); },
      potonganHapus: function (el) { E.konfirmasi({ judul: 'Hapus potongan?', pesan: 'Tagihan yang sudah terbit tidak berubah.', bahaya: true, tombol: 'Hapus' }).then(function (y) { if (y) E.simpanLalu('potongan.hapus', { id: el.getAttribute('data-id') }).catch(function (e) { E.toast(e.message, 'bad'); }); }); },
      bayar: function (el, ctx) { formBayar(ctx); },
      kwitansi: function (el) { lihatKwitansi(el.getAttribute('data-g')); },
      anak: function (el, ctx) { ctx.atur({ anak: el.getAttribute('data-id') }); }
    }
  });
  function perbaruiPilihan(ctx) { var n = $$('[data-pilih]:checked', ctx.el).length, b = $('#bilahPilih', ctx.el); if (b) { b.hidden = !n; $('#jmlPilih', ctx.el).textContent = n; } }

  function halKelola(ctx, d) {
    var tab = ctx.st.tab || 'tagihan', antre = (E.Sesi.boot && E.Sesi.boot.badge && E.Sesi.boot.badge.keuangan) || 0;
    var kepala = '<section class="kartu" style="padding-bottom:0"><div class="kartu-kepala"><div><h2>Keuangan Sekolah</h2><p>Tagihan SPP & biaya, verifikasi bukti, potongan/beasiswa</p></div><div class="baris"><button class="btn utama" data-aksi="terbitkan">' + ik('tambah', 's') + 'Terbitkan Tagihan</button></div></div>' +
      '<div class="tab" style="margin-bottom:0;border-bottom:0">' + [['tagihan', 'Tagihan', 'dompet'], ['verifikasi', 'Verifikasi bukti', 'cekBulat'], ['potongan', 'Potongan & beasiswa', 'bintang']].map(function (t) { return '<button class="' + (t[0] === tab ? 'aktif' : '') + '" data-aksi="tab" data-t="' + t[0] + '">' + ik(t[2], 's') + t[1] + (t[0] === 'verifikasi' && antre ? ' <span class="lencana">' + antre + '</span>' : '') + '</button>'; }).join('') + '</div></section>';
    if (tab === 'verifikasi') {
      var q = d[0];
      return kepala + (q.length ? '<section class="grid g2">' + q.map(function (g) {
        return '<div class="kartu tumpuk rapat"><div class="baris antara"><div><b style="font-size:16px">' + esc(g.siswa) + '</b><div class="kecil redup">' + esc(g.kelas) + ' · ' + F.tgl(g.tanggal) + ' · ' + esc(g.metode) + (g.no_ref ? ' · ref ' + esc(g.no_ref) : '') + '</div></div><b style="font-size:18px;color:var(--c1-gelap)">' + F.rp(g.total) + '</b></div>' +
          '<div class="panel tumpuk rapat">' + g.item.map(function (i) { return '<div class="baris antara kecil"><span>' + esc(i.nama) + '</span><b>' + F.rp(i.jumlah) + '</b></div>'; }).join('') + (g.total > g.item.reduce(function (s, i) { return s + i.jumlah; }, 0) ? '<div class="baris antara kecil"><span>Kelebihan bayar</span><b>' + F.rp(g.total - g.item.reduce(function (s, i) { return s + i.jumlah; }, 0)) + '</b></div>' : '') + '</div>' +
          (g.bukti_id ? '<a target="_blank" rel="noopener" href="' + E.urlBerkas(g.bukti_id) + '" style="display:block;border-radius:12px;overflow:hidden;height:180px">' + E.gambar(g.bukti_id, 700).replace('class="gbr ', 'style="height:100%" class="gbr ') + '</a>' : '<div class="catatan warn">' + ik('peringatan') + '<span>Tidak ada foto bukti.</span></div>') + (g.catatan ? '<p class="kecil">“' + esc(g.catatan) + '”</p>' : '') +
          '<div class="baris"><button class="btn bahaya-garis" style="flex:1" data-aksi="verif" data-g="' + g.grup + '" data-v="tidak">' + ik('x', 's') + 'Tolak</button><button class="btn sukses" style="flex:2" data-aksi="verif" data-g="' + g.grup + '" data-v="ya">' + ik('cek', 's') + 'Terima & terbitkan kwitansi</button></div></div>';
      }).join('') + '</section>' : '<section class="kartu">' + UI.kosong('Tidak ada bukti menunggu', 'Bukti transfer yang dikirim siswa/orang tua akan muncul di sini.', '', 'cekBulat') + '</section>');
    }
    if (tab === 'potongan') {
      return kepala + '<section class="kartu"><div class="kartu-kepala"><div><h2>Potongan & beasiswa</h2><p>Otomatis diterapkan saat tagihan baru diterbitkan</p></div><button class="btn utama kecil" data-aksi="potonganBaru">' + ik('tambah', 's') + 'Tambah</button></div>' +
        UI.tabel({ kolom: [{ l: 'Siswa', utama: true, isi: function (p) { return '<b>' + esc(p.siswa) + '</b>'; } }, { l: 'Potongan', isi: function (p) { return p.tipe === 'Gratis' ? '<span class="pil info">Gratis</span>' : p.tipe === 'Persen' ? p.nilai + '%' : F.rp(p.nilai); } },
          { l: 'Berlaku untuk', isi: function (p) { return esc(p.berlaku === 'Semua' ? 'Semua tagihan' : p.berlaku === 'Bulanan' ? 'SPP bulanan' : p.berlaku === 'Sekali' ? 'Tagihan sekali bayar' : p.berlaku.replace('KODE:', 'Kode ')); } },
          { l: 'Periode', isi: function (p) { return (p.mulai ? F.tgl(p.mulai) : 'Sejak awal') + ' – ' + (p.sampai ? F.tgl(p.sampai) : 'seterusnya'); } }, { l: 'Alasan', isi: function (p) { return esc(p.alasan); } }, { l: 'Status', isi: function (p) { return UI.pil(p.aktif === 'ya' ? 'aktif' : 'nonaktif'); } },
          { l: '', kelas: 'aksi', isi: function (p) { return '<button class="btn ikon kecil hantu" data-aksi="potonganUbah" data-id="' + p.id + '">' + ik('edit', 's') + '</button><button class="btn ikon kecil hantu" data-aksi="potonganHapus" data-id="' + p.id + '">' + ik('hapus', 's') + '</button>'; } }],
          baris: d[0], kosong: UI.kosong('Belum ada potongan', 'Tambahkan beasiswa atau keringanan untuk siswa tertentu.', '', 'bintang') }) + '</section>';
    }
    var x = d[0], kelas = d[1], st = ctx.st, r = x.ringkas;
    var periode = []; for (var i = -3; i <= 3; i++) { var dt = new Date(); dt.setDate(1); dt.setMonth(dt.getMonth() + i); periode.push(dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2)); }
    return kepala + '<section class="grid g4 dua-hp">' + UI.stat('g1', 'Total Tagihan', F.rp(r.total), 'Sesuai filter', '') + UI.stat('g2', 'Terbayar', F.rp(r.lunas), r.total ? Math.round(r.lunas / r.total * 100) + '% lunas' : '', '') +
      UI.stat('g3', 'Menunggu Verifikasi', F.rp(r.menunggu), x.antrean + ' bukti', '') + UI.stat('g4', 'Tunggakan', F.rp(r.belum), r.terlambat ? F.rp(r.terlambat) + ' lewat jatuh tempo' : 'Belum jatuh tempo', '') + '</section>' +
      '<section class="kartu"><div class="baris bungkus antara" style="margin-bottom:16px"><div class="chips">' + [['', 'Semua'], ['Belum Bayar', 'Belum bayar'], ['Terlambat', 'Terlambat'], ['Menunggu Verifikasi', 'Menunggu'], ['Lunas', 'Lunas'], ['Gratis', 'Gratis']].map(function (c) { return '<button class="chip ' + ((st.status || '') === c[0] ? 'aktif' : '') + '" data-aksi="status" data-v="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="baris bungkus"><select class="inp" style="width:auto;height:40px" data-ubah="kelas"><option value="">Semua kelas</option>' + kelas.map(function (k) { return '<option value="' + k.id + '"' + (st.kelas_id === k.id ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select>' +
      '<select class="inp" style="width:auto;height:40px" data-ubah="periode"><option value="">Semua periode</option>' + periode.map(function (p) { return '<option value="' + p + '"' + (st.periode === p ? ' selected' : '') + '>' + F.bulan(p) + '</option>'; }).join('') + '</select>' +
      '<div class="inp-ikon" style="width:min(220px,100%)">' + ik('cari', 's') + '<input class="inp cari" data-cari placeholder="Cari siswa / kode…" value="' + esc(st.q || '') + '"></div><button class="btn garis" data-aksi="unduh">' + ik('unduh', 's') + 'CSV</button></div></div>' +
      '<div id="bilahPilih" hidden class="catatan info" style="margin-bottom:12px;justify-content:space-between;align-items:center"><span><b id="jmlPilih">0</b> tagihan dipilih</span><button class="btn bahaya-garis kecil" data-aksi="batal">' + ik('hapus', 's') + 'Batalkan terpilih</button></div>' +
      UI.tabel({ kolom: [{ l: '', isi: function (t) { return ['Belum Bayar', 'Terlambat', 'Gratis'].indexOf(t.status) > -1 ? '<input type="checkbox" data-pilih data-ubah="pilih" value="' + t.id + '" aria-label="Pilih">' : ''; } },
        { l: 'Siswa', utama: true, isi: function (t) { return '<b>' + esc(t.siswa) + '</b><div class="kecil redup">' + esc(t.kelas) + (t.nomor_induk ? ' · ' + esc(t.nomor_induk) : '') + '</div>'; } },
        { l: 'Tagihan', isi: function (t) { return esc(t.nama) + (t.potongan ? '<div class="kecil" style="color:var(--ok)">Potongan ' + F.rp(t.potongan) + (t.alasan_potongan ? ' · ' + esc(t.alasan_potongan) : '') + '</div>' : ''); } },
        { l: 'Jatuh tempo', isi: function (t) { return F.tgl(t.jatuh_tempo); } }, { l: 'Jumlah', kelas: 'angka', isi: function (t) { return '<b>' + F.rp(t.jumlah) + '</b>'; } }, { l: 'Status', isi: function (t) { return UI.pil(t.status); } },
        { l: '', kelas: 'aksi', isi: function (t) { return ['Belum Bayar', 'Terlambat'].indexOf(t.status) > -1 ? '<button class="btn kecil garis" data-aksi="tunai" data-id="' + t.id + '" title="Catat bayar tunai">' + ik('dompet', 's') + 'Tunai</button> <button class="btn ikon kecil hantu" data-aksi="nominal" data-id="' + t.id + '" title="Ubah nominal">' + ik('edit', 's') + '</button><button class="btn ikon kecil hantu" data-aksi="batal" data-id="' + t.id + '" title="Batalkan">' + ik('x', 's') + '</button>' : ''; } }],
        baris: x.items, kosong: UI.kosong('Belum ada tagihan', 'Terbitkan SPP bulanan atau tagihan sekali bayar.', '<button class="btn utama" data-aksi="terbitkan">' + ik('tambah', 's') + 'Terbitkan Tagihan</button>', 'dompet') }) +
      UI.kakiTabel(x, 'tagihan') + '</section>';
  }

  function wizardTerbit() {
    var bulan = []; for (var i = -2; i <= 11; i++) { var dt = new Date(); dt.setDate(1); dt.setMonth(dt.getMonth() + i); bulan.push(dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2)); }
    var kini = F.hariIni().slice(0, 7);
    E.Q('kelas.list', {}).then(function (kelas) {
      var d = E.Dialog.buka({ judul: 'Terbitkan tagihan', ukuran: 'lebar',
        isi: '<div class="chips"><button class="chip aktif" data-j="Bulanan">' + ik('kalender', 's') + 'SPP / bulanan</button><button class="chip" data-j="Sekali">' + ik('dompet', 's') + 'Sekali bayar</button></div>' +
          '<div id="wzBulanan" class="isian"><span class="label">Pilih bulan (tetap 1 tagihan per bulan, siswa bebas mencicil)</span><div class="chips">' + bulan.map(function (b) { return '<button class="chip ' + (b === kini ? 'aktif' : '') + '" data-b="' + b + '">' + F.bulan(b) + '</button>'; }).join('') + '</div></div>' +
          '<form class="form-grid" id="wzForm">' + E.htmlIsian({ nama: 'nama', label: 'Nama tagihan', awal: 'SPP', wajib: true }, {}) + E.htmlIsian({ nama: 'jumlah', label: 'Nominal per siswa (Rp)', jenis: 'number', wajib: true, min: 0 }, {}) +
          '<div id="wzSekali" hidden class="penuh form-grid" style="grid-column:1/-1">' + E.htmlIsian({ nama: 'kode', label: 'Kode tagihan (unik)', contoh: 'UP-2026', bantu: 'Mencegah tagihan ganda untuk siswa yang sama.' }, {}) + E.htmlIsian({ nama: 'jatuh_tempo', label: 'Jatuh tempo', jenis: 'date' }, {}) + '</div>' +
          E.htmlIsian({ nama: 'kelas_id', label: 'Untuk siswa', jenis: 'pilih', kosong: 'Semua siswa aktif', pilihan: kelas.map(function (k) { return [k.id, k.nama]; }) }, {}) + E.htmlIsian({ nama: 'keterangan', label: 'Keterangan (opsional)' }, {}) + '</form><div id="wzPratinjau"></div>',
        kaki: '<button class="btn garis" data-tutup>Batal</button><button class="btn garis-pink" id="wzCek">' + ik('mata', 's') + 'Pratinjau</button><button class="btn utama" id="wzGo" disabled>' + ik('kirim', 's') + 'Terbitkan</button>' });
      var jenis = 'Bulanan';
      d.el.addEventListener('click', function (e) {
        var j = e.target.closest('[data-j]'), b = e.target.closest('[data-b]');
        if (j) { jenis = j.getAttribute('data-j'); $$('[data-j]', d.el).forEach(function (x) { x.classList.toggle('aktif', x === j); }); $('#wzBulanan', d.el).hidden = jenis !== 'Bulanan'; $('#wzSekali', d.el).hidden = jenis === 'Bulanan'; $('[name=nama]', d.el).value = jenis === 'Bulanan' ? 'SPP' : ''; batalPratinjau(); }
        if (b) { b.classList.toggle('aktif'); batalPratinjau(); }
      });
      $('#wzForm', d.el).addEventListener('input', batalPratinjau);
      function batalPratinjau() { $('#wzGo', d.el).disabled = true; $('#wzPratinjau', d.el).innerHTML = ''; }
      function data() {
        var f = $('#wzForm', d.el), o = { jenis: jenis }; ['nama', 'jumlah', 'kode', 'jatuh_tempo', 'kelas_id', 'keterangan'].forEach(function (k) { o[k] = $('[name=' + k + ']', f).value.trim(); });
        o.periode = $$('[data-b].aktif', d.el).map(function (x) { return x.getAttribute('data-b'); }); return o;
      }
      $('#wzCek', d.el).onclick = function () {
        var b = this; b.classList.add('memuat');
        E.T('tagihan.calon', data()).then(function (r) {
          b.classList.remove('memuat');
          $('#wzPratinjau', d.el).innerHTML = '<div class="grid g4" style="gap:10px">' + [['Tagihan baru', F.angka(r.jumlah)], ['Siswa', F.angka(r.siswa)], ['Total', F.rp(r.total)], ['Sudah ada (dilewati)', F.angka(r.lewati)]].map(function (k) { return '<div class="panel"><div class="kecil redup">' + k[0] + '</div><b style="font-size:17px">' + k[1] + '</b></div>'; }).join('') + '</div>' +
            (r.gratis ? '<p class="kecil" style="margin-top:8px">' + r.gratis + ' tagihan bernilai Rp 0 karena potongan/beasiswa.</p>' : '') + (r.contoh.length ? '<p class="kecil redup" style="margin-top:8px">Contoh: ' + r.contoh.slice(0, 3).map(function (c) { return esc(c.siswa) + ' — ' + esc(c.nama) + ' ' + F.rp(c.jumlah); }).join('; ') + '</p>' : '');
          $('#wzGo', d.el).disabled = !r.jumlah;
        }, function (e) { b.classList.remove('memuat'); E.tandaiSalah(d.el, e.fields || {}); E.toast(e.message, 'bad'); });
      };
      $('#wzGo', d.el).onclick = function () { var b = this; b.classList.add('memuat'); E.simpanLalu('tagihan.terbit', data()).then(function () { d.tutup(); }, function (e) { b.classList.remove('memuat'); E.toast(e.message, 'bad'); }); };
    });
  }

  function formPotongan(p) {
    E.Q('pengguna.list', { peran: 'siswa', status: 'aktif', per: 200 }).then(function (x) {
      E.Form.dialog({ judul: p ? 'Ubah potongan' : 'Tambah potongan / beasiswa', diamPesan: true, nilai: p || { tipe: 'Persen', berlaku: 'Bulanan', aktif: 'ya' },
        isian: [{ nama: 'siswa_id', label: 'Siswa', jenis: 'pilih', wajib: true, penuh: true, pilihan: x.items.map(function (s) { return [s.id, s.nama + ' — ' + s.kelas]; }) },
          { nama: 'tipe', label: 'Tipe', jenis: 'pilih', pilihan: [['Persen', 'Persen (%)'], ['Nominal', 'Nominal (Rp)'], ['Gratis', 'Gratis (100%)']] }, { nama: 'nilai', label: 'Nilai', jenis: 'number', min: 0 },
          { nama: 'berlaku', label: 'Berlaku untuk', jenis: 'pilih', pilihan: [['Bulanan', 'SPP bulanan'], ['Sekali', 'Tagihan sekali bayar'], ['Semua', 'Semua tagihan']] }, { nama: 'aktif', label: 'Status', jenis: 'pilih', pilihan: [['ya', 'Aktif'], ['tidak', 'Nonaktif']] },
          { nama: 'mulai', label: 'Mulai', jenis: 'date' }, { nama: 'sampai', label: 'Sampai', jenis: 'date' }, { nama: 'alasan', label: 'Alasan', wajib: true, penuh: true, contoh: 'Beasiswa prestasi / yatim / anak guru' }],
        simpan: function (d) { if (p) d.id = p.id; return E.simpanLalu('potongan.simpan', d); } });
    });
  }

  /* ---------------- tampilan siswa / orang tua */
  function halSaya(ctx, x) {
    var anak = (E.Sesi.boot && E.Sesi.boot.anak) || [], belum = x.tagihan.filter(function (t) { return t.status === 'Belum Bayar' || t.status === 'Terlambat'; });
    return (peran() === 'orang_tua' && anak.length > 1 ? '<div class="chips">' + anak.map(function (a) { return '<button class="chip ' + (x.siswa.id === a.id ? 'aktif' : '') + '" data-aksi="anak" data-id="' + a.id + '">' + esc(a.nama) + '</button>'; }).join('') + '</div>' : '') +
      '<section class="grid g-1-1"><div class="sapa"><small>' + esc(x.siswa.nama) + '</small><h2 style="font-size:32px">' + F.rp(x.belum) + '</h2><p>' + (belum.length ? belum.length + ' tagihan belum dibayar' : 'Tidak ada tunggakan. Terima kasih!') + '</p>' + (belum.length ? '<button class="btn" style="background:#fff;color:var(--c1-gelap);justify-self:start;margin-top:8px" data-aksi="bayar">' + ik('unggah', 's') + 'Kirim bukti bayar</button>' : '') + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><h2>Cara membayar</h2></div><div class="tumpuk rapat"><div class="baris atas"><span class="ikon-bulat c1" style="width:28px;height:28px;font-weight:800">1</span><span>Transfer ke: <b>' + esc(x.rekening || 'tanyakan ke bendahara sekolah') + '</b></span></div><div class="baris atas"><span class="ikon-bulat c2" style="width:28px;height:28px;font-weight:800">2</span><span>Centang tagihan yang dibayar, lalu klik <b>Kirim bukti bayar</b> (satu bukti boleh untuk beberapa bulan).</span></div><div class="baris atas"><span class="ikon-bulat c3" style="width:28px;height:28px;font-weight:800">3</span><span>Setelah diverifikasi bendahara, kwitansi ber-QR bisa diunduh di riwayat.</span></div></div></div></section>' +
      '<section class="kartu"><div class="kartu-kepala"><h2>Daftar tagihan</h2>' + (belum.length ? '<button class="btn utama kecil" data-aksi="bayar">' + ik('unggah', 's') + 'Bayar yang dipilih</button>' : '') + '</div>' +
      UI.tabel({ kolom: [{ l: '', isi: function (t) { return t.status === 'Belum Bayar' || t.status === 'Terlambat' ? '<input type="checkbox" data-bayar value="' + t.id + '" data-j="' + t.jumlah + '" checked aria-label="Pilih">' : ''; } },
        { l: 'Tagihan', utama: true, isi: function (t) { return '<b>' + esc(t.nama) + '</b>' + (t.potongan ? '<div class="kecil" style="color:var(--ok)">Potongan ' + F.rp(t.potongan) + '</div>' : ''); } },
        { l: 'Jatuh tempo', isi: function (t) { return F.tgl(t.jatuh_tempo); } }, { l: 'Jumlah', kelas: 'angka', isi: function (t) { return '<b>' + F.rp(t.jumlah) + '</b>'; } }, { l: 'Status', isi: function (t) { return UI.pil(t.status); } }],
        baris: x.tagihan, kosong: UI.kosong('Belum ada tagihan', '', '', 'dompet') }) + '</section>' +
      '<section class="kartu"><div class="kartu-kepala"><h2>Riwayat pembayaran</h2></div>' + (x.riwayat.length ? '<div class="tumpuk rapat">' + x.riwayat.map(function (g) {
        return '<div class="panel baris antara bungkus"><div><b>' + F.rp(g.total) + '</b> · <span class="kecil">' + esc(g.item.join(', ')) + '</span><div class="kecil redup">' + F.tgl(g.tanggal) + ' · ' + esc(g.metode) + (g.status === 'Ditolak' && g.catatan ? ' · Alasan: ' + esc(g.catatan) : '') + '</div></div><div class="baris">' + UI.pil(g.status) +
          (g.status === 'Terverifikasi' ? '<button class="btn kecil garis" data-aksi="kwitansi" data-g="' + g.grup + '">' + ik('qr', 's') + 'Kwitansi</button>' : '') + '</div></div>'; }).join('') + '</div>' : UI.kosong('Belum ada pembayaran', '', '', 'riwayat')) + '</section>';
  }
  function formBayar(ctx) {
    var x = ctx.data[0], pilih = $$('[data-bayar]:checked', ctx.el);
    if (!pilih.length) return E.toast('Centang tagihan yang dibayar.', 'warn');
    var total = pilih.reduce(function (s, c) { return s + Number(c.getAttribute('data-j')); }, 0), ids = pilih.map(function (c) { return c.value; });
    E.Form.dialog({ judul: 'Kirim bukti pembayaran', tombol: 'Kirim bukti', ikonTombol: 'kirim', diamPesan: true,
      pengantar: '<div class="panel baris antara"><span>' + ids.length + ' tagihan dipilih</span><b style="font-size:17px">' + F.rp(total) + '</b></div>' + (x.rekening ? '<p class="kecil">Rekening tujuan: <b>' + esc(x.rekening) + '</b></p>' : ''),
      nilai: { jumlah: total, metode: 'Transfer bank', tanggal: F.hariIni() },
      isian: [{ nama: 'jumlah', label: 'Nominal yang ditransfer (Rp)', jenis: 'number', wajib: true, bantu: 'Boleh lebih; kelebihan dicatat.' }, { nama: 'metode', label: 'Metode', jenis: 'pilih', pilihan: ['Transfer bank', 'QRIS', 'E-wallet', 'Setor tunai bank'] },
        { nama: 'tanggal', label: 'Tanggal transfer', jenis: 'date' }, { nama: 'no_ref', label: 'No. referensi (opsional)' },
        { nama: 'berkas', label: 'Foto / tangkapan layar bukti transfer', jenis: 'berkas', penuh: true, terima: 'image/*,.pdf', teksZona: 'Pilih foto bukti', bantuZona: 'Otomatis diperkecil' }, { nama: 'catatan', label: 'Catatan (opsional)', penuh: true }],
      simpan: function (d) {
        if (!d.berkas) { E.tandaiSalah(document.querySelector('.lapis'), { berkas: 'Unggah foto bukti transfer.' }); return Promise.reject(new E.ApiError('VALIDATION', 'Unggah foto bukti transfer.')); }
        d.tagihan_ids = ids; if (ctx.st.anak) d.anak = ctx.st.anak; return E.simpanLalu('tagihan.kirimBukti', d);
      } });
  }

  /* ---------------- kwitansi: tampil + QR + unduh PDF (dibuat di browser, 0 kuota Drive) */
  function terbilang(n) {
    var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    n = Math.floor(Number(n) || 0);
    if (n < 12) return s[n]; if (n < 20) return terbilang(n - 10) + ' belas'; if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh ' + terbilang(n % 10);
    if (n < 200) return 'seratus ' + terbilang(n - 100); if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus ' + terbilang(n % 100);
    if (n < 2000) return 'seribu ' + terbilang(n - 1000); if (n < 1e6) return terbilang(Math.floor(n / 1000)) + ' ribu ' + terbilang(n % 1000);
    if (n < 1e9) return terbilang(Math.floor(n / 1e6)) + ' juta ' + terbilang(n % 1e6); return terbilang(Math.floor(n / 1e9)) + ' miliar ' + terbilang(n % 1e9);
  }
  function rapikan(t) { t = t.replace(/\s+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1) + ' rupiah'; }
  function urlQr(k) { return location.origin + location.pathname + '#/kwitansi/' + encodeURIComponent(k.kode_qr); }
  function lihatKwitansi(grup) {
    var d = E.Dialog.buka({ judul: 'Kwitansi pembayaran', isi: '<div class="sk" style="height:320px"></div>', kaki: '<button class="btn garis" data-tutup>Tutup</button><button class="btn garis" id="kwCetak">' + ik('cetak', 's') + 'Cetak</button><button class="btn utama" id="kwPdf">' + ik('unduh', 's') + 'Unduh PDF</button>' });
    Promise.all([E.T('tagihan.kwitansi', { grup: grup }), E.Berkas.muatSkrip('js/vendor/qrcode.min.js')]).then(function (h) {
      var k = h[0], qr = W.qrcode(0, 'M'); qr.addData(urlQr(k)); qr.make();
      d.badan.innerHTML = '<div class="kw"><div class="kepala-kw"><span class="logo" style="width:48px;height:48px;border-radius:12px;background:var(--grad);display:grid;place-items:center;color:#fff;overflow:hidden">' + (k.sekolah.logo_id ? '<img src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(k.sekolah.logo_id) + '&sz=w120" alt="">' : ik('topi')) + '</span><div style="flex:1"><b style="font-family:var(--f-judul);font-size:16px">' + esc(k.sekolah.nama) + '</b><div class="kecil redup">' + esc([k.sekolah.alamat, k.sekolah.telepon].filter(Boolean).join(' · ')) + '</div></div><div style="text-align:right"><div class="kecil redup">KWITANSI</div><b class="mono" style="font-size:14px">' + esc(k.no) + '</b></div></div>' +
        '<div class="grid g2" style="gap:6px"><div><span class="kecil redup">Diterima dari</span><div><b>' + esc(k.siswa.nama) + '</b> · ' + esc(k.siswa.kelas) + (k.siswa.nomor_induk ? ' · NIS ' + esc(k.siswa.nomor_induk) : '') + '</div></div><div><span class="kecil redup">Tanggal</span><div><b>' + F.tgl(k.verif_pada) + '</b> · ' + esc(k.metode) + '</div></div></div>' +
        '<table>' + k.item.map(function (i) { return '<tr><td>' + esc(i.nama) + '</td><td>' + F.rp(i.jumlah) + '</td></tr>'; }).join('') + (k.kelebihan ? '<tr><td>Kelebihan bayar</td><td>' + F.rp(k.kelebihan) + '</td></tr>' : '') + '<tr><td><b>Total</b></td><td><b style="font-size:16px">' + F.rp(k.total) + '</b></td></tr></table>' +
        '<p class="kecil"><i>Terbilang: ' + esc(rapikan(terbilang(k.total))) + '</i></p><div class="baris antara atas"><div class="kecil redup">Diverifikasi oleh <b style="color:var(--teks)">' + esc(k.verif_oleh) + '</b><br>Pindai QR untuk memeriksa keaslian kwitansi ini.</div><div class="qr">' + qr.createSvgTag({ cellSize: 3, margin: 0, scalable: true }) + '</div></div></div>';
      $('#kwCetak', d.el).onclick = function () { W.print(); };
      $('#kwPdf', d.el).onclick = function () { var b = this; b.classList.add('memuat'); pdfKwitansi(k, qr).then(function () { b.classList.remove('memuat'); }, function (e) { b.classList.remove('memuat'); E.toast(e.message, 'bad'); }); };
    }, function (e) { d.badan.innerHTML = '<div class="catatan bad">' + ik('peringatan') + '<span>' + esc(e.message) + '</span></div>'; });
  }
  function pdfKwitansi(k, qr) {
    return E.Berkas.muatSkrip('js/vendor/jspdf.umd.min.js').then(function () {
      var doc = new W.jspdf.jsPDF({ unit: 'mm', format: 'a5' }), y = 16, kiri = 12, kanan = 136;
      doc.setFillColor(232, 74, 138); doc.rect(0, 0, 148, 4, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(k.sekolah.nama || 'Sekolah', kiri, y);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(110); doc.text([k.sekolah.alamat, k.sekolah.telepon].filter(Boolean).join(' · ').slice(0, 95), kiri, y + 5);
      doc.setTextColor(45, 47, 62); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text('KWITANSI PEMBAYARAN', kanan, y, { align: 'right' }); doc.setFontSize(9); doc.text(k.no, kanan, y + 5, { align: 'right' });
      doc.setDrawColor(45, 47, 62); doc.setLineWidth(.5); doc.line(kiri, y + 9, kanan, y + 9); y += 17;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      [['Diterima dari', k.siswa.nama + ' (' + k.siswa.kelas + (k.siswa.nomor_induk ? ', NIS ' + k.siswa.nomor_induk : '') + ')'], ['Tanggal', F.tglJam(k.verif_pada)], ['Metode', k.metode]].forEach(function (r) { doc.setTextColor(120); doc.text(r[0], kiri, y); doc.setTextColor(45, 47, 62); doc.text(String(r[1]), kiri + 30, y); y += 6; });
      y += 2; doc.setFillColor(45, 47, 62); doc.rect(kiri, y, kanan - kiri, 7, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.text('URAIAN', kiri + 3, y + 4.8); doc.text('JUMLAH', kanan - 3, y + 4.8, { align: 'right' }); y += 12;
      doc.setTextColor(45, 47, 62); doc.setFont('helvetica', 'normal');
      k.item.concat(k.kelebihan ? [{ nama: 'Kelebihan bayar', jumlah: k.kelebihan }] : []).forEach(function (i) { doc.text(String(i.nama), kiri + 3, y); doc.text(F.rp(i.jumlah), kanan - 3, y, { align: 'right' }); doc.setDrawColor(238, 230, 236); doc.line(kiri, y + 2.5, kanan, y + 2.5); y += 7; });
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text('TOTAL', kiri + 3, y + 1); doc.text(F.rp(k.total), kanan - 3, y + 1, { align: 'right' }); y += 7;
      doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.text(doc.splitTextToSize('Terbilang: ' + rapikan(terbilang(k.total)), kanan - kiri), kiri, y); y += 12;
      var n = qr.getModuleCount(), sel = 30 / n, qx = kanan - 30, qy = y;
      doc.setFillColor(45, 47, 62);
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) doc.rect(qx + c * sel, qy + r * sel, sel + .02, sel + .02, 'F');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(110);
      doc.text(['Diverifikasi oleh: ' + (k.verif_oleh || '-'), 'Kwitansi ini sah tanpa tanda tangan basah.', 'Pindai QR untuk memeriksa keaslian:', urlQr(k).replace(/^https?:\/\//, '').slice(0, 60)], kiri, qy + 6);
      doc.save(k.no + '.pdf');
    });
  }
  E.lihatKwitansi = lihatKwitansi;
})(window);
