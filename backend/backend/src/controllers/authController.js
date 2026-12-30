'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/authService');

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body || {});
  return sendSuccess(res, {
    message: 'Login berhasil',
    data,
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  return sendSuccess(res, {
    message: 'Data akun aktif',
    data: user,
  });
});

const logout = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Logout berhasil. Silakan hapus token di sisi klien.',
    data: { loggedOut: true },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user.id, req.body || {});
  return sendSuccess(res, {
    message: 'Profil berhasil diperbarui',
    data: user,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const data = await authService.changePassword(req.user.id, req.body || {});
  return sendSuccess(res, {
    message: 'Password berhasil diperbarui',
    data,
  });
});

module.exports = {
  login,
  me,
  logout,
  updateProfile,
  changePassword,
};
