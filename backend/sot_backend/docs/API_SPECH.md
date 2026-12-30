# API Specification — Sistem Informasi Kantin
**Base URL:** `http://localhost:3001/api/v1`  
**Content-Type:** `application/json`  
**Autentikasi:** `Authorization: Bearer <jwt_token>` *(kecuali `GET /health` dan `POST /auth/login`)*  
**Zona Waktu Default:** `Asia/Jakarta` (`+07:00`)  
**Konvensi Field:** Database MySQL memakai `snake_case` (`demoData.sql`); API JSON memakai `camelCase` agar 100% selaras dengan `D:\kantinku\src\types\index.ts`.

---

## 1. Standard Response Envelope
Seluruh endpoint (sukses maupun error) **wajib** menggunakan envelope berikut:

### Respons Sukses
```json
{
  "success": true,
  "message": "Operasi berhasil.",
  "data": {},
  "meta": null
}
```
*(Pada endpoint daftar/ringkasan, `meta` berisi informasi tambahan seperti `total`, `date`, `periode`, `saldo`, dll.)*

### Respons Error
```json
{
  "success": false,
  "message": "Pesan error yang ramah pengguna.",
  "data": null,
  "meta": {
    "code": "VALIDATION_ERROR",
    "details": null
  }
}
```

### HTTP Status Codes
| Kode | Arti | Penggunaan |
| --- | --- | --- |
| `200` | OK | GET, PUT, PATCH, DELETE, action berhasil |
| `201` | Created | POST membuat resource baru (produk, transaksi, user, jadwal, mutasi, tutup kas) |
| `400` | Bad Request | Validasi input gagal, stok kurang, bagi hasil tidak cocok, jadwal tidak valid |
| `401` | Unauthorized | Token tidak ada, kedaluwarsa, tidak valid, atau kredensial login salah |
| `403` | Forbidden | Akun nonaktif atau tidak memiliki role/permission yang dibutuhkan |
| `404` | Not Found | Endpoint atau ID resource tidak ditemukan |
| `409` | Conflict | Duplikasi `username`, jadwal bentrok, transaksi sudah dibatalkan |
| `423` | Locked | Aksi tulis ditolak untuk `GURU_PIKET` karena sesi kas sedang terkunci |
| `500` | Internal Server Error | Kesalahan tak terduga di server atau database |

### Kode Error Bisnis (`meta.code`)
- `VALIDATION_ERROR`, `AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS`, `ACCOUNT_INACTIVE`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `INSUFFICIENT_STOCK`, `INSUFFICIENT_PAYMENT`, `INVALID_SPLIT_AMOUNT`, `SCHEDULE_CONFLICT`, `ALREADY_CANCELLED`, `CASH_SESSION_LOCKED`, `DATABASE_ERROR`, `INTERNAL_ERROR`.

---

## 2. Health Check

### `GET /api/v1/health` *(Publik)*
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Server backend Kantinku sehat.",
  "data": {
    "status": "ok",
    "service": "si-kantin-backend",
    "database": "connected",
    "timestamp": "2026-12-25T16:15:00.000+07:00"
  },
  "meta": null
}
```

---

## 3. Autentikasi & Profil Sendiri (M1)

### `POST /api/v1/auth/login` *(Publik)*
**Request:**
```json
{
  "username": "budi.piket",
  "password": "piket123"
}
```
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "u-piket-1",
      "username": "budi.piket",
      "nama": "Pak Budi Santoso",
      "role": "GURU_PIKET",
      "fotoUrl": null,
      "aktif": true,
      "permissions": ["dashboard", "kasir", "tutup_kas", "stok"],
      "createdAt": "2026-12-25T16:00:00.000Z"
    }
  },
  "meta": null
}
```

### `GET /api/v1/auth/me` *(Auth)*
Mengembalikan `PublicUser` terbaru dari database (termasuk perubahan `permissions` atau `aktif`).

### `POST /api/v1/auth/logout` *(Auth)*
**Response `200 OK`:** `{ "success": true, "message": "Logout berhasil.", "data": true, "meta": null }`

