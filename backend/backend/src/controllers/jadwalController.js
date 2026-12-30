'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const jadwalService = require('../services/jadwalService');

const list = asyncHandler(async (req, res) => {
  const data = await jadwalService.listJadwal(req.query);
  return sendSuccess(res, { message: 'Daftar jadwal guru piket', data });
});

const active = asyncHandler(async (req, res) => {
  const data = await jadwalService.getActiveNow();
  return sendSuccess(res, { message: 'Guru sedang piket saat ini', data });
});

const create = asyncHandler(async (req, res) => {
  const data = await jadwalService.createJadwal(req.body || {});
  return sendSuccess(res, { statusCode: 201, message: 'Jadwal piket ditambahkan', data });
});

const update = asyncHandler(async (req, res) => {
  const data = await jadwalService.updateJadwal(req.params.id, req.body || {});
  return sendSuccess(res, { message: 'Jadwal piket diperbarui', data });
});

const remove = asyncHandler(async (req, res) => {
  const data = await jadwalService.deleteJadwal(req.params.id);
  return sendSuccess(res, { message: 'Jadwal piket dihapus', data });
});

module.exports = {
  list,
  active,
  create,
  update,
  remove,
};
