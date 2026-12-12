# PRD — SIKAS Ormawa

**Sistem Informasi Pengelolaan Kas dan Keuangan Organisasi Mahasiswa**
Kelompok 2 · S1IT-KJ-24-001 · Telkom University
Tahap: Implementasi prototipe (UAS) · Platform: Aplikasi web · Data: simulasi

---

## 1. Ringkasan

SIKAS Ormawa adalah aplikasi web yang memusatkan pencatatan kas, pengajuan dana kegiatan, persetujuan berjenjang, dan pelaporan keuangan Himpunan Mahasiswa Teknologi Informasi. Tujuannya menggantikan buku kas fisik, lembar rekap pribadi, dan proposal cetak dengan satu alur digital yang tercatat pada satu basis data.

### Masalah yang diselesaikan

| # | Masalah (AS-IS) | Solusi (TO-BE) |
|---|---|---|
| 1 | Saldo berbeda antara buku kas, lembar rekap, dan kuitansi | Satu basis data, saldo dihitung otomatis dari mutasi |
| 2 | Persetujuan dana lambat, bergantung pertemuan fisik | Pengajuan dan persetujuan daring dengan notifikasi |
| 3 | Pengaju tidak bisa melacak status | Status permintaan terlihat real-time |
| 4 | Laporan hanya tersedia akhir bulan | Laporan kas real-time per periode |
| 5 | Kuitansi fisik mudah hilang | Bukti digital terunggah dan tersimpan |

### Tujuan produk

- Saldo kas selalu akurat dan sama dengan penjumlahan seluruh mutasi.
- Setiap permintaan dana punya jejak keputusan (siapa, kapan, catatan).
- Anggota dapat memantau posisi kas tanpa bertanya ke bendahara.

### Di luar cakupan

Integrasi bank atau dompet digital, penggajian pengurus, perpajakan, dan aplikasi seluler.

---

## 2. Peran Pengguna

| Peran | Tugas utama | Akses utama |
|---|---|---|
| **Anggota** (pengaju kegiatan) | Mengajukan permintaan dana, melacak status, memantau laporan | Permintaan dana milik sendiri, laporan kas |
| **Bendahara** | Mencatat pemasukan dan pengeluaran, mengelola kategori dan anggota | Transaksi kas, data master, laporan |
| **Ketua** | Menyetujui atau menolak permintaan dana | Daftar permintaan masuk, laporan |
| **Pembina** | Memvalidasi permintaan di atas plafon | Daftar permintaan butuh validasi, laporan |

Menu pada bilah sisi menyesuaikan peran. Contoh: menu persetujuan tidak tampil bagi Anggota.

---

## 3. Daftar Fitur

Prioritas: **P1** wajib ada, **P2** sebaiknya ada, **P3** pelengkap.

| ID | Fitur | Aktor | Prioritas | Use case |
|---|---|---|---|---|
| F-01 | Login dan hak akses berbasis peran | Semua | P1 | UC-01 |
| F-02 | Buat permintaan dana | Anggota | P1 | UC-02 |
| F-03 | Lampirkan RAB dan bukti pendukung | Anggota | P1 | UC-09 |
| F-04 | Simpan draf dan ajukan ulang | Anggota | P2 | UC-02 |
| F-05 | Pelacakan status permintaan | Anggota | P1 | UC-02 |
| F-06 | Setujui atau tolak permintaan | Ketua | P1 | UC-03 |
| F-07 | Validasi permintaan bernilai besar | Pembina | P2 | UC-04 |
| F-08 | Catat pemasukan kas | Bendahara | P1 | UC-05 |
| F-09 | Catat pengeluaran kas (pencairan) | Bendahara | P1 | UC-06 |
| F-10 | Laporan kas per periode dan unduh | Semua | P1 | UC-07 |
| F-11 | Kelola kategori keuangan | Bendahara | P3 | UC-08 |
| F-12 | Kelola data anggota | Bendahara | P3 | UC-08 |
| F-13 | Notifikasi otomatis | Sistem | P1 | — |
| F-14 | Dasbor ringkasan | Semua | P1 | — |
| F-15 | Jejak audit transaksi | Sistem | P1 | NFR-03 |

