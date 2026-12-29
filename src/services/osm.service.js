'use strict';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'AROGYAVANI/0.1 (Team-AG077-VORTEX; non-commercial healthcare locator)';
const REQUEST_TIMEOUT_MS = 12000;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_ENTRIES = 100;

const cache = new Map();

const GOVT_NAME_PATTERN =
  /\b(government|govt\.?|primary health cent(re|er)|phc|chc|community health cent(re|er)|area hospital|district hospital|general hospital|civil hospital|taluk hospital|teaching hospital|sub[- ]?cent(re|er)|urban primary health|uphc|uhc|basti dawakhana|palle dawakhana|ayushman arogya|esic|aiims|nims|gandhi hospital|osmania|king george|railway hospital|ప్రభుత్వ|ప్రాథమిక ఆరోగ్య)\b/i;

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c * 10) / 10;
}

function classifyGovernmentTag(tags) {
  const operatorType = String(tags['operator:type'] || '').toLowerCase();
  const ownership = String(tags.ownership || '').toLowerCase();
  const operator = String(tags.operator || '');
  const name = String(tags.name || tags['name:en'] || tags['name:te'] || '');

  if (
    operatorType === 'government' ||
    operatorType === 'public' ||
    ownership === 'public' ||
    ownership === 'government' ||
    GOVT_NAME_PATTERN.test(operator) ||
    GOVT_NAME_PATTERN.test(name)
  ) {
    return true;
  }
  return false;
}

function formatAddress(tags) {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:district'],
    tags['addr:state'],
    tags['addr:postcode'],
  ]
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter(Boolean);
  return parts.join(', ');
}

function getFacilityType(tags) {
  const healthcare = String(tags.healthcare || '').toLowerCase();
  const amenity = String(tags.amenity || '').toLowerCase();
  const name = String(tags.name || '');

  if (/\bphc\b|primary health cent(re|er)|\buphc\b/i.test(name)) return 'phc';
  if (/\bchc\b|community health cent(re|er)/i.test(name)) return 'chc';
  if (amenity === 'hospital' || healthcare === 'hospital') return 'hospital';
  if (healthcare === 'centre' || amenity === 'clinic' || healthcare === 'clinic') return 'clinic';
  return 'health_facility';
}

