-- ============================================================================
-- demoData.sql
-- Sistem Informasi Kantin — SDN Kebon Pedes 1 · Kabupaten Bogor
-- Engine  : MySQL 8.0+ (InnoDB, utf8mb4_unicode_ci)
-- Sumber  : D:\kantinku\src\services\seed.ts & D:\kantinku\src\types\index.ts
-- Catatan :
--   1. Tidak menggunakan ORM; dirancang untuk query parameterized via mysql2/promise.
--   2. Menghindari reserved keywords SQL (menggunakan user_role, trx_status,
--      payment_method, item_type, mutation_type, cash_type, entry_source,
--      reconcile_status, log_type, is_active, is_locked, session_date, dll.).
--   3. Idempotent: menggunakan CREATE TABLE IF NOT EXISTS dan INSERT ... ON DUPLICATE KEY UPDATE.
--   4. Password demo di bawah menggunakan placeholder bcrypt. Pada Phase 1, jalankan
--      skrip hash password (bcryptjs) agar login demo bekerja:
--        - siti.pj      / kantin123 (GURU_PJ)
--        - budi.piket   / piket123  (GURU_PIKET)
--        - aminah.piket / piket123  (GURU_PIKET)
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

CREATE DATABASE IF NOT EXISTS `kantinku_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `kantinku_db`;

-- ----------------------------------------------------------------------------
-- 1. Tabel users (M1 Auth & M10 Manajemen Akun)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `username` VARCHAR(64) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `nama` VARCHAR(120) NOT NULL,
  `user_role` ENUM('GURU_PJ', 'GURU_PIKET') NOT NULL DEFAULT 'GURU_PIKET',
  `foto_url` LONGTEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  KEY `idx_users_role_active` (`user_role`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Tabel user_permissions (RBAC Granular untuk GURU_PIKET)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_permissions` (
  `user_id` VARCHAR(64) NOT NULL,
  `permission_id` ENUM(
    'dashboard',
    'stok',
    'kasir',
    'riwayat',
    'laporan',
    'kas',
    'tutup_kas',
    'jadwal'
  ) NOT NULL,
  PRIMARY KEY (`user_id`, `permission_id`),
  CONSTRAINT `fk_user_permissions_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Tabel app_config (Singleton Pengaturan Fitur & Identitas Struk - M10)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `app_config` (
  `id` TINYINT UNSIGNED NOT NULL,
  `cetak_bukti` TINYINT(1) NOT NULL DEFAULT 1,
  `foto_produk` TINYINT(1) NOT NULL DEFAULT 1,
  `default_min_stok` INT UNSIGNED NOT NULL DEFAULT 5,
  `receipt_canteen_name` VARCHAR(120) NOT NULL DEFAULT 'Kantin Sehat',
  `receipt_school_name` VARCHAR(120) NOT NULL DEFAULT 'SDN Kebon Pedes 1',
  `receipt_school_address` VARCHAR(255) NOT NULL DEFAULT 'Kabupaten Bogor',
  `receipt_footer_text` TEXT NULL,
  `updated_by` VARCHAR(64) NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `chk_app_config_singleton` CHECK (`id` = 1),
  CONSTRAINT `fk_app_config_updated_by`
    FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Tabel produk_kantin (M3A Stok Produk Kantin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `produk_kantin` (
  `id` VARCHAR(64) NOT NULL,
  `nama` VARCHAR(120) NOT NULL,
  `kategori` VARCHAR(64) NOT NULL DEFAULT 'Umum',
  `harga_jual` INT UNSIGNED NOT NULL,
  `stok` INT UNSIGNED NOT NULL DEFAULT 0,
  `min_stok` INT UNSIGNED NOT NULL DEFAULT 5,
  `foto_url` LONGTEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_produk_kantin_kategori` (`kategori`),
  KEY `idx_produk_kantin_low_stock` (`stok`, `min_stok`),
  CONSTRAINT `chk_produk_kantin_harga` CHECK (`harga_jual` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Tabel produk_titipan (M3B Stok Barang Titipan + Bagi Hasil)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `produk_titipan` (
  `id` VARCHAR(64) NOT NULL,
  `nama` VARCHAR(120) NOT NULL,
  `nama_pemilik` VARCHAR(120) NULL,
  `harga_jual` INT UNSIGNED NOT NULL,
  `bagian_pemilik` INT UNSIGNED NOT NULL,
  `bagian_kantin` INT UNSIGNED NOT NULL,
  `stok` INT UNSIGNED NOT NULL DEFAULT 0,
  `min_stok` INT UNSIGNED NOT NULL DEFAULT 4,
  `terjual` INT UNSIGNED NOT NULL DEFAULT 0,
  `dikembalikan` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_produk_titipan_active_stock` (`is_active`, `stok`, `min_stok`),
  CONSTRAINT `chk_produk_titipan_harga` CHECK (`harga_jual` > 0),
  CONSTRAINT `chk_produk_titipan_split` CHECK (`bagian_pemilik` + `bagian_kantin` = `harga_jual`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Tabel mutasi_titipan (Histori MASUK / KURANG / KEMBALI - M3B)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `mutasi_titipan` (
  `id` VARCHAR(64) NOT NULL,
  `produk_id` VARCHAR(64) NOT NULL,
  `mutation_type` ENUM('MASUK', 'KURANG', 'KEMBALI') NOT NULL,
  `qty` INT UNSIGNED NOT NULL,
  `catatan` VARCHAR(255) NULL,
  `occurred_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `user_id` VARCHAR(64) NULL,
  PRIMARY KEY (`id`),
  KEY `idx_mutasi_titipan_produk` (`produk_id`, `occurred_at`),
  CONSTRAINT `chk_mutasi_titipan_qty` CHECK (`qty` > 0),
  CONSTRAINT `fk_mutasi_titipan_produk`
    FOREIGN KEY (`produk_id`) REFERENCES `produk_titipan` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_mutasi_titipan_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Tabel transaksi (Header Transaksi Kasir - M4 & M5)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `transaksi` (
  `id` VARCHAR(64) NOT NULL,
  `nomor` VARCHAR(32) NOT NULL,
  `occurred_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `trx_date` DATE NOT NULL,
  `guru_id` VARCHAR(64) NOT NULL,
  `guru_nama` VARCHAR(120) NOT NULL,
  `total_amount` INT UNSIGNED NOT NULL,
  `payment_method` ENUM('CASH', 'QR') NOT NULL,
  `uang_diterima` INT UNSIGNED NULL,
  `kembalian` INT UNSIGNED NULL,
  `trx_status` ENUM('SELESAI', 'DIBATALKAN') NOT NULL DEFAULT 'SELESAI',
  `alasan_batal` VARCHAR(255) NULL,
  `batal_oleh` VARCHAR(120) NULL,
  `batal_oleh_id` VARCHAR(64) NULL,
  `batal_pada` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_transaksi_nomor` (`nomor`),
  KEY `idx_transaksi_date_status` (`trx_date`, `trx_status`),
  KEY `idx_transaksi_guru` (`guru_id`, `trx_date`),
  KEY `idx_transaksi_payment` (`trx_date`, `payment_method`, `trx_status`),
  CONSTRAINT `fk_transaksi_guru`
    FOREIGN KEY (`guru_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_transaksi_batal_user`
    FOREIGN KEY (`batal_oleh_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. Tabel transaksi_items (Snapshot Item Kantin & Titipan - M4, M5, M6)
--    Catatan: produk_id bersifat polimorfik (merujuk produk_kantin atau
--    produk_titipan sesuai item_type), sengaja tanpa FK tunggal agar
--    riwayat & snapshot bagi hasil tetap utuh meski produk kantin dihapus.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `transaksi_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `transaksi_id` VARCHAR(64) NOT NULL,
  `produk_id` VARCHAR(64) NOT NULL,
  `item_type` ENUM('KANTIN', 'TITIPAN') NOT NULL,
  `nama_produk` VARCHAR(120) NOT NULL,
  `qty` INT UNSIGNED NOT NULL,
  `harga_satuan` INT UNSIGNED NOT NULL,
  `subtotal` INT UNSIGNED NOT NULL,
  `bagian_pemilik` INT UNSIGNED NULL,
  `bagian_kantin` INT UNSIGNED NULL,
  PRIMARY KEY (`id`),
  KEY `idx_transaksi_items_trx` (`transaksi_id`),
  KEY `idx_transaksi_items_produk` (`item_type`, `produk_id`),
  CONSTRAINT `chk_transaksi_items_qty` CHECK (`qty` > 0),
  CONSTRAINT `fk_transaksi_items_transaksi`
    FOREIGN KEY (`transaksi_id`) REFERENCES `transaksi` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Tabel kas_mutasi (Pengelolaan Kas Harian - M7)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `kas_mutasi` (
  `id` VARCHAR(64) NOT NULL,
  `occurred_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `entry_date` DATE NOT NULL,
  `cash_type` ENUM('SALDO_AWAL', 'KAS_MASUK', 'KAS_KELUAR', 'PENGAMBILAN') NOT NULL,
  `keterangan` VARCHAR(255) NOT NULL,
  `amount` INT UNSIGNED NOT NULL,
  `entry_source` ENUM('MANUAL', 'AUTO_TRX') NOT NULL DEFAULT 'MANUAL',
  `transaksi_id` VARCHAR(64) NULL,
  `user_id` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_kas_mutasi_date_type` (`entry_date`, `cash_type`, `entry_source`),
  KEY `idx_kas_mutasi_trx` (`transaksi_id`),
  CONSTRAINT `chk_kas_mutasi_amount` CHECK (`amount` > 0),
  CONSTRAINT `fk_kas_mutasi_transaksi`
    FOREIGN KEY (`transaksi_id`) REFERENCES `transaksi` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_kas_mutasi_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. Tabel tutup_kas (Rekonsiliasi Harian - M8)
--     Rumus: uang_seharusnya = saldo_awal + penjualan_cash + kas_masuk_manual
--            - pengeluaran - pengambilan
--     Catatan: pengeluaran pada ringkasan tutup kas hanya menghitung
--              KAS_KELUAR dengan entry_source = 'MANUAL' (selaras dgn FE).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `tutup_kas` (
  `id` VARCHAR(64) NOT NULL,
  `session_date` DATE NOT NULL,
  `saldo_awal` INT NOT NULL DEFAULT 0,
  `penjualan_cash` INT NOT NULL DEFAULT 0,
  `kas_masuk_manual` INT NOT NULL DEFAULT 0,
  `pengeluaran` INT NOT NULL DEFAULT 0,
  `pengambilan` INT NOT NULL DEFAULT 0,
  `uang_seharusnya` INT NOT NULL DEFAULT 0,
  `uang_tunai_sebenarnya` INT NOT NULL DEFAULT 0,
  `selisih` INT NOT NULL DEFAULT 0,
  `penjualan_qr` INT NOT NULL DEFAULT 0,
  `qr_cocok` TINYINT(1) NOT NULL DEFAULT 1,
  `alasan_selisih` VARCHAR(255) NULL,
  `reconcile_status` ENUM('SESUAI', 'SELISIH') NOT NULL,
  `guru_id` VARCHAR(64) NOT NULL,
  `guru_nama` VARCHAR(120) NOT NULL,
  `dibuat_pada` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_by_id` VARCHAR(64) NULL,
  `reviewed_by_nama` VARCHAR(120) NULL,
  `reviewed_at` DATETIME NULL,
  `catatan_review` VARCHAR(255) NULL,
  PRIMARY KEY (`id`),
  KEY `idx_tutup_kas_date` (`session_date`, `dibuat_pada`),
  KEY `idx_tutup_kas_status` (`reconcile_status`),
  CONSTRAINT `fk_tutup_kas_guru`
    FOREIGN KEY (`guru_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tutup_kas_reviewer`
    FOREIGN KEY (`reviewed_by_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. Tabel cash_session_locks (Kunci Sesi Kas Per Tanggal - M8)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `cash_session_locks` (
  `session_date` DATE NOT NULL,
  `is_locked` TINYINT(1) NOT NULL DEFAULT 1,
  `locked_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `locked_by_id` VARCHAR(64) NOT NULL,
  `locked_by_nama` VARCHAR(120) NOT NULL,
  `tutup_kas_id` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`session_date`),
  CONSTRAINT `fk_cash_lock_user`
    FOREIGN KEY (`locked_by_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_cash_lock_tutup_kas`
    FOREIGN KEY (`tutup_kas_id`) REFERENCES `tutup_kas` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. Tabel cash_session_logs (Audit Trail Tutup & Buka Kembali - M8)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `cash_session_logs` (
  `id` VARCHAR(64) NOT NULL,
  `session_date` DATE NOT NULL,
  `log_type` ENUM('TUTUP_KAS', 'BUKA_KEMBALI') NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `user_nama` VARCHAR(120) NOT NULL,
  `user_role` ENUM('GURU_PJ', 'GURU_PIKET') NOT NULL,
  `alasan` VARCHAR(255) NULL,
  `tutup_kas_id` VARCHAR(64) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cash_logs_date` (`session_date`, `created_at`),
  CONSTRAINT `fk_cash_logs_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_cash_logs_tutup_kas`
    FOREIGN KEY (`tutup_kas_id`) REFERENCES `tutup_kas` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. Tabel jadwal_piket (Jadwal Guru Piket Harian & Mingguan - M9)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `jadwal_piket` (
  `id` VARCHAR(64) NOT NULL,
  `schedule_date` DATE NOT NULL,
  `jam_mulai` CHAR(5) NOT NULL,
  `jam_selesai` CHAR(5) NOT NULL,
  `guru_id` VARCHAR(64) NOT NULL,
  `guru_nama` VARCHAR(120) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_jadwal_piket_date_time` (`schedule_date`, `jam_mulai`, `jam_selesai`),
  KEY `idx_jadwal_piket_guru` (`guru_id`, `schedule_date`),
  CONSTRAINT `chk_jadwal_piket_time` CHECK (`jam_mulai` < `jam_selesai`),
  CONSTRAINT `fk_jadwal_piket_guru`
    FOREIGN KEY (`guru_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEED DATA AWAL (Konversi 1:1 dari D:\kantinku\src\services\seed.ts)
-- ============================================================================

-- 1. Akun Pengguna (password_hash wajib diganti hash bcrypt asli saat Phase 1)
INSERT INTO `users` (`id`, `username`, `password_hash`, `nama`, `user_role`, `foto_url`, `is_active`, `created_at`)
VALUES
  ('u-pj-1', 'siti.pj', '$2b$10$REPLACE_WITH_BCRYPT_HASH_FOR_KANTIN123', 'Bu Siti Rahmawati', 'GURU_PJ', NULL, 1, NOW()),
  ('u-piket-1', 'budi.piket', '$2b$10$REPLACE_WITH_BCRYPT_HASH_FOR_PIKET123', 'Pak Budi Santoso', 'GURU_PIKET', NULL, 1, NOW()),
  ('u-piket-2', 'aminah.piket', '$2b$10$REPLACE_WITH_BCRYPT_HASH_FOR_PIKET123', 'Ibu Aminah', 'GURU_PIKET', NULL, 1, NOW())
ON DUPLICATE KEY UPDATE
  `nama` = VALUES(`nama`),
  `user_role` = VALUES(`user_role`),
  `is_active` = VALUES(`is_active`);

-- 2. Hak Akses Pengguna
INSERT IGNORE INTO `user_permissions` (`user_id`, `permission_id`)
VALUES
  -- Bu Siti Rahmawati (GURU_PJ: semua izin)
  ('u-pj-1', 'dashboard'),
  ('u-pj-1', 'stok'),
  ('u-pj-1', 'kasir'),
  ('u-pj-1', 'riwayat'),
  ('u-pj-1', 'laporan'),
  ('u-pj-1', 'kas'),
  ('u-pj-1', 'tutup_kas'),
  ('u-pj-1', 'jadwal'),
  -- Pak Budi Santoso (GURU_PIKET)
  ('u-piket-1', 'dashboard'),
  ('u-piket-1', 'kasir'),
  ('u-piket-1', 'tutup_kas'),
  ('u-piket-1', 'stok'),
  -- Ibu Aminah (GURU_PIKET)
  ('u-piket-2', 'kasir'),
  ('u-piket-2', 'tutup_kas');

-- 3. Konfigurasi Aplikasi & Identitas Struk (singleton id = 1)
INSERT INTO `app_config` (
  `id`,
  `cetak_bukti`,
  `foto_produk`,
  `default_min_stok`,
  `receipt_canteen_name`,
  `receipt_school_name`,
  `receipt_school_address`,
  `receipt_footer_text`,
  `updated_by`
)
VALUES (
  1,
  1,
  1,
  5,
  'Kantin Sehat',
  'SDN Kebon Pedes 1',
  'Kabupaten Bogor',
  'Terima kasih atas pembeliannya.',
  'u-pj-1'
)
ON DUPLICATE KEY UPDATE
  `cetak_bukti` = VALUES(`cetak_bukti`),
  `foto_produk` = VALUES(`foto_produk`),
  `default_min_stok` = VALUES(`default_min_stok`),
  `receipt_canteen_name` = VALUES(`receipt_canteen_name`),
  `receipt_school_name` = VALUES(`receipt_school_name`),
  `receipt_school_address` = VALUES(`receipt_school_address`),
  `receipt_footer_text` = VALUES(`receipt_footer_text`);

-- 4. Produk Kantin (5 item; pk-4 dan pk-5 berada di bawah batas stok minimum)
INSERT INTO `produk_kantin` (`id`, `nama`, `kategori`, `harga_jual`, `stok`, `min_stok`, `foto_url`, `updated_at`)
VALUES
  ('pk-1', 'Roti Goreng', 'Makanan', 3000, 24, 5, NULL, NOW()),
  ('pk-2', 'Es Teh Ikat', 'Minuman', 1000, 35, 10, NULL, NOW()),
  ('pk-3', 'Nasi Uduk', 'Makanan Berat', 7000, 12, 5, NULL, NOW()),
  ('pk-4', 'Susu UHT Kotak', 'Minuman', 4000, 3, 6, NULL, NOW()),
  ('pk-5', 'Biskuit Cokelat', 'Camilan', 2000, 2, 5, NULL, NOW())
ON DUPLICATE KEY UPDATE
  `nama` = VALUES(`nama`),
  `kategori` = VALUES(`kategori`),
  `harga_jual` = VALUES(`harga_jual`),
  `stok` = VALUES(`stok`),
  `min_stok` = VALUES(`min_stok`);

-- 5. Produk Titipan (2 item; bagian_pemilik + bagian_kantin = harga_jual)
INSERT INTO `produk_titipan` (
  `id`, `nama`, `nama_pemilik`, `harga_jual`, `bagian_pemilik`, `bagian_kantin`,
  `stok`, `min_stok`, `terjual`, `dikembalikan`, `is_active`, `updated_at`
)
VALUES
  ('pt-1', 'Bolu Titipan', 'Ibu Wati', 3000, 2500, 500, 15, 4, 0, 0, 1, NOW()),
  ('pt-2', 'Risoles Titipan', 'Ibu Rina', 2500, 2000, 500, 10, 4, 0, 0, 1, NOW())
ON DUPLICATE KEY UPDATE
  `nama` = VALUES(`nama`),
  `nama_pemilik` = VALUES(`nama_pemilik`),
  `harga_jual` = VALUES(`harga_jual`),
  `bagian_pemilik` = VALUES(`bagian_pemilik`),
  `bagian_kantin` = VALUES(`bagian_kantin`),
  `stok` = VALUES(`stok`),
  `min_stok` = VALUES(`min_stok`),
  `is_active` = VALUES(`is_active`);

-- 6. Mutasi Kas Awal (1 baris SALDO_AWAL hari ini pukul 07:00:00)
INSERT INTO `kas_mutasi` (
  `id`, `occurred_at`, `entry_date`, `cash_type`, `keterangan`, `amount`, `entry_source`, `transaksi_id`, `user_id`
)
VALUES (
  'km-init',
  CONCAT(CURDATE(), ' 07:00:00'),
  CURDATE(),
  'SALDO_AWAL',
  'Saldo awal kas kantin',
  100000,
  'MANUAL',
  NULL,
  'u-pj-1'
)
ON DUPLICATE KEY UPDATE
  `keterangan` = VALUES(`keterangan`),
  `amount` = VALUES(`amount`);

-- 7. Jadwal Guru Piket Hari Ini (2 shift berurutan tanpa tabrakan)
INSERT INTO `jadwal_piket` (`id`, `schedule_date`, `jam_mulai`, `jam_selesai`, `guru_id`, `guru_nama`)
VALUES
  ('jp-today-1', CURDATE(), '07:00', '12:00', 'u-piket-1', 'Pak Budi Santoso'),
  ('jp-today-2', CURDATE(), '12:00', '19:30', 'u-piket-2', 'Ibu Aminah')
ON DUPLICATE KEY UPDATE
  `jam_mulai` = VALUES(`jam_mulai`),
  `jam_selesai` = VALUES(`jam_selesai`),
  `guru_id` = VALUES(`guru_id`),
  `guru_nama` = VALUES(`guru_nama`);

-- Tabel mutasi_titipan, transaksi, transaksi_items, tutup_kas,
-- cash_session_locks, dan cash_session_logs sengaja kosong sesuai seed.ts awal.
