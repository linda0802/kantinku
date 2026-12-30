'use strict';

const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/permissionMiddleware');
const { validateRequired } = require('../middleware/validateMiddleware');
const settingsController = require('../controllers/settingsController');

const router = express.Router();

// Config read untuk seluruh user terautentikasi (FE bootstrap)
router.get('/config', authMiddleware, settingsController.getConfig);

// Seluruh write config & manajemen user khusus GURU_PJ
router.patch('/config', authMiddleware, requireRole('GURU_PJ'), settingsController.updateConfig);

router.get('/users', authMiddleware, requireRole('GURU_PJ'), settingsController.listUsers);
router.post(
  '/users',
  authMiddleware,
  requireRole('GURU_PJ'),
  validateRequired(['username', 'nama', 'password']),
  settingsController.createUser
);
router.put('/users/:id', authMiddleware, requireRole('GURU_PJ'), settingsController.updateUser);
router.patch('/users/:id/toggle-active', authMiddleware, requireRole('GURU_PJ'), settingsController.toggleUserActive);
router.patch('/users/:id/reset-password', authMiddleware, requireRole('GURU_PJ'), settingsController.resetUserPassword);

module.exports = router;
