'use strict';

const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const stokRoutes = require('./stokRoutes');
const kasirRoutes = require('./kasirRoutes');
const transaksiRoutes = require('./transaksiRoutes');
const laporanRoutes = require('./laporanRoutes');
const kasRoutes = require('./kasRoutes');
const tutupKasRoutes = require('./tutupKasRoutes');
const jadwalRoutes = require('./jadwalRoutes');
const settingsRoutes = require('./settingsRoutes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/stok', stokRoutes);
router.use('/kasir', kasirRoutes);
router.use('/transaksi', transaksiRoutes);
router.use('/laporan', laporanRoutes);
router.use('/kas', kasRoutes);
router.use('/tutup-kas', tutupKasRoutes);
router.use('/jadwal', jadwalRoutes);
router.use('/settings', settingsRoutes);

module.exports = router;
