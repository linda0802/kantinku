'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const transaksiService = require('../services/transaksiService');

const list = asyncHandler(async (req, res) => {
  const data = await transaksiService.listTransaksi(req.query);
  return sendSuccess(res, { message: 'Riwayat transaksi', data });
});

const detail = asyncHandler(async (req, res) => {
  const data = await transaksiService.getTransaksiDetail(req.params.id);
  return sendSuccess(res, { message: 'Detail transaksi', data });
});

const cancel = asyncHandler(async (req, res) => {
  const data = await transaksiService.cancelTransaksi(req.params.id, req.body || {}, req.user);
  return sendSuccess(res, { message: 'Transaksi berhasil dibatalkan', data });
});

module.exports = {
  list,
  detail,
  cancel,
};
