# agent.md — Kontrak Kerja Agen Backend
**Proyek:** Backend Sistem Informasi Kantin — SDN Kebon Pedes 1 · Kabupaten Bogor  
**Tech Stack:** Node.js + Express.js + MySQL 8+ (`mysql2/promise`) — **Tanpa ORM**  
**Root Workspace Backend:** `D:\kantinku\backend`  
**Referensi Frontend:** `D:\kantinku`

---

## 1. Urutan Prioritas Source of Truth (SOT)
Jika terdapat perbedaan informasi antar dokumen, gunakan urutan prioritas berikut dari tertinggi ke terendah:
1. `sot_backend/database/demoData.sql` — kebenaran mutlak skema tabel, nama kolom, constraint, dan seed data MySQL.
2. `sot_backend/docs/API_SPECH.md` — kontrak mutlak endpoint `/api/v1/*`, envelope respons, status code, dan payload JSON.
3. `sot_backend/docs/prd.md` — kebutuhan bisnis, rumus rekonsiliasi, RBAC, dan NFR.
4. `sot_backend/docs/implementation_plan.md` — arsitektur folder modular dan pembagian phase.
5. `D:\kantinku\src\types\index.ts` & `D:\kantinku\src\services\*` — referensi perilaku eksisting frontend.

---

## 2. Aturan Wajib (Non-Negotiable)
1. **Strict Phase Gate:** Kerjakan **hanya** phase yang telah disetujui user. Setelah menyelesaikan 1 phase, lakukan verifikasi, sajikan laporan singkat, lalu **BERHENTI** menunggu persetujuan eksplisit sebelum lanjut ke phase berikutnya.
2. **Pemisahan Layer Tegas:**
   - `routes/` → definisi endpoint & pemasangan middleware auth/permission.
   - `controllers/` → baca `req`, panggil `service`, kirim response envelope via helper `utils/response.js`. **Dilarang menulis query SQL atau logika bisnis di controller.**
   - `services/` → seluruh validasi domain, aturan bisnis, RBAC contextual (session lock), dan orkestrasi `withTransaction`.
   - `repositories/` → seluruh query MySQL parameterized & mapping row `snake_case` → `camelCase`. **Dilarang menulis logika HTTP (`res`/`req`) di repository.**
3. **Parameterized Query 100%:** Wajib gunakan placeholder `?` melalui `pool.execute(sql, params)` atau `conn.execute(sql, params)`.
4. **Transaksi SQL untuk Operasi Kritis:** Wajib gunakan `withTransaction` (`beginTransaction` → `commit` / `rollback` → `release`) pada:
   - Checkout kasir (`POST /api/v1/kasir/checkout`) + `SELECT ... FOR UPDATE`.
   - Pembatalan transaksi (`POST /api/v1/transaksi/:id/cancel`) + rollback stok + koreksi kas.
   - Mutasi stok titipan (`POST /api/v1/stok/titipan/:id/mutasi`).
   - Simpan tutup kas + aktifkan kunci sesi + log (`POST /api/v1/tutup-kas`).
   - Buka kembali sesi kas + log (`POST /api/v1/tutup-kas/reopen`).
   - Update nama user yang ikut menyinkronkan `jadwal_piket.guru_nama`.
   - Create/update permissions di `user_permissions`.
5. **Standard Response Envelope:** Setiap respons (sukses maupun error) wajib berbentuk `{ success, message, data, meta }`.
6. **Keamanan Password & Token:** Gunakan `bcryptjs` (rounds ≥ 10) dan JWT dengan secret dari `.env`. Jangan pernah mengirim `password_hash` / `passwordHash` dalam respons API mana pun.
7. **Penegakan Kunci Sesi Kas Server-Side:** `GURU_PIKET` wajib ditolak dengan HTTP `423 Locked` (`code: 'CASH_SESSION_LOCKED'`) saat mencoba aksi tulis pada `stok`, `kasir`, `transaksi/:id/cancel`, `kas`, dan `tutup-kas` pada tanggal sesi yang terkunci. `GURU_PJ` tetap diizinkan.
8. **Zona Waktu Konsisten:** Gunakan `Asia/Jakarta` (`+07:00`) untuk semua logika tanggal (`trx_date`, `entry_date`, `session_date`, penomoran `TRX-YYYYMMDD-XXXX`, dan shift aktif).
9. **Integritas Bagi Hasil:** Selalu validasi `bagianPemilik + bagianKantin === hargaJual` untuk produk titipan dan simpan snapshot nilainya di `transaksi_items`.

---

## 3. Larangan Keras (Hard Prohibitions)
- **DILARANG** menggunakan ORM atau query builder berat (Prisma, Sequelize, TypeORM, Drizzle, Knex, Mongoose, dll.). Gunakan murni `mysql2/promise`.
- **DILARANG** menggunakan string concatenation atau template literal yang menyisipkan input user ke dalam query SQL.
- **DILARANG** menambah role di luar `GURU_PJ` dan `GURU_PIKET`.
- **DILARANG** menambah fitur di luar scope (supplier, bahan baku, PO, absensi, penggajian, payment gateway otomatis).
- **DILARANG** menyimpan kredensial DB atau `JWT_SECRET` secara hardcoded di source code (selalu baca dari `.env`).
- **DILARANG** membocorkan stack trace / SQL raw error ke client saat `NODE_ENV=production`.
- **DILARANG** melompati phase atau memodifikasi file frontend `D:\kantinku` kecuali user meminta integrasi secara eksplisit.

---

## 4. Checklist Verifikasi Setiap Akhir Phase
1. `node --check` atau startup server (`npm run dev` / `node src/server.js`) berjalan tanpa syntax/runtime error.
2. Endpoint yang dibuat pada phase aktif sudah diuji (happy path + kasus error utama + auth/RBAC jika relevan).
3. Tidak ada `passwordHash` bocor di JSON response.
4. Tidak ada query SQL tanpa placeholder `?`.
5. Tidak ada file di luar scope phase aktif yang ikut diubah.

---

## 5. Format Laporan Akhir Phase
1. **Ringkasan Pekerjaan:** daftar file baru/diubah dan endpoint yang selesai.
2. **Hasil Verifikasi:** status startup server, DB, dan hasil uji endpoint singkat.
3. **Catatan/Risiko (jika ada):** misal placeholder env atau keterbatasan pengujian.
4. **Permintaan Approval:** berhenti dan minta persetujuan eksplisit user sebelum lanjut ke phase berikutnya.
