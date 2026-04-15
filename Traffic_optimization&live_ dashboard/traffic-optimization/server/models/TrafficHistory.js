const mongoose = require('mongoose');

/**
 * TrafficHistory Schema — stores historical traffic density snapshots.
 * Every traffic update creates a record for trend analytics.
 */
const trafficHistorySchema = new mongoose.Schema(
  {
    edgeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Edge',
      required: [true, 'edgeId is required'],
      index: true,
    },
    trafficDensity: {
      type: Number,
      required: [true, 'trafficDensity is required'],
      min: 0,
      max: 100,
    },
    weight: {
      type: Number,
      required: [true, 'weight is required'],
    },
    predictedCongestion: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    congestionLevel: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', null],
      default: null,
    },
    anomalyFlag: {
      type: Boolean,
      default: false,
    },
    anomalyScore: {
      type: Number,
      default: null,
    },
    vehicleCount: {
      type: Number,
      default: null,
      min: 0,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: false }
);

// Compound index for efficient queries by edgeId + time range
trafficHistorySchema.index({ edgeId: 1, timestamp: -1 });

module.exports = mongoose.model('TrafficHistory', trafficHistorySchema);
