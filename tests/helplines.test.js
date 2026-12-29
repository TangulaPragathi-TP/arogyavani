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

describe('Stage 3 — Verified Helplines API', () => {
  it('GET /api/helplines returns verified entries with sources, dates, and EN/TE labels', async () => {
    const res = await fetch(`${baseUrl}/api/helplines`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.ok(body.count >= 10);
    assert.equal(body.count, body.helplines.length);
    assert.match(body.lastVerified, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Array.isArray(body.categories));

    for (const item of body.helplines) {
      assert.ok(item.number, `Missing number for ${item.id}`);
      assert.ok(item.name && item.name.en && item.name.te, `Missing bilingual name for ${item.id}`);
      assert.match(item.sourceUrl, /^https:\/\//, `Expected HTTPS sourceUrl for ${item.id}`);
      assert.match(item.lastVerified, /^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('filters by category=emergency and includes 112 and 108', async () => {
    const res = await fetch(`${baseUrl}/api/helplines?category=emergency`);
    assert.equal(res.status, 200);
    const body = await res.json();
    const numbers = body.helplines.map((h) => h.number);
    assert.ok(numbers.includes('112'));
    assert.ok(numbers.includes('108'));
    assert.ok(body.helplines.every((h) => h.category === 'emergency'));
  });

  it('filters by coverage=telangana', async () => {
    const res = await fetch(`${baseUrl}/api/helplines?coverage=telangana`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.count, 1);
    assert.equal(body.helplines[0].coverage, 'Telangana');
  });

  it('supports search query by number and keyword', async () => {
    const byNum = await (await fetch(`${baseUrl}/api/helplines?q=14416`)).json();
    assert.ok(byNum.count >= 1);
    assert.ok(byNum.helplines.some((h) => h.id === 'telemanas-14416'));

    const byWord = await (await fetch(`${baseUrl}/api/helplines?q=poison`)).json();
    assert.ok(byWord.count >= 2);
  });

  it('returns clean empty list for unmatched search query', async () => {
    const res = await fetch(`${baseUrl}/api/helplines?q=zzzznotfound`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.count, 0);
    assert.deepEqual(body.helplines, []);
  });
});
