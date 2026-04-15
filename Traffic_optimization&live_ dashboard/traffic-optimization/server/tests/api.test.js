const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const jwt = require('jsonwebtoken');

// Set env vars before importing app
process.env.JWT_SECRET = 'test_jwt_secret';
process.env.DELAY_FACTOR = '2';

const app = require('../app');
const Node = require('../models/Node');
const Edge = require('../models/Edge');
const TrafficHistory = require('../models/TrafficHistory');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await Node.deleteMany({});
  await Edge.deleteMany({});
  await TrafficHistory.deleteMany({});
});

// Helper: generate valid admin JWT
const getAdminToken = () => {
  return jwt.sign(
    { username: 'admin', role: 'admin' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
};

// Helper: seed two nodes and one edge
const seedGraph = async () => {
  const nodeA = await Node.create({ name: 'NodeA', latitude: 18.5, longitude: 73.8 });
  const nodeB = await Node.create({ name: 'NodeB', latitude: 18.6, longitude: 73.9 });
  const edge = await Edge.create({
    fromNode: nodeA._id,
    toNode: nodeB._id,
    distance: 5,
    trafficDensity: 30,
  });
  return { nodeA, nodeB, edge };
};

// ─── 1. Route Optimization ──────────────────────────────────

describe('GET /api/route', () => {
  it('should return optimal route between two nodes', async () => {
    await seedGraph();
    const res = await request(app)
      .get('/api/route')
      .query({ source: 'NodeA', destination: 'NodeB' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.source).toBe('NodeA');
    expect(res.body.data.destination).toBe('NodeB');
    expect(res.body.data.path.length).toBeGreaterThanOrEqual(2);
    expect(res.body.data.totalDistance).toBeDefined();
    expect(res.body.data.totalWeight).toBeDefined();
  });

  it('should return 400 for missing query params', async () => {
    const res = await request(app).get('/api/route');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should return 400 for same source and destination', async () => {
    await seedGraph();
    const res = await request(app)
      .get('/api/route')
      .query({ source: 'NodeA', destination: 'NodeA' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ─── 2. Invalid Input Validation ─────────────────────────────

describe('Input Validation', () => {
  it('POST /api/nodes — should return 400 for missing name', async () => {
    const res = await request(app)
      .post('/api/nodes')
      .send({ latitude: 18.5, longitude: 73.8 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/edges — should return 400 for invalid ObjectId', async () => {
    const res = await request(app)
      .post('/api/edges')
      .send({ fromNode: 'invalid', toNode: 'invalid', distance: 5 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/edges — should return 400 for self-loop', async () => {
    const node = await Node.create({ name: 'X', latitude: 18.5, longitude: 73.8 });
    const res = await request(app)
      .post('/api/edges')
      .send({ fromNode: node._id.toString(), toNode: node._id.toString(), distance: 5 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('PUT /api/traffic/update — should return 400 for invalid edgeId', async () => {
    const token = getAdminToken();
    const res = await request(app)
      .put('/api/traffic/update')
      .set('Authorization', `Bearer ${token}`)
      .send({ edgeId: 'bad-id', trafficDensity: 50 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('PUT /api/traffic/update — should return 400 for density > 100', async () => {
    const token = getAdminToken();
    const { edge } = await seedGraph();
    const res = await request(app)
      .put('/api/traffic/update')
      .set('Authorization', `Bearer ${token}`)
      .send({ edgeId: edge._id.toString(), trafficDensity: 150 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ─── 3. Unauthorized Traffic Update ──────────────────────────

describe('PUT /api/traffic/update — Auth', () => {
  it('should return 401 without token', async () => {
    const { edge } = await seedGraph();
    const res = await request(app)
      .put('/api/traffic/update')
      .send({ edgeId: edge._id.toString(), trafficDensity: 50 });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('AUTH_ERROR');
  });

  it('should return 401 with invalid token', async () => {
    const { edge } = await seedGraph();
    const res = await request(app)
      .put('/api/traffic/update')
      .set('Authorization', 'Bearer invalid.token.here')
      .send({ edgeId: edge._id.toString(), trafficDensity: 50 });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('AUTH_ERROR');
  });
});

// ─── 4. Traffic Update — Weight Recalc & History ─────────────

describe('PUT /api/traffic/update — Success', () => {
  it('should update density, recalculate weight, and create history record', async () => {
    const token = getAdminToken();
    const { edge } = await seedGraph();

    const res = await request(app)
      .put('/api/traffic/update')
      .set('Authorization', `Bearer ${token}`)
      .send({ edgeId: edge._id.toString(), trafficDensity: 80 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.trafficDensity).toBe(80);

    // Weight = distance + trafficDensity * DELAY_FACTOR = 5 + 80*2 = 165
    expect(res.body.data.weight).toBe(165);

    // Verify TrafficHistory record was created
    const history = await TrafficHistory.find({ edgeId: edge._id });
    expect(history.length).toBe(1);
    expect(history[0].trafficDensity).toBe(80);
    expect(history[0].weight).toBe(165);
  });
});

// ─── 5. Auth Login ───────────────────────────────────────────

describe('POST /api/auth/login', () => {
  it('should return token for valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'admin123' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
  });

  it('should return 401 for invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'wrongpass' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('AUTH_ERROR');
  });

  it('should return 400 for missing fields', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ─── 6. Traffic History ──────────────────────────────────────

describe('GET /api/traffic/history', () => {
  it('should return history records', async () => {
    const token = getAdminToken();
    const { edge } = await seedGraph();

    // Create a traffic update to generate history
    await request(app)
      .put('/api/traffic/update')
      .set('Authorization', `Bearer ${token}`)
      .send({ edgeId: edge._id.toString(), trafficDensity: 60 });

    const res = await request(app).get('/api/traffic/history');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(1);
  });

  it('should filter by edgeId', async () => {
    const token = getAdminToken();
    const { edge } = await seedGraph();

    await request(app)
      .put('/api/traffic/update')
      .set('Authorization', `Bearer ${token}`)
      .send({ edgeId: edge._id.toString(), trafficDensity: 40 });

    const res = await request(app)
      .get('/api/traffic/history')
      .query({ edgeId: edge._id.toString() });
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  it('should return 400 for invalid edgeId', async () => {
    const res = await request(app)
      .get('/api/traffic/history')
      .query({ edgeId: 'not-valid' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ─── 7. Edge Duplicate Prevention ────────────────────────────

describe('POST /api/edges — Duplicates', () => {
  it('should prevent duplicate edges between same nodes', async () => {
    const nodeA = await Node.create({ name: 'A', latitude: 1, longitude: 1 });
    const nodeB = await Node.create({ name: 'B', latitude: 2, longitude: 2 });

    // First creation succeeds
    const res1 = await request(app)
      .post('/api/edges')
      .send({ fromNode: nodeA._id.toString(), toNode: nodeB._id.toString(), distance: 10 });
    expect(res1.status).toBe(201);

    // Duplicate should fail
    const res2 = await request(app)
      .post('/api/edges')
      .send({ fromNode: nodeA._id.toString(), toNode: nodeB._id.toString(), distance: 10 });
    expect(res2.status).toBe(409);

    // Reverse direction should also fail
    const res3 = await request(app)
      .post('/api/edges')
      .send({ fromNode: nodeB._id.toString(), toNode: nodeA._id.toString(), distance: 10 });
    expect(res3.status).toBe(409);
  });
});
