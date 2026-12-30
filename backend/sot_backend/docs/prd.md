# PRD Backend — Sistem Informasi Kantin
**Unit:** SDN Kebon Pedes 1 · Kabupaten Bogor  
**Tech Stack:** Node.js + Express.js + MySQL 8+ (`mysql2/promise`) — **Tanpa ORM**  
**Referensi SOT Frontend:** `D:\kantinku\sot\PRD.md`, `D:\kantinku\sot\IMPLEMENTATION_PLAN.md`, `D:\kantinku\src\types\index.ts`, `D:\kantinku\src\services\*`  
**Skema Database:** `sot_backend/database/demoData.sql`  
**Versi:** 1.0 (Draft SOT Backend — Menunggu Persetujuan)

---

## 1. Product Vision
Menyediakan REST API backend yang aman, cepat, transaksional, dan modular untuk mendukung seluruh 10 modul operasional **Sistem Informasi Kantin SDN Kebon Pedes 1**, menggantikan penyimpanan sementara `localStorage` pada frontend menjadi penyimpanan terpusat berbasis MySQL 8+ dengan kontrol hak akses server-side (`GURU_PJ` dan `GURU_PIKET`) serta jejak audit penuh untuk kas, transaksi, dan penguncian sesi tutup kas.

---

## 2. Problem Statement
Prototipe frontend saat ini menyimpan seluruh data transaksi, stok, kas, jadwal piket, pengguna, dan konfigurasi di `localStorage` browser masing-masing perangkat sehingga:
1. Data tidak tersinkronisasi antarperangkat guru piket dan Guru PJ.
2. Risiko kehilangan data saat cache/storage browser dibersihkan.
3. Autentikasi (`hashPassword` client-side) dan RBAC belum dilindungi di sisi server.
4. Operasi kritis multi-langkah (checkout campuran Kantin + Titipan, pembatalan transaksi + rollback stok + koreksi kas, tutup kas + kunci sesi) belum dijamin atomisitasnya oleh transaksi database ACID.

---

## 3. Goals & Non-Goals

### Goals
- Mengganti adapter `src/services/*` frontend ke REST API `/api/v1/*` tanpa mengubah kontrak nama field JSON (`camelCase`) yang dipakai UI.
- Menjamin integritas stok, snapshot bagi hasil titipan, saldo kas, dan rekonsiliasi tutup kas menggunakan MySQL InnoDB transaction (`BEGIN` / `COMMIT` / `ROLLBACK`) dan row-level locking (`SELECT ... FOR UPDATE`).
- Menerapkan autentikasi **JWT Bearer** dan otorisasi granular berbasis role + checklist izin (`dashboard`, `stok`, `kasir`, `riwayat`, `laporan`, `kas`, `tutup_kas`, `jadwal`).
- Menegakkan penguncian sesi kas di sisi server sehingga `GURU_PIKET` benar-benar ditolak saat mencoba menulis transaksi, stok, pembatalan, atau mutasi kas ketika sesi terkunci.
- Menyediakan kode backend bersih tanpa ORM dengan pemisahan layer tegas: `routes` → `controllers` → `services` → `repositories`.

### Non-Goals (Out of Scope)
Selaras dengan `D:\kantinku\sot\PRD.md`:
- Tidak ada manajemen supplier, bahan baku, atau pembelian/PO barang.
- Tidak ada role tambahan selain `GURU_PJ` dan `GURU_PIKET`.
- Tidak ada fitur absensi guru atau penggajian.
- Tidak ada integrasi payment gateway QRIS dinamis otomatis (pembayaran `QR` dicatat manual & diverifikasi saat tutup kas).
- Tidak ada generasi PDF/Excel di sisi backend pada tahap ini (tetap dihandle client-side oleh `jspdf` & `xlsx` menggunakan payload JSON dari `GET /api/v1/laporan`).
- Tidak menggunakan ORM (Prisma, Sequelize, TypeORM, Drizzle, Knex, dll.).

