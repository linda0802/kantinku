'use strict';

const crypto = require('crypto');
const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const { getNowDateTimeSqlJakarta, isValidDateString } = require('../utils/dateTime');
const { mapTransaksi, mapTransaksiItem } = require('../utils/mappers');
const { assertSessionUnlockedForUser } = require('../middleware/sessionLockMiddleware');
const transaksiRepository = require('../repositories/transaksiRepository');
const produkKantinRepository = require('../repositories/produkKantinRepository');
const produkTitipanRepository = require('../repositories/produkTitipanRepository');
const kasRepository = require('../repositories/kasRepository');

async function listTransaksi(filters = {}) {
  const rows = await transaksiRepository.findAll({
    search: filters.search ? String(filters.search).trim() : undefined,
    tanggal: isValidDateString(filters.tanggal) ? filters.tanggal : undefined,
    startDate: isValidDateString(filters.startDate) ? filters.startDate : undefined,
    endDate: isValidDateString(filters.endDate) ? filters.endDate : undefined,
    status: filters.status ? String(filters.status).trim().toUpperCase() : undefined,
    metodeBayar: filters.metodeBayar ? String(filters.metodeBayar).trim().toUpperCase() : undefined,
  });
  return rows.map((row) => mapTransaksi(row));
}

async function getTransaksiDetail(id) {
  const row = await transaksiRepository.findById(id);
  if (!row) {
    throw AppError.notFound('Transaksi tidak ditemukan', 'TRANSAKSI_NOT_FOUND');
  }
  const items = await transaksiRepository.findItemsByTransaksiId(id);
  return mapTransaksi(row, items.map(mapTransaksiItem));
}

async function cancelTransaksi(id, payload, actor) {
  const alasan = String((payload && payload.alasan) || '').trim();
  if (!alasan || alasan.length < 3) {
    throw AppError.badRequest('Alasan pembatalan wajib diisi (minimal 3 karakter)', 'REASON_REQUIRED');
  }

  return withTransaction(async (conn) => {
    const trx = await transaksiRepository.findByIdForUpdate(id, conn);
    if (!trx) {
      throw AppError.notFound('Transaksi tidak ditemukan', 'TRANSAKSI_NOT_FOUND');
    }
    if (trx.status === 'DIBATALKAN') {
      throw AppError.conflict('Transaksi sudah dibatalkan sebelumnya', 'ALREADY_CANCELLED');
    }

    await assertSessionUnlockedForUser(actor, trx.tanggal, conn);

    const items = await transaksiRepository.findItemsByTransaksiId(id, conn);

    for (const item of items) {
      if (item.sumber === 'KANTIN') {
        const product = await produkKantinRepository.findByIdForUpdate(item.produk_id, conn);
        if (product) {
          await produkKantinRepository.updateStok(
            product.id,
            Number(product.stok) + Number(item.qty),
            conn
          );
        }
      } else if (item.sumber === 'TITIPAN') {
        const product = await produkTitipanRepository.findByIdForUpdate(item.produk_id, conn);
        if (product) {
          await produkTitipanRepository.update(
            product.id,
            {
              stok: Number(product.stok) + Number(item.qty),
              terjual: Math.max(0, Number(product.terjual) - Number(item.qty)),
            },
            conn
          );
        }
      }
    }

    const cancelledAt = getNowDateTimeSqlJakarta();
    const updatedRow = await transaksiRepository.cancelTransaksi(
      id,
      {
        alasanBatal: alasan,
        cancelledBy: actor.id,
        cancelledAt,
      },
      conn
    );

    // Koreksi kas jika transaksi sebelumnya dibayar CASH
    if (trx.metode_bayar === 'CASH') {
      await kasRepository.create(
        {
          id: `kas-${crypto.randomUUID().slice(0, 12)}`,
          tanggal: trx.tanggal,
          waktu: cancelledAt,
          jenis: 'KAS_KELUAR',
          arah: 'KELUAR',
          sumber: 'BATAL_TRANSAKSI',
          referensiId: trx.id,
          nominal: Number(trx.grand_total),
          keterangan: `Pembatalan ${trx.nomor_transaksi}: ${alasan}`,
          createdBy: actor.id,
        },
        conn
      );
    }

    return mapTransaksi(updatedRow, items.map(mapTransaksiItem));
  });
}

module.exports = {
  listTransaksi,
  getTransaksiDetail,
  cancelTransaksi,
};
