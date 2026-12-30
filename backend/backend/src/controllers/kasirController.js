'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const kasirService = require('../services/kasirService');

const checkout = asyncHandler(async (req, res) => {
  const data = await kasirService.checkout(req.body || {}, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Transaksi checkout berhasil disimpan',
    data,
  });
});

module.exports = {
  checkout,
};
