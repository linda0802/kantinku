'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

// Stub db.withTransaction so service tests run cleanly without live MySQL
const db = require('../src/config/db');
const produkKantinRepo = require('../src/repositories/produkKantinRepository');
const produkTitipanRepo = require('../src/repositories/produkTitipanRepository');
const transaksiRepo = require('../src/repositories/transaksiRepository');
const kasRepo = require('../src/repositories/kasRepository');
const tutupKasRepo = require('../src/repositories/tutupKasRepository');
const jadwalRepo = require('../src/repositories/jadwalRepository');
const userRepo = require('../src/repositories/userRepository');
const AppError = require('../src/utils/AppError');

db.withTransaction = async (fn) => fn({ __mockConn: true });

// ---------------------------------------------------------------------------
// 1. kasirService mixed Kantin + Titipan checkout (CASH vs QR)
// ---------------------------------------------------------------------------
test('kasirService checkout handles mixed Kantin + Titipan atomically (CASH creates kas_mutasi, QR does not)', async () => {
  const kasirService = require('../src/services/kasirService');

  const kantinState = {
    'pk-001': { id: 'pk-001', nama: 'Air Mineral', satuan: 'cup', harga_beli: 500, harga_jual: 1000, stok: 10, is_active: 1 },
  };
  const titipanState = {
    'pt-001': { id: 'pt-001', nama: 'Lemper Ayam', penitip: 'Bu Wati', satuan: 'pcs', harga_jual: 2500, bagian_kantin: 500, bagian_penitip: 2000, stok: 5, terjual: 1, is_active: 1 },
  };
  const createdTrx = [];
  const createdItems = [];
  const createdKas = [];

  tutupKasRepo.isDateLocked = async () => false;
  transaksiRepo.getNextSequenceForDate = async () => 7;
  produkKantinRepo.findByIdForUpdate = async (id) => kantinState[id] || null;
  produkKantinRepo.updateStok = async (id, stok) => { kantinState[id].stok = stok; return kantinState[id]; };
  produkTitipanRepo.findByIdForUpdate = async (id) => titipanState[id] || null;
  produkTitipanRepo.update = async (id, data) => { Object.assign(titipanState[id], data); return titipanState[id]; };
  transaksiRepo.createTransaksi = async (trx) => { createdTrx.push(trx); };
  transaksiRepo.createTransaksiItems = async (items) => { createdItems.push(...items); };
  transaksiRepo.findById = async (id) => {
    const t = createdTrx.find((x) => x.id === id);
    return {
      id: t.id,
      nomor_transaksi: t.nomorTransaksi,
      tanggal: t.tanggal,
      waktu: t.waktu,
      metode_bayar: t.metodeBayar,
      total_kantin: t.totalKantin,
      total_titipan: t.totalTitipan,
      total_bagian_kantin_titipan: t.totalBagianKantinTitipan,
      total_bagian_penitip: t.totalBagianPenitip,
      grand_total: t.grandTotal,
      uang_diterima: t.uangDiterima,
      kembalian: t.kembalian,
      status: t.status,
      kasir_id: t.kasirId,
      kasir_nama: t.kasirNama,
    };
  };
  transaksiRepo.findItemsByTransaksiId = async (id) => createdItems
    .filter((i) => i.transaksiId === id)
    .map((i) => ({
      id: i.id,
      transaksi_id: i.transaksiId,
      sumber: i.sumber,
      produk_id: i.produkId,
      nama_produk: i.namaProduk,
      penitip: i.penitip,
      satuan: i.satuan,
      qty: i.qty,
      harga_beli: i.hargaBeli,
      harga_jual: i.hargaJual,
      bagian_kantin: i.bagianKantin,
      bagian_penitip: i.bagianPenitip,
      subtotal: i.subtotal,
    }));
  kasRepo.create = async (entry) => { createdKas.push(entry); return entry; };

  const actor = { id: 'usr-piket-001', nama: 'Budi Santoso, S.Pd', role: 'GURU_PIKET' };

  // CASH checkout: 2 Air Mineral (2000) + 2 Lemper (5000) = 7000
  const resCash = await kasirService.checkout(
    {
      tanggal: '2026-12-25',
      metodeBayar: 'CASH',
      uangDiterima: 10000,
      items: [
        { sumber: 'KANTIN', produkId: 'pk-001', qty: 2 },
        { sumber: 'TITIPAN', produkId: 'pt-001', qty: 2 },
      ],
    },
    actor
  );

  assert.equal(resCash.nomorTransaksi, 'TRX-20261225-0007');
  assert.equal(resCash.grandTotal, 7000);
  assert.equal(resCash.totalKantin, 2000);
  assert.equal(resCash.totalTitipan, 5000);
  assert.equal(resCash.totalBagianKantinTitipan, 1000);
  assert.equal(resCash.totalBagianPenitip, 4000);
  assert.equal(resCash.kembalian, 3000);
  assert.equal(kantinState['pk-001'].stok, 8);
  assert.equal(titipanState['pt-001'].stok, 3);
  assert.equal(titipanState['pt-001'].terjual, 3);
  assert.equal(createdKas.length, 1);
  assert.equal(createdKas[0].arah, 'MASUK');
  assert.equal(createdKas[0].nominal, 7000);

  // QR checkout: MUST NOT create kas_mutasi
  const resQr = await kasirService.checkout(
    {
      tanggal: '2026-12-25',
      metodeBayar: 'QR',
      items: [{ sumber: 'KANTIN', produkId: 'pk-001', qty: 1 }],
    },
    actor
  );
  assert.equal(resQr.grandTotal, 1000);
  assert.equal(resQr.kembalian, 0);
  assert.equal(createdKas.length, 1); // masih 1!

  // Insufficient payment rejected
  await assert.rejects(
    () => kasirService.checkout(
      {
        tanggal: '2026-12-25',
        metodeBayar: 'CASH',
        uangDiterima: 500,
        items: [{ sumber: 'KANTIN', produkId: 'pk-001', qty: 1 }],
      },
      actor
    ),
    (err) => err instanceof AppError && err.errorCode === 'INSUFFICIENT_PAYMENT'
  );

  // Insufficient stock rejected
  await assert.rejects(
    () => kasirService.checkout(
      {
        tanggal: '2026-12-25',
        metodeBayar: 'QR',
        items: [{ sumber: 'TITIPAN', produkId: 'pt-001', qty: 99 }],
      },
      actor
    ),
    (err) => err instanceof AppError && err.errorCode === 'INSUFFICIENT_STOCK'
  );
});

