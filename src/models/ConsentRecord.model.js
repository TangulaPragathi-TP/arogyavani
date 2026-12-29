'use strict';

const mongoose = require('mongoose');

/**
 * Consent-gated record schema prepared for Phase 2 opt-in features.
 * Default app behavior NEVER creates documents here automatically.
 * Stores only a SHA-256 hash of the user's opaque deletion token.
 */
const consentRecordSchema = new mongoose.Schema(
  {
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    consentGiven: {
      type: Boolean,
      required: true,
      default: false,
    },
    purpose: {
      type: String,
      required: true,
      enum: ['patient_history', 'doctor_visit_summary'],
    },
    consentAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    // Reserved for Phase 2 explicit opt-in summaries (always empty in Phase 1)
    summaries: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  {
    versionKey: false,
    timestamps: false,
  }
);

module.exports =
  mongoose.models.ConsentRecord || mongoose.model('ConsentRecord', consentRecordSchema);
