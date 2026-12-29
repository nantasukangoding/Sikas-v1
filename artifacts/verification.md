# Verifikasi SIKAS Ormawa

## Penyelarasan dengan laporan UAS (29 Desember 2026)

Perubahan: laporan kas memuat riwayat permintaan dana per periode sesuai hak akses (`requestHistory` di `src/domain.js`), CSV memuat bagian riwayat permintaan, dan nominal pengeluaran pada formulir transaksi kas diisi Bendahara lalu wajib sama dengan nominal permintaan (UC-06).

- PASS domain dan build: `npm run check` dan `npm run build` berhasil setelah perubahan. Pemeriksaan baru mencakup riwayat permintaan per periode, pengecualian draf bagi pengelola, pembatasan riwayat milik Anggota, dan penolakan rentang tanggal terbalik.
- PASS CSV: `csvReport` dengan peran menghasilkan bagian "Riwayat permintaan dana"; tanpa peran, bagian tersebut tidak ditulis.
- PASS tampilan: halaman Laporan Kas peran Bendahara pada server Vite lokal menampilkan kartu "Riwayat Permintaan Dana" berisi 6 pengajuan periode berjalan beserta pengaju, status, dan nominal, setelah "Rincian Mutasi Kas".
- Batas: pemeriksaan tampilan hanya pada peramban Chromium lokal; unduhan CSV dan dialog cetak tidak diuji ulang.

## Pembaruan sidebar dan kepadatan (10 Desember 2026)

- PASS build dan domain: `npm run build`, `npm run check` dijalankan ulang setelah perubahan; domain/penyimpanan tidak diubah.
- PASS `scripts/layout-check.js`: empat peran, judul prioritas sesuai peran, Lihat semua membuka filter tepat, maksimal dua item per panel dashboard.
- PASS keyboard: fokus menu menampilkan tooltip. Profil sidebar membuka popover yang terlihat saat scroll pada tinggi 600/900 px; Escape menutup. Penanganan Escape diperluas ke shell karena fokus pemicu berada di luar popover.
- PASS responsif: Dasbor, Permintaan Dana, Transaksi Kas, Laporan Kas, Data Master pada 320/390/768/1024/1440 px tanpa overflow dokumen; label menu mobile terlihat. Nol page errors pada pengujian otomatis.
- PASS inspeksi visual: screenshot desktop 1440 px dan mobile 390 px diperbarui setelah rail ungu, aksi ringkas, metrik dua kolom, dan pengurangan teks. Screenshot memakai dataset pengujian yang sudah ada, saldo Rp23.850.000; tidak melakukan reset data.
- PASS interaksi dasar: aksi utama empat peran, agenda membuka rincian, dialog Anggota dapat ditutup Escape, login/logout empat peran.
- Batas: hasil mobile dari Chromium, belum perangkat fisik atau screen reader. Syarat saldo tetap ditegakkan domain, bukan asumsi bahwa semua item antrean dapat langsung dibayar.

## Pembaruan layout Dashboard v26 (10 Desember 2026)

Bagian di bawah ini memverifikasi layout terbaru. Hasil Finnova pada bagian lama tetap menjadi riwayat pengujian, bukan screenshot layout aktif.

- PASS build: `npm run build` berhasil setelah perubahan akhir.
- PASS aturan bisnis: `npm run check` tetap berhasil; `src/domain.js` dan `src/storage.js` tidak diubah pada adaptasi layout.
- PASS peran dan navigasi: `scripts/layout-check.js` dijalankan melalui `browser_run_code_unsafe` dengan argumen `filename`. Empat akun masuk/keluar, empat kartu metrik tersedia; aksi utama Anggota membuka formulir, Ketua/Pembina/Bendahara membuka daftar sesuai peran.
- PASS panel baru: tautan Tanggal Kebutuhan membuka rincian; kartu Perlu Tindak Lanjut membuka rincian sesuai hak peran. Daftar berasal dari `canRead`, `canDecide`, `canPay`, bukan data tambahan.
- PASS aksi cepat Bendahara: Catat transaksi membuka dialog; Escape menutup. Laporan kas dan Lihat Laporan membuka halaman laporan. Lihat mutasi kas membuka laporan.
- PASS kontrol pengajuan: Catat Pencairan pada REQ-1003 membuka dialog, Escape menutup tanpa perubahan data. Warna detail dan tombol konsisten pada tema terang.
- PASS notifikasi/profil: tombol lonceng membuka popover, Tutup notifikasi menutup; profil membuka Keluar. Login/logout empat peran diuji.
- PASS responsif: lima halaman pada 320, 390, 768, 1024, 1440 px diperiksa oleh assertions; tidak ada overflow dokumen.
- PASS runtime: pengujian `scripts/layout-check.js` menangkap 0 page errors.
- PASS kontras inti: teks utama di putih 15,93:1, sekunder di shell 5,47:1, putih pada navigasi indigo 5,63:1.
- PASS cetak: pada print media, sidebar tersembunyi dan ringkasan laporan tetap terlihat. Tidak mengklaim PDF OS diuji ulang.
- PASS kejujuran konten: tidak menambahkan fitur CRM, data target, atau persentase rekaan. Agenda menyatakan tanggal kebutuhan bukan jadwal pencairan; banner data simulasi tetap tampil.

