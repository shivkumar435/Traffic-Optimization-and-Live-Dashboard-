const mongoose = require('mongoose');

/**
 * Edge Schema — represents a road (edge) between two intersections.
 *
 * Weight Formula:  weight = distance + (trafficDensity × DELAY_FACTOR)
 *
 * trafficDensity ranges from 0 (empty road) to 100 (fully congested).
 * Weight auto-updates via pre-save / pre-findOneAndUpdate middleware.
 */
const edgeSchema = new mongoose.Schema(
  {
    fromNode: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Node',
      required: [true, 'Source node (fromNode) is required'],
    },
    toNode: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Node',
      required: [true, 'Destination node (toNode) is required'],
    },
    distance: {
      type: Number,
      required: [true, 'Distance is required'],
      min: [0, 'Distance cannot be negative'],
    },
    trafficDensity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      max: 100,
    },
    weight: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// ─── Helper: compute weight ──────────────────────────────────
function computeWeight(distance, trafficDensity) {
  const delayFactor = parseFloat(process.env.DELAY_FACTOR) || 2;
  return distance + trafficDensity * delayFactor;
}

// ─── Pre-save middleware: auto-calculate weight ──────────────
edgeSchema.pre('save', function (next) {
  this.weight = computeWeight(this.distance, this.trafficDensity);
  next();
});

// ─── Pre-findOneAndUpdate middleware ─────────────────────────
edgeSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate();
  const density =
    update.trafficDensity ?? update.$set?.trafficDensity ?? null;
  const dist = update.distance ?? update.$set?.distance ?? null;

  // If both fields are available in the update, recalculate weight
  if (density !== null || dist !== null) {
    // We need the original doc to merge missing fields
    this.model.findOne(this.getFilter()).then((doc) => {
      if (doc) {
        const finalDist = dist ?? doc.distance;
        const finalDensity = density ?? doc.trafficDensity;
        const newWeight = computeWeight(finalDist, finalDensity);

        if (update.$set) {
          update.$set.weight = newWeight;
        } else {
          update.weight = newWeight;
        }
      }
      next();
    }).catch((err) => next(err));
  } else {
    next();
  }
});

module.exports = mongoose.model('Edge', edgeSchema);
