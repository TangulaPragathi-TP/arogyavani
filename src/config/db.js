'use strict';

const mongoose = require('mongoose');

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastConnectionError = null;
let hasUriConfigured = false;

/**
 * Connects to MongoDB if a URI is provided.
 * Never throws or fakes a connection when MongoDB is not configured or unreachable.
 */
async function connectDatabase(mongodbUri) {
  if (!mongodbUri) {
    hasUriConfigured = false;
    lastConnectionError = null;
    return getDatabaseStatus();
  }

  hasUriConfigured = true;
  lastConnectionError = null;

  try {
    await mongoose.connect(mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
  } catch (error) {
    // Store only the high-level error message (never the URI/credentials).
    lastConnectionError = error && error.name ? error.name : 'ConnectionError';
  }

  return getDatabaseStatus();
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDatabaseStatus() {
  if (!hasUriConfigured && mongoose.connection.readyState === 0) {
    return {
      status: 'not_configured',
      connected: false,
      note: 'Set MONGODB_URI in .env to enable MongoDB (free tier: MongoDB Atlas M0).',
    };
  }

  const stateLabel = READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown';
  const isConnected = mongoose.connection.readyState === 1;

  if (!isConnected && lastConnectionError) {
    return {
      status: 'error',
      connected: false,
      errorType: lastConnectionError,
      note: 'Unable to reach MongoDB. Check MONGODB_URI and network access rules.',
    };
  }

  return {
    status: stateLabel,
    connected: isConnected,
  };
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
};
