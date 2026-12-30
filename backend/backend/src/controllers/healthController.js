'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { testConnection } = require('../config/db');
const { getTodayJakarta, getNowTimeJakarta, TIMEZONE } = require('../utils/dateTime');

const getHealth = asyncHandler(async (req, res) => {
  let dbStatus = 'disconnected';
  try {
    const ok = await testConnection();
    dbStatus = ok ? 'connected' : 'disconnected';
  } catch (err) {
    return res.status(503).json({
      success: false,
      message: 'Database tidak dapat dihubungi',
      data: {
        status: 'degraded',
        database: 'disconnected',
        timezone: TIMEZONE,
        tanggal: getTodayJakarta(),
        jam: getNowTimeJakarta(),
      },
      error: {
        code: 'DATABASE_UNAVAILABLE',
        details: err.code || err.message,
      },
    });
  }

  return sendSuccess(res, {
    message: 'Sistem Informasi Kantin API berjalan normal',
    data: {
      status: 'ok',
      database: dbStatus,
      unit: 'SDN Kebon Pedes 1 · Kabupaten Bogor',
      timezone: TIMEZONE,
      tanggal: getTodayJakarta(),
      jam: getNowTimeJakarta(),
      uptimeSeconds: Math.floor(process.uptime()),
    },
  });
});

module.exports = {
  getHealth,
};
