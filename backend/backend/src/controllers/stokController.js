'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const stokService = require('../services/stokService');

// Produk Kantin
const listKantin = asyncHandler(async (req, res) => {
  const data = await stokService.listProdukKantin(req.query);
  return sendSuccess(res, { message: 'Daftar produk kantin', data });
});

const createKantin = asyncHandler(async (req, res) => {
  const data = await stokService.createProdukKantin(req.body || {}, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Produk kantin ditambahkan', data });
});

const updateKantin = asyncHandler(async (req, res) => {
  const data = await stokService.updateProdukKantin(req.params.id, req.body || {}, req.user);
  return sendSuccess(res, { message: 'Produk kantin diperbarui', data });
});

const deleteKantin = asyncHandler(async (req, res) => {
  const data = await stokService.deleteProdukKantin(req.params.id, req.user);
  return sendSuccess(res, { message: 'Produk kantin dihapus', data });
});

const adjustKantin = asyncHandler(async (req, res) => {
  const data = await stokService.adjustStokKantin(req.params.id, req.body || {}, req.user);
  return sendSuccess(res, { message: 'Stok produk kantin disesuaikan', data });
});

// Produk Titipan
const listTitipan = asyncHandler(async (req, res) => {
  const data = await stokService.listProdukTitipan(req.query);
  return sendSuccess(res, { message: 'Daftar produk titipan', data });
});

const createTitipan = asyncHandler(async (req, res) => {
  const data = await stokService.createProdukTitipan(req.body || {}, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Produk titipan ditambahkan', data });
});

const updateTitipan = asyncHandler(async (req, res) => {
  const data = await stokService.updateProdukTitipan(req.params.id, req.body || {}, req.user);
  return sendSuccess(res, { message: 'Produk titipan diperbarui', data });
});

const toggleActiveTitipan = asyncHandler(async (req, res) => {
  const data = await stokService.toggleActiveTitipan(req.params.id, req.body || {}, req.user);
  return sendSuccess(res, { message: 'Status aktif produk titipan diperbarui', data });
});

const listMutasiTitipan = asyncHandler(async (req, res) => {
  const data = await stokService.listMutasiTitipan(req.query);
  return sendSuccess(res, { message: 'Riwayat mutasi produk titipan', data });
});

const createMutasiTitipan = asyncHandler(async (req, res) => {
  const data = await stokService.createMutasiTitipan(req.params.id, req.body || {}, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Mutasi stok titipan berhasil dicatat', data });
});

module.exports = {
  listKantin,
  createKantin,
  updateKantin,
  deleteKantin,
  adjustKantin,
  listTitipan,
  createTitipan,
  updateTitipan,
  toggleActiveTitipan,
  listMutasiTitipan,
  createMutasiTitipan,
};
