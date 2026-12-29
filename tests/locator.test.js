'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const {
  classifyGovernmentTag,
  haversineKm,
  searchPlace,
  findNearbyFacilities,
  clearCache,
} = require('../src/services/osm.service');

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  clearCache();
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
});

describe('Stage 7 — Government Hospital & PHC Locator (OpenStreetMap)', () => {
  it('validates search query and lat/lon bounds with 400', async () => {
    const shortQ = await fetch(`${baseUrl}/api/locator/search?q=a`);
    assert.equal(shortQ.status, 400);

    const badLat = await fetch(`${baseUrl}/api/locator/nearby?lat=200&lon=78.4`);
    assert.equal(badLat.status, 400);

    const badLon = await fetch(`${baseUrl}/api/locator/nearby?lat=17.4&lon=notanumber`);
    assert.equal(badLon.status, 400);
  });

  it('classifies explicit government/PHC tags honestly without mislabeling private clinics', () => {
    assert.equal(classifyGovernmentTag({ name: 'City Clinic', 'operator:type': 'government' }), true);
    assert.equal(classifyGovernmentTag({ name: 'Primary Health Centre Rampur' }), true);
    assert.equal(classifyGovernmentTag({ name: 'Basti Dawakhana' }), true);
    assert.equal(classifyGovernmentTag({ name: 'Sunrise Private Clinic', 'operator:type': 'private' }), false);
    assert.equal(classifyGovernmentTag({ name: 'General Clinic' }), false);
  });

  it('computes Haversine distance accurately', () => {
    const zero = haversineKm(17.385, 78.4867, 17.385, 78.4867);
    assert.equal(zero, 0);
    // Roughly 1 degree latitude ~ 111 km
    const dist = haversineKm(17.0, 78.0, 18.0, 78.0);
    assert.ok(dist > 108 && dist < 114);
  });

  it('searchPlace parses Nominatim responses and handles 429/errors honestly', async () => {
    const okRes = await searchPlace('Hyderabad', {
      skipCache: true,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => [
          { display_name: 'Hyderabad, Telangana, India', lat: '17.360589', lon: '78.4740613', type: 'city' },
        ],
      }),
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.places.length, 1);
    assert.equal(okRes.places[0].lat, 17.360589);

    const limited = await searchPlace('Hyderabad', {
      skipCache: true,
      fetchImpl: async () => ({ ok: false, status: 429 }),
    });
    assert.equal(limited.ok, false);
    assert.equal(limited.status, 'rate_limited');
  });

  it('findNearbyFacilities sorts by distance, flags govt/PHC tags, and never invents missing fields', async () => {
    const mockOverpass = {
      elements: [
        {
          type: 'node',
          id: 101,
          lat: 17.42,
          lon: 78.5,
          tags: { amenity: 'hospital', name: 'Apollo Demo Private' },
        },
        {
          type: 'way',
          id: 202,
          center: { lat: 17.386, lon: 78.487 },
          tags: { amenity: 'hospital', name: 'Area Government Hospital', 'operator:type': 'government' },
        },
      ],
    };

    const all = await findNearbyFacilities(
      { lat: 17.385, lon: 78.4867, radiusMeters: 10000, govtOnly: false },
      {
        skipCache: true,
        fetchImpl: async () => ({ ok: true, status: 200, json: async () => mockOverpass }),
      }
    );

    assert.equal(all.ok, true);
    assert.equal(all.totalFound, 2);
    assert.equal(all.governmentTaggedCount, 1);
    assert.equal(all.facilities[0].name, 'Area Government Hospital');
    assert.equal(all.facilities[0].isGovernmentTagged, true);
    assert.equal(all.facilities[0].phone, null);
    assert.equal(all.facilities[0].openingHours, null);
    assert.match(all.facilities[0].osmUrl, /^https:\/\/www\.openstreetmap\.org\/way\/202$/);

    const govtOnly = await findNearbyFacilities(
      { lat: 17.385, lon: 78.4867, radiusMeters: 10000, govtOnly: true },
      {
        skipCache: true,
        fetchImpl: async () => ({ ok: true, status: 200, json: async () => mockOverpass }),
      }
    );
    assert.equal(govtOnly.facilities.length, 1);
    assert.equal(govtOnly.facilities[0].isGovernmentTagged, true);
  });
});
