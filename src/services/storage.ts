import { buildMenuKantin, buildMenuTitipan, CATALOG_SEED_VERSION } from './menuCatalog';
import { createSeedDatabase } from './seed';
import type { AppConfig, AppDatabase } from '../types';

const DB_KEY = 'si-kantin-sdn-kp1:db:v1';
const SESSION_KEY = 'si-kantin-sdn-kp1:session:v1';

export const DEFAULT_CONFIG: AppConfig = {
  cetakBukti: true,
  fotoProduk: true,
  defaultMinStok: 5,
  receiptCanteenName: 'Kantin Sehat',
  receiptSchoolName: 'SDN Kebon Pedes 1',
  receiptSchoolAddress: 'Kabupaten Bogor',
  receiptFooterText: 'Terima kasih atas pembeliannya.',
};

function mergeCatalogItems(raw: AppDatabase): { db: AppDatabase; migrated: boolean } {
  if ((raw.catalogSeedVersion ?? 0) >= CATALOG_SEED_VERSION) {
    return { db: raw, migrated: false };
  }

  const nowIso = new Date().toISOString();
  const prevKantinByName = new Map(
    raw.produkKantin.map((p) => [p.nama.trim().toLowerCase(), p]),
  );
  const prevTitipanByName = new Map(
    raw.produkTitipan.map((p) => [p.nama.trim().toLowerCase(), p]),
  );

  const syncedKantin = buildMenuKantin(nowIso).map((item) => {
    const prev = prevKantinByName.get(item.nama.trim().toLowerCase());
    return prev
      ? {
          ...item,
          id: prev.id,
          stok: prev.stok,
          minStok: prev.minStok,
          fotoUrl: prev.fotoUrl,
        }
      : item;
  });

  const syncedTitipan = buildMenuTitipan(nowIso).map((item) => {
    const prev = prevTitipanByName.get(item.nama.trim().toLowerCase());
    return prev
      ? {
          ...item,
          id: prev.id,
          namaPemilik: prev.namaPemilik ?? item.namaPemilik,
          stok: prev.stok,
          minStok: prev.minStok,
          terjual: prev.terjual,
          dikembalikan: prev.dikembalikan,
          aktif: prev.aktif,
        }
      : item;
  });

  return {
    migrated: true,
    db: {
      ...raw,
      produkKantin: syncedKantin,
      produkTitipan: syncedTitipan,
      catalogSeedVersion: CATALOG_SEED_VERSION,
    },
  };
}

function normalizeDatabase(raw: Partial<AppDatabase>): { db: AppDatabase; migrated: boolean } {
  const seed = createSeedDatabase();
  const base: AppDatabase = {
    users: raw.users ?? seed.users,
    produkKantin: raw.produkKantin ?? seed.produkKantin,
    produkTitipan: raw.produkTitipan ?? seed.produkTitipan,
    mutasiTitipan: raw.mutasiTitipan ?? [],
    setoranTitipan: raw.setoranTitipan ?? [],
    transaksi: raw.transaksi ?? [],
    kasMutasi: raw.kasMutasi ?? seed.kasMutasi,
    tutupKas: raw.tutupKas ?? [],
    cashSessionLocks: raw.cashSessionLocks ?? {},
    cashSessionLogs: raw.cashSessionLogs ?? [],
    jadwalPiket: (raw.jadwalPiket ?? seed.jadwalPiket).map((j) => ({
      ...j,
      jamMulai: j.jamMulai || '07:00',
      jamSelesai: j.jamSelesai || '12:00',
    })),
    config: {
      ...DEFAULT_CONFIG,
      ...(raw.config ?? {}),
    },
    catalogSeedVersion: raw.catalogSeedVersion,
  };
  return mergeCatalogItems(base);
}

export function readDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      writeDatabase(seed);
      return seed;
    }
    const { db, migrated } = normalizeDatabase(JSON.parse(raw) as Partial<AppDatabase>);
    if (migrated) {
      writeDatabase(db);
    }
    return db;
  } catch {
    const seed = createSeedDatabase();
    writeDatabase(seed);
    return seed;
  }
}

export function writeDatabase(db: AppDatabase): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function updateDatabase(updater: (db: AppDatabase) => AppDatabase): AppDatabase {
  const next = updater(readDatabase());
  writeDatabase(next);
  return next;
}

export function getSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSessionUserId(userId: string | null): void {
  if (userId) {
    localStorage.setItem(SESSION_KEY, userId);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}