### `PATCH /api/v1/auth/profile` *(Auth)*
**Request:**
```json
{
  "nama": "Pak Budi Santoso, S.Pd.",
  "fotoUrl": null
}
```
*(Kirim `fotoUrl: null` untuk menghapus foto profil; omit field jika tidak berubah. Menyinkronkan `jadwal_piket.guru_nama`.)*

### `PATCH /api/v1/auth/password` *(Auth)*
**Request:**
```json
{
  "oldPassword": "piket123",
  "newPassword": "passwordBaru123"
}
```
**Response `200 OK`:** `data: true`.

---

## 4. Dashboard (M2)
*Akses: `GURU_PJ` atau izin `dashboard`.*

### `GET /api/v1/dashboard`
Query opsional: `date=YYYY-MM-DD` (default hari ini WIB).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Ringkasan dashboard berhasil dimuat.",
  "data": {
    "tanggal": "2026-12-25",
    "totalPenjualan": 13000,
    "jumlahTransaksi": 2,
    "totalCash": 10000,
    "totalQr": 3000,
    "cashPct": 77,
    "qrPct": 23,
    "produkTersedia": 7,
    "jumlahProdukKantin": 5,
    "jumlahProdukTitipan": 2,
    "piketAktif": {
      "id": "jp-today-2",
      "tanggal": "2026-12-25",
      "jamMulai": "12:00",
      "jamSelesai": "19:30",
      "guruId": "u-piket-2",
      "guruNama": "Ibu Aminah"
    },
    "piketHariIni": [
      {
        "id": "jp-today-1",
        "tanggal": "2026-12-25",
        "jamMulai": "07:00",
        "jamSelesai": "12:00",
        "guruId": "u-piket-1",
        "guruNama": "Pak Budi Santoso"
      },
      {
        "id": "jp-today-2",
        "tanggal": "2026-12-25",
        "jamMulai": "12:00",
        "jamSelesai": "19:30",
        "guruId": "u-piket-2",
        "guruNama": "Ibu Aminah"
      }
    ],
    "lowStockItems": [
      { "id": "pk-4", "nama": "Susu UHT Kotak", "tipe": "KANTIN", "stok": 3, "minStok": 6 },
      { "id": "pk-5", "nama": "Biskuit Cokelat", "tipe": "KANTIN", "stok": 2, "minStok": 5 }
    ],
    "chartData": [
      { "tanggal": "2026-12-19", "hari": "Sab", "total": 0 },
      { "tanggal": "2026-12-25", "hari": "Jum", "total": 13000 }
    ],
    "topProducts": [
      { "produkId": "pk-1", "nama": "Roti Goreng", "tipe": "KANTIN", "qty": 2, "omzet": 6000 }
    ]
  },
  "meta": null
}
```

---

## 5. Manajemen Stok (M3)
*Akses baca: `GURU_PJ`, izin `stok`, atau izin `kasir` (karena kasir butuh daftar produk).*  
*Akses tulis: `GURU_PJ` atau izin `stok`. Ditolak `423 Locked` untuk `GURU_PIKET` saat sesi kas hari ini terkunci.*

### 5A. Produk Kantin

#### `GET /api/v1/stok/kantin`
Query opsional: `search`, `kategori`.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Daftar produk kantin berhasil dimuat.",
  "data": [
    {
      "id": "pk-1",
      "nama": "Roti Goreng",
      "kategori": "Makanan",
      "hargaJual": 3000,
      "stok": 24,
      "minStok": 5,
      "fotoUrl": null,
      "updatedAt": "2026-12-25T16:00:00.000Z"
    }
  ],
  "meta": { "total": 5 }
}
```

#### `POST /api/v1/stok/kantin`
**Request:**
```json
{
  "nama": "Lemper Ayam",
  "kategori": "Makanan",
  "hargaJual": 2500,
  "stok": 20,
  "minStok": 5,
  "fotoUrl": null
}
```
**Response `201 Created`:** objek `ProdukKantin`.

#### `PUT /api/v1/stok/kantin/:id`
**Request:** sama seperti `POST` (`fotoUrl: null` untuk hapus foto; omit jika tidak diubah).  
**Response `200 OK`:** objek `ProdukKantin`.

