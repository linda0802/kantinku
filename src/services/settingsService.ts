import { hashPassword } from '../lib/hash';
import type { AppConfig, PermissionId, PublicUser, User } from '../types';
import { emitDataChange } from './dataEvents';
import type { ServiceResult } from './stokService';
import { readDatabase, updateDatabase } from './storage';

function toPublic(u: User): PublicUser {
  const { passwordHash: _pw, ...rest } = u;
  return rest;
}

export const settingsService = {
  getConfig(): AppConfig {
    return readDatabase().config;
  },

  updateConfig(patch: Partial<AppConfig>): AppConfig {
    let saved!: AppConfig;
    updateDatabase((db) => {
      saved = { ...db.config, ...patch };
      return { ...db, config: saved };
    });
    emitDataChange();
    return saved;
  },

  getUsers(): PublicUser[] {
    return readDatabase().users.map(toPublic);
  },

  createGuruPiket(input: {
    nama: string;
    username: string;
    password: string;
    permissions: PermissionId[];
  }): ServiceResult<PublicUser> {
    const nama = input.nama.trim();
    const username = input.username.trim().toLowerCase();
    if (nama.length < 2) return { ok: false, error: 'Nama minimal 2 karakter.' };
    if (username.length < 3 || /\s/.test(username)) {
      return { ok: false, error: 'Username minimal 3 karakter tanpa spasi.' };
    }
    if (input.password.length < 6) {
      return { ok: false, error: 'Password minimal 6 karakter.' };
    }
    if (readDatabase().users.some((u) => u.username.toLowerCase() === username)) {
      return { ok: false, error: 'Username sudah digunakan.' };
    }

    const user: User = {
      id: `u-piket-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      username,
      passwordHash: hashPassword(input.password),
      nama,
      role: 'GURU_PIKET',
      aktif: true,
      permissions: [...new Set(input.permissions)],
      createdAt: new Date().toISOString(),
    };

    updateDatabase((db) => ({ ...db, users: [...db.users, user] }));
    emitDataChange();
    return { ok: true, data: toPublic(user) };
  },

  updateGuruPiket(input: {
    id: string;
    nama: string;
    permissions: PermissionId[];
  }): ServiceResult<PublicUser> {
    const nama = input.nama.trim();
    if (nama.length < 2) return { ok: false, error: 'Nama minimal 2 karakter.' };

    let updated: User | undefined;
    updateDatabase((db) => ({
      ...db,
      users: db.users.map((u) => {
        if (u.id !== input.id || u.role !== 'GURU_PIKET') return u;
        updated = { ...u, nama, permissions: [...new Set(input.permissions)] };
        return updated;
      }),
      jadwalPiket: db.jadwalPiket.map((j) =>
        j.guruId === input.id ? { ...j, guruNama: nama } : j,
      ),
    }));
    emitDataChange();
    return updated ? { ok: true, data: toPublic(updated) } : { ok: false, error: 'Akun tidak ditemukan.' };
  },

  toggleAktifUser(id: string): ServiceResult {
    const target = readDatabase().users.find((u) => u.id === id);
    if (!target || target.role !== 'GURU_PIKET') {
      return { ok: false, error: 'Hanya akun Guru Piket yang dapat dinonaktifkan.' };
    }
    updateDatabase((db) => ({
      ...db,
      users: db.users.map((u) => (u.id === id ? { ...u, aktif: !u.aktif } : u)),
    }));
    emitDataChange();
    return { ok: true, data: true };
  },

  resetPassword(id: string, newPassword: string): ServiceResult {
    if (newPassword.length < 6) {
      return { ok: false, error: 'Password baru minimal 6 karakter.' };
    }
    updateDatabase((db) => ({
      ...db,
      users: db.users.map((u) =>
        u.id === id && u.role === 'GURU_PIKET'
          ? { ...u, passwordHash: hashPassword(newPassword) }
          : u,
      ),
    }));
    emitDataChange();
    return { ok: true, data: true };
  },
};
