const axios = require('axios');
const Edge = require('../models/Edge');
const TrafficHistory = require('../models/TrafficHistory');

/**
 * AI Controller — bridges Node/Express backend with the Python FastAPI
 * AI microservice for traffic prediction and anomaly detection.
 */

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// ─── Helper: get current hour & day ──────────────────────────
function getTimeFeatures() {
  const now = new Date();
  return {
    hour_of_day: now.getHours(),
    day_of_week: now.getDay() === 0 ? 6 : now.getDay() - 1, // Mon=0
  };
}

// ─── POST /api/traffic/predict — predict congestion for an edge ─
exports.predictTraffic = async (req, res, next) => {
  try {
    const { edgeId } = req.body;

    const edge = await Edge.findById(edgeId).populate('fromNode toNode');
    if (!edge) {
      return res.status(404).json({ success: false, message: 'Edge not found' });
    }

    // Compute historical average from TrafficHistory
    const historyAgg = await TrafficHistory.aggregate([
      { $match: { edgeId: edge._id } },
      { $group: { _id: null, avgDensity: { $avg: '$trafficDensity' } } },
    ]);
    const historicalAvg = historyAgg.length > 0 ? historyAgg[0].avgDensity : edge.trafficDensity;

    const { hour_of_day, day_of_week } = getTimeFeatures();

    const response = await axios.post(`${AI_SERVICE_URL}/predict`, {
      hour_of_day,
      day_of_week,
      current_vehicle_count: Math.round(edge.trafficDensity * 5), // approximate
      road_id: edgeId,
      historical_avg_congestion: historicalAvg,
    }, { timeout: 5000 });

    const prediction = response.data;

    // Store prediction in TrafficHistory
    await TrafficHistory.create({
      edgeId: edge._id,
      trafficDensity: edge.trafficDensity,
      weight: edge.weight,
      predictedCongestion: prediction.predicted_congestion,
      congestionLevel: prediction.congestion_level,
      vehicleCount: Math.round(edge.trafficDensity * 5),
    });

    // Emit prediction via socket
    const io = req.app.get('io');
    if (io) {
      io.emit('predictionUpdate', {
        edgeId: edge._id,
        fromNode: edge.fromNode.name,
        toNode: edge.toNode.name,
        currentDensity: edge.trafficDensity,
        predictedCongestion: prediction.predicted_congestion,
        congestionLevel: prediction.congestion_level,
        confidence: prediction.confidence,
        timestamp: new Date().toISOString(),
      });
    }

    res.json({
      success: true,
      data: {
        edgeId: edge._id,
        from: edge.fromNode.name,
        to: edge.toNode.name,
        currentDensity: edge.trafficDensity,
        ...prediction,
      },
    });
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        message: 'AI service is unavailable. Ensure the Python service is running on port 8000.',
      });
    }
    next(error);
  }
};

// ─── POST /api/traffic/predict/all — predict for ALL edges ──
exports.predictAllTraffic = async (req, res, next) => {
  try {
    const edges = await Edge.find({}).populate('fromNode toNode');
    if (edges.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const { hour_of_day, day_of_week } = getTimeFeatures();

    // Build bulk request
    const roads = await Promise.all(
      edges.map(async (edge) => {
        const historyAgg = await TrafficHistory.aggregate([
          { $match: { edgeId: edge._id } },
          { $group: { _id: null, avgDensity: { $avg: '$trafficDensity' } } },
        ]);
        const historicalAvg = historyAgg.length > 0 ? historyAgg[0].avgDensity : edge.trafficDensity;

        return {
          hour_of_day,
          day_of_week,
          current_vehicle_count: Math.round(edge.trafficDensity * 5),
          road_id: edge._id.toString(),
          historical_avg_congestion: historicalAvg,
        };
      })
    );

    const response = await axios.post(`${AI_SERVICE_URL}/predict/bulk`, {
      roads,
    }, { timeout: 15000 });

    const predictions = response.data;

    // Store all predictions and build response
    const results = await Promise.all(
      predictions.map(async (pred, i) => {
        const edge = edges[i];

        await TrafficHistory.create({
          edgeId: edge._id,
          trafficDensity: edge.trafficDensity,
          weight: edge.weight,
          predictedCongestion: pred.predicted_congestion,
          congestionLevel: pred.congestion_level,
          vehicleCount: Math.round(edge.trafficDensity * 5),
        });

        return {
          edgeId: edge._id,
          from: edge.fromNode.name,
          to: edge.toNode.name,
          currentDensity: edge.trafficDensity,
          ...pred,
        };
      })
    );

    // Emit bulk prediction via socket
    const io = req.app.get('io');
    if (io) {
      io.emit('bulkPredictionUpdate', {
        predictions: results,
        timestamp: new Date().toISOString(),
      });
    }

    res.json({ success: true, data: results });
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        message: 'AI service is unavailable. Ensure the Python service is running on port 8000.',
      });
    }
    next(error);
  }
};

// ─── POST /api/traffic/anomaly — detect anomaly for an edge ─
exports.detectAnomaly = async (req, res, next) => {
  try {
    const { edgeId } = req.body;

    const edge = await Edge.findById(edgeId).populate('fromNode toNode');
    if (!edge) {
      return res.status(404).json({ success: false, message: 'Edge not found' });
    }

    const { hour_of_day, day_of_week } = getTimeFeatures();

    const response = await axios.post(`${AI_SERVICE_URL}/anomaly`, {
      road_id: edgeId,
      current_vehicle_count: Math.round(edge.trafficDensity * 5),
      hour_of_day,
      day_of_week,
      current_congestion: edge.trafficDensity,
    }, { timeout: 5000 });

    const anomaly = response.data;

    // Update latest TrafficHistory record with anomaly flag
    if (anomaly.is_anomaly) {
      await TrafficHistory.findOneAndUpdate(
        { edgeId: edge._id },
        { anomalyFlag: true, anomalyScore: anomaly.anomaly_score },
        { sort: { timestamp: -1 } }
      );

      // Emit alert via socket
      const io = req.app.get('io');
      if (io) {
        io.emit('anomalyAlert', {
          edgeId: edge._id,
          fromNode: edge.fromNode.name,
          toNode: edge.toNode.name,
          anomalyScore: anomaly.anomaly_score,
          message: anomaly.message,
          timestamp: new Date().toISOString(),
        });
      }
    }

    res.json({
      success: true,
      data: {
        edgeId: edge._id,
        from: edge.fromNode.name,
        to: edge.toNode.name,
        ...anomaly,
      },
    });
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        message: 'AI service is unavailable. Ensure the Python service is running on port 8000.',
      });
    }
    next(error);
  }
};

// ─── GET /api/traffic/ai/health — check AI service status ──
exports.getAiHealth = async (req, res, next) => {
  try {
    const response = await axios.get(`${AI_SERVICE_URL}/health`, { timeout: 3000 });
    res.json({ success: true, data: response.data });
  } catch (error) {
    res.json({
      success: true,
      data: { status: 'unavailable', models_loaded: false },
    });
  }
};
