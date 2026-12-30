import type { JadwalPiket } from '../types';
import { emitDataChange } from './dataEvents';
import type { ServiceResult } from './stokService';
import { readDatabase, updateDatabase } from './storage';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export const jadwalService = {
  getAll(): JadwalPiket[] {
    return [...readDatabase().jadwalPiket].sort((a, b) => {
      const byDate = a.tanggal.localeCompare(b.tanggal);
      if (byDate !== 0) return byDate;
      return a.jamMulai.localeCompare(b.jamMulai);
    });
  },

  save(input: {
    id?: string;
    tanggal: string;
    jamMulai: string;
    jamSelesai: string;
    guruId: string;
  }): ServiceResult<JadwalPiket> {
    if (!input.tanggal) return { ok: false, error: 'Tanggal wajib dipilih.' };
    if (!TIME_PATTERN.test(input.jamMulai) || !TIME_PATTERN.test(input.jamSelesai)) {
      return { ok: false, error: 'Format jam mulai dan jam selesai harus HH:mm.' };
    }

    const startMin = toMinutes(input.jamMulai);
    const endMin = toMinutes(input.jamSelesai);
    if (startMin >= endMin) {
      return { ok: false, error: 'Jam selesai harus lebih besar dari jam mulai.' };
    }

    const db = readDatabase();
    const guru = db.users.find((u) => u.id === input.guruId);
    if (!guru) return { ok: false, error: 'Guru tidak ditemukan.' };

    const conflict = db.jadwalPiket.find((j) => {
      if (j.id === input.id) return false;
      if (j.tanggal !== input.tanggal) return false;
      const otherStart = toMinutes(j.jamMulai);
      const otherEnd = toMinutes(j.jamSelesai);
      return startMin < otherEnd && endMin > otherStart;
    });

    if (conflict) {
      return {
        ok: false,
        error: `Jadwal bertabrakan dengan ${conflict.guruNama} (${conflict.jamMulai}–${conflict.jamSelesai}).`,
      };
    }

    let saved: JadwalPiket | undefined;
    updateDatabase((prev) => {
      if (input.id) {
        return {
          ...prev,
          jadwalPiket: prev.jadwalPiket.map((j) => {
            if (j.id !== input.id) return j;
            saved = {
              ...j,
              tanggal: input.tanggal,
              jamMulai: input.jamMulai,
              jamSelesai: input.jamSelesai,
              guruId: guru.id,
              guruNama: guru.nama,
            };
            return saved;
          }),
        };
      }
      saved = {
        id: `jp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tanggal: input.tanggal,
        jamMulai: input.jamMulai,
        jamSelesai: input.jamSelesai,
        guruId: guru.id,
        guruNama: guru.nama,
      };
      return { ...prev, jadwalPiket: [...prev.jadwalPiket, saved] };
    });

    emitDataChange();
    return { ok: true, data: saved };
  },

  remove(id: string): ServiceResult {
    updateDatabase((db) => ({
      ...db,
      jadwalPiket: db.jadwalPiket.filter((j) => j.id !== id),
    }));
    emitDataChange();
    return { ok: true, data: true };
  },
};
