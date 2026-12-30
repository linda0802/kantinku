# Agent Guidelines — Backend Sistem Informasi Kantin

1. **Tanpa ORM:** Gunakan `mysql2/promise` dengan parameterized query (`?`). Dilarang interpolasi string langsung ke SQL.
2. **Pemisahan Layer:**
   - `routes/` -> definisi path + auth/permission/validation/session-lock middleware.
   - `controllers/` -> parsing HTTP request + panggil service + kirim envelope response.
   - `services/` -> validasi domain, business logic, dan orkestrasi transaksi DB via `withTransaction`.
   - `repositories/` -> query SQL murni (menerima opsional `conn` untuk ikut transaksi).
3. **Keamanan Data:**
   - `password_hash` / `passwordHash` **tidak pernah** dikembalikan ke client.
   - Akun nonaktif ditolak pada login dan setiap request terproteksi (`authMiddleware` membaca ulang status user dari DB).
   - `GURU_PIKET` diblokir (`423 SESSION_LOCKED`) saat mencoba operasi tulis pada tanggal yang sesi kasnya terkunci.
4. **Timezone Konsisten:** Seluruh helper tanggal dan jam menggunakan `Asia/Jakarta`.
5. **Konsistensi Envelope:** Gunakan `sendSuccess` / `sendError` dan `AppError` terpusat.
