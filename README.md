# SIKAS Ormawa

Prototipe browser untuk alur kas organisasi mahasiswa, mengikuti `prd.md` dan adaptasi layout Dashboard v26 pada `DESIGN.md`. Seluruh akun, transaksi, dan dokumen awal adalah **data simulasi**.

## Menjalankan

```sh
npm install
npm run dev
npm run check
npm run build
```

Gunakan Node.js 22 atau lebih baru untuk pengujian. Buka URL yang ditampilkan Vite. Gunakan origin yang sama selama demo; `localhost` dan `127.0.0.1` memiliki penyimpanan terpisah.

## Akun demo

| Peran | Email | Kata sandi |
|---|---|---|
| Anggota | anggota@sikas.demo | DemoSikas2026! |
| Bendahara | bendahara@sikas.demo | DemoSikas2026! |
| Ketua | ketua@sikas.demo | DemoSikas2026! |
| Pembina | pembina@sikas.demo | DemoSikas2026! |
| Anggota kedua | anggota2@sikas.demo | DemoSikas2026! |

Tombol peran pada login hanya mengisi formulir. Masuk tetap memeriksa kredensial. Keluar melalui profil di kanan atas. Sesi demo maksimal 8 jam, tersimpan per tab di `sessionStorage`.

## Fitur

- Menu dan aksi sesuai peran; Anggota hanya melihat permintaannya sendiri, draf tidak terlihat pengelola.
- Pengajuan, draf, pengajuan ulang setelah ditolak, lampiran RAB, dan riwayat keputusan.
- Plafon **Rp1.000.000**. Nilai di atas plafon perlu persetujuan Ketua lalu validasi Pembina. Tepat pada plafon cukup Ketua.
- Penolakan wajib catatan. Keputusan menyimpan nama, identitas, waktu, dan catatan.
- Pemasukan wajib kategori dan bukti. Pengeluaran wajib terkait permintaan layak cair, nominal diisi Bendahara dan harus sama dengan nominal permintaan, saldo cukup, dan maksimal sekali pencairan.
- Saldo dihitung dari seluruh mutasi; saldo awal demo juga dicatat sebagai transaksi pemasukan.
- PDF/JPG/PNG maksimal **5 MB**, pemeriksaan ekstensi, MIME, dan tanda awal berkas. Lampiran tersimpan dan dapat diunduh setelah muat ulang.
- Notifikasi sesuai penerima, penanda belum dibaca, dan tautan ke permintaan.
- Laporan rentang tanggal, saldo awal/akhir, mutasi, grafik, riwayat permintaan dana per periode sesuai hak akses, CSV untuk Excel (memuat riwayat permintaan), dan cetak/simpan PDF melalui dialog cetak browser.
- Kelola kategori dan Anggota: tambah, ubah, nonaktifkan/aktifkan. Data tidak dihapus. Jenis kategori yang sudah dipakai tidak dapat diganti.
- IndexedDB menyimpan data dan Blob secara atomik. Perubahan antartab pada origin yang sama disinkronkan melalui BroadcastChannel; formulir lama tetap diperiksa terhadap data terkini sebelum disimpan.
- Dialog native dengan fokus terkurung dan Escape, label formulir, galat, keadaan kosong/memuat, tampilan mobile, dan pengurangan gerak.

## Batas keamanan dan penyimpanan

**Ini bukan autentikasi aman atau aplikasi multiuser produksi.** Hash PBKDF2-SHA256 dengan salt menyimpan kata sandi lokal, tetapi data, sesi, peran, dan audit tetap dapat dimanipulasi pemilik browser melalui developer tools. Pemeriksaan berkas lokal bukan pemindaian malware. Jangan gunakan sandi pribadi, data keuangan asli, atau dokumen sensitif.

Data hanya tersedia pada profil browser dan origin yang sama. Menghapus data situs, memakai mode privat, atau kebijakan penghapusan penyimpanan browser dapat menghilangkan data. Ekspor laporan bukan cadangan lengkap akun/lampiran. Tidak ada server, sinkronisasi lintas perangkat, integrasi bank, email notifikasi, ataupun jaminan ketersediaan/kinerja PRD.

Sebelum produksi: pindahkan autentikasi, otorisasi, audit, validasi unggahan, dan transaksi kas ke backend dengan database, penyimpanan lampiran, dan cadangan. Batas cakupan ini dipilih untuk prototipe browser.

## Struktur

- `src/App.vue`: halaman, formulir, sesi demo, dan interaksi.
- `src/domain.js`: validasi dan aturan bisnis; dipakai UI dan pengujian.
- `src/storage.js`: transaksi IndexedDB.
- `src/style.css`: tema dan responsivitas.
- `scripts/self-check.mjs`: pengujian aturan bisnis tanpa framework tambahan.
- `artifacts/`: hasil tangkapan layar sebelum/sesudah dan catatan verifikasi.

`npm run check` mencakup kredensial, pembatasan peran, draf/ajukan ulang, batas plafon, validasi Pembina, saldo kurang, pencairan ganda, kategori, anggota, notifikasi, laporan, riwayat permintaan per periode, CSV, dan berkas invalid.
