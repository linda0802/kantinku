'use strict';

const crypto = require('crypto');
const AppError = require('../utils/AppError');
const { getTodayJakarta, getNowDateTimeSqlJakarta, isValidDateString } = require('../utils/dateTime');
const { toNumber, mapKasMutasi } = require('../utils/mappers');
const { assertSessionUnlockedForUser } = require('../middleware/sessionLockMiddleware');
const kasRepository = require('../repositories/kasRepository');

const MANUAL_JENIS_ARAH = {
  SALDO_AWAL: 'MASUK',
  KAS_MASUK: 'MASUK',
  KAS_KELUAR: 'KELUAR',
  PENGAMBILAN: 'KELUAR',
};

async function getKas(filters = {}) {
  const queryFilters = {
    tanggal: isValidDateString(filters.tanggal) ? filters.tanggal : undefined,
    startDate: isValidDateString(filters.startDate) ? filters.startDate : undefined,
    endDate: isValidDateString(filters.endDate) ? filters.endDate : undefined,
    jenis: filters.jenis ? String(filters.jenis).trim().toUpperCase() : undefined,
    arah: filters.arah ? String(filters.arah).trim().toUpperCase() : undefined,
    sumber: filters.sumber ? String(filters.sumber).trim().toUpperCase() : undefined,
  };

  const [rows, summaryRow] = await Promise.all([
    kasRepository.findAll(queryFilters),
    kasRepository.getSummary({
      tanggal: queryFilters.tanggal,
      startDate: queryFilters.startDate,
      endDate: queryFilters.endDate,
    }),
  ]);

  const totalMasuk = toNumber(summaryRow.total_masuk);
  const totalKeluar = toNumber(summaryRow.total_keluar);

  return {
    summary: {
      saldo: totalMasuk - totalKeluar,
      totalMasuk,
      totalKeluar,
      saldoAwal: toNumber(summaryRow.saldo_awal),
      kasMasukManual: toNumber(summaryRow.kas_masuk_manual),
      kasKeluarTotal: toNumber(summaryRow.kas_keluar_total),
    },
    mutasi: rows.map(mapKasMutasi),
  };
}

async function createManualKas(payload, actor) {
  const jenis = String(payload.jenis || '').trim().toUpperCase();
  const nominal = Number(payload.nominal);
  const keterangan = String(payload.keterangan || '').trim();
  const tanggal = isValidDateString(payload.tanggal) ? payload.tanggal : getTodayJakarta();

  if (!MANUAL_JENIS_ARAH[jenis]) {
    throw AppError.badRequest(
      'Jenis kas harus SALDO_AWAL, KAS_MASUK, KAS_KELUAR, atau PENGAMBILAN',
      'INVALID_KAS_JENIS'
    );
  }
  if (Number.isNaN(nominal) || nominal <= 0) {
    throw AppError.badRequest('Nominal kas harus lebih besar dari 0', 'INVALID_NOMINAL');
  }
  if (!keterangan) {
    throw AppError.badRequest('Keterangan mutasi kas wajib diisi', 'VALIDATION_ERROR');
  }

  await assertSessionUnlockedForUser(actor, tanggal);

  const created = await kasRepository.create({
    id: `kas-${crypto.randomUUID().slice(0, 12)}`,
    tanggal,
    waktu: getNowDateTimeSqlJakarta(),
    jenis,
    arah: MANUAL_JENIS_ARAH[jenis],
    sumber: 'MANUAL',
    referensiId: null,
    nominal,
    keterangan,
    createdBy: actor.id,
  });

  return mapKasMutasi(created);
}

module.exports = {
  getKas,
  createManualKas,
};
