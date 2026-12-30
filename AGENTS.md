# AGENTS.md — Kontrak Kerja Agen
**Proyek:** Sistem Informasi Kantin — SDN Kebon Pedes 1 · Kabupaten Bogor
**Stack:** React + Vite + TypeScript + Tailwind CSS

## 1. Source of Truth (SOT)
Acuan utama **hanya** 3 dokumen di folder `sot/`:
1. `sot/PRD.md` — kebutuhan bisnis, 10 modul, RBAC, model data, non-goals.
2. `sot/UI-GUIDELINE.md` — warna (Hijau/Putih/Oranye), tipografi, layout SaaS, blueprint tampilan.
3. `sot/IMPLEMENTATION_PLAN.md` — arsitektur folder & fase RAD (Phase 0–4).

## 2. Aturan Wajib (Non-Negotiable)
1. **Strict Phase Gate:** Kerjakan **hanya** phase yang sudah disetujui user. Selesai 1 phase → jalankan verifikasi build → berhenti dan minta persetujuan untuk phase berikutnya.
2. **Anti-Scope-Creep:** Dilarang menambah role di luar `GURU_PJ` dan `GURU_PIKET`, supplier/bahan baku/PO, absensi, penggajian, atau payment gateway otomatis.
3. **Identitas Desain:** Hijau (`#059669`) untuk identitas & tombol utama, Putih (`#FFFFFF`/`#F6FAF8`) untuk latar, Oranye (`#F97316`) khusus penanda penting. Brand text: `Sistem Informasi Kantin · SDN Kebon Pedes 1 · Kabupaten Bogor`.
4. **Integritas Data Transaksi:** Checkout gabungan Kantin & Titipan wajib 1 nomor transaksi, tetapi memisahkan stok & menyimpan snapshot bagi hasil titipan. Pembatalan transaksi wajib alasan + rollback stok + koreksi kas.
5. **Hemat Token:** Baca hanya file modul yang sedang dikerjakan. Hindari refactoring di luar scope, komentar berlebih, dan output ringkasan panjang.
6. **Clean Modular Code:** Gunakan TypeScript ketat, pisahkan UI dari service/storage adapter (`src/services/`), dan manfaatkan komponen reusable di `src/components/ui/`.

## 3. Perintah Verifikasi
Setiap akhir phase, pastikan tidak ada error pada:
- `npm run build`
- `npx tsc --noEmit` (bila script typecheck terpisah tersedia)

## 4. Format Laporan Akhir Phase
1. Ringkasan fitur/file yang dibuat (bullet singkat).
2. Hasil verifikasi build & uji manual singkat.
3. Permintaan persetujuan eksplisit untuk lanjut ke phase berikutnya.
