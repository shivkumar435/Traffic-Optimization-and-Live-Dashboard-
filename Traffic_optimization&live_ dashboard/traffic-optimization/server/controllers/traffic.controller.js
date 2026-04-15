const Edge = require('../models/Edge');
const TrafficHistory = require('../models/TrafficHistory');
const mongoose = require('mongoose');

/**
 * TrafficController — handles real-time traffic density updates.
 * When traffic density changes, the edge weight is automatically
 * recalculated via Mongoose middleware, a TrafficHistory record
 * is created, and a Socket.io event is emitted so dashboards
 * refresh in real time.
 */

// PUT /api/traffic/update — update traffic density for an edge
exports.updateTraffic = async (req, res, next) => {
  try {
    const { edgeId, trafficDensity } = req.body;

    const edge = await Edge.findByIdAndUpdate(
      edgeId,
      { trafficDensity },
      { new: true, runValidators: true }
    ).populate('fromNode toNode');

    if (!edge) {
      return res
        .status(404)
        .json({ success: false, message: 'Edge not found' });
    }

    // Create historical record
    await TrafficHistory.create({
      edgeId: edge._id,
      trafficDensity: edge.trafficDensity,
      weight: edge.weight,
    });

    // Emit real-time event to all connected clients
    const io = req.app.get('io');
    if (io) {
      io.emit('trafficUpdated', {
        edgeId: edge._id,
        fromNode: edge.fromNode.name,
        toNode: edge.toNode.name,
        trafficDensity: edge.trafficDensity,
        weight: edge.weight,
        timestamp: new Date().toISOString(),
      });
    }

    res.json({ success: true, data: edge });
  } catch (error) {
    next(error);
  }
};

// GET /api/traffic/stats — dashboard statistics
exports.getTrafficStats = async (req, res, next) => {
  try {
    const edges = await Edge.find({}).populate('fromNode toNode');

    if (edges.length === 0) {
      return res.json({
        success: true,
        data: {
          totalEdges: 0,
          avgDensity: 0,
          congestionPercent: 0,
          avgTravelTime: 0,
          edges: [],
        },
      });
    }

    const totalDensity = edges.reduce((sum, e) => sum + e.trafficDensity, 0);
    const avgDensity = Math.round(totalDensity / edges.length);

    // Congested = trafficDensity > 60
    const congestedCount = edges.filter((e) => e.trafficDensity > 60).length;
    const congestionPercent = Math.round(
      (congestedCount / edges.length) * 100
    );

    // Avg travel time (weight represents effective travel cost)
    const totalWeight = edges.reduce((sum, e) => sum + e.weight, 0);
    const avgTravelTime = Math.round((totalWeight / edges.length) * 100) / 100;

    res.json({
      success: true,
      data: {
        totalEdges: edges.length,
        avgDensity,
        congestionPercent,
        avgTravelTime,
        edges: edges.map((e) => ({
          id: e._id,
          from: e.fromNode.name,
          to: e.toNode.name,
          distance: e.distance,
          trafficDensity: e.trafficDensity,
          weight: e.weight,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/traffic/history — historical traffic analytics
exports.getTrafficHistory = async (req, res, next) => {
  try {
    const { edgeId, from, to } = req.query;
    const filter = {};

    if (edgeId) {
      if (!mongoose.Types.ObjectId.isValid(edgeId)) {
        return res.status(400).json({
          success: false,
          message: 'edgeId must be a valid ObjectId',
        });
      }
      filter.edgeId = edgeId;
    }

    if (from || to) {
      filter.timestamp = {};
      if (from) {
        const fromDate = new Date(from);
        if (isNaN(fromDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid "from" date format',
          });
        }
        filter.timestamp.$gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to);
        if (isNaN(toDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid "to" date format',
          });
        }
        filter.timestamp.$lte = toDate;
      }
    }

    const history = await TrafficHistory.find(filter)
      .sort({ timestamp: -1 })
      .limit(500)
      .populate({
        path: 'edgeId',
        populate: { path: 'fromNode toNode', select: 'name' },
      });

    res.json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
};