async function fetchWithTimeout(url, options, fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetchImpl(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Searches Indian cities, towns, villages, or PIN codes using OpenStreetMap Nominatim.
 */
async function searchPlace(query, options = {}) {
  const cleanQuery = String(query || '').trim();
  const fetchImpl = options.fetchImpl || global.fetch;
  const cacheKey = `place:${cleanQuery.toLowerCase()}`;

  if (!options.skipCache) {
    const cached = getCached(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }
  }

  const params = new URLSearchParams({
    q: cleanQuery,
    countrycodes: 'in',
    format: 'jsonv2',
    limit: '5',
    addressdetails: '1',
  });

  try {
    const response = await fetchWithTimeout(
      `${NOMINATIM_URL}?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
      },
      fetchImpl
    );

    if (response.status === 429) {
      return { ok: false, status: 'rate_limited', places: [] };
    }
    if (!response.ok) {
      return { ok: false, status: 'unavailable', places: [] };
    }

    const raw = await response.json();
    const places = Array.isArray(raw)
      ? raw
          .map((item) => ({
            displayName: item.display_name,
            lat: Number.parseFloat(item.lat),
            lon: Number.parseFloat(item.lon),
            type: item.type || 'place',
          }))
          .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
      : [];

    const result = { ok: true, status: 'ok', places };
    if (!options.skipCache) {
      setCached(cacheKey, result);
    }
    return { ...result, cached: false };
  } catch (_err) {
    return { ok: false, status: 'unavailable', places: [] };
  }
}

/**
 * Finds real nearby hospitals, PHCs, CHCs, and clinics via OpenStreetMap Overpass API.
 * Never invents bed availability, doctor timings, or ownership tags.
 */
async function findNearbyFacilities({ lat, lon, radiusMeters = 10000, govtOnly = false }, options = {}) {
  const fetchImpl = options.fetchImpl || global.fetch;
  const clampedRadius = Math.min(Math.max(Number(radiusMeters) || 10000, 1000), 25000);
  // Round coordinates slightly (~1km grid) for polite caching without identifying exact home location
  const cacheKey = `nearby:${lat.toFixed(2)}:${lon.toFixed(2)}:${clampedRadius}`;

  let rawFacilities = null;
  let wasCached = false;

  if (!options.skipCache) {
    const cached = getCached(cacheKey);
    if (cached) {
      rawFacilities = cached;
      wasCached = true;
    }
  }

  if (!rawFacilities) {
    const overpassQuery = [
      '[out:json][timeout:10];',
      '(',
      `  node["amenity"="hospital"](around:${clampedRadius},${lat},${lon});`,
      `  way["amenity"="hospital"](around:${clampedRadius},${lat},${lon});`,
      `  node["amenity"="clinic"](around:${clampedRadius},${lat},${lon});`,
      `  way["amenity"="clinic"](around:${clampedRadius},${lat},${lon});`,
      `  node["healthcare"="centre"](around:${clampedRadius},${lat},${lon});`,
      `  way["healthcare"="centre"](around:${clampedRadius},${lat},${lon});`,
      ');',
      'out center 80;',
    ].join('\n');

    try {
      const response = await fetchWithTimeout(
        OVERPASS_URL,
        {
          method: 'POST',
          headers: {
            'User-Agent': USER_AGENT,
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            Accept: 'application/json',
          },
          body: new URLSearchParams({ data: overpassQuery }).toString(),
        },
        fetchImpl
      );

      if (response.status === 429) {
        return { ok: false, status: 'rate_limited', facilities: [] };
      }
      if (!response.ok) {
        return { ok: false, status: 'unavailable', facilities: [] };
      }

      const data = await response.json();
      const elements = Array.isArray(data && data.elements) ? data.elements : [];

      const seen = new Set();
      rawFacilities = [];

      for (const el of elements) {
        const tags = el.tags || {};
        const name = (tags.name || tags['name:en'] || tags['name:te'] || '').trim();
        if (!name) continue;

        const elLat = typeof el.lat === 'number' ? el.lat : el.center && el.center.lat;
        const elLon = typeof el.lon === 'number' ? el.lon : el.center && el.center.lon;
        if (!Number.isFinite(elLat) || !Number.isFinite(elLon)) continue;

        const dedupeKey = `${name.toLowerCase()}:${elLat.toFixed(3)}:${elLon.toFixed(3)}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const isGovernmentTagged = classifyGovernmentTag(tags);
        const osmType = el.type === 'way' ? 'way' : el.type === 'relation' ? 'relation' : 'node';

        rawFacilities.push({
          id: `${osmType}-${el.id}`,
          name,
          facilityType: getFacilityType(tags),
          isGovernmentTagged,
          ownershipLabel: isGovernmentTagged ? 'government_or_phc_tagged' : 'untagged_or_other',
          lat: elLat,
          lon: elLon,
          address: formatAddress(tags),
          phone: (tags.phone || tags['contact:phone'] || '').trim() || null,
          emergencyTag: (tags.emergency || '').trim() || null,
          openingHours: (tags.opening_hours || '').trim() || null,
          osmUrl: `https://www.openstreetmap.org/${osmType}/${el.id}`,
          directionsUrl: `https://www.openstreetmap.org/directions?to=${elLat},${elLon}`,
        });
      }

      if (!options.skipCache) {
        setCached(cacheKey, rawFacilities);
      }
    } catch (_err) {
      return { ok: false, status: 'unavailable', facilities: [] };
    }
  }

  const withDistance = rawFacilities
    .map((f) => ({
      ...f,
      distanceKm: haversineKm(lat, lon, f.lat, f.lon),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const governmentTaggedCount = withDistance.filter((f) => f.isGovernmentTagged).length;
  const filtered = govtOnly
    ? withDistance.filter((f) => f.isGovernmentTagged)
    : withDistance;

  return {
    ok: true,
    status: 'ok',
    cached: wasCached,
    radiusMeters: clampedRadius,
    totalFound: withDistance.length,
    governmentTaggedCount,
    facilities: filtered.slice(0, 40),
  };
}

function clearCache() {
  cache.clear();
}

module.exports = {
  searchPlace,
  findNearbyFacilities,
  classifyGovernmentTag,
  haversineKm,
  clearCache,
};
