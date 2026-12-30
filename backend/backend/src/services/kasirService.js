'use strict';

const crypto = require('crypto');
const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const {
  getTodayJakarta,
  getNowDateTimeSqlJakarta,
  formatCompactDate,
  isValidDateString,
} = require('../utils/dateTime');
const { mapTransaksi, mapTransaksiItem } = require('../utils/mappers');
const { assertSessionUnlockedForUser } = require('../middleware/sessionLockMiddleware');
const produkKantinRepository = require('../repositories/produkKantinRepository');
const produkTitipanRepository = require('../repositories/produkTitipanRepository');
const transaksiRepository = require('../repositories/transaksiRepository');
const kasRepository = require('../repositories/kasRepository');

async function checkout(payload, actor) {
  const rawItems = Array.isArray(payload.items) ? payload.items : [];
  const metodeBayar = String(payload.metodeBayar || '').trim().toUpperCase();
  const tanggal = isValidDateString(payload.tanggal) ? payload.tanggal : getTodayJakarta();
  const waktu = getNowDateTimeSqlJakarta();

  if (rawItems.length === 0) {
    throw AppError.badRequest('Keranjang belanja tidak boleh kosong', 'EMPTY_CART');
  }
  if (!['CASH', 'QR'].includes(metodeBayar)) {
    throw AppError.badRequest('Metode bayar harus CASH atau QR', 'INVALID_PAYMENT_METHOD');
  }

  // Normalisasi & gabungkan item duplikat (sumber + produkId)
  const mergedMap = new Map();
  for (const raw of rawItems) {
    const sumber = String(raw.sumber || '').trim().toUpperCase();
    const produkId = String(raw.produkId || '').trim();
    const qty = Number.parseInt(raw.qty, 10);

    if (!['KANTIN', 'TITIPAN'].includes(sumber) || !produkId) {
      throw AppError.badRequest('Setiap item wajib memiliki sumber (KANTIN/TITIPAN) dan produkId', 'INVALID_CART_ITEM');
    }
    if (Number.isNaN(qty) || qty <= 0) {
      throw AppError.badRequest('Jumlah (qty) setiap item harus bilangan bulat > 0', 'INVALID_QTY');
    }

    const key = `${sumber}:${produkId}`;
    if (mergedMap.has(key)) {
      mergedMap.get(key).qty += qty;
    } else {
      mergedMap.set(key, { sumber, produkId, qty });
    }
  }

  const normalizedItems = Array.from(mergedMap.values());

  return withTransaction(async (conn) => {
    await assertSessionUnlockedForUser(actor, tanggal, conn);

    const transaksiId = `trx-${crypto.randomUUID().slice(0, 12)}`;
    const prefix = `TRX-${formatCompactDate(tanggal)}-`;
    const seq = await transaksiRepository.getNextSequenceForDate(prefix, conn);
    const nomorTransaksi = `${prefix}${String(seq).padStart(4, '0')}`;

    let totalKantin = 0;
    let totalTitipan = 0;
    let totalBagianKantinTitipan = 0;
    let totalBagianPenitip = 0;
    const snapshotItems = [];

    for (const item of normalizedItems) {
      if (item.sumber === 'KANTIN') {
        const product = await produkKantinRepository.findByIdForUpdate(item.produkId, conn);
        if (!product) {
          throw AppError.notFound(`Produk kantin tidak ditemukan: ${item.produkId}`, 'PRODUCT_NOT_FOUND');
        }
        if (!product.is_active) {
          throw AppError.badRequest(`Produk kantin "${product.nama}" sedang nonaktif`, 'PRODUCT_INACTIVE');
        }
        if (Number(product.stok) < item.qty) {
          throw AppError.badRequest(
            `Stok "${product.nama}" tidak cukup (tersedia: ${product.stok}, diminta: ${item.qty})`,
            'INSUFFICIENT_STOCK',
            { produkId: item.produkId, nama: product.nama, tersedia: Number(product.stok), diminta: item.qty }
          );
        }

        const hargaBeli = Number(product.harga_beli);
        const hargaJual = Number(product.harga_jual);
        const subtotal = hargaJual * item.qty;

        await produkKantinRepository.updateStok(product.id, Number(product.stok) - item.qty, conn);
        totalKantin += subtotal;

        snapshotItems.push({
          id: `ti-${crypto.randomUUID().slice(0, 12)}`,
          transaksiId,
          sumber: 'KANTIN',
          produkId: product.id,
          namaProduk: product.nama,
          penitip: null,
          satuan: product.satuan,
          qty: item.qty,
          hargaBeli,
          hargaJual,
          bagianKantin: hargaJual,
          bagianPenitip: 0,
          subtotal,
        });
      } else {
        const product = await produkTitipanRepository.findByIdForUpdate(item.produkId, conn);
        if (!product) {
          throw AppError.notFound(`Produk titipan tidak ditemukan: ${item.produkId}`, 'PRODUCT_NOT_FOUND');
        }
        if (!product.is_active) {
          throw AppError.badRequest(`Produk titipan "${product.nama}" sedang nonaktif`, 'PRODUCT_INACTIVE');
        }
        if (Number(product.stok) < item.qty) {
          throw AppError.badRequest(
            `Stok titipan "${product.nama}" tidak cukup (tersedia: ${product.stok}, diminta: ${item.qty})`,
            'INSUFFICIENT_STOCK',
            { produkId: item.produkId, nama: product.nama, tersedia: Number(product.stok), diminta: item.qty }
          );
        }

        const hargaJual = Number(product.harga_jual);
        const bagianKantin = Number(product.bagian_kantin);
        const bagianPenitip = Number(product.bagian_penitip);
        const subtotal = hargaJual * item.qty;

        await produkTitipanRepository.update(
          product.id,
          {
            stok: Number(product.stok) - item.qty,
            terjual: Number(product.terjual) + item.qty,
          },
          conn
        );

        totalTitipan += subtotal;
        totalBagianKantinTitipan += bagianKantin * item.qty;
        totalBagianPenitip += bagianPenitip * item.qty;

        snapshotItems.push({
          id: `ti-${crypto.randomUUID().slice(0, 12)}`,
          transaksiId,
          sumber: 'TITIPAN',
          produkId: product.id,
          namaProduk: product.nama,
          penitip: product.penitip,
          satuan: product.satuan,
          qty: item.qty,
          hargaBeli: 0,
          hargaJual,
          bagianKantin,
          bagianPenitip,
          subtotal,
        });
      }
    }

    const grandTotal = totalKantin + totalTitipan;
    let uangDiterima = grandTotal;
    let kembalian = 0;

    if (metodeBayar === 'CASH') {
      uangDiterima = Number(payload.uangDiterima);
      if (Number.isNaN(uangDiterima) || uangDiterima < grandTotal) {
        throw AppError.badRequest(
          `Uang diterima kurang dari total belanja (total: ${grandTotal}, diterima: ${Number.isNaN(uangDiterima) ? 0 : uangDiterima})`,
          'INSUFFICIENT_PAYMENT',
          { grandTotal, uangDiterima: Number.isNaN(uangDiterima) ? 0 : uangDiterima }
        );
      }
      kembalian = uangDiterima - grandTotal;
    }

    await transaksiRepository.createTransaksi(
      {
        id: transaksiId,
        nomorTransaksi,
        tanggal,
        waktu,
        metodeBayar,
        totalKantin,
        totalTitipan,
        totalBagianKantinTitipan,
        totalBagianPenitip,
        grandTotal,
        uangDiterima,
        kembalian,
        status: 'SELESAI',
        catatan: payload.catatan ? String(payload.catatan).trim() : null,
        kasirId: actor.id,
        kasirNama: actor.nama,
      },
      conn
    );

    await transaksiRepository.createTransaksiItems(snapshotItems, conn);

    // Auto-insert kas_mutasi HANYA untuk pembayaran CASH
    if (metodeBayar === 'CASH') {
      await kasRepository.create(
        {
          id: `kas-${crypto.randomUUID().slice(0, 12)}`,
          tanggal,
          waktu,
          jenis: 'KAS_MASUK',
          arah: 'MASUK',
          sumber: 'TRANSAKSI',
          referensiId: transaksiId,
          nominal: grandTotal,
          keterangan: `Penjualan tunai ${nomorTransaksi}`,
          createdBy: actor.id,
        },
        conn
      );
    }

    const trxRow = await transaksiRepository.findById(transaksiId, conn);
    const itemRows = await transaksiRepository.findItemsByTransaksiId(transaksiId, conn);
    return mapTransaksi(trxRow, itemRows.map(mapTransaksiItem));
  });
}

module.exports = {
  checkout,
};
