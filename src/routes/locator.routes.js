'use strict';

const express = require('express');
const { searchPlace, findNearbyFacilities } = require('../services/osm.service');

const router = express.Router();

const DATA_DISCLAIMER =
  'Locations come directly from OpenStreetMap contributors. Ownership tags, phone numbers, bed availability, and operating hours may be incomplete or outdated. Confirm by phone or dial 108/112 in an emergency.';

/**
 * GET /api/locator/search?q=<town_or_pin>
 * Geocodes a place name or PIN code in India via OpenStreetMap Nominatim.
 */
router.get('/search', async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (query.length < 2 || query.length > 120) {
    return res.status(400).json({
      ok: false,
      error: 'Please enter a town, city, village, or PIN code (2–120 characters).',
    });
  }

  const result = await searchPlace(query);
  if (!result.ok) {
    const statusCode = result.status === 'rate_limited' ? 429 : 503;
    return res.status(statusCode).json({
      ok: false,
      status: result.status,
      error:
        result.status === 'rate_limited'
          ? 'OpenStreetMap search limit reached temporarily. Please wait a moment and try again.'
          : 'OpenStreetMap location search is currently unreachable. Check internet connectivity and try again.',
    });
  }

  return res.status(200).json({
    ok: true,
    query,
    cached: Boolean(result.cached),
    source: 'OpenStreetMap Nominatim',
    places: result.places,
  });
});

/**
 * GET /api/locator/nearby?lat=<num>&lon=<num>&radius=<meters>&govtOnly=<true|false>
 * Returns real nearby hospitals, PHCs, CHCs, and clinics via OpenStreetMap Overpass API.
 * User coordinates are NOT stored in any database or log.
 */
router.get('/nearby', async (req, res) => {
  const lat = Number.parseFloat(req.query.lat);
  const lon = Number.parseFloat(req.query.lon);
  const radius = Number.parseInt(req.query.radius, 10);
  const govtOnly = req.query.govtOnly === 'true' || req.query.govtOnly === '1';

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid latitude. Expected a number between -90 and 90.',
    });
  }

  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid longitude. Expected a number between -180 and 180.',
    });
  }

  const result = await findNearbyFacilities({
    lat,
    lon,
    radiusMeters: Number.isFinite(radius) ? radius : 10000,
    govtOnly,
  });

  if (!result.ok) {
    const statusCode = result.status === 'rate_limited' ? 429 : 503;
    return res.status(statusCode).json({
      ok: false,
      status: result.status,
      error:
        result.status === 'rate_limited'
          ? 'OpenStreetMap Overpass rate limit reached. Please wait a few seconds and try again.'
          : 'Unable to fetch nearby facilities from OpenStreetMap right now. Check internet access and try again.',
    });
  }

  return res.status(200).json({
    ok: true,
    saved: false,
    source: 'OpenStreetMap (Overpass API)',
    disclaimer: DATA_DISCLAIMER,
    cached: result.cached,
    radiusMeters: result.radiusMeters,
    govtOnly,
    totalFound: result.totalFound,
    governmentTaggedCount: result.governmentTaggedCount,
    count: result.facilities.length,
    facilities: result.facilities,
  });
});

module.exports = router;
