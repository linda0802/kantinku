# UI-GUIDELINE — Sistem Informasi Kantin
**Brand:** `Sistem Informasi Kantin` · `SDN Kebon Pedes 1 · Kabupaten Bogor`
**Gaya Visual:** Modern Futuristic SaaS — bersih, ringan, kontras tinggi, sudut membulat presisi, garis batas halus, whitespace lega, bebas clutter.

---

## 1. Sistem Warna (Strict Brand Palette)
| Token | Hex | Penggunaan |
| --- | --- | --- |
| `--color-primary` | `#059669` | Identitas brand, tombol utama (CTA), menu aktif, highlight metrik |
| `--color-primary-hover` | `#047857` | Hover/active tombol utama |
| `--color-primary-dark` | `#064E3B` | Header aksen, gradient tipis kartu hero, teks emphasis hijau |
| `--color-primary-soft` | `#ECFDF5` | Latar chip aktif, badge "Sesuai / Tersedia", icon container |
| `--color-bg` | `#F6FAF8` | Latar canvas aplikasi (putih kehijauan ultra-ringan) |
| `--color-surface` | `#FFFFFF` | Kartu, tabel, modal, drawer, topbar, sidebar |
| `--color-border` | `#E2EBE6` | Border halus 1px antar elemen SaaS |
| `--color-accent-orange` | `#F97316` | **Penanda penting**: stok hampir habis, selisih tutup kas, badge produk titipan, alert |
| `--color-accent-orange-hover` | `#EA580C` | Hover aksi peringatan |
| `--color-accent-orange-soft` | `#FFF7ED` | Latar banner peringatan / chip selisih |
| `--color-text` | `#0F172A` | Teks utama & angka KPI |
| `--color-text-muted` | `#64748B` | Label, caption, metadata |
| `--color-danger` | `#DC2626` | Hanya aksi destruktif (hapus, batal transaksi, blokir akun) |

> **Aturan proporsi**: ~70% Putih/Canvas, ~22% Hijau (identitas & aksi utama), ~8% Oranye (penanda penting saja). Hindari warna pelangi.

---

## 2. Tipografi & Format Data
- **Font UI:** `Plus Jakarta Sans` atau `Inter` (fallback `system-ui, sans-serif`).
- **Angka (KPI, harga, tabel kas):** wajib `font-variant-numeric: tabular-nums`.
- **Skala:**
  - Page Title: `22–24px` Bold (`-0.02em`)
  - Section Title: `15–16px` SemiBold
  - KPI Value: `24–28px` Bold
  - Body / Table: `13–14px` Regular/Medium
  - Badge / Caption: `11–12px` SemiBold
- **Format Lokal (Indonesia):**
  - Mata uang: `Rp10.000` (tanpa spasi/desimal `,00`).
  - Tanggal: `23 Des 2026` · Waktu: `09:15 WIB`.

---

## 3. Layout Shell (SaaS App Frame)
```text
┌───────────────┬────────────────────────────────────────────┐
│ [Logo Hijau]  │ Topbar: Judul Hal | Tanggal | Guru | Profil│
│ SI Kantin     ├────────────────────────────────────────────┤
│ SDN KP 1      │                                            │
│               │                                            │
│ ▸ Dashboard   │         Main Workspace Canvas              │
│ ▸ Kasir       │        (max-width fluid, p-6)              │
│ ▸ Stok        │                                            │
│ ▸ Riwayat     │                                            │
│ ▸ Laporan     │                                            │
│ ▸ Kas         │                                            │
│ ▸ Tutup Kas   │                                            │
│ ▸ Jadwal      │                                            │
│ ▸ Pengaturan* │  (* hanya muncul untuk GURU_PJ)            │
│               │                                            │
│ [Profil/Out]  │                                            │
└───────────────┴────────────────────────────────────────────┘
```
- **Sidebar**: lebar `248px` (desktop), collapsible ke drawer pada tablet/mobile. Menu tampil dinamis sesuai `permissions` user.
- **Topbar**: tinggi `64px`, putih translucent (`backdrop-blur`), menampilkan judul halaman, badge guru piket hari ini, shortcut profil.
- **Radius & Elevation**: Card `16px` (`rounded-2xl`), Button/Input `12px` (`rounded-xl`), Badge `9999px` (`rounded-full`); shadow tipis `0 1px 2px rgba(6,78,59,.04), 0 8px 24px -12px rgba(6,78,59,.08)`.
- **Micro-interaction**: transisi halus `150–200ms`, indikator loading skeleton, toast feedback kanan-atas.

---

## 4. Blueprint Tampilan 10 Modul

