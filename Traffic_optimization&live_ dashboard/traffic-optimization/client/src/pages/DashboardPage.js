import React, { useEffect, useState, useCallback } from 'react';
import StatsCards from '../components/StatsCards';
import TrafficChart from '../components/TrafficChart';
import TrafficTable from '../components/TrafficTable';
import TrafficTrendChart from '../components/TrafficTrendChart';
import PredictionChart from '../components/PredictionChart';
import AnomalyAlerts from '../components/AnomalyAlerts';
import AiStatsCards from '../components/AiStatsCards';
import { fetchTrafficStats, predictAllTraffic, fetchAiHealth } from '../services/api';
import socket from '../socket/socket';

/**
 * DashboardPage — Live Traffic Dashboard with AI Predictions.
 * Shows real-time statistics, AI predictions, anomaly alerts,
 * bar chart, trend chart, and edge table.
 * Auto-refreshes when traffic updates arrive via Socket.io.
 */
const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [trendKey, setTrendKey] = useState(0);
  
  // AI state
  const [predictions, setPredictions] = useState([]);
  const [anomalyAlerts, setAnomalyAlerts] = useState([]);
  const [aiStatus, setAiStatus] = useState('unavailable');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);

  const loadStats = async () => {
    try {
      const res = await fetchTrafficStats();
      setStats(res.data.data);
      setLastUpdate(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const checkAiHealth = useCallback(async () => {
    try {
      const res = await fetchAiHealth();
      setAiStatus(res.data.data.status === 'healthy' ? 'healthy' : 'unavailable');
    } catch {
      setAiStatus('unavailable');
    }
  }, []);

  const loadPredictions = useCallback(async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await predictAllTraffic();
      const data = res.data.data || [];
      setPredictions(data);
      if (data.length === 0) {
        setAiError('No prediction data returned. Make sure traffic edges exist in the database.');
      }
    } catch (err) {
      console.error('Prediction failed:', err);
      if (err.response?.status === 503) {
        setAiError('AI service is offline. Start the Python AI service on port 8000.');
      } else if (err.response?.status === 401) {
        setAiError('Authentication required. Please log in first.');
      } else {
        setAiError(err.response?.data?.message || 'Prediction failed. Check console for details.');
      }
    } finally {
      setAiLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    checkAiHealth();
  }, [checkAiHealth]);

  // Real-time refresh on traffic updates
  useEffect(() => {
    const handleTrafficUpdate = () => {
      loadStats();
      setTrendKey((k) => k + 1);
    };

    socket.on('trafficUpdated', handleTrafficUpdate);
    return () => socket.off('trafficUpdated', handleTrafficUpdate);
  }, []);

  // Listen for AI socket events
  useEffect(() => {
    const handleBulkPrediction = (data) => {
      if (data.predictions) {
        setPredictions(data.predictions);
      }
    };

    const handleAnomaly = (alert) => {
      setAnomalyAlerts((prev) => [alert, ...prev].slice(0, 10)); // keep last 10
    };

    const handlePredictionUpdate = (data) => {
      setPredictions((prev) => {
        const updated = prev.filter((p) => p.edgeId !== data.edgeId);
        return [...updated, data];
      });
    };

    socket.on('bulkPredictionUpdate', handleBulkPrediction);
    socket.on('anomalyAlert', handleAnomaly);
    socket.on('predictionUpdate', handlePredictionUpdate);

    return () => {
      socket.off('bulkPredictionUpdate', handleBulkPrediction);
      socket.off('anomalyAlert', handleAnomaly);
      socket.off('predictionUpdate', handlePredictionUpdate);
    };
  }, []);

  if (loading) {
    return <p className="loading">Loading dashboard...</p>;
  }

  return (
    <div>
      <div className="dashboard-title">
        <h2 className="page-title">Live Traffic Dashboard</h2>
        {lastUpdate && (
          <span className="last-update">Last updated: {lastUpdate}</span>
        )}
      </div>

      {/* Key stats */}
      {stats && (
        <StatsCards
          totalEdges={stats.totalEdges}
          avgDensity={stats.avgDensity}
          congestionPercent={stats.congestionPercent}
          avgTravelTime={stats.avgTravelTime}
        />
      )}

      {/* ─── AI Section ─────────────────────────────────────── */}
      <div className="card ai-section">
        <div className="ai-section-header">
          <h3>🧠 AI-Powered Traffic Insights</h3>
          <button
            className="ai-predict-btn"
            onClick={loadPredictions}
            disabled={aiLoading}
          >
            {aiLoading ? 'Predicting...' : '📊 Run Predictions'}
          </button>
        </div>

        {/* AI Stats */}
        <AiStatsCards predictions={predictions} aiServiceStatus={aiStatus} />

        {/* Error Message */}
        {aiError && (
          <div style={{
            background: '#fdebd0',
            border: '1px solid #f39c12',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            marginTop: '0.75rem',
            color: '#7d6608',
            fontSize: '0.9rem',
          }}>
            ⚠️ {aiError}
          </div>
        )}

        {/* Anomaly Alerts */}
        <AnomalyAlerts alerts={anomalyAlerts} />

        {/* Prediction Chart */}
        {predictions.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <PredictionChart predictions={predictions} />
          </div>
        )}

        {predictions.length > 0 && (
          <div className="prediction-table-wrapper" style={{ marginTop: '1rem' }}>
            <h4>Predicted Congestion (Next 15 Minutes)</h4>
            <div className="table-wrapper">
              <table className="traffic-table">
                <thead>
                  <tr>
                    <th>Road</th>
                    <th>Current</th>
                    <th>Predicted</th>
                    <th>Level</th>
                    <th>Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {predictions.map((p) => (
                    <tr key={p.edgeId || p.road_id}>
                      <td>{p.from} → {p.to}</td>
                      <td>{p.currentDensity}</td>
                      <td>{p.predicted_congestion?.toFixed(1)}</td>
                      <td>
                        <span
                          className={`congestion-badge congestion-${(
                            p.congestion_level || ''
                          ).toLowerCase()}`}
                        >
                          {p.congestion_level}
                        </span>
                      </td>
                      <td>{(p.confidence * 100)?.toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Bar chart */}
      <div className="card">
        <h3>Traffic Density Chart</h3>
        <TrafficChart edges={stats?.edges || []} />
      </div>

      {/* Trend chart */}
      <TrafficTrendChart key={trendKey} edges={stats?.edges || []} />

      {/* Table */}
      <div className="card">
        <h3>Road Segment Details</h3>
        <TrafficTable edges={stats?.edges || []} />
      </div>

      {/* Real-time indicator */}
      <div className="card" style={{ textAlign: 'center' }}>
        <p>
          <span className="realtime-dot" />
          Real-time updates active via WebSocket
        </p>
      </div>
    </div>
  );
};

export default DashboardPage;
