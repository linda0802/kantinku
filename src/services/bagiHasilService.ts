import { getLocalDateKey, getTodayIso } from '../lib/format';
import type {
  KasMutasi,
  MetodePembayaran,
  PublicUser,
  SetoranTitipan,
} from '../types';
import { emitDataChange } from './dataEvents';
import type { PeriodeLaporan } from './laporanService';
import type { ServiceResult } from './stokService';
import { readDatabase, updateDatabase } from './storage';
import { LOCKED_MSG, tutupKasService } from './tutupKasService';

export interface BagiHasilProdukRow {
  produkId: string;
  nama: string;
  namaPemilik: string;
  hargaJual: number;
  bagianPemilikSatuan: number;
  bagianKantinSatuan: number;
  qtyTerjual: number;
  qtyTersisa: number;
  qtyDikembalikan: number;
  qtyTotalMasuk: number;
  omzet: number;
  hakPemilik: number;
  bagianKantin: number;
  nilaiTidakTerjual: number;
}

export interface BagiHasilPemilikRow {
  namaPemilik: string;
  jumlahProduk: number;
  qtyTerjual: number;
  qtyTersisa: number;
  qtyDikembalikan: number;
  omzet: number;
  hakPemilik: number;
  bagianKantin: number;
  sudahDibayar: number;
  sisaBelumDibayar: number;
}

export interface ArusUangSummary {
  penambahanKantinSendiri: number;
  penambahanBagianTitipan: number;
  totalPenambahanBersihKantin: number;
  totalUangMasukKas: number;
  pengeluaranKasOperasional: number;
  pengeluaranSetoranTitipan: number;
  pengeluaranPengambilan: number;
  totalPengeluaranKas: number;
  kewajibanTitipanBelumDibayar: number;
  saldoBersihOperasional: number;
}

export interface BagiHasilReport {
  labelPeriode: string;
  perProduk: BagiHasilProdukRow[];
  perPemilik: BagiHasilPemilikRow[];
  setoran: SetoranTitipan[];
  totalTerjual: number;
  totalTersisa: number;
  totalDikembalikan: number;
  totalOmzetTitipan: number;
  totalHakPemilik: number;
  totalBagianKantin: number;
  totalNilaiTidakTerjual: number;
  totalSudahDibayar: number;
  totalSisaBelumDibayar: number;
  arusUang: ArusUangSummary;
}

