/**
 * Seed Script — populates the database with nodes and edges
 * representing the Pune district road network.
 *
 * Usage:  node seed/seed.js
 *
 * 40 Locations across Pune District — covering city core,
 * suburbs, IT hubs, cantonment, and outer talukas.
 *
 * 60+ Edges with realistic distances and traffic densities.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Node = require('../models/Node');
const Edge = require('../models/Edge');

const NODES = [
  // ─── Central Pune ─────────────────────────────────────────
  { name: 'Shivajinagar',        latitude: 18.5308, longitude: 73.8475 },
  { name: 'Deccan Gymkhana',     latitude: 18.5195, longitude: 73.8403 },
  { name: 'Swargate',            latitude: 18.5018, longitude: 73.8636 },
  { name: 'Pune Station',        latitude: 18.5285, longitude: 73.8743 },
  { name: 'Sadashiv Peth',       latitude: 18.5130, longitude: 73.8500 },
  { name: 'Narayan Peth',        latitude: 18.5172, longitude: 73.8565 },
  { name: 'Kasba Peth',          latitude: 18.5150, longitude: 73.8610 },
  { name: 'Budhwar Peth',        latitude: 18.5170, longitude: 73.8615 },

  // ─── West Pune ────────────────────────────────────────────
  { name: 'Kothrud',             latitude: 18.5074, longitude: 73.8077 },
  { name: 'Baner',               latitude: 18.5590, longitude: 73.7868 },
  { name: 'Aundh',               latitude: 18.5580, longitude: 73.8077 },
  { name: 'Wakad',               latitude: 18.5942, longitude: 73.7628 },
  { name: 'Hinjewadi',           latitude: 18.5912, longitude: 73.7390 },
  { name: 'Bavdhan',             latitude: 18.5150, longitude: 73.7780 },
  { name: 'Pashan',              latitude: 18.5360, longitude: 73.7930 },
  { name: 'Warje',               latitude: 18.4880, longitude: 73.8050 },
  { name: 'Karve Nagar',         latitude: 18.4960, longitude: 73.8170 },

  // ─── East Pune ────────────────────────────────────────────
  { name: 'Viman Nagar',         latitude: 18.5679, longitude: 73.9143 },
  { name: 'Kharadi',             latitude: 18.5520, longitude: 73.9400 },
  { name: 'Hadapsar',            latitude: 18.5089, longitude: 73.9260 },
  { name: 'Magarpatta',          latitude: 18.5133, longitude: 73.9270 },
  { name: 'Koregaon Park',       latitude: 18.5362, longitude: 73.8930 },
  { name: 'Kalyani Nagar',       latitude: 18.5465, longitude: 73.9020 },
  { name: 'Mundhwa',             latitude: 18.5358, longitude: 73.9310 },
  { name: 'Wagholi',             latitude: 18.5800, longitude: 73.9750 },
  { name: 'Lohegaon',            latitude: 18.5900, longitude: 73.9230 },

  // ─── South Pune ───────────────────────────────────────────
  { name: 'Katraj',              latitude: 18.4529, longitude: 73.8652 },
  { name: 'Bibwewadi',           latitude: 18.4780, longitude: 73.8620 },
  { name: 'Kondhwa',             latitude: 18.4670, longitude: 73.8890 },
  { name: 'NIBM',                latitude: 18.4700, longitude: 73.9050 },
  { name: 'Undri',               latitude: 18.4530, longitude: 73.9070 },
  { name: 'Dhankawadi',          latitude: 18.4610, longitude: 73.8510 },

  // ─── North / Pimpri-Chinchwad ─────────────────────────────
  { name: 'Pimpri',              latitude: 18.6298, longitude: 73.7997 },
  { name: 'Chinchwad',           latitude: 18.6395, longitude: 73.7856 },
  { name: 'Nigdi',               latitude: 18.6519, longitude: 73.7709 },
  { name: 'Akurdi',              latitude: 18.6480, longitude: 73.7630 },
  { name: 'Ravet',               latitude: 18.6444, longitude: 73.7381 },

  // ─── Outer Pune District ──────────────────────────────────
  { name: 'Talegaon',            latitude: 18.7350, longitude: 73.6760 },
  { name: 'Lonavala',            latitude: 18.7546, longitude: 73.4062 },
  { name: 'Chakan',              latitude: 18.7610, longitude: 73.8600 },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing data
    await Node.deleteMany({});
    await Edge.deleteMany({});
    console.log('Cleared existing nodes and edges.');

    // Insert nodes
    const createdNodes = await Node.insertMany(NODES);
    console.log(`Inserted ${createdNodes.length} nodes.`);

    // Create a name → id map for convenience
    const map = {};
    createdNodes.forEach((n) => (map[n.name] = n._id));

    // Define edges: [from, to, distance (km), trafficDensity (0-100)]
    const EDGES = [
      // ─── Central Pune core ────────────────────────────────
      ['Shivajinagar',    'Deccan Gymkhana',    2,   25],
      ['Shivajinagar',    'Swargate',           3,   45],
      ['Shivajinagar',    'Pune Station',       2,   55],
      ['Deccan Gymkhana', 'Swargate',           2,   35],
      ['Deccan Gymkhana', 'Kothrud',            3,   20],
      ['Deccan Gymkhana', 'Sadashiv Peth',      1,   30],
      ['Sadashiv Peth',   'Narayan Peth',       1,   25],
      ['Narayan Peth',    'Kasba Peth',         1,   20],
      ['Kasba Peth',      'Budhwar Peth',       1,   30],
      ['Budhwar Peth',    'Swargate',           1,   40],
      ['Pune Station',    'Koregaon Park',      2,   50],
      ['Pune Station',    'Shivajinagar',       2,   55],

      // ─── Central → West ───────────────────────────────────
      ['Shivajinagar',    'Aundh',              6,   50],
      ['Shivajinagar',    'Kothrud',            5,   30],
      ['Kothrud',         'Warje',              3,   25],
      ['Kothrud',         'Karve Nagar',        2,   20],
      ['Kothrud',         'Bavdhan',            5,   35],
      ['Kothrud',         'Baner',              5,   40],
      ['Warje',           'Karve Nagar',        2,   15],
      ['Bavdhan',         'Pashan',             3,   30],
      ['Pashan',          'Aundh',              3,   35],
      ['Baner',           'Aundh',              3,   55],
      ['Baner',           'Wakad',              4,   60],
      ['Baner',           'Pashan',             3,   30],
      ['Baner',           'Bavdhan',            4,   35],
      ['Wakad',           'Hinjewadi',          5,   75],
      ['Aundh',           'Hinjewadi',         10,   70],

      // ─── Central → East ───────────────────────────────────
      ['Koregaon Park',   'Kalyani Nagar',      2,   45],
      ['Kalyani Nagar',   'Viman Nagar',        3,   55],
      ['Viman Nagar',     'Kharadi',            4,   65],
      ['Viman Nagar',     'Lohegaon',           3,   40],
      ['Kharadi',         'Mundhwa',            3,   50],
      ['Kharadi',         'Wagholi',            7,   45],
      ['Mundhwa',         'Hadapsar',           4,   55],
      ['Mundhwa',         'Magarpatta',         3,   40],
      ['Hadapsar',        'Magarpatta',         2,   30],
      ['Viman Nagar',     'Hadapsar',           6,   80],
      ['Shivajinagar',    'Viman Nagar',        8,   55],
      ['Lohegaon',        'Wagholi',            6,   35],

      // ─── South Pune ───────────────────────────────────────
      ['Swargate',        'Bibwewadi',          3,   40],
      ['Swargate',        'Katraj',             5,   40],
      ['Swargate',        'Hadapsar',           7,   50],
      ['Bibwewadi',       'Katraj',             3,   30],
      ['Bibwewadi',       'Kondhwa',            4,   35],
      ['Bibwewadi',       'Dhankawadi',         2,   25],
      ['Katraj',          'Dhankawadi',         2,   20],
      ['Katraj',          'Hadapsar',          10,   35],
      ['Kondhwa',         'NIBM',               3,   40],
      ['Kondhwa',         'Undri',              4,   30],
      ['NIBM',            'Undri',              3,   25],
      ['NIBM',            'Hadapsar',           5,   45],

      // ─── North / PCMC ─────────────────────────────────────
      ['Aundh',           'Pimpri',             6,   50],
      ['Wakad',           'Pimpri',             5,   55],
      ['Pimpri',          'Chinchwad',          3,   60],
      ['Chinchwad',       'Nigdi',              3,   45],
      ['Chinchwad',       'Akurdi',             2,   40],
      ['Nigdi',           'Akurdi',             2,   30],
      ['Akurdi',          'Ravet',              4,   35],
      ['Ravet',           'Hinjewadi',          6,   65],
      ['Wakad',           'Ravet',              4,   45],

      // ─── Outer district ───────────────────────────────────
      ['Nigdi',           'Talegaon',          15,   25],
      ['Talegaon',        'Lonavala',          35,   20],
      ['Ravet',           'Talegaon',          12,   20],
      ['Pimpri',          'Chakan',            18,   30],
      ['Chakan',          'Talegaon',          15,   15],
      ['Aundh',           'Viman Nagar',       12,   60],

      // ─── Cross-city links ─────────────────────────────────
      ['Kothrud',         'Swargate',           4,   25],
      ['Koregaon Park',   'Mundhwa',            4,   40],
      ['Warje',           'Bavdhan',            4,   25],
    ];

    for (const [from, to, distance, density] of EDGES) {
      await Edge.create({
        fromNode: map[from],
        toNode: map[to],
        distance,
        trafficDensity: density,
      });
    }

    console.log(`Inserted ${EDGES.length} edges.`);
    console.log('Seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
}

seed();
