# Backend Sistem Informasi Kantin
**Unit:** SDN Kebon Pedes 1 · Kabupaten Bogor  
**Tech Stack:** Node.js (≥ 18) + Express.js + MySQL 8+ (`mysql2/promise`) — Tanpa ORM

## Struktur Proyek
- `sot_backend/` — Source of Truth dokumen (`prd.md`, `implementation_plan.md`, `API_SPECH.md`, `agent.md`) & skema SQL (`database/demoData.sql`).
- `scripts/seed-passwords.js` — Script pengisi hash bcrypt untuk 3 akun demo.
- `src/config/` — Loader `.env` dan connection pool `mysql2/promise` + `withTransaction()`.
- `src/middleware/` — JWT auth (fresh DB lookup), RBAC role/permission, session lock, validasi, dan global error handler.
- `src/repositories/` — Query SQL parameterized murni.
- `src/services/` — Validasi domain, business logic, dan orkestrasi transaksi.
- `src/controllers/` — HTTP adapter & envelope seragam.
- `src/routes/` — Registrasi seluruh endpoint `/api/v1/*`.
- `src/utils/` — `AppError`, `response`, `asyncHandler`, `dateTime` (`Asia/Jakarta`), dan `mappers` (`snake_case` → `camelCase`).
- `tests/` — Test otomatis (`npm test`).

## Instalasi & Menjalankan Lokal
1. Install dependency:
   ```bash
   npm install
   ```
2. Salin konfigurasi environment dan sesuaikan kredensial MySQL & `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. Import database & seed awal ke MySQL 8+:
   ```bash
   mysql -u root -p < sot_backend/database/demoData.sql
   ```
4. Isi hash bcrypt asli untuk 3 akun demo:
   ```bash
   npm run seed:passwords
   ```
5. Jalankan server:
   ```bash
   npm run dev
   ```
6. Verifikasi health check:
   ```bash
   GET http://localhost:3000/api/v1/health
   ```

## Akun Demo (Default dari `.env.example`)
| Username | Role | Password Default | Akses Dashboard |
| --- | --- | --- | --- |
| `siti.pj` | `GURU_PJ` | `pj123456` | Ya (semua modul + settings + reopen/review) |
| `budi.piket` | `GURU_PIKET` | `piket123456` | Ya (tanpa settings) |
| `aminah.piket` | `GURU_PIKET` | `piket123456` | Tidak (`403 FORBIDDEN_PERMISSION`) |

## Panduan Integrasi Frontend
1. Arahkan base URL HTTP client frontend ke `http://localhost:3000/api/v1`.
2. Simpan `data.token` hasil `POST /api/v1/auth/login` dan kirim pada header `Authorization: Bearer <token>`.
3. Saat aplikasi startup, panggil `GET /api/v1/auth/me` dan `GET /api/v1/settings/config`.
4. Gunakan field `success`, `message`, `data`, dan `error.code` dari response envelope; tangani HTTP `401` (redirect login), `403` (izin tidak cukup), dan `423` (`SESSION_LOCKED` saat sesi kas ditutup).
5. Seluruh properti response sudah berbentuk `camelCase`.

## Pengujian
```bash
npm test
```
