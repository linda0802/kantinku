# PRD — Sistem Informasi Kantin
**Unit:** SDN Kebon Pedes 1 · Kabupaten Bogor
**Metode:** Rapid Application Development (RAD)
**Stack FE:** React + Vite (SPA)
**Versi:** 1.0 (SOT Draft — Menunggu Persetujuan)

---

## 1. Tujuan & Ruang Lingkup
Aplikasi web untuk mencatat penjualan, mengelola stok kantin & barang titipan, mengelola kas, tutup kas harian, jadwal piket, serta pelaporan kantin sekolah secara cepat, akurat, dan mudah digunakan oleh guru.

### Non-Goals (Out of Scope)
- Manajemen supplier, bahan baku, atau pembelian/pengadaan barang (PO).
- Role/jabatan tambahan di luar 2 role (`GURU_PJ`, `GURU_PIKET`).
- Sistem absensi guru atau penggajian.
- Integrasi payment gateway QRIS dinamis otomatis (pembayaran QR dicatat manual & dicocokkan saat tutup kas).
- Grafik/tabel analitik berlebihan di luar kebutuhan operasional.

---

## 2. Role & Matriks Hak Akses
Hanya ada **2 jenis pengguna**:
1. `GURU_PJ` (**Guru Penanggung Jawab**) — akses penuh ke seluruh fitur & pengaturan.
2. `GURU_PIKET` (**Guru Piket**) — akses modular per izin yang diatur `GURU_PJ`.

| Modul | ID Izin | Guru Piket | Guru PJ |
| --- | --- | --- | --- |
| Login / Logout / Profil & Password Sendiri | *(default)* | Ya | Ya |
| Dashboard | `dashboard` | Sesuai izin | Ya |
| Manajemen Stok (Kantin & Titipan) | `stok` | Sesuai izin | Ya |
| Kasir / Penjualan | `kasir` | Sesuai izin | Ya |
| Riwayat Transaksi | `riwayat` | Sesuai izin | Ya |
| Laporan Penjualan | `laporan` | Sesuai izin | Ya |
| Pengelolaan Kas | `kas` | Sesuai izin | Ya |
| Tutup Kas | `tutup_kas` | Sesuai izin | Ya |
| Jadwal Guru Piket | `jadwal` | Sesuai izin | Ya |
| Pengaturan Akun & Reset Password | *(PJ only)* | Tidak | Ya |
| Pengaturan Hak Akses & Fitur Tambahan | *(PJ only)* | Tidak | Ya |

> Catatan: Contoh, Guru A hanya diberi izin `["kasir","tutup_kas"]`, Guru B diberi `["kasir","tutup_kas","stok"]`.

---

## 3. Spesifikasi Fungsional (10 Modul)

### M1. Login & Akun
- Login dengan `username` + `password`; deteksi role otomatis.
- Logout; ganti foto profil sendiri; ubah password sendiri.
- Khusus `GURU_PJ`: tambah akun `GURU_PIKET`, edit akun, aktifkan/nonaktifkan (blokir) akun, atur checklist hak akses per akun, reset password `GURU_PIKET`.

### M2. Dashboard
Ringkasan penting saja (tanpa widget berlebih):
- KPI: Total penjualan hari ini, jumlah transaksi hari ini, jumlah produk tersedia, total penjualan Cash, total penjualan QR.
- Alert **oranye**: daftar produk stok hampir habis (`stok <= minStok`).
- Info guru yang sedang piket hari ini (dari M9).
- 1 grafik penjualan sederhana (mis. 7 hari terakhir).
- Ringkasan produk paling banyak terjual.

### M3. Manajemen Stok
Terdiri dari 2 bagian terpisah:
- **A. Produk Kantin**: tambah, edit, hapus. Atribut: `nama`, `kategori`, `hargaJual`, `stok`, `minStok`, `fotoUrl` (opsional). Aksi cepat: tambah stok, kurangi stok, lihat sisa stok, peringatan stok hampir habis.
- **B. Produk Titipan**: tambah, edit, nonaktifkan. Atribut: `nama`, `hargaJual`, `stok`, `minStok`, `bagianPemilik`, `bagianKantin`, `namaPemilik` (label singkat opsional), `terjual`, `dikembalikan`, `aktif`. Validasi: `bagianPemilik + bagianKantin === hargaJual`. Aksi: tambah/kurangi stok titipan, lihat terjual & tersisa, catat pengembalian barang ke pemilik.
- **Bagi Hasil & Setoran Titipan Otomatis**: menghitung otomatis jumlah terjual (dari transaksi `SELESAI`), tidak terjual/tersisa, dikembalikan, omzet, hak pemilik (pengeluaran/kewajiban), bagian kantin (penambahan uang bersih), nilai barang tidak terjual, serta pembayaran setoran ke pemilik (`SetoranTitipan`). Pembayaran `CASH` otomatis mencatat `KAS_KELUAR` dan ikut mengurangi `uangSeharusnya` di Tutup Kas.