1. **Login**: Split screen modern — kiri visual identitas hijau emerald halus dengan nama `Sistem Informasi Kantin · SDN Kebon Pedes 1 · Kabupaten Bogor`, kanan kartu putih form Username + Password + tombol hijau `Masuk` + pesan error inline.
2. **Dashboard**:
   - Baris atas: 4 KPI card utama (Penjualan Hari Ini, Transaksi Hari Ini, Produk Tersedia, Guru Piket Hari Ini) + strip Cash vs QR.
   - Baris tengah (2 kolom 65/35): 1 Grafik penjualan sederhana (Recharts bar/area hijau) | Kartu Produk Terlaris.
   - Baris bawah: Alert **oranye** stok hampir habis (maks ringkas + tombol cepat menuju Stok).
3. **Manajemen Stok**: Segmented Tab `Produk Kantin` | `Produk Titipan`. Tabel bersih dengan thumbnail opsional, badge stok hijau (aman) / oranye (hampir habis), tombol cepat `+ / -` stok. Form Titipan wajib menampilkan kalkulasi real-time `Bagian Pemilik + Bagian Kantin = Harga Jual`.
4. **Kasir / Penjualan** *(prioritas kecepatan sentuh & desktop)*:
   - Split 2 kolom: **Kiri (65%)** Search bar + filter tab cepat (`Semua` | `Produk Kantin` | `Produk Titipan`) + Grid kartu produk (label badge tipis hijau = Kantin, oranye = Titipan, harga, sisa stok).
   - **Kanan (35%, sticky)**: Keranjang Belanja tunggal, stepper qty `- / +`, hapus item, ringkasan subtotal per jenis (Kantin & Titipan), `Total Pembayaran` besar, toggle `Cash` / `QR`, input uang diterima + kalkulasi kembalian otomatis, tombol utama hijau `Selesaikan Transaksi`.
5. **Riwayat Transaksi**: Filter bar (search + rentang tanggal) → Tabel ringkas. Klik baris membuka **Side Drawer Detail** (item kantin/titipan terpisah, total, guru, tombol `Cetak Bukti` jika aktif, tombol `Batalkan` dengan dialog wajib alasan).
6. **Laporan Penjualan**: Segmented period selector (`Harian` | `Mingguan` | `Bulanan` | `Tahunan`) + tombol `Unduh PDF` & `Unduh Excel` di kanan atas. Kartu ringkasan Cash/QR/Kantin/Titipan (+ hak pemilik) → Tabel Produk Terlaris & Rekap per Guru.
7. **Pengelolaan Kas**: Header KPI `Saldo Kas Saat Ini` (card hijau gradient elegan) + tombol cepat `+ Catat Kas`. Form modal ringkas (`Jenis`, `Keterangan`, `Jumlah`) + tabel riwayat kas dengan pill berwarna (Hijau = Masuk, Oranye = Keluar/Pengambilan).
8. **Tutup Kas**: 2 kartu berdampingan:
   - **Kiri (Otomatis Sistem)**: Penjualan Cash, Saldo Awal, Pengeluaran, Pengambilan, highlight **Uang Seharusnya Ada**; di bawahnya kotak terpisah **Total Pembayaran QR**.
   - **Kanan (Input Guru)**: Input uang tunai hasil hitungan, checkbox/konfirmasi cocok QR. Muncul badge hijau `Sesuai` atau box **oranye** `Selisih RpX` + textarea **Wajib Alasan Perbedaan**. Di bawah: riwayat tutup kas (tombol `Tandai Diperiksa` untuk `GURU_PJ`).
9. **Jadwal Guru Piket**: Toggle `Harian` | `Mingguan`, banner guru bertugas hari ini, grid kartu hari yang mudah di-klik untuk tambah/edit/hapus jadwal (`Tanggal` + `Pilih Guru`).
10. **Pengaturan**: Tab sesuai role:
    - `Profil & Password` (semua user).
    - `Akun Guru Piket` (`GURU_PJ` only): list akun, status aktif/nonaktif, reset password, tombol **Atur Hak Akses** (modal toggle checkbox 8 modul).
    - `Fitur Tambahan` (`GURU_PJ` only): toggle `Cetak Bukti Transaksi`, `Foto Produk`, default batas stok menipis.

---

## 5. Komponen Standar & Aksesibilitas
- Komponen reusable: `Button`, `Card`, `Badge`, `Modal`, `Drawer`, `DataTable`, `StatCard`, `SegmentedTabs`, `EmptyState`, `Toast`, `ConfirmDialog`, `PermissionGate`.
- Fokus keyboard terlihat (`ring-emerald-500/40`), kontras teks minimal WCAG AA (`>= 4.5:1`), target klik minimal `40px` untuk kenyamanan guru saat mode Kasir.
- Responsive: Desktop-first (`>=1280px` optimal untuk Kasir split-view), tablet-ready (`768–1024px`), mobile-safe (keranjang jadi bottom sheet/drawer).