---

## 4. Target Consumer & Actor

| Aktor / Consumer | Peran | Hak Akses |
| --- | --- | --- |
| **Aplikasi Web Frontend (`D:\kantinku`)** | Consumer utama REST API `/api/v1/*` | Berkomunikasi via JSON + `Authorization: Bearer <token>` |
| **`GURU_PJ` (Guru Penanggung Jawab)** | Administrator kantin | Akses penuh ke seluruh 10 modul, kelola akun & hak akses `GURU_PIKET`, reset password, pengaturan fitur & identitas struk, buka kembali sesi kas terkunci, review hasil tutup kas, tetap dapat melakukan koreksi walau sesi terkunci |
| **`GURU_PIKET` (Guru Piket)** | Operator harian | Login/logout, profil & ubah password sendiri, serta modul sesuai daftar `permissions` yang ditetapkan `GURU_PJ`. Diblokir melakukan aksi tulis pada `stok`, `kasir`, `riwayat` (batal), dan `kas` saat sesi kas tanggal berjalan/target terkunci |

---

## 5. Database Schema Overview
Skema penuh didefinisikan pada `sot_backend/database/demoData.sql` (MySQL 8.0+, InnoDB, `utf8mb4_unicode_ci`). Seluruh kolom menggunakan `snake_case` yang bebas *reserved keywords* SQL dan dipetakan di layer repository ke `camelCase` agar 100% selaras dengan `D:\kantinku\src\types\index.ts`.

| Tabel | Domain / Modul | Fungsi Utama | Relasi Kunci |
| --- | --- | --- | --- |
| `users` | M1, M10 | Akun `GURU_PJ` dan `GURU_PIKET`, status aktif, hash password bcrypt | Parent bagi `user_permissions`, `transaksi`, `kas_mutasi`, `tutup_kas`, `jadwal_piket` |
| `user_permissions` | M1, M10 | Hak akses modular granular per user (`ENUM` 8 izin) | FK `user_id` → `users.id` (CASCADE) |
| `app_config` | M10, M5 | Konfigurasi singleton (`id = 1`): feature toggle & identitas struk | FK `updated_by` → `users.id` |
| `produk_kantin` | M3A, M4 | Master produk milik kantin + stok & `min_stok` | Indeks low stock `(stok, min_stok)` |
| `produk_titipan` | M3B, M4 | Master produk titipan + validasi `bagian_pemilik + bagian_kantin = harga_jual` | CHECK constraint split bagi hasil |
| `mutasi_titipan` | M3B | Log mutasi `MASUK`, `KURANG`, `KEMBALI` produk titipan | FK `produk_id` → `produk_titipan.id` |
| `transaksi` | M4, M5 | Header transaksi (`TRX-YYYYMMDD-XXXX`), metode `CASH`/`QR`, status `SELESAI`/`DIBATALKAN` | UNIQUE `nomor`, FK `guru_id` → `users.id` |
| `transaksi_items` | M4, M5, M6 | Snapshot item transaksi beserta `bagian_pemilik` & `bagian_kantin` saat terjual | FK `transaksi_id` → `transaksi.id`. `produk_id` polimorfik tanpa FK tunggal agar histori utuh jika produk kantin dihapus |
| `kas_mutasi` | M7, M8 | Mutasi kas `SALDO_AWAL`, `KAS_MASUK`, `KAS_KELUAR`, `PENGAMBILAN` (`MANUAL`/`AUTO_TRX`) | FK `transaksi_id` → `transaksi.id`, `user_id` → `users.id` |
| `tutup_kas` | M8 | Snapshot rekonsiliasi harian (`uang_seharusnya`, `selisih`, `qr_cocok`, review PJ) | FK `guru_id`, `reviewed_by_id` → `users.id` |
| `cash_session_locks` | M8 | Status kunci sesi kas per `session_date` (PK) | FK `locked_by_id` → `users.id`, `tutup_kas_id` → `tutup_kas.id` |
| `cash_session_logs` | M8 | Audit trail `TUTUP_KAS` dan `BUKA_KEMBALI` lengkap dengan alasan & aktor | FK `user_id` → `users.id`, `tutup_kas_id` → `tutup_kas.id` |
| `jadwal_piket` | M9, M2 | Jadwal shift guru (`schedule_date`, `jam_mulai`, `jam_selesai`) | CHECK `jam_mulai < jam_selesai`, FK `guru_id` → `users.id` |

