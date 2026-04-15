const router = require('express').Router();
const { getOptimalRoute } = require('../controllers/route.controller');
const { validateRouteQuery } = require('../middleware/validate.middleware');

router.get('/', validateRouteQuery, getOptimalRoute);

module.exports = router;
