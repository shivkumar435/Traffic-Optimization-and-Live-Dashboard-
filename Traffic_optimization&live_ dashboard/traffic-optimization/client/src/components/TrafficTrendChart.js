import React, { useEffect, useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { fetchTrafficHistory } from '../services/api';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

/**
 * TrafficTrendChart — displays historical traffic density trends.
 * Supports toggling between last 24 hours and last 7 days.
 * Allows selecting a specific edge or viewing all (top 5).
 *
 * Props:
 *   edges — array of { id, from, to } from traffic stats
 */
const TrafficTrendChart = ({ edges: edgeList = [] }) => {
  const [range, setRange] = useState('24h');
  const [selectedEdge, setSelectedEdge] = useState('all');
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      setLoading(true);
      try {
        const now = new Date();
        const from = new Date();
        if (range === '24h') {
          from.setHours(from.getHours() - 24);
        } else {
          from.setDate(from.getDate() - 7);
        }

        const params = {
          from: from.toISOString(),
          to: now.toISOString(),
        };

        // Filter by specific edge if selected
        if (selectedEdge !== 'all') {
          params.edgeId = selectedEdge;
        }

        const res = await fetchTrafficHistory(params);

        const records = res.data.data;

        if (records.length === 0) {
          setChartData(null);
          setLoading(false);
          return;
        }

        // Group by edge and average density per time bucket
        const edgeMap = {};
        records.forEach((r) => {
          const edge = r.edgeId;
          const label = edge?.fromNode?.name && edge?.toNode?.name
            ? `${edge.fromNode.name} → ${edge.toNode.name}`
            : 'Unknown';
          if (!edgeMap[label]) edgeMap[label] = [];
          edgeMap[label].push({
            time: new Date(r.timestamp),
            density: r.trafficDensity,
          });
        });

        // Build chart datasets (limit to top 5 edges by record count)
        const sortedEdges = Object.entries(edgeMap)
          .sort((a, b) => b[1].length - a[1].length)
          .slice(0, 5);

        const colors = ['#e94560', '#0f3460', '#533483', '#27ae60', '#f39c12'];

        // Collect all unique timestamps for labels
        const allTimes = new Set();
        sortedEdges.forEach(([, data]) => {
          data.forEach((d) => allTimes.add(d.time.toLocaleString()));
        });
        const labels = [...allTimes].sort();

        const datasets = sortedEdges.map(([label, data], i) => {
          const timeMap = {};
          data.forEach((d) => {
            timeMap[d.time.toLocaleString()] = d.density;
          });

          return {
            label,
            data: labels.map((l) => timeMap[l] ?? null),
            borderColor: colors[i % colors.length],
            backgroundColor: colors[i % colors.length] + '33',
            tension: 0.3,
            spanGaps: true,
          };
        });

        setChartData({ labels, datasets });
      } catch (err) {
        console.error('Failed to load trend data:', err);
        setChartData(null);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [range, selectedEdge]);

  return (
    <div className="card">
      <div className="trend-header">
        <h3>Traffic Density Trends</h3>
        <div className="trend-controls">
          {/* Edge selector */}
          <select
            className="trend-select"
            value={selectedEdge}
            onChange={(e) => setSelectedEdge(e.target.value)}
          >
            <option value="all">All Roads (Top 5)</option>
            {edgeList.map((edge) => (
              <option key={edge.id} value={edge.id}>
                {edge.from} → {edge.to}
              </option>
            ))}
          </select>
          <div className="trend-btns">
          <button
            onClick={() => setRange('24h')}
            className={`trend-btn ${range === '24h' ? 'trend-btn--active' : 'trend-btn--inactive'}`}
          >
            Last 24h
          </button>
          <button
            onClick={() => setRange('7d')}
            className={`trend-btn ${range === '7d' ? 'trend-btn--active' : 'trend-btn--inactive'}`}
          >
            Last 7 Days
          </button>
          </div>
        </div>
      </div>

      {loading && <p className="loading">Loading trend data...</p>}

      {!loading && !chartData && (
        <p style={{ textAlign: 'center', color: '#888' }}>
          No historical data available for this period. Make some traffic updates to generate data.
        </p>
      )}

      {!loading && chartData && (
        <div className="chart-container">
          <Line
            data={chartData}
            options={{
              responsive: true,
              plugins: {
                legend: { position: 'bottom' },
                title: {
                  display: true,
                  text: `Traffic Density — ${range === '24h' ? 'Last 24 Hours' : 'Last 7 Days'}`,
                },
              },
              scales: {
                y: {
                  beginAtZero: true,
                  max: 100,
                  title: { display: true, text: 'Density (%)' },
                },
              },
            }}
          />
        </div>
      )}
    </div>
  );
};

export default TrafficTrendChart;
