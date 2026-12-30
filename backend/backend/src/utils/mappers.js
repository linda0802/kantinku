'use strict';

const { HARI_LABELS } = require('./dateTime');

const toNumber = (val, fallback = 0) => {
  if (val === null || val === undefined) return fallback;
  const num = Number(val);
  return Number.isNaN(num) ? fallback : num;
};

const toBool = (val) => val === true || val === 1 || val === '1';

const parseJsonArray = (val) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }
  return [];
};

const parseJsonObject = (val) => {
  if (!val) return null;
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch (_) {
      return null;
    }
  }
  return null;
};

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    nama: row.nama,
    nip: row.nip || null,
    role: row.role,
    permissions: parseJsonArray(row.permissions),
    isActive: toBool(row.is_active),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapConfig(row) {
  if (!row) return null;
  return {
    id: row.id,
    namaSekolah: row.nama_sekolah,
    namaUnit: row.nama_unit,
    alamat: row.alamat || '',
    namaKantin: row.nama_kantin,
    namaPj: row.nama_pj || '',
    nipPj: row.nip_pj || '',
    qrisMerchant: row.qris_merchant || '',
    qrisInfo: row.qris_info || '',
    persenTitipanDefault: toNumber(row.persen_titipan_default, 20),
    batasStokMenipis: toNumber(row.batas_stok_menipis, 5),
    footerStruk: row.footer_struk || '',
    updatedBy: row.updated_by || null,
    updatedAt: row.updated_at || null,
  };
}

