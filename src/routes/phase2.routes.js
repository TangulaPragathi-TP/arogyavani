'use strict';

const express = require('express');

const router = express.Router();

const PHASE2_MODULES = Object.freeze({
  symptoms: {
    name: 'Basic Symptom Guidance',
    status: 'planned',
    description:
      'Architecture reserved for safe, non-diagnostic symptom guidance with emergency escalation.',
  },
  programmes: {
    name: 'Government Medical Programmes & Vaccination',
    status: 'planned',
    description:
      'Architecture reserved for verified government health scheme and vaccination schedules.',
  },
  medicines: {
    name: 'Medicine Information',
    status: 'planned',
    description:
      'Architecture reserved for general, non-prescriptive medicine reference information.',
  },
  history: {
    name: 'Patient History & Doctor-Visit Summaries',
    status: 'planned',
    description:
      'Architecture reserved for explicit opt-in patient history and exportable visit summaries with deletion controls.',
  },
});

/**
 * GET /api/phase2
 * Transparently lists planned Phase 2 modules without pretending they are live.
 */
router.get('/', (_req, res) => {
  res.status(200).json({
    ok: true,
    phase: 2,
    operational: false,
    message:
      'These modules are architecturally reserved for Phase 2 and are NOT currently operational.',
    modules: PHASE2_MODULES,
  });
});

/**
 * ALL /api/phase2/:module
 * Returns HTTP 501 Not Implemented for any planned Phase 2 feature request.
 */
router.all('/:module', (req, res) => {
  const key = String(req.params.module || '').toLowerCase();
  const moduleInfo = PHASE2_MODULES[key];

  if (!moduleInfo) {
    return res.status(404).json({
      ok: false,
      error: 'Unknown Phase 2 module.',
      availablePlannedModules: Object.keys(PHASE2_MODULES),
    });
  }

  return res.status(501).json({
    ok: false,
    status: 'planned',
    phase: 2,
    module: key,
    name: moduleInfo.name,
    message: `${moduleInfo.name} is planned for Phase 2 and is not yet implemented.`,
  });
});

module.exports = router;
