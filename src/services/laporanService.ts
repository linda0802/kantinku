import { getLocalDateKey, getTodayIso } from '../lib/format';
import type { Transaksi } from '../types';
import { readDatabase } from './storage';

export type PeriodeLaporan = 'harian' | 'mingguan' | 'bulanan' | 'tahunan';

export interface TopProductRow {
  produkId: string;
  nama: string;
  tipe: 'KANTIN' | 'TITIPAN';
  qty: number;
  omzet: number;
}

export interface GuruSalesRow {
  guruId: string;
  guruNama: string;
  jumlahTransaksi: number;
  totalPenjualan: number;
}

export interface LaporanData {
  periode: PeriodeLaporan;
  labelPeriode: string;
  transaksi: Transaksi[];
  totalPenjualan: number;
  jumlahTransaksi: number;
  totalCash: number;
  totalQr: number;
  qtyKantin: number;
  omzetKantin: number;
  qtyTitipan: number;
  omzetTitipan: number;
  totalBagianPemilik: number;
  totalBagianKantin: number;
  produkTerlaris: TopProductRow[];
  perGuru: GuruSalesRow[];
}

function getDateRange(periode: PeriodeLaporan, refDate: string): { start: string; end: string; label: string } {
  const ref = new Date(`${refDate}T00:00:00`);
  if (periode === 'harian') {
    return { start: refDate, end: refDate, label: `Harian (${refDate})` };
  }
  if (periode === 'mingguan') {
    const day = ref.getDay() || 7;
    const monday = new Date(ref);
    monday.setDate(ref.getDate() - (day - 1));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const start = fmt(monday);
    const end = fmt(sunday);
    return { start, end, label: `Mingguan (${start} s.d. ${end})` };
  }
  if (periode === 'bulanan') {
    const ym = refDate.slice(0, 7);
    return { start: `${ym}-01`, end: `${ym}-31`, label: `Bulanan (${ym})` };
  }
  const y = refDate.slice(0, 4);
  return { start: `${y}-01-01`, end: `${y}-12-31`, label: `Tahunan (${y})` };
}

export function buildLaporan(periode: PeriodeLaporan, refDate = getTodayIso()): LaporanData {
  const { start, end, label } = getDateRange(periode, refDate);
  const all = readDatabase().transaksi;
  const transaksi = all.filter((t) => {
    if (t.status !== 'SELESAI') return false;
    const d = getLocalDateKey(t.tanggal);
    return d >= start && d <= end;
  });

  let totalPenjualan = 0;
  let totalCash = 0;
  let totalQr = 0;
  let qtyKantin = 0;
  let omzetKantin = 0;
  let qtyTitipan = 0;
  let omzetTitipan = 0;
  let totalBagianPemilik = 0;
  let totalBagianKantin = 0;

  const productMap = new Map<string, TopProductRow>();
  const guruMap = new Map<string, GuruSalesRow>();

  for (const t of transaksi) {
    totalPenjualan += t.total;
    if (t.metode === 'CASH') totalCash += t.total;
    else totalQr += t.total;

    const guruEntry = guruMap.get(t.guruId) ?? {
      guruId: t.guruId,
      guruNama: t.guruNama,
      jumlahTransaksi: 0,
      totalPenjualan: 0,
    };
    guruEntry.jumlahTransaksi += 1;
    guruEntry.totalPenjualan += t.total;
    guruMap.set(t.guruId, guruEntry);

    for (const item of t.items) {
      if (item.tipe === 'KANTIN') {
        qtyKantin += item.qty;
        omzetKantin += item.subtotal;
      } else {
        qtyTitipan += item.qty;
        omzetTitipan += item.subtotal;
        totalBagianPemilik += (item.bagianPemilik ?? 0) * item.qty;
        totalBagianKantin += (item.bagianKantin ?? 0) * item.qty;
      }

      const key = `${item.tipe}:${item.produkId}`;
      const pEntry = productMap.get(key) ?? {
        produkId: item.produkId,
        nama: item.nama,
        tipe: item.tipe,
        qty: 0,
        omzet: 0,
      };
      pEntry.qty += item.qty;
      pEntry.omzet += item.subtotal;
      productMap.set(key, pEntry);
    }
  }

  return {
    periode,
    labelPeriode: label,
    transaksi,
    totalPenjualan,
    jumlahTransaksi: transaksi.length,
    totalCash,
    totalQr,
    qtyKantin,
    omzetKantin,
    qtyTitipan,
    omzetTitipan,
    totalBagianPemilik,
    totalBagianKantin,
    produkTerlaris: [...productMap.values()].sort((a, b) => b.qty - a.qty),
    perGuru: [...guruMap.values()].sort((a, b) => b.totalPenjualan - a.totalPenjualan),
  };
}
