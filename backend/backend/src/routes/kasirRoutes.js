'use strict';

const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/permissionMiddleware');
const { requireUnlockedSession } = require('../middleware/sessionLockMiddleware');
const { validateRequired } = require('../middleware/validateMiddleware');
const kasirController = require('../controllers/kasirController');

const router = express.Router();

router.use(authMiddleware, requirePermission('kasir'));
router.post(
  '/checkout',
  requireUnlockedSession(),
  validateRequired(['items', 'metodeBayar']),
  kasirController.checkout
);

module.exports = router;