#### `DELETE /api/v1/stok/kantin/:id`
**Response `200 OK`:** `data: true`. *(Histori `transaksi_items` tetap aman karena tidak memakai FK tunggal ke `produk_kantin`.)*

#### `PATCH /api/v1/stok/kantin/:id/adjust`
**Request:** `{ "delta": 10 }` *(boleh negatif; stok akhir tidak boleh `< 0`).*  
**Response `200 OK`:** objek `ProdukKantin` terbaru.

### 5B. Produk Titipan & Mutasi

#### `GET /api/v1/stok/titipan`
Query opsional: `activeOnly=true|false`, `search`.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Daftar produk titipan berhasil dimuat.",
  "data": [
    {
      "id": "pt-1",
      "nama": "Bolu Titipan",
      "namaPemilik": "Ibu Wati",
      "hargaJual": 3000,
      "bagianPemilik": 2500,
      "bagianKantin": 500,
      "stok": 15,
      "minStok": 4,
      "terjual": 0,
      "dikembalikan": 0,
      "aktif": true,
      "updatedAt": "2026-12-25T16:00:00.000Z"
    }
  ],
  "meta": { "total": 2 }
}
```

#### `POST /api/v1/stok/titipan`
**Request:** *(wajib `bagianPemilik + bagianKantin === hargaJual`)*
```json
{
  "nama": "Pastel Titipan",
  "namaPemilik": "Ibu Ani",
  "hargaJual": 3000,
  "bagianPemilik": 2500,
  "bagianKantin": 500,
  "stok": 12,
  "minStok": 4
}
```
**Response `201 Created`:** objek `ProdukTitipan`.

#### `PUT /api/v1/stok/titipan/:id`
Update field sama seperti `POST` (`terjual`, `dikembalikan`, `aktif` tidak diubah lewat endpoint ini).

#### `PATCH /api/v1/stok/titipan/:id/toggle-active`
Membalik status `aktif` (`1 ↔ 0`). **Response `200 OK`:** objek `ProdukTitipan` terbaru.

#### `GET /api/v1/stok/titipan/mutasi`
Query opsional: `produkId`.  
**Response `200 OK`:** array `MutasiTitipan` (`id`, `produkId`, `tipe`, `qty`, `catatan`, `tanggal`, `userId`).

#### `POST /api/v1/stok/titipan/:id/mutasi`
**Request:**
```json
{
  "tipe": "KEMBALI",
  "qty": 3,
  "catatan": "Sisa sore dikembalikan ke Ibu Wati"
}
```
*(Tipe: `MASUK` | `KURANG` | `KEMBALI`. Untuk `KURANG` / `KEMBALI`, wajib `qty <= stok`.)*  
**Response `201 Created`:** objek `ProdukTitipan` terbaru (dan `meta.mutasi` berisi record `MutasiTitipan` yang baru dibuat).

---

## 6. Kasir / Checkout (M4)
*Akses: `GURU_PJ` atau izin `kasir`. Ditolak `423 Locked` untuk `GURU_PIKET` saat sesi kas hari ini terkunci.*

### `POST /api/v1/kasir/checkout`
Memproses campuran produk `KANTIN` & `TITIPAN` dalam **1 nomor transaksi** (`TRX-YYYYMMDD-XXXX`) di dalam 1 transaksi SQL (`SELECT ... FOR UPDATE`).

**Request:**
```json
{
  "entries": [
    { "produkId": "pk-1", "tipe": "KANTIN", "qty": 2 },
    { "produkId": "pt-1", "tipe": "TITIPAN", "qty": 1 }
  ],
  "metode": "CASH",
  "uangDiterima": 10000
}
```
*(Untuk `metode: "QR"`, `uangDiterima` boleh dikosongkan / `null`.)*

**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Transaksi berhasil disimpan.",
  "data": {
    "id": "trx-1766654100000-a1b2",
    "nomor": "TRX-20261225-0001",
    "tanggal": "2026-12-25T16:15:00.000+07:00",
    "guruId": "u-piket-1",
    "guruNama": "Pak Budi Santoso",
    "items": [
      {
        "produkId": "pk-1",
        "tipe": "KANTIN",
        "nama": "Roti Goreng",
        "qty": 2,
        "hargaSatuan": 3000,
        "subtotal": 6000
      },
      {
        "produkId": "pt-1",
        "tipe": "TITIPAN",
        "nama": "Bolu Titipan",
        "qty": 1,
        "hargaSatuan": 3000,
        "subtotal": 3000,
        "bagianPemilik": 2500,
        "bagianKantin": 500
      }
    ],
    "total": 9000,
    "metode": "CASH",
    "uangDiterima": 10000,
    "kembalian": 1000,
    "status": "SELESAI",
    "alasanBatal": null,
    "batalOleh": null
  },
  "meta": {
    "autoKasCreated": true
  }
}
```