### M4. Kasir / Penjualan
- Satu halaman memuat **Produk Kantin** & **Produk Titipan** (tab/section cepat dalam 1 view).
- Cari nama produk, pilih jumlah, tambah/ubah/hapus item di keranjang.
- Hitung total belanja otomatis; **1x checkout** untuk campuran produk kantin & titipan.
- Pilih metode pembayaran: `CASH` atau `QR`.
- `CASH`: input uang diterima → hitung kembalian otomatis (validasi `uangDiterima >= total`).
- Saat simpan transaksi:
  - Generate nomor otomatis `TRX-YYYYMMDD-XXXX`.
  - Catat `guruId` & `guruNama` yang melayani.
  - Kurangi stok masing-masing produk (kantin / titipan) otomatis.
  - Simpan snapshot item (`tipe`: `KANTIN`|`TITIPAN`, `hargaSatuan`, `bagianPemilik`, `bagianKantin`) agar pencatatan stok & bagi hasil tetap terpisah walau 1 struk.
  - Jika `CASH`, catat otomatis ke Pengelolaan Kas (M7) sebagai kas masuk penjualan tunai.

### M5. Riwayat Transaksi
- Tabel daftar transaksi: no transaksi, tanggal/waktu, guru melayani, ringkasan barang & jumlah, total, metode (`CASH`/`QR`), status (`SELESAI`/`DIBATALKAN`).
- Cari (no transaksi/nama produk/guru) & filter tanggal.
- Klik baris untuk detail transaksi (drawer/modal).
- Cetak bukti transaksi (opsional, dikontrol feature toggle) mengikuti identitas struk dari M10 (nama kantin, nama sekolah, alamat, tanggal, nomor transaksi, daftar produk, total, metode pembayaran, catatan bawah).
- Batalkan transaksi: wajib isi alasan & izin sesuai (`riwayat` + kebijakan PJ; ditolak untuk `GURU_PIKET` saat sesi kas terkunci). Pembatalan mengembalikan stok produk & menandai koreksi kas agar laporan tetap konsisten.

### M6. Laporan Penjualan
- Periode: **Harian, Mingguan, Bulanan, Tahunan**.
- Dihitung otomatis dari transaksi `SELESAI`:
  - Total penjualan, jumlah transaksi, total Cash, total QR.
  - Produk paling laris.
  - Jumlah & nilai produk kantin terjual vs produk titipan terjual (+ rekap bagian pemilik & bagian kantin).
  - Rekap penjualan berdasarkan guru yang melayani.
- Ekspor: **Unduh PDF** dan **Unduh Excel (`.xlsx`)**.

### M7. Pengelolaan Kas
Form sederhana: pilih jenis, isi keterangan, jumlah uang.
- Jenis mutasi: `SALDO_AWAL`, `KAS_MASUK` (termasuk otomatis dari penjualan `CASH`), `KAS_KELUAR`, `PENGAMBILAN`.
- Tampilkan saldo kas terkini & tabel riwayat kas.

### M8. Tutup Kas
Rekonsiliasi harian — guru tidak menghitung ulang transaksi:
- **Otomatis Sistem**:
  - `penjualanCash`
  - `penjualanQr` (terpisah)
  - `saldoAwal`
  - `pengeluaran` (`KAS_KELUAR`)
  - `pengambilan` (`PENGAMBILAN`)
  - `uangSeharusnya = saldoAwal + penjualanCash - pengeluaran - pengambilan`
- **Input Guru**:
  - `uangTunaiSebenarnya`
  - Konfirmasi kesesuaian `totalQrAktual` vs `penjualanQr`.
- **Logika Selisih & Penguncian Sesi**:
  - `selisih = uangTunaiSebenarnya - uangSeharusnya`.
  - Jika `selisih === 0` & QR sesuai → langsung konfirmasi tutup kas.
  - Jika ada selisih/ketidaksesuaian → **wajib isi `alasanSelisih`** (penanda oranye).
  - Setelah konfirmasi berhasil, sistem **mengunci sesi kas otomatis**. Selama terkunci, `GURU_PIKET` tidak dapat membuat/mengubah transaksi, mencatat kas, atau mengubah stok; data tetap dapat dilihat sesuai hak akses.
  - Hanya `GURU_PJ` yang dapat membuka kembali sesi kas (wajib alasan).
  - Semua riwayat tutup kas, pembukaan kembali, nama pengguna, tanggal, waktu aktivitas, dan penutupan ulang tetap tersimpan (`cashSessionLogs` + `tutupKas`).
