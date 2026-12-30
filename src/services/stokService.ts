import { getNowLocalIso } from '../lib/format';
import type { MutasiTitipan, ProdukKantin, ProdukTitipan, PublicUser } from '../types';
import { emitDataChange } from './dataEvents';
import { readDatabase, updateDatabase } from './storage';
import { LOCKED_MSG, tutupKasService } from './tutupKasService';

export interface ServiceResult<T = true> {
  ok: boolean;
  data?: T;
  error?: string;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function checkLock(user?: PublicUser): string | null {
  if (user && tutupKasService.isWriteBlockedFor(user)) {
    return LOCKED_MSG;
  }
  return null;
}

export const stokService = {
  getProdukKantin(): ProdukKantin[] {
    return readDatabase().produkKantin;
  },

  getProdukTitipan(): ProdukTitipan[] {
    return readDatabase().produkTitipan;
  },

  getMutasiTitipan(produkId?: string): MutasiTitipan[] {
    const list = readDatabase().mutasiTitipan;
    return produkId ? list.filter((m) => m.produkId === produkId) : list;
  },

  getStokMenipisCount(): number {
    const db = readDatabase();
    const kantin = db.produkKantin.filter((p) => p.stok <= p.minStok).length;
    const titipan = db.produkTitipan.filter((p) => p.aktif && p.stok <= p.minStok).length;
    return kantin + titipan;
  },

  saveProdukKantin(
    input: {
      id?: string;
      nama: string;
      kategori: string;
      hargaJual: number;
      stok: number;
      minStok: number;
      fotoUrl?: string | null;
    },
    actor?: PublicUser,
  ): ServiceResult<ProdukKantin> {
    const lockErr = checkLock(actor);
    if (lockErr) return { ok: false, error: lockErr };
    const nama = input.nama.trim();
    const kategori = input.kategori.trim() || 'Umum';
    if (!nama) return { ok: false, error: 'Nama produk wajib diisi.' };
    if (input.hargaJual <= 0) return { ok: false, error: 'Harga jual harus lebih dari 0.' };
    if (input.stok < 0) return { ok: false, error: 'Stok tidak boleh negatif.' };
    if (input.minStok < 0) return { ok: false, error: 'Batas stok minimum tidak boleh negatif.' };

    const now = new Date().toISOString();
    let saved: ProdukKantin | undefined;
    updateDatabase((db) => {
      if (input.id) {
        return {
          ...db,
          produkKantin: db.produkKantin.map((p) => {
            if (p.id !== input.id) return p;
            saved = {
              ...p,
              nama,
              kategori,
              hargaJual: Math.round(input.hargaJual),
              stok: Math.round(input.stok),
              minStok: Math.round(input.minStok),
              fotoUrl: input.fotoUrl === null ? undefined : (input.fotoUrl ?? p.fotoUrl),
              updatedAt: now,
            };
            return saved;
          }),
        };
      }
      saved = {
        id: makeId('pk'),
        nama,
        kategori,
        hargaJual: Math.round(input.hargaJual),
        stok: Math.round(input.stok),
        minStok: Math.round(input.minStok),
        fotoUrl: input.fotoUrl ?? undefined,
        updatedAt: now,
      };
      return { ...db, produkKantin: [saved, ...db.produkKantin] };
    });

    emitDataChange();
    return saved ? { ok: true, data: saved } : { ok: false, error: 'Produk tidak ditemukan.' };
  },

  deleteProdukKantin(id: string, actor?: PublicUser): ServiceResult {
    const lockErr = checkLock(actor);
    if (lockErr) return { ok: false, error: lockErr };
    updateDatabase((db) => ({
      ...db,
      produkKantin: db.produkKantin.filter((p) => p.id !== id),
    }));
    emitDataChange();
    return { ok: true, data: true };
  },

  adjustStokKantin(id: string, delta: number, actor?: PublicUser): ServiceResult<ProdukKantin> {
    const lockErr = checkLock(actor);
    if (lockErr) return { ok: false, error: lockErr };
    if (delta === 0) return { ok: false, error: 'Jumlah perubahan stok harus diisi.' };
    const db = readDatabase();
    const target = db.produkKantin.find((p) => p.id === id);
    if (!target) return { ok: false, error: 'Produk tidak ditemukan.' };
    const nextStok = target.stok + Math.round(delta);
    if (nextStok < 0) return { ok: false, error: 'Stok tidak mencukupi untuk dikurangi.' };

    let saved: ProdukKantin | undefined;
    updateDatabase((prev) => ({
      ...prev,
      produkKantin: prev.produkKantin.map((p) => {
        if (p.id !== id) return p;
        saved = { ...p, stok: nextStok, updatedAt: new Date().toISOString() };
        return saved;
      }),
    }));
    emitDataChange();
    return { ok: true, data: saved };
  },

  saveProdukTitipan(
    input: {
      id?: string;
      nama: string;
      namaPemilik?: string;
      hargaJual: number;
      bagianPemilik: number;
      bagianKantin: number;
      stok: number;
      minStok: number;
    },
    actor?: PublicUser,
  ): ServiceResult<ProdukTitipan> {
    const lockErr = checkLock(actor);
    if (lockErr) return { ok: false, error: lockErr };
    const nama = input.nama.trim();
    if (!nama) return { ok: false, error: 'Nama produk titipan wajib diisi.' };
    const harga = Math.round(input.hargaJual);
    const pemilik = Math.round(input.bagianPemilik);
    const kantin = Math.round(input.bagianKantin);
    if (harga <= 0) return { ok: false, error: 'Harga jual harus lebih dari 0.' };
    if (pemilik < 0 || kantin < 0) {
      return { ok: false, error: 'Bagian pemilik dan kantin tidak boleh negatif.' };
    }
    if (pemilik + kantin !== harga) {
      return {
        ok: false,
        error: 'Bagian pemilik + bagian kantin harus sama dengan harga jual.',
      };
    }
    if (input.stok < 0) return { ok: false, error: 'Stok tidak boleh negatif.' };

    const now = new Date().toISOString();
    let saved: ProdukTitipan | undefined;
    updateDatabase((db) => {
      if (input.id) {
        return {
          ...db,
          produkTitipan: db.produkTitipan.map((p) => {
            if (p.id !== input.id) return p;
            saved = {
              ...p,
              nama,
              namaPemilik: input.namaPemilik?.trim() || undefined,
              hargaJual: harga,
              bagianPemilik: pemilik,
              bagianKantin: kantin,
              stok: Math.round(input.stok),
              minStok: Math.round(input.minStok),
              updatedAt: now,
            };
            return saved;
          }),
        };
      }
      saved = {
        id: makeId('pt'),
        nama,
        namaPemilik: input.namaPemilik?.trim() || undefined,
        hargaJual: harga,
        bagianPemilik: pemilik,
        bagianKantin: kantin,
        stok: Math.round(input.stok),
        minStok: Math.round(input.minStok),
        terjual: 0,
        dikembalikan: 0,
        aktif: true,
        updatedAt: now,
      };
      return { ...db, produkTitipan: [saved, ...db.produkTitipan] };
    });

    emitDataChange();
    return saved ? { ok: true, data: saved } : { ok: false, error: 'Produk tidak ditemukan.' };
  },

  toggleAktifTitipan(id: string, actor?: PublicUser): ServiceResult {
    const lockErr = checkLock(actor);
    if (lockErr) return { ok: false, error: lockErr };
    updateDatabase((db) => ({
      ...db,
      produkTitipan: db.produkTitipan.map((p) =>
        p.id === id ? { ...p, aktif: !p.aktif, updatedAt: new Date().toISOString() } : p,
      ),
    }));
    emitDataChange();
    return { ok: true, data: true };
  },

  mutateStokTitipan(
    input: {
      produkId: string;
      tipe: 'MASUK' | 'KURANG' | 'KEMBALI';
      qty: number;
      catatan?: string;
      userId: string;
    },
    actor?: PublicUser,
  ): ServiceResult<ProdukTitipan> {
    const lockErr = checkLock(actor);
    if (lockErr) return { ok: false, error: lockErr };
    const qty = Math.round(input.qty);
    if (qty <= 0) return { ok: false, error: 'Jumlah barang harus lebih dari 0.' };

    const db = readDatabase();
    const target = db.produkTitipan.find((p) => p.id === input.produkId);
    if (!target) return { ok: false, error: 'Produk titipan tidak ditemukan.' };

    if ((input.tipe === 'KURANG' || input.tipe === 'KEMBALI') && target.stok < qty) {
      return { ok: false, error: 'Jumlah melebihi sisa stok titipan saat ini.' };
    }

    const now = getNowLocalIso();
    const mutasi: MutasiTitipan = {
      id: makeId('mt'),
      produkId: input.produkId,
      tipe: input.tipe,
      qty,
      catatan: input.catatan?.trim() || undefined,
      tanggal: now,
      userId: input.userId,
    };

    let saved: ProdukTitipan | undefined;
    updateDatabase((prev) => ({
      ...prev,
      produkTitipan: prev.produkTitipan.map((p) => {
        if (p.id !== input.produkId) return p;
        const stok = input.tipe === 'MASUK' ? p.stok + qty : p.stok - qty;
        const dikembalikan = input.tipe === 'KEMBALI' ? p.dikembalikan + qty : p.dikembalikan;
        saved = { ...p, stok, dikembalikan, updatedAt: now };
        return saved;
      }),
      mutasiTitipan: [mutasi, ...prev.mutasiTitipan],
    }));

    emitDataChange();
    return { ok: true, data: saved };
  },
};
