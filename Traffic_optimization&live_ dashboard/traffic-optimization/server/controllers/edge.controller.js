const Edge = require('../models/Edge');
const Node = require('../models/Node');

/**
 * EdgeController — CRUD operations for road edges.
 */

// POST /api/edges — create a new edge
exports.createEdge = async (req, res, next) => {
  try {
    const { fromNode, toNode, distance, trafficDensity } = req.body;

    // Validate that referenced nodes exist
    const [source, dest] = await Promise.all([
      Node.findById(fromNode),
      Node.findById(toNode),
    ]);

    if (!source || !dest) {
      return res.status(404).json({
        success: false,
        message: 'One or both referenced nodes do not exist',
      });
    }

    // Prevent duplicate edges (bi-directional check)
    const existingEdge = await Edge.findOne({
      $or: [
        { fromNode, toNode },
        { fromNode: toNode, toNode: fromNode },
      ],
    });

    if (existingEdge) {
      return res.status(409).json({
        success: false,
        message: 'An edge already exists between these two nodes',
      });
    }

    const edge = await Edge.create({
      fromNode,
      toNode,
      distance,
      trafficDensity: trafficDensity || 0,
    });

    const populated = await Edge.findById(edge._id).populate(
      'fromNode toNode'
    );

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

// GET /api/edges — list all edges
exports.getAllEdges = async (req, res, next) => {
  try {
    const edges = await Edge.find({}).populate('fromNode toNode');
    res.json({ success: true, data: edges });
  } catch (error) {
    next(error);
  }
};