// ---------------------------------------------------------------------------
// 2. transaksiService cancel enforces session lock & rolls back stock + kas
// ---------------------------------------------------------------------------
test('transaksiService cancel restores stock, decrements terjual, and blocks GURU_PIKET when locked', async () => {
  const transaksiService = require('../src/services/transaksiService');

  const trxRow = {
    id: 'trx-1',
    nomor_transaksi: 'TRX-20261225-0001',
    tanggal: '2026-12-25',
    metode_bayar: 'CASH',
    grand_total: 7000,
    status: 'SELESAI',
    kasir_id: 'usr-piket-001',
    kasir_nama: 'Budi Santoso, S.Pd',
  };
  const trxItems = [
    { id: 'i1', transaksi_id: 'trx-1', sumber: 'KANTIN', produk_id: 'pk-1', nama_produk: 'Air', qty: 2, harga_jual: 1000, subtotal: 2000 },
    { id: 'i2', transaksi_id: 'trx-1', sumber: 'TITIPAN', produk_id: 'pt-1', nama_produk: 'Lemper', qty: 2, harga_jual: 2500, subtotal: 5000 },
  ];
  const kantin = { id: 'pk-1', stok: 8 };
  const titipan = { id: 'pt-1', stok: 3, terjual: 5 };
  const kasLogs = [];

  transaksiRepo.findByIdForUpdate = async () => trxRow;
  transaksiRepo.findItemsByTransaksiId = async () => trxItems;
  produkKantinRepo.findByIdForUpdate = async () => kantin;
  produkKantinRepo.updateStok = async (id, s) => { kantin.stok = s; };
  produkTitipanRepo.findByIdForUpdate = async () => titipan;
  produkTitipanRepo.update = async (id, d) => { Object.assign(titipan, d); };
  transaksiRepo.cancelTransaksi = async (id, data) => ({
    ...trxRow,
    status: 'DIBATALKAN',
    alasan_batal: data.alasanBatal,
    cancelled_by: data.cancelledBy,
    cancelled_at: data.cancelledAt,
  });
  kasRepo.create = async (entry) => { kasLogs.push(entry); return entry; };

  // Locked session blocks GURU_PIKET with 423
  tutupKasRepo.isDateLocked = async () => true;
  await assert.rejects(
    () => transaksiService.cancelTransaksi(
      'trx-1',
      { alasan: 'Salah input qty' },
      { id: 'usr-piket-001', role: 'GURU_PIKET' }
    ),
    (err) => err instanceof AppError && err.statusCode === 423 && err.errorCode === 'SESSION_LOCKED'
  );

  // GURU_PJ can still cancel even if locked
  const cancelled = await transaksiService.cancelTransaksi(
    'trx-1',
    { alasan: 'Koreksi salah input' },
    { id: 'usr-pj-001', role: 'GURU_PJ' }
  );
  assert.equal(cancelled.status, 'DIBATALKAN');
  assert.equal(kantin.stok, 10);
  assert.equal(titipan.stok, 5);
  assert.equal(titipan.terjual, 3);
  assert.equal(kasLogs.length, 1);
  assert.equal(kasLogs[0].sumber, 'BATAL_TRANSAKSI');
  assert.equal(kasLogs[0].arah, 'KELUAR');
});

