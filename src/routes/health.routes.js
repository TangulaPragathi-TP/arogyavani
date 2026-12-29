'use strict';

const express = require('express');
const env = require('../config/env');
const { getDatabaseStatus } = require('../config/db');
const pkg = require('../../package.json');

const router = express.Router();

/**
 * GET /api/health
 * Reports real runtime, database, and AI configuration status.
 * Never reports fake connectivity or exposes secrets.
 */
router.get('/', (_req, res) => {
  const database = getDatabaseStatus();
  const aiConfigured = Boolean(env.geminiApiKey);

  res.status(200).json({
    ok: true,
    service: 'AROGYAVANI',
    team: {
      id: 'AG077',
      name: 'VORTEX',
    },
    tagline: 'Speak once. Get a safe next step.',
    version: pkg.version,
    environment: env.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database,
    ai: {
      provider: 'google-gemini-free-tier',
      status: aiConfigured ? 'configured' : 'not_configured',
      model: env.geminiModel,
      note: aiConfigured
        ? 'API key is loaded on the backend. Live assistant endpoint arrives in Stage 4.'
        : 'Set GEMINI_API_KEY in .env (free tier via Google AI Studio) to enable AI answers in Stage 4.',
    },
  });
});

module.exports = router;
