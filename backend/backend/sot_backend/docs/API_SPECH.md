# API Specification — Sistem Informasi Kantin (`/api/v1`)

## Response Envelope
Success:
```json
{
  "success": true,
  "message": "OK",
  "data": {}
}
```
Error:
```json
{
  "success": false,
  "message": "Pesan error",
  "error": {
    "code": "ERROR_CODE",
    "details": null
  }
}
```

## Daftar Endpoint
- `GET /api/v1/health` — Cek status server & koneksi DB (`SELECT 1`).
- **M1 Auth**
  - `POST /api/v1/auth/login`
  - `GET /api/v1/auth/me`
  - `POST /api/v1/auth/logout`
  - `PATCH /api/v1/auth/profile`
  - `PATCH /api/v1/auth/password`
- **M2 Dashboard** (`permission: dashboard`)
  - `GET /api/v1/dashboard?tanggal=YYYY-MM-DD`
- **M3A Stok Kantin** (`permission: stok`)
  - `GET /api/v1/stok/kantin`
  - `POST /api/v1/stok/kantin`
  - `PUT /api/v1/stok/kantin/:id`
  - `DELETE /api/v1/stok/kantin/:id`
  - `PATCH /api/v1/stok/kantin/:id/adjust`
- **M3B Stok Titipan** (`permission: stok`)
  - `GET /api/v1/stok/titipan`
  - `POST /api/v1/stok/titipan`
  - `PUT /api/v1/stok/titipan/:id`
  - `PATCH /api/v1/stok/titipan/:id/toggle-active`
  - `GET /api/v1/stok/titipan/mutasi`
  - `POST /api/v1/stok/titipan/:id/mutasi`
- **M4 Kasir** (`permission: kasir`)
  - `POST /api/v1/kasir/checkout`
- **M5 Transaksi** (`permission: transaksi`)
  - `GET /api/v1/transaksi`
  - `GET /api/v1/transaksi/:id`
  - `POST /api/v1/transaksi/:id/cancel`
- **M6 Laporan** (`permission: laporan`)
  - `GET /api/v1/laporan?periode=harian|mingguan|bulanan|tahunan&refDate=YYYY-MM-DD`
- **M7 Kas** (`permission: kas`)
  - `GET /api/v1/kas`
  - `POST /api/v1/kas`
- **M8 Tutup Kas** (`permission: tutup_kas`)
  - `GET /api/v1/tutup-kas/summary?tanggal=YYYY-MM-DD`
  - `GET /api/v1/tutup-kas`
  - `GET /api/v1/tutup-kas/locks/:tanggal`
  - `GET /api/v1/tutup-kas/logs`
  - `POST /api/v1/tutup-kas`
  - `POST /api/v1/tutup-kas/reopen` (`GURU_PJ` only)
  - `PATCH /api/v1/tutup-kas/:id/review` (`GURU_PJ` only)
- **M9 Jadwal Piket** (`permission: jadwal`)
  - `GET /api/v1/jadwal`
  - `GET /api/v1/jadwal/active`
  - `POST /api/v1/jadwal`
  - `PUT /api/v1/jadwal/:id`
  - `DELETE /api/v1/jadwal/:id`
- **M10 Settings**
  - `GET /api/v1/settings/config` (authenticated)
  - `PATCH /api/v1/settings/config` (`GURU_PJ` only)
  - `GET /api/v1/settings/users` (`GURU_PJ` only)
  - `POST /api/v1/settings/users` (`GURU_PJ` only)
  - `PUT /api/v1/settings/users/:id` (`GURU_PJ` only)
  - `PATCH /api/v1/settings/users/:id/toggle-active` (`GURU_PJ` only)
  - `PATCH /api/v1/settings/users/:id/reset-password` (`GURU_PJ` only)
