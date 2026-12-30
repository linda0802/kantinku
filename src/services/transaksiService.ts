import { getLocalDateKey, getNowLocalIso } from '../lib/format';
import type { KasMutasi, PublicUser, Transaksi } from '../types';
import { emitDataChange } from './dataEvents';
import type { ServiceResult } from './stokService';
import { readDatabase, updateDatabase } from './storage';
import { LOCKED_MSG, tutupKasService } from './tutupKasService';

export const transaksiService = {
  getAll(): Transaksi[] {
    return readDatabase().transaksi;
  },

  batalTransaksi(id: string, alasan: string, user: PublicUser): ServiceResult<Transaksi> {
    const cleanReason = alasan.trim();
    if (cleanReason.length < 3) {
      return { ok: false, error: 'Alasan pembatalan wajib diisi (minimal 3 karakter).' };
    }

    const db = readDatabase();
    const target = db.transaksi.find((t) => t.id === id);
    if (!target) return { ok: false, error: 'Transaksi tidak ditemukan.' };
    if (
      tutupKasService.isWriteBlockedFor(user, getLocalDateKey(target.tanggal)) ||
      tutupKasService.isWriteBlockedFor(user)
    ) {
      return { ok: false, error: LOCKED_MSG };
    }
    if (target.status === 'DIBATALKAN') {
      return { ok: false, error: 'Transaksi sudah dibatalkan sebelumnya.' };
    }

    const kantinRestore = new Map<string, number>();
    const titipanRestore = new Map<string, number>();
    for (const item of target.items) {
      const map = item.tipe === 'KANTIN' ? kantinRestore : titipanRestore;
      map.set(item.produkId, (map.get(item.produkId) ?? 0) + item.qty);
    }

    const nowIso = getNowLocalIso();
    const koreksiKas: KasMutasi | null =
      target.metode === 'CASH'
        ? {
            id: `km-batal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            tanggal: nowIso,
            jenis: 'KAS_KELUAR',
            keterangan: `Koreksi pembatalan ${target.nomor} (${cleanReason})`,
            jumlah: target.total,
            sumber: 'AUTO_TRX',
            transaksiId: target.id,
            userId: user.id,
          }
        : null;

    let updated: Transaksi | undefined;
    updateDatabase((prev) => ({
      ...prev,
      produkKantin: prev.produkKantin.map((p) => {
        const q = kantinRestore.get(p.id);
        return q ? { ...p, stok: p.stok + q, updatedAt: nowIso } : p;
      }),
      produkTitipan: prev.produkTitipan.map((p) => {
        const q = titipanRestore.get(p.id);
        return q
          ? {
              ...p,
              stok: p.stok + q,
              terjual: Math.max(0, p.terjual - q),
              updatedAt: nowIso,
            }
          : p;
      }),
      transaksi: prev.transaksi.map((t) => {
        if (t.id !== id) return t;
        updated = {
          ...t,
          status: 'DIBATALKAN',
          alasanBatal: cleanReason,
          batalOleh: user.nama,
        };
        return updated;
      }),
      kasMutasi: koreksiKas ? [koreksiKas, ...prev.kasMutasi] : prev.kasMutasi,
    }));

    emitDataChange();
    return { ok: true, data: updated };
  },
};
