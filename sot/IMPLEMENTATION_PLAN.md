# IMPLEMENTATION_PLAN — Sistem Informasi Kantin
**Metodologi:** Rapid Application Development (RAD) — Phase-Gated
**Stack:** React + Vite + TypeScript + Tailwind CSS + Lucide React + Recharts + SheetJS (`xlsx`) + jsPDF (`jspdf` + `jspdf-autotable`)
**Aturan Gate:** Dilarang lanjut ke phase berikutnya tanpa persetujuan eksplisit pengguna.

---

## Arsitektur Folder Target
```text
src/
├── app/            # Router, AppShell (Sidebar/Topbar), PermissionGate
├── components/ui/  # Komponen reusable (Button, Card, Modal, Drawer, Table, dll.)
├── features/       # Modul terisolasi per domain:
│   ├── auth/       # M1 Login, Profil, Ganti Password
│   ├── dashboard/  # M2 KPI, Grafik, Terlaris, Guru Piket
│   ├── stok/       # M3 Produk Kantin & Produk Titipan
│   ├── kasir/      # M4 POS 1-halaman + Keranjang + Split Kantin/Titipan
│   ├── riwayat/    # M5 Tabel, Detail Drawer, Cetak, Batal Transaksi
│   ├── laporan/    # M6 Agregasi periode + Export PDF & Excel
│   ├── kas/        # M7 Saldo awal, Kas masuk/keluar, Pengambilan
│   ├── tutup-kas/  # M8 Rekonsiliasi Cash & QR + Review Guru PJ
│   ├── jadwal/     # M9 Harian & Mingguan Guru Piket
│   └── pengaturan/ # M10 Kelola Akun, Hak Akses, Feature Toggle
├── lib/            # Formatters (Rp, tanggal), export (pdf/xlsx), hash helper
├── services/       # Repository adapter (localStorage seed -> siap swap API)
└── types/          # Definisi tipe TypeScript terpusat
```

---

## Rencana Eksekusi Bertahap (RAD Phases)

### Phase 0 — SOT & Kontrak Awal *(Status: Draft Siap Review)*
- **Output:** `sot/PRD.md`, `sot/UI-GUIDELINE.md`, `sot/IMPLEMENTATION_PLAN.md`, `AGENTS.md`, `kantinku-sot.zip`.
- **Gate 0:** Pengguna menyetujui konsep, model data, stack React+Vite, dan arsitektur storage awal.

### Phase 1 — RAD Foundation & Auth Shell
- **Scope:**
  - Init React + Vite + TypeScript + Tailwind CSS + token warna hijau/putih/oranye.
  - Setup `types/`, `services/` (`localStorage` + seed data realistis SDN Kebon Pedes 1), formatter Rp & tanggal.
  - Komponen UI dasar (`Button`, `Card`, `Badge`, `Modal`, `Drawer`, `Toast`, `SegmentedTabs`).
  - `AppShell` (Sidebar dinamis + Topbar + responsive drawer) & `PermissionGate`.
  - **M1 Login & Logout**, profil sendiri & ganti password.
- **Done Criteria:** Build hijau, login `GURU_PJ` vs `GURU_PIKET` berbeda menu sesuai izin, sesi persist saat reload.
- **Gate 1:** Approval pengguna sebelum Phase 2.

### Phase 2 — Manajemen Stok & Kasir Inti (Core Transaction Loop)
- **Scope:**
  - **M3 Manajemen Stok**: CRUD Produk Kantin + tambah/kurang stok + alert oranye; CRUD Produk Titipan (validasi `bagianPemilik + bagianKantin = hargaJual`) + tambah/kurang/pengembalian barang.
  - **M4 Kasir / Penjualan**: halaman gabungan Kantin & Titipan, search, keranjang, 1x checkout, Cash (kembalian otomatis) / QR, nomor transaksi otomatis, potong stok terpisah, snapshot bagi hasil titipan, auto-entry `KAS_MASUK` jika Cash.
- **Done Criteria:** Transaksi campuran Kantin+Titipan berhasil menyimpan 1 struk, mengurangi stok masing-masing, mencatat bagi hasil, dan menambah kas masuk otomatis untuk Cash.
- **Gate 2:** Approval pengguna sebelum Phase 3.

### Phase 3 — Operasional & Kontrol (Riwayat, Kas, Tutup Kas, Jadwal)
- **Scope:**
  - **M5 Riwayat Transaksi**: tabel, search, filter tanggal, drawer detail, cetak bukti (opsional toggle), batal transaksi wajib alasan + rollback stok & koreksi kas.
  - **M7 Pengelolaan Kas**: saldo awal, kas masuk manual/otomatis, kas keluar, pengambilan, riwayat, saldo realtime.
  - **M8 Tutup Kas**: hitung otomatis sistem + QR terpisah, input guru, selisih wajib alasan (oranye), simpan & review oleh `GURU_PJ`.
  - **M9 Jadwal Guru Piket**: CRUD jadwal harian & mingguan + sinkron penanda guru bertugas hari ini.
