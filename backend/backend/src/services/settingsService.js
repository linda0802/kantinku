'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const AppError = require('../utils/AppError');
const { mapConfig, mapUser } = require('../utils/mappers');
const configRepository = require('../repositories/configRepository');
const userRepository = require('../repositories/userRepository');

const VALID_PERMISSIONS = new Set([
  'dashboard',
  'stok',
  'kasir',
  'transaksi',
  'laporan',
  'kas',
  'tutup_kas',
  'jadwal',
  'settings',
]);

function normalizePermissions(role, permissions) {
  if (role === 'GURU_PJ') {
    return Array.from(VALID_PERMISSIONS);
  }
  if (!Array.isArray(permissions)) {
    return ['kasir', 'transaksi', 'stok', 'tutup_kas'];
  }
  return Array.from(new Set(permissions.filter((p) => VALID_PERMISSIONS.has(p) && p !== 'settings')));
}

// ======================= CONFIG =======================

async function getConfig() {
  const row = await configRepository.getConfig();
  if (!row) {
    throw AppError.notFound('Konfigurasi kantin belum tersedia', 'CONFIG_NOT_FOUND');
  }
  return mapConfig(row);
}

async function updateConfig(payload, actor) {
  const updates = {};
  const textFields = [
    'namaSekolah',
    'namaUnit',
    'alamat',
    'namaKantin',
    'namaPj',
    'nipPj',
    'qrisMerchant',
    'qrisInfo',
    'footerStruk',
  ];

  for (const field of textFields) {
    if (payload[field] !== undefined) {
      updates[field] = String(payload[field]).trim();
    }
  }

  if (payload.persenTitipanDefault !== undefined) {
    const pct = Number(payload.persenTitipanDefault);
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      throw AppError.badRequest('persenTitipanDefault harus antara 0 sampai 100', 'VALIDATION_ERROR');
    }
    updates.persenTitipanDefault = pct;
  }

  if (payload.batasStokMenipis !== undefined) {
    const batas = Number.parseInt(payload.batasStokMenipis, 10);
    if (Number.isNaN(batas) || batas < 0) {
      throw AppError.badRequest('batasStokMenipis harus bilangan bulat >= 0', 'VALIDATION_ERROR');
    }
    updates.batasStokMenipis = batas;
  }

  const updated = await configRepository.updateConfig(updates, actor.id);
  return mapConfig(updated);
}

// ======================= USERS =======================

async function listUsers(filters = {}) {
  const rows = await userRepository.findAll({
    role: filters.role ? String(filters.role).trim().toUpperCase() : undefined,
    isActive: filters.isActive !== undefined && filters.isActive !== ''
      ? (filters.isActive === true || filters.isActive === 'true' || filters.isActive === '1')
      : undefined,
    search: filters.search ? String(filters.search).trim() : undefined,
  });
  return rows.map(mapUser);
}