---

## 4. Rincian Fitur dan Alur

### F-01 Login dan Hak Akses

**Deskripsi:** Pengguna masuk dengan email dan kata sandi, lalu diarahkan ke dasbor sesuai peran.

**Alur normal**
1. Pengguna membuka halaman Login.
2. Mengisi email dan kata sandi, lalu menekan Masuk.
3. Sistem memeriksa kredensial.
4. Sistem membuat sesi dan menampilkan dasbor sesuai peran.

**Alur alternatif**
- Kredensial salah: tampil pesan kesalahan umum, tanpa menyebut email atau sandi yang salah.
- Pengguna menekan Keluar: sesi berakhir dan kembali ke Login.
- Pengguna membuka halaman di luar perannya: akses ditolak.

**Kriteria penerimaan**
- Pengguna hanya dapat membuka menu sesuai perannya.
- Kata sandi tersimpan dalam bentuk hash.
- Semua fitur lain mewajibkan sesi login aktif.

---

### F-02 Buat Permintaan Dana

**Deskripsi:** Anggota mengajukan dana untuk sebuah kegiatan.

**Alur normal**
1. Anggota membuka menu Permintaan Dana, lalu memilih Buat Permintaan.
2. Mengisi judul kegiatan, uraian kebutuhan, nominal, dan tanggal dibutuhkan.
3. Mengunggah lampiran RAB (F-03), lalu menekan Kirim.
4. Sistem memvalidasi kelengkapan dan membandingkan nominal dengan plafon.
5. Sistem menyimpan permintaan dengan status **Menunggu Persetujuan**.
6. Sistem mengirim notifikasi ke Ketua.

**Alur alternatif**
- Data wajib belum lengkap: pesan validasi tampil di samping kolom, permintaan tersimpan sebagai **Draf** (F-04).
- Nominal melebihi plafon: permintaan ditandai butuh validasi Pembina setelah persetujuan Ketua.

**Kriteria penerimaan**
- Permintaan tersimpan dengan status Menunggu Persetujuan dan tampil pada daftar Ketua.
- Nominal harus angka lebih dari 0.

---

### F-03 Lampirkan RAB dan Bukti Pendukung

**Deskripsi:** Anggota mengunggah dokumen RAB atau dokumen pendukung pada pengajuan.

**Alur**
1. Pada formulir, Anggota memilih berkas.
2. Sistem memeriksa tipe dan ukuran berkas.
3. Berkas tersimpan dan tertaut ke permintaan.

**Alternatif:** Tipe atau ukuran tidak sesuai: unggahan ditolak dengan pesan jelas.
**Catatan:** Batas tipe dan ukuran ditetapkan saat implementasi (usulan: PDF, JPG, PNG, maksimal 5 MB).

---

### F-04 Draf dan Ajukan Ulang

**Alur draf**
1. Permintaan yang belum lengkap tersimpan sebagai Draf.
2. Anggota membuka Draf dari daftar permintaan, melengkapi, lalu mengirim.
3. Status berubah menjadi Menunggu Persetujuan.

**Alur ajukan ulang**
1. Permintaan berstatus **Ditolak** dapat dibuka oleh pengaju.
2. Pengaju memperbaiki isi sesuai catatan penolakan, lalu mengirim ulang.
3. Status kembali menjadi Menunggu Persetujuan.

---

### F-05 Pelacakan Status Permintaan

**Deskripsi:** Anggota melihat daftar permintaannya beserta status terkini dan catatan keputusan.

**Kriteria penerimaan**
- Daftar dapat disaring menurut status dan periode.
- Setiap perubahan status menampilkan waktu dan catatan (jika ada).

