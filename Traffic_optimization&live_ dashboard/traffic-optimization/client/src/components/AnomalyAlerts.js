import React from 'react';

/**
 * AnomalyAlerts — displays real-time anomaly notifications from the AI engine.
 *
 * Props:
 *   alerts — array of { edgeId, fromNode, toNode, anomalyScore, message, timestamp }
 */
const AnomalyAlerts = ({ alerts = [] }) => {
  if (alerts.length === 0) {
    return null;
  }

  return (
    <div className="card anomaly-alerts-card">
      <h3>⚠️ Congestion Anomaly Alerts</h3>
      <div className="anomaly-list">
        {alerts.map((alert, i) => (
          <div key={`${alert.edgeId}-${i}`} className="anomaly-item">
            <div className="anomaly-icon">⚠️</div>
            <div className="anomaly-content">
              <strong>{alert.fromNode} → {alert.toNode}</strong>
              <p>{alert.message}</p>
              <span className="anomaly-time">
                {new Date(alert.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <div className="anomaly-score">
              Score: {alert.anomalyScore?.toFixed(3)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AnomalyAlerts;
