const router = require('express').Router();
const {
  updateTraffic,
  getTrafficStats,
  getTrafficHistory,
} = require('../controllers/traffic.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { validateTrafficUpdate } = require('../middleware/validate.middleware');

router.put('/update', authMiddleware, validateTrafficUpdate, updateTraffic);
router.get('/stats', getTrafficStats);
router.get('/history', getTrafficHistory);

module.exports = router;
