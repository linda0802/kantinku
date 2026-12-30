'use strict';

const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { requirePermission, requireRole } = require('../middleware/permissionMiddleware');
const { validateRequired, validateDateParam } = require('../middleware/validateMiddleware');
const tutupKasController = require('../controllers/tutupKasController');

const router = express.Router();

router.use(authMiddleware, requirePermission('tutup_kas'));

router.get('/summary', tutupKasController.getSummary);
router.get('/logs', tutupKasController.getLogs);
router.get('/locks/:tanggal', validateDateParam('tanggal', 'params'), tutupKasController.getLockStatus);
router.get('/', tutupKasController.list);

router.post('/', validateRequired(['uangFisik']), tutupKasController.closeKas);
router.post(
  '/reopen',
  requireRole('GURU_PJ'),
  validateRequired(['tanggal', 'alasan']),
  tutupKasController.reopen
);
router.patch(
  '/:id/review',
  requireRole('GURU_PJ'),
  validateRequired(['status']),
  tutupKasController.review
);

module.exports = router;
