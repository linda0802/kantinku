'use strict';

const { query } = require('../config/db');

async function findAll({ search, penitip, isActive, lowStockOnly } = {}, conn = null) {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push('(nama LIKE ? OR kode LIKE ? OR penitip LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (penitip) {
    conditions.push('penitip LIKE ?');
    params.push(`%${penitip}%`);
  }
  if (isActive !== undefined && isActive !== null && isActive !== '') {
    conditions.push('is_active = ?');
    params.push(isActive ? 1 : 0);
  }
  if (lowStockOnly) {
    conditions.push('stok <= stok_minimum AND is_active = 1');
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(`SELECT * FROM produk_titipan ${where} ORDER BY nama ASC`, params, conn);
}

async function findById(id, conn = null) {
  const rows = await query('SELECT * FROM produk_titipan WHERE id = ? LIMIT 1', [id], conn);
  return rows[0] || null;
}

async function findByIdForUpdate(id, conn) {
  const rows = await query('SELECT * FROM produk_titipan WHERE id = ? LIMIT 1 FOR UPDATE', [id], conn);
  return rows[0] || null;
}

async function findByKode(kode, conn = null) {
  const rows = await query('SELECT * FROM produk_titipan WHERE kode = ? LIMIT 1', [kode], conn);
  return rows[0] || null;
}

async function findLowStock(limit = 20, conn = null) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 20, 100));
  return query(
    `SELECT * FROM produk_titipan
     WHERE is_active = 1 AND stok <= stok_minimum
     ORDER BY stok ASC, nama ASC
     LIMIT ${safeLimit}`,
    [],
    conn
  );
}

async function create(item, conn = null) {
  await query(
    `INSERT INTO produk_titipan
      (id, kode, nama, penitip, no_hp_penitip, kategori, satuan, harga_jual,
       bagian_kantin, bagian_penitip, stok_awal, stok, terjual, kembali, stok_minimum, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.kode,
      item.nama,
      item.penitip,
      item.noHpPenitip || null,
      item.kategori || 'Snack',
      item.satuan || 'pcs',
      item.hargaJual,
      item.bagianKantin,
      item.bagianPenitip,
      item.stokAwal ?? item.stok ?? 0,
      item.stok ?? item.stokAwal ?? 0,
      0,
      0,
      item.stokMinimum ?? 5,
      item.isActive === undefined ? 1 : (item.isActive ? 1 : 0),
    ],
    conn
  );
  return findById(item.id, conn);
}

async function update(id, data, conn = null) {
  const fields = [];
  const params = [];
  const columnMap = {
    kode: 'kode',
    nama: 'nama',
    penitip: 'penitip',
    noHpPenitip: 'no_hp_penitip',
    kategori: 'kategori',
    satuan: 'satuan',
    hargaJual: 'harga_jual',
    bagianKantin: 'bagian_kantin',
    bagianPenitip: 'bagian_penitip',
    stokAwal: 'stok_awal',
    stok: 'stok',
    terjual: 'terjual',
    kembali: 'kembali',
    stokMinimum: 'stok_minimum',
    isActive: 'is_active',
  };

  for (const [key, column] of Object.entries(columnMap)) {
    if (data[key] !== undefined) {
      fields.push(`${column} = ?`);
      params.push(key === 'isActive' ? (data[key] ? 1 : 0) : data[key]);
    }
  }

  if (fields.length === 0) return findById(id, conn);

  params.push(id);
  await query(`UPDATE produk_titipan SET ${fields.join(', ')} WHERE id = ?`, params, conn);
  return findById(id, conn);
}

async function toggleActive(id, isActive, conn = null) {
  await query('UPDATE produk_titipan SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id], conn);
  return findById(id, conn);
}

async function createMutasi(mutasi, conn = null) {
  await query(
    `INSERT INTO titipan_mutasi
      (id, produk_titipan_id, tanggal, jenis, jumlah, stok_sebelum, stok_sesudah, catatan, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      mutasi.id,
      mutasi.produkTitipanId,
      mutasi.tanggal,
      mutasi.jenis,
      mutasi.jumlah,
      mutasi.stokSebelum,
      mutasi.stokSesudah,
      mutasi.catatan || null,
      mutasi.createdBy,
    ],
    conn
  );
  const rows = await query(
    `SELECT tm.*, pt.nama AS nama_produk, pt.penitip, u.nama AS created_by_nama
     FROM titipan_mutasi tm
     JOIN produk_titipan pt ON pt.id = tm.produk_titipan_id
     LEFT JOIN users u ON u.id = tm.created_by
     WHERE tm.id = ? LIMIT 1`,
    [mutasi.id],
    conn
  );
  return rows[0] || null;
}

async function findMutasi({ produkTitipanId, tanggal, startDate, endDate, jenis } = {}, conn = null) {
  const conditions = [];
  const params = [];

  if (produkTitipanId) {
    conditions.push('tm.produk_titipan_id = ?');
    params.push(produkTitipanId);
  }
  if (tanggal) {
    conditions.push('tm.tanggal = ?');
    params.push(tanggal);
  }
  if (startDate && endDate) {
    conditions.push('tm.tanggal BETWEEN ? AND ?');
    params.push(startDate, endDate);
  }
  if (jenis) {
    conditions.push('tm.jenis = ?');
    params.push(jenis);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(
    `SELECT tm.*, pt.nama AS nama_produk, pt.penitip, u.nama AS created_by_nama
     FROM titipan_mutasi tm
     JOIN produk_titipan pt ON pt.id = tm.produk_titipan_id
     LEFT JOIN users u ON u.id = tm.created_by
     ${where}
     ORDER BY tm.created_at DESC`,
    params,
    conn
  );
}

module.exports = {
  findAll,
  findById,
  findByIdForUpdate,
  findByKode,
  findLowStock,
  create,
  update,
  toggleActive,
  createMutasi,
  findMutasi,
};
