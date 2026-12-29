'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { askGemini } = require('../src/services/ai.service');
const { redactForLog, detectEmergency } = require('../src/services/safety.service');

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

describe('Stage 4 — Healthcare Information Assistant & Safety Layer', () => {
  it('GET /api/assistant/status honestly reports AI config and no-storage default', async () => {
    const res = await fetch(`${baseUrl}/api/assistant/status`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.aiConfigured, false);
    assert.equal(body.storesConversationsByDefault, false);
    assert.deepEqual(body.supportedLanguages, ['en', 'te']);
  });

  it('GET /api/assistant/sources returns verified HTTPS public health portals', async () => {
    const res = await fetch(`${baseUrl}/api/assistant/sources?lang=te`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.ok(body.sources.length >= 5);
    for (const s of body.sources) {
      assert.match(s.url, /^https:\/\//);
      assert.match(s.lastReviewed, /^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('POST /api/assistant/ask rejects empty or overly long questions with 400', async () => {
    const emptyRes = await fetch(`${baseUrl}/api/assistant/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: '   ', language: 'en' }),
    });
    assert.equal(emptyRes.status, 400);

    const longRes = await fetch(`${baseUrl}/api/assistant/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'a'.repeat(1001), language: 'en' }),
    });
    assert.equal(longRes.status, 400);
  });

  it('triggers immediate emergency escalation for English & Telugu emergencies', async () => {
    const enRes = await fetch(`${baseUrl}/api/assistant/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'My father has severe chest pain', language: 'en' }),
    });
    const enBody = await enRes.json();
    assert.equal(enBody.emergency, true);
    assert.equal(enBody.aiStatus, 'bypassed_emergency');
    assert.equal(enBody.saved, false);
    assert.ok(enBody.emergencyInfo.numbers.some((n) => n.number === '108'));

    const teRes = await fetch(`${baseUrl}/api/assistant/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'శ్వాస తీసుకోలేకపోతున్నాడు', language: 'te' }),
    });
    const teBody = await teRes.json();
    assert.equal(teBody.emergency, true);
    assert.equal(teBody.emergencyInfo.type, 'medical-emergency');
  });

  it('routes mental-health crisis to 14416 and poisoning to 1800-116-117', () => {
    const crisis = detectEmergency('I want to hurt myself', 'en');
    assert.equal(crisis.isEmergency, true);
    assert.equal(crisis.type, 'mental-health-crisis');
    assert.ok(crisis.numbers.some((n) => n.number === '14416'));

    const poison = detectEmergency('Child accidentally swallowed pesticide poisoning', 'en');
    assert.equal(poison.isEmergency, true);
    assert.equal(poison.type, 'poisoning');
    assert.ok(poison.numbers.some((n) => n.number === '1800-116-117'));
  });

  it('returns honest not_configured status with verified sources when no API key is set', async () => {
    const res = await fetch(`${baseUrl}/api/assistant/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'Can you diagnose my fever and tell me what medicine should I take?',
        language: 'en',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.saved, false);
    assert.equal(body.emergency, false);
    assert.equal(body.aiStatus, 'not_configured');
    assert.equal(body.answer, null);
    assert.ok(body.safetyNotice);
    assert.ok(body.sources.length >= 1);
    assert.ok(body.disclaimer);
  });

  it('ai.service sends key in header (not URL) and handles ok / 429 / 403 / error honestly', async () => {
    let seenUrl = '';
    let seenHeaders = {};

    const okResult = await askGemini('What is ORS?', 'en', {
      apiKey: 'test-key-only',
      model: 'gemini-2.0-flash',
      fetchImpl: async (url, init) => {
        seenUrl = url;
        seenHeaders = init.headers;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [{ content: { parts: [{ text: 'ORS helps prevent dehydration.' }] } }],
          }),
        };
      },
    });
    assert.equal(okResult.ok, true);
    assert.equal(okResult.aiStatus, 'ok');
    assert.equal(okResult.text, 'ORS helps prevent dehydration.');
    assert.equal(seenUrl.includes('test-key-only'), false);
    assert.equal(seenHeaders['x-goog-api-key'], 'test-key-only');

    const rateLimited = await askGemini('Hi', 'en', {
      apiKey: 'test-key-only',
      fetchImpl: async () => ({ ok: false, status: 429 }),
    });
    assert.equal(rateLimited.ok, false);
    assert.equal(rateLimited.aiStatus, 'quota_exceeded');

    const forbidden = await askGemini('Hi', 'en', {
      apiKey: 'bad-key',
      fetchImpl: async () => ({ ok: false, status: 403 }),
    });
    assert.equal(forbidden.ok, false);
    assert.equal(forbidden.aiStatus, 'invalid_key');

    const networkFail = await askGemini('Hi', 'en', {
      apiKey: 'test-key-only',
      fetchImpl: async () => {
        throw new Error('network down');
      },
    });
    assert.equal(networkFail.ok, false);
    assert.equal(networkFail.aiStatus, 'unavailable');
  });

  it('redactForLog never exposes raw medical text', () => {
    const redacted = redactForLog('Patient has diabetes and chest pain');
    assert.equal(redacted.includes('diabetes'), false);
    assert.equal(redacted.includes('chest'), false);
    assert.match(redacted, /^\[redacted len=\d+\]$/);
  });
});
