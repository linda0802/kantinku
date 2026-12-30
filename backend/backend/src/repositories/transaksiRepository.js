'use strict';

const { query } = require('../config/db');

async function getNextSequenceForDate(prefix, conn) {
  const rows = await query(
    `SELECT nomor_transaksi FROM transaksi
     WHERE nomor_transaksi LIKE ?
     ORDER BY nomor_transaksi DESC
     LIMIT 1
     FOR UPDATE`,
    [`${prefix}%`],
    conn
  );
  if (!rows.length) return 1;
  const lastNo = rows[0].nomor_transaksi;
  const suffix = lastNo.slice(prefix.length);
  const parsed = Number.parseInt(suffix, 10);
  return Number.isNaN(parsed) ? 1 : parsed + 1;
}

async function createTransaksi(trx, conn) {
  await query(
    `INSERT INTO transaksi
      (id, nomor_transaksi, tanggal, waktu, metode_bayar, total_kantin, total_titipan,
       total_bagian_kantin_titipan, total_bagian_penitip, grand_total, uang_diterima,
       kembalian, status, catatan, kasir_id, kasir_nama)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      trx.id,
      trx.nomorTransaksi,
      trx.tanggal,
      trx.waktu,
      trx.metodeBayar,
      trx.totalKantin,
      trx.totalTitipan,
      trx.totalBagianKantinTitipan,
      trx.totalBagianPenitip,
      trx.grandTotal,
      trx.uangDiterima,
      trx.kembalian,
      trx.status || 'SELESAI',
      trx.catatan || null,
      trx.kasirId,
      trx.kasirNama,
    ],
    conn
  );
}

async function createTransaksiItems(items, conn) {
  for (const item of items) {
    await query(
      `INSERT INTO transaksi_items
        (id, transaksi_id, sumber, produk_id, nama_produk, penitip, satuan, qty,
         harga_beli, harga_jual, bagian_kantin, bagian_penitip, subtotal)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.transaksiId,
        item.sumber,
        item.produkId,
        item.namaProduk,
        item.penitip || null,
        item.satuan || 'pcs',
        item.qty,
        item.hargaBeli || 0,
        item.hargaJual,
        item.bagianKantin || 0,
        item.bagianPenitip || 0,
        item.subtotal,
      ],
      conn
    );
  }
}

