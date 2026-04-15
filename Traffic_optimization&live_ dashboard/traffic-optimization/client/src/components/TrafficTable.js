import React from 'react';

/**
 * Returns a CSS class based on traffic density level.
 */
const densityClass = (d) => {
  if (d <= 30) return 'traffic-low';
  if (d <= 60) return 'traffic-medium';
  return 'traffic-high';
};

/**
 * TrafficTable — tabular view of all road segments with traffic data.
 *
 * Props:
 *   edges — array of { from, to, distance, trafficDensity, weight }
 */
const TrafficTable = ({ edges = [] }) => {
  if (edges.length === 0) {
    return <p className="loading">No edges to display.</p>;
  }

  return (
    <div className="table-wrapper">
      <table className="traffic-table">
        <thead>
          <tr>
            <th>From</th>
            <th>To</th>
            <th>Distance (km)</th>
            <th>Traffic Density</th>
            <th>Weight</th>
          </tr>
        </thead>
        <tbody>
          {edges.map((e, i) => (
            <tr key={e.id || i}>
              <td>{e.from}</td>
              <td>{e.to}</td>
              <td>{e.distance}</td>
              <td className={densityClass(e.trafficDensity)}>
                {e.trafficDensity}
              </td>
              <td>{e.weight}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TrafficTable;
