const Node = require('../models/Node');

/**
 * NodeController — CRUD operations for intersection nodes.
 */

// POST /api/nodes — create a new node
exports.createNode = async (req, res, next) => {
  try {
    const { name, latitude, longitude } = req.body;

    // Case-insensitive uniqueness check
    const existing = await Node.findOne({
      name: { $regex: new RegExp(`^${name}$`, 'i') },
    });
    if (existing) {
      return res
        .status(409)
        .json({ success: false, message: `Node "${name}" already exists` });
    }

    const node = await Node.create({ name, latitude, longitude });
    res.status(201).json({ success: true, data: node });
  } catch (error) {
    next(error);
  }
};

// GET /api/nodes — list all nodes
exports.getAllNodes = async (req, res, next) => {
  try {
    const nodes = await Node.find({});
    res.json({ success: true, data: nodes });
  } catch (error) {
    next(error);
  }
};

// GET /api/nodes/:id — get single node
exports.getNode = async (req, res, next) => {
  try {
    const node = await Node.findById(req.params.id);
    if (!node) {
      return res
        .status(404)
        .json({ success: false, message: 'Node not found' });
    }
    res.json({ success: true, data: node });
  } catch (error) {
    next(error);
  }
};
