'use strict';

const { query } = require('../config/db');

async function findAll({ tanggal, startDate, endDate, jenis, arah, sumber } = {}, conn = null) {
  const conditions = [];
  const params = [];

  if (tanggal) {
    conditions.push('km.tanggal = ?');
    params.push(tanggal);
  } else if (startDate && endDate) {
    conditions.push('km.tanggal BETWEEN ? AND ?');
    params.push(startDate, endDate);
  }
  if (jenis) {
    conditions.push('km.jenis = ?');
    params.push(jenis);
  }
  if (arah) {
    conditions.push('km.arah = ?');
    params.push(arah);
  }
  if (sumber) {
    conditions.push('km.sumber = ?');
    params.push(sumber);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(
    `SELECT km.*, u.nama AS created_by_nama
     FROM kas_mutasi km
     LEFT JOIN users u ON u.id = km.created_by
     ${where}
     ORDER BY km.waktu DESC, km.created_at DESC`,
    params,
    conn
  );
}

async function findById(id, conn = null) {
  const rows = await query(
    `SELECT km.*, u.nama AS created_by_nama
     FROM kas_mutasi km
     LEFT JOIN users u ON u.id = km.created_by
     WHERE km.id = ? LIMIT 1`,
    [id],
    conn
  );
  return rows[0] || null;
}

async function create(entry, conn = null) {
  await query(
    `INSERT INTO kas_mutasi
      (id, tanggal, waktu, jenis, arah, sumber, referensi_id, nominal, keterangan, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.id,
      entry.tanggal,
      entry.waktu,
      entry.jenis,
      entry.arah,
      entry.sumber || 'MANUAL',
      entry.referensiId || null,
      entry.nominal,
      entry.keterangan,
      entry.createdBy,
    ],
    conn
  );
  return findById(entry.id, conn);
}

async function getSummary({ tanggal, startDate, endDate } = {}, conn = null) {
  const conditions = [];
  const params = [];

  if (tanggal) {
    conditions.push('tanggal = ?');
    params.push(tanggal);
  } else if (startDate && endDate) {
    conditions.push('tanggal BETWEEN ? AND ?');
    params.push(startDate, endDate);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await query(
    `SELECT
       COALESCE(SUM(CASE WHEN arah = 'MASUK' THEN nominal ELSE 0 END), 0) AS total_masuk,
       COALESCE(SUM(CASE WHEN arah = 'KELUAR' THEN nominal ELSE 0 END), 0) AS total_keluar,
       COALESCE(SUM(CASE WHEN jenis = 'SALDO_AWAL' THEN nominal ELSE 0 END), 0) AS saldo_awal,
       COALESCE(SUM(CASE WHEN jenis = 'KAS_MASUK' AND sumber = 'MANUAL' THEN nominal ELSE 0 END), 0) AS kas_masuk_manual,
       COALESCE(SUM(CASE WHEN jenis IN ('KAS_KELUAR', 'PENGAMBILAN') THEN nominal ELSE 0 END), 0) AS kas_keluar_total
     FROM kas_mutasi ${where}`,
    params,
    conn
  );
  return rows[0];
}

module.exports = {
  findAll,
  findById,
  create,
  getSummary,
};
