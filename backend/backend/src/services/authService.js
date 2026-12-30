'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');
const { mapUser } = require('../utils/mappers');
const userRepository = require('../repositories/userRepository');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      username: user.username,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

async function login({ username, password }) {
  const cleanUsername = String(username || '').trim();
  const cleanPassword = String(password || '');

  if (!cleanUsername || !cleanPassword) {
    throw AppError.badRequest('Username dan password wajib diisi', 'VALIDATION_ERROR');
  }

  const row = await userRepository.findByUsernameWithPassword(cleanUsername);
  if (!row) {
    throw AppError.unauthorized('Username atau password salah', 'INVALID_CREDENTIALS');
  }

  if (!row.is_active) {
    throw AppError.forbidden('Akun Anda sedang dinonaktifkan. Hubungi Guru PJ.', 'ACCOUNT_INACTIVE');
  }

  const match = await bcrypt.compare(cleanPassword, row.password_hash);
  if (!match) {
    throw AppError.unauthorized('Username atau password salah', 'INVALID_CREDENTIALS');
  }

  const user = mapUser(row);
  const token = signToken(user);

  return {
    token,
    user,
  };
}

async function getMe(userId) {
  const row = await userRepository.findById(userId);
  if (!row) {
    throw AppError.notFound('Akun tidak ditemukan', 'ACCOUNT_NOT_FOUND');
  }
  return mapUser(row);
}

async function updateProfile(userId, { nama, nip }) {
  const cleanNama = nama !== undefined ? String(nama).trim() : undefined;
  if (cleanNama !== undefined && cleanNama.length < 2) {
    throw AppError.badRequest('Nama minimal 2 karakter', 'VALIDATION_ERROR');
  }
  const cleanNip = nip !== undefined ? (String(nip).trim() || null) : undefined;
  const updated = await userRepository.update(userId, {
    nama: cleanNama,
    nip: cleanNip,
  });
  return mapUser(updated);
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const cur = String(currentPassword || '');
  const nextPwd = String(newPassword || '');

  if (!cur || !nextPwd) {
    throw AppError.badRequest('Password lama dan password baru wajib diisi', 'VALIDATION_ERROR');
  }
  if (nextPwd.length < 6) {
    throw AppError.badRequest('Password baru minimal 6 karakter', 'VALIDATION_ERROR');
  }

  const row = await userRepository.findByIdWithPassword(userId);
  if (!row) {
    throw AppError.notFound('Akun tidak ditemukan', 'ACCOUNT_NOT_FOUND');
  }

  const match = await bcrypt.compare(cur, row.password_hash);
  if (!match) {
    throw AppError.badRequest('Password lama tidak sesuai', 'INVALID_CURRENT_PASSWORD');
  }

  const newHash = await bcrypt.hash(nextPwd, 10);
  await userRepository.updatePassword(userId, newHash);
  return { updated: true };
}

module.exports = {
  login,
  getMe,
  updateProfile,
  changePassword,
};