---

### F-06 Setujui atau Tolak Permintaan

**Aktor:** Ketua

**Alur normal**
1. Ketua menerima notifikasi, lalu membuka daftar permintaan masuk.
2. Meninjau rincian permintaan dan lampiran RAB.
3. Memilih **Setujui** dan menambahkan catatan singkat.
4. Sistem mengubah status:
   - nominal ≤ plafon: **Disetujui**
   - nominal > plafon: **Disetujui, Menunggu Validasi**
5. Sistem mengirim notifikasi ke pengaju dan Bendahara.

**Alur alternatif**
- Ketua memilih **Tolak** dan wajib mengisi catatan: status menjadi **Ditolak**, pengaju dinotifikasi.

**Kriteria penerimaan**
- Keputusan tersimpan beserta waktu dan catatan.
- Tombol Setujui dan Tolak hanya tampil bagi Ketua.

---

### F-07 Validasi Permintaan Bernilai Besar

**Aktor:** Pembina

**Alur normal**
1. Pembina membuka daftar permintaan berstatus Disetujui, Menunggu Validasi.
2. Memeriksa kesesuaian dengan anggaran dan ketentuan.
3. Memilih **Validasi**.
4. Status menjadi **Tervalidasi**, Bendahara dinotifikasi.

**Alur alternatif**
- Tidak sesuai ketentuan: Pembina memilih Tolak dengan catatan, status menjadi **Ditolak**, pengaju dinotifikasi.

**Kriteria penerimaan:** Status Tervalidasi hanya terjadi pada permintaan di atas plafon.

---

### F-08 Catat Pemasukan Kas

**Aktor:** Bendahara

**Alur normal**
1. Bendahara membuka Transaksi Kas, lalu memilih Catat Pemasukan.
2. Mengisi sumber dana, nominal, tanggal, dan kategori.
3. Mengunggah bukti, lalu menyimpan.
4. Sistem menambah saldo dan mencatat mutasi.

**Alur alternatif:** Nominal tidak valid atau bukti belum diunggah: tampil pesan validasi dan transaksi tidak tersimpan.

---

### F-09 Catat Pengeluaran Kas (Pencairan)

**Aktor:** Bendahara

**Prasyarat:** Permintaan berstatus Disetujui (atau Tervalidasi untuk nilai besar).

**Alur normal**
1. Bendahara membuka Transaksi Kas, lalu memilih Catat Pengeluaran.
2. Memilih permintaan dana terkait, lalu mengisi nominal, tanggal, dan kategori.
3. Mengunggah bukti nota atau kuitansi digital.
4. Sistem memeriksa ketersediaan saldo.
5. Sistem menyimpan transaksi, mengurangi saldo, mengubah status permintaan menjadi **Tercatat**, dan menotifikasi pengaju.

**Alur alternatif**
- Saldo tidak cukup: sistem menolak penyimpanan dan menampilkan peringatan; Bendahara dapat menunda pencairan.

**Kriteria penerimaan**
- Saldo berkurang sesuai nominal.
- Transaksi tertaut ke permintaan dana terkait.
- Hanya permintaan Disetujui atau Tervalidasi yang dapat dipilih.

---

### F-10 Laporan Kas

**Aktor:** Semua peran

**Alur normal**
1. Pengguna membuka menu Laporan Kas.
2. Memilih periode (bulan berjalan atau rentang tanggal).
3. Sistem menampilkan saldo awal, total pemasukan, total pengeluaran, saldo akhir, dan rincian mutasi.
4. Pengguna meninjau rincian dan tautan permintaan dana terkait.
5. Pengguna mengunduh laporan bila perlu.

**Alur alternatif:** Tidak ada transaksi pada periode: tampil pesan laporan kosong dan arahan memilih periode lain.

