# 🚦 Traffic Optimization and Live Dashboard

> A full-stack **MERN** application demonstrating **real-world traffic route optimization** using **Graph Theory (Dijkstra's Algorithm)** with a **real-time monitoring dashboard**, **JWT-based admin authentication**, and **historical traffic analytics**.

---

## 📋 Project Overview

This application models a city's road network as a **weighted graph G(V, E)** where intersections are vertices and roads are edges. It calculates the optimal route between any two intersections using **Dijkstra's shortest-path algorithm**, considering both physical distance and current traffic conditions. A live dashboard provides real-time analytics via **Socket.io**.

---

## 🏗️ Architecture

```
traffic-optimization/
│
├── server/                          # Backend (Node.js + Express)
│   ├── config/
│   │   └── db.js                    # MongoDB connection
│   ├── middleware/
│   │   ├── auth.middleware.js       # JWT authentication guard
│   │   ├── validate.middleware.js   # Input validation middleware
│   │   └── errorHandler.js         # Global error handler
│   ├── models/
│   │   ├── Node.js                  # Intersection schema
│   │   ├── Edge.js                  # Road schema with weight middleware
│   │   └── TrafficHistory.js        # Historical traffic snapshots
│   ├── controllers/
│   │   ├── auth.controller.js       # Admin login (JWT)
│   │   ├── node.controller.js       # Node CRUD
│   │   ├── edge.controller.js       # Edge CRUD
│   │   ├── traffic.controller.js    # Traffic updates, stats & history
│   │   └── route.controller.js      # Dijkstra route calculation
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── node.routes.js
│   │   ├── edge.routes.js
│   │   ├── traffic.routes.js
│   │   └── route.routes.js
│   ├── services/
│   │   ├── graph.service.js         # Adjacency list builder
│   │   └── dijkstra.service.js      # Dijkstra's algorithm
│   ├── tests/
│   │   └── api.test.js              # Jest + Supertest test suite
│   ├── seed/
│   │   └── seed.js                  # Sample data seeder
│   ├── app.js                       # Express app setup
│   ├── server.js                    # HTTP + Socket.io server
│   ├── .env                         # Environment variables
│   └── .env.example                 # Environment template
│
├── client/                          # Frontend (React.js)
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── components/
│       │   ├── Navbar.js            # Navigation bar (with auth links)
│       │   ├── ProtectedRoute.js    # Route guard for admin
│       │   ├── TrafficMap.js        # Leaflet interactive map
│       │   ├── TrafficChart.js      # Chart.js bar chart
│       │   ├── TrafficTrendChart.js # Historical trend line chart
│       │   ├── TrafficTable.js      # Edge data table
│       │   ├── StatsCards.js        # Dashboard stat cards
│       │   └── AdminTable.js        # Admin control table
│       ├── pages/
│       │   ├── HomePage.js          # Map + quick route finder
│       │   ├── RoutePage.js         # Route optimization panel
│       │   ├── DashboardPage.js     # Live dashboard + trend chart
│       │   ├── AdminPage.js         # Admin control panel (protected)
│       │   └── LoginPage.js         # Admin login page
│       ├── services/
│       │   └── api.js               # Axios API service (with JWT interceptor)
│       ├── socket/
│       │   └── socket.js            # Socket.io client
│       ├── App.js                   # Router setup
│       ├── index.js                 # Entry point
│       └── index.css                # Global styles
│
├── package.json                     # Root scripts (concurrent)
└── README.md
```

---

## 📚 Mathematical Model

The traffic network is represented as a weighted graph:

```
G(V, E)
```

| Symbol | Meaning |
|--------|---------|
| **V** | Set of intersections (nodes/vertices) |
| **E** | Set of roads (edges) |

### Edge Weight Formula

```
Weight = Distance + (TrafficDensity × DelayFactor)
```

- **Distance**: Physical road length in kilometres
- **TrafficDensity**: Real-time congestion level (0–100)
- **DelayFactor**: Configurable multiplier (default: 2, set via `DELAY_FACTOR` env var)

Higher traffic density increases the effective weight, making congested routes less attractive to the algorithm.

---

## ⚙️ Algorithm — Dijkstra's Shortest Path

### How it works

1. Initialise distances to all nodes as ∞, source as 0
2. Use a **min-heap priority queue** for O((V+E) log V) performance
3. For each unvisited node with the smallest distance:
   - Mark as visited
   - Relax all neighbouring edges
4. Reconstruct the path from the predecessor map

### Returns

- **Shortest path** (ordered list of intersections)
- **Total distance** (sum of physical distances)
- **Total weight** (sum of effective weights including traffic)

---

## 🔌 API Documentation

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Admin login — returns JWT token |

**POST body:**
```json
{ "username": "admin", "password": "admin123" }
```

**Response:**
```json
{ "success": true, "data": { "token": "eyJhbG...", "username": "admin" } }
```

**Authentication Flow:**
1. POST `/api/auth/login` with credentials
2. Store the returned JWT token
3. Include in subsequent requests: `Authorization: Bearer <token>`
4. Token expires after 8 hours

### Nodes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/nodes` | Create a new intersection |
| GET | `/api/nodes` | List all intersections |
| GET | `/api/nodes/:id` | Get a single intersection |

**POST body:**
```json
{ "name": "MG Road", "latitude": 12.9716, "longitude": 77.5946 }
```

### Edges

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/edges` | Create a new road |
| GET | `/api/edges` | List all roads |

**POST body:**
```json
{ "fromNode": "<nodeId>", "toNode": "<nodeId>", "distance": 5, "trafficDensity": 30 }
```

### Traffic

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| PUT | `/api/traffic/update` | 🔐 Required | Update traffic density on a road |
| GET | `/api/traffic/stats` | — | Get dashboard statistics |
| GET | `/api/traffic/history` | — | Get historical traffic analytics |

**PUT body (protected):**
```json
{ "edgeId": "<edgeId>", "trafficDensity": 75 }
```

**History query params:**
| Param | Type | Description |
|-------|------|-------------|
| `edgeId` | ObjectId | Filter by specific edge (optional) |
| `from` | ISO date | Start of date range (optional) |
| `to` | ISO date | End of date range (optional) |

**Example:**
```
GET /api/traffic/history?edgeId=64f...&from=2024-01-01T00:00:00Z&to=2024-01-31T23:59:59Z
```

### Route

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/route?source=<name>&destination=<name>` | Calculate optimal route |

### Protected Endpoints

The following endpoints require a valid JWT token in the `Authorization` header:

| Endpoint | Required Role |
|----------|--------------|
| `PUT /api/traffic/update` | Admin |

Unauthorized requests return:
```json
{ "success": false, "message": "Access denied. No token provided.", "errorCode": "AUTH_ERROR" }
```

### Real-Time Events (Socket.io)

| Event | Direction | Description |
|-------|-----------|-------------|
| `trafficUpdated` | Server → Client | Emitted when any edge's traffic density changes |

---

## 🚀 Setup & Installation

### Prerequisites

- **Node.js** v18+
- **MongoDB** (local or Atlas)
- **npm** or **yarn**

### 1. Clone & Install

```bash
# From the project root
cd traffic-optimization

# Install all dependencies (server + client)
npm install
```

### 2. Configure Environment

Copy and edit the environment template:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```
PORT=5000
MONGO_URI=mongodb://localhost:27017/traffic-optimization
JWT_SECRET=your_secure_secret_here
DELAY_FACTOR=2
NODE_ENV=development
```

**Environment Variables:**

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 5000) |
| `MONGO_URI` | **Yes** | MongoDB connection string |
| `JWT_SECRET` | **Yes** | Secret key for JWT signing — change in production |
| `DELAY_FACTOR` | No | Traffic weight multiplier (default: 2) |
| `NODE_ENV` | No | `development` or `production` |

