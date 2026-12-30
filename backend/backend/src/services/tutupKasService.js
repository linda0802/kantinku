'use strict';

const crypto = require('crypto');
const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const {
  getTodayJakarta,
  getNowDateTimeSqlJakarta,
  isValidDateString,
} = require('../utils/dateTime');
const { toNumber, mapTutupKas, mapSessionLockLog } = require('../utils/mappers');
const transaksiRepository = require('../repositories/transaksiRepository');
const kasRepository = require('../repositories/kasRepository');
const tutupKasRepository = require('../repositories/tutupKasRepository');

async function computeSummary(tanggal, conn = null) {
  const [trxSummary, kasSummary, existingRecord] = await Promise.all([
    transaksiRepository.getDailySummary(tanggal, conn),
    kasRepository.getSummary({ tanggal }, conn),
    tutupKasRepository.findByDate(tanggal, conn),
  ]);

  const totalMasuk = toNumber(kasSummary.total_masuk);
  const totalKeluar = toNumber(kasSummary.total_keluar);
  const saldoSistem = totalMasuk - totalKeluar;

  return {
    tanggal,
    saldoAwal: toNumber(kasSummary.saldo_awal),
    penjualanCash: toNumber(trxSummary.penjualan_cash),
    penjualanQr: toNumber(trxSummary.penjualan_qr),
    totalPenjualan: toNumber(trxSummary.total_penjualan),
    kasMasukManual: toNumber(kasSummary.kas_masuk_manual),
    kasKeluarTotal: toNumber(kasSummary.kas_keluar_total),
    totalTransaksi: toNumber(trxSummary.total_transaksi),
    totalBatal: toNumber(trxSummary.total_batal),
    totalBagianPenitip: toNumber(trxSummary.total_bagian_penitip),
    saldoSistem,
    isLocked: existingRecord ? Number(existingRecord.is_locked) === 1 : false,
    existing: existingRecord ? mapTutupKas(existingRecord) : null,
  };
}

async function getSummary(tanggalParam) {
  const tanggal = isValidDateString(tanggalParam) ? tanggalParam : getTodayJakarta();
  return computeSummary(tanggal);
}

async function listTutupKas(filters = {}) {
  const rows = await tutupKasRepository.findAll({
    status: filters.status ? String(filters.status).trim().toUpperCase() : undefined,
    startDate: isValidDateString(filters.startDate) ? filters.startDate : undefined,
    endDate: isValidDateString(filters.endDate) ? filters.endDate : undefined,
  });
  return rows.map(mapTutupKas);
}

async function getLockStatus(tanggal) {
  if (!isValidDateString(tanggal)) {
    throw AppError.badRequest('Format tanggal harus YYYY-MM-DD', 'INVALID_DATE');
  }
  const record = await tutupKasRepository.findByDate(tanggal);
  return {
    tanggal,
    isLocked: record ? Number(record.is_locked) === 1 : false,
    status: record ? record.status : null,
    tutupKasId: record ? record.id : null,
    reopenCount: record ? toNumber(record.reopen_count) : 0,
    closedAt: record ? record.closed_at : null,
    closedByNama: record ? record.closed_by_nama : null,
  };
}

async function getLogs(filters = {}) {
  const rows = await tutupKasRepository.findLogs({
    tanggal: isValidDateString(filters.tanggal) ? filters.tanggal : undefined,
    limit: filters.limit,
  });
  return rows.map(mapSessionLockLog);
}