---

## 6. Functional Requirements (FR)

- **FR-01 — Health Check:** Endpoint publik `GET /api/v1/health` mengembalikan status server, waktu server, dan status konektivitas pool MySQL (`SELECT 1`).
- **FR-02 — Autentikasi & Sesi (M1):**
  - `POST /api/v1/auth/login` memverifikasi `username` (case-insensitive) + `password` (`bcrypt.compare`), menolak akun nonaktif (`is_active = 0`) dengan pesan jelas, dan menerbitkan JWT Bearer token beserta objek `PublicUser` (tanpa `passwordHash`).
  - `GET /api/v1/auth/me` mengembalikan profil user terautentikasi terkini dari database (termasuk `permissions` terbaru).
  - `POST /api/v1/auth/logout` mengonfirmasi logout stateless (client membuang token).
- **FR-03 — Profil & Password Sendiri (M1):**
  - `PATCH /api/v1/auth/profile` memperbarui `nama` (min. 2 karakter) dan `fotoUrl` (mendukung `null` untuk hapus foto) sekaligus menyinkronkan `jadwal_piket.guru_nama` untuk konsistensi tampilan.
  - `PATCH /api/v1/auth/password` memvalidasi `oldPassword` dan mengganti ke `newPassword` (min. 6 karakter) yang di-hash dengan `bcrypt`.
- **FR-04 — Dashboard Summary (M2):**
  - `GET /api/v1/dashboard` (izin `dashboard` atau `GURU_PJ`) menghitung KPI hari ini (`totalPenjualan`, `jumlahTransaksi`, `totalCash`, `totalQr`, `cashPct`, `qrPct`, `produkTersedia`, `jumlahProdukKantin`, `jumlahProdukTitipan`), daftar `lowStockItems` (`stok <= minStok`), `guruPiketAktif`, `guruPiketHariIni`, `chartData` 7 hari terakhir, dan `topProducts` (top 5 berdasarkan `qty`).
- **FR-05 — Manajemen Produk Kantin (M3A):**
  - List, tambah, edit, hapus, dan penyesuaian cepat stok (`delta` positif/negatif, mencegah stok negatif).
  - Menolak aksi tulis dari `GURU_PIKET` saat sesi kas hari ini terkunci (`423 Locked` / `403 Forbidden` — lihat `API_SPECH.md`, distandardisasi `409` atau `423 Locked`).
- **FR-06 — Manajemen Produk Titipan & Mutasi (M3B):**
  - List, tambah, edit (wajib `hargaJual > 0` dan `bagianPemilik + bagianKantin === hargaJual`), toggle aktif/nonaktif (`is_active`), serta mutasi stok (`MASUK`, `KURANG`, `KEMBALI`).
  - Mutasi `KEMBALI` menambah kolom `dikembalikan` sekaligus mencatat histori pada `mutasi_titipan` secara atomik dalam transaksi SQL.
  - Validasi `KURANG`/`KEMBALI`: `qty <= stok`.
- **FR-07 — Kasir / Checkout Gabungan (M4):**
  - `POST /api/v1/kasir/checkout` memproses campuran item `KANTIN` & `TITIPAN` dalam **1 nomor transaksi** (`TRX-YYYYMMDD-XXXX`) di dalam 1 transaksi MySQL (`FOR UPDATE` pada baris produk terkait agar aman dari *race condition*).
  - Validasi: keranjang tidak kosong, semua `qty > 0`, produk titipan harus `is_active = 1`, stok mencukupi, dan jika `metode = 'CASH'` maka `uangDiterima >= total` (`kembalian = uangDiterima - total`).
  - Otomatis mengurangi stok masing-masing produk, menambah `produk_titipan.terjual`, menyimpan snapshot `transaksi_items` (termasuk `bagianPemilik` & `bagianKantin`), dan bila `CASH` otomatis menyisipkan `kas_mutasi` (`KAS_MASUK`, `entry_source = 'AUTO_TRX'`).
