import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

/**
 * TrafficChart — bar chart showing traffic density per road segment.
 *
 * Props:
 *   edges — array of { from, to, trafficDensity }
 */
const TrafficChart = ({ edges = [] }) => {
  const labels = edges.map((e) => `${e.from} → ${e.to}`);
  const densities = edges.map((e) => e.trafficDensity);

  // Colour each bar by traffic level
  const backgroundColors = densities.map((d) => {
    if (d <= 30) return 'rgba(39, 174, 96, 0.7)';
    if (d <= 60) return 'rgba(243, 156, 18, 0.7)';
    return 'rgba(231, 76, 60, 0.7)';
  });

  const data = {
    labels,
    datasets: [
      {
        label: 'Traffic Density',
        data: densities,
        backgroundColor: backgroundColors,
        borderRadius: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: {
        display: true,
        text: 'Traffic Density by Road Segment',
        font: { size: 16 },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        title: { display: true, text: 'Density (0–100)' },
      },
    },
  };

  if (edges.length === 0) {
    return <p className="loading">No traffic data available.</p>;
  }

  return (
    <div className="chart-container">
      <Bar data={data} options={options} />
    </div>
  );
};

export default TrafficChart;
