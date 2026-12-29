'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { hashToken } = require('../src/routes/privacy.routes');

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
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
});

describe('Stage 8 — Privacy & Consent Controls', () => {
  it('GET /api/privacy/policy confirms zero default storage of sensitive data', async () => {
    const res = await fetch(`${baseUrl}/api/privacy/policy`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.defaults.savesConversationsByDefault, false);
    assert.equal(body.defaults.savesMedicalReportsByDefault, false);
    assert.equal(body.defaults.savesUserLocationByDefault, false);
    assert.equal(body.defaults.logsSensitiveMedicalText, false);
    assert.equal(body.defaults.requiresExplicitConsent, true);
    assert.equal(body.consentStorageReady, false);
  });

  it('POST /api/privacy/consent rejects missing or false explicit consent with 400', async () => {
    const res = await fetch(`${baseUrl}/api/privacy/consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consent: false, purpose: 'patient_history' }),
    });
    assert.equal(res.status, 400);

    const badPurpose = await fetch(`${baseUrl}/api/privacy/consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consent: true, purpose: 'marketing' }),
    });
    assert.equal(badPurpose.status, 400);
  });

  it('POST /api/privacy/consent honestly returns 503 when MongoDB is not connected', async () => {
    const res = await fetch(`${baseUrl}/api/privacy/consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consent: true, purpose: 'patient_history' }),
    });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.status, 'database_not_connected');
  });

  it('DELETE /api/privacy/data validates token and returns honest 503 when DB is disconnected', async () => {
    const bad = await fetch(`${baseUrl}/api/privacy/data`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'short' }),
    });
    assert.equal(bad.status, 400);

    const res = await fetch(`${baseUrl}/api/privacy/data`, {
      method: 'DELETE',
      headers: { 'x-privacy-token': 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4' },
    });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.status, 'database_not_connected');
  });

  it('hashToken produces deterministic SHA-256 hex digest without returning raw token', () => {
    const raw = 'secret-user-token-12345';
    const digest = hashToken(raw);
    assert.equal(digest.length, 64);
    assert.equal(digest.includes(raw), false);
    assert.equal(digest, hashToken(raw));
  });
});
