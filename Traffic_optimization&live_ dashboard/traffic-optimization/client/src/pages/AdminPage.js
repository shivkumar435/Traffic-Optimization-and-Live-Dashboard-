import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminTable from '../components/AdminTable';
import { fetchTrafficStats, updateTraffic } from '../services/api';
import socket from '../socket/socket';

/**
 * AdminPage — Admin Control Panel for managing traffic data in real time.
 *
 * Features:
 *   - View all road segments with current density & weight
 *   - Slider + button to update trafficDensity per edge
 *   - Real-time Socket.io listener auto-refreshes data
 *   - Admin dashboard metrics (total roads, most congested, avg density, socket status)
 */
const AdminPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null); // edgeId being updated
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [connected, setConnected] = useState(socket.connected);

  // ─── Load stats ────────────────────────────────────────────
  const loadStats = async () => {
    try {
      const res = await fetchTrafficStats();
      setStats(res.data.data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  // ─── Socket.io: real-time refresh + connection status ──────
  useEffect(() => {
    const onTrafficUpdated = () => loadStats();
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    socket.on('trafficUpdated', onTrafficUpdated);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    return () => {
      socket.off('trafficUpdated', onTrafficUpdated);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  // ─── Handle density update ─────────────────────────────────
  const handleUpdate = async (edgeId, newDensity) => {
    setUpdating(edgeId);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await updateTraffic({ edgeId, trafficDensity: newDensity });
      const edge = res.data.data;
      setSuccessMsg(
        `✅ Updated ${edge.fromNode.name} → ${edge.toNode.name} — density: ${edge.trafficDensity}, weight: ${edge.weight}`
      );
      // Stats will auto-refresh via the Socket.io event
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Update failed.');
    } finally {
      setUpdating(null);
    }
  };

  // ─── Derived admin metrics ─────────────────────────────────
  const mostCongested =
    stats?.edges?.length > 0
      ? stats.edges.reduce((max, e) =>
          e.trafficDensity > max.trafficDensity ? e : max
        )
      : null;

  if (loading) {
    return <p className="loading">Loading admin panel...</p>;
  }

  return (
    <div>
      <h2 className="page-title">🔐 Admin Control Panel</h2>

      {/* ─── Admin Metrics ──────────────────────────────────── */}
      <div className="stats-grid">
        <div className="stat-card">
          <h4>Total Roads</h4>
          <div className="stat-value">{stats?.totalEdges || 0}</div>
        </div>
        <div className="stat-card">
          <h4>Avg Traffic Density</h4>
          <div className="stat-value">{stats?.avgDensity || 0}%</div>
        </div>
        <div className="stat-card">
          <h4>Most Congested</h4>
          <div className="stat-value" style={{ fontSize: '1rem' }}>
            {mostCongested
              ? `${mostCongested.from} → ${mostCongested.to} (${mostCongested.trafficDensity})`
              : '—'}
          </div>
        </div>
        <div className="stat-card">
          <h4>Socket Status</h4>
          <div className="stat-value">
            <span className="realtime-dot" style={{ background: connected ? '#27ae60' : '#e74c3c' }} />
            {connected ? 'Connected' : 'Disconnected'}
          </div>
        </div>
      </div>

      {/* ─── Feedback messages ──────────────────────────────── */}
      {successMsg && <div className="success-msg">{successMsg}</div>}
      {errorMsg && <p className="error-msg">{errorMsg}</p>}

      {/* ─── Inline Traffic Control Table ──────────────────── */}
      <div className="card">
        <h3>Manage Road Traffic Density</h3>
        <p style={{ marginBottom: '1rem', color: '#666' }}>
          Adjust the slider and click <strong>Update</strong> to change traffic
          density. The weight will be recalculated automatically using{' '}
          <code>Weight = Distance + (Density × DelayFactor)</code>, and all
          connected clients will receive the update in real time.
        </p>
        <AdminTable
          edges={stats?.edges || []}
          onUpdate={handleUpdate}
          updating={updating}
        />
      </div>

      {/* ─── Info card ─────────────────────────────────────── */}
      <div className="card" style={{ textAlign: 'center', color: '#888' }}>
        <p>
          Changes made here propagate instantly to the <strong>Map</strong>,{' '}
          <strong>Route Finder</strong>, and <strong>Dashboard</strong> pages
          via WebSocket.
        </p>
      </div>
    </div>
  );
};

export default AdminPage;
