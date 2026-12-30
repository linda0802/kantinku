'use strict';

const crypto = require('crypto');
const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const { getTodayJakarta, isValidDateString } = require('../utils/dateTime');
const { mapProdukKantin, mapProdukTitipan, mapTitipanMutasi } = require('../utils/mappers');
const { assertSessionUnlockedForUser } = require('../middleware/sessionLockMiddleware');
const produkKantinRepository = require('../repositories/produkKantinRepository');
const produkTitipanRepository = require('../repositories/produkTitipanRepository');

function parseOptionalBool(val) {
  if (val === undefined || val === null || val === '') return undefined;
  if (val === true || val === 'true' || val === '1' || val === 1) return true;
  if (val === false || val === 'false' || val === '0' || val === 0) return false;
  return undefined;
}

function validateTitipanSplit(hargaJual, bagianKantin, bagianPenitip) {
  const hj = Number(hargaJual);
  const bk = Number(bagianKantin);
  const bp = Number(bagianPenitip);
  if ([hj, bk, bp].some((n) => Number.isNaN(n)) || hj <= 0 || bk < 0 || bp < 0) {
    throw AppError.badRequest(
      'hargaJual harus > 0, bagianKantin dan bagianPenitip harus >= 0',
      'INVALID_TITIPAN_SPLIT'
    );
  }
  if (Math.abs((bk + bp) - hj) > 0.01) {
    throw AppError.badRequest(
      'Total bagianKantin + bagianPenitip harus sama dengan hargaJual',
      'INVALID_TITIPAN_SPLIT',
      { hargaJual: hj, bagianKantin: bk, bagianPenitip: bp }
    );
  }
  return { hargaJual: hj, bagianKantin: bk, bagianPenitip: bp };
}

// ======================= PRODUK KANTIN =======================

async function listProdukKantin(filters = {}) {
  const rows = await produkKantinRepository.findAll({
    search: filters.search ? String(filters.search).trim() : undefined,
    kategori: filters.kategori ? String(filters.kategori).trim() : undefined,
    isActive: parseOptionalBool(filters.isActive),
    lowStockOnly: parseOptionalBool(filters.lowStockOnly),
  });
  return rows.map(mapProdukKantin);
}

async function createProdukKantin(payload, actor) {
  await assertSessionUnlockedForUser(actor, getTodayJakarta());

  const kode = String(payload.kode || '').trim().toUpperCase();
  const nama = String(payload.nama || '').trim();
  const hargaBeli = Number(payload.hargaBeli ?? 0);
  const hargaJual = Number(payload.hargaJual);
  const stok = Number.parseInt(payload.stok ?? 0, 10);
  const stokMinimum = Number.parseInt(payload.stokMinimum ?? 5, 10);

  if (!kode || !nama) {
    throw AppError.badRequest('Kode dan nama produk wajib diisi', 'VALIDATION_ERROR');
  }
  if (Number.isNaN(hargaJual) || hargaJual <= 0 || Number.isNaN(hargaBeli) || hargaBeli < 0) {
    throw AppError.badRequest('Harga beli harus >= 0 dan harga jual harus > 0', 'VALIDATION_ERROR');
  }
  if (Number.isNaN(stok) || stok < 0 || Number.isNaN(stokMinimum) || stokMinimum < 0) {
    throw AppError.badRequest('Stok dan stok minimum harus bilangan bulat >= 0', 'VALIDATION_ERROR');
  }

  const existing = await produkKantinRepository.findByKode(kode);
  if (existing) {
    throw AppError.conflict(`Kode produk "${kode}" sudah digunakan`, 'DUPLICATE_KODE');
  }

  const created = await produkKantinRepository.create({
    id: `pk-${crypto.randomUUID().slice(0, 8)}`,
    kode,
    nama,
    kategori: String(payload.kategori || 'Makanan').trim(),
    satuan: String(payload.satuan || 'pcs').trim(),
    hargaBeli,
    hargaJual,
    stok,
    stokMinimum,
    isActive: payload.isActive === undefined ? true : Boolean(payload.isActive),
  });
  return mapProdukKantin(created);
}

