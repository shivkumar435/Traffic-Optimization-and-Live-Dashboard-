const router = require('express').Router();
const { createNode, getAllNodes, getNode } = require('../controllers/node.controller');
const { validateNodeInput } = require('../middleware/validate.middleware');

router.post('/', validateNodeInput, createNode);
router.get('/', getAllNodes);
router.get('/:id', getNode);

module.exports = router;
