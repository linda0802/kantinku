import { hashPassword } from '../lib/hash';
import { getTodayIso } from '../lib/format';
import { ALL_PERMISSIONS, type AppDatabase } from '../types';
import { buildMenuKantin, buildMenuTitipan, CATALOG_SEED_VERSION } from './menuCatalog';

export function createSeedDatabase(): AppDatabase {
  const nowIso = new Date().toISOString();
  const today = getTodayIso();

  return {
    users: [
      {
        id: 'u-pj-1',
        username: 'siti.pj',
        passwordHash: hashPassword('kantin123'),
        nama: 'Bu Siti Rahmawati',
        role: 'GURU_PJ',
        aktif: true,
        permissions: [...ALL_PERMISSIONS],
        createdAt: nowIso,
      },
      {
        id: 'u-piket-1',
        username: 'budi.piket',
        passwordHash: hashPassword('piket123'),
        nama: 'Pak Budi Santoso',
        role: 'GURU_PIKET',
        aktif: true,
        permissions: ['dashboard', 'kasir', 'tutup_kas', 'stok'],
        createdAt: nowIso,
      },
      {
        id: 'u-piket-2',
        username: 'aminah.piket',
        passwordHash: hashPassword('piket123'),
        nama: 'Ibu Aminah',
        role: 'GURU_PIKET',
        aktif: true,
        permissions: ['kasir', 'tutup_kas'],
        createdAt: nowIso,
      },
    ],
    produkKantin: buildMenuKantin(nowIso),
    produkTitipan: buildMenuTitipan(nowIso),
    mutasiTitipan: [],
    setoranTitipan: [],
    transaksi: [],
    kasMutasi: [
      {
        id: 'km-init',
        tanggal: `${today}T07:00:00`,
        jenis: 'SALDO_AWAL',
        keterangan: 'Saldo awal kas kantin',
        jumlah: 100000,
        sumber: 'MANUAL',
        userId: 'u-pj-1',
      },
    ],
    tutupKas: [],
    cashSessionLocks: {},
    cashSessionLogs: [],
    jadwalPiket: [
      {
        id: 'jp-today-1',
        tanggal: today,
        jamMulai: '07:00',
        jamSelesai: '12:00',
        guruId: 'u-piket-1',
        guruNama: 'Pak Budi Santoso',
      },
      {
        id: 'jp-today-2',
        tanggal: today,
        jamMulai: '12:00',
        jamSelesai: '19:30',
        guruId: 'u-piket-2',
        guruNama: 'Ibu Aminah',
      },
    ],
    config: {
      cetakBukti: true,
      fotoProduk: true,
      defaultMinStok: 5,
      receiptCanteenName: 'Kantin Sehat',
      receiptSchoolName: 'SDN Kebon Pedes 1',
      receiptSchoolAddress: 'Kabupaten Bogor',
      receiptFooterText: 'Terima kasih atas pembeliannya.',
    },
    catalogSeedVersion: CATALOG_SEED_VERSION,
  };
}
