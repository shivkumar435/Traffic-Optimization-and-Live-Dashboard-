import React, { useEffect, useState, useCallback } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';

// Fix default marker icon issue with Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

/**
 * Returns a color based on traffic density level.
 *   0–30  → green   (low)
 *   31–60 → yellow  (medium)
 *   61+   → red     (high)
 */
const getTrafficColor = (density) => {
  if (density <= 30) return '#27ae60';
  if (density <= 60) return '#f1c40f';
  return '#e74c3c';
};

/**
 * FitBounds — auto-fits map to show all markers.
 */
const FitBounds = ({ positions }) => {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0) {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [positions, map]);
  return null;
};

/**
 * TrafficMap — interactive Leaflet map showing nodes, edges
 * (coloured by traffic density or AI prediction), and the optimized route.
 *
 * Props:
 *   nodes       — array of { _id, name, latitude, longitude }
 *   edges       — array of { fromNode, toNode, trafficDensity, ... }
 *   routePath   — array of { latitude, longitude, name } (optimized route)
 *   predictions — array of { edgeId, congestion_level } (optional AI data)
 */
const TrafficMap = ({ nodes = [], edges = [], routePath = [], predictions = [] }) => {
  const [nodeMap, setNodeMap] = useState({});

  // Build id → node lookup
  useEffect(() => {
    const m = {};
    nodes.forEach((n) => (m[n._id] = n));
    setNodeMap(m);
  }, [nodes]);

  // Centre of the map (average of all node positions)
  const centre =
    nodes.length > 0
      ? [
          nodes.reduce((s, n) => s + n.latitude, 0) / nodes.length,
          nodes.reduce((s, n) => s + n.longitude, 0) / nodes.length,
        ]
      : [18.5204, 73.8567]; // fallback: Pune

  const positions = nodes.map((n) => [n.latitude, n.longitude]);

  // Build polylines for edges
  const edgeLines = edges
    .map((e) => {
      const from = nodeMap[e.fromNode?._id || e.fromNode];
      const to = nodeMap[e.toNode?._id || e.toNode];
      if (!from || !to) return null;

      // Check if AI prediction exists for this edge
      const edgeId = e._id || e.id;
      const pred = predictions.find((p) => p.edgeId === edgeId || p.road_id === edgeId);
      const density = pred ? pred.predicted_congestion : e.trafficDensity;
      const isPredicted = !!pred;

      return {
        positions: [
          [from.latitude, from.longitude],
          [to.latitude, to.longitude],
        ],
        color: getTrafficColor(density),
        density: e.trafficDensity,
        predictedDensity: pred?.predicted_congestion,
        congestionLevel: pred?.congestion_level,
        label: `${from.name} ↔ ${to.name}`,
        isPredicted,
      };
    })
    .filter(Boolean);

  // Route polyline (blue, thicker)
  const routePositions = routePath.map((p) => [p.latitude, p.longitude]);

  return (
    <div className="map-container">
      <MapContainer
        center={centre}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds positions={positions} />

        {/* Edge lines coloured by traffic */}
        {edgeLines.map((line, i) => (
          <Polyline
            key={`edge-${i}`}
            positions={line.positions}
            pathOptions={{ color: line.color, weight: 4, opacity: 0.7 }}
          >
            <Popup>
              {line.label}
              <br />
              Traffic Density: {line.density}
              {line.isPredicted && (
                <>
                  <br />
                  🧠 Predicted: {line.predictedDensity?.toFixed(1)} ({line.congestionLevel})
                </>
              )}
            </Popup>
          </Polyline>
        ))}

        {/* Optimized route overlay */}
        {routePositions.length > 1 && (
          <Polyline
            positions={routePositions}
            pathOptions={{
              color: '#3498db',
              weight: 6,
              opacity: 0.9,
              dashArray: '10 6',
            }}
          />
        )}

        {/* Node markers */}
        {nodes.map((node) => (
          <Marker
            key={node._id}
            position={[node.latitude, node.longitude]}
          >
            <Popup>
              <strong>{node.name}</strong>
              <br />
              ({node.latitude.toFixed(4)}, {node.longitude.toFixed(4)})
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default TrafficMap;