function getPeriodBounds(
  periode: PeriodeLaporan | 'semua',
  refDate: string,
): { start: string; end: string; label: string } {
  if (periode === 'semua') {
    return { start: '0000-01-01', end: '9999-12-31', label: 'Semua Waktu' };
  }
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

function inRange(isoDate: string, start: string, end: string): boolean {
  const d = getLocalDateKey(isoDate);
  return d >= start && d <= end;
}

export const bagiHasilService = {
  getSetoran(): SetoranTitipan[] {
    return readDatabase().setoranTitipan;
  },

  hitung(
    periode: PeriodeLaporan | 'semua' = 'semua',
    refDate = getTodayIso(),
  ): BagiHasilReport {
    const { start, end, label } = getPeriodBounds(periode, refDate);
    const db = readDatabase();

    const trxInPeriod = db.transaksi.filter(
      (t) => t.status === 'SELESAI' && inRange(t.tanggal, start, end),
    );
    const mutasiKembaliInPeriod = db.mutasiTitipan.filter(
      (m) => m.tipe === 'KEMBALI' && inRange(m.tanggal, start, end),
    );
    const setoranInPeriod = db.setoranTitipan.filter((s) =>
      inRange(s.tanggal, start, end),
    );
    const kasInPeriod = db.kasMutasi.filter((k) => inRange(k.tanggal, start, end));

    const produkTitipanById = new Map(db.produkTitipan.map((p) => [p.id, p]));
    const salesByProduct = new Map<
      string,
      { qty: number; omzet: number; hakPemilik: number; bagianKantin: number }
    >();
    let penambahanKantinSendiri = 0;

    for (const trx of trxInPeriod) {
      for (const item of trx.items) {
        if (item.tipe === 'KANTIN') {
          penambahanKantinSendiri += item.subtotal;
          continue;
        }
        const master = produkTitipanById.get(item.produkId);
        const unitPemilik = item.bagianPemilik ?? master?.bagianPemilik ?? 0;
        const unitKantin = item.bagianKantin ?? master?.bagianKantin ?? 0;
        const cur = salesByProduct.get(item.produkId) ?? {
          qty: 0,
          omzet: 0,
          hakPemilik: 0,
          bagianKantin: 0,
        };
        cur.qty += item.qty;
        cur.omzet += item.subtotal;
        cur.hakPemilik += unitPemilik * item.qty;
        cur.bagianKantin += unitKantin * item.qty;
        salesByProduct.set(item.produkId, cur);
      }
    }

    const kembaliByProduct = new Map<string, number>();
    for (const m of mutasiKembaliInPeriod) {
      kembaliByProduct.set(m.produkId, (kembaliByProduct.get(m.produkId) ?? 0) + m.qty);
    }

    const perProduk: BagiHasilProdukRow[] = db.produkTitipan.map((p) => {
      const sales = salesByProduct.get(p.id) ?? {
        qty: 0,
        omzet: 0,
        hakPemilik: 0,
        bagianKantin: 0,
      };
      const qtyDikembalikan =
        periode === 'semua' ? p.dikembalikan : (kembaliByProduct.get(p.id) ?? 0);
      const qtyTersisa = p.stok;
      const qtyTotalMasuk = sales.qty + qtyTersisa + qtyDikembalikan;
      const nilaiTidakTerjual = (qtyTersisa + qtyDikembalikan) * p.hargaJual;

      return {
        produkId: p.id,
        nama: p.nama,
        namaPemilik: p.namaPemilik?.trim() || 'Umum',
        hargaJual: p.hargaJual,
        bagianPemilikSatuan: p.bagianPemilik,
        bagianKantinSatuan: p.bagianKantin,
        qtyTerjual: sales.qty,
        qtyTersisa,
        qtyDikembalikan,
        qtyTotalMasuk,
        omzet: sales.omzet,
        hakPemilik: sales.hakPemilik,
        bagianKantin: sales.bagianKantin,
        nilaiTidakTerjual,
      };
    });

    const dibayarByPemilik = new Map<string, number>();
    for (const s of setoranInPeriod) {
      const key = s.namaPemilik.trim() || 'Umum';
      dibayarByPemilik.set(key, (dibayarByPemilik.get(key) ?? 0) + s.jumlah);
    }

    const pemilikMap = new Map<string, BagiHasilPemilikRow>();
    for (const row of perProduk) {
      const cur = pemilikMap.get(row.namaPemilik) ?? {
        namaPemilik: row.namaPemilik,
        jumlahProduk: 0,
        qtyTerjual: 0,
        qtyTersisa: 0,
        qtyDikembalikan: 0,
        omzet: 0,
        hakPemilik: 0,
        bagianKantin: 0,
        sudahDibayar: dibayarByPemilik.get(row.namaPemilik) ?? 0,
        sisaBelumDibayar: 0,
      };
      cur.jumlahProduk += 1;
      cur.qtyTerjual += row.qtyTerjual;
      cur.qtyTersisa += row.qtyTersisa;
      cur.qtyDikembalikan += row.qtyDikembalikan;
      cur.omzet += row.omzet;
      cur.hakPemilik += row.hakPemilik;
      cur.bagianKantin += row.bagianKantin;
      cur.sisaBelumDibayar = Math.max(0, cur.hakPemilik - cur.sudahDibayar);
      pemilikMap.set(row.namaPemilik, cur);
    }

    const perPemilik = [...pemilikMap.values()].sort(
      (a, b) => b.sisaBelumDibayar - a.sisaBelumDibayar || b.hakPemilik - a.hakPemilik,
    );

    const totalTerjual = perProduk.reduce((s, r) => s + r.qtyTerjual, 0);
    const totalTersisa = perProduk.reduce((s, r) => s + r.qtyTersisa, 0);
    const totalDikembalikan = perProduk.reduce((s, r) => s + r.qtyDikembalikan, 0);
    const totalOmzetTitipan = perProduk.reduce((s, r) => s + r.omzet, 0);
    const totalHakPemilik = perProduk.reduce((s, r) => s + r.hakPemilik, 0);
    const totalBagianKantin = perProduk.reduce((s, r) => s + r.bagianKantin, 0);
    const totalNilaiTidakTerjual = perProduk.reduce((s, r) => s + r.nilaiTidakTerjual, 0);
    const totalSudahDibayar = setoranInPeriod.reduce((s, r) => s + r.jumlah, 0);
    const totalSisaBelumDibayar = perPemilik.reduce((s, r) => s + r.sisaBelumDibayar, 0);

    const totalUangMasukKas = kasInPeriod
      .filter((k) => k.jenis === 'KAS_MASUK')
      .reduce((s, k) => s + k.jumlah, 0);

    const setoranKasIds = new Set(
      db.setoranTitipan.map((s) => s.kasMutasiId).filter((id): id is string => Boolean(id)),
    );
    const pengeluaranSetoranTitipan = kasInPeriod
      .filter((k) => k.jenis === 'KAS_KELUAR' && setoranKasIds.has(k.id))
      .reduce((s, k) => s + k.jumlah, 0);
    const pengeluaranKasOperasional = kasInPeriod
      .filter(
        (k) =>
          k.jenis === 'KAS_KELUAR' &&
          !setoranKasIds.has(k.id) &&
          k.sumber === 'MANUAL',
      )
      .reduce((s, k) => s + k.jumlah, 0);
    const pengeluaranPengambilan = kasInPeriod
      .filter((k) => k.jenis === 'PENGAMBILAN')
      .reduce((s, k) => s + k.jumlah, 0);

    const totalPengeluaranKas =
      pengeluaranKasOperasional + pengeluaranSetoranTitipan + pengeluaranPengambilan;
    const totalPenambahanBersihKantin = penambahanKantinSendiri + totalBagianKantin;
    const saldoBersihOperasional = totalPenambahanBersihKantin - pengeluaranKasOperasional;

    return {
      labelPeriode: label,
      perProduk,
      perPemilik,
      setoran: setoranInPeriod,
      totalTerjual,
      totalTersisa,
      totalDikembalikan,
      totalOmzetTitipan,
      totalHakPemilik,
      totalBagianKantin,
      totalNilaiTidakTerjual,
      totalSudahDibayar,
      totalSisaBelumDibayar,
      arusUang: {
        penambahanKantinSendiri,
        penambahanBagianTitipan: totalBagianKantin,
        totalPenambahanBersihKantin,
        totalUangMasukKas,
        pengeluaranKasOperasional,
        pengeluaranSetoranTitipan,
        pengeluaranPengambilan,
        totalPengeluaranKas,
        kewajibanTitipanBelumDibayar: totalSisaBelumDibayar,
        saldoBersihOperasional,
      },
    };
  },

  bayarSetoran(input: {
    namaPemilik: string;
    jumlah: number;
    metode: MetodePembayaran;
    tanggal?: string;
    catatan?: string;
    user: PublicUser;
  }): ServiceResult<SetoranTitipan> {
    const tanggal = input.tanggal || getTodayIso();
    if (
      tutupKasService.isWriteBlockedFor(input.user, tanggal) ||
      tutupKasService.isWriteBlockedFor(input.user)
    ) {
      return { ok: false, error: LOCKED_MSG };
    }

    const jumlah = Math.round(input.jumlah);
    if (jumlah <= 0) {
      return { ok: false, error: 'Jumlah pembayaran bagi hasil harus lebih dari 0.' };
    }

    const namaPemilik = input.namaPemilik.trim() || 'Umum';
    const reportAll = bagiHasilService.hitung('semua');
    const pemilikRow = reportAll.perPemilik.find((r) => r.namaPemilik === namaPemilik);
    if (!pemilikRow || pemilikRow.sisaBelumDibayar <= 0) {
      return {
        ok: false,
        error: `Tidak ada sisa hak pemilik yang belum dibayar untuk "${namaPemilik}".`,
      };
    }
    if (jumlah > pemilikRow.sisaBelumDibayar) {
      return {
        ok: false,
        error: 'Jumlah pembayaran melebihi sisa hak pemilik yang belum dibayar.',
      };
    }

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const createdAt = now.toISOString();

    const setoranId = `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const kasMutasiId =
      input.metode === 'CASH'
        ? `km-setor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        : undefined;

    const setoran: SetoranTitipan = {
      id: setoranId,
      tanggal: `${tanggal}T${hh}:${mm}:${ss}`,
      namaPemilik,
      jumlah,
      metode: input.metode,
      kasMutasiId,
      dibayarOleh: input.user.nama,
      catatan: input.catatan?.trim() || undefined,
      createdAt,
    };

    const kasEntry: KasMutasi | null = kasMutasiId
      ? {
          id: kasMutasiId,
          tanggal: `${tanggal}T${hh}:${mm}:${ss}`,
          jenis: 'KAS_KELUAR',
          keterangan: `Setoran bagi hasil titipan - ${namaPemilik}${input.catatan?.trim() ? ` (${input.catatan.trim()})` : ''}`,
          jumlah,
          sumber: 'AUTO_TRX',
          userId: input.user.id,
        }
      : null;

    updateDatabase((db) => ({
      ...db,
      setoranTitipan: [setoran, ...db.setoranTitipan],
      kasMutasi: kasEntry ? [kasEntry, ...db.kasMutasi] : db.kasMutasi,
    }));

    emitDataChange();
    return { ok: true, data: setoran };
  },

  bayarSemuaSetoran(input: {
    metode: MetodePembayaran;
    tanggal?: string;
    catatan?: string;
    user: PublicUser;
  }): ServiceResult<{ count: number; total: number }> {
    const tanggal = input.tanggal || getTodayIso();
    if (
      tutupKasService.isWriteBlockedFor(input.user, tanggal) ||
      tutupKasService.isWriteBlockedFor(input.user)
    ) {
      return { ok: false, error: LOCKED_MSG };
    }

    const reportAll = bagiHasilService.hitung('semua');
    const unpaidRows = reportAll.perPemilik.filter(
      (r) => r.qtyTerjual > 0 && r.sisaBelumDibayar > 0,
    );
    if (unpaidRows.length === 0) {
      return { ok: false, error: 'Tidak ada setoran bagi hasil yang perlu dibayar.' };
    }

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const createdAt = now.toISOString();
    const noteText = input.catatan?.trim();

    const newSetoran: SetoranTitipan[] = [];
    const newKas: KasMutasi[] = [];
    let total = 0;

    unpaidRows.forEach((row, idx) => {
      const amount = row.sisaBelumDibayar;
      total += amount;
      const suffix = `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
      const kasMutasiId = input.metode === 'CASH' ? `km-setor-${suffix}` : undefined;

      newSetoran.push({
        id: `st-${suffix}`,
        tanggal: `${tanggal}T${hh}:${mm}:${ss}`,
        namaPemilik: row.namaPemilik,
        jumlah: amount,
        metode: input.metode,
        kasMutasiId,
        dibayarOleh: input.user.nama,
        catatan: noteText || 'Pelunasan otomatis semua pemilik',
        createdAt,
      });

      if (kasMutasiId) {
        newKas.push({
          id: kasMutasiId,
          tanggal: `${tanggal}T${hh}:${mm}:${ss}`,
          jenis: 'KAS_KELUAR',
          keterangan: `Setoran bagi hasil titipan - ${row.namaPemilik}${noteText ? ` (${noteText})` : ''}`,
          jumlah: amount,
          sumber: 'AUTO_TRX',
          userId: input.user.id,
        });
      }
    });

    updateDatabase((db) => ({
      ...db,
      setoranTitipan: [...newSetoran, ...db.setoranTitipan],
      kasMutasi: newKas.length > 0 ? [...newKas, ...db.kasMutasi] : db.kasMutasi,
    }));

    emitDataChange();
    return { ok: true, data: { count: newSetoran.length, total } };
  },
};
