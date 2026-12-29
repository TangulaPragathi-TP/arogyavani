'use strict';

const crypto = require('crypto');
const express = require('express');
const { getDatabaseStatus } = require('../config/db');
const ConsentRecord = require('../models/ConsentRecord.model');

const router = express.Router();

const ALLOWED_PURPOSES = new Set(['patient_history', 'doctor_visit_summary']);

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

/**
 * GET /api/privacy/policy
 * Transparently exposes AROGYAVANI's actual privacy defaults and DB readiness.
 */
router.get('/policy', (_req, res) => {
  const database = getDatabaseStatus();

  res.status(200).json({
    ok: true,
    defaults: {
      savesConversationsByDefault: false,
      savesMedicalReportsByDefault: false,
      savesUserLocationByDefault: false,
      logsSensitiveMedicalText: false,
      requiresExplicitConsent: true,
      browserLocalStorageKeys: ['arogyavani_lang (UI language preference only)'],
    },
    consentStorageReady: Boolean(database.connected),
    databaseStatus: database.status,
  });
});

/**
 * POST /api/privacy/consent
 * Records explicit opt-in consent ONLY when MongoDB is genuinely connected.
 * Returns HTTP 503 honestly when MongoDB is not configured/connected.
 */
router.post('/consent', async (req, res) => {
  const consent = req.body && req.body.consent;
  const purpose = req.body && req.body.purpose;

  if (consent !== true) {
    return res.status(400).json({
      ok: false,
      error: 'Explicit consent (consent: true) is required before storing any record.',
    });
  }

  if (!ALLOWED_PURPOSES.has(purpose)) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid purpose. Allowed values: patient_history, doctor_visit_summary.',
    });
  }

  const database = getDatabaseStatus();
  if (!database.connected) {
    return res.status(503).json({
      ok: false,
      status: 'database_not_connected',
      error:
        'Cannot record consent because MongoDB is not connected. Set MONGODB_URI in .env to enable opt-in storage.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = hashToken(rawToken);

  await ConsentRecord.create({
    tokenHash,
    consentGiven: true,
    purpose,
    consentAt: new Date(),
  });

  return res.status(201).json({
    ok: true,
    consentGiven: true,
    purpose,
    deletionToken: rawToken,
    note: 'Keep this token safely if you want to delete your consent record later via DELETE /api/privacy/data.',
  });
});

/**
 * DELETE /api/privacy/data
 * Permanently deletes stored consent/history records associated with the caller's token.
 */
router.delete('/data', async (req, res) => {
  const headerToken = req.get('x-privacy-token');
  const bodyToken = req.body && req.body.token;
  const rawToken = String(headerToken || bodyToken || '').trim();

  if (!rawToken || rawToken.length < 16) {
    return res.status(400).json({
      ok: false,
      error: 'Provide a valid deletion token (body.token or x-privacy-token header).',
    });
  }

  const database = getDatabaseStatus();
  if (!database.connected) {
    return res.status(503).json({
      ok: false,
      status: 'database_not_connected',
      error: 'MongoDB is not connected; no stored database records can be queried or deleted.',
    });
  }

  const result = await ConsentRecord.deleteOne({ tokenHash: hashToken(rawToken) });

  return res.status(200).json({
    ok: true,
    deleted: result.deletedCount > 0,
    deletedCount: result.deletedCount,
  });
});

module.exports = router;
module.exports.hashToken = hashToken;