> ⚠️ The server will **fail to start** if `MONGO_URI` or `JWT_SECRET` is missing.

### 3. Seed the Database

```bash
cd server
node seed/seed.js
```

### 4. Run the Application

```bash
# From the project root — runs backend + frontend concurrently
npm run dev
```

- Backend: `http://localhost:5000`
- Frontend: `http://localhost:3000`

### 5. Run Tests

```bash
cd server
node ./node_modules/jest/bin/jest.js --runInBand --forceExit --detectOpenHandles
```

Or if `npx` works in your environment:
```bash
cd server
npm test
```

**Test Coverage:**
- Route optimization success case
- Invalid input returns 400
- Unauthorized traffic update returns 401
- Auth login (valid, invalid, missing fields)
- Traffic update recalculates weight & creates history
- Duplicate edge prevention
- Traffic history filtering

---

## 🖥 Frontend Pages

### 1. Home Page (Map)
- Interactive Leaflet map with all intersections and roads
- Roads colour-coded: 🟢 Green (low) | 🟡 Yellow (medium) | 🔴 Red (high)
- Quick route finder with optimized path overlay

### 2. Route Optimization Panel
- Dropdown selectors for source and destination
- Calculates and displays path summary with step-by-step breakdown
- Auto-refreshes when traffic changes

### 3. Live Traffic Dashboard
- Key metric cards (total roads, avg density, congestion %, avg travel cost)
- Bar chart of traffic density per road segment
- **Traffic Density Trends** — line chart with 24h / 7-day toggle
- Tabular detail view of all edges
- Real-time updates via WebSocket

### 4. Login Page
- Admin login form with username/password
- Default credentials: `admin` / `admin123`
- Stores JWT in localStorage on success

### 5. Admin Control Panel (Protected)
- Requires authentication — redirects to `/login` if not logged in
- View all road segments with current density & weight
- Slider + button to update trafficDensity per edge
- Real-time Socket.io listener auto-refreshes data

---

## 🔮 Future Enhancements

- **A\* Algorithm** for heuristic-based optimization
- **Role-based access control** with database-backed users
- **Traffic prediction** using ML models
- **Multiple shortest paths** (k-shortest paths)
- **Mobile-responsive** PWA version
- **Docker** containerization for deployment
- **Load testing** and performance benchmarking

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js, Leaflet.js, Chart.js, Socket.io Client |
| Backend | Node.js, Express.js, Socket.io |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Algorithm | Dijkstra's Shortest Path |
| Real-Time | WebSocket (Socket.io) |
| Testing | Jest, Supertest, mongodb-memory-server |

---

## 📄 License

This project is developed for academic purposes.

---

*Built with ❤️ using the MERN Stack + Graph Theory*