async function findAll({ search, startDate, endDate, tanggal, status, metodeBayar } = {}, conn = null) {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push('(nomor_transaksi LIKE ? OR kasir_nama LIKE ? OR catatan LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (tanggal) {
    conditions.push('tanggal = ?');
    params.push(tanggal);
  } else if (startDate && endDate) {
    conditions.push('tanggal BETWEEN ? AND ?');
    params.push(startDate, endDate);
  } else if (startDate) {
    conditions.push('tanggal >= ?');
    params.push(startDate);
  } else if (endDate) {
    conditions.push('tanggal <= ?');
    params.push(endDate);
  }
  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (metodeBayar) {
    conditions.push('metode_bayar = ?');
    params.push(metodeBayar);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(
    `SELECT * FROM transaksi ${where} ORDER BY waktu DESC, created_at DESC`,
    params,
    conn
  );
}

async function findById(id, conn = null) {
  const rows = await query('SELECT * FROM transaksi WHERE id = ? LIMIT 1', [id], conn);
  return rows[0] || null;
}

async function findByIdForUpdate(id, conn) {
  const rows = await query('SELECT * FROM transaksi WHERE id = ? LIMIT 1 FOR UPDATE', [id], conn);
  return rows[0] || null;
}

async function findItemsByTransaksiId(transaksiId, conn = null) {
  return query('SELECT * FROM transaksi_items WHERE transaksi_id = ? ORDER BY id ASC', [transaksiId], conn);
}

async function cancelTransaksi(id, { alasanBatal, cancelledBy, cancelledAt }, conn) {
  await query(
    `UPDATE transaksi
     SET status = 'DIBATALKAN', alasan_batal = ?, cancelled_by = ?, cancelled_at = ?
     WHERE id = ?`,
    [alasanBatal, cancelledBy, cancelledAt, id],
    conn
  );
  return findById(id, conn);
}

async function getDailySummary(tanggal, conn = null) {
  const rows = await query(
    `SELECT
       COUNT(CASE WHEN status = 'SELESAI' THEN 1 END) AS total_transaksi,
       COUNT(CASE WHEN status = 'DIBATALKAN' THEN 1 END) AS total_batal,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN grand_total ELSE 0 END), 0) AS total_penjualan,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' AND metode_bayar = 'CASH' THEN grand_total ELSE 0 END), 0) AS penjualan_cash,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' AND metode_bayar = 'QR' THEN grand_total ELSE 0 END), 0) AS penjualan_qr,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN total_kantin ELSE 0 END), 0) AS total_kantin,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN total_titipan ELSE 0 END), 0) AS total_titipan,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN total_bagian_kantin_titipan ELSE 0 END), 0) AS total_bagian_kantin_titipan,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN total_bagian_penitip ELSE 0 END), 0) AS total_bagian_penitip
     FROM transaksi
     WHERE tanggal = ?`,
    [tanggal],
    conn
  );
  return rows[0];
}

async function getRangeSummary(startDate, endDate, conn = null) {
  const rows = await query(
    `SELECT
       COUNT(CASE WHEN status = 'SELESAI' THEN 1 END) AS total_transaksi,
       COUNT(CASE WHEN status = 'DIBATALKAN' THEN 1 END) AS total_batal,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN grand_total ELSE 0 END), 0) AS total_penjualan,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' AND metode_bayar = 'CASH' THEN grand_total ELSE 0 END), 0) AS penjualan_cash,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' AND metode_bayar = 'QR' THEN grand_total ELSE 0 END), 0) AS penjualan_qr,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN total_kantin ELSE 0 END), 0) AS total_kantin,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN total_titipan ELSE 0 END), 0) AS total_titipan,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN total_bagian_kantin_titipan ELSE 0 END), 0) AS total_bagian_kantin_titipan,
       COALESCE(SUM(CASE WHEN status = 'SELESAI' THEN total_bagian_penitip ELSE 0 END), 0) AS total_bagian_penitip
     FROM transaksi
     WHERE tanggal BETWEEN ? AND ?`,
    [startDate, endDate],
    conn
  );
  return rows[0];
}

async function getChartSeriesByDate(startDate, endDate, conn = null) {
  return query(
    `SELECT
       tanggal,
       COUNT(*) AS total_transaksi,
       COALESCE(SUM(grand_total), 0) AS total_penjualan,
       COALESCE(SUM(CASE WHEN metode_bayar = 'CASH' THEN grand_total ELSE 0 END), 0) AS penjualan_cash,
       COALESCE(SUM(CASE WHEN metode_bayar = 'QR' THEN grand_total ELSE 0 END), 0) AS penjualan_qr
     FROM transaksi
     WHERE status = 'SELESAI' AND tanggal BETWEEN ? AND ?
     GROUP BY tanggal
     ORDER BY tanggal ASC`,
    [startDate, endDate],
    conn
  );
}

async function getTopProducts(startDate, endDate, limit = 5, conn = null) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 5, 50));
  return query(
    `SELECT
       ti.sumber,
       ti.produk_id,
       ti.nama_produk,
       ti.penitip,
       SUM(ti.qty) AS total_qty,
       SUM(ti.subtotal) AS total_omzet
     FROM transaksi_items ti
     JOIN transaksi t ON t.id = ti.transaksi_id
     WHERE t.status = 'SELESAI' AND t.tanggal BETWEEN ? AND ?
     GROUP BY ti.sumber, ti.produk_id, ti.nama_produk, ti.penitip
     ORDER BY total_qty DESC, total_omzet DESC
     LIMIT ${safeLimit}`,
    [startDate, endDate],
    conn
  );
}

async function getProfitBreakdown(startDate, endDate, conn = null) {
  const rows = await query(
    `SELECT
       COALESCE(SUM(CASE WHEN ti.sumber = 'KANTIN' THEN (ti.harga_jual - ti.harga_beli) * ti.qty ELSE 0 END), 0) AS laba_kantin,
       COALESCE(SUM(CASE WHEN ti.sumber = 'TITIPAN' THEN ti.bagian_kantin * ti.qty ELSE 0 END), 0) AS laba_titipan_kantin,
       COALESCE(SUM(CASE WHEN ti.sumber = 'TITIPAN' THEN ti.bagian_penitip * ti.qty ELSE 0 END), 0) AS hak_penitip
     FROM transaksi_items ti
     JOIN transaksi t ON t.id = ti.transaksi_id
     WHERE t.status = 'SELESAI' AND t.tanggal BETWEEN ? AND ?`,
    [startDate, endDate],
    conn
  );
  return rows[0];
}

async function getTitipanSettlementByPenitip(startDate, endDate, conn = null) {
  return query(
    `SELECT
       COALESCE(ti.penitip, '-') AS penitip,
       SUM(ti.qty) AS total_qty,
       SUM(ti.subtotal) AS total_omzet,
       SUM(ti.bagian_kantin * ti.qty) AS bagian_kantin,
       SUM(ti.bagian_penitip * ti.qty) AS bagian_penitip
     FROM transaksi_items ti
     JOIN transaksi t ON t.id = ti.transaksi_id
     WHERE t.status = 'SELESAI' AND ti.sumber = 'TITIPAN' AND t.tanggal BETWEEN ? AND ?
     GROUP BY COALESCE(ti.penitip, '-')
     ORDER BY bagian_penitip DESC`,
    [startDate, endDate],
    conn
  );
}

module.exports = {
  getNextSequenceForDate,
  createTransaksi,
  createTransaksiItems,
  findAll,
  findById,
  findByIdForUpdate,
  findItemsByTransaksiId,
  cancelTransaksi,
  getDailySummary,
  getRangeSummary,
  getChartSeriesByDate,
  getTopProducts,
  getProfitBreakdown,
  getTitipanSettlementByPenitip,
};
