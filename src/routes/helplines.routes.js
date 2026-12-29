'use strict';

const express = require('express');
const helplineData = require('../data/helplines.json');

const router = express.Router();

const CATEGORIES = Object.freeze([
  { id: 'all', label: { en: 'All', te: 'అన్నీ' } },
  { id: 'emergency', label: { en: 'Emergency', te: 'అత్యవసరం' } },
  { id: 'health', label: { en: 'Health Advice', te: 'ఆరోగ్య సలహా' } },
  { id: 'mental-health', label: { en: 'Mental Health', te: 'మానసిక ఆరోగ్యం' } },
  { id: 'poison', label: { en: 'Poison Control', te: 'విష నియంత్రణ' } },
  { id: 'women-child', label: { en: 'Women & Child', te: 'మహిళలు & పిల్లలు' } },
  { id: 'state', label: { en: 'AP & Telangana', te: 'AP & తెలంగాణ' } },
]);

/**
 * GET /api/helplines
 * Optional query parameters:
 *   - category: filter by category id (e.g. "emergency", "mental-health")
 *   - coverage: substring filter (e.g. "Andhra", "Telangana", "National")
 *   - q: search term matching number, English/Telugu name, or description
 */
router.get('/', (req, res) => {
  const category = String(req.query.category || '').trim().toLowerCase();
  const coverage = String(req.query.coverage || '').trim().toLowerCase();
  const query = String(req.query.q || '').trim().toLowerCase();

  let results = helplineData.helplines;

  if (category && category !== 'all') {
    results = results.filter((item) => item.category === category);
  }

  if (coverage) {
    results = results.filter(
      (item) =>
        item.coverage.toLowerCase().includes(coverage) ||
        item.coverageTe.toLowerCase().includes(coverage)
    );
  }

  if (query) {
    results = results.filter((item) => {
      const altMatch = (item.altNumbers || []).some((n) => n.toLowerCase().includes(query));
      return (
        item.number.toLowerCase().includes(query) ||
        altMatch ||
        item.name.en.toLowerCase().includes(query) ||
        item.name.te.toLowerCase().includes(query) ||
        item.description.en.toLowerCase().includes(query) ||
        item.description.te.toLowerCase().includes(query) ||
        item.coverage.toLowerCase().includes(query) ||
        item.coverageTe.toLowerCase().includes(query)
      );
    });
  }

  res.status(200).json({
    ok: true,
    lastVerified: helplineData.lastVerified,
    note: helplineData.note,
    count: results.length,
    categories: CATEGORIES,
    helplines: results,
  });
});

module.exports = router;