- **FR-08 — Riwayat & Pembatalan Transaksi (M5):**
  - List transaksi dengan filter `search` (nomor, nama guru, nama produk) dan `date` (`YYYY-MM-DD`), serta detail transaksi + items.
  - `POST /api/v1/transaksi/:id/cancel` wajib menyertakan `alasan` (min. 3 karakter). Menolak bila sudah `DIBATALKAN` atau sesi kas (hari ini maupun tanggal transaksi) terkunci bagi `GURU_PIKET`.
  - Dalam 1 transaksi MySQL: ubah `trx_status = 'DIBATALKAN'`, isi `alasan_batal`/`batal_oleh`/`batal_oleh_id`/`batal_pada`, kembalikan stok `produk_kantin` & `produk_titipan` (dan kurangi `terjual` minimal 0), serta bila `CASH` tambahkan `kas_mutasi` koreksi (`KAS_KELUAR`, `entry_source = 'AUTO_TRX'`, keterangan `Koreksi pembatalan TRX-...`).
- **FR-09 — Laporan Penjualan (M6):**
  - `GET /api/v1/laporan?periode=harian|mingguan|bulanan|tahunan&refDate=YYYY-MM-DD` (izin `laporan` atau `GURU_PJ`) mengagregasi transaksi `SELESAI`: total penjualan, jumlah transaksi, total Cash & QR, qty/omzet Kantin vs Titipan, total bagian pemilik & kantin, `produkTerlaris`, `perGuru`, dan daftar transaksi.
- **FR-10 — Pengelolaan Kas (M7):**
  - List mutasi kas (terbaru dulu) beserta ringkasan `saldo`, `totalMasuk`, dan `totalKeluar`.
  - Tambah mutasi manual (`SALDO_AWAL`, `KAS_MASUK`, `KAS_KELUAR`, `PENGAMBILAN`, `amount > 0`, `keterangan` wajib). Ditolak bagi `GURU_PIKET` bila sesi kas hari ini atau `tanggal` target terkunci.
- **FR-11 — Tutup Kas, Penguncian Sesi & Audit Trail (M8):**
  - `GET /api/v1/tutup-kas/summary?tanggal=YYYY-MM-DD` menghitung otomatis:
    - `penjualanCash`, `penjualanQr` (dari transaksi `SELESAI` tanggal tersebut)
    - `saldoAwal` (`SALDO_AWAL`)
    - `kasMasukManual` (`KAS_MASUK` + `MANUAL`)
    - `pengeluaran` (`KAS_KELUAR` + `MANUAL`)
    - `pengambilan` (`PENGAMBILAN`)
    - `uangSeharusnya = saldoAwal + penjualanCash + kasMasukManual - pengeluaran - pengambilan`
  - `POST /api/v1/tutup-kas` menyimpan record tutup kas (`SESUAI` / `SELISIH`), mewajibkan `alasanSelisih` (min. 3 karakter) bila `selisih !== 0` atau `!qrCocok`, otomatis mengaktifkan/memperbarui `cash_session_locks` untuk `session_date`, dan menambah `cash_session_logs` (`TUTUP_KAS`) dalam 1 transaksi SQL.
  - `POST /api/v1/tutup-kas/reopen` (**khusus `GURU_PJ`**) membuka kunci sesi kas untuk `tanggal` dengan `alasan` wajib (min. 3 karakter), menghapus baris lock aktif, dan mencatat log `BUKA_KEMBALI`.
  - `PATCH /api/v1/tutup-kas/:id/review` (**khusus `GURU_PJ`**) menandai hasil tutup kas telah diperiksa (`reviewedBy`, `reviewedAt`, `catatanReview`).
  - Menyediakan endpoint daftar riwayat tutup kas, status lock per tanggal, dan daftar `cashSessionLogs`.
