import React from 'react';

/**
 * StatsCards — displays key traffic metrics in a grid.
 *
 * Props:
 *   totalEdges        — number of road segments
 *   avgDensity        — average traffic density
 *   congestionPercent — % of roads with density > 60
 *   avgTravelTime     — average weight across all edges
 */
const StatsCards = ({
  totalEdges = 0,
  avgDensity = 0,
  congestionPercent = 0,
  avgTravelTime = 0,
}) => {
  const cards = [
    { label: 'Total Roads', value: totalEdges },
    { label: 'Avg Density', value: `${avgDensity}%` },
    { label: 'Congestion', value: `${congestionPercent}%` },
    { label: 'Avg Travel Cost', value: avgTravelTime },
  ];

  return (
    <div className="stats-grid">
      {cards.map((card) => (
        <div className="stat-card" key={card.label}>
          <h4>{card.label}</h4>
          <div className="stat-value">{card.value}</div>
        </div>
      ))}
    </div>
  );
};

export default StatsCards;