async function updateProdukKantin(id, payload, actor) {
  await assertSessionUnlockedForUser(actor, getTodayJakarta());

  const existing = await produkKantinRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Produk kantin tidak ditemukan', 'PRODUCT_NOT_FOUND');
  }

  const updates = {};
  if (payload.kode !== undefined) {
    const cleanKode = String(payload.kode).trim().toUpperCase();
    if (!cleanKode) throw AppError.badRequest('Kode tidak boleh kosong', 'VALIDATION_ERROR');
    if (cleanKode !== existing.kode) {
      const dup = await produkKantinRepository.findByKode(cleanKode);
      if (dup) throw AppError.conflict(`Kode produk "${cleanKode}" sudah digunakan`, 'DUPLICATE_KODE');
    }
    updates.kode = cleanKode;
  }
  if (payload.nama !== undefined) updates.nama = String(payload.nama).trim();
  if (payload.kategori !== undefined) updates.kategori = String(payload.kategori).trim();
  if (payload.satuan !== undefined) updates.satuan = String(payload.satuan).trim();
  if (payload.hargaBeli !== undefined) {
    const hb = Number(payload.hargaBeli);
    if (Number.isNaN(hb) || hb < 0) throw AppError.badRequest('hargaBeli harus >= 0', 'VALIDATION_ERROR');
    updates.hargaBeli = hb;
  }
  if (payload.hargaJual !== undefined) {
    const hj = Number(payload.hargaJual);
    if (Number.isNaN(hj) || hj <= 0) throw AppError.badRequest('hargaJual harus > 0', 'VALIDATION_ERROR');
    updates.hargaJual = hj;
  }
  if (payload.stok !== undefined) {
    const s = Number.parseInt(payload.stok, 10);
    if (Number.isNaN(s) || s < 0) throw AppError.badRequest('stok harus >= 0', 'VALIDATION_ERROR');
    updates.stok = s;
  }
  if (payload.stokMinimum !== undefined) {
    const sm = Number.parseInt(payload.stokMinimum, 10);
    if (Number.isNaN(sm) || sm < 0) throw AppError.badRequest('stokMinimum harus >= 0', 'VALIDATION_ERROR');
    updates.stokMinimum = sm;
  }
  if (payload.isActive !== undefined) updates.isActive = Boolean(payload.isActive);

  const updated = await produkKantinRepository.update(id, updates);
  return mapProdukKantin(updated);
}

async function deleteProdukKantin(id, actor) {
  await assertSessionUnlockedForUser(actor, getTodayJakarta());
  const existing = await produkKantinRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Produk kantin tidak ditemukan', 'PRODUCT_NOT_FOUND');
  }
  await produkKantinRepository.remove(id);
  return { deleted: true, id };
}

async function adjustStokKantin(id, payload, actor) {
  await assertSessionUnlockedForUser(actor, getTodayJakarta());

  return withTransaction(async (conn) => {
    const row = await produkKantinRepository.findByIdForUpdate(id, conn);
    if (!row) {
      throw AppError.notFound('Produk kantin tidak ditemukan', 'PRODUCT_NOT_FOUND');
    }

    let nextStok;
    if (payload.stokBaru !== undefined) {
      nextStok = Number.parseInt(payload.stokBaru, 10);
    } else if (payload.delta !== undefined) {
      nextStok = Number(row.stok) + Number.parseInt(payload.delta, 10);
    } else {
      throw AppError.badRequest('Isi delta atau stokBaru untuk penyesuaian stok', 'VALIDATION_ERROR');
    }

    if (Number.isNaN(nextStok) || nextStok < 0) {
      throw AppError.badRequest('Stok hasil penyesuaian tidak boleh kurang dari 0', 'INSUFFICIENT_STOCK');
    }

    const updated = await produkKantinRepository.updateStok(id, nextStok, conn);
    return mapProdukKantin(updated);
  });
}

// ======================= PRODUK TITIPAN =======================

async function listProdukTitipan(filters = {}) {
  const rows = await produkTitipanRepository.findAll({
    search: filters.search ? String(filters.search).trim() : undefined,
    penitip: filters.penitip ? String(filters.penitip).trim() : undefined,
    isActive: parseOptionalBool(filters.isActive),
    lowStockOnly: parseOptionalBool(filters.lowStockOnly),
  });
  return rows.map(mapProdukTitipan);
}

