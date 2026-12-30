'use strict';

const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/permissionMiddleware');
const { requireUnlockedSession } = require('../middleware/sessionLockMiddleware');
const { validateRequired } = require('../middleware/validateMiddleware');
const kasController = require('../controllers/kasController');

const router = express.Router();

router.use(authMiddleware, requirePermission('kas'));
router.get('/', kasController.list);
router.post(
  '/',
  requireUnlockedSession(),
  validateRequired(['jenis', 'nominal', 'keterangan']),
  kasController.create
);

module.exports = router;
