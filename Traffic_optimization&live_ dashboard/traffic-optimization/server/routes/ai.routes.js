const router = require('express').Router();
const {
  predictTraffic,
  predictAllTraffic,
  detectAnomaly,
  getAiHealth,
} = require('../controllers/ai.controller');

// AI prediction endpoints — public (used by dashboard)
router.post('/predict', predictTraffic);
router.post('/predict/all', predictAllTraffic);
router.post('/anomaly', detectAnomaly);

// Health check — public
router.get('/ai/health', getAiHealth);

module.exports = router;
