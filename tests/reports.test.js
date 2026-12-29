'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { hasValidFileSignature } = require('../src/middleware/upload.middleware');
const { analyzeReportText } = require('../src/services/reportParser.service');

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

describe('Stage 6 — Medical Report Upload & Safe Explainer', () => {
  it('GET /api/reports/glossary returns verified lab terms with MedlinePlus sources', async () => {
    const res = await fetch(`${baseUrl}/api/reports/glossary?lang=te`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.ok(body.terms.length >= 12);
    assert.equal(body.maxFileSizeMb, 5);
    for (const term of body.terms) {
      assert.match(term.sourceUrl, /^https:\/\//);
    }
  });

  it('analyzes synthetic CBC & metabolic text accurately without diagnosing', () => {
    const sample = [
      'Hemoglobin (Hb): 10.8 g/dL',
      'WBC (TLC): 7800 cells/uL',
      'HbA1c: 5.9 %',
      'Fasting Blood Glucose: 112 mg/dL',
      'Platelet Count: 138000 /uL',
    ].join('\n');

    const result = analyzeReportText(sample, 'en');
    assert.equal(result.matchedCount, 5);

    const byId = new Map(result.findings.map((f) => [f.id, f]));
    assert.equal(byId.get('hemoglobin').value, 10.8);
    assert.equal(byId.get('hemoglobin').status, 'below_range');
    assert.equal(byId.get('wbc').status, 'within_range');
    assert.equal(byId.get('hba1c').status, 'above_range');
    assert.equal(byId.get('fasting-glucose').status, 'above_range');
    assert.equal(byId.get('platelets').status, 'below_range');
  });

  it('POST /api/reports/analyze rejects empty requests with 400', async () => {
    const res = await fetch(`${baseUrl}/api/reports/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ', language: 'en' }),
    });
    assert.equal(res.status, 400);
  });

  it('POST /api/reports/analyze accepts uploaded synthetic .txt report in memory and sets saved:false', async () => {
    const form = new FormData();
    const content = 'SYNTHETIC DEMO\nHemoglobin (Hb): 13.5 g/dL\nTSH: 5.8 mIU/L';
    form.append('report', new Blob([content], { type: 'text/plain' }), 'demo.txt');
    form.append('language', 'en');

    const res = await fetch(`${baseUrl}/api/reports/analyze`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.saved, false);
    assert.equal(body.sourceType, 'file_upload');
    assert.equal(body.extractionStatus, 'ok');
    assert.equal(body.matchedCount, 2);
  });

  it('rejects disallowed file extensions (.exe) with 400', async () => {
    const form = new FormData();
    form.append('report', new Blob(['bad'], { type: 'application/octet-stream' }), 'malware.exe');

    const res = await fetch(`${baseUrl}/api/reports/analyze`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 400);
  });

  it('honestly reports ocr_not_enabled for valid PNG images instead of faking extraction', async () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const form = new FormData();
    form.append('report', new Blob([pngHeader], { type: 'image/png' }), 'scan.png');

    const res = await fetch(`${baseUrl}/api/reports/analyze`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.saved, false);
    assert.equal(body.extractionStatus, 'ocr_not_enabled');
    assert.equal(body.matchedCount, 0);
  });

  it('validates file magic-byte signatures against spoofed PDFs', () => {
    assert.equal(hasValidFileSignature(Buffer.from('%PDF-1.4\n'), '.pdf'), true);
    assert.equal(hasValidFileSignature(Buffer.from('MZfake-exe'), '.pdf'), false);
    assert.equal(hasValidFileSignature(Buffer.from('Hemoglobin: 13.0'), '.txt'), true);
    assert.equal(hasValidFileSignature(Buffer.from([0x00, 0x01, 0x02]), '.txt'), false);
  });
});
