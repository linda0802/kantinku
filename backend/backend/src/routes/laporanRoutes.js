'use strict';

const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/permissionMiddleware');
const laporanController = require('../controllers/laporanController');

const router = express.Router();

router.use(authMiddleware, requirePermission('laporan'));
router.get('/', laporanController.getLaporan);

module.exports = router;
