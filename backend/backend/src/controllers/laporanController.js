'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const laporanService = require('../services/laporanService');

const getLaporan = asyncHandler(async (req, res) => {
  const data = await laporanService.getLaporan({
    periode: req.query.periode,
    refDate: req.query.refDate,
  });
  return sendSuccess(res, { message: 'Laporan penjualan berhasil dimuat', data });
});

module.exports = {
  getLaporan,
};
