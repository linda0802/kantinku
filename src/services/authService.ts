import { hashPassword } from '../lib/hash';
import type { PublicUser, User } from '../types';
import { emitDataChange } from './dataEvents';
import { getSessionUserId, readDatabase, setSessionUserId, updateDatabase } from './storage';

function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}

export interface AuthResult<T = PublicUser> {
  ok: boolean;
  data?: T;
  error?: string;
}

export const authService = {
  getCurrentUser(): PublicUser | null {
    const userId = getSessionUserId();
    if (!userId) return null;
    const db = readDatabase();
    const user = db.users.find((u) => u.id === userId && u.aktif);
    if (!user) {
      setSessionUserId(null);
      return null;
    }
    return toPublicUser(user);
  },

  login(username: string, password: string): AuthResult {
    const normalized = username.trim().toLowerCase();
    if (!normalized || !password) {
      return { ok: false, error: 'Username dan password wajib diisi.' };
    }

    const db = readDatabase();
    const user = db.users.find((u) => u.username.toLowerCase() === normalized);
    if (!user) {
      return { ok: false, error: 'Username atau password tidak sesuai.' };
    }
    if (!user.aktif) {
      return {
        ok: false,
        error: 'Akun ini sedang dinonaktifkan. Hubungi Guru Penanggung Jawab.',
      };
    }
    if (user.passwordHash !== hashPassword(password)) {
      return { ok: false, error: 'Username atau password tidak sesuai.' };
    }

    setSessionUserId(user.id);
    return { ok: true, data: toPublicUser(user) };
  },

  logout(): void {
    setSessionUserId(null);
  },

  updateOwnProfile(
    userId: string,
    payload: { nama: string; username?: string; fotoUrl?: string | null },
  ): AuthResult {
    const nama = payload.nama.trim();
    if (nama.length < 2) {
      return { ok: false, error: 'Nama minimal 2 karakter.' };
    }

    const db = readDatabase();
    const current = db.users.find((u) => u.id === userId);
    if (!current) {
      return { ok: false, error: 'Akun tidak ditemukan.' };
    }

    let nextUsername = current.username;
    if (typeof payload.username === 'string') {
      const candidate = payload.username.trim().toLowerCase();
      if (candidate !== current.username.toLowerCase()) {
        if (current.role !== 'GURU_PJ') {
          return { ok: false, error: 'Hanya Guru Penanggung Jawab yang dapat mengubah username.' };
        }
        if (!/^[a-z0-9._-]{3,}$/.test(candidate)) {
          return {
            ok: false,
            error: 'Username minimal 3 karakter (huruf, angka, titik, underscore, atau strip tanpa spasi).',
          };
        }
        const duplicate = db.users.some(
          (u) => u.id !== userId && u.username.toLowerCase() === candidate,
        );
        if (duplicate) {
          return { ok: false, error: 'Username sudah digunakan oleh akun lain.' };
        }
        nextUsername = candidate;
      }
    }

    let updatedUser: User | undefined;
    updateDatabase((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== userId) return u;
        updatedUser = {
          ...u,
          nama,
          username: nextUsername,
          fotoUrl: payload.fotoUrl === null ? undefined : (payload.fotoUrl ?? u.fotoUrl),
        };
        return updatedUser;
      }),
      jadwalPiket: prev.jadwalPiket.map((j) =>
        j.guruId === userId ? { ...j, guruNama: nama } : j,
      ),
    }));

    if (!updatedUser) {
      return { ok: false, error: 'Akun tidak ditemukan.' };
    }
    emitDataChange();
    return { ok: true, data: toPublicUser(updatedUser) };
  },

  changeOwnPassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): AuthResult<true> {
    if (!oldPassword || !newPassword) {
      return { ok: false, error: 'Password lama dan baru wajib diisi.' };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'Password baru minimal 6 karakter.' };
    }

    const db = readDatabase();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      return { ok: false, error: 'Akun tidak ditemukan.' };
    }
    if (user.passwordHash !== hashPassword(oldPassword)) {
      return { ok: false, error: 'Password lama tidak sesuai.' };
    }

    updateDatabase((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, passwordHash: hashPassword(newPassword) } : u,
      ),
    }));
    return { ok: true, data: true };
  },
};