---

## 7. Riwayat & Pembatalan Transaksi (M5)
*Akses: `GURU_PJ` atau izin `riwayat`.*

### `GET /api/v1/transaksi`
Query opsional: `search`, `date=YYYY-MM-DD`, `status=SELESAI|DIBATALKAN`.  
**Response `200 OK`:** array `Transaksi` (terbaru di atas, masing-masing memuat `items[]`), `meta: { total }`.

### `GET /api/v1/transaksi/:id`
**Response `200 OK`:** objek `Transaksi` lengkap dengan `items[]`.

### `POST /api/v1/transaksi/:id/cancel`
Ditolak `423 Locked` untuk `GURU_PIKET` jika sesi kas hari ini **atau** tanggal transaksi sedang terkunci.

**Request:**
```json
{
  "alasan": "Salah input jumlah barang"
}
```
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Transaksi dibatalkan. Stok dan kas telah dikoreksi.",
  "data": {
    "id": "trx-1766654100000-a1b2",
    "nomor": "TRX-20261225-0001",
    "status": "DIBATALKAN",
    "alasanBatal": "Salah input jumlah barang",
    "batalOleh": "Bu Siti Rahmawati"
  },
  "meta": {
    "kasCorrected": true
  }
}
```
*(Respons sebenarnya memuat seluruh field `Transaksi` lengkap.)*

---

## 8. Laporan Penjualan (M6)
*Akses: `GURU_PJ` atau izin `laporan`.*

### `GET /api/v1/laporan`
Query params:
- `periode`: `harian` | `mingguan` | `bulanan` | `tahunan` *(default: `harian`)*
- `refDate`: `YYYY-MM-DD` *(default: hari ini WIB)*

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Laporan penjualan berhasil dimuat.",
  "data": {
    "periode": "harian",
    "labelPeriode": "Harian (2026-12-25)",
    "transaksi": [],
    "totalPenjualan": 9000,
    "jumlahTransaksi": 1,
    "totalCash": 9000,
    "totalQr": 0,
    "qtyKantin": 2,
    "omzetKantin": 6000,
    "qtyTitipan": 1,
    "omzetTitipan": 3000,
    "totalBagianPemilik": 2500,
    "totalBagianKantin": 500,
    "produkTerlaris": [
      { "produkId": "pk-1", "nama": "Roti Goreng", "tipe": "KANTIN", "qty": 2, "omzet": 6000 },
      { "produkId": "pt-1", "nama": "Bolu Titipan", "tipe": "TITIPAN", "qty": 1, "omzet": 3000 }
    ],
    "perGuru": [
      { "guruId": "u-piket-1", "guruNama": "Pak Budi Santoso", "jumlahTransaksi": 1, "totalPenjualan": 9000 }
    ]
  },
  "meta": { "startDate": "2026-12-25", "endDate": "2026-12-25" }
}
```

---

## 9. Pengelolaan Kas (M7)
*Akses: `GURU_PJ` atau izin `kas`.*