**Kriteria penerimaan:** Saldo akhir sama dengan saldo awal ditambah pemasukan dikurangi pengeluaran periode terpilih.

---

### F-11 dan F-12 Kelola Kategori dan Data Anggota

**Aktor:** Bendahara

**Alur:** Menambah, mengubah, atau menonaktifkan kategori dan data anggota. Perubahan langsung tampil pada pilihan terkait di formulir transaksi.

**Aturan:** Data yang sudah dipakai transaksi dinonaktifkan, bukan dihapus.

---

### F-13 Notifikasi Otomatis

Dibuat sistem setiap status permintaan berubah.

| Kejadian | Penerima |
|---|---|
| Permintaan baru dikirim | Ketua |
| Disetujui atau Ditolak oleh Ketua | Pengaju (dan Bendahara bila disetujui) |
| Butuh validasi | Pembina |
| Tervalidasi atau ditolak Pembina | Bendahara / Pengaju |
| Pencairan tercatat | Pengaju |

Daftar notifikasi tampil di dasbor dengan penanda sudah atau belum dibaca.

---

### F-14 Dasbor

- Kartu saldo kas terkini.
- Ringkasan permintaan dana menurut status.
- Daftar notifikasi terbaru.
- Isi menyesuaikan peran (contoh: Ketua melihat jumlah permintaan menunggu keputusan).

---

### F-15 Jejak Audit

Setiap transaksi menyimpan identitas pencatat dan waktu pencatatan, dan data tersebut tidak dapat diubah pengguna.

---

## 5. Alur Status Permintaan Dana

```mermaid
stateDiagram-v2
    [*] --> Draf
    Draf --> MenungguPersetujuan: Pengaju kirim (lengkap)
    MenungguPersetujuan --> Disetujui: Ketua setujui (nominal <= plafon)
    MenungguPersetujuan --> DisetujuiMenungguValidasi: Ketua setujui (nominal > plafon)
    MenungguPersetujuan --> Ditolak: Ketua tolak + catatan
    DisetujuiMenungguValidasi --> Tervalidasi: Pembina validasi
    DisetujuiMenungguValidasi --> Ditolak: Pembina tolak + catatan
    Disetujui --> Tercatat: Bendahara catat pencairan
    Tervalidasi --> Tercatat: Bendahara catat pencairan
    Ditolak --> MenungguPersetujuan: Pengaju perbaiki dan ajukan ulang
    Tercatat --> [*]
```

| Status awal | Pemicu | Aktor | Status berikutnya |
|---|---|---|---|
| Draf | Kirim permintaan lengkap | Anggota | Menunggu Persetujuan |
| Menunggu Persetujuan | Setujui, nominal ≤ plafon | Ketua | Disetujui |
| Menunggu Persetujuan | Setujui, nominal > plafon | Ketua | Disetujui, Menunggu Validasi |
| Menunggu Persetujuan | Tolak + catatan | Ketua | Ditolak |
| Disetujui, Menunggu Validasi | Validasi | Pembina | Tervalidasi |
| Disetujui, Menunggu Validasi | Tolak + catatan | Pembina | Ditolak |
| Disetujui / Tervalidasi | Catat pencairan | Bendahara | Tercatat |
| Ditolak | Perbaiki dan ajukan ulang | Anggota | Menunggu Persetujuan |

---

## 6. Alur Utama End-to-End

