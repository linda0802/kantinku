'use strict';

const AppError = require('../utils/AppError');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Autentikasi diperlukan', 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        AppError.forbidden(
          `Akses ditolak. Fitur ini hanya untuk role: ${allowedRoles.join(', ')}`,
          'FORBIDDEN_ROLE'
        )
      );
    }
    return next();
  };
}

function requirePermission(permissionId) {
  return (req, res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Autentikasi diperlukan', 'UNAUTHORIZED'));
    }
    if (req.user.role === 'GURU_PJ') {
      return next();
    }
    const perms = Array.isArray(req.user.permissions) ? req.user.permissions : [];
    if (!perms.includes(permissionId)) {
      return next(
        AppError.forbidden(
          `Anda tidak memiliki izin akses modul "${permissionId}"`,
          'FORBIDDEN_PERMISSION'
        )
      );
    }
    return next();
  };
}

module.exports = {
  requireRole,
  requirePermission,
};
