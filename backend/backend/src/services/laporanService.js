'use strict';

const AppError = require('../utils/AppError');
const { getPeriodRange, isValidDateString, getTodayJakarta } = require('../utils/dateTime');
const { toNumber } = require('../utils/mappers');
const transaksiRepository = require('../repositories/transaksiRepository');
const kasRepository = require('../repositories/kasRepository');

const VALID_PERIODS = ['harian', 'mingguan', 'bulanan', 'tahunan'];

async function getLaporan({ periode = 'harian', refDate = null } = {}) {
  const cleanPeriode = String(periode || 'harian').trim().toLowerCase();
  if (!VALID_PERIODS.includes(cleanPeriode)) {
    throw AppError.badRequest(
      'Parameter periode harus salah satu dari: harian, mingguan, bulanan, tahunan',
      'INVALID_PERIOD'
    );
  }

  const cleanRef = refDate ? String(refDate).trim() : getTodayJakarta();
  if (!isValidDateString(cleanRef)) {
    throw AppError.badRequest('Format refDate harus YYYY-MM-DD', 'INVALID_DATE');
  }

  const range = getPeriodRange(cleanPeriode, cleanRef);

  const [trxSummary, profit, kasSummary, chartSeries, topProducts, settlementRows] = await Promise.all([
    transaksiRepository.getRangeSummary(range.startDate, range.endDate),
    transaksiRepository.getProfitBreakdown(range.startDate, range.endDate),
    kasRepository.getSummary({ startDate: range.startDate, endDate: range.endDate }),
    transaksiRepository.getChartSeriesByDate(range.startDate, range.endDate),
    transaksiRepository.getTopProducts(range.startDate, range.endDate, 10),
    transaksiRepository.getTitipanSettlementByPenitip(range.startDate, range.endDate),
  ]);

  const labaKantin = toNumber(profit.laba_kantin);
  const labaTitipanKantin = toNumber(profit.laba_titipan_kantin);
  const totalMasuk = toNumber(kasSummary.total_masuk);
  const totalKeluar = toNumber(kasSummary.total_keluar);

  return {
    periode: range.periode,
    refDate: range.refDate,
    startDate: range.startDate,
    endDate: range.endDate,
    ringkasan: {
      totalTransaksi: toNumber(trxSummary.total_transaksi),
      totalBatal: toNumber(trxSummary.total_batal),
      totalPenjualan: toNumber(trxSummary.total_penjualan),
      penjualanCash: toNumber(trxSummary.penjualan_cash),
      penjualanQr: toNumber(trxSummary.penjualan_qr),
      totalKantin: toNumber(trxSummary.total_kantin),
      totalTitipan: toNumber(trxSummary.total_titipan),
      labaKantin,
      labaTitipanKantin,
      totalLabaKotor: labaKantin + labaTitipanKantin,
      totalHakPenitip: toNumber(profit.hak_penitip),
    },
    arusKas: {
      totalMasuk,
      totalKeluar,
      saldoPeriode: totalMasuk - totalKeluar,
      saldoAwal: toNumber(kasSummary.saldo_awal),
      kasMasukManual: toNumber(kasSummary.kas_masuk_manual),
      kasKeluarTotal: toNumber(kasSummary.kas_keluar_total),
    },
    trenHarian: chartSeries.map((row) => ({
      tanggal: row.tanggal,
      totalTransaksi: toNumber(row.total_transaksi),
      totalPenjualan: toNumber(row.total_penjualan),
      penjualanCash: toNumber(row.penjualan_cash),
      penjualanQr: toNumber(row.penjualan_qr),
    })),
    produkTerlaris: topProducts.map((row) => ({
      sumber: row.sumber,
      produkId: row.produk_id,
      namaProduk: row.nama_produk,
      penitip: row.penitip || null,
      totalQty: toNumber(row.total_qty),
      totalOmzet: toNumber(row.total_omzet),
    })),
    rekapPenitip: settlementRows.map((row) => ({
      penitip: row.penitip,
      totalQty: toNumber(row.total_qty),
      totalOmzet: toNumber(row.total_omzet),
      bagianKantin: toNumber(row.bagian_kantin),
      bagianPenitip: toNumber(row.bagian_penitip),
    })),
  };
}

module.exports = {
  getLaporan,
};
