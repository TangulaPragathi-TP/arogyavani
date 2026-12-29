'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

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

describe('Stage 1 & 2 — AROGYAVANI backend and frontend shell', () => {
  it('GET / serves the AROGYAVANI HTML home page with security headers', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/html/);
    const html = await res.text();
    assert.match(html, /AROGYAVANI/);
    assert.match(html, /Speak once\. Get a safe next step\./);
    assert.match(html, /data-lang-btn="te"/);
    // Helmet security headers active and X-Powered-By removed
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(res.headers.get('content-security-policy'));
  });

  it('serves all Stage 2 subpages and static assets cleanly', async () => {
    const paths = [
      '/assistant.html',
      '/locator.html',
      '/reports.html',
      '/helplines.html',
      '/css/styles.css',
      '/js/i18n.js',
      '/js/api.js',
      '/js/nav.js',
      '/js/home.js',
      '/js/helplines.js',
      '/js/assistant.js',
      '/js/voice.js',
      '/js/reports.js',
      '/js/locator.js',
      '/samples/synthetic-cbc-report.txt',
      '/samples/synthetic-metabolic-report.txt',
    ];
    for (const p of paths) {
      const res = await fetch(`${baseUrl}${p}`);
      assert.equal(res.status, 200, `Expected 200 for ${p}`);
    }
  });

  it('GET /api/health returns honest database and AI status without exposing secrets', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.team.id, 'AG077');
    assert.equal(body.team.name, 'VORTEX');
    assert.equal(body.database.connected, false);
    assert.equal(body.database.status, 'not_configured');
    assert.equal(body.ai.status, 'not_configured');
    assert.equal('geminiApiKey' in body, false);
    assert.equal('mongodbUri' in body, false);
  });

  it('GET /api/phase2 marks planned modules honestly as non-operational', async () => {
    const res = await fetch(`${baseUrl}/api/phase2`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.phase, 2);
    assert.equal(body.operational, false);
    assert.equal(body.modules.symptoms.status, 'planned');
    assert.equal(body.modules.programmes.status, 'planned');
    assert.equal(body.modules.medicines.status, 'planned');
    assert.equal(body.modules.history.status, 'planned');
  });

  it('GET /api/phase2/symptoms returns 501 Not Implemented', async () => {
    const res = await fetch(`${baseUrl}/api/phase2/symptoms`);
    assert.equal(res.status, 501);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.status, 'planned');
    assert.equal(body.module, 'symptoms');
  });

  it('GET /api/phase2/unknown returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/phase2/unknown`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.ok, false);
  });

  it('GET /api/nonexistent returns clean JSON 404', async () => {
    const res = await fetch(`${baseUrl}/api/nonexistent`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.error, 'Route not found');
  });
});
