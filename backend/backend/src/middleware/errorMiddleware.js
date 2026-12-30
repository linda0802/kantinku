'use strict';

const { env } = require('../config/env');
const { sendError } = require('../utils/response');

function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}`,
    errorCode: 'ROUTE_NOT_FOUND',
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err && err.isOperational) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errorCode: err.errorCode,
      details: err.details || null,
    });
  }

  // Body JSON invalid
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, {
      statusCode: 400,
      message: 'Format JSON pada request body tidak valid',
      errorCode: 'INVALID_JSON',
    });
  }

  // MySQL error mapping
  if (err && err.code) {
    if (err.code === 'ER_DUP_ENTRY') {
      return sendError(res, {
        statusCode: 409,
        message: 'Data duplikat sudah ada di sistem',
        errorCode: 'DUPLICATE_ENTRY',
      });
    }
    if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
      return sendError(res, {
        statusCode: 409,
        message: 'Data tidak dapat dihapus karena masih digunakan oleh transaksi/riwayat lain',
        errorCode: 'DATA_REFERENCED',
      });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW') {
      return sendError(res, {
        statusCode: 400,
        message: 'Referensi data terkait tidak ditemukan',
        errorCode: 'INVALID_REFERENCE',
      });
    }
    if (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
      return sendError(res, {
        statusCode: 400,
        message: 'Data melanggar batasan aturan bisnis database',
        errorCode: 'CONSTRAINT_VIOLATION',
      });
    }
    if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST') {
      return sendError(res, {
        statusCode: 503,
        message: 'Koneksi ke database sedang bermasalah',
        errorCode: 'DATABASE_UNAVAILABLE',
      });
    }
  }

  if (!env.isProduction) {
    console.error('[UNHANDLED ERROR]', err);
  } else {
    console.error('[UNHANDLED ERROR]', err && err.message ? err.message : err);
  }

  return sendError(res, {
    statusCode: 500,
    message: env.isProduction ? 'Terjadi kesalahan internal server' : (err.message || 'Internal Server Error'),
    errorCode: 'INTERNAL_ERROR',
    details: env.isProduction ? null : { name: err.name },
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