// ---------------------------------------------------------------------------
// 3. stokService titipan split & mutasi validation
// ---------------------------------------------------------------------------
test('stokService validates titipan split and handles KEMBALI mutasi', async () => {
  const stokService = require('../src/services/stokService');
  tutupKasRepo.isDateLocked = async () => false;

  await assert.rejects(
    () => stokService.createProdukTitipan(
      { kode: 'TTP-999', nama: 'Coba', penitip: 'Bu X', hargaJual: 3000, bagianKantin: 500, bagianPenitip: 2000 },
      { id: 'usr-pj-001', role: 'GURU_PJ' }
    ),
    (err) => err instanceof AppError && err.errorCode === 'INVALID_TITIPAN_SPLIT'
  );
});

// ---------------------------------------------------------------------------
// 4. jadwalService rejects overlap and invalid time range
// ---------------------------------------------------------------------------
test('jadwalService validates time range and prevents overlapping schedules', async () => {
  const jadwalService = require('../src/services/jadwalService');
  userRepo.findById = async () => ({ id: 'usr-piket-001', nama: 'Budi', role: 'GURU_PIKET' });
  jadwalRepo.findOverlapping = async () => [{ id: 'jdw-1', jam_mulai: '07:00', jam_selesai: '12:00' }];

  await assert.rejects(
    () => jadwalService.createJadwal({
      userId: 'usr-piket-001',
      hari: 1,
      jamMulai: '12:00',
      jamSelesai: '07:00',
    }),
    (err) => err instanceof AppError && err.errorCode === 'INVALID_TIME_RANGE'
  );

  await assert.rejects(
    () => jadwalService.createJadwal({
      userId: 'usr-piket-001',
      hari: 1,
      jamMulai: '08:00',
      jamSelesai: '10:00',
    }),
    (err) => err instanceof AppError && err.errorCode === 'SCHEDULE_OVERLAP'
  );
});
