'use strict';

const {
  getTodayJakarta,
  getNowTimeJakarta,
  getIsoDayOfWeekJakarta,
  getLastNDaysRange,
  isValidDateString,
} = require('../utils/dateTime');
const {
  toNumber,
  mapJadwalPiket,
  mapProdukKantin,
  mapProdukTitipan,
} = require('../utils/mappers');
const transaksiRepository = require('../repositories/transaksiRepository');
const kasRepository = require('../repositories/kasRepository');
const jadwalRepository = require('../repositories/jadwalRepository');
const produkKantinRepository = require('../repositories/produkKantinRepository');
const produkTitipanRepository = require('../repositories/produkTitipanRepository');
const tutupKasRepository = require('../repositories/tutupKasRepository');

async function getDashboard(tanggalParam) {
  const tanggal = isValidDateString(tanggalParam) ? tanggalParam : getTodayJakarta();
  const hariSekarang = getIsoDayOfWeekJakarta();
  const jamSekarang = getNowTimeJakarta();
  const range7 = getLastNDaysRange(tanggal, 7);

  const [
    dailySummary,
    kasSummary,
    activeJadwalRows,
    chartRows,
    topProductRows,
    lowKantinRows,
    lowTitipanRows,
    isLocked,
  ] = await Promise.all([
    transaksiRepository.getDailySummary(tanggal),
    kasRepository.getSummary({ tanggal }),
    jadwalRepository.findActiveAt(hariSekarang, jamSekarang),
    transaksiRepository.getChartSeriesByDate(range7.startDate, range7.endDate),
    transaksiRepository.getTopProducts(range7.startDate, range7.endDate, 5),
    produkKantinRepository.findLowStock(10),
    produkTitipanRepository.findLowStock(10),
    tutupKasRepository.isDateLocked(tanggal),
  ]);

  const chartMap = new Map();
  for (const row of chartRows) {
    chartMap.set(row.tanggal, row);
  }

  const chart7Hari = range7.dates.map((dateStr) => {
    const found = chartMap.get(dateStr);
    return {
      tanggal: dateStr,
      totalTransaksi: found ? toNumber(found.total_transaksi) : 0,
      totalPenjualan: found ? toNumber(found.total_penjualan) : 0,
      penjualanCash: found ? toNumber(found.penjualan_cash) : 0,
      penjualanQr: found ? toNumber(found.penjualan_qr) : 0,
    };
  });

  const stokMenipis = [
    ...lowKantinRows.map((row) => ({
      sumber: 'KANTIN',
      ...mapProdukKantin(row),
    })),
    ...lowTitipanRows.map((row) => ({
      sumber: 'TITIPAN',
      ...mapProdukTitipan(row),
    })),
  ].sort((a, b) => a.stok - b.stok);

  const totalMasukKas = toNumber(kasSummary.total_masuk);
  const totalKeluarKas = toNumber(kasSummary.total_keluar);

  return {
    tanggal,
    isSessionLocked: isLocked,
    kpi: {
      totalPenjualan: toNumber(dailySummary.total_penjualan),
      totalTransaksi: toNumber(dailySummary.total_transaksi),
      totalBatal: toNumber(dailySummary.total_batal),
      penjualanCash: toNumber(dailySummary.penjualan_cash),
      penjualanQr: toNumber(dailySummary.penjualan_qr),
      totalKantin: toNumber(dailySummary.total_kantin),
      totalTitipan: toNumber(dailySummary.total_titipan),
      totalBagianPenitip: toNumber(dailySummary.total_bagian_penitip),
      saldoKasHariIni: totalMasukKas - totalKeluarKas,
    },
    guruSedangPiket: activeJadwalRows.map(mapJadwalPiket),
    chart7Hari,
    produkTerlaris: topProductRows.map((row) => ({
      sumber: row.sumber,
      produkId: row.produk_id,
      namaProduk: row.nama_produk,
      penitip: row.penitip || null,
      totalQty: toNumber(row.total_qty),
      totalOmzet: toNumber(row.total_omzet),
    })),
    stokMenipis,
  };
}

module.exports = {
  getDashboard,
};
