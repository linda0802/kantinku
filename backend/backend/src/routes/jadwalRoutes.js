'use strict';

const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/permissionMiddleware');
const { validateRequired } = require('../middleware/validateMiddleware');
const jadwalController = require('../controllers/jadwalController');

const router = express.Router();

router.use(authMiddleware, requirePermission('jadwal'));

router.get('/active', jadwalController.active);
router.get('/', jadwalController.list);
router.post('/', validateRequired(['userId', 'hari', 'jamMulai', 'jamSelesai']), jadwalController.create);
router.put('/:id', jadwalController.update);
router.delete('/:id', jadwalController.remove);

module.exports = router;
