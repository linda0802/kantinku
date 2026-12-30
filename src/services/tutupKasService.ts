import { getLocalDateKey, getNowLocalIso, getTodayIso } from '../lib/format';
import type { CashSessionLock, CashSessionLog, PublicUser, TutupKas } from '../types';
import { emitDataChange } from './dataEvents';
import type { ServiceResult } from './stokService';
import { readDatabase, updateDatabase } from './storage';

export interface RingkasanTutupKas {
  tanggal: string;
  saldoAwal: number;
  kasMasukManual: number;
  penjualanCash: number;
  penjualanQr: number;
  pengeluaran: number;
  pengambilan: number;
  uangSeharusnya: number;
  saldoKasTotal: number;
}

export const LOCKED_MSG =
  'Sesi kas hari ini sudah dikunci setelah tutup kas. Hubungi Guru Penanggung Jawab untuk membuka kembali sesi.';

export const tutupKasService = {
  getAll(): TutupKas[] {
    return readDatabase().tutupKas;
  },

  getLogs(tanggal?: string): CashSessionLog[] {
    const logs = readDatabase().cashSessionLogs;
    return tanggal ? logs.filter((l) => l.tanggal === tanggal) : logs;
  },

  getLock(tanggal = getTodayIso()): CashSessionLock | null {
    const lock = readDatabase().cashSessionLocks[tanggal];
    return lock?.locked ? lock : null;
  },

  isDateLocked(tanggal = getTodayIso()): boolean {
    return Boolean(tutupKasService.getLock(tanggal));
  },

  isWriteBlockedFor(user: PublicUser, tanggal = getTodayIso()): boolean {
    if (user.role === 'GURU_PJ') return false;
    return tutupKasService.isDateLocked(tanggal);
  },

  hitungRingkasan(tanggal = getTodayIso()): RingkasanTutupKas {
    const db = readDatabase();
    const trxHari = db.transaksi.filter(
      (t) => t.status === 'SELESAI' && getLocalDateKey(t.tanggal) === tanggal,
    );
    const kasHari = db.kasMutasi.filter((k) => getLocalDateKey(k.tanggal) === tanggal);

    const penjualanCash = trxHari
      .filter((t) => t.metode === 'CASH')
      .reduce((sum, t) => sum + t.total, 0);
    const penjualanQr = trxHari
      .filter((t) => t.metode === 'QR')
      .reduce((sum, t) => sum + t.total, 0);

    const saldoAwal = kasHari
      .filter((k) => k.jenis === 'SALDO_AWAL')
      .reduce((sum, k) => sum + k.jumlah, 0);
    const kasMasukManual = kasHari
      .filter((k) => k.jenis === 'KAS_MASUK' && k.sumber === 'MANUAL')
      .reduce((sum, k) => sum + k.jumlah, 0);
    const setoranKasIds = new Set(
      db.setoranTitipan.map((s) => s.kasMutasiId).filter((id): id is string => Boolean(id)),
    );
    const pengeluaran = kasHari
      .filter(
        (k) =>
          k.jenis === 'KAS_KELUAR' &&
          (k.sumber === 'MANUAL' || setoranKasIds.has(k.id)),
      )
      .reduce((sum, k) => sum + k.jumlah, 0);
    const pengambilan = kasHari
      .filter((k) => k.jenis === 'PENGAMBILAN')
      .reduce((sum, k) => sum + k.jumlah, 0);

    const uangSeharusnya = saldoAwal + penjualanCash + kasMasukManual - pengeluaran - pengambilan;
    const saldoKasTotal = db.kasMutasi.reduce(
      (saldo, m) =>
        m.jenis === 'SALDO_AWAL' || m.jenis === 'KAS_MASUK' ? saldo + m.jumlah : saldo - m.jumlah,
      0,
    );

    return {
      tanggal,
      saldoAwal,
      kasMasukManual,
      penjualanCash,
      penjualanQr,
      pengeluaran,
      pengambilan,
      uangSeharusnya,
      saldoKasTotal,
    };
  },

  simpan(input: {
    tanggal: string;
    uangTunaiSebenarnya: number;
    qrCocok: boolean;
    alasanSelisih?: string;
    user: PublicUser;
  }): ServiceResult<TutupKas> {
    if (tutupKasService.isWriteBlockedFor(input.user, input.tanggal)) {
      return { ok: false, error: LOCKED_MSG };
    }

    const summary = tutupKasService.hitungRingkasan(input.tanggal);
    const actual = Math.round(input.uangTunaiSebenarnya);
    if (actual < 0) return { ok: false, error: 'Uang tunai sebenarnya tidak boleh negatif.' };

    const selisih = actual - summary.uangSeharusnya;
    const isSelisih = selisih !== 0 || !input.qrCocok;
    const alasan = input.alasanSelisih?.trim() ?? '';

    if (isSelisih && alasan.length < 3) {
      return {
        ok: false,
        error: 'Terdapat selisih atau QR belum sesuai. Alasan wajib diisi.',
      };
    }

    const nowIso = getNowLocalIso();
    const recordId = `tk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const record: TutupKas = {
      id: recordId,
      tanggal: input.tanggal,
      saldoAwal: summary.saldoAwal,
      kasMasukManual: summary.kasMasukManual,
      penjualanCash: summary.penjualanCash,
      pengeluaran: summary.pengeluaran,
      pengambilan: summary.pengambilan,
      uangSeharusnya: summary.uangSeharusnya,
      uangTunaiSebenarnya: actual,
      selisih,
      penjualanQr: summary.penjualanQr,
      qrCocok: input.qrCocok,
      alasanSelisih: isSelisih ? alasan : undefined,
      status: isSelisih ? 'SELISIH' : 'SESUAI',
      guruId: input.user.id,
      guruNama: input.user.nama,
      dibuatPada: nowIso,
    };

    const lock: CashSessionLock = {
      tanggal: input.tanggal,
      locked: true,
      lockedAt: nowIso,
      lockedById: input.user.id,
      lockedByNama: input.user.nama,
      tutupKasId: recordId,
    };

    const log: CashSessionLog = {
      id: `csl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tanggal: input.tanggal,
      tipe: 'TUTUP_KAS',
      userId: input.user.id,
      userNama: input.user.nama,
      role: input.user.role,
      alasan: isSelisih ? alasan : 'Tutup kas sesuai',
      tutupKasId: recordId,
      createdAt: nowIso,
    };

    updateDatabase((db) => ({
      ...db,
      tutupKas: [record, ...db.tutupKas],
      cashSessionLocks: {
        ...db.cashSessionLocks,
        [input.tanggal]: lock,
      },
      cashSessionLogs: [log, ...db.cashSessionLogs],
    }));
    emitDataChange();
    return { ok: true, data: record };
  },

  bukaKembali(tanggal: string, alasan: string, user: PublicUser): ServiceResult {
    if (user.role !== 'GURU_PJ') {
      return { ok: false, error: 'Hanya Guru Penanggung Jawab yang dapat membuka kembali sesi kas.' };
    }
    const cleanReason = alasan.trim();
    if (cleanReason.length < 3) {
      return { ok: false, error: 'Alasan pembukaan kembali sesi wajib diisi (minimal 3 karakter).' };
    }

    const activeLock = tutupKasService.getLock(tanggal);
    if (!activeLock) {
      return { ok: false, error: 'Sesi kas pada tanggal tersebut tidak sedang terkunci.' };
    }

    const nowIso = new Date().toISOString();
    const log: CashSessionLog = {
      id: `csl-open-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tanggal,
      tipe: 'BUKA_KEMBALI',
      userId: user.id,
      userNama: user.nama,
      role: user.role,
      alasan: cleanReason,
      tutupKasId: activeLock.tutupKasId,
      createdAt: nowIso,
    };

    updateDatabase((db) => {
      const nextLocks = { ...db.cashSessionLocks };
      delete nextLocks[tanggal];
      return {
        ...db,
        cashSessionLocks: nextLocks,
        cashSessionLogs: [log, ...db.cashSessionLogs],
      };
    });
    emitDataChange();
    return { ok: true, data: true };
  },

  tandaiDiperiksa(id: string, reviewer: PublicUser, catatanReview?: string): ServiceResult {
    if (reviewer.role !== 'GURU_PJ') {
      return { ok: false, error: 'Hanya Guru Penanggung Jawab yang dapat memeriksa tutup kas.' };
    }
    updateDatabase((db) => ({
      ...db,
      tutupKas: db.tutupKas.map((tk) =>
        tk.id === id
          ? {
              ...tk,
              reviewedBy: reviewer.nama,
              reviewedAt: new Date().toISOString(),
              catatanReview: catatanReview?.trim() || undefined,
            }
          : tk,
      ),
    }));
    emitDataChange();
    return { ok: true, data: true };
  },
};
