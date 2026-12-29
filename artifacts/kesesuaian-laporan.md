# Bukti Kesesuaian Implementasi dengan Laporan UAS (PDF)

Dokumen ini memetakan isi laporan PDF "Laporan UAS Sistem Informasi — SIKAS Ormawa" (81 halaman) ke kode pada repositori ini. Rujukan halaman memakai nomor halaman PDF yang tercantum pada laporan.

Repositori ini adalah salinan kerja dari `farhan15putra/sikas-ormawa` yang telah diselaraskan dengan laporan pada 29 Desember 2026: riwayat permintaan dana per periode ditambahkan ke Laporan Kas (FR-07) dan nominal pengeluaran kas diisi Bendahara sesuai UC-06.

## 1. Kebutuhan fungsional (Tabel 3.1, halaman 21)

| Kode | Kebutuhan di laporan | Implementasi di repositori | Bukti / verifikasi |
|---|---|---|---|
| FR-01 | Autentikasi dan hak akses sesuai peran (Tinggi) | `authenticate()` dan `hashPassword()` (src/domain.js:54–64); `menus()` (src/domain.js:17); sesi per tab 8 jam (`SESSION_MS`, src/App.vue:37, 114–127) | `npm run check`: kredensial salah ditolak, sandi salah menghasilkan pesan yang sama tanpa penyebab spesifik; peran Anggota tidak mendapat aksi pengelola |
| FR-02 | Anggota mengajukan permintaan dana + RAB (Tinggi) | `saveRequest()` (src/domain.js:76–94); `validateRequest()` (src/App.vue:185–193); unggah RAB lewat `readFile()` (src/domain.js:43–52) | `npm run check`: kirim lengkap berstatus Menunggu Persetujuan + notifikasi Ketua; kolom wajib kosong tersimpan sebagai Draf |
| FR-03 | Ketua menyetujui atau menolak dengan catatan (Tinggi) | `decideRequest()` (src/domain.js:95–103); tombol Setujui/Tolak hanya tampil lewat `canDecide()` (src/domain.js:15) | `npm run check`: penolakan tanpa catatan ditolak; persetujuan tersimpan di riwayat dengan nama, waktu, catatan; notifikasi terkirim |
| FR-04 | Pembina memvalidasi permintaan bernilai besar (Sedang) | Plafon `LIMIT = 1_000_000` (src/domain.js:1); status "Disetujui, Menunggu Validasi" hanya jika `amount > LIMIT` (src/domain.js:100); `canDecide()` untuk Pembina (src/domain.js:15) | `npm run check`: nilai > plafon melewati validasi Pembina untuk menjadi Tervalidasi; tepat pada plafon cukup Ketua |
| FR-05 | Bendahara mencatat pemasukan + kategori + bukti (Tinggi) | `recordTransaction()` (src/domain.js:104–129); kategori aktif wajib, bukti PDF/JPG/PNG ≤ 5 MB (`evidence()`, `MAX_FILE`, src/domain.js:2, 39–42) | `npm run check`: pemasukan menambah saldo; tanpa bukti, nominal tidak valid, atau kategori salah ditolak |
| FR-06 | Bendahara mencatat pengeluaran terkait permintaan dana (Tinggi) | `recordTransaction()` jalur Pengeluaran (src/domain.js:115–127); `canPay()` (src/domain.js:16) | `npm run check`: pengeluaran mengurangi saldo, terhubung ke ID permintaan, nominal harus sama dengan permintaan, saldo kurang ditolak, pencairan ganda ditolak |
| FR-07 | Laporan kas: saldo, mutasi, riwayat permintaan per periode (Tinggi) | `report()` (src/domain.js:165–177); `requestHistory()` (src/domain.js:178–182); `csvReport()` (src/domain.js:183–188); halaman Laporan Kas (src/App.vue:325) | `npm run check`: saldo akhir sama dengan penjumlahan mutasi periode; riwayat permintaan per periode sesuai hak akses (draf tersembunyi dari Ketua, Anggota hanya miliknya); CSV memuat bagian "Riwayat permintaan dana". Tampilan diuji di Chromium lokal (Bendahara) |
| FR-08 | Mengelola data kategori dan anggota (Rendah) | `saveCategory()`, `saveMember()`, `toggleMaster()` (src/domain.js:130–160); tab Data Master (src/App.vue:328) | `npm run check`: tambah/ubah kategori, kategori duplikat ditolak, jenis yang sudah dipakai tidak dapat diganti; tambah/ubah/nonaktifkan anggota, email unik, login akun baru, akun nonaktif ditolak |

