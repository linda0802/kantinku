'use strict';

const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/permissionMiddleware');
const { validateRequired } = require('../middleware/validateMiddleware');
const transaksiController = require('../controllers/transaksiController');

const router = express.Router();

router.use(authMiddleware, requirePermission('transaksi'));

router.get('/', transaksiController.list);
router.get('/:id', transaksiController.detail);
// Session lock diperiksa di transaksiService berdasarkan tanggal transaksi yang diambil dari DB
router.post('/:id/cancel', validateRequired(['alasan']), transaksiController.cancel);

module.exports = router;
