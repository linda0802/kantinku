export type UserRole = 'GURU_PJ' | 'GURU_PIKET';

export type PermissionId =
  | 'dashboard'
  | 'stok'
  | 'kasir'
  | 'riwayat'
  | 'laporan'
  | 'kas'
  | 'tutup_kas'
  | 'jadwal';

export type RouteId = PermissionId | 'pengaturan' | 'profil';

export const ALL_PERMISSIONS: PermissionId[] = [
  'dashboard',
  'stok',
  'kasir',
  'riwayat',
  'laporan',
  'kas',
  'tutup_kas',
  'jadwal',
];

export const PERMISSION_LABELS: Record<PermissionId, string> = {
  dashboard: 'Dashboard',
  stok: 'Manajemen Stok',
  kasir: 'Kasir / Penjualan',
  riwayat: 'Riwayat Transaksi',
  laporan: 'Laporan Penjualan',
  kas: 'Pengelolaan Kas',
  tutup_kas: 'Tutup Kas',
  jadwal: 'Jadwal Guru Piket',
};

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  nama: string;
  role: UserRole;
  fotoUrl?: string;
  aktif: boolean;
  permissions: PermissionId[];
  createdAt: string;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface ProdukKantin {
  id: string;
  nama: string;
  kategori: string;
  hargaJual: number;
  stok: number;
  minStok: number;
  fotoUrl?: string;
  updatedAt: string;
}

export interface ProdukTitipan {
  id: string;
  nama: string;
  namaPemilik?: string;
  hargaJual: number;
  bagianPemilik: number;
  bagianKantin: number;
  stok: number;
  minStok: number;
  terjual: number;
  dikembalikan: number;
  aktif: boolean;
  updatedAt: string;
}

export interface MutasiTitipan {
  id: string;
  produkId: string;
  tipe: 'MASUK' | 'KURANG' | 'KEMBALI';
  qty: number;
  catatan?: string;
  tanggal: string;
  userId: string;
}

export interface SetoranTitipan {
  id: string;
  tanggal: string;
  namaPemilik: string;
  produkId?: string;
  produkNama?: string;
  jumlah: number;
  metode: MetodePembayaran;
  kasMutasiId?: string;
  dibayarOleh: string;
  catatan?: string;
  createdAt: string;
}

export type MetodePembayaran = 'CASH' | 'QR';
export type StatusTransaksi = 'SELESAI' | 'DIBATALKAN';

export interface TransaksiItem {
  produkId: string;
  tipe: 'KANTIN' | 'TITIPAN';
  nama: string;
  qty: number;
  hargaSatuan: number;
  subtotal: number;
  bagianPemilik?: number;
  bagianKantin?: number;
}

export interface Transaksi {
  id: string;
  nomor: string;
  tanggal: string;
  guruId: string;
  guruNama: string;
  items: TransaksiItem[];
  total: number;
  metode: MetodePembayaran;
  uangDiterima?: number;
  kembalian?: number;
  status: StatusTransaksi;
  alasanBatal?: string;
  batalOleh?: string;
}

export type JenisKas = 'SALDO_AWAL' | 'KAS_MASUK' | 'KAS_KELUAR' | 'PENGAMBILAN';

export interface KasMutasi {
  id: string;
  tanggal: string;
  jenis: JenisKas;
  keterangan: string;
  jumlah: number;
  sumber: 'MANUAL' | 'AUTO_TRX';
  transaksiId?: string;
  userId: string;
}

export interface TutupKas {
  id: string;
  tanggal: string;
  saldoAwal: number;
  kasMasukManual?: number;
  penjualanCash: number;
  pengeluaran: number;
  pengambilan: number;
  uangSeharusnya: number;
  uangTunaiSebenarnya: number;
  selisih: number;
  penjualanQr: number;
  qrCocok: boolean;
  alasanSelisih?: string;
  status: 'SESUAI' | 'SELISIH';
  guruId: string;
  guruNama?: string;
  dibuatPada?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  catatanReview?: string;
}

export interface CashSessionLock {
  tanggal: string;
  locked: boolean;
  lockedAt: string;
  lockedById: string;
  lockedByNama: string;
  tutupKasId: string;
}

export interface CashSessionLog {
  id: string;
  tanggal: string;
  tipe: 'TUTUP_KAS' | 'BUKA_KEMBALI';
  userId: string;
  userNama: string;
  role: UserRole;
  alasan?: string;
  tutupKasId?: string;
  createdAt: string;
}

export interface JadwalPiket {
  id: string;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
  guruId: string;
  guruNama: string;
}

export interface AppConfig {
  cetakBukti: boolean;
  fotoProduk: boolean;
  defaultMinStok: number;
  receiptCanteenName: string;
  receiptSchoolName: string;
  receiptSchoolAddress: string;
  receiptFooterText: string;
}

export interface AppDatabase {
  users: User[];
  produkKantin: ProdukKantin[];
  produkTitipan: ProdukTitipan[];
  mutasiTitipan: MutasiTitipan[];
  setoranTitipan: SetoranTitipan[];
  transaksi: Transaksi[];
  kasMutasi: KasMutasi[];
  tutupKas: TutupKas[];
  cashSessionLocks: Record<string, CashSessionLock>;
  cashSessionLogs: CashSessionLog[];
  jadwalPiket: JadwalPiket[];
  config: AppConfig;
  catalogSeedVersion?: number;
}
