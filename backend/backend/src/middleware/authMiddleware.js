'use strict';

const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');
const { mapUser } = require('../utils/mappers');
const userRepository = require('../repositories/userRepository');

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(AppError.unauthorized('Token autentikasi tidak ditemukan', 'TOKEN_MISSING'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(AppError.unauthorized('Token autentikasi kosong', 'TOKEN_MISSING'));
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwt.secret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(AppError.unauthorized('Sesi login telah berakhir, silakan login ulang', 'TOKEN_EXPIRED'));
      }
      return next(AppError.unauthorized('Token autentikasi tidak valid', 'TOKEN_INVALID'));
    }

    const row = await userRepository.findById(payload.sub);
    if (!row) {
      return next(AppError.unauthorized('Akun tidak ditemukan', 'ACCOUNT_NOT_FOUND'));
    }

    const user = mapUser(row);
    if (!user.isActive) {
      return next(AppError.forbidden('Akun Anda sedang dinonaktifkan', 'ACCOUNT_INACTIVE'));
    }

    req.user = user;
    req.token = token;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authMiddleware;