## 2. Kebutuhan nonfungsional (Tabel 3.2, halaman 22)

| Kode | Indikator di laporan | Kondisi repositori |
|---|---|---|
| NFR-01 | Peran non-pengelola tidak dapat membuka fitur pencatatan dan persetujuan | Terpenuhi di `menus()`, `canDecide()`, `actorFor()` (src/domain.js:19–23) dan `navigate()` (src/App.vue:141). Diperiksa `npm run check` dan uji peramban (TC-10) |
| NFR-02 | Respons ≤ 3 detik pada 50 pengguna aktif simultan | **Belum diverifikasi**; tidak ada uji beban. Laporan Subbab 4.5 sudah menyatakannya |
| NFR-03 | Jejak audit: identitas pencatat dan waktu tidak dapat diubah pengguna | Tersimpan pada setiap transaksi (`actorId`, `actorName`, `createdAt`, src/domain.js:122) dan riwayat keputusan (`history()`, src/domain.js:71–75); tidak ada UI ubah/hapus transaksi (src/App.vue "Transaksi tersimpan tidak dapat diedit melalui aplikasi"). Catatan jujur: penyimpanan lokal IndexedDB tetap dapat dimanipulasi pemilik peramban (README bagian Batas keamanan) |
| NFR-04 | Pengguna baru selesai mengajukan dana ≤ 5 menit tanpa pelatihan | **Belum diverifikasi** dengan pengukuran waktu. Formulir, label, dan pesan validasi per kolom tersedia |
| NFR-05 | Ketersediaan ≥ 99% pada 07.00–22.00 | **Belum diverifikasi**; tidak ada pemantauan uptime. Laporan Subbab 4.5 sudah menyatakannya |

## 3. Use case (Tabel 3.3 halaman 22–23, Gambar 3.1 halaman 24)

| Kode | Use case | Implementasi |
|---|---|---|
| UC-01 | Melakukan autentikasi | `authenticate()`, `signIn()`/`logout()` (src/App.vue:114–127) |
| UC-02 | Mengajukan permintaan dana | `saveRequest()`; dialog Buat Permintaan Dana; alur alternatif 3a (draf) dan 4a (tanda plafon) ada di `submitRequest()` (src/App.vue:194–205) |
| UC-03 | Menyetujui permintaan dana | `decideRequest()`; tombol Setujui/Tolak di detail permintaan peran Ketua |
| UC-04 | Memvalidasi pencairan dana | `decideRequest()` peran Pembina; halaman Validasi (filter "Disetujui, Menunggu Validasi") |
| UC-05 | Mencatat pemasukan kas | `recordTransaction()` jenis Pemasukan; alur alternatif (nominal tidak valid/bukti belum terunggah) ditolak domain |
| UC-06 | Mencatat pengeluaran kas | `recordTransaction()` jenis Pengeluaran; Bendahara memilih permintaan, mengisi nominal, tanggal, kategori, bukti (dialog transaksi kas, src/App.vue:338) |
| UC-07 | Melihat laporan kas | `report()`, `requestHistory()`, `csvReport()`; halaman Laporan Kas |
| UC-08 | Mengelola data kategori dan anggota | `saveCategory()`, `saveMember()`, `toggleMaster()`; tab Data Master |
| UC-09 | Melampirkan bukti pendukung | `readFile()` + `evidence()`; tombol Unduh RAB dan Unduh bukti |

