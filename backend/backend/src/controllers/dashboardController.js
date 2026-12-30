'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const dashboardService = require('../services/dashboardService');

const getDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboard(req.query.tanggal);
  return sendSuccess(res, {
    message: 'Ringkasan dashboard berhasil dimuat',
    data,
  });
});

module.exports = {
  getDashboard,
};