async function createUser(payload) {
  const username = String(payload.username || '').trim().toLowerCase();
  const nama = String(payload.nama || '').trim();
  const password = String(payload.password || '');
  const role = String(payload.role || 'GURU_PIKET').trim().toUpperCase();

  if (!username || !nama || !password) {
    throw AppError.badRequest('username, nama, dan password wajib diisi', 'VALIDATION_ERROR');
  }
  if (!/^[a-z0-9._-]{3,60}$/.test(username)) {
    throw AppError.badRequest(
      'username hanya boleh huruf kecil, angka, titik, underscore, atau strip (3-60 karakter)',
      'INVALID_USERNAME'
    );
  }
  if (password.length < 6) {
    throw AppError.badRequest('Password minimal 6 karakter', 'VALIDATION_ERROR');
  }
  if (!['GURU_PJ', 'GURU_PIKET'].includes(role)) {
    throw AppError.badRequest('Role harus GURU_PJ atau GURU_PIKET', 'INVALID_ROLE');
  }

  const existing = await userRepository.findByUsername(username);
  if (existing) {
    throw AppError.conflict(`Username "${username}" sudah digunakan`, 'DUPLICATE_USERNAME');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await userRepository.create({
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    username,
    nama,
    nip: payload.nip ? String(payload.nip).trim() : null,
    role,
    passwordHash,
    permissions: normalizePermissions(role, payload.permissions),
    isActive: payload.isActive === undefined ? true : Boolean(payload.isActive),
  });

  return mapUser(created);
}

async function updateUser(id, payload, actor) {
  const existing = await userRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('User tidak ditemukan', 'USER_NOT_FOUND');
  }

  const nextRole = payload.role !== undefined ? String(payload.role).trim().toUpperCase() : existing.role;
  if (!['GURU_PJ', 'GURU_PIKET'].includes(nextRole)) {
    throw AppError.badRequest('Role harus GURU_PJ atau GURU_PIKET', 'INVALID_ROLE');
  }

  if (existing.role === 'GURU_PJ' && nextRole !== 'GURU_PJ') {
    const activePj = await userRepository.countActivePj();
    if (activePj <= 1) {
      throw AppError.badRequest('Minimal harus tersisa 1 Guru PJ aktif di sistem', 'LAST_PJ_REQUIRED');
    }
  }

  const updates = { role: nextRole };
  if (payload.nama !== undefined) updates.nama = String(payload.nama).trim();
  if (payload.nip !== undefined) updates.nip = String(payload.nip).trim() || null;
  if (payload.username !== undefined) {
    const cleanUsername = String(payload.username).trim().toLowerCase();
    if (cleanUsername !== existing.username) {
      const dup = await userRepository.findByUsername(cleanUsername);
      if (dup) throw AppError.conflict(`Username "${cleanUsername}" sudah digunakan`, 'DUPLICATE_USERNAME');
    }
    updates.username = cleanUsername;
  }
  if (payload.permissions !== undefined || payload.role !== undefined) {
    updates.permissions = normalizePermissions(nextRole, payload.permissions);
  }
  if (payload.isActive !== undefined) {
    if (id === actor.id && !payload.isActive) {
      throw AppError.badRequest('Anda tidak dapat menonaktifkan akun sendiri', 'CANNOT_DEACTIVATE_SELF');
    }
    updates.isActive = Boolean(payload.isActive);
  }

  const updated = await userRepository.update(id, updates);
  return mapUser(updated);
}

async function toggleUserActive(id, payload, actor) {
  const existing = await userRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('User tidak ditemukan', 'USER_NOT_FOUND');
  }
  const nextActive = payload && payload.isActive !== undefined
    ? Boolean(payload.isActive)
    : !existing.is_active;

  if (!nextActive && id === actor.id) {
    throw AppError.badRequest('Anda tidak dapat menonaktifkan akun sendiri', 'CANNOT_DEACTIVATE_SELF');
  }
  if (!nextActive && existing.role === 'GURU_PJ' && existing.is_active) {
    const activePj = await userRepository.countActivePj();
    if (activePj <= 1) {
      throw AppError.badRequest('Minimal harus tersisa 1 Guru PJ aktif di sistem', 'LAST_PJ_REQUIRED');
    }
  }

  const updated = await userRepository.toggleActive(id, nextActive);
  return mapUser(updated);
}

async function resetUserPassword(id, payload) {
  const newPassword = String((payload && (payload.newPassword || payload.password)) || '');
  if (newPassword.length < 6) {
    throw AppError.badRequest('Password baru minimal 6 karakter', 'VALIDATION_ERROR');
  }

  const existing = await userRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('User tidak ditemukan', 'USER_NOT_FOUND');
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await userRepository.updatePassword(id, hash);
  return { reset: true, userId: id };
}

module.exports = {
  getConfig,
  updateConfig,
  listUsers,
  createUser,
  updateUser,
  toggleUserActive,
  resetUserPassword,
};