- **Done Criteria:** Rumus tutup kas terverifikasi akurat setelah rangkaian transaksi, pengeluaran, pengambilan, dan pembatalan transaksi.
- **Gate 3:** Approval pengguna sebelum Phase 4.

### Phase 4 — Dashboard, Laporan, Pengaturan & Hardening
- **Scope:**
  - **M2 Dashboard**: KPI harian, Cash vs QR, guru sedang piket, 1 grafik penjualan sederhana, produk terlaris, alert stok oranye.
  - **M6 Laporan Penjualan**: harian/mingguan/bulanan/tahunan, rekap Kantin vs Titipan (+ hak pemilik), per guru, **Unduh PDF & Excel**.
  - **M10 Pengaturan**: kelola akun `GURU_PIKET`, edit hak akses granular per akun, reset password, aktif/blokir, toggle fitur tambahan.
  - QA end-to-end (checklist 10 modul + RBAC + responsive), optimasi bundle, verifikasi `npm run build`.
- **Done Criteria:** Zero TypeScript/build error, seluruh skenario role & ekspor PDF/Excel teruji.
- **Gate 4:** UAT bersama SDN Kebon Pedes 1 & persetujuan rilis.

---

## Strategi Hemat Token untuk Agent
- Baca hanya dokumen SOT & file modul yang relevan dengan phase aktif.
- Kerjakan 1 phase per iterasi; jangan menyentuh modul di luar phase aktif.
- Gunakan komponen `components/ui/` yang sudah ada; hindari duplikasi style.
- Setiap akhir phase: jalankan `npm run build` / cek error → laporkan ringkasan singkat + berhenti menunggu approval.

---

## Risiko & Mitigasi Singkat
| Risiko | Mitigasi |
| --- | --- |
| Salah hitung bagi hasil titipan saat harga berubah | Simpan snapshot `bagianPemilik` & `bagianKantin` pada `TransaksiItem`. |
| Selisih kas akibat transaksi dibatalkan | Batal transaksi wajib rollback stok + catat mutasi koreksi kas. |
| Akun Guru Piket lupa password | Fitur reset password langsung oleh `GURU_PJ` di M10. |
| Data hilang saat browser dibersihkan | Sediakan adapter `services/` agar mudah migrasi ke backend/API pada iterasi berikutnya. |

## update
### Pembaruan Fitur — Pengaturan Struk, Jadwal Piket, dan Penguncian Sesi Kas

#### M5 — Riwayat Transaksi
- Pengaturan cetak bukti transaksi mengikuti identitas struk yang diatur oleh Guru Penanggung Jawab.
- Struk menampilkan nama kantin, nama sekolah, tanggal, nomor transaksi, daftar produk, total pembayaran, dan metode pembayaran.

#### M8 — Tutup Kas
- Setelah Guru Piket berhasil melakukan konfirmasi tutup kas, sistem otomatis mengunci sesi kas yang sedang berjalan.
- Selama sesi terkunci, Guru Piket tidak dapat melakukan transaksi penjualan baru, mengubah transaksi, melakukan pencatatan kas, atau perubahan stok melalui sesi tersebut.
- Data transaksi, riwayat, laporan, dan hasil tutup kas tetap dapat dilihat sesuai hak akses.
- Hanya Guru Penanggung Jawab yang dapat membuka kembali sesi kas.
- Pembukaan kembali wajib disertai alasan.
- Sistem menyimpan riwayat tutup kas, pembukaan kembali, nama pengguna, tanggal, dan waktu aktivitas.
- Jika sesi ditutup kembali, hasil penutupan sebelumnya tetap tersimpan sebagai riwayat.

#### M9 — Jadwal Guru Piket
- Menambahkan jadwal berdasarkan nama guru, tanggal, jam mulai, dan jam selesai.
- Mengedit dan menghapus jadwal.
- Menampilkan jadwal harian dan mingguan.
- Menampilkan guru yang sedang bertugas berdasarkan tanggal dan waktu.
- Memvalidasi agar jadwal guru tidak bertabrakan.
- Mendukung pergantian guru berdasarkan jam piket.

#### M10 — Pengaturan
- Guru Penanggung Jawab dapat mengubah nama kantin yang muncul pada struk.
- Guru Penanggung Jawab dapat mengatur nama sekolah dan alamat pada struk.
- Guru Penanggung Jawab dapat mengatur tulisan tambahan pada bagian bawah struk.
- Menyediakan preview struk sebelum perubahan disimpan.
- Pengaturan identitas struk berlaku untuk pencetakan struk berikutnya.