```mermaid
flowchart TD
    A[Anggota login] --> B[Isi formulir permintaan dana + RAB]
    B --> C{Data lengkap?}
    C -- Tidak --> D[Simpan sebagai Draf, tampil validasi] --> B
    C -- Ya --> E[Status: Menunggu Persetujuan, notifikasi ke Ketua]
    E --> F{Ketua putuskan}
    F -- Tolak --> G[Status: Ditolak, notifikasi ke pengaju] --> B
    F -- Setujui --> H{Nominal > plafon?}
    H -- Tidak --> I[Status: Disetujui]
    H -- Ya --> J[Status: Disetujui, Menunggu Validasi]
    J --> K{Pembina validasi}
    K -- Tolak --> G
    K -- Validasi --> L[Status: Tervalidasi]
    I --> M[Bendahara catat pengeluaran]
    L --> M
    M --> N{Saldo cukup?}
    N -- Tidak --> O[Peringatan, pencairan ditunda]
    N -- Ya --> P[Simpan transaksi, saldo berkurang, status: Tercatat]
    P --> Q[Notifikasi ke pengaju + laporan kas terbarui]
```

---

## 7. Aturan Bisnis

| Kode | Aturan |
|---|---|
| BR-01 | Hanya pengguna login yang dapat mengakses fitur; menu dan aksi dibatasi per peran. |
| BR-02 | Permintaan dengan nominal di atas plafon wajib divalidasi Pembina setelah disetujui Ketua. |
| BR-03 | Penolakan (oleh Ketua atau Pembina) wajib disertai catatan. |
| BR-04 | Pengeluaran hanya dapat dicatat untuk permintaan berstatus Disetujui atau Tervalidasi. |
| BR-05 | Pengeluaran ditolak sistem bila saldo tidak mencukupi. |
| BR-06 | Satu permintaan dana menghasilkan paling banyak satu transaksi pencairan. |
| BR-07 | Pemasukan dan pengeluaran wajib memiliki kategori dan bukti digital. |
| BR-08 | Saldo dihitung dari mutasi, tidak diketik manual. |
| BR-09 | Transaksi menyimpan pencatat dan waktu, tidak dapat diubah pengguna. |
| BR-10 | Kategori dan anggota yang sudah dipakai dinonaktifkan, bukan dihapus. |

**Plafon validasi Pembina:** asumsi **Rp1.000.000** (nilai dapat diubah; putuskan satu angka final dan tulis di laporan UAS agar pengujian punya acuan).

---

## 8. Halaman Aplikasi

| Halaman | Peran | Isi utama |
|---|---|---|
| Login | Semua | Email, kata sandi |
| Dasbor | Semua | Saldo, ringkasan status, notifikasi |
| Formulir permintaan dana | Anggota | Judul, uraian, nominal, tanggal, unggah RAB |
| Daftar permintaan | Semua (sesuai hak) | Filter status/periode; aksi Setujui, Tolak, Validasi sesuai peran |
| Detail permintaan | Semua (sesuai hak) | Rincian, lampiran, riwayat status dan catatan |
| Transaksi kas | Bendahara | Form pemasukan dan pengeluaran, daftar mutasi |
| Laporan kas | Semua | Pilih periode, ringkasan, mutasi, unduh |
| Kelola kategori dan anggota | Bendahara | Tambah, ubah, nonaktifkan |

---

## 9. Data Utama

| Entitas | Atribut utama |
|---|---|
| PENGGUNA | id_pengguna, nama, email, kata_sandi, peran |
| PERMINTAAN_DANA | id_permintaan, id_pengaju, judul_kegiatan, nominal, tanggal_ajuan, status, catatan, id_penyetuju |
| TRANSAKSI_KAS | id_transaksi, jenis, tanggal, nominal, keterangan, id_kategori, id_permintaan (opsional), id_pencatat |
| KATEGORI | id_kategori, nama, jenis |
| NOTIFIKASI | id_notifikasi, id_penerima, id_permintaan (opsional), pesan, waktu, status_baca |

Relasi: Pengguna 1–N Permintaan; Permintaan 1–0..1 Transaksi; Kategori 1–N Transaksi; Pengguna 1–N Notifikasi.

---

## 10. Kebutuhan Nonfungsional

