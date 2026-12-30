'use strict';

const AppError = require('../utils/AppError');
const { isValidDateString } = require('../utils/dateTime');

function validateRequired(fields, source = 'body') {
  return (req, res, next) => {
    const container = req[source] || {};
    const missing = [];
    for (const field of fields) {
      const value = container[field];
      if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
        missing.push(field);
      }
    }
    if (missing.length > 0) {
      return next(
        AppError.badRequest(
          `Field wajib belum diisi: ${missing.join(', ')}`,
          'VALIDATION_ERROR',
          { missing }
        )
      );
    }
    return next();
  };
}

function validateDateParam(paramName = 'tanggal', source = 'params') {
  return (req, res, next) => {
    const value = (req[source] || {})[paramName];
    if (!isValidDateString(value)) {
      return next(
        AppError.badRequest(
          `Format ${paramName} harus YYYY-MM-DD yang valid`,
          'INVALID_DATE',
          { field: paramName, value }
        )
      );
    }
    return next();
  };
}

module.exports = {
  validateRequired,
  validateDateParam,
};
