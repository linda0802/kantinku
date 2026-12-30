'use strict';

const { query } = require('../config/db');

const SAFE_COLUMNS = 'id, username, nama, nip, role, permissions, is_active, created_at, updated_at';

async function findById(id, conn = null) {
  const rows = await query(`SELECT ${SAFE_COLUMNS} FROM users WHERE id = ? LIMIT 1`, [id], conn);
  return rows[0] || null;
}

async function findByIdWithPassword(id, conn = null) {
  const rows = await query(
    `SELECT ${SAFE_COLUMNS}, password_hash FROM users WHERE id = ? LIMIT 1`,
    [id],
    conn
  );
  return rows[0] || null;
}

async function findByUsernameWithPassword(username, conn = null) {
  const rows = await query(
    `SELECT ${SAFE_COLUMNS}, password_hash FROM users WHERE username = ? LIMIT 1`,
    [username],
    conn
  );
  return rows[0] || null;
}

async function findByUsername(username, conn = null) {
  const rows = await query(
    `SELECT ${SAFE_COLUMNS} FROM users WHERE username = ? LIMIT 1`,
    [username],
    conn
  );
  return rows[0] || null;
}

async function findAll({ role, isActive, search } = {}, conn = null) {
  const conditions = [];
  const params = [];

  if (role) {
    conditions.push('role = ?');
    params.push(role);
  }
  if (isActive !== undefined && isActive !== null && isActive !== '') {
    conditions.push('is_active = ?');
    params.push(isActive ? 1 : 0);
  }
  if (search) {
    conditions.push('(username LIKE ? OR nama LIKE ? OR nip LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return query(`SELECT ${SAFE_COLUMNS} FROM users ${where} ORDER BY role ASC, nama ASC`, params, conn);
}

async function create(user, conn = null) {
  await query(
    `INSERT INTO users (id, username, nama, nip, role, password_hash, permissions, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.id,
      user.username,
      user.nama,
      user.nip || null,
      user.role,
      user.passwordHash,
      JSON.stringify(user.permissions || []),
      user.isActive ? 1 : 0,
    ],
    conn
  );
  return findById(user.id, conn);
}

async function update(id, data, conn = null) {
  const fields = [];
  const params = [];

  if (data.nama !== undefined) {
    fields.push('nama = ?');
    params.push(data.nama);
  }
  if (data.nip !== undefined) {
    fields.push('nip = ?');
    params.push(data.nip || null);
  }
  if (data.role !== undefined) {
    fields.push('role = ?');
    params.push(data.role);
  }
  if (data.permissions !== undefined) {
    fields.push('permissions = ?');
    params.push(JSON.stringify(data.permissions));
  }
  if (data.isActive !== undefined) {
    fields.push('is_active = ?');
    params.push(data.isActive ? 1 : 0);
  }
  if (data.username !== undefined) {
    fields.push('username = ?');
    params.push(data.username);
  }

  if (fields.length === 0) return findById(id, conn);

  params.push(id);
  await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params, conn);
  return findById(id, conn);
}

async function updatePassword(id, passwordHash, conn = null) {
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id], conn);
}

async function toggleActive(id, isActive, conn = null) {
  await query('UPDATE users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id], conn);
  return findById(id, conn);
}

async function countActivePj(conn = null) {
  const rows = await query(
    "SELECT COUNT(*) AS total FROM users WHERE role = 'GURU_PJ' AND is_active = 1",
    [],
    conn
  );
  return Number(rows[0].total || 0);
}

module.exports = {
  findById,
  findByIdWithPassword,
  findByUsername,
  findByUsernameWithPassword,
  findAll,
  create,
  update,
  updatePassword,
  toggleActive,
  countActivePj,
};
