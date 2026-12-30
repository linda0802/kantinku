'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const tutupKasService = require('../services/tutupKasService');

const getSummary = asyncHandler(async (req, res) => {
  const data = await tutupKasService.getSummary(req.query.tanggal);
  return sendSuccess(res, { message: 'Ringkasan tutup kas harian', data });
});

const list = asyncHandler(async (req, res) => {
  const data = await tutupKasService.listTutupKas(req.query);
  return sendSuccess(res, { message: 'Riwayat tutup kas', data });
});

const getLockStatus = asyncHandler(async (req, res) => {
  const data = await tutupKasService.getLockStatus(req.params.tanggal);
  return sendSuccess(res, { message: 'Status kunci sesi kas', data });
});

const getLogs = asyncHandler(async (req, res) => {
  const data = await tutupKasService.getLogs(req.query);
  return sendSuccess(res, { message: 'Audit log kunci sesi kas', data });
});

const closeKas = asyncHandler(async (req, res) => {
  const data = await tutupKasService.closeKas(req.body || {}, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Tutup kas berhasil disimpan dan sesi telah dikunci',
    data,
  });
});

const reopen = asyncHandler(async (req, res) => {
  const data = await tutupKasService.reopenSession(req.body || {}, req.user);
  return sendSuccess(res, {
    message: 'Sesi kas berhasil dibuka kembali',
    data,
  });
});

const review = asyncHandler(async (req, res) => {
  const data = await tutupKasService.reviewTutupKas(req.params.id, req.body || {}, req.user);
  return sendSuccess(res, {
    message: 'Review tutup kas berhasil disimpan',
    data,
  });
});

module.exports = {
  getSummary,
  list,
  getLockStatus,
  getLogs,
  closeKas,
  reopen,
  review,
};
