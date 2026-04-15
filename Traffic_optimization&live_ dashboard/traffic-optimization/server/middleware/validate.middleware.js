const mongoose = require('mongoose');

/**
 * Validation Middleware — reusable input validators for API endpoints.
 */

// Helper: check if a string is a valid MongoDB ObjectId
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Validate POST /api/nodes input
 */
exports.validateNodeInput = (req, res, next) => {
  let { name, latitude, longitude } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'name is required and must be a non-empty string',
    });
  }

  // Trim and normalize name
  req.body.name = name.trim();

  if (latitude == null || typeof latitude !== 'number' || latitude < -90 || latitude > 90) {
    return res.status(400).json({
      success: false,
      message: 'latitude is required and must be a number between -90 and 90',
    });
  }

  if (longitude == null || typeof longitude !== 'number' || longitude < -180 || longitude > 180) {
    return res.status(400).json({
      success: false,
      message: 'longitude is required and must be a number between -180 and 180',
    });
  }

  next();
};

/**
 * Validate POST /api/edges input
 */
exports.validateEdgeInput = (req, res, next) => {
  const { fromNode, toNode, distance, trafficDensity } = req.body;

  if (!fromNode || !isValidObjectId(fromNode)) {
    return res.status(400).json({
      success: false,
      message: 'fromNode is required and must be a valid ObjectId',
    });
  }

  if (!toNode || !isValidObjectId(toNode)) {
    return res.status(400).json({
      success: false,
      message: 'toNode is required and must be a valid ObjectId',
    });
  }

  // Prevent self-loop
  if (fromNode === toNode) {
    return res.status(400).json({
      success: false,
      message: 'Self-loop edges are not allowed (fromNode must differ from toNode)',
    });
  }

  if (distance == null || typeof distance !== 'number' || distance <= 0) {
    return res.status(400).json({
      success: false,
      message: 'distance is required and must be a positive number',
    });
  }

  if (trafficDensity != null) {
    if (typeof trafficDensity !== 'number' || trafficDensity < 0 || trafficDensity > 100) {
      return res.status(400).json({
        success: false,
        message: 'trafficDensity must be a number between 0 and 100',
      });
    }
  }

  next();
};

/**
 * Validate PUT /api/traffic/update input
 */
exports.validateTrafficUpdate = (req, res, next) => {
  const { edgeId, trafficDensity } = req.body;

  if (!edgeId || !isValidObjectId(edgeId)) {
    return res.status(400).json({
      success: false,
      message: 'edgeId is required and must be a valid ObjectId',
    });
  }

  if (trafficDensity == null || typeof trafficDensity !== 'number') {
    return res.status(400).json({
      success: false,
      message: 'trafficDensity is required and must be a number',
    });
  }

  if (trafficDensity < 0 || trafficDensity > 100) {
    return res.status(400).json({
      success: false,
      message: 'trafficDensity must be between 0 and 100',
    });
  }

  next();
};

/**
 * Validate GET /api/route query params
 */
exports.validateRouteQuery = (req, res, next) => {
  const { source, destination } = req.query;

  if (!source || typeof source !== 'string' || source.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'source query parameter is required',
    });
  }

  if (!destination || typeof destination !== 'string' || destination.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destination query parameter is required',
    });
  }

  // Normalize
  req.query.source = source.trim();
  req.query.destination = destination.trim();

  next();
};
