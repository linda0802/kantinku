import { getTodayIso } from '../lib/format';
import type { JenisKas, KasMutasi, PublicUser } from '../types';
import { emitDataChange } from './dataEvents';
import type { ServiceResult } from './stokService';
import { readDatabase, updateDatabase } from './storage';
import { LOCKED_MSG, tutupKasService } from './tutupKasService';

export function computeSaldoKas(mutasi: KasMutasi[]): number {
  return mutasi.reduce((saldo, m) => {
    if (m.jenis === 'SALDO_AWAL' || m.jenis === 'KAS_MASUK') return saldo + m.jumlah;
    return saldo - m.jumlah;
  }, 0);
}

export const kasService = {
  getAll(): KasMutasi[] {
    return readDatabase().kasMutasi;
  },

  getSaldo(): number {
    return computeSaldoKas(readDatabase().kasMutasi);
  },

  addManual(input: {
    jenis: JenisKas;
    keterangan: string;
    jumlah: number;
    tanggal?: string;
    user: PublicUser;
  }): ServiceResult<KasMutasi> {
    const datePart = input.tanggal || getTodayIso();
    if (tutupKasService.isWriteBlockedFor(input.user, datePart) || tutupKasService.isWriteBlockedFor(input.user)) {
      return { ok: false, error: LOCKED_MSG };
    }
    const keterangan = input.keterangan.trim();
    const jumlah = Math.round(input.jumlah);
    if (!keterangan) return { ok: false, error: 'Keterangan wajib diisi.' };
    if (jumlah <= 0) return { ok: false, error: 'Jumlah uang harus lebih dari 0.' };

    const timeNow = new Date();
    const hh = String(timeNow.getHours()).padStart(2, '0');
    const mm = String(timeNow.getMinutes()).padStart(2, '0');
    const ss = String(timeNow.getSeconds()).padStart(2, '0');

    const entry: KasMutasi = {
      id: `km-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tanggal: `${datePart}T${hh}:${mm}:${ss}`,
      jenis: input.jenis,
      keterangan,
      jumlah,
      sumber: 'MANUAL',
      userId: input.user.id,
    };

    updateDatabase((db) => ({
      ...db,
      kasMutasi: [entry, ...db.kasMutasi],
    }));
    emitDataChange();
    return { ok: true, data: entry };
  },
};