Bukti terbaru:

- `reference-v26.png`: screenshot iframe Full preview yang benar, menggantikan screenshot 404 sebelumnya.
- `dashboard-v26-desktop.png`: dashboard desktop terbaru dengan rail ungu dan dataset pengujian yang sudah ada.
- `dashboard-v26-mobile.png`: dashboard ringkas 390 px dengan dataset pengujian yang sama.
- `request-detail-v26.png`: daftar/detail pengajuan dengan permukaan terang.

Layout check tidak membuat pengajuan atau transaksi; hanya navigasi, buka/tutup formulir, dan logout. Uji alur pencairan penuh sebelumnya tetap tercatat di bagian berikut; aturan domain diperiksa ulang lewat self-check. Belum diuji pada perangkat fisik atau screen reader.

Tanggal: 10 Desember 2026. Lingkup: prototipe browser sesuai pilihan pengguna. Pengujian Chromium otomatis pada server Vite lokal, bukan perangkat fisik atau backend produksi. Data pengujian dibuat di konteks browser terisolasi; tidak mengubah dataset demo pada konteks utama.

## Ringkasan

Alur yang diperiksa: login lokal, aksi sesuai peran, mutasi atomik IndexedDB, pemuatan ulang data/lampiran, dan pembaruan UI. Tidak ada API/server database pada lingkup ini.

