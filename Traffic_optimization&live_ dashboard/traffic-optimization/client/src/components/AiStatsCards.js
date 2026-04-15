import React from 'react';

/**
 * AiStatsCards — displays AI-specific metrics alongside existing stats.
 *
 * Props:
 *   predictions     — array of prediction results
 *   aiServiceStatus — 'healthy' | 'unavailable'
 */
const AiStatsCards = ({ predictions = [], aiServiceStatus = 'unavailable' }) => {
  const highCount = predictions.filter((p) => p.congestion_level === 'HIGH').length;
  const medCount = predictions.filter((p) => p.congestion_level === 'MEDIUM').length;
  const lowCount = predictions.filter((p) => p.congestion_level === 'LOW').length;

  const avgPredicted =
    predictions.length > 0
      ? Math.round(
          predictions.reduce((s, p) => s + p.predicted_congestion, 0) /
            predictions.length
        )
      : 0;

  const cards = [
    {
      label: 'AI Service',
      value: aiServiceStatus === 'healthy' ? '🟢 Online' : '🔴 Offline',
      className: 'ai-service-card',
    },
    {
      label: 'Predicted Avg',
      value: `${avgPredicted}%`,
      className: 'ai-avg-card',
    },
    {
      label: 'High Risk Roads',
      value: highCount,
      className: 'ai-high-card',
    },
    {
      label: 'Medium / Low',
      value: `${medCount} / ${lowCount}`,
      className: 'ai-med-card',
    },
  ];

  return (
    <div className="stats-grid ai-stats-grid">
      {cards.map((card) => (
        <div className={`stat-card ai-stat-card ${card.className}`} key={card.label}>
          <h4>{card.label}</h4>
          <div className="stat-value">{card.value}</div>
        </div>
      ))}
    </div>
  );
};

export default AiStatsCards;
