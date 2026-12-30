'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const settingsService = require('../services/settingsService');

const getConfig = asyncHandler(async (req, res) => {
  const data = await settingsService.getConfig();
  return sendSuccess(res, { message: 'Konfigurasi kantin', data });
});

const updateConfig = asyncHandler(async (req, res) => {
  const data = await settingsService.updateConfig(req.body || {}, req.user);
  return sendSuccess(res, { message: 'Konfigurasi kantin diperbarui', data });
});

const listUsers = asyncHandler(async (req, res) => {
  const data = await settingsService.listUsers(req.query);
  return sendSuccess(res, { message: 'Daftar pengguna', data });
});

const createUser = asyncHandler(async (req, res) => {
  const data = await settingsService.createUser(req.body || {});
  return sendSuccess(res, { statusCode: 201, message: 'Pengguna berhasil dibuat', data });
});

const updateUser = asyncHandler(async (req, res) => {
  const data = await settingsService.updateUser(req.params.id, req.body || {}, req.user);
  return sendSuccess(res, { message: 'Data pengguna diperbarui', data });
});

const toggleUserActive = asyncHandler(async (req, res) => {
  const data = await settingsService.toggleUserActive(req.params.id, req.body || {}, req.user);
  return sendSuccess(res, { message: 'Status aktif pengguna diperbarui', data });
});

const resetUserPassword = asyncHandler(async (req, res) => {
  const data = await settingsService.resetUserPassword(req.params.id, req.body || {});
  return sendSuccess(res, { message: 'Password pengguna berhasil direset', data });
});

module.exports = {
  getConfig,
  updateConfig,
  listUsers,
  createUser,
  updateUser,
  toggleUserActive,
  resetUserPassword,
};