- **FR-12 — Jadwal Guru Piket (M9):**
  - CRUD jadwal (`schedule_date`, `jam_mulai`, `jam_selesai`, `guru_id`). Validasi format `HH:mm`, `jamMulai < jamSelesai`, guru ada di `users`, dan anti-tabrakan jam (`start < otherEnd && end > otherStart`) pada tanggal yang sama.
  - Endpoint `GET /api/v1/jadwal/active` mengembalikan shift yang sedang aktif berdasarkan tanggal & jam server (`Asia/Jakarta`) serta daftar shift hari ini.
- **FR-13 — Pengaturan Aplikasi, Struk & Manajemen Akun (M10):**
  - `GET /api/v1/settings/config` dapat diakses user login (dibutuhkan fitur cetak struk di M5 dan batas min stok / foto produk di M3).
  - `PATCH /api/v1/settings/config` (**khusus `GURU_PJ`**) memperbarui toggle `cetakBukti`, `fotoProduk`, `defaultMinStok`, serta identitas struk (`receiptCanteenName`, `receiptSchoolName`, `receiptSchoolAddress`, `receiptFooterText`).
  - Manajemen akun (**khusus `GURU_PJ`**): list users, create `GURU_PIKET`, update nama & permissions `GURU_PIKET` (sinkron `jadwal_piket.guru_nama`), toggle `is_active` khusus `GURU_PIKET`, dan reset password khusus `GURU_PIKET`.

---

## 7. Non-Functional Requirements (NFR)
1. **Keamanan Query (Anti SQL Injection):** 100% query wajib menggunakan *prepared/parameterized statements* (`pool.execute(sql, params)` atau `conn.execute(sql, params)`). Dilarang keras string concatenation atau template literal berisi input user ke SQL.
2. **Keamanan Autentikasi & Password:**
   - Password disimpan dengan `bcryptjs` (salt rounds ≥ 10).
   - JWT ditandatangani dengan `JWT_SECRET` dari `.env` (wajib ada, tanpa hardcoded secret untuk produksi) dengan masa berlaku terkonfigurasi (`JWT_EXPIRES_IN`, mis. `12h`).
   - Field `password_hash` tidak pernah dikirim dalam respons API mana pun.
3. **Konsistensi Transaksional:** Semua operasi multi-tabel (`checkout`, `cancel`, `mutateStokTitipan`, `tutupKas.simpan`, `tutupKas.bukaKembali`, `settings.create/updateGuruPiket`, `auth.updateOwnProfile`) wajib memakai koneksi transaksi (`getConnection` → `beginTransaction` → `commit` / `rollback` → `release` di `finally`).
4. **Concurrency Control:** Gunakan `SELECT ... FOR UPDATE` pada pembacaan stok saat checkout dan pembatalan transaksi untuk mencegah overselling/race condition.
5. **Format Respons Seragam:** Seluruh endpoint (sukses maupun error) mengembalikan envelope JSON `{ success, message, data, meta }`.
6. **Error Handling Terpusat:** Gunakan custom error class (`AppError`) + global error handler middleware. Di environment `production`, jangan membocorkan stack trace atau detail internal MySQL ke client.
7. **Zona Waktu:** Standarisasi `Asia/Jakarta` (`+07:00`) untuk penentuan `trx_date`, `entry_date`, `session_date`, `TRX-YYYYMMDD-XXXX`, dan pengecekan shift aktif jadwal piket.
8. **Security Headers & CORS:** Gunakan `helmet`, `cors` dengan whitelist origin dari `CORS_ORIGIN`, dan `express.json({ limit: '5mb' })` (akomodasi `fotoUrl` base64 data URI opsional seperti di frontend).