- Simpan status (`SESUAI` / `SELISIH`) untuk diperiksa oleh `GURU_PJ` (`reviewedBy`, `reviewedAt`, `catatanReview`).

### M9. Jadwal Guru Piket
- Tambah, edit, hapus jadwal (`tanggal`, `jamMulai`, `jamSelesai`, `guruId`/`guruNama`).
- Validasi anti-tabrakan jam pada tanggal yang sama & `jamMulai < jamSelesai`.
- Tampilan harian & mingguan; mendukung pergantian guru berdasarkan jam piket.
- Sorot guru yang **sedang bertugas berdasarkan tanggal & waktu** (sinkron ke topbar & Dashboard M2).

### M10. Pengaturan
- Khusus `GURU_PJ`: kelola akun Guru Piket, atur hak akses per akun, aktif/blokir akun, aktif/nonaktifkan fitur tambahan (`cetakBukti`, `fotoProduk`, `defaultMinStok`), serta pengaturan **Identitas Struk** (`receiptCanteenName`, `receiptSchoolName`, `receiptSchoolAddress`, `receiptFooterText`) dengan **preview struk** sebelum disimpan.
- Semua user: ubah profil sendiri & ganti password sendiri.

---

## 4. Model Data Inti (Ringkas)
- `User`: `{ id, username, passwordHash, nama, role: 'GURU_PJ'|'GURU_PIKET', fotoUrl?, aktif, permissions: PermissionId[] }`
- `ProdukKantin`: `{ id, nama, kategori, hargaJual, stok, minStok, fotoUrl?, updatedAt }`
- `ProdukTitipan`: `{ id, nama, namaPemilik?, hargaJual, bagianPemilik, bagianKantin, stok, minStok, terjual, dikembalikan, aktif, updatedAt }`
- `MutasiTitipan`: `{ id, produkId, tipe: 'MASUK'|'KURANG'|'KEMBALI', qty, catatan?, tanggal, userId }`
- `Transaksi`: `{ id, nomor, tanggal, guruId, guruNama, items: TransaksiItem[], total, metode: 'CASH'|'QR', uangDiterima?, kembalian?, status: 'SELESAI'|'DIBATALKAN', alasanBatal?, batalOleh? }`
- `TransaksiItem`: `{ produkId, tipe: 'KANTIN'|'TITIPAN', nama, qty, hargaSatuan, subtotal, bagianPemilik?, bagianKantin? }`
- `KasMutasi`: `{ id, tanggal, jenis: 'SALDO_AWAL'|'KAS_MASUK'|'KAS_KELUAR'|'PENGAMBILAN', keterangan, jumlah, sumber: 'MANUAL'|'AUTO_TRX', transaksiId?, userId }`
- `TutupKas`: `{ id, tanggal, saldoAwal, penjualanCash, pengeluaran, pengambilan, uangSeharusnya, uangTunaiSebenarnya, selisih, penjualanQr, qrCocok, alasanSelisih?, status: 'SESUAI'|'SELISIH', guruId, guruNama?, dibuatPada?, reviewedBy?, reviewedAt? }`
- `CashSessionLock`: `{ tanggal, locked, lockedAt, lockedById, lockedByNama, tutupKasId }`
- `CashSessionLog`: `{ id, tanggal, tipe: 'TUTUP_KAS'|'BUKA_KEMBALI', userId, userNama, role, alasan?, tutupKasId?, createdAt }`
- `JadwalPiket`: `{ id, tanggal, jamMulai, jamSelesai, guruId, guruNama }`
- `AppConfig`: `{ cetakBukti: boolean, fotoProduk: boolean, defaultMinStok: number, receiptCanteenName, receiptSchoolName, receiptSchoolAddress, receiptFooterText }`

---

## 5. Asumsi Teknis & Keamanan Dasar
- **Storage Phase Awal (RAD Prototype):** State client-side + repository adapter berbasis `localStorage` dengan seed data realistis SDN Kebon Pedes 1, sehingga mudah dimigrasi ke REST API / backend di phase berikutnya tanpa mengubah komponen UI.
- **Keamanan (Catatan Prototipe):** Password pada prototype tidak disimpan plain text (gunakan hashing ringan/placeholder adapter); pada produksi wajib pindah ke autentikasi backend + HTTPS + RBAC server-side.
- **Kriteria Sukses (Acceptance):**
  1. Seluruh 10 modul berjalan tanpa fitur di luar scope.
  2. Checkout campuran Kantin + Titipan memisahkan stok & bagi hasil dengan akurat.
  3. Rumus Tutup Kas 100% cocok dengan mutasi Kas & Transaksi hari tersebut.
  4. Pembatasan hak akses `GURU_PIKET` menyembunyikan & memblokir rute tanpa izin.
  5. Ekspor PDF & Excel sesuai filter periode laporan.