async function closeKas(payload, actor) {
  const tanggal = isValidDateString(payload.tanggal) ? payload.tanggal : getTodayJakarta();
  const uangFisik = Number(payload.uangFisik);

  if (Number.isNaN(uangFisik) || uangFisik < 0) {
    throw AppError.badRequest('uangFisik wajib diisi dan harus >= 0', 'VALIDATION_ERROR');
  }

  return withTransaction(async (conn) => {
    const locked = await tutupKasRepository.isDateLocked(tanggal, conn);
    if (locked) {
      throw AppError.conflict(
        `Sesi kas tanggal ${tanggal} sudah ditutup & terkunci`,
        'ALREADY_LOCKED'
      );
    }

    const summary = await computeSummary(tanggal, conn);
    const selisih = uangFisik - summary.saldoSistem;
    const closedAt = getNowDateTimeSqlJakarta();

    const saved = await tutupKasRepository.upsertClosed(
      {
        id: `tk-${crypto.randomUUID().slice(0, 8)}`,
        tanggal,
        saldoAwal: summary.saldoAwal,
        penjualanCash: summary.penjualanCash,
        penjualanQr: summary.penjualanQr,
        totalPenjualan: summary.totalPenjualan,
        kasMasukManual: summary.kasMasukManual,
        kasKeluarTotal: summary.kasKeluarTotal,
        totalTransaksi: summary.totalTransaksi,
        totalBatal: summary.totalBatal,
        totalBagianPenitip: summary.totalBagianPenitip,
        saldoSistem: summary.saldoSistem,
        uangFisik,
        selisih,
        catatan: payload.catatan ? String(payload.catatan).trim() : null,
        closedBy: actor.id,
        closedAt,
      },
      conn
    );

    await tutupKasRepository.createLog(
      {
        id: `sll-${crypto.randomUUID().slice(0, 8)}`,
        tanggal,
        aksi: 'LOCK',
        alasan: payload.catatan ? String(payload.catatan).trim() : 'Tutup kas harian',
        metadata: {
          saldoSistem: summary.saldoSistem,
          uangFisik,
          selisih,
        },
        actorId: actor.id,
        actorNama: actor.nama,
        actorRole: actor.role,
      },
      conn
    );

    return mapTutupKas(saved);
  });
}

async function reopenSession(payload, actor) {
  const tanggal = isValidDateString(payload.tanggal) ? payload.tanggal : null;
  const alasan = String(payload.alasan || '').trim();

  if (!tanggal) {
    throw AppError.badRequest('Tanggal wajib diisi dengan format YYYY-MM-DD', 'INVALID_DATE');
  }
  if (!alasan || alasan.length < 3) {
    throw AppError.badRequest('Alasan membuka kembali sesi wajib diisi (minimal 3 karakter)', 'REASON_REQUIRED');
  }

  return withTransaction(async (conn) => {
    const existing = await tutupKasRepository.findByDate(tanggal, conn);
    if (!existing) {
      throw AppError.notFound(`Belum ada data tutup kas pada tanggal ${tanggal}`, 'TUTUP_KAS_NOT_FOUND');
    }
    if (Number(existing.is_locked) === 0) {
      throw AppError.conflict(`Sesi kas tanggal ${tanggal} sedang dalam keadaan terbuka`, 'ALREADY_UNLOCKED');
    }

    const updated = await tutupKasRepository.reopenByDate(tanggal, conn);
    await tutupKasRepository.createLog(
      {
        id: `sll-${crypto.randomUUID().slice(0, 8)}`,
        tanggal,
        aksi: 'REOPEN',
        alasan,
        metadata: { reopenCount: updated.reopen_count },
        actorId: actor.id,
        actorNama: actor.nama,
        actorRole: actor.role,
      },
      conn
    );

    return mapTutupKas(updated);
  });
}

async function reviewTutupKas(id, payload, actor) {
  const status = String(payload.status || '').trim().toUpperCase();
  if (!['DISETUJUI', 'PERLU_REVISI'].includes(status)) {
    throw AppError.badRequest('Status review harus DISETUJUI atau PERLU_REVISI', 'INVALID_STATUS');
  }

  return withTransaction(async (conn) => {
    const existing = await tutupKasRepository.findById(id, conn);
    if (!existing) {
      throw AppError.notFound('Data tutup kas tidak ditemukan', 'TUTUP_KAS_NOT_FOUND');
    }

    const reviewCatatan = payload.catatan ? String(payload.catatan).trim() : null;
    const updated = await tutupKasRepository.reviewById(
      id,
      {
        status,
        reviewedBy: actor.id,
        reviewedAt: getNowDateTimeSqlJakarta(),
        reviewCatatan,
      },
      conn
    );

    await tutupKasRepository.createLog(
      {
        id: `sll-${crypto.randomUUID().slice(0, 8)}`,
        tanggal: existing.tanggal,
        aksi: 'REVIEW',
        alasan: reviewCatatan || `Review status: ${status}`,
        metadata: { tutupKasId: id, status },
        actorId: actor.id,
        actorNama: actor.nama,
        actorRole: actor.role,
      },
      conn
    );

    return mapTutupKas(updated);
  });
}

module.exports = {
  getSummary,
  listTutupKas,
  getLockStatus,
  getLogs,
  closeKas,
  reopenSession,
  reviewTutupKas,
};
