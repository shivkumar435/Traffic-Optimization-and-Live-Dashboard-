const Edge = require('../models/Edge');
const axios = require('axios');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

/**
 * GraphService — builds an adjacency list representation of
 * the road network G(V, E) from MongoDB data.
 *
 * Adjacency list structure:
 * {
 *   nodeId: [
 *     { neighbor: nodeId, distance: Number, weight: Number, edgeId: ObjectId }
 *   ]
 * }
 */
class GraphService {
  /**
   * Build the full adjacency list from all edges in the database.
   * Each edge is treated as BIDIRECTIONAL (undirected graph).
   * @param {Object} options - { useAiWeights: boolean }
   * @returns {Object} adjacency list keyed by node ObjectId string
   */
  static async buildAdjacencyList(options = {}) {
    const edges = await Edge.find({}).populate('fromNode toNode');

    // If AI weighting is requested, fetch predictions for all edges
    let aiPredictions = {};
    if (options.useAiWeights) {
      aiPredictions = await GraphService._fetchAiPredictions(edges);
    }

    const adjacencyList = {};

    for (const edge of edges) {
      const from = edge.fromNode._id.toString();
      const to = edge.toNode._id.toString();

      // Initialise arrays if needed
      if (!adjacencyList[from]) adjacencyList[from] = [];
      if (!adjacencyList[to]) adjacencyList[to] = [];

      // Calculate AI-adjusted weight if predictions are available
      let weight = edge.weight;
      const prediction = aiPredictions[edge._id.toString()];
      if (prediction) {
        weight = GraphService._computeAiWeight(edge, prediction);
      }

      // Bidirectional edges
      adjacencyList[from].push({
        neighbor: to,
        distance: edge.distance,
        weight,
        edgeId: edge._id,
        predictedCongestion: prediction?.predicted_congestion || null,
        congestionLevel: prediction?.congestion_level || null,
      });

      adjacencyList[to].push({
        neighbor: from,
        distance: edge.distance,
        weight,
        edgeId: edge._id,
        predictedCongestion: prediction?.predicted_congestion || null,
        congestionLevel: prediction?.congestion_level || null,
      });
    }

    return adjacencyList;
  }

  /**
   * Fetch AI predictions for all edges from the Python microservice.
   * Returns a map: { edgeId: prediction }
   * Falls back gracefully if the AI service is unavailable.
   */
  static async _fetchAiPredictions(edges) {
    try {
      const now = new Date();
      const hour_of_day = now.getHours();
      const day_of_week = now.getDay() === 0 ? 6 : now.getDay() - 1;

      const roads = edges.map((edge) => ({
        hour_of_day,
        day_of_week,
        current_vehicle_count: Math.round(edge.trafficDensity * 5),
        road_id: edge._id.toString(),
        historical_avg_congestion: edge.trafficDensity,
      }));

      const response = await axios.post(
        `${AI_SERVICE_URL}/predict/bulk`,
        { roads },
        { timeout: 10000 }
      );

      const predictions = response.data;
      const predMap = {};
      predictions.forEach((pred, i) => {
        predMap[edges[i]._id.toString()] = pred;
      });
      return predMap;
    } catch (err) {
      // AI service unavailable — return empty map (fall back to normal weights)
      console.warn('AI service unavailable for route optimization — using standard weights.');
      return {};
    }
  }

  /**
   * Compute AI-adjusted edge weight.
   * If predicted congestion is HIGH → significantly increase weight.
   * If MEDIUM → moderately increase weight.
   * LOW → slight reduction.
   */
  static _computeAiWeight(edge, prediction) {
    const baseWeight = edge.weight;
    const predicted = prediction.predicted_congestion;

    // AI weight multiplier based on predicted congestion
    let multiplier = 1.0;
    if (predicted > 70) {
      multiplier = 1.8; // HIGH — heavy penalty
    } else if (predicted > 50) {
      multiplier = 1.4; // MEDIUM-HIGH
    } else if (predicted > 30) {
      multiplier = 1.1; // MEDIUM
    } else {
      multiplier = 0.9; // LOW — slight bonus
    }

    return Math.round(baseWeight * multiplier * 100) / 100;
  }

  /**
   * Return all unique node IDs present in the graph.
   * @param {Object} adjacencyList
   * @returns {string[]}
   */
  static getNodeIds(adjacencyList) {
    return Object.keys(adjacencyList);
  }
}

module.exports = GraphService;