### `GET /api/v1/kas`
Query opsional: `date=YYYY-MM-DD`.  
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Data mutasi kas berhasil dimuat.",
  "data": [
    {
      "id": "km-init",
      "tanggal": "2026-12-25T07:00:00",
      "jenis": "SALDO_AWAL",
      "keterangan": "Saldo awal kas kantin",
      "jumlah": 100000,
      "sumber": "MANUAL",
      "transaksiId": null,
      "userId": "u-pj-1"
    }
  ],
  "meta": {
    "saldo": 100000,
    "totalMasuk": 100000,
    "totalKeluar": 0
  }
}
```

### `POST /api/v1/kas`
Ditolak `423 Locked` untuk `GURU_PIKET` jika sesi kas hari ini atau `tanggal` target terkunci.

**Request:**
```json
{
  "jenis": "KAS_KELUAR",
  "keterangan": "Beli plastik & sedotan",
  "jumlah": 15000,
  "tanggal": "2026-12-25"
}
```
*(Jenis: `SALDO_AWAL` | `KAS_MASUK` | `KAS_KELUAR` | `PENGAMBILAN`.)*  
**Response `201 Created`:** objek `KasMutasi`.

---

## 10. Tutup Kas & Penguncian Sesi (M8)
*Akses baca/tutup: `GURU_PJ` atau izin `tutup_kas`. Endpoint `reopen` dan `review`: **khusus `GURU_PJ`**.*  
*Endpoint `GET /api/v1/tutup-kas/locks/:tanggal` juga boleh diakses user login yang memiliki izin `kasir`/`stok`/`riwayat`/`kas` untuk menampilkan `SessionLockBanner`.*

### `GET /api/v1/tutup-kas/summary`
Query: `tanggal=YYYY-MM-DD` (default hari ini).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Ringkasan tutup kas berhasil dihitung.",
  "data": {
    "tanggal": "2026-12-25",
    "saldoAwal": 100000,
    "penjualanCash": 9000,
    "kasMasukManual": 0,
    "pengeluaran": 15000,
    "pengambilan": 0,
    "uangSeharusnya": 94000,
    "penjualanQr": 0
  },
  "meta": {
    "locked": false,
    "lock": null
  }
}
```

### `GET /api/v1/tutup-kas`
**Response `200 OK`:** array riwayat `TutupKas` (terbaru dulu).

### `GET /api/v1/tutup-kas/locks/:tanggal`
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Status kunci sesi kas dimuat.",
  "data": {
    "tanggal": "2026-12-25",
    "locked": true,
    "lockedAt": "2026-12-25T16:30:00.000+07:00",
    "lockedById": "u-piket-1",
    "lockedByNama": "Pak Budi Santoso",
    "tutupKasId": "tk-1766655000000-c3d4"
  },
  "meta": null
}
```
*(Jika tidak terkunci, `data: null`.)*

### `GET /api/v1/tutup-kas/logs`
Query opsional: `tanggal=YYYY-MM-DD`.  
**Response `200 OK`:** array `CashSessionLog` (`id`, `tanggal`, `tipe`, `userId`, `userNama`, `role`, `alasan`, `tutupKasId`, `createdAt`).

### `POST /api/v1/tutup-kas`
Ditolak `423 Locked` untuk `GURU_PIKET` jika `tanggal` sudah terkunci.

**Request:**
```json
{
  "tanggal": "2026-12-25",
  "uangTunaiSebenarnya": 92000,
  "qrCocok": true,
  "alasanSelisih": "Uang kembalian kurang Rp2.000"
}
```
*(Jika `selisih !== 0` atau `qrCocok === false`, `alasanSelisih` wajib min. 3 karakter.)*  
**Response `201 Created`:** objek `TutupKas` baru (`status`: `"SESUAI"` atau `"SELISIH"`).

### `POST /api/v1/tutup-kas/reopen` *(Khusus `GURU_PJ`)*
**Request:**
```json
{
  "tanggal": "2026-12-25",
  "alasan": "Koreksi transaksi salah input"
}
```
**Response `200 OK`:** `data: true`.

### `PATCH /api/v1/tutup-kas/:id/review` *(Khusus `GURU_PJ`)*
**Request:**
```json
{
  "catatanReview": "Sudah diverifikasi bersama guru piket."
}
```
**Response `200 OK`:** objek `TutupKas` terbaru.

---

## 11. Jadwal Guru Piket (M9)
*Akses: `GURU_PJ` atau izin `jadwal` (endpoint `/active` boleh diakses semua user login untuk topbar).*

### `GET /api/v1/jadwal`
Query opsional: `date=YYYY-MM-DD`, `startDate=YYYY-MM-DD`, `endDate=YYYY-MM-DD`.  
**Response `200 OK`:** array `JadwalPiket` terurut `(tanggal ASC, jamMulai ASC)`.

### `GET /api/v1/jadwal/active` *(Semua user login)*
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Jadwal piket aktif dimuat.",
  "data": {
    "currentTime": "16:15",
    "tanggal": "2026-12-25",
    "activeShift": {
      "id": "jp-today-2",
      "tanggal": "2026-12-25",
      "jamMulai": "12:00",
      "jamSelesai": "19:30",
      "guruId": "u-piket-2",
      "guruNama": "Ibu Aminah"
    },
    "shiftsToday": []
  },
  "meta": null
}
```

