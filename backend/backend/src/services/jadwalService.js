'use strict';

const crypto = require('crypto');
const AppError = require('../utils/AppError');
const {
  getIsoDayOfWeekJakarta,
  getNowTimeJakarta,
  isValidTimeString,
  timeToMinutes,
} = require('../utils/dateTime');
const { mapJadwalPiket } = require('../utils/mappers');
const jadwalRepository = require('../repositories/jadwalRepository');
const userRepository = require('../repositories/userRepository');

function validateScheduleFields({ hari, jamMulai, jamSelesai }) {
  const dayNum = Number.parseInt(hari, 10);
  if (Number.isNaN(dayNum) || dayNum < 1 || dayNum > 7) {
    throw AppError.badRequest('Hari harus berupa angka 1 (Senin) sampai 7 (Minggu)', 'INVALID_DAY');
  }
  if (!isValidTimeString(jamMulai) || !isValidTimeString(jamSelesai)) {
    throw AppError.badRequest('Format jamMulai dan jamSelesai harus HH:mm (24 jam)', 'INVALID_TIME_FORMAT');
  }
  if (timeToMinutes(jamMulai) >= timeToMinutes(jamSelesai)) {
    throw AppError.badRequest('jamMulai harus lebih kecil dari jamSelesai', 'INVALID_TIME_RANGE');
  }
  return { hari: dayNum, jamMulai, jamSelesai };
}

async function listJadwal(filters = {}) {
  const rows = await jadwalRepository.findAll({
    hari: filters.hari,
    userId: filters.userId,
    isActive: filters.isActive !== undefined && filters.isActive !== ''
      ? (filters.isActive === true || filters.isActive === 'true' || filters.isActive === '1')
      : undefined,
  });
  return rows.map(mapJadwalPiket);
}

async function getActiveNow() {
  const hari = getIsoDayOfWeekJakarta();
  const jam = getNowTimeJakarta();
  const rows = await jadwalRepository.findActiveAt(hari, jam);
  return {
    hari,
    jamSekarang: jam,
    petugas: rows.map(mapJadwalPiket),
  };
}

async function createJadwal(payload) {
  const userId = String(payload.userId || '').trim();
  if (!userId) {
    throw AppError.badRequest('userId wajib diisi', 'VALIDATION_ERROR');
  }

  const user = await userRepository.findById(userId);
  if (!user) {
    throw AppError.notFound('Guru/user tidak ditemukan', 'USER_NOT_FOUND');
  }

  const { hari, jamMulai, jamSelesai } = validateScheduleFields(payload);
  const isActive = payload.isActive === undefined ? true : Boolean(payload.isActive);

  if (isActive) {
    const conflicts = await jadwalRepository.findOverlapping({ hari, jamMulai, jamSelesai });
    if (conflicts.length > 0) {
      throw AppError.conflict(
        `Jadwal bertabrakan dengan jadwal yang sudah ada (${conflicts[0].jam_mulai} - ${conflicts[0].jam_selesai})`,
        'SCHEDULE_OVERLAP',
        { conflictId: conflicts[0].id }
      );
    }
  }

  const created = await jadwalRepository.create({
    id: `jdw-${crypto.randomUUID().slice(0, 8)}`,
    userId,
    hari,
    jamMulai,
    jamSelesai,
    catatan: payload.catatan ? String(payload.catatan).trim() : null,
    isActive,
  });

  return mapJadwalPiket(created);
}

async function updateJadwal(id, payload) {
  const existing = await jadwalRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Jadwal piket tidak ditemukan', 'SCHEDULE_NOT_FOUND');
  }

  const nextUserId = payload.userId !== undefined ? String(payload.userId).trim() : existing.user_id;
  if (payload.userId !== undefined) {
    const user = await userRepository.findById(nextUserId);
    if (!user) {
      throw AppError.notFound('Guru/user tidak ditemukan', 'USER_NOT_FOUND');
    }
  }

  const validated = validateScheduleFields({
    hari: payload.hari !== undefined ? payload.hari : existing.hari,
    jamMulai: payload.jamMulai !== undefined ? payload.jamMulai : existing.jam_mulai,
    jamSelesai: payload.jamSelesai !== undefined ? payload.jamSelesai : existing.jam_selesai,
  });

  const nextActive = payload.isActive !== undefined ? Boolean(payload.isActive) : Boolean(existing.is_active);
  if (nextActive) {
    const conflicts = await jadwalRepository.findOverlapping({
      hari: validated.hari,
      jamMulai: validated.jamMulai,
      jamSelesai: validated.jamSelesai,
      excludeId: id,
    });
    if (conflicts.length > 0) {
      throw AppError.conflict(
        `Jadwal bertabrakan dengan jadwal yang sudah ada (${conflicts[0].jam_mulai} - ${conflicts[0].jam_selesai})`,
        'SCHEDULE_OVERLAP',
        { conflictId: conflicts[0].id }
      );
    }
  }

  const updated = await jadwalRepository.update(id, {
    userId: nextUserId,
    hari: validated.hari,
    jamMulai: validated.jamMulai,
    jamSelesai: validated.jamSelesai,
    catatan: payload.catatan !== undefined ? (String(payload.catatan).trim() || null) : existing.catatan,
    isActive: nextActive,
  });

  return mapJadwalPiket(updated);
}

async function deleteJadwal(id) {
  const existing = await jadwalRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Jadwal piket tidak ditemukan', 'SCHEDULE_NOT_FOUND');
  }
  await jadwalRepository.remove(id);
  return { deleted: true, id };
}

module.exports = {
  listJadwal,
  getActiveNow,
  createJadwal,
  updateJadwal,
  deleteJadwal,
};
