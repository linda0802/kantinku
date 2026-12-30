'use strict';

const AppError = require('../utils/AppError');
const { getTodayJakarta, isValidDateString } = require('../utils/dateTime');
const tutupKasRepository = require('../repositories/tutupKasRepository');

async function assertSessionUnlockedForUser(user, tanggal, conn = null) {
  if (!user || user.role !== 'GURU_PIKET') return;
  const targetDate = isValidDateString(tanggal) ? tanggal : getTodayJakarta();
  const locked = await tutupKasRepository.isDateLocked(targetDate, conn);
  if (locked) {
    throw AppError.locked(
      `Sesi kas tanggal ${targetDate} sudah ditutup & terkunci. Hubungi Guru PJ untuk membuka kembali sesi.`,
      'SESSION_LOCKED',
      { tanggal: targetDate }
    );
  }
}

/**
 * Middleware pemblokir operasi tulis GURU_PIKET jika sesi kas tanggal target terkunci.
 * @param {(req: import('express').Request) => string} [resolveDate]
 */
function requireUnlockedSession(resolveDate) {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.role !== 'GURU_PIKET') {
        return next();
      }
      const candidate = typeof resolveDate === 'function'
        ? resolveDate(req)
        : (req.body && req.body.tanggal) || (req.query && req.query.tanggal) || getTodayJakarta();
      const targetDate = isValidDateString(candidate) ? candidate : getTodayJakarta();
      await assertSessionUnlockedForUser(req.user, targetDate);
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  assertSessionUnlockedForUser,
  requireUnlockedSession,
};
