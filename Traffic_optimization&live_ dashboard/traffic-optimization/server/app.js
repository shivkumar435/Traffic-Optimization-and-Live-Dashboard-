const express = require('express');
const cors = require('cors');
const nodeRoutes = require('./routes/node.routes');
const edgeRoutes = require('./routes/edge.routes');
const trafficRoutes = require('./routes/traffic.routes');
const routeRoutes = require('./routes/route.routes');
const authRoutes = require('./routes/auth.routes');
const aiRoutes = require('./routes/ai.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ─── Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Chrome DevTools well-known endpoint (suppress 404 & CSP) ─
app.get('/.well-known/appspecific/com.chrome.devtools.json', (_req, res) => {
  res.removeHeader('Content-Security-Policy');
  res.status(200).json({});
});

// ─── Root endpoint ───────────────────────────────────────────
app.get('/', (_req, res) => {
  res.json({
    message: 'Traffic Optimization API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      nodes: '/api/nodes',
      edges: '/api/edges',
      traffic: '/api/traffic',
      ai_predict: '/api/traffic/predict',
      ai_anomaly: '/api/traffic/anomaly',
      route: '/api/route',
      auth: '/api/auth/login',
    },
  });
});

// ─── API Routes ──────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/nodes', nodeRoutes);
app.use('/api/edges', edgeRoutes);
app.use('/api/traffic', trafficRoutes);
app.use('/api/traffic', aiRoutes);
app.use('/api/route', routeRoutes);

// ─── Health Check ────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ─── Global Error Handler ────────────────────────────────────
app.use(errorHandler);

module.exports = app;
