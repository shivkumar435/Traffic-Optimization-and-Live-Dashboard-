const router = require('express').Router();
const { createEdge, getAllEdges } = require('../controllers/edge.controller');
const { validateEdgeInput } = require('../middleware/validate.middleware');

router.post('/', validateEdgeInput, createEdge);
router.get('/', getAllEdges);

module.exports = router;
