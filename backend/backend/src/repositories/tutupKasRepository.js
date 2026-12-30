'use strict';

const { query } = require('../config/db');

async function findByDate(tanggal, conn = null) {
  const rows = await query(
    `SELECT tk.*, u1.nama AS closed_by_nama, u2.nama AS reviewed_by_nama
     FROM tutup_kas tk
     LEFT JOIN users u1 ON u1.id = tk.closed_by
     LEFT JOIN users u2 ON u2.id = tk.reviewed_by
     WHERE tk.tanggal = ? LIMIT 1`,
    [tanggal],
    conn
  );
  return rows[0] || null;
}

async function findById(id, conn = null) {
  const rows = await query(
    `SELECT tk.*, u1.nama AS closed_by_nama, u2.nama AS reviewed_by_nama
     FROM tutup_kas tk
     LEFT JOIN users u1 ON u1.id = tk.closed_by
     LEFT JOIN users u2 ON u2.id = tk.reviewed_by
     WHERE tk.id = ? LIMIT 1`,
    [id],
    conn
  );
  return rows[0] || null;
}

async function findAll({ status, startDate, endDate } = {}, conn = null) {
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push('tk.status = ?');
    params.push(status);
  }
  if (startDate && endDate) {
    conditions.push('tk.tanggal BETWEEN ? AND ?');
    params.push(startDate, endDate);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(
    `SELECT tk.*, u1.nama AS closed_by_nama, u2.nama AS reviewed_by_nama
     FROM tutup_kas tk
     LEFT JOIN users u1 ON u1.id = tk.closed_by
     LEFT JOIN users u2 ON u2.id = tk.reviewed_by
     ${where}
     ORDER BY tk.tanggal DESC`,
    params,
    conn
  );
}

async function isDateLocked(tanggal, conn = null) {
  const rows = await query(
    'SELECT is_locked FROM tutup_kas WHERE tanggal = ? LIMIT 1',
    [tanggal],
    conn
  );
  return rows.length > 0 && Number(rows[0].is_locked) === 1;
}

async function upsertClosed(record, conn) {
  const existing = await findByDate(record.tanggal, conn);
  if (existing) {
    await query(
      `UPDATE tutup_kas
       SET saldo_awal = ?, penjualan_cash = ?, penjualan_qr = ?, total_penjualan = ?,
           kas_masuk_manual = ?, kas_keluar_total = ?, total_transaksi = ?, total_batal = ?,
           total_bagian_penitip = ?, saldo_sistem = ?, uang_fisik = ?, selisih = ?,
           catatan = ?, status = 'MENUNGGU_REVIEW', is_locked = 1,
           closed_by = ?, closed_at = ?, reviewed_by = NULL, reviewed_at = NULL, review_catatan = NULL
       WHERE tanggal = ?`,
      [
        record.saldoAwal,
        record.penjualanCash,
        record.penjualanQr,
        record.totalPenjualan,
        record.kasMasukManual,
        record.kasKeluarTotal,
        record.totalTransaksi,
        record.totalBatal,
        record.totalBagianPenitip,
        record.saldoSistem,
        record.uangFisik,
        record.selisih,
        record.catatan || null,
        record.closedBy,
        record.closedAt,
        record.tanggal,
      ],
      conn
    );
    return findByDate(record.tanggal, conn);
  }

  await query(
    `INSERT INTO tutup_kas
      (id, tanggal, saldo_awal, penjualan_cash, penjualan_qr, total_penjualan,
       kas_masuk_manual, kas_keluar_total, total_transaksi, total_batal,
       total_bagian_penitip, saldo_sistem, uang_fisik, selisih, catatan,
       status, is_locked, closed_by, closed_at, reopen_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MENUNGGU_REVIEW', 1, ?, ?, 0)`,
    [
      record.id,
      record.tanggal,
      record.saldoAwal,
      record.penjualanCash,
      record.penjualanQr,
      record.totalPenjualan,
      record.kasMasukManual,
      record.kasKeluarTotal,
      record.totalTransaksi,
      record.totalBatal,
      record.totalBagianPenitip,
      record.saldoSistem,
      record.uangFisik,
      record.selisih,
      record.catatan || null,
      record.closedBy,
      record.closedAt,
    ],
    conn
  );
  return findByDate(record.tanggal, conn);
}

async function reopenByDate(tanggal, conn) {
  await query(
    `UPDATE tutup_kas
     SET is_locked = 0, status = 'PERLU_REVISI', reopen_count = reopen_count + 1
     WHERE tanggal = ?`,
    [tanggal],
    conn
  );
  return findByDate(tanggal, conn);
}

async function reviewById(id, { status, reviewedBy, reviewedAt, reviewCatatan }, conn) {
  await query(
    `UPDATE tutup_kas
     SET status = ?, reviewed_by = ?, reviewed_at = ?, review_catatan = ?
     WHERE id = ?`,
    [status, reviewedBy, reviewedAt, reviewCatatan || null, id],
    conn
  );
  return findById(id, conn);
}

async function createLog(log, conn = null) {
  await query(
    `INSERT INTO session_lock_logs
      (id, tanggal, aksi, alasan, metadata, actor_id, actor_nama, actor_role)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      log.id,
      log.tanggal,
      log.aksi,
      log.alasan || null,
      log.metadata ? JSON.stringify(log.metadata) : null,
      log.actorId,
      log.actorNama,
      log.actorRole,
    ],
    conn
  );
}

async function findLogs({ tanggal, limit = 50 } = {}, conn = null) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 200));
  const conditions = [];
  const params = [];
  if (tanggal) {
    conditions.push('tanggal = ?');
    params.push(tanggal);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(
    `SELECT * FROM session_lock_logs ${where} ORDER BY created_at DESC LIMIT ${safeLimit}`,
    params,
    conn
  );
}

module.exports = {
  findByDate,
  findById,
  findAll,
  isDateLocked,
  upsertClosed,
  reopenByDate,
  reviewById,
  createLog,
  findLogs,
};
