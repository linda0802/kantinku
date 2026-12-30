'use strict';

const { query } = require('../config/db');

const BASE_SELECT = `
  SELECT j.*, u.nama AS nama_guru, u.username, u.role
  FROM jadwal_piket j
  JOIN users u ON u.id = j.user_id
`;

async function findAll({ hari, userId, isActive } = {}, conn = null) {
  const conditions = [];
  const params = [];

  if (hari !== undefined && hari !== null && hari !== '') {
    conditions.push('j.hari = ?');
    params.push(Number(hari));
  }
  if (userId) {
    conditions.push('j.user_id = ?');
    params.push(userId);
  }
  if (isActive !== undefined && isActive !== null && isActive !== '') {
    conditions.push('j.is_active = ?');
    params.push(isActive ? 1 : 0);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(`${BASE_SELECT} ${where} ORDER BY j.hari ASC, j.jam_mulai ASC`, params, conn);
}

async function findById(id, conn = null) {
  const rows = await query(`${BASE_SELECT} WHERE j.id = ? LIMIT 1`, [id], conn);
  return rows[0] || null;
}

async function findActiveAt(hari, jamSekarang, conn = null) {
  return query(
    `${BASE_SELECT}
     WHERE j.hari = ?
       AND j.is_active = 1
       AND u.is_active = 1
       AND j.jam_mulai <= ?
       AND j.jam_selesai > ?
     ORDER BY j.jam_mulai ASC`,
    [hari, jamSekarang, jamSekarang],
    conn
  );
}

async function findOverlapping({ hari, jamMulai, jamSelesai, excludeId = null }, conn = null) {
  const params = [hari, jamSelesai, jamMulai];
  let excludeSql = '';
  if (excludeId) {
    excludeSql = 'AND id <> ?';
    params.push(excludeId);
  }
  return query(
    `SELECT * FROM jadwal_piket
     WHERE hari = ?
       AND is_active = 1
       AND jam_mulai < ?
       AND jam_selesai > ?
       ${excludeSql}`,
    params,
    conn
  );
}

async function create(item, conn = null) {
  await query(
    `INSERT INTO jadwal_piket (id, user_id, hari, jam_mulai, jam_selesai, catatan, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.userId,
      item.hari,
      item.jamMulai,
      item.jamSelesai,
      item.catatan || null,
      item.isActive === undefined ? 1 : (item.isActive ? 1 : 0),
    ],
    conn
  );
  return findById(item.id, conn);
}

async function update(id, data, conn = null) {
  const fields = [];
  const params = [];

  if (data.userId !== undefined) {
    fields.push('user_id = ?');
    params.push(data.userId);
  }
  if (data.hari !== undefined) {
    fields.push('hari = ?');
    params.push(data.hari);
  }
  if (data.jamMulai !== undefined) {
    fields.push('jam_mulai = ?');
    params.push(data.jamMulai);
  }
  if (data.jamSelesai !== undefined) {
    fields.push('jam_selesai = ?');
    params.push(data.jamSelesai);
  }
  if (data.catatan !== undefined) {
    fields.push('catatan = ?');
    params.push(data.catatan || null);
  }
  if (data.isActive !== undefined) {
    fields.push('is_active = ?');
    params.push(data.isActive ? 1 : 0);
  }

  if (fields.length === 0) return findById(id, conn);

  params.push(id);
  await query(`UPDATE jadwal_piket SET ${fields.join(', ')} WHERE id = ?`, params, conn);
  return findById(id, conn);
}

async function remove(id, conn = null) {
  const result = await query('DELETE FROM jadwal_piket WHERE id = ?', [id], conn);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  findActiveAt,
  findOverlapping,
  create,
  update,
  remove,
};