async function createProdukTitipan(payload, actor) {
  await assertSessionUnlockedForUser(actor, getTodayJakarta());

  const kode = String(payload.kode || '').trim().toUpperCase();
  const nama = String(payload.nama || '').trim();
  const penitip = String(payload.penitip || '').trim();
  if (!kode || !nama || !penitip) {
    throw AppError.badRequest('Kode, nama produk, dan nama penitip wajib diisi', 'VALIDATION_ERROR');
  }

  const split = validateTitipanSplit(payload.hargaJual, payload.bagianKantin, payload.bagianPenitip);
  const stokAwal = Number.parseInt(payload.stokAwal ?? payload.stok ?? 0, 10);
  const stokMinimum = Number.parseInt(payload.stokMinimum ?? 5, 10);

  if (Number.isNaN(stokAwal) || stokAwal < 0 || Number.isNaN(stokMinimum) || stokMinimum < 0) {
    throw AppError.badRequest('Stok awal dan stok minimum harus >= 0', 'VALIDATION_ERROR');
  }

  const existing = await produkTitipanRepository.findByKode(kode);
  if (existing) {
    throw AppError.conflict(`Kode produk titipan "${kode}" sudah digunakan`, 'DUPLICATE_KODE');
  }

  const created = await produkTitipanRepository.create({
    id: `pt-${crypto.randomUUID().slice(0, 8)}`,
    kode,
    nama,
    penitip,
    noHpPenitip: payload.noHpPenitip ? String(payload.noHpPenitip).trim() : null,
    kategori: String(payload.kategori || 'Snack').trim(),
    satuan: String(payload.satuan || 'pcs').trim(),
    hargaJual: split.hargaJual,
    bagianKantin: split.bagianKantin,
    bagianPenitip: split.bagianPenitip,
    stokAwal,
    stok: stokAwal,
    stokMinimum,
    isActive: payload.isActive === undefined ? true : Boolean(payload.isActive),
  });
  return mapProdukTitipan(created);
}

async function updateProdukTitipan(id, payload, actor) {
  await assertSessionUnlockedForUser(actor, getTodayJakarta());

  const existing = await produkTitipanRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Produk titipan tidak ditemukan', 'PRODUCT_NOT_FOUND');
  }

  const updates = {};
  if (payload.kode !== undefined) {
    const cleanKode = String(payload.kode).trim().toUpperCase();
    if (!cleanKode) throw AppError.badRequest('Kode tidak boleh kosong', 'VALIDATION_ERROR');
    if (cleanKode !== existing.kode) {
      const dup = await produkTitipanRepository.findByKode(cleanKode);
      if (dup) throw AppError.conflict(`Kode produk "${cleanKode}" sudah digunakan`, 'DUPLICATE_KODE');
    }
    updates.kode = cleanKode;
  }
  if (payload.nama !== undefined) updates.nama = String(payload.nama).trim();
  if (payload.penitip !== undefined) updates.penitip = String(payload.penitip).trim();
  if (payload.noHpPenitip !== undefined) updates.noHpPenitip = payload.noHpPenitip ? String(payload.noHpPenitip).trim() : null;
  if (payload.kategori !== undefined) updates.kategori = String(payload.kategori).trim();
  if (payload.satuan !== undefined) updates.satuan = String(payload.satuan).trim();
  if (payload.stokMinimum !== undefined) {
    const sm = Number.parseInt(payload.stokMinimum, 10);
    if (Number.isNaN(sm) || sm < 0) throw AppError.badRequest('stokMinimum harus >= 0', 'VALIDATION_ERROR');
    updates.stokMinimum = sm;
  }

  const hasSplitField =
    payload.hargaJual !== undefined ||
    payload.bagianKantin !== undefined ||
    payload.bagianPenitip !== undefined;

  if (hasSplitField) {
    const split = validateTitipanSplit(
      payload.hargaJual !== undefined ? payload.hargaJual : existing.harga_jual,
      payload.bagianKantin !== undefined ? payload.bagianKantin : existing.bagian_kantin,
      payload.bagianPenitip !== undefined ? payload.bagianPenitip : existing.bagian_penitip
    );
    updates.hargaJual = split.hargaJual;
    updates.bagianKantin = split.bagianKantin;
    updates.bagianPenitip = split.bagianPenitip;
  }

  if (payload.isActive !== undefined) updates.isActive = Boolean(payload.isActive);

  const updated = await produkTitipanRepository.update(id, updates);
  return mapProdukTitipan(updated);
}

