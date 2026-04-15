import React, { useEffect, useState } from 'react';
import TrafficMap from '../components/TrafficMap';
import SearchableSelect from '../components/SearchableSelect';
import { fetchNodes, fetchEdges, fetchOptimalRoute } from '../services/api';
import socket from '../socket/socket';

/**
 * HomePage — Interactive map page.
 * Displays all nodes, edges (colour-coded by traffic), and
 * allows quick route calculation with the optimized path overlay.
 */
const HomePage = () => {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [routePath, setRoutePath] = useState([]);
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [routeInfo, setRouteInfo] = useState(null);
  const [error, setError] = useState('');

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  // Listen for real-time traffic updates
  useEffect(() => {
    socket.on('trafficUpdated', () => {
      loadData();
      // Recalculate route if one is already displayed
      if (source && destination) {
        calculateRoute();
      }
    });

    return () => socket.off('trafficUpdated');
  }, [source, destination]);

  const loadData = async () => {
    try {
      const [nodesRes, edgesRes] = await Promise.all([
        fetchNodes(),
        fetchEdges(),
      ]);
      setNodes(nodesRes.data.data);
      setEdges(edgesRes.data.data);
    } catch (err) {
      console.error('Failed to load data:', err);
    }
  };

  const calculateRoute = async () => {
    if (!source || !destination) {
      setError('Please select both source and destination.');
      return;
    }
    if (source === destination) {
      setError('Source and destination must be different.');
      return;
    }
    setError('');
    try {
      const res = await fetchOptimalRoute(source, destination);
      const data = res.data.data;
      setRoutePath(data.path);
      setRouteInfo(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Route calculation failed.');
      setRoutePath([]);
      setRouteInfo(null);
    }
  };

  return (
    <div>
      <h2 className="page-title">Interactive Traffic Map</h2>

      {/* Quick route selector */}
      <div className="card">
        <div className="route-panel">
          <label>
            Source
            <SearchableSelect
              options={nodes.map((n) => ({ value: n.name, label: n.name }))}
              value={source}
              onChange={setSource}
              placeholder="Search location..."
            />
          </label>
          <label>
            Destination
            <SearchableSelect
              options={nodes.map((n) => ({ value: n.name, label: n.name }))}
              value={destination}
              onChange={setDestination}
              placeholder="Search location..."
            />
          </label>
          <button onClick={calculateRoute}>Find Optimal Route</button>
        </div>

        {error && <p className="error-msg">{error}</p>}

        {routeInfo && (
          <div className="route-summary">
            <p>
              <strong>Route:</strong>{' '}
              {routeInfo.path.map((p) => p.name).join(' → ')}
            </p>
            <p>
              <strong>Total Distance:</strong> {routeInfo.totalDistance} km
            </p>
            <p>
              <strong>Total Weight:</strong> {routeInfo.totalWeight}
            </p>
            <p>
              <strong>Hops:</strong> {routeInfo.hops}
            </p>
          </div>
        )}
      </div>

      {/* Map */}
      <TrafficMap nodes={nodes} edges={edges} routePath={routePath} />

      {/* Legend */}
      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Legend</h3>
        <p>
          <span className="traffic-low">■</span> Low Traffic (0–30) &nbsp;
          <span className="traffic-medium">■</span> Medium Traffic (31–60) &nbsp;
          <span className="traffic-high">■</span> High Traffic (61–100) &nbsp;
          <span style={{ color: '#3498db', fontWeight: 700 }}>- -</span>{' '}
          Optimized Route
        </p>
      </div>
    </div>
  );
};

export default HomePage;
