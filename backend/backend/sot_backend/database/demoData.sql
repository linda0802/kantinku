-- ============================================================================
-- Sistem Informasi Kantin - SDN Kebon Pedes 1 · Kabupaten Bogor
-- Source of Truth Schema + Demo Seed Data (MySQL 8+)
-- Timezone: Asia/Jakarta (UTC+07:00)
-- ============================================================================
-- Catatan:
--   Kolom password_hash pada 3 akun demo diisi placeholder.
--   Jalankan `npm run seed:passwords` setelah import file ini untuk mengisi
--   hash bcrypt yang valid.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `kantinku_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `kantinku_db`;

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- ----------------------------------------------------------------------------
-- 1. users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(36) NOT NULL,
  `username` VARCHAR(60) NOT NULL,
  `nama` VARCHAR(120) NOT NULL,
  `nip` VARCHAR(40) NULL,
  `role` ENUM('GURU_PJ', 'GURU_PIKET') NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `permissions` JSON NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  KEY `idx_users_role_active` (`role`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. kantin_config (singleton row id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `kantin_config` (
  `id` INT NOT NULL,
  `nama_sekolah` VARCHAR(150) NOT NULL,
  `nama_unit` VARCHAR(150) NOT NULL,
  `alamat` VARCHAR(255) NULL,
  `nama_kantin` VARCHAR(150) NOT NULL,
  `nama_pj` VARCHAR(120) NULL,
  `nip_pj` VARCHAR(40) NULL,
  `qris_merchant` VARCHAR(150) NULL,
  `qris_info` TEXT NULL,
  `persen_titipan_default` DECIMAL(5,2) NOT NULL DEFAULT 20.00,
  `batas_stok_menipis` INT NOT NULL DEFAULT 5,
  `footer_struk` VARCHAR(255) NULL,
  `updated_by` VARCHAR(36) NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `chk_kantin_config_singleton` CHECK (`id` = 1),
  CONSTRAINT `fk_kantin_config_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. produk_kantin
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `produk_kantin` (
  `id` VARCHAR(36) NOT NULL,
  `kode` VARCHAR(30) NOT NULL,
  `nama` VARCHAR(150) NOT NULL,
  `kategori` VARCHAR(60) NOT NULL DEFAULT 'Makanan',
  `satuan` VARCHAR(30) NOT NULL DEFAULT 'pcs',
  `harga_beli` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `harga_jual` DECIMAL(12,2) NOT NULL,
  `stok` INT NOT NULL DEFAULT 0,
  `stok_minimum` INT NOT NULL DEFAULT 5,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_produk_kantin_kode` (`kode`),
  KEY `idx_produk_kantin_active_stok` (`is_active`, `stok`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. produk_titipan
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `produk_titipan` (
  `id` VARCHAR(36) NOT NULL,
  `kode` VARCHAR(30) NOT NULL,
  `nama` VARCHAR(150) NOT NULL,
  `penitip` VARCHAR(120) NOT NULL,
  `no_hp_penitip` VARCHAR(30) NULL,
  `kategori` VARCHAR(60) NOT NULL DEFAULT 'Snack',
  `satuan` VARCHAR(30) NOT NULL DEFAULT 'pcs',
  `harga_jual` DECIMAL(12,2) NOT NULL,
  `bagian_kantin` DECIMAL(12,2) NOT NULL,
  `bagian_penitip` DECIMAL(12,2) NOT NULL,
  `stok_awal` INT NOT NULL DEFAULT 0,
  `stok` INT NOT NULL DEFAULT 0,
  `terjual` INT NOT NULL DEFAULT 0,
  `kembali` INT NOT NULL DEFAULT 0,
  `stok_minimum` INT NOT NULL DEFAULT 5,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_produk_titipan_kode` (`kode`),
  KEY `idx_produk_titipan_active_stok` (`is_active`, `stok`),
  CONSTRAINT `chk_produk_titipan_split` CHECK (`bagian_kantin` >= 0 AND `bagian_penitip` >= 0 AND `bagian_kantin` + `bagian_penitip` = `harga_jual`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. titipan_mutasi
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `titipan_mutasi` (
  `id` VARCHAR(36) NOT NULL,
  `produk_titipan_id` VARCHAR(36) NOT NULL,
  `tanggal` DATE NOT NULL,
  `jenis` ENUM('MASUK', 'KEMBALI', 'KURANG') NOT NULL,
  `jumlah` INT NOT NULL,
  `stok_sebelum` INT NOT NULL,
  `stok_sesudah` INT NOT NULL,
  `catatan` VARCHAR(255) NULL,
  `created_by` VARCHAR(36) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_titipan_mutasi_produk_tgl` (`produk_titipan_id`, `tanggal`),
  KEY `idx_titipan_mutasi_tanggal` (`tanggal`),
  CONSTRAINT `fk_titipan_mutasi_produk` FOREIGN KEY (`produk_titipan_id`) REFERENCES `produk_titipan`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_titipan_mutasi_user` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. transaksi
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `transaksi` (
  `id` VARCHAR(36) NOT NULL,
  `nomor_transaksi` VARCHAR(32) NOT NULL,
  `tanggal` DATE NOT NULL,
  `waktu` DATETIME NOT NULL,
  `metode_bayar` ENUM('CASH', 'QR') NOT NULL,
  `total_kantin` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_titipan` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_bagian_kantin_titipan` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_bagian_penitip` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `grand_total` DECIMAL(12,2) NOT NULL,
  `uang_diterima` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `kembalian` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('SELESAI', 'DIBATALKAN') NOT NULL DEFAULT 'SELESAI',
  `alasan_batal` VARCHAR(255) NULL,
  `cancelled_by` VARCHAR(36) NULL,
  `cancelled_at` DATETIME NULL,
  `catatan` VARCHAR(255) NULL,
  `kasir_id` VARCHAR(36) NOT NULL,
  `kasir_nama` VARCHAR(120) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_transaksi_nomor` (`nomor_transaksi`),
  KEY `idx_transaksi_tanggal_status` (`tanggal`, `status`),
  KEY `idx_transaksi_metode_tanggal` (`metode_bayar`, `tanggal`),
  CONSTRAINT `fk_transaksi_kasir` FOREIGN KEY (`kasir_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_transaksi_cancelled_by` FOREIGN KEY (`cancelled_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. transaksi_items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `transaksi_items` (
  `id` VARCHAR(36) NOT NULL,
  `transaksi_id` VARCHAR(36) NOT NULL,
  `sumber` ENUM('KANTIN', 'TITIPAN') NOT NULL,
  `produk_id` VARCHAR(36) NOT NULL,
  `nama_produk` VARCHAR(150) NOT NULL,
  `penitip` VARCHAR(120) NULL,
  `satuan` VARCHAR(30) NOT NULL DEFAULT 'pcs',
  `qty` INT NOT NULL,
  `harga_beli` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `harga_jual` DECIMAL(12,2) NOT NULL,
  `bagian_kantin` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `bagian_penitip` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `subtotal` DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_transaksi_items_trx` (`transaksi_id`),
  KEY `idx_transaksi_items_sumber_produk` (`sumber`, `produk_id`),
  CONSTRAINT `fk_transaksi_items_trx` FOREIGN KEY (`transaksi_id`) REFERENCES `transaksi`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. kas_mutasi
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `kas_mutasi` (
  `id` VARCHAR(36) NOT NULL,
  `tanggal` DATE NOT NULL,
  `waktu` DATETIME NOT NULL,
  `jenis` ENUM('SALDO_AWAL', 'KAS_MASUK', 'KAS_KELUAR', 'PENGAMBILAN') NOT NULL,
  `arah` ENUM('MASUK', 'KELUAR') NOT NULL,
  `sumber` ENUM('TRANSAKSI', 'BATAL_TRANSAKSI', 'MANUAL') NOT NULL DEFAULT 'MANUAL',
  `referensi_id` VARCHAR(36) NULL,
  `nominal` DECIMAL(12,2) NOT NULL,
  `keterangan` VARCHAR(255) NOT NULL,
  `created_by` VARCHAR(36) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_kas_mutasi_tanggal` (`tanggal`),
  KEY `idx_kas_mutasi_referensi` (`sumber`, `referensi_id`),
  CONSTRAINT `fk_kas_mutasi_user` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. tutup_kas
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `tutup_kas` (
  `id` VARCHAR(36) NOT NULL,
  `tanggal` DATE NOT NULL,
  `saldo_awal` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `penjualan_cash` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `penjualan_qr` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_penjualan` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `kas_masuk_manual` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `kas_keluar_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_transaksi` INT NOT NULL DEFAULT 0,
  `total_batal` INT NOT NULL DEFAULT 0,
  `total_bagian_penitip` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `saldo_sistem` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `uang_fisik` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `selisih` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `catatan` VARCHAR(255) NULL,
  `status` ENUM('MENUNGGU_REVIEW', 'DISETUJUI', 'PERLU_REVISI') NOT NULL DEFAULT 'MENUNGGU_REVIEW',
  `is_locked` TINYINT(1) NOT NULL DEFAULT 1,
  `closed_by` VARCHAR(36) NOT NULL,
  `closed_at` DATETIME NOT NULL,
  `reviewed_by` VARCHAR(36) NULL,
  `reviewed_at` DATETIME NULL,
  `review_catatan` VARCHAR(255) NULL,
  `reopen_count` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tutup_kas_tanggal` (`tanggal`),
  KEY `idx_tutup_kas_status_locked` (`status`, `is_locked`),
  CONSTRAINT `fk_tutup_kas_closed_by` FOREIGN KEY (`closed_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_tutup_kas_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. session_lock_logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `session_lock_logs` (
  `id` VARCHAR(36) NOT NULL,
  `tanggal` DATE NOT NULL,
  `aksi` ENUM('LOCK', 'REOPEN', 'REVIEW') NOT NULL,
  `alasan` VARCHAR(255) NULL,
  `metadata` JSON NULL,
  `actor_id` VARCHAR(36) NOT NULL,
  `actor_nama` VARCHAR(120) NOT NULL,
  `actor_role` ENUM('GURU_PJ', 'GURU_PIKET') NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_session_lock_logs_tanggal` (`tanggal`),
  CONSTRAINT `fk_session_lock_logs_actor` FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. jadwal_piket
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `jadwal_piket` (
  `id` VARCHAR(36) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `hari` TINYINT NOT NULL,
  `jam_mulai` CHAR(5) NOT NULL,
  `jam_selesai` CHAR(5) NOT NULL,
  `catatan` VARCHAR(255) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_jadwal_piket_hari_active` (`hari`, `is_active`),
  CONSTRAINT `chk_jadwal_piket_hari` CHECK (`hari` BETWEEN 1 AND 7),
  CONSTRAINT `fk_jadwal_piket_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEED DATA
-- ============================================================================

-- 3 Demo Accounts (password_hash diisi via `npm run seed:passwords`)
INSERT INTO `users` (`id`, `username`, `nama`, `nip`, `role`, `password_hash`, `permissions`, `is_active`)
VALUES
  (
    'usr-pj-001',
    'siti.pj',
    'Siti Rahmawati, S.Pd',
    '198405122010012015',
    'GURU_PJ',
    '__SEED_WITH_BCRYPT__',
    JSON_ARRAY('dashboard','stok','kasir','transaksi','laporan','kas','tutup_kas','jadwal','settings'),
    1
  ),
  (
    'usr-piket-001',
    'budi.piket',
    'Budi Santoso, S.Pd',
    '199003212019031008',
    'GURU_PIKET',
    '__SEED_WITH_BCRYPT__',
    JSON_ARRAY('dashboard','stok','kasir','transaksi','laporan','kas','tutup_kas','jadwal'),
    1
  ),
  (
    'usr-piket-002',
    'aminah.piket',
    'Aminah Kurnia, S.Pd',
    '199208152020122011',
    'GURU_PIKET',
    '__SEED_WITH_BCRYPT__',
    JSON_ARRAY('stok','kasir','transaksi','tutup_kas'),
    1
  )
ON DUPLICATE KEY UPDATE
  `nama` = VALUES(`nama`),
  `nip` = VALUES(`nip`),
  `role` = VALUES(`role`),
  `permissions` = VALUES(`permissions`),
  `is_active` = VALUES(`is_active`);

-- Konfigurasi Kantin (singleton id = 1)
INSERT INTO `kantin_config` (
  `id`, `nama_sekolah`, `nama_unit`, `alamat`, `nama_kantin`,
  `nama_pj`, `nip_pj`, `qris_merchant`, `qris_info`,
  `persen_titipan_default`, `batas_stok_menipis`, `footer_struk`, `updated_by`
)
VALUES (
  1,
  'SDN Kebon Pedes 1',
  'Kabupaten Bogor',
  'Jl. Kebon Pedes No. 1, Kec. Tanah Sareal, Bogor',
  'Kantin Sehat SDN Kebon Pedes 1',
  'Siti Rahmawati, S.Pd',
  '198405122010012015',
  'KANTIN SDN KEBON PEDES 1',
  'Scan QRIS di meja kasir dan pastikan nominal sesuai struk.',
  20.00,
  5,
  'Terima kasih telah jajan sehat di Kantin SDN Kebon Pedes 1!',
  'usr-pj-001'
)
ON DUPLICATE KEY UPDATE
  `nama_sekolah` = VALUES(`nama_sekolah`),
  `nama_unit` = VALUES(`nama_unit`),
  `nama_kantin` = VALUES(`nama_kantin`);

-- Produk Kantin
INSERT INTO `produk_kantin` (`id`, `kode`, `nama`, `kategori`, `satuan`, `harga_beli`, `harga_jual`, `stok`, `stok_minimum`, `is_active`)
VALUES
  ('pk-001', 'KNT-001', 'Air Mineral Gelas', 'Minuman', 'cup', 500.00, 1000.00, 48, 10, 1),
  ('pk-002', 'KNT-002', 'Susu Kotak Cokelat', 'Minuman', 'pcs', 2800.00, 4000.00, 24, 6, 1),
  ('pk-003', 'KNT-003', 'Roti Sobek Mini', 'Makanan', 'pcs', 2000.00, 3000.00, 18, 5, 1),
  ('pk-004', 'KNT-004', 'Nasi Uduk Kemasan', 'Makanan', 'porsi', 4500.00, 6000.00, 15, 5, 1),
  ('pk-005', 'KNT-005', 'Biskuit Gandum', 'Snack', 'bungkus', 1500.00, 2500.00, 4, 5, 1),
  ('pk-006', 'KNT-006', 'Teh Kotak Melati', 'Minuman', 'pcs', 2500.00, 3500.00, 3, 5, 1)
ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);

-- Produk Titipan (bagian_kantin + bagian_penitip = harga_jual)
INSERT INTO `produk_titipan` (
  `id`, `kode`, `nama`, `penitip`, `no_hp_penitip`, `kategori`, `satuan`,
  `harga_jual`, `bagian_kantin`, `bagian_penitip`,
  `stok_awal`, `stok`, `terjual`, `kembali`, `stok_minimum`, `is_active`
)
VALUES
  ('pt-001', 'TTP-001', 'Lemper Ayam', 'Bu Wati', '081234567801', 'Makanan', 'pcs', 2500.00, 500.00, 2000.00, 25, 19, 6, 0, 5, 1),
  ('pt-002', 'TTP-002', 'Risol Mayo', 'Bu Ani', '081234567802', 'Snack', 'pcs', 3000.00, 500.00, 2500.00, 20, 16, 4, 0, 5, 1),
  ('pt-003', 'TTP-003', 'Puding Buah Cup', 'Bu Rina', '081234567803', 'Dessert', 'cup', 3000.00, 600.00, 2400.00, 15, 12, 3, 0, 5, 1),
  ('pt-004', 'TTP-004', 'Kue Sus Vla', 'Pak Dedi', '081234567804', 'Snack', 'pcs', 2000.00, 400.00, 1600.00, 10, 4, 6, 0, 5, 1)
ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);

-- Jadwal Piket (Senin s.d. Jumat, 1=Senin..5=Jumat)
INSERT INTO `jadwal_piket` (`id`, `user_id`, `hari`, `jam_mulai`, `jam_selesai`, `catatan`, `is_active`)
VALUES
  ('jdw-001', 'usr-piket-001', 1, '07:00', '12:00', 'Piket Senin Pagi', 1),
  ('jdw-002', 'usr-piket-002', 2, '07:00', '12:00', 'Piket Selasa Pagi', 1),
  ('jdw-003', 'usr-piket-001', 3, '07:00', '12:00', 'Piket Rabu Pagi', 1),
  ('jdw-004', 'usr-piket-002', 4, '07:00', '12:00', 'Piket Kamis Pagi', 1),
  ('jdw-005', 'usr-pj-001',    5, '07:00', '11:30', 'Piket Jumat (PJ)', 1)
ON DUPLICATE KEY UPDATE `catatan` = VALUES(`catatan`);

-- Saldo Awal Kas
INSERT INTO `kas_mutasi` (`id`, `tanggal`, `waktu`, `jenis`, `arah`, `sumber`, `referensi_id`, `nominal`, `keterangan`, `created_by`)
VALUES
  ('kas-seed-001', CURDATE(), CONCAT(CURDATE(), ' 06:45:00'), 'SALDO_AWAL', 'MASUK', 'MANUAL', NULL, 200000.00, 'Saldo awal kas modal kembalian', 'usr-pj-001')
ON DUPLICATE KEY UPDATE `keterangan` = VALUES(`keterangan`);
