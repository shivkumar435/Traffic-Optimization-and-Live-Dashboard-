const mongoose = require('mongoose');

/**
 * Node Schema — represents an intersection (vertex) in the road network.
 * Each node has a unique name and geographic coordinates.
 */
const nodeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Node name is required'],
      unique: true,
      trim: true,
    },
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: -180,
      max: 180,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Node', nodeSchema);
