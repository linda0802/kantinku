import { getTodayIso } from '../lib/format';
import type { JadwalPiket } from '../types';
import { readDatabase } from './storage';

export function getCurrentHHmm(now = new Date()): string {
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function isShiftActive(jadwal: JadwalPiket, now = new Date()): boolean {
  const today = getTodayIso();
  if (jadwal.tanggal !== today) return false;
  const hhmm = getCurrentHHmm(now);
  return jadwal.jamMulai <= hhmm && hhmm < jadwal.jamSelesai;
}

export function getJadwalHariIni(tanggal = getTodayIso()): JadwalPiket[] {
  return readDatabase()
    .jadwalPiket.filter((j) => j.tanggal === tanggal)
    .sort((a, b) => a.jamMulai.localeCompare(b.jamMulai));
}

export function getGuruPiketAktif(now = new Date()): JadwalPiket | null {
  const list = getJadwalHariIni();
  const hhmm = getCurrentHHmm(now);
  return list.find((j) => j.jamMulai <= hhmm && hhmm < j.jamSelesai) ?? null;
}

export function getGuruPiketHariIni(): JadwalPiket[] {
  return getJadwalHariIni();
}