| Kode | Kebutuhan | Indikator |
|---|---|---|
| NFR-01 | Keamanan: autentikasi dan otorisasi peran | Pengguna tanpa peran pengelola tidak dapat membuka fitur pencatatan dan persetujuan |
| NFR-02 | Kinerja | Respons ≤ 3 detik pada 50 pengguna aktif simultan |
| NFR-03 | Keandalan: jejak audit | Setiap transaksi menyimpan pencatat dan waktu tak terubah |
| NFR-04 | Kebergunaan | Pengguna baru menyelesaikan pengajuan ≤ 5 menit tanpa pelatihan |
| NFR-05 | Ketersediaan | ≥ 99% pada jam 07.00–22.00 |

---

## 11. Skenario Uji Utama

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| T-01 | Login dengan kredensial benar dan salah | Berhasil masuk / pesan error umum |
| T-02 | Anggota mengakses halaman persetujuan | Akses ditolak |
| T-03 | Ajukan dana lengkap di bawah plafon | Status Menunggu Persetujuan, Ketua dinotifikasi |
| T-04 | Ajukan dana dengan data kurang | Pesan validasi, tersimpan sebagai Draf |
| T-05 | Ketua setujui nominal kecil | Status Disetujui |
| T-06 | Ketua setujui nominal di atas plafon | Status Disetujui, Menunggu Validasi |
| T-07 | Ketua tolak tanpa catatan | Ditolak sistem, catatan wajib |
| T-08 | Pembina validasi | Status Tervalidasi, Bendahara dinotifikasi |
| T-09 | Catat pengeluaran dengan saldo cukup | Saldo berkurang, status Tercatat |
| T-10 | Catat pengeluaran dengan saldo kurang | Ditolak, peringatan tampil |
| T-11 | Catat pemasukan tanpa bukti | Tidak tersimpan, pesan validasi |
| T-12 | Laporan periode berisi transaksi | Saldo akhir = jumlah mutasi |
| T-13 | Laporan periode kosong | Pesan laporan kosong |
| T-14 | Ajukan ulang permintaan yang ditolak | Status kembali Menunggu Persetujuan |

---

## 12. Rencana Rilis

| Fase | Fitur | Minggu |
|---|---|---|
| 1 | F-01, F-14 (kerangka), data master F-11/F-12 | 11 |
| 2 | F-02 s.d. F-07, F-13 | 12 |
| 3 | F-08, F-09, F-10, F-15 | 13 |
| 4 | Pengujian skenario T-01 s.d. T-14 | 14 |
| 5 | Perbaikan dan laporan UAS | 15–16 |

---

## 13. Keputusan Terbuka

- [ ] Nilai plafon validasi Pembina (usulan Rp1.000.000).
- [ ] Batas tipe dan ukuran berkas unggahan.
- [ ] Stack teknologi (usulan: Laravel + MySQL).
- [ ] Format unduhan laporan (PDF atau Excel).
- [ ] Apakah Wakil Ketua atau Sekretaris perlu peran sendiri (saat ini tidak, mengikuti laporan UTS).

### Keputusan implementasi prototipe browser (10 Desember 2026)

- Lingkup dipilih pengguna: prototipe browser, bukan backend produksi. Vue 3 + Vite, IndexedDB untuk data/lampiran, sessionStorage untuk sesi demo.
- Plafon validasi Pembina: Rp1.000.000, ditetapkan pada `src/domain.js`.
- Unggahan: PDF, JPG/JPEG, PNG maksimal 5 MB, wajib pada pengiriman dan pencatatan transaksi.
- Laporan: CSV yang dapat dibuka di Excel, serta cetak/simpan PDF menggunakan browser, bukan berkas XLSX native.
- Peran tetap empat: Anggota, Bendahara, Ketua, Pembina.
- Hash sandi lokal dan pembatasan menu hanya mendukung demonstrasi. NFR keamanan produksi, audit tahan manipulasi, kinerja 50 pengguna simultan, dan uptime belum diklaim terpenuhi. Rincian batas dan cara uji pada `README.md`.
