# PRD — Backend Sistem Informasi Kantin
**Unit:** SDN Kebon Pedes 1 · Kabupaten Bogor

## Tujuan Produk
Menyediakan REST API backend modular (Node.js + Express + MySQL 8+ tanpa ORM) untuk operasional kantin sekolah yang mencakup manajemen stok barang kantin dan titipan, transaksi kasir atomik, buku kas harian, tutup kas dengan mekanisme kunci sesi (*session lock*), jadwal guru piket, laporan periodik, dan pengaturan sistem.

## Peran Pengguna
1. **GURU_PJ** (Penanggung Jawab Kantin): akses penuh ke seluruh modul, pengaturan konfigurasi/user, buka kembali sesi terkunci (*reopen*), dan review tutup kas.
2. **GURU_PIKET** (Guru Piket): akses dibatasi berdasarkan daftar `permissions` per akun; seluruh operasi tulis operasional diblokir saat sesi kas tanggal target terkunci.

## Modul Fungsional
- **M1 Authentication:** Login JWT, profil aktif (`/me`), logout, ubah profil & password.
- **M2 Dashboard:** Ringkasan KPI harian, Cash vs QR, guru sedang piket, chart 7 hari, produk terlaris, dan alert stok menipis.
- **M3A Produk Kantin:** CRUD master produk milik kantin & penyesuaian stok manual.
- **M3B Produk Titipan & Mutasi:** CRUD produk konsinyasi/titipan, validasi bagi hasil (`bagianKantin + bagianPenitip = hargaJual`), toggle aktif, dan mutasi stok (`MASUK`, `KEMBALI`, `KURANG`).
- **M4 Kasir Checkout:** Checkout campuran Kantin + Titipan dalam 1 transaksi SQL atomik (`FOR UPDATE`), nomor otomatis `TRX-YYYYMMDD-XXXX`, auto-insert `kas_mutasi` untuk `CASH`.
- **M5 Riwayat Transaksi:** List/filter/search transaksi, detail struk, dan pembatalan transaksi atomik (wajib alasan, rollback stok, koreksi `terjual`, koreksi kas jika `CASH`).
- **M6 Laporan Penjualan:** Agregasi harian, mingguan, bulanan, dan tahunan berdasarkan `refDate`.
- **M7 Pengelolaan Kas:** Buku mutasi kas + ringkasan saldo (`saldo`, `totalMasuk`, `totalKeluar`) dan input mutasi manual (`SALDO_AWAL`, `KAS_MASUK`, `KAS_KELUAR`, `PENGAMBILAN`).
- **M8 Tutup Kas & Session Lock:** Ringkasan kas harian, simpan tutup kas + lock sesi, status lock per tanggal, log audit lock/reopen/review, reopen khusus `GURU_PJ`, review khusus `GURU_PJ`.
- **M9 Jadwal Guru Piket:** CRUD jadwal dengan validasi `HH:mm`, `jamMulai < jamSelesai`, anti-tabrakan jam, dan deteksi guru sedang piket sekarang (`Asia/Jakarta`).
- **M10 Pengaturan:** Read config untuk frontend, update config (PJ only), serta manajemen user (PJ only).