### `POST /api/v1/jadwal`
**Request:**
```json
{
  "tanggal": "2026-12-26",
  "jamMulai": "07:00",
  "jamSelesai": "12:00",
  "guruId": "u-piket-1"
}
```
*(Validasi: format `HH:mm`, `jamMulai < jamSelesai`, tidak bertabrakan jam pada tanggal yang sama.)*  
**Response `201 Created`:** objek `JadwalPiket`.

### `PUT /api/v1/jadwal/:id`
**Request:** sama seperti `POST`. **Response `200 OK`:** objek `JadwalPiket`.

### `DELETE /api/v1/jadwal/:id`
**Response `200 OK`:** `data: true`.

---

## 12. Pengaturan & Manajemen Akun (M10)

### `GET /api/v1/settings/config` *(Semua user login)*
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Konfigurasi aplikasi berhasil dimuat.",
  "data": {
    "cetakBukti": true,
    "fotoProduk": true,
    "defaultMinStok": 5,
    "receiptCanteenName": "Kantin Sehat",
    "receiptSchoolName": "SDN Kebon Pedes 1",
    "receiptSchoolAddress": "Kabupaten Bogor",
    "receiptFooterText": "Terima kasih atas pembeliannya."
  },
  "meta": null
}
```

### `PATCH /api/v1/settings/config` *(Khusus `GURU_PJ`)*
**Request:** partial `AppConfig`. **Response `200 OK`:** `AppConfig` terbaru.

### `GET /api/v1/settings/users` *(Khusus `GURU_PJ`)*
**Response `200 OK`:** array `PublicUser` (tanpa `passwordHash`). *(Catatan: jika user dengan izin `jadwal` butuh daftar guru aktif untuk dropdown jadwal, sediakan `GET /api/v1/jadwal/teachers` yang mengembalikan `{ id, nama, role }` saja.)*

### `POST /api/v1/settings/users` *(Khusus `GURU_PJ`)*
Membuat akun `GURU_PIKET` baru.
**Request:**
```json
{
  "nama": "Pak Dedi Kurniawan",
  "username": "dedi.piket",
  "password": "password123",
  "permissions": ["kasir", "tutup_kas", "stok"]
}
```
**Response `201 Created`:** `PublicUser`.

### `PUT /api/v1/settings/users/:id` *(Khusus `GURU_PJ`)*
Mengubah `nama` dan `permissions` akun `GURU_PIKET` (menyinkronkan `jadwal_piket.guru_nama`).
**Request:**
```json
{
  "nama": "Pak Dedi K.",
  "permissions": ["kasir", "tutup_kas"]
}
```
**Response `200 OK`:** `PublicUser`.

### `PATCH /api/v1/settings/users/:id/toggle-active` *(Khusus `GURU_PJ`)*
Aktifkan/nonaktifkan akun `GURU_PIKET` (ditolak untuk `GURU_PJ`).  
**Response `200 OK`:** `PublicUser`.

### `PATCH /api/v1/settings/users/:id/reset-password` *(Khusus `GURU_PJ`)*
**Request:** `{ "newPassword": "passwordBaru123" }` *(min. 6 karakter, khusus `GURU_PIKET`).*  
**Response `200 OK`:** `data: true`.
