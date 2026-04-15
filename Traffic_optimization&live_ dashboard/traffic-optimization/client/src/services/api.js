import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

// ─── Attach JWT token to requests if available ───────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Handle 401 responses (expired/invalid token) ────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      // Only redirect if not already on login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth APIs ───────────────────────────────────────────────
export const loginAdmin = (data) => api.post('/auth/login', data);

// ─── Node APIs ───────────────────────────────────────────────
export const fetchNodes = () => api.get('/nodes');
export const createNode = (data) => api.post('/nodes', data);

// ─── Edge APIs ───────────────────────────────────────────────
export const fetchEdges = () => api.get('/edges');
export const createEdge = (data) => api.post('/edges', data);

// ─── Traffic APIs ────────────────────────────────────────────
export const updateTraffic = (data) => api.put('/traffic/update', data);
export const fetchTrafficStats = () => api.get('/traffic/stats');
export const fetchTrafficHistory = (params) =>
  api.get('/traffic/history', { params });

// ─── AI / Prediction APIs ────────────────────────────────────
export const predictTraffic = (edgeId) =>
  api.post('/traffic/predict', { edgeId });
export const predictAllTraffic = () => api.post('/traffic/predict/all');
export const detectAnomaly = (edgeId) =>
  api.post('/traffic/anomaly', { edgeId });
export const fetchAiHealth = () => api.get('/traffic/ai/health');

// ─── Route API ───────────────────────────────────────────────
export const fetchOptimalRoute = (source, destination, useAi = false) =>
  api.get('/route', { params: { source, destination, useAi } });

export default api;
