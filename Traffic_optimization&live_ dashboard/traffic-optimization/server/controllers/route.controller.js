const Node = require('../models/Node');
const GraphService = require('../services/graph.service');
const DijkstraService = require('../services/dijkstra.service');

/**
 * RouteController — calculates the shortest path between two nodes
 * using Dijkstra's algorithm on a dynamically-built graph.
 */

// GET /api/route?source=<name>&destination=<name>&useAi=true
exports.getOptimalRoute = async (req, res, next) => {
  try {
    const { source, destination, useAi } = req.query;

    if (source === destination) {
      return res.status(400).json({
        success: false,
        message: 'Source and destination must be different',
      });
    }

    // Look up node documents by name
    const [srcNode, destNode] = await Promise.all([
      Node.findOne({ name: source }),
      Node.findOne({ name: destination }),
    ]);

    if (!srcNode) {
      return res
        .status(404)
        .json({ success: false, message: `Source node "${source}" not found` });
    }
    if (!destNode) {
      return res.status(404).json({
        success: false,
        message: `Destination node "${destination}" not found`,
      });
    }

    const useAiWeights = useAi === 'true' || useAi === '1';

    // Build graph dynamically from current DB state (optionally with AI weights)
    const adjacencyList = await GraphService.buildAdjacencyList({
      useAiWeights,
    });

    if (Object.keys(adjacencyList).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Graph is empty — add edges first',
      });
    }

    const srcId = srcNode._id.toString();
    const destId = destNode._id.toString();

    // Run Dijkstra with (optionally AI-adjusted) weights
    const result = DijkstraService.findShortestPath(
      adjacencyList,
      srcId,
      destId
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: `No route found from "${source}" to "${destination}"`,
      });
    }

    // Resolve node names for the path
    const nodeMap = {};
    const allNodes = await Node.find({});
    allNodes.forEach((n) => {
      nodeMap[n._id.toString()] = n;
    });

    const pathDetails = result.path.map((nodeId) => ({
      id: nodeId,
      name: nodeMap[nodeId]?.name || nodeId,
      latitude: nodeMap[nodeId]?.latitude,
      longitude: nodeMap[nodeId]?.longitude,
    }));

    // If AI was used, also compute the standard route for comparison
    let alternateRoute = null;
    if (useAiWeights) {
      const standardList = await GraphService.buildAdjacencyList({ useAiWeights: false });
      const stdResult = DijkstraService.findShortestPath(standardList, srcId, destId);
      if (stdResult) {
        alternateRoute = {
          path: stdResult.path.map((nodeId) => ({
            id: nodeId,
            name: nodeMap[nodeId]?.name || nodeId,
            latitude: nodeMap[nodeId]?.latitude,
            longitude: nodeMap[nodeId]?.longitude,
          })),
          totalDistance: stdResult.totalDistance,
          totalWeight: stdResult.totalWeight,
          hops: stdResult.path.length - 1,
        };
      }
    }

    res.json({
      success: true,
      data: {
        source: srcNode.name,
        destination: destNode.name,
        path: pathDetails,
        totalDistance: result.totalDistance,
        totalWeight: result.totalWeight,
        hops: result.path.length - 1,
        aiOptimized: useAiWeights,
        alternateRoute,
      },
    });
  } catch (error) {
    next(error);
  }
};