| Pemeriksaan | Hasil dan bukti |
|---|---|
| Build | PASS: `npm run build`, bundel Vue/Vite berhasil. |
| Aturan bisnis | PASS: `npm run check`, assertions mencakup auth, peran, draf, ajukan ulang, plafon, pencairan ganda, saldo, laporan, master, notifikasi, dan berkas. |
| Login | PASS: empat akun demo bisa masuk/keluar; sandi salah menampilkan `Email atau kata sandi tidak sesuai, atau akun tidak aktif.` |
| Akses Anggota | PASS: menu Transaksi Kas tidak muncul; akun Anggota baru melihat `0 pengajuan`, bukan permintaan orang lain. Domain menolak aksi pencatatan dari Anggota. |
| Draf | PASS: kirim formulir kosong menghasilkan draf tersimpan dan galat per kolom; draf bernama disimpan, muncul pada detail, dapat diedit. |
| Pengajuan | PASS: `Uji browser lintas peran`, Rp1.500.000, lampiran `rab-uji.pdf`, menghasilkan `REQ-7B3FA513` berstatus Menunggu Persetujuan. Tetap ada setelah reload. |
| Keputusan Ketua | PASS: penolakan tanpa catatan ditolak; persetujuan Rp1.500.000 menghasilkan Disetujui, Menunggu Validasi. |
| Validasi Pembina | PASS: Validasi menghasilkan Tervalidasi, bukan kembali ke status menunggu. |
| Pencairan | PASS: pencairan tanpa bukti ditolak. Setelah bukti dan kategori diisi, status Tercatat, saldo Rp24.850.000 menjadi Rp23.350.000. Tombol pencairan tidak tersedia lagi. Domain menolak pencairan ganda. |
| Pemasukan | PASS: pemasukan Rp500.000 menghasilkan saldo Rp23.850.000. |
| Saldo kurang | PASS: permintaan Rp999.999.999 disetujui Ketua dan divalidasi Pembina; pencairan ditolak dengan `Saldo tidak cukup. Tunda pencairan atau catat pemasukan dahulu.` Saldo tetap Rp23.850.000. |
| Ajukan ulang | PASS: `REQ-1006` yang ditolak diedit dan dikirim, kembali Menunggu Persetujuan. Catatan lama tetap pada riwayat. |
| Lampiran | PASS: RAB dapat diunduh dengan nama asli setelah pergantian peran dan reload. Berkas `.pdf` dengan isi bukan PDF menampilkan `Isi berkas tidak cocok dengan format PDF/JPG/PNG.` |
| Filter | PASS: pencarian tidak cocok menampilkan keadaan kosong; Hapus filter memulihkan daftar. Filter status, pengaju, jenis transaksi, dan tanggal terhubung ke data. |
| Notifikasi | PASS: notifikasi muncul untuk penerima sesuai tahap; Baca semua menandai dibaca; klik mengarah ke pengajuan yang berhak dibaca. |
| Laporan | PASS: periode Desember menghasilkan saldo awal Rp24.850.000, pemasukan Rp500.000, pengeluaran Rp1.500.000, saldo akhir Rp23.850.000. Periode 2099 kosong tetap membawa saldo sebelumnya. |
| CSV | PASS: klik Unduh CSV menghasilkan `laporan-kas-2026-12-01-2026-12-10.csv`. Domain menguji escape petik dan awalan formula. |
| Cetak | PASS terbatas: tombol memanggil `window.print()` (di-spy pada pengujian), print media menyembunyikan navigasi. Dialog cetak OS dan pembuatan berkas PDF nyata belum diuji. |
| Kategori | PASS: tambah, ubah nama, dan nonaktifkan melalui dialog konfirmasi berhasil; domain menolak penggantian jenis kategori yang sudah dipakai. |
| Anggota | PASS: tambah `penguji-browser@sikas.demo`, login memakai sandi akun baru berhasil. Domain menguji email unik dan penonaktifan akun. |
| Dialog / keyboard | PASS: Escape menutup dialog, fokus kembali ke tombol pemicu; memakai `<dialog>.showModal()` untuk fokus modal native. |
| Responsif | PASS: lima halaman diperiksa pada 320, 390, 768, 1440 px; tidak ada overflow horizontal dokumen setelah koreksi input tanggal 320 px. Tabel tetap dapat digulir di wadahnya. |
| Mobile daftar-detail | PASS: pilih permintaan menampilkan detail; Kembali ke daftar memulihkan daftar. Seluruh menu tetap terlihat dengan reflow. |
| Console | PASS: konteks pengujian melaporkan 0 errors, 0 warnings. |
| Detektor UI | PASS sesuai arahan desain: satu peringatan font Plus Jakarta Sans. Font dipertahankan karena diwajibkan `DESIGN.md`, bukan diganti tanpa izin. |

## Perbaikan selama verifikasi

- Referensi lampiran dari formulir Vue semula masih berupa Proxy dan gagal di-clone oleh IndexedDB. Domain kini menyimpan objek plain `{ name, blob }`; regression test memakai `reactive()` dan `structuredClone()` ditambahkan.
- Input tanggal overflow pada lebar 320 px. Diperbaiki dengan `width: 100%; min-width: 0`.
- Navigasi ponsel semula menyembunyikan menu dalam scroll horizontal. Kini reflow agar semua menu terlihat.
- Ringkasan Ketua kini menghitung hanya permintaan yang menunggu keputusan Ketua, bukan antrean Pembina.

## Bukti visual

- `dashboard-before.png`: kondisi awal, angka hardcoded, rekening di luar cakupan, detail terlalu panjang.
- `dashboard-after-desktop.png`: dashboard ringkasan bertema Finnova.
- `dashboard-after-mobile.png`: navigasi dan ringkasan reflow pada layar ponsel.
- `request-detail-desktop.png`: lampiran, status, nominal, pengaju, dan riwayat nyata dari data demo; tanpa komponen biaya hasil persentase fiktif.

## Batas verifikasi

Tidak mengklaim keamanan autentikasi produksi, audit anti-manipulasi, backup penuh, multiuser lintas perangkat, pemindaian malware, performa 50 pengguna simultan, uptime, pengujian screen reader, maupun pengujian iOS/Android fisik. CSV bukan XLSX native. Perilaku font eksternal saat jaringan gagal memakai fallback sistem.
