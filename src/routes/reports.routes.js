'use strict';

const express = require('express');
const { handleReportUpload, MAX_FILE_SIZE_BYTES } = require('../middleware/upload.middleware');
const {
  extractTextFromFile,
  analyzeReportText,
  getGlossaryList,
} = require('../services/reportParser.service');
const { getDisclaimer } = require('../services/safety.service');

const router = express.Router();

function getExtractionMessage(status, lang) {
  const messages = {
    no_text_extracted: {
      en: 'This PDF appears to contain scanned images rather than selectable text. AROGYAVANI keeps patient files private and does not send images to external cloud OCR. Please paste the key test lines into the text box below, or upload a text-based PDF/TXT/CSV file.',
      te: 'ఈ PDF లో ఎంచుకోదగిన టెక్స్ట్ లేదు (స్కాన్ చేసిన చిత్రం కావచ్చు). గోప్యత కోసం AROGYAVANI ఫైళ్లను బాహ్య సర్వర్‌లకు పంపదు. దయచేసి పరీక్ష విలువలను క్రింది టెక్స్ట్ బాక్స్‌లో పేస్ట్ చేయండి లేదా టెక్స్ట్ ఆధారిత PDF/TXT/CSV అప్‌లోడ్ చేయండి.',
    },
    ocr_not_enabled: {
      en: 'Image uploads are validated safely in memory, and automatic OCR is not enabled on this zero-budget setup so your photo is never sent to third-party servers. Please type or paste your test values in the manual box below to get safe explanations.',
      te: 'చిత్రాల అప్‌లోడ్ సురక్షితంగా తనిఖీ చేయబడింది, కానీ మీ ఫోటోను మూడవ పక్షం సర్వర్‌లకు పంపకుండా ఉండేందుకు ఆటోమేటిక్ OCR ఆన్ చేయబడలేదు. సురక్షిత వివరణల కోసం దయచేసి మీ పరీక్ష విలువలను క్రింది టెక్స్ట్ బాక్స్‌లో నమోదు చేయండి.',
    },
    pdf_parse_failed: {
      en: 'Could not read this PDF file. It may be password-protected or corrupted. You can paste key lines into the text box below instead.',
      te: 'ఈ PDF ఫైల్‌ను చదవలేకపోయాము. ఇది పాస్‌వర్డ్‌తో రక్షించబడి ఉండవచ్చు. బదులుగా క్రింది టెక్స్ట్ బాక్స్‌లో విలువలను పేస్ట్ చేయండి.',
    },
    empty: {
      en: 'The uploaded file appears to be empty.',
      te: 'అప్‌లోడ్ చేసిన ఫైల్ ఖాళీగా ఉంది.',
    },
  };

  const entry = messages[status];
  return entry ? entry[lang] || entry.en : null;
}

/**
 * GET /api/reports/glossary
 * Returns the verified educational lab-term reference list.
 */
router.get('/glossary', (req, res) => {
  const lang = req.query.lang === 'te' ? 'te' : 'en';
  res.status(200).json({
    ok: true,
    maxFileSizeMb: MAX_FILE_SIZE_BYTES / (1024 * 1024),
    allowedFormats: ['PDF', 'TXT', 'CSV', 'PNG', 'JPG', 'JPEG'],
    ...getGlossaryList(lang),
  });
});

/**
 * POST /api/reports/analyze
 * Accepts either:
 *   - multipart/form-data with field "report" (in-memory only, never saved to disk)
 *   - JSON body { text: string, language?: 'en' | 'te' }
 * Privacy: NEVER saves or logs uploaded report contents.
 */
router.post('/analyze', handleReportUpload, async (req, res) => {
  const language = req.body && req.body.language === 'te' ? 'te' : 'en';
  const disclaimer = getDisclaimer(language);

  let sourceType = 'manual_text';
  let extractionStatus = 'ok';
  let reportText = '';

  if (req.file) {
    sourceType = 'file_upload';
    const extracted = await extractTextFromFile(req.file);
    extractionStatus = extracted.extractionStatus;
    reportText = extracted.text;
    // Release buffer reference explicitly after extraction
    req.file.buffer = null;
  } else if (typeof (req.body && req.body.text) === 'string') {
    reportText = req.body.text.trim();
    if (!reportText) {
      return res.status(400).json({
        ok: false,
        error:
          language === 'te'
            ? 'దయచేసి ఫైల్ అప్‌లోడ్ చేయండి లేదా నివేదిక టెక్స్ట్‌ను నమోదు చేయండి.'
            : 'Please upload a report file or paste report text to analyze.',
      });
    }
  } else {
    return res.status(400).json({
      ok: false,
      error:
        language === 'te'
          ? 'దయచేసి ఫైల్ అప్‌లోడ్ చేయండి లేదా నివేదిక టెక్స్ట్‌ను నమోదు చేయండి.'
          : 'Please upload a report file or paste report text to analyze.',
    });
  }

  if (extractionStatus !== 'ok') {
    const glossaryInfo = getGlossaryList(language);
    return res.status(200).json({
      ok: true,
      saved: false,
      language,
      sourceType,
      extractionStatus,
      message: getExtractionMessage(extractionStatus, language),
      matchedCount: 0,
      findings: [],
      rangeNote: glossaryInfo.rangeNote,
      lastReviewed: glossaryInfo.lastReviewed,
      disclaimer,
      timestamp: new Date().toISOString(),
    });
  }

  const analysis = analyzeReportText(reportText, language);

  return res.status(200).json({
    ok: true,
    saved: false,
    language,
    sourceType,
    extractionStatus: 'ok',
    message:
      analysis.matchedCount === 0
        ? language === 'te'
          ? 'ఈ నివేదికలో మా పదకోశంలోని సాధారణ పరీక్ష పేర్లు కనిపించలేదు. దయచేసి పరీక్ష పేరు మరియు విలువను సరిచూసి మళ్లీ ప్రయత్నించండి.'
          : 'No recognized lab terms from our starter glossary were found in this text. Try pasting lines with test names such as Hemoglobin, HbA1c, Fasting Glucose, or TSH.'
        : null,
    matchedCount: analysis.matchedCount,
    findings: analysis.findings,
    rangeNote: analysis.rangeNote,
    lastReviewed: analysis.lastReviewed,
    disclaimer,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
