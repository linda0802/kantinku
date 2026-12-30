# EXECUTION PROMPT — Backend Phase 1 (Project Foundation & Database Setup)

Salin seluruh prompt di bawah ini untuk memulai eksekusi **Phase 1** backend di workspace `D:\kantinku\backend`.

---

```markdown
Kerjakan **Phase 1 — Project Foundation & Database Setup** untuk backend **Sistem Informasi Kantin SDN Kebon Pedes 1 · Kabupaten Bogor** di workspace `D:\kantinku\backend`.

## Referensi Wajib (Source of Truth)
Sebelum menulis kode, baca dokumen berikut secara berurutan:
1. `D:\kantinku\backend\sot_backend\agent.md`
2. `D:\kantinku\backend\sot_backend\database\demoData.sql`
3. `D:\kantinku\backend\sot_backend\docs\prd.md`
4. `D:\kantinku\backend\sot_backend\docs\implementation_plan.md`
5. `D:\kantinku\backend\sot_backend\docs\API_SPECH.md`

## Batasan Keras
- Stack: **Express.js + MySQL 8+ (`mysql2/promise`) — TANPA ORM**.
- Jangan memakai Prisma, Sequelize, TypeORM, Drizzle, Knex, atau query builder lainnya.
- Kerjakan **HANYA Phase 1**. Jangan mulai implementasi Auth, Dashboard, Stok, Kasir, Transaksi, Kas, Tutup Kas, Jadwal, Laporan, atau Settings (itu masuk Phase 2+).
- Jangan mengubah file apa pun di folder frontend `D:\kantinku\src` atau `D:\kantinku\sot`.

## Langkah Eksekusi Phase 1

### 1. Inspect Environment & Workspace
- Pastikan isi folder `D:\kantinku\backend` (seharusnya berisi `sot_backend/`).
- Cek versi Node.js (`node -v`), npm (`npm -v`), dan ketersediaan MySQL (`mysql --version` jika ada di PATH).

### 2. Setup `package.json`, `.gitignore`, dan `.env.example`
- Inisialisasi `package.json` (`type: "module"` atau CommonJS konsisten; rekomendasikan ESM `"type": "module"`).
- Install dependencies:
  - Runtime: `express`, `mysql2`, `dotenv`, `cors`, `helmet`, `jsonwebtoken`, `bcryptjs`, `morgan`
  - Dev: `nodemon`
- Tambahkan script di `package.json`:
  - `"dev": "nodemon src/server.js"`
  - `"start": "node src/server.js"`
  - `"seed:passwords": "node scripts/seed-passwords.js"`
- Buat `.gitignore` (`node_modules/`, `.env`, `*.log`).
- Buat `.env.example` berisi:
  - `NODE_ENV=development`
  - `PORT=3001`
  - `DB_HOST=127.0.0.1`
  - `DB_PORT=3306`
  - `DB_USER=root`
  - `DB_PASSWORD=`
  - `DB_NAME=kantinku_db`
  - `JWT_SECRET=ganti_dengan_secret_acak_panjang_minimal_32_karakter`
  - `JWT_EXPIRES_IN=12h`
  - `CORS_ORIGIN=http://localhost:5173`
  - `APP_TIMEZONE=Asia/Jakarta`
- Buat `.env` lokal dari `.env.example` (jika belum ada) tanpa menyertakan kredensial sensitif di git.

### 3. Struktur Dasar & Utilities
Buat struktur folder modular sesuai `sot_backend/docs/implementation_plan.md`:
- `src/config/env.js` — load `dotenv`, parse port/db/cors/jwt, validasi `JWT_SECRET` minimal tidak kosong (wajib ketat di `production`).
- `src/config/db.js` — `mysql2/promise` connection pool (`connectionLimit: 10`, `timezone: '+07:00'`, `charset: 'utf8mb4'`), fungsi `pingDatabase()` (`SELECT 1`), dan helper `withTransaction(callback)` (`getConnection` → `beginTransaction` → `commit` / `rollback` → `release` di `finally`).
- `src/utils/AppError.js` — custom error class dengan `statusCode`, `code`, `details`.
- `src/utils/response.js` — helper `sendSuccess(res, { statusCode, message, data, meta })` dan `sendError(res, { statusCode, message, code, details })` mengikuti envelope `{ success, message, data, meta }`.
- `src/utils/asyncHandler.js` — wrapper async route handler.
- `src/utils/dateTime.js` — helper tanggal & jam `Asia/Jakarta` (`getTodayJakarta()`, `getCurrentHHmmJakarta()`, `toJakartaDateString()`).
- `src/utils/mappers.js` — siapkan kerangka/helper mapping dasar (tanpa menambahkan logika modul Phase 2+).

### 4. Middleware Dasar, App, Server, dan Health Check
- `src/middleware/errorMiddleware.js` — `notFoundHandler` (`404`) dan `errorHandler` global (envelope seragam, jangan bocorkan stack trace saat `NODE_ENV=production`).
- `src/controllers/healthController.js` — panggil `pingDatabase()`, kembalikan `200 OK` jika DB terkoneksi atau `503 Service Unavailable` jika DB gagal dihubungi.
- `src/routes/healthRoutes.js` — daftarkan `GET /health`.
- `src/routes/index.js` — mount `/health` (akan jadi pusat seluruh routes di `/api/v1`).
- `src/app.js` — pasang `helmet()`, `cors({ origin, credentials: true })`, `morgan()`, `express.json({ limit: '5mb' })`, mount `/api/v1`, lalu `notFoundHandler` dan `errorHandler`.
- `src/server.js` — bootstrap Express listen di `PORT` + graceful shutdown (`SIGINT`/`SIGTERM`) menutup HTTP server dan `pool.end()`.

### 5. Skrip Pengisi Hash Password Demo
- Buat `scripts/seed-passwords.js` menggunakan `bcryptjs` (salt rounds `10`) dan query parameterized `UPDATE users SET password_hash = ? WHERE username = ?` untuk memperbarui password 3 akun demo dari `demoData.sql`:
  - `siti.pj` → `kantin123`
  - `budi.piket` → `piket123`
  - `aminah.piket` → `piket123`

## Checklist Verifikasi Phase 1
1. Import `sot_backend/database/demoData.sql` ke MySQL 8+ (jika MySQL lokal aktif) dan pastikan seluruh 13 tabel terbentuk tanpa error sintaks / *reserved keyword*.
2. Jalankan `npm run seed:passwords` dan pastikan `password_hash` 3 akun demo sudah berubah menjadi hash bcrypt (`$2a$` / `$2b$`).
3. Jalankan server (`npm start` atau `npm run dev`) tanpa error.
4. Uji `GET http://localhost:3001/api/v1/health`:
   - `200 OK`
   - JSON mengikuti envelope `{ success: true, message, data: { status: "ok", service: "si-kantin-backend", database: "connected", timestamp }, meta: null }`.
5. Uji route tidak ada (mis. `GET http://localhost:3001/api/v1/tidak-ada`) mengembalikan `404` dengan envelope `{ success: false, message, data: null, meta: { code: "NOT_FOUND", details: null } }`.
6. Pastikan tidak ada ORM terpasang di `package.json` dan tidak ada query SQL tanpa placeholder `?`.

## Stop Condition (Strict Phase Gate)
Setelah verifikasi Phase 1 selesai:
1. Tampilkan ringkasan singkat file yang dibuat & hasil verifikasi.
2. **BERHENTI.** Jangan lanjut ke Phase 2 sebelum mendapat persetujuan eksplisit dari user.
```
