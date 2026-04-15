import React, { useState } from 'react';

/**
 * Returns CSS class based on traffic density level.
 */
const densityClass = (d) => {
  if (d <= 30) return 'traffic-low';
  if (d <= 60) return 'traffic-medium';
  return 'traffic-high';
};

/**
 * AdminTable — table of all road segments with inline traffic density
 * controls (slider + update button) for each row.
 *
 * Props:
 *   edges      — array of { id, from, to, distance, trafficDensity, weight }
 *   onUpdate   — callback(edgeId, newDensity)
 *   updating   — edgeId currently being updated (spinner indicator)
 */
const AdminTable = ({ edges = [], onUpdate, updating }) => {
  // Local state tracks slider values per edge
  const [sliders, setSliders] = useState({});

  const getSliderValue = (edgeId, current) =>
    sliders[edgeId] !== undefined ? sliders[edgeId] : current;

  const handleSliderChange = (edgeId, value) => {
    setSliders((prev) => ({ ...prev, [edgeId]: Number(value) }));
  };

  if (edges.length === 0) {
    return <p className="loading">No road segments found. Seed the database first.</p>;
  }

  return (
    <div className="table-wrapper">
    <table className="traffic-table admin-table">
      <thead>
        <tr>
          <th>From</th>
          <th>To</th>
          <th>Distance (km)</th>
          <th>Current Density</th>
          <th>Current Weight</th>
          <th>New Density</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {edges.map((e) => {
          const sliderVal = getSliderValue(e.id, e.trafficDensity);
          const isUpdating = updating === e.id;
          const changed = sliderVal !== e.trafficDensity;

          return (
            <tr key={e.id}>
              <td>{e.from}</td>
              <td>{e.to}</td>
              <td>{e.distance}</td>
              <td className={densityClass(e.trafficDensity)}>
                {e.trafficDensity}
              </td>
              <td>{e.weight}</td>
              <td className="slider-cell">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderVal}
                  onChange={(ev) => handleSliderChange(e.id, ev.target.value)}
                  className="density-slider"
                />
                <span className={`slider-value ${densityClass(sliderVal)}`}>
                  {sliderVal}
                </span>
              </td>
              <td>
                <button
                  className={`admin-update-btn ${changed ? 'changed' : ''}`}
                  disabled={isUpdating || !changed}
                  onClick={() => onUpdate(e.id, sliderVal)}
                >
                  {isUpdating ? '⏳' : 'Update'}
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
    </div>
  );
};

export default AdminTable;
