'use strict';

const path = require('path');
const { PDFParse } = require('pdf-parse');
const glossary = require('../data/labGlossary.json');

const MAX_TEXT_LENGTH = 50000;

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseNumericValue(raw) {
  if (!raw) return null;
  const cleaned = String(raw).replace(/,/g, '').trim();
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

/**
 * Extracts plain text from an uploaded in-memory file buffer.
 * Never writes patient files to disk or sends them to external servers.
 */
async function extractTextFromFile(file) {
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (ext === '.txt' || ext === '.csv') {
    const text = file.buffer.toString('utf8').slice(0, MAX_TEXT_LENGTH).trim();
    return {
      extractionStatus: text ? 'ok' : 'empty',
      text,
      fileType: ext.slice(1),
    };
  }

  if (ext === '.pdf') {
    let parser = null;
    try {
      parser = new PDFParse({ data: file.buffer });
      const result = await parser.getText();
      const text = String((result && result.text) || '')
        .slice(0, MAX_TEXT_LENGTH)
        .trim();

      return {
        extractionStatus: text.length >= 10 ? 'ok' : 'no_text_extracted',
        text,
        fileType: 'pdf',
      };
    } catch (_err) {
      return {
        extractionStatus: 'pdf_parse_failed',
        text: '',
        fileType: 'pdf',
      };
    } finally {
      if (parser && typeof parser.destroy === 'function') {
        try {
          await parser.destroy();
        } catch (_destroyErr) {
          // Safe cleanup no-op
        }
      }
    }
  }

  if (ext === '.png' || ext === '.jpg' || ext === '.jpeg') {
    // Honest handling: no external cloud OCR used so patient images stay private.
    return {
      extractionStatus: 'ocr_not_enabled',
      text: '',
      fileType: ext.slice(1),
    };
  }

  return {
    extractionStatus: 'unsupported',
    text: '',
    fileType: 'unknown',
  };
}

/**
 * Parses a line of lab report text to find the numeric result after the test label.
 */
function extractValueFromLine(line, matchedAlias) {
  const aliasRe = new RegExp(`\\b${escapeRegex(matchedAlias)}\\b`, 'i');
  const match = aliasRe.exec(line);
  if (!match) return null;

  const afterAlias = line.slice(match.index + match[0].length);
  // Skip optional qualifiers like "(Hb)" or ":" or "-" or whitespace before the number
  const cleanedAfter = afterAlias.replace(/^\s*\([^)]{0,24}\)\s*/, ' ');
  const numMatch = cleanedAfter.match(/[:=\-\s,]*(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?)/);
  if (!numMatch) return null;
  return parseNumericValue(numMatch[1]);
}

function classifyRange(value, reference) {
  if (value === null || !reference) return 'term_only';
  if (typeof reference.low === 'number' && value < reference.low) return 'below_range';
  if (typeof reference.high === 'number' && value > reference.high) return 'above_range';
  return 'within_range';
}

/**
 * Matches lab report text against the verified non-diagnostic glossary.
 */
function analyzeReportText(rawText, lang = 'en') {
  const text = String(rawText || '').slice(0, MAX_TEXT_LENGTH);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Order tests so more specific names (e.g. HbA1c, HDL, LDL) claim lines before generic aliases
  const priorityOrder = [
    'hba1c',
    'fasting-glucose',
    'ppbs',
    'total-cholesterol',
    'hdl',
    'ldl',
    'triglycerides',
    'hemoglobin',
    'wbc',
    'platelets',
    'rbc',
    'creatinine',
    'tsh',
    'alt',
    'ast',
  ];

  const testsById = new Map(glossary.tests.map((t) => [t.id, t]));
  const orderedTests = priorityOrder
    .map((id) => testsById.get(id))
    .filter(Boolean);

  const matchedIds = new Set();
  const claimedLines = new Set();
  const findings = [];

  for (const test of orderedTests) {
    const sortedAliases = [...test.aliases].sort((a, b) => b.length - a.length);

    for (let i = 0; i < lines.length; i += 1) {
      if (claimedLines.has(i)) continue;
      const line = lines[i];

      let matchedAlias = null;
      for (const alias of sortedAliases) {
        const re = new RegExp(`\\b${escapeRegex(alias)}\\b`, 'i');
        if (re.test(line)) {
          matchedAlias = alias;
          break;
        }
      }

      if (!matchedAlias) continue;

      // Avoid matching "hb" on a line clearly about "hba1c"
      if (test.id === 'hemoglobin' && /\bhba1c\b|\ba1c\b/i.test(line)) {
        continue;
      }

      const value = extractValueFromLine(line, matchedAlias);
      const status = classifyRange(value, test.reference);

      let statusNote = test.explanation[lang] || test.explanation.en;
      if (status === 'below_range' && test.lowNote) {
        statusNote = test.lowNote[lang] || test.lowNote.en;
      } else if (status === 'above_range' && test.highNote) {
        statusNote = test.highNote[lang] || test.highNote.en;
      } else if (status === 'within_range') {
        statusNote =
          lang === 'te'
            ? 'ఈ విలువ సాధారణ పెద్దల రిఫరెన్స్ పరిధిలో ఉంది. అయినప్పటికీ పూర్తి నివేదికను వైద్యుడితో చర్చించడం ఉత్తమం.'
            : 'This value falls within the general adult educational reference range. Still discuss the full report with a doctor.';
      }

      findings.push({
        id: test.id,
        name: test.name[lang] || test.name.en,
        value,
        unit: test.unit,
        referenceDisplay: test.reference ? test.reference.display : '',
        status,
        explanation: test.explanation[lang] || test.explanation.en,
        statusNote,
        sourceName: test.sourceName,
        sourceUrl: test.sourceUrl,
      });

      matchedIds.add(test.id);
      claimedLines.add(i);
      break;
    }
  }

  return {
    findings,
    matchedCount: matchedIds.size,
    lastReviewed: glossary.lastReviewed,
    rangeNote: glossary.rangeNote[lang] || glossary.rangeNote.en,
  };
}

function getGlossaryList(lang = 'en') {
  return {
    lastReviewed: glossary.lastReviewed,
    rangeNote: glossary.rangeNote[lang] || glossary.rangeNote.en,
    terms: glossary.tests.map((t) => ({
      id: t.id,
      name: t.name[lang] || t.name.en,
      unit: t.unit,
      referenceDisplay: t.reference ? t.reference.display : '',
      explanation: t.explanation[lang] || t.explanation.en,
      sourceName: t.sourceName,
      sourceUrl: t.sourceUrl,
    })),
  };
}

module.exports = {
  extractTextFromFile,
  analyzeReportText,
  getGlossaryList,
};