## 4. Aturan transisi status (Tabel 3.8, halaman 27)

Daftar status di kode: `STATUS = ['Draf', 'Menunggu Persetujuan', 'Disetujui, Menunggu Validasi', 'Disetujui', 'Tervalidasi', 'Tercatat', 'Ditolak']` (src/domain.js:4).

| Status awal | Pemicu | Aktor | Status berikutnya | Lokasi kode |
|---|---|---|---|---|
| Draf | Pengaju mengirim permintaan lengkap | Anggota | Menunggu Persetujuan | src/domain.js:76–94 |
| Menunggu Persetujuan | Ketua menyetujui permintaan bernilai kecil | Ketua | Disetujui | src/domain.js:100 |
| Menunggu Persetujuan | Ketua menyetujui permintaan bernilai besar | Ketua | Disetujui, Menunggu Validasi | src/domain.js:100 |
| Menunggu Persetujuan | Ketua menolak disertai catatan | Ketua | Ditolak | src/domain.js:100 |
| Disetujui, Menunggu Validasi | Pembina menyatakan sesuai anggaran | Pembina | Tervalidasi | src/domain.js:100 |
| Disetujui atau Tervalidasi | Bendahara mencatat pencairan (UC-06) | Bendahara | Tercatat | src/domain.js:124–127 |
| Ditolak | Pengaju memperbaiki dan mengajukan ulang | Anggota | Menunggu Persetujuan | src/domain.js:79, 91 |

Tambahan di luar tabel (Lampiran B.1, halaman 39): Pembina menolak permintaan pada status "Disetujui, Menunggu Validasi" menghasilkan status Ditolak — didukung `decideRequest()` (src/domain.js:95–103) dan tombol Tolak peran Pembina. Tabel 3.8 di laporan belum memuat baris ini; kode sudah mendukung.

## 5. Data (Gambar 3.2 dan Tabel 3.9, halaman 27–28)

Lima entitas laporan ada sebagai koleksi pada `state` IndexedDB (`sikas-ormawa-v1`, src/storage.js:7; struktur di `createSeed()`, src/domain.js:201–228):

| Entitas laporan | Koleksi di kode | Catatan |
|---|---|---|
| PENGGUNA | `state.users` | Ada `active`; kata sandi hash PBKDF2-SHA256 + salt |
| PERMINTAAN_DANA | `state.requests` | Keputusan tiap peran tersimpan di `history` (aktor, status, catatan, waktu), bukan satu kolom `id_penyetuju` |
| TRANSAKSI_KAS | `state.transactions` | Ada `attachment`, `actorId`, `actorName`, `createdAt` |
| KATEGORI | `state.categories` | Ada `active` |
| NOTIFIKASI | `state.notifications` | Ada `requestId`, `read` |

Selisih yang diketahui: ERD laporan belum mencantumkan atribut `description`, `attachment`, `updatedAt`, `history`, `active`, `actorName`, dan `createdAt`. Relasi "satu permintaan paling banyak satu transaksi pencairan" ditegakkan `canPay()` (src/domain.js:16). ERD adalah model konseptual; implementasi prototipe berupa objek pada IndexedDB, bukan tabel relasional.

## 6. Teknologi dan lingkungan (Subbab 4.1, halaman 34)

| Klaim laporan | Kode / bukti |
|---|---|
| JavaScript, Vue 3, Vite | package.json: `vue ^3.5.13`, `vite ^6.0.7` (versi terpasang mengikuti package-lock) |
| Tanpa basis data server; IndexedDB | src/storage.js:5–41 (`indexedDB.open('sikas-ormawa-v1', 1)`) |
| sessionStorage per tab, kedaluwarsa 8 jam | src/App.vue:37, 108–120 |
| BroadcastChannel antar tab | src/App.vue:244 |
| PBKDF2-SHA256 dan salt | `hashPassword()` src/domain.js:54–58 (iterasi 100.000) |
| `npm run dev`, `npm run build` | package.json scripts; `npm run build` sudah dijalankan dan berhasil |
| Alamat daring https://sikas-ormawa.vercel.app/ | Halaman login dapat dibuka saat pemeriksaan |

