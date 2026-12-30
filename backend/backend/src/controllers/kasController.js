'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const kasService = require('../services/kasService');

const list = asyncHandler(async (req, res) => {
  const data = await kasService.getKas(req.query);
  return sendSuccess(res, { message: 'Data mutasi & ringkasan kas', data });
});

const create = asyncHandler(async (req, res) => {
  const data = await kasService.createManualKas(req.body || {}, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Mutasi kas manual berhasil dicatat', data });
});

module.exports = {
  list,
  create,
};
