import React, { useEffect, useState } from 'react';
import { fetchNodes, fetchEdges, fetchOptimalRoute } from '../services/api';
import TrafficMap from '../components/TrafficMap';
import SearchableSelect from '../components/SearchableSelect';
import socket from '../socket/socket';

/**
 * RoutePage — Route Optimization Panel.
 * Allows users to select source/destination nodes, run Dijkstra,
 * and view a detailed path summary with a map showing the route.
 */
const RoutePage = () => {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [routeInfo, setRouteInfo] = useState(null);
  const [routePath, setRoutePath] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [useAi, setUseAi] = useState(false);

  // Load nodes and edges
  useEffect(() => {
    loadData();
  }, []);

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

  // Auto-recalculate on traffic update if a route is shown
  useEffect(() => {
    const handler = () => {
      loadData();
      if (source && destination) {
        handleCalculate();
      }
    };
    socket.on('trafficUpdated', handler);
    return () => socket.off('trafficUpdated', handler);
  }, [source, destination]);

  const handleCalculate = async () => {
    if (!source || !destination) {
      setError('Select both source and destination.');
      return;
    }
    if (source === destination) {
      setError('Source and destination must differ.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await fetchOptimalRoute(source, destination, useAi);
      setRouteInfo(res.data.data);
      setRoutePath(res.data.data.path);
    } catch (err) {
      setError(err.response?.data?.message || 'Route calculation failed.');
      setRouteInfo(null);
      setRoutePath([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="page-title">Route Optimization Panel</h2>

      <div className="card">
        <h3>Find Shortest Path (Dijkstra's Algorithm)</h3>
        <div className="route-panel">
          <label>
            Source Intersection
            <SearchableSelect
              options={nodes.map((n) => ({ value: n.name, label: n.name }))}
              value={source}
              onChange={setSource}
              placeholder="Search location..."
            />
          </label>
          <label>
            Destination Intersection
            <SearchableSelect
              options={nodes.map((n) => ({ value: n.name, label: n.name }))}
              value={destination}
              onChange={setDestination}
              placeholder="Search location..."
            />
          </label>
          <button onClick={handleCalculate} disabled={loading}>
            {loading ? 'Calculating...' : 'Calculate Route'}
          </button>
          <label className="ai-toggle-label">
            <input
              type="checkbox"
              checked={useAi}
              onChange={(e) => setUseAi(e.target.checked)}
            />
            <span className="ai-toggle-text">🧠 AI-Optimized Route</span>
          </label>
        </div>

        {error && <p className="error-msg">{error}</p>}
      </div>

      {/* Map showing route */}
      <TrafficMap nodes={nodes} edges={edges} routePath={routePath} />

      {routeInfo && (
        <div className="card">
          <h3>
            Optimized Route Summary
            {routeInfo.aiOptimized && (
              <span className="ai-badge">🧠 AI-Optimized</span>
            )}
          </h3>
          <div className="route-summary">
            <p>
              <strong>From:</strong> {routeInfo.source}
            </p>
            <p>
              <strong>To:</strong> {routeInfo.destination}
            </p>
            <p>
              <strong>Optimal Path:</strong>{' '}
              {routeInfo.path.map((p) => p.name).join(' → ')}
            </p>
            <p>
              <strong>Total Distance:</strong> {routeInfo.totalDistance} km
            </p>
            <p>
              <strong>Total Weight (Cost):</strong> {routeInfo.totalWeight}
            </p>
            <p>
              <strong>Number of Hops:</strong> {routeInfo.hops}
            </p>
          </div>

          {/* Alternate (standard) route comparison when AI is active */}
          {routeInfo.aiOptimized && routeInfo.alternateRoute && (
            <div className="alternate-route-card">
              <h4>📍 Standard Route (Without AI)</h4>
              <div className="route-summary alternate">
                <p>
                  <strong>Path:</strong>{' '}
                  {routeInfo.alternateRoute.path.map((p) => p.name).join(' → ')}
                </p>
                <p>
                  <strong>Distance:</strong>{' '}
                  {routeInfo.alternateRoute.totalDistance} km
                </p>
                <p>
                  <strong>Weight:</strong>{' '}
                  {routeInfo.alternateRoute.totalWeight}
                </p>
                {routeInfo.totalWeight < routeInfo.alternateRoute.totalWeight && (
                  <p className="ai-savings">
                    ✅ AI route saves{' '}
                    {(
                      routeInfo.alternateRoute.totalWeight -
                      routeInfo.totalWeight
                    ).toFixed(2)}{' '}
                    cost units
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Step-by-step breakdown */}
          <h3 style={{ marginTop: '1.5rem' }}>Step-by-Step Path</h3>
          <div className="table-wrapper">
          <table className="traffic-table">
            <thead>
              <tr>
                <th>Step</th>
                <th>Intersection</th>
                <th>Latitude</th>
                <th>Longitude</th>
              </tr>
            </thead>
            <tbody>
              {routeInfo.path.map((p, i) => (
                <tr key={p.id}>
                  <td>{i + 1}</td>
                  <td>{p.name}</td>
                  <td>{p.latitude?.toFixed(4)}</td>
                  <td>{p.longitude?.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default RoutePage;
