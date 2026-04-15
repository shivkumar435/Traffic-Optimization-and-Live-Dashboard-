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

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

/**
 * PredictionChart — side-by-side comparison of current vs predicted congestion.
 *
 * Props:
 *   predictions — array of { from, to, currentDensity, predicted_congestion, congestion_level }
 */
const PredictionChart = ({ predictions = [] }) => {
  if (predictions.length === 0) {
    return <p className="loading">No prediction data available yet.</p>;
  }

  const labels = predictions.map((p) => `${p.from} → ${p.to}`);

  const data = {
    labels,
    datasets: [
      {
        label: 'Current Density',
        data: predictions.map((p) => p.currentDensity),
        backgroundColor: 'rgba(52, 152, 219, 0.7)',
        borderRadius: 4,
      },
      {
        label: 'Predicted (Next 15 min)',
        data: predictions.map((p) => p.predicted_congestion),
        backgroundColor: predictions.map((p) => {
          if (p.congestion_level === 'LOW') return 'rgba(39, 174, 96, 0.7)';
          if (p.congestion_level === 'MEDIUM') return 'rgba(243, 156, 18, 0.7)';
          return 'rgba(231, 76, 60, 0.7)';
        }),
        borderRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { position: 'top' },
      title: {
        display: true,
        text: 'Current vs Predicted Congestion (Next 15 min)',
        font: { size: 16 },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        title: { display: true, text: 'Congestion Level (0–100)' },
      },
    },
  };

  return (
    <div className="chart-container">
      <Bar data={data} options={options} />
    </div>
  );
};

export default PredictionChart;
