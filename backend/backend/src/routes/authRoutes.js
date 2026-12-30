'use strict';

const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { validateRequired } = require('../middleware/validateMiddleware');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/login', validateRequired(['username', 'password']), authController.login);
router.get('/me', authMiddleware, authController.me);
router.post('/logout', authMiddleware, authController.logout);
router.patch('/profile', authMiddleware, authController.updateProfile);
router.patch(
  '/password',
  authMiddleware,
  validateRequired(['currentPassword', 'newPassword']),
  authController.changePassword
);

module.exports = router;
