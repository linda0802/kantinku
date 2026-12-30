# Implementation Plan — Backend Sistem Informasi Kantin
**Unit:** SDN Kebon Pedes 1 · Kabupaten Bogor  
**Tech Stack:** Node.js (≥ 18) + Express.js + MySQL 8+ (`mysql2/promise`) — **Tanpa ORM**  
**Metodologi:** Phase-Gated (berhenti & minta approval user tiap selesai 1 phase)  
**Versi:** 1.0 (Draft — Menunggu Persetujuan)

---

## 1. Arsitektur Folder Modular Target
Seluruh source code backend berada di root workspace `D:\kantinku\backend\`.

```text
backend/
├── sot_backend/                  # Source of Truth Backend (dokumen & SQL)
│   ├── agent.md
│   ├── database/
│   │   └── demoData.sql
│   └── docs/
│       ├── prd.md
│       ├── implementation_plan.md
│       └── API_SPECH.md
├── scripts/
│   └── seed-passwords.js         # Utility Phase 1 untuk mengisi bcrypt hash demo accounts
├── src/
│   ├── config/
│   │   ├── env.js                # Loader & validasi variabel .env
│   │   └── db.js                 # mysql2/promise connection pool + helper transaction
│   ├── middleware/
│   │   ├── authMiddleware.js     # Verifikasi JWT Bearer & attach req.user (fresh dari DB)
│   │   ├── permissionMiddleware.js # requireRole('GURU_PJ') & requirePermission(id)
│   │   ├── sessionLockMiddleware.js # Blokir write GURU_PIKET jika sesi kas terkunci
│   │   ├── validateMiddleware.js # Validasi request body/query/params ringan
│   │   └── errorMiddleware.js    # 404 handler & global error handler terpusat
│   ├── repositories/             # Khusus query SQL parameterized (tanpa business logic)
│   │   ├── userRepository.js
│   │   ├── configRepository.js
│   │   ├── produkKantinRepository.js
│   │   ├── produkTitipanRepository.js
│   │   ├── transaksiRepository.js
│   │   ├── kasRepository.js
│   │   ├── tutupKasRepository.js
│   │   └── jadwalRepository.js
│   ├── services/                 # Khusus business logic, validasi domain & orkestrasi transaksi
│   │   ├── authService.js
│   │   ├── dashboardService.js
│   │   ├── stokService.js
│   │   ├── kasirService.js
│   │   ├── transaksiService.js
│   │   ├── laporanService.js
│   │   ├── kasService.js
│   │   ├── tutupKasService.js
│   │   ├── jadwalService.js
│   │   └── settingsService.js
│   ├── controllers/              # Parse HTTP request -> panggil service -> kirim response envelope
│   │   ├── healthController.js
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── stokController.js
│   │   ├── kasirController.js
│   │   ├── transaksiController.js
│   │   ├── laporanController.js
│   │   ├── kasController.js
│   │   ├── tutupKasController.js
│   │   ├── jadwalController.js
│   │   └── settingsController.js
│   ├── routes/                   # Registrasi endpoint /api/v1/* + middleware per route
│   │   ├── index.js
│   │   ├── healthRoutes.js
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── stokRoutes.js
│   │   ├── kasirRoutes.js
│   │   ├── transaksiRoutes.js
│   │   ├── laporanRoutes.js
│   │   ├── kasRoutes.js
│   │   ├── tutupKasRoutes.js
│   │   ├── jadwalRoutes.js
│   │   └── settingsRoutes.js
│   ├── utils/
│   │   ├── AppError.js           # Custom error class dengan statusCode & errorCode
│   │   ├── response.js           # Helper sendSuccess / sendError envelope seragam
│   │   ├── asyncHandler.js       # Wrapper try/catch async controller
│   │   ├── dateTime.js           # Helper Asia/Jakarta (YYYY-MM-DD, HH:mm, date ranges)
│   │   └── mappers.js            # Konversi row snake_case DB -> object camelCase API
│   ├── app.js                    # Setup Express, CORS, Helmet, JSON parser, routes, error handler
│   └── server.js                 # Bootstrap server & graceful shutdown pool DB
├── .env.example
├── .gitignore
└── package.json
```

---

## 2. Alur Eksekusi Phase-Gated

### Phase 0 — SOT & Database Design *(Status: Selesai Draft — Menunggu Approval)*
- **Output:**
  - `sot_backend/database/demoData.sql`
  - `sot_backend/docs/prd.md`
  - `sot_backend/docs/implementation_plan.md`
  - `sot_backend/docs/API_SPECH.md`
  - `sot_backend/agent.md`
  - `D:\kantinku\EXECUTION_PROMPT_BACKEND_PHASE_1.md`
- **Gate 0:** User menyetujui skema tabel, daftar endpoint, dan kontrak arsitektur sebelum menulis kode `src/*`.

### Phase 1 — Project Foundation & Database Setup
- **Scope:**
  - Inisialisasi `package.json` (`express`, `mysql2`, `dotenv`, `cors`, `helmet`, `jsonwebtoken`, `bcryptjs`, `morgan`, dev: `nodemon`).
  - Setup `.env.example`, `.gitignore`, `src/config/env.js`, `src/config/db.js` (connection pool `mysql2/promise` + helper `withTransaction(fn)`).
  - Setup `src/utils/AppError.js`, `response.js`, `asyncHandler.js`, `dateTime.js`, `mappers.js`.
  - Setup `src/middleware/errorMiddleware.js` (404 & global error handler).
  - Setup `src/app.js`, `src/server.js`, dan endpoint `GET /api/v1/health` (cek koneksi DB via `SELECT 1`).
  - Buat `scripts/seed-passwords.js` untuk mengisi hash bcrypt asli pada 3 akun demo hasil import `demoData.sql`.
- **Done Criteria:** Server hidup tanpa error, `GET /api/v1/health` mengembalikan `200 OK` dengan `database: "connected"`, `demoData.sql` ter-import bersih di MySQL 8+, dan password demo sudah ter-hash bcrypt.
- **Gate 1:** Berhenti dan minta persetujuan user sebelum lanjut Phase 2.

### Phase 2 — Authentication, RBAC & Dashboard (M1, M2, M10 Config Read)
- **Scope:**
  - Middleware `authMiddleware.js` & `permissionMiddleware.js`.
  - **M1 Auth:** `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`, `PATCH /api/v1/auth/profile`, `PATCH /api/v1/auth/password`.
  - **M10 Settings (Read Config untuk FE):** `GET /api/v1/settings/config`.
  - **M2 Dashboard:** `GET /api/v1/dashboard` (KPI harian, Cash vs QR, guru sedang piket, chart 7 hari, produk terlaris, alert stok menipis).
  - Repository dasar yang dibutuhkan Dashboard (`userRepository`, `configRepository`, `jadwalRepository` read-only, `produkKantinRepository` read-only, `produkTitipanRepository` read-only, `transaksiRepository` read-only).
- **Done Criteria:** Login `siti.pj`, `budi.piket`, dan `aminah.piket` berhasil mengeluarkan JWT valid; akun nonaktif ditolak; `passwordHash` tidak pernah bocor; `GET /api/v1/dashboard` ditolak `403` untuk `aminah.piket` (tanpa izin `dashboard`) dan sukses untuk `siti.pj` & `budi.piket`.
- **Gate 2:** Approval user sebelum Phase 3.

### Phase 3 — Master Data Stok & Kasir Inti (M3, M4)
- **Scope:**
  - Helper/middleware cek kunci sesi kas (`sessionLockMiddleware.js` / pengecekan pada service agar tanggal target tervalidasi akurat).
  - **M3A Produk Kantin:** `GET / POST / PUT / DELETE /api/v1/stok/kantin`, `PATCH /api/v1/stok/kantin/:id/adjust`.
  - **M3B Produk Titipan & Mutasi:** `GET / POST / PUT /api/v1/stok/titipan`, `PATCH /api/v1/stok/titipan/:id/toggle-active`, `GET /api/v1/stok/titipan/mutasi`, `POST /api/v1/stok/titipan/:id/mutasi` (validasi split bagi hasil & transaksi atomik untuk mutasi `KEMBALI`/`MASUK`/`KURANG`).
  - **M4 Kasir Checkout:** `POST /api/v1/kasir/checkout` (nomor otomatis `TRX-YYYYMMDD-XXXX`, row lock `FOR UPDATE`, potong stok Kantin & Titipan terpisah, tambah `terjual`, snapshot `transaksi_items`, auto-insert `kas_mutasi` bila `CASH` — seluruhnya dalam 1 transaksi SQL).
- **Done Criteria:** Checkout campuran Kantin + Titipan menghasilkan 1 struk, stok kedua tabel berkurang akurat, `terjual` titipan bertambah, `kas_mutasi` otomatis tercatat untuk `CASH` dan tidak tercatat untuk `QR`, serta rollback sempurna saat stok kurang/uang kurang.
- **Gate 3:** Approval user sebelum Phase 4.

### Phase 4 — Operasional & Kontrol (M5, M7, M8, M9)
- **Scope:**
  - **M5 Riwayat Transaksi:** `GET /api/v1/transaksi` (search & date filter), `GET /api/v1/transaksi/:id`, `POST /api/v1/transaksi/:id/cancel` (wajib alasan, transaksi atomik rollback stok + kurangi `terjual` + koreksi kas `KAS_KELUAR` jika `CASH`, blokir untuk `GURU_PIKET` saat sesi terkunci).
  - **M7 Pengelolaan Kas:** `GET /api/v1/kas` (mutasi + ringkasan `saldo`, `totalMasuk`, `totalKeluar`), `POST /api/v1/kas` (manual `SALDO_AWAL` / `KAS_MASUK` / `KAS_KELUAR` / `PENGAMBILAN`).
  - **M8 Tutup Kas & Session Lock:** `GET /api/v1/tutup-kas/summary`, `GET /api/v1/tutup-kas`, `GET /api/v1/tutup-kas/locks/:tanggal`, `GET /api/v1/tutup-kas/logs`, `POST /api/v1/tutup-kas` (simpan + kunci sesi + log), `POST /api/v1/tutup-kas/reopen` (PJ only + alasan wajib + log), `PATCH /api/v1/tutup-kas/:id/review` (PJ only).
  - **M9 Jadwal Guru Piket:** `GET /api/v1/jadwal`, `GET /api/v1/jadwal/active`, `POST /api/v1/jadwal`, `PUT /api/v1/jadwal/:id`, `DELETE /api/v1/jadwal/:id` (validasi format `HH:mm`, `jamMulai < jamSelesai`, anti-tabrakan jam).
- **Done Criteria:** Siklus penuh checkout → kas keluar → batal transaksi → tutup kas → sesi terkunci memblokir `GURU_PIKET` → `GURU_PJ` buka kembali sesi dengan alasan → tutup ulang terverifikasi 100% sesuai rumus dan audit trail lengkap.
- **Gate 4:** Approval user sebelum Phase 5.

### Phase 5 — Laporan, Pengaturan Penuh & Final Verification (M6, M10)
- **Scope:**
  - **M6 Laporan Penjualan:** `GET /api/v1/laporan?periode=harian|mingguan|bulanan|tahunan&refDate=YYYY-MM-DD`.
  - **M10 Pengaturan (PJ Only):** `PATCH /api/v1/settings/config`, `GET /api/v1/settings/users`, `POST /api/v1/settings/users`, `PUT /api/v1/settings/users/:id`, `PATCH /api/v1/settings/users/:id/toggle-active`, `PATCH /api/v1/settings/users/:id/reset-password`.
  - **End-to-End QA & Hardening:** Uji seluruh endpoint dengan Postman/REST script (happy path + edge cases + unauthorized/forbidden/locked + SQL injection check), cek konsistensi mapping response vs `D:\kantinku\src\types\index.ts`, dokumentasikan panduan integrasi frontend (penggantian adapter `src/services/*`).
- **Done Criteria:** Seluruh checklist verifikasi lulus, tidak ada query non-parameterized, tidak ada `passwordHash` bocor, tidak ada unhandled promise rejection, dan siap diintegrasikan dengan frontend.
- **Gate 5:** Persetujuan rilis / mulai integrasi frontend.
