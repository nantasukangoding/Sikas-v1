# SIKAS Ormawa: sistem visual

## Arahan aktif

Referensi pilihan pengguna: https://codexrui.com/components/dashboard-v26 (Planora). Menggantikan layout Finnova sebelumnya, bukan menambah fitur CRM. Referensi visual asli disimpan pada `artifacts/reference-v26.png` dari iframe Full preview.

Mode: Operate. Pengguna: Anggota, Bendahara, Ketua, Pembina organisasi mahasiswa. ENERGY 1 / RHYTHM 2 / MOTION 1. Tujuan: melihat posisi kas dan menemukan pekerjaan sesuai peran tanpa kehilangan konteks pengajuan.

## Keputusan visual

- Lavender `#e8e7f2` pada halaman dan `#f7f6fd` pada shell mengikuti suasana referensi; kartu putih memisahkan data dari ruang kerja.
- Indigo `#6251dc` menjadi aksen navigasi aktif dan aksi utama. Saldo kas mendapat satu kartu berwarna lembut sebagai fokus keuangan, bukan grafik mini rekaan.
- Teks utama `#201d43`, teks sekunder `#66617e`; warna status selalu disertai label teks. Hijau/merah hanya menyampaikan pemasukan, pengeluaran, atau keputusan.
- Plus Jakarta Sans dipertahankan, sama dengan font referensi. Teks pendukung dipangkas; judul, nominal, dan label aksi diberi hirarki ukuran yang jelas. Nominal memakai tabular numerals.
- Sidebar desktop 100 px memakai rail ungu miring sesuai screenshot pilihan pengguna. Ikon memiliki nama aksesibel dan tooltip saat hover/fokus keyboard; menu aktif memakai bidang putih. Profil di bawah rail dan header tetap terjangkau saat scroll.
- Header memuat halaman aktif, tanggal, laporan, notifikasi, dan profil. Tidak ada pencarian palsu atau tombol pengaturan tanpa fungsi.
- Sambutan dan tiga aksi cepat menggantikan kartu promosi CRM. Semua aksi menuju formulir atau halaman yang sudah tersedia.
- Empat metrik memakai data tersimpan: saldo, prioritas sesuai peran/jumlah pengajuan Anggota, pemasukan bulan ini, dan pengeluaran bulan ini.
- Panel prioritas tampil lebih dahulu: lengkapi draf/penolakan bagi Anggota, persetujuan Ketua, validasi Pembina, dan antrean pencairan Bendahara. Filter Siap Dicairkan memakai syarat persetujuan/belum dicairkan dari `canPay`; saldo tetap diperiksa saat pencairan.
- Panel prioritas, notifikasi, tanggal kebutuhan, dan pengajuan terbaru menampilkan maksimal dua item dengan akses ke daftar lengkap, supaya dashboard tidak menjadi daftar panjang.
- Kalender minggu berjalan hanya memberi konteks hari. Daftar tanggal kebutuhan bukan jadwal pencairan atau janji pembayaran; keterangan ini ditampilkan langsung.
- Daftar permintaan dan grafik enam bulan menambah kedalaman informasi di bawah ringkasan. Tidak ada lead sources, target penjualan, premium, kontak, atau persentase fiktif.
- Daftar/detail pengajuan dan transaksi sama-sama memakai permukaan putih; pilihan aktif lavender menggantikan panel navy dan gradien lama agar seluruh halaman satu sistem.
- Jarak antarpanel 18–28 px, isi kartu 16–24 px; radius shell 32 px, kartu 22–28 px, kontrol 12 px. Shadow terbatas pada navigasi aktif, dialog, dan popover untuk hirarki elevasi.
- Gerak dibatasi pada umpan balik hover dan indikator memuat. `prefers-reduced-motion` menonaktifkan animasi/transisi.

## Responsif dan aksesibilitas

- Desktop lebar: sidebar 100 px, sambutan/aksi dua bagian, empat metrik, tiga panel kerja.
- Sampai 1280 px: sidebar tetap 100 px, sambutan di atas aksi, dua metrik/panel per baris; agenda selebar area isi.
- Sampai 900 px: panel kerja satu kolom.
- Sampai 767 px: rail menjadi navigasi berlabel yang reflow, header ringkas, tiga aksi cepat sejajar, metrik dua kolom, panel kerja satu kolom. Di bawah 375 px, saldo dan prioritas selebar baris agar nominal terbaca. Semua menu tetap terlihat.
- Viewport desktop pendek: jarak rail dipadatkan; pada tinggi maksimal 480 px sidebar mengikuti scroll halaman agar kontrol tidak terpotong. Profil header tetap tersedia.
- Daftar/detail mobile bergantian, dengan tombol Kembali ke daftar. Tabel bergulir di dalam wadah tanpa overflow dokumen.
- Target sentuh minimal 44 px, fokus terlihat, dialog native dapat ditutup Escape. Status tidak hanya dibedakan lewat warna.
- Keadaan kosong, galat, pemuatan, dan tombol disabled tetap tersedia. Tema terang saja; tidak menampilkan toggle tema yang belum didukung.
- Cetak menyembunyikan sidebar, header, filter, dialog, dan aksi. Data simulasi dan rentang laporan tetap tercetak.

## Batas produk tetap

Prototipe browser dengan IndexedDB. Data awal berlabel simulasi, izin lokal bukan keamanan produksi. Plafon Rp1.000.000, unggahan PDF/JPG/PNG maksimal 5 MB. Persetujuan Ketua, validasi Pembina di atas plafon, pencairan satu kali dengan saldo cukup, laporan CSV/cetak, kategori dan anggota tetap memakai aturan pada `src/domain.js`.