async function toggleActiveTitipan(id, payload, actor) {
  await assertSessionUnlockedForUser(actor, getTodayJakarta());
  const existing = await produkTitipanRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Produk titipan tidak ditemukan', 'PRODUCT_NOT_FOUND');
  }
  const nextActive = payload && payload.isActive !== undefined
    ? Boolean(payload.isActive)
    : !existing.is_active;
  const updated = await produkTitipanRepository.toggleActive(id, nextActive);
  return mapProdukTitipan(updated);
}

async function listMutasiTitipan(filters = {}) {
  const rows = await produkTitipanRepository.findMutasi({
    produkTitipanId: filters.produkTitipanId || undefined,
    tanggal: isValidDateString(filters.tanggal) ? filters.tanggal : undefined,
    startDate: isValidDateString(filters.startDate) ? filters.startDate : undefined,
    endDate: isValidDateString(filters.endDate) ? filters.endDate : undefined,
    jenis: filters.jenis || undefined,
  });
  return rows.map(mapTitipanMutasi);
}

async function createMutasiTitipan(produkTitipanId, payload, actor) {
  const jenis = String(payload.jenis || '').trim().toUpperCase();
  const jumlah = Number.parseInt(payload.jumlah, 10);
  const tanggal = isValidDateString(payload.tanggal) ? payload.tanggal : getTodayJakarta();

  if (!['MASUK', 'KEMBALI', 'KURANG'].includes(jenis)) {
    throw AppError.badRequest('Jenis mutasi harus MASUK, KEMBALI, atau KURANG', 'VALIDATION_ERROR');
  }
  if (Number.isNaN(jumlah) || jumlah <= 0) {
    throw AppError.badRequest('Jumlah mutasi harus bilangan bulat > 0', 'VALIDATION_ERROR');
  }

  await assertSessionUnlockedForUser(actor, tanggal);

  return withTransaction(async (conn) => {
    const product = await produkTitipanRepository.findByIdForUpdate(produkTitipanId, conn);
    if (!product) {
      throw AppError.notFound('Produk titipan tidak ditemukan', 'PRODUCT_NOT_FOUND');
    }

    const stokSebelum = Number(product.stok);
    let stokSesudah = stokSebelum;
    const productUpdates = {};

    if (jenis === 'MASUK') {
      stokSesudah = stokSebelum + jumlah;
      productUpdates.stok = stokSesudah;
      productUpdates.stokAwal = Number(product.stok_awal) + jumlah;
    } else if (jenis === 'KEMBALI') {
      if (jumlah > stokSebelum) {
        throw AppError.badRequest(
          `Stok tidak mencukupi untuk retur kembali (sisa: ${stokSebelum})`,
          'INSUFFICIENT_STOCK'
        );
      }
      stokSesudah = stokSebelum - jumlah;
      productUpdates.stok = stokSesudah;
      productUpdates.kembali = Number(product.kembali) + jumlah;
    } else if (jenis === 'KURANG') {
      if (jumlah > stokSebelum) {
        throw AppError.badRequest(
          `Stok tidak mencukupi untuk pengurangan (sisa: ${stokSebelum})`,
          'INSUFFICIENT_STOCK'
        );
      }
      stokSesudah = stokSebelum - jumlah;
      productUpdates.stok = stokSesudah;
    }

    const updatedProduct = await produkTitipanRepository.update(produkTitipanId, productUpdates, conn);
    const mutasiRow = await produkTitipanRepository.createMutasi(
      {
        id: `mt-${crypto.randomUUID().slice(0, 8)}`,
        produkTitipanId,
        tanggal,
        jenis,
        jumlah,
        stokSebelum,
        stokSesudah,
        catatan: payload.catatan ? String(payload.catatan).trim() : null,
        createdBy: actor.id,
      },
      conn
    );

    return {
      produk: mapProdukTitipan(updatedProduct),
      mutasi: mapTitipanMutasi(mutasiRow),
    };
  });
}

module.exports = {
  listProdukKantin,
  createProdukKantin,
  updateProdukKantin,
  deleteProdukKantin,
  adjustStokKantin,
  listProdukTitipan,
  createProdukTitipan,
  updateProdukTitipan,
  toggleActiveTitipan,
  listMutasiTitipan,
  createMutasiTitipan,
};
