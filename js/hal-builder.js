/* hal-builder.js — Konsol pemilik platform: sekolah (tenant), remote shutoff, perpanjangan, reset darurat, lead demo, audit, setelan. */
(function (W) {
  'use strict';
  var E = W.EP, esc = E.esc, F = E.F, $ = E.$, ik = W.ik, UI = E.UI;
  function urlPortal(kode) { return location.origin + location.pathname + '?s=' + encodeURIComponent(kode); }

  E.daftar('b-tenant', { area: 'builder', judul: 'Manajemen Tenant & Lisensi', kerangka: 'tabel',
    muat: function (st) { return [['builder.tenants', { q: st.q || '' }]]; },
    render: function (ctx, d) {
      var x = d[0], r = x.ringkas;
      return '<section class="grid g4 dua-hp">' + UI.stat('g1', 'Total Sekolah', r.total, 'Terdaftar di platform', G.hiasBatang()) + UI.stat('g2', 'Aktif', r.aktif, 'Bisa diakses normal', G.hiasGaris()) +
        UI.stat('g3', 'Masa Tenggang', r.tenggat, 'Mode baca saja', G.hiasZigzag()) + UI.stat('g4', 'Habis ≤ 30 hari', r.habis_30, r.nonaktif + ' sekolah nonaktif', G.hiasBatang()) + '</section>' +
        '<section class="kartu"><div class="kartu-kepala"><div><h2>Daftar Sekolah (Tenant)</h2><p>Remote shutoff berlaku seketika di permintaan berikutnya</p></div><div class="baris bungkus"><div class="inp-ikon" style="width:min(240px,100%)">' + ik('cari', 's') + '<input class="inp cari" data-cari placeholder="Cari sekolah…" value="' + esc(ctx.st.q || '') + '"></div><button class="btn utama kecil" data-aksi="baru">' + ik('tambah', 's') + 'Buat Sekolah Baru</button></div></div>' +
        UI.tabel({ kolom: [{ l: 'Nama sekolah', utama: true, isi: function (t) { return '<b>' + esc(t.nama) + '</b><div class="kecil redup">kode <span class="mono">' + esc(t.id) + '</span>' + (t.domain ? ' · ' + esc(t.domain) : '') + '</div>'; } },
          { l: 'Paket', isi: function (t) { return esc(t.paket || '-'); } }, { l: 'Masa aktif', isi: function (t) { return F.tgl(t.masa_aktif); } }, { l: 'Status', isi: function (t) { return UI.pil(t.status_efektif); } },
          { l: 'Remote shutoff', isi: function (t) { return '<label class="baris" title="' + (t.status === 'nonaktif' ? 'Aktifkan kembali' : 'Matikan akses sekolah') + '"><span class="sakelar merah"><input type="checkbox" data-ubah="shutoff" data-id="' + esc(t.id) + '"' + (t.status === 'nonaktif' ? ' checked' : '') + '><span></span></span><span class="kecil">' + (t.status === 'nonaktif' ? 'Dimatikan' : 'Hidup') + '</span></label>'; } },
          { l: '', kelas: 'aksi', isi: function (t) { return '<button class="btn kecil garis" data-aksi="perpanjang" data-id="' + esc(t.id) + '">' + ik('kalender', 's') + 'Perpanjang</button> <button class="btn ikon kecil hantu" data-aksi="menu" data-id="' + esc(t.id) + '">' + ik('lainnya', 's') + '</button>'; } }],
          baris: x.items, kosong: UI.kosong('Belum ada sekolah', 'Buat sekolah pertama dari template siap pakai.', '<button class="btn utama" data-aksi="baru">' + ik('tambah', 's') + 'Buat Sekolah Baru</button>', 'sekolah') }) + '</section>';
    },
    ubah: {
      shutoff: function (el, ctx) {
        var t = ctx.data[0].items.find(function (x) { return x.id === el.getAttribute('data-id'); }), mati = el.checked; el.checked = !mati;
        if (!mati) return E.simpanLalu('builder.tenantStatus', { id: t.id, status: 'aktif' }).catch(function (e) { E.toast(e.message, 'bad'); });
        E.Form.dialog({ judul: 'Matikan akses ' + t.nama + '?', tombol: 'Matikan sekarang', pengantar: '<div class="catatan bad">' + ik('peringatan') + '<span>Semua guru, siswa, dan orang tua sekolah ini langsung tidak bisa mengakses aplikasi maupun portalnya. Data tetap aman dan bisa diaktifkan kembali kapan saja.</span></div>',
          isian: [{ nama: 'alasan', label: 'Alasan (tercatat di log audit)', penuh: true, contoh: 'Langganan belum diperpanjang' }],
          simpan: function (d) { return E.simpanLalu('builder.tenantStatus', { id: t.id, status: 'nonaktif', alasan: d.alasan }); } });
      }
    },
    aksi: {
      baru: function () { formSekolah(null); },
      perpanjang: function (el, ctx) {
        var t = ctx.data[0].items.find(function (x) { return x.id === el.getAttribute('data-id'); }), paket = ctx.data[0].paket;
        E.Form.dialog({ judul: 'Perpanjang ' + t.nama, nilai: { bulan: 12, paket: t.paket }, pengantar: '<p class="redup">Masa aktif sekarang: <b>' + F.tgl(t.masa_aktif) + '</b>. Perpanjangan dihitung dari tanggal itu (atau hari ini bila sudah lewat).</p>',
          isian: [{ nama: 'bulan', label: 'Tambah (bulan)', jenis: 'pilih', pilihan: [[1, '1 bulan'], [3, '3 bulan'], [6, '6 bulan'], [12, '12 bulan'], [24, '24 bulan']] }, { nama: 'paket', label: 'Paket', jenis: 'pilih', pilihan: paket }, { nama: 'sampai', label: 'Atau tanggal tertentu', jenis: 'date', bantu: 'Kosongkan untuk memakai jumlah bulan.' }],
          simpan: function (d) { d.id = t.id; return E.simpanLalu('builder.perpanjang', d); } });
      },
      menu: function (el, ctx) {
        var t = ctx.data[0].items.find(function (x) { return x.id === el.getAttribute('data-id'); });
        var d = E.Dialog.buka({ judul: t.nama, ukuran: 'sempit', isi: '<div class="panel"><div class="kecil redup">Alamat portal</div><div class="baris antara"><span class="mono potong">' + esc(urlPortal(t.id)) + '</span><button class="btn kecil garis" data-m="salin">' + ik('salin', 's') + '</button></div></div>' +
          '<div class="tumpuk rapat"><button class="btn garis penuh" data-m="ubah">' + ik('edit', 's') + 'Ubah data sekolah</button><a class="btn garis penuh" target="_blank" rel="noopener" href="' + esc(urlPortal(t.id)) + '">' + ik('mata', 's') + 'Buka portal</a>' +
          (t.ss_url ? '<a class="btn garis penuh" target="_blank" rel="noopener" href="' + esc(t.ss_url) + '">' + ik('file', 's') + 'Buka spreadsheet sekolah</a>' : '') + (t.folder_url ? '<a class="btn garis penuh" target="_blank" rel="noopener" href="' + esc(t.folder_url) + '">' + ik('foto', 's') + 'Buka folder Drive</a>' : '') +
          '<button class="btn bahaya-garis penuh" data-m="reset">' + ik('kunci', 's') + 'Reset kredensial darurat Super Admin</button></div>' });
        d.el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-m]'); if (!b) return; var m = b.getAttribute('data-m');
          if (m === 'salin') return E.salin(urlPortal(t.id));
          d.tutup();
          if (m === 'ubah') formSekolah(t);
          if (m === 'reset') E.konfirmasi({ judul: 'Reset kata sandi Super Admin?', pesan: 'Kata sandi lama Super Admin ' + t.nama + ' tidak berlaku lagi. Tindakan tercatat di log audit.', ketik: 'RESET', bahaya: true, tombol: 'Reset' }).then(function (k) {
            if (k) E.T('builder.resetAdmin', { id: t.id }).then(function (r) { E.tampilkanKredensial('Kredensial baru Super Admin', [['Kode sekolah', t.id], ['Email', r.email], ['Kata sandi', r.sandi_awal]], r.pesan); }, function (er) { E.toast(er.message, 'bad'); });
          });
        });
      }
    }
  });
  function formSekolah(t) {
    var setahun = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
    var isian = t ? [{ nama: 'nama', label: 'Nama sekolah', wajib: true, penuh: true }, { nama: 'paket', label: 'Paket' }, { nama: 'masa_aktif', label: 'Masa aktif sampai', jenis: 'date' }, { nama: 'domain', label: 'Domain sendiri (paket premium)', contoh: 'portal.namasekolah.sch.id' },
      { nama: 'kontak_email', label: 'Email kontak', jenis: 'email' }, { nama: 'kontak_hp', label: 'WhatsApp kontak', jenis: 'tel' }, { nama: 'catatan', label: 'Catatan internal', jenis: 'teks-panjang', penuh: true, baris: 2 }]
      : [{ nama: 'nama', label: 'Nama sekolah', wajib: true, penuh: true, contoh: 'SD Tunas Cendekia' }, { nama: 'kode', label: 'Kode sekolah', wajib: true, contoh: 'tunas', bantu: 'Huruf kecil/angka. Dipakai saat masuk & di alamat ?s=kode.' },
        { nama: 'paket', label: 'Paket', jenis: 'pilih', pilihan: ['Standar', 'Pro', 'Premium'] }, { nama: 'admin_nama', label: 'Nama Super Admin', contoh: 'Kepala Sekolah' }, { nama: 'admin_email', label: 'Email Super Admin', jenis: 'email', wajib: true },
        { nama: 'masa_aktif', label: 'Masa aktif sampai', jenis: 'date' }, { nama: 'kontak_hp', label: 'WhatsApp kontak', jenis: 'tel' },
        { nama: 'isi_contoh', label: 'Data contoh', jenis: 'sakelar', teksSakelar: 'Isi data contoh (kelas, guru, siswa, tugas) untuk demo — onboarding ±10 menit', nilaiOn: 'ya', nilaiOff: 'tidak', penuh: true }];
    E.Form.dialog({ judul: t ? 'Ubah ' + t.nama : 'Buat sekolah baru', ukuran: 'lebar', diamPesan: true, isian: isian, nilai: t || { masa_aktif: setahun, paket: 'Standar' }, tombol: t ? 'Simpan' : 'Buat sekolah',
      pengantar: t ? '' : '<div class="catatan info">' + ik('info') + '<span>Sistem membuat spreadsheet & folder Drive khusus sekolah ini (data terisolasi), lengkap dengan akun Super Admin. Proses ±20–40 detik.</span></div>',
      siap: function (dlg) { var n = $('[name=nama]', dlg.el), k = $('[name=kode]', dlg.el); if (n && k) n.addEventListener('input', function () { if (!k.dataset.ubah) k.value = n.value.toLowerCase().replace(/^(sd|smp|sma|smk|mi|mts|ma)\s+(negeri\s+)?/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20); }); if (k) k.addEventListener('input', function () { k.dataset.ubah = 1; }); },
      simpan: function (d) {
        if (t) { d.id = t.id; return E.simpanLalu('builder.tenantSimpan', d); }
        return E.simpanLalu('builder.tenantSimpan', d, { pesan: false }).then(function (r) {
          E.tampilkanKredensial(r.pesan, [['Kode sekolah', r.id], ['Email Super Admin', r.admin.email], ['Kata sandi awal', r.admin.sandi_awal], ['Alamat portal', urlPortal(r.id)]].concat(r.contoh && r.contoh.sandi ? [['Sandi akun contoh (guru/siswa)', r.contoh.sandi]] : []), 'Kirim kredensial ini ke sekolah lewat jalur aman. Kata sandi hanya tampil sekali.');
          return r;
        });
      } });
  }

  E.daftar('b-lead', { area: 'builder', judul: 'Lead Demo', kerangka: 'tabel',
    muat: function (st) { return [['builder.leads', { status: st.status || '', q: st.q || '', hal: st.hal || 1 }]]; },
    render: function (ctx, d) {
      var x = d[0], r = x.ringkas;
      return '<section class="grid g4 dua-hp">' + UI.stat('g1', 'Lead Baru', r.baru, 'Belum dihubungi', G.hiasBatang()) + UI.stat('g2', 'Dihubungi', r.dihubungi, 'Sedang diproses', G.hiasGaris()) + UI.stat('g3', 'Jadi Klien', r.jadi, r.total ? Math.round(r.jadi / r.total * 100) + '% konversi' : '', G.hiasZigzag()) + UI.stat('g4', 'Total Lead', r.total, 'Sejak awal', G.hiasBatang()) + '</section>' +
        '<section class="kartu"><div class="kartu-kepala"><div><h2>Lead Demo Masuk</h2><p>Dari tombol "Minta Demo Web Sekolah"</p></div><button class="btn garis kecil" data-aksi="unduh">' + ik('unduh', 's') + 'Unduh CSV</button></div>' +
        '<div class="baris bungkus antara" style="margin-bottom:16px"><div class="chips">' + [['', 'Semua'], ['baru', 'Baru'], ['dihubungi', 'Dihubungi'], ['jadi', 'Jadi klien'], ['batal', 'Batal']].map(function (c) { return '<button class="chip ' + ((ctx.st.status || '') === c[0] ? 'aktif' : '') + '" data-aksi="status" data-v="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div><div class="inp-ikon" style="width:min(240px,100%)">' + ik('cari', 's') + '<input class="inp cari" data-cari placeholder="Cari…" value="' + esc(ctx.st.q || '') + '"></div></div>' +
        UI.tabel({ kolom: [{ l: 'Sekolah', utama: true, isi: function (l) { return '<b>' + esc(l.sekolah) + '</b><div class="kecil redup">' + esc(l.nama) + (l.email ? ' · ' + esc(l.email) : '') + '</div>' + (l.pesan ? '<div class="kecil dua-baris">' + esc(l.pesan) + '</div>' : ''); } },
          { l: 'WhatsApp', isi: function (l) { return '<span class="mono">' + esc(l.hp) + '</span>'; } }, { l: 'Sumber', isi: function (l) { return '<span class="kecil">' + esc(l.sumber) + '</span>'; } }, { l: 'Masuk', isi: function (l) { return F.relatif(l.dibuat_pada); } },
          { l: 'Status', isi: function (l) { return '<select class="inp" style="height:34px;width:auto" data-ubah="status" data-id="' + l.id + '">' + [['baru', 'Baru'], ['dihubungi', 'Dihubungi'], ['jadi', 'Jadi klien'], ['batal', 'Batal']].map(function (o) { return '<option value="' + o[0] + '"' + (l.status === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; } },
          { l: '', kelas: 'aksi', isi: function (l) { return '<a class="btn kecil utama" target="_blank" rel="noopener" href="' + esc(l.wa) + '">' + ik('wa', 's') + 'Buka WhatsApp</a>'; } }],
          baris: x.items, kosong: UI.kosong('Belum ada lead', 'Lead dari tombol Minta Demo akan muncul di sini.', '', 'pesan') }) + UI.kakiTabel(x, 'lead') + '</section>';
    },
    ubah: { status: function (el) { E.simpanLalu('builder.leadStatus', { id: el.getAttribute('data-id'), status: el.value }).catch(function (e) { E.toast(e.message, 'bad'); }); } },
    aksi: {
      status: function (el, ctx) { ctx.atur({ status: el.getAttribute('data-v') }); },
      unduh: function () { E.T('builder.leads', { per: 200 }).then(function (x) { E.Berkas.csv('lead-demo.csv', ['Tanggal', 'Nama', 'Sekolah', 'WhatsApp', 'Email', 'Pesan', 'Sumber', 'Status'], x.items.map(function (l) { return [l.dibuat_pada, l.nama, l.sekolah, l.hp, l.email, l.pesan, l.sumber, l.status]; })); }); }
    }
  });

  E.daftar('b-audit', { area: 'builder', judul: 'Log Audit Builder', kerangka: 'tabel',
    muat: function (st) { return [['builder.audit', { q: st.q || '', hal: st.hal || 1 }]]; },
    render: function (ctx, d) {
      var x = d[0];
      return '<section class="kartu"><div class="kartu-kepala"><div><h2>Log Audit</h2><p>Semua tindakan Builder tercatat dan tidak bisa diubah dari aplikasi</p></div><div class="inp-ikon" style="width:min(260px,100%)">' + ik('cari', 's') + '<input class="inp cari" data-cari placeholder="Cari aksi / kode sekolah…" value="' + esc(ctx.st.q || '') + '"></div></div>' +
        UI.tabel({ kolom: [{ l: 'Waktu', isi: function (l) { return '<span class="kecil">' + F.tglJam(l.waktu) + '</span>'; } }, { l: 'Aksi', utama: true, isi: function (l) { return '<b>' + esc(l.aksi) + '</b>'; } }, { l: 'Sekolah', isi: function (l) { return '<span class="mono">' + esc(l.tenant_id || '-') + '</span>'; } }, { l: 'Detail', isi: function (l) { return '<span class="kecil redup">' + esc(String(l.detail || '').slice(0, 140)) + '</span>'; } }],
          baris: x.items, kosong: UI.kosong('Belum ada log', '', '', 'riwayat') }) + UI.kakiTabel(x, 'catatan') + '</section>';
    }
  });

  E.daftar('b-setelan', { area: 'builder', judul: 'Setelan Platform',
    muat: function () { return [['builder.setelan', {}]]; },
    render: function (ctx, d) {
      var x = d[0];
      return '<div class="grid g-2-1"><section class="kartu"><div class="kartu-kepala"><h2>Setelan platform</h2></div><form class="form-grid" id="fPlat">' +
        [{ nama: 'nama_platform', label: 'Nama platform', bantu: x.keterangan.nama_platform }, { nama: 'wa_demo', label: 'WhatsApp penerima demo', jenis: 'tel', bantu: 'Tombol Minta Demo membuka chat ke nomor ini.' },
          { nama: 'email_demo', label: 'Email notifikasi lead', jenis: 'email', bantu: 'Kosongkan = email Builder.' }, { nama: 'masa_tenggang', label: 'Masa tenggang (hari)', jenis: 'number', bantu: 'Mode baca saja setelah masa aktif habis.' },
          { nama: 'paket', label: 'Daftar paket (pisahkan koma)', penuh: true }].map(function (f) { return E.htmlIsian(f, x.nilai); }).join('') + '</form><div class="baris" style="justify-content:flex-end;margin-top:16px"><button class="btn utama" data-aksi="simpan">' + ik('cek', 's') + 'Simpan</button></div></section>' +
        '<section class="kartu tumpuk"><h2>Informasi</h2><div class="panel"><div class="kecil redup">Email Builder</div><b>' + esc(x.builder_email) + '</b></div><div class="panel"><div class="kecil redup">Sisa kuota email hari ini</div><b>' + (x.kuota_email === null ? '-' : x.kuota_email) + '</b></div>' +
        '<div class="catatan info">' + ik('info') + '<span>Kata sandi Builder lupa? Jalankan fungsi <b>resetAksesBuilder</b> dari editor Apps Script.</span></div><a class="btn garis" href="#/b/akun">' + ik('kunci', 's') + 'Ganti kata sandi Builder</a></section></div>';
    },
    aksi: { simpan: function (el, ctx) { var f = $('#fPlat', ctx.el); E.bacaForm(f, ['nama_platform', 'wa_demo', 'email_demo', 'masa_tenggang', 'paket'].map(function (n) { return { nama: n }; })).then(function (d) { el.classList.add('memuat'); return E.simpanLalu('builder.setelanSimpan', { nilai: d }); }).then(function () { el.classList.remove('memuat'); }, function (e) { el.classList.remove('memuat'); E.toast(e.message, 'bad'); }); } }
  });

  E.daftar('b-akun', Object.assign({}, E.Hal.akun, { area: 'builder' }));
})(window);