function mapProdukKantin(row) {
  if (!row) return null;
  return {
    id: row.id,
    kode: row.kode,
    nama: row.nama,
    kategori: row.kategori,
    satuan: row.satuan,
    hargaBeli: toNumber(row.harga_beli),
    hargaJual: toNumber(row.harga_jual),
    stok: toNumber(row.stok),
    stokMinimum: toNumber(row.stok_minimum),
    isActive: toBool(row.is_active),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapProdukTitipan(row) {
  if (!row) return null;
  return {
    id: row.id,
    kode: row.kode,
    nama: row.nama,
    penitip: row.penitip,
    noHpPenitip: row.no_hp_penitip || null,
    kategori: row.kategori,
    satuan: row.satuan,
    hargaJual: toNumber(row.harga_jual),
    bagianKantin: toNumber(row.bagian_kantin),
    bagianPenitip: toNumber(row.bagian_penitip),
    stokAwal: toNumber(row.stok_awal),
    stok: toNumber(row.stok),
    terjual: toNumber(row.terjual),
    kembali: toNumber(row.kembali),
    stokMinimum: toNumber(row.stok_minimum),
    isActive: toBool(row.is_active),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapTitipanMutasi(row) {
  if (!row) return null;
  return {
    id: row.id,
    produkTitipanId: row.produk_titipan_id,
    namaProduk: row.nama_produk || null,
    penitip: row.penitip || null,
    tanggal: row.tanggal,
    jenis: row.jenis,
    jumlah: toNumber(row.jumlah),
    stokSebelum: toNumber(row.stok_sebelum),
    stokSesudah: toNumber(row.stok_sesudah),
    catatan: row.catatan || null,
    createdBy: row.created_by,
    createdByNama: row.created_by_nama || null,
    createdAt: row.created_at || null,
  };
}

function mapTransaksiItem(row) {
  if (!row) return null;
  return {
    id: row.id,
    transaksiId: row.transaksi_id,
    sumber: row.sumber,
    produkId: row.produk_id,
    namaProduk: row.nama_produk,
    penitip: row.penitip || null,
    satuan: row.satuan,
    qty: toNumber(row.qty),
    hargaBeli: toNumber(row.harga_beli),
    hargaJual: toNumber(row.harga_jual),
    bagianKantin: toNumber(row.bagian_kantin),
    bagianPenitip: toNumber(row.bagian_penitip),
    subtotal: toNumber(row.subtotal),
  };
}

function mapTransaksi(row, items = undefined) {
  if (!row) return null;
  const mapped = {
    id: row.id,
    nomorTransaksi: row.nomor_transaksi,
    tanggal: row.tanggal,
    waktu: row.waktu,
    metodeBayar: row.metode_bayar,
    totalKantin: toNumber(row.total_kantin),
    totalTitipan: toNumber(row.total_titipan),
    totalBagianKantinTitipan: toNumber(row.total_bagian_kantin_titipan),
    totalBagianPenitip: toNumber(row.total_bagian_penitip),
    grandTotal: toNumber(row.grand_total),
    uangDiterima: toNumber(row.uang_diterima),
    kembalian: toNumber(row.kembalian),
    status: row.status,
    alasanBatal: row.alasan_batal || null,
    cancelledBy: row.cancelled_by || null,
    cancelledAt: row.cancelled_at || null,
    catatan: row.catatan || null,
    kasirId: row.kasir_id,
    kasirNama: row.kasir_nama,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
  if (items !== undefined) {
    mapped.items = items;
  }
  return mapped;
}

function mapKasMutasi(row) {
  if (!row) return null;
  return {
    id: row.id,
    tanggal: row.tanggal,
    waktu: row.waktu,
    jenis: row.jenis,
    arah: row.arah,
    sumber: row.sumber,
    referensiId: row.referensi_id || null,
    nominal: toNumber(row.nominal),
    keterangan: row.keterangan,
    createdBy: row.created_by,
    createdByNama: row.created_by_nama || null,
    createdAt: row.created_at || null,
  };
}

function mapTutupKas(row) {
  if (!row) return null;
  return {
    id: row.id,
    tanggal: row.tanggal,
    saldoAwal: toNumber(row.saldo_awal),
    penjualanCash: toNumber(row.penjualan_cash),
    penjualanQr: toNumber(row.penjualan_qr),
    totalPenjualan: toNumber(row.total_penjualan),
    kasMasukManual: toNumber(row.kas_masuk_manual),
    kasKeluarTotal: toNumber(row.kas_keluar_total),
    totalTransaksi: toNumber(row.total_transaksi),
    totalBatal: toNumber(row.total_batal),
    totalBagianPenitip: toNumber(row.total_bagian_penitip),
    saldoSistem: toNumber(row.saldo_sistem),
    uangFisik: toNumber(row.uang_fisik),
    selisih: toNumber(row.selisih),
    catatan: row.catatan || null,
    status: row.status,
    isLocked: toBool(row.is_locked),
    closedBy: row.closed_by,
    closedByNama: row.closed_by_nama || null,
    closedAt: row.closed_at || null,
    reviewedBy: row.reviewed_by || null,
    reviewedByNama: row.reviewed_by_nama || null,
    reviewedAt: row.reviewed_at || null,
    reviewCatatan: row.review_catatan || null,
    reopenCount: toNumber(row.reopen_count),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function mapSessionLockLog(row) {
  if (!row) return null;
  return {
    id: row.id,
    tanggal: row.tanggal,
    aksi: row.aksi,
    alasan: row.alasan || null,
    metadata: parseJsonObject(row.metadata),
    actorId: row.actor_id,
    actorNama: row.actor_nama,
    actorRole: row.actor_role,
    createdAt: row.created_at || null,
  };
}

function mapJadwalPiket(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    namaGuru: row.nama_guru || null,
    username: row.username || null,
    role: row.role || null,
    hari: toNumber(row.hari),
    hariLabel: HARI_LABELS[toNumber(row.hari)] || '',
    jamMulai: row.jam_mulai,
    jamSelesai: row.jam_selesai,
    catatan: row.catatan || null,
    isActive: toBool(row.is_active),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

module.exports = {
  toNumber,
  toBool,
  mapUser,
  mapConfig,
  mapProdukKantin,
  mapProdukTitipan,
  mapTitipanMutasi,
  mapTransaksiItem,
  mapTransaksi,
  mapKasMutasi,
  mapTutupKas,
  mapSessionLockLog,
  mapJadwalPiket,
};
