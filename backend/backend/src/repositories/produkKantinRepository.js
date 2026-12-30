'use strict';

const { query } = require('../config/db');

async function findAll({ search, kategori, isActive, lowStockOnly } = {}, conn = null) {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push('(nama LIKE ? OR kode LIKE ? OR kategori LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (kategori) {
    conditions.push('kategori = ?');
    params.push(kategori);
  }
  if (isActive !== undefined && isActive !== null && isActive !== '') {
    conditions.push('is_active = ?');
    params.push(isActive ? 1 : 0);
  }
  if (lowStockOnly) {
    conditions.push('stok <= stok_minimum AND is_active = 1');
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(`SELECT * FROM produk_kantin ${where} ORDER BY nama ASC`, params, conn);
}

async function findById(id, conn = null) {
  const rows = await query('SELECT * FROM produk_kantin WHERE id = ? LIMIT 1', [id], conn);
  return rows[0] || null;
}

async function findByIdForUpdate(id, conn) {
  const rows = await query('SELECT * FROM produk_kantin WHERE id = ? LIMIT 1 FOR UPDATE', [id], conn);
  return rows[0] || null;
}

async function findByKode(kode, conn = null) {
  const rows = await query('SELECT * FROM produk_kantin WHERE kode = ? LIMIT 1', [kode], conn);
  return rows[0] || null;
}

async function findLowStock(limit = 20, conn = null) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 20, 100));
  return query(
    `SELECT * FROM produk_kantin
     WHERE is_active = 1 AND stok <= stok_minimum
     ORDER BY stok ASC, nama ASC
     LIMIT ${safeLimit}`,
    [],
    conn
  );
}

async function create(item, conn = null) {
  await query(
    `INSERT INTO produk_kantin
      (id, kode, nama, kategori, satuan, harga_beli, harga_jual, stok, stok_minimum, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.kode,
      item.nama,
      item.kategori || 'Makanan',
      item.satuan || 'pcs',
      item.hargaBeli ?? 0,
      item.hargaJual,
      item.stok ?? 0,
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
    kategori: 'kategori',
    satuan: 'satuan',
    hargaBeli: 'harga_beli',
    hargaJual: 'harga_jual',
    stok: 'stok',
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
  await query(`UPDATE produk_kantin SET ${fields.join(', ')} WHERE id = ?`, params, conn);
  return findById(id, conn);
}

async function remove(id, conn = null) {
  const result = await query('DELETE FROM produk_kantin WHERE id = ?', [id], conn);
  return result.affectedRows > 0;
}

async function updateStok(id, newStok, conn = null) {
  await query('UPDATE produk_kantin SET stok = ? WHERE id = ?', [newStok, id], conn);
  return findById(id, conn);
}

module.exports = {
  findAll,
  findById,
  findByIdForUpdate,
  findByKode,
  findLowStock,
  create,
  update,
  remove,
  updateStok,
};
