'use strict';

const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/permissionMiddleware');
const { requireUnlockedSession } = require('../middleware/sessionLockMiddleware');
const { validateRequired } = require('../middleware/validateMiddleware');
const stokController = require('../controllers/stokController');

const router = express.Router();

router.use(authMiddleware, requirePermission('stok'));

// M3A Produk Kantin
router.get('/kantin', stokController.listKantin);
router.post(
  '/kantin',
  requireUnlockedSession(),
  validateRequired(['kode', 'nama', 'hargaJual']),
  stokController.createKantin
);
router.put('/kantin/:id', requireUnlockedSession(), stokController.updateKantin);
router.delete('/kantin/:id', requireUnlockedSession(), stokController.deleteKantin);
router.patch('/kantin/:id/adjust', requireUnlockedSession(), stokController.adjustKantin);

// M3B Produk Titipan (static route /titipan/mutasi BEFORE /titipan/:id)
router.get('/titipan/mutasi', stokController.listMutasiTitipan);
router.get('/titipan', stokController.listTitipan);
router.post(
  '/titipan',
  requireUnlockedSession(),
  validateRequired(['kode', 'nama', 'penitip', 'hargaJual', 'bagianKantin', 'bagianPenitip']),
  stokController.createTitipan
);
router.put('/titipan/:id', requireUnlockedSession(), stokController.updateTitipan);
router.patch('/titipan/:id/toggle-active', requireUnlockedSession(), stokController.toggleActiveTitipan);
router.post(
  '/titipan/:id/mutasi',
  requireUnlockedSession(),
  validateRequired(['jenis', 'jumlah']),
  stokController.createMutasiTitipan
);

module.exports = router;