## 7. Kasus uji (Tabel 4.2 halaman 35–36, Lampiran D halaman 48)

| ID | Skenario di laporan | Status di kode | Bukti |
|---|---|---|---|
| TC-01 | Login Bendahara; dasbor menampilkan saldo Rp24.850.000 | Didukung | Saldo seed = 20.000.000 + 8.500.000 − 2.800.000 − 850.000 = 24.850.000; diuji di `npm run check` (`balance(state) === 24850000`) dan peramban |
| TC-02 | Kata sandi salah | Didukung | `authenticate()` melempar pesan "Email atau kata sandi tidak sesuai, atau akun tidak aktif."; diuji di `npm run check` |
| TC-03 | Ajukan Rp800.000 + RAB | Didukung | `saveRequest()` + notifikasi Ketua; diuji di `npm run check` |
| TC-04 | Kolom wajib kosong / nominal bukan angka | Didukung | `validateRequest()` mengembalikan pesan per kolom; permintaan tersimpan sebagai Draf; diuji di `npm run check` |
| TC-05 | Ketua menyetujui permintaan kecil | Didukung | `decideRequest()`; pesan "Keputusan tersimpan dan notifikasi dikirim." ada di `submitModal()` |
| TC-06 | Nilai besar: Ketua setujui lalu Pembina validasi | Didukung | `createSeed()` memuat REQ-1002 Rp2.500.000 berstatus "Disetujui, Menunggu Validasi"; diuji di `npm run check` |
| TC-07 | Pemasukan Rp1.500.000, saldo 24.850.000 → 26.350.000 | Didukung | `recordTransaction()`; aritmetika cocok dengan hasil uji `npm run check` jalur pemasukan |
| TC-08 | Pengeluaran melebihi saldo | Didukung | Pesan "Saldo tidak cukup. Tunda pencairan atau catatan pemasukan dahulu." ada di src/domain.js:120; diuji di `npm run check` |
| TC-09 | Laporan periode menampilkan saldo awal/pemasukan/pengeluaran/saldo akhir | Didukung | `report()`; tombol Unduh CSV dan Cetak/Simpan PDF ada di src/App.vue:231–235 |
| TC-10 | Anggota membuka akses menu persetujuan | Didukung lewat peran | `menus('Anggota')` = Dasbor, Permintaan Dana, Laporan Kas; `navigate()` menolak menu di luar peran (src/App.vue:141); tombol Setujui/Tolak/Validasi hanya lewat `canDecide()` |

Catatan TC-10: aplikasi tidak memakai alamat URL per menu, sehingga skenario "membuka alamat menu persetujuan" dilakukan dengan memeriksa menu dan tombol yang tersedia untuk akun Anggota.

## 8. Batas yang masih terbuka (sisi laporan, bukan kode)

- Subbab 4.5 halaman 36 menyebut "pengubahan data anggota yang masih terbatas pada penonaktifan akun". Kode justru mendukung ubah nama dan email anggota (`saveMember()`), nonaktifkan, dan aktifkan kembali; perubahan peran dan atur ulang sandi anggota yang belum ada.
- Tabel 3.8 belum memuat transisi penolakan oleh Pembina; kodenya sudah mendukung.
- FR-08 belum punya kasus uji di Tabel 4.2, padahal Subbab 5.1 menyatakan FR-01 sampai FR-08 terverifikasi.
- NFR-02, NFR-04, dan NFR-05 belum diuji.

## 9. Cara memeriksa ulang

```sh
npm install        # Node.js 22 atau lebih baru
npm run check      # pengujian aturan bisnis: auth, peran, draf, plafon, validasi, pencairan, saldo, laporan, riwayat permintaan, CSV, master data, notifikasi, berkas
npm run build      # membangun bundel Vue/Vite
npm run dev        # menjalankan prototipe; akun demo dan sandi DemoSikas2026!
```
