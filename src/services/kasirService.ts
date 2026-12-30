import { getNowLocalIso, getTodayIso } from '../lib/format';
import type {
  KasMutasi,
  MetodePembayaran,
  PublicUser,
  Transaksi,
  TransaksiItem,
} from '../types';
import { emitDataChange } from './dataEvents';
import type { ServiceResult } from './stokService';
import { readDatabase, updateDatabase } from './storage';
import { LOCKED_MSG, tutupKasService } from './tutupKasService';

export interface CartEntry {
  produkId: string;
  tipe: 'KANTIN' | 'TITIPAN';
  qty: number;
}

function generateNomorTransaksi(existing: Transaksi[], todayIso: string): string {
  const datePart = todayIso.replaceAll('-', '');
  const prefix = `TRX-${datePart}-`;
  const maxSeq = existing
    .filter((t) => t.nomor.startsWith(prefix))
    .reduce((max, t) => {
      const seq = Number(t.nomor.slice(prefix.length)) || 0;
      return Math.max(max, seq);
    }, 0);
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export const kasirService = {
  checkout(input: {
    entries: CartEntry[];
    metode: MetodePembayaran;
    uangDiterima?: number;
    user: PublicUser;
  }): ServiceResult<Transaksi> {
    if (tutupKasService.isWriteBlockedFor(input.user)) {
      return { ok: false, error: LOCKED_MSG };
    }
    if (input.entries.length === 0) {
      return { ok: false, error: 'Keranjang belanja masih kosong.' };
    }

    const db = readDatabase();
    const items: TransaksiItem[] = [];
    let total = 0;

    for (const entry of input.entries) {
      if (entry.qty <= 0) {
        return { ok: false, error: 'Jumlah item dalam keranjang tidak valid.' };
      }

      if (entry.tipe === 'KANTIN') {
        const produk = db.produkKantin.find((p) => p.id === entry.produkId);
        if (!produk) return { ok: false, error: 'Ada produk kantin yang tidak ditemukan.' };
        if (produk.stok < entry.qty) {
          return { ok: false, error: `Stok "${produk.nama}" tersisa ${produk.stok}.` };
        }
        const subtotal = produk.hargaJual * entry.qty;
        total += subtotal;
        items.push({
          produkId: produk.id,
          tipe: 'KANTIN',
          nama: produk.nama,
          qty: entry.qty,
          hargaSatuan: produk.hargaJual,
          subtotal,
        });
      } else {
        const produk = db.produkTitipan.find((p) => p.id === entry.produkId && p.aktif);
        if (!produk) return { ok: false, error: 'Ada produk titipan yang tidak aktif/tersedia.' };
        if (produk.stok < entry.qty) {
          return { ok: false, error: `Stok "${produk.nama}" tersisa ${produk.stok}.` };
        }
        const subtotal = produk.hargaJual * entry.qty;
        total += subtotal;
        items.push({
          produkId: produk.id,
          tipe: 'TITIPAN',
          nama: produk.nama,
          qty: entry.qty,
          hargaSatuan: produk.hargaJual,
          subtotal,
          bagianPemilik: produk.bagianPemilik,
          bagianKantin: produk.bagianKantin,
        });
      }
    }

    let uangDiterima: number | undefined;
    let kembalian: number | undefined;
    if (input.metode === 'CASH') {
      uangDiterima = Math.round(input.uangDiterima ?? 0);
      if (uangDiterima < total) {
        return { ok: false, error: 'Uang diterima kurang dari total pembayaran.' };
      }
      kembalian = uangDiterima - total;
    }

    const nowIso = getNowLocalIso();
    const todayIso = getTodayIso();
    const trxId = `trx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nomor = generateNomorTransaksi(db.transaksi, todayIso);

    const transaksi: Transaksi = {
      id: trxId,
      nomor,
      tanggal: nowIso,
      guruId: input.user.id,
      guruNama: input.user.nama,
      items,
      total,
      metode: input.metode,
      uangDiterima,
      kembalian,
      status: 'SELESAI',
    };

    const kantinDelta = new Map<string, number>();
    const titipanDelta = new Map<string, number>();
    for (const item of items) {
      const target = item.tipe === 'KANTIN' ? kantinDelta : titipanDelta;
      target.set(item.produkId, (target.get(item.produkId) ?? 0) + item.qty);
    }

    const autoKas: KasMutasi | null =
      input.metode === 'CASH'
        ? {
            id: `km-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            tanggal: nowIso,
            jenis: 'KAS_MASUK',
            keterangan: `Penjualan tunai ${nomor}`,
            jumlah: total,
            sumber: 'AUTO_TRX',
            transaksiId: trxId,
            userId: input.user.id,
          }
        : null;

    updateDatabase((prev) => ({
      ...prev,
      produkKantin: prev.produkKantin.map((p) => {
        const d = kantinDelta.get(p.id);
        return d ? { ...p, stok: Math.max(0, p.stok - d), updatedAt: nowIso } : p;
      }),
      produkTitipan: prev.produkTitipan.map((p) => {
        const d = titipanDelta.get(p.id);
        return d
          ? {
              ...p,
              stok: Math.max(0, p.stok - d),
              terjual: p.terjual + d,
              updatedAt: nowIso,
            }
          : p;
      }),
      transaksi: [transaksi, ...prev.transaksi],
      kasMutasi: autoKas ? [autoKas, ...prev.kasMutasi] : prev.kasMutasi,
    }));

    emitDataChange();
    return { ok: true, data: transaksi };
  },
};
