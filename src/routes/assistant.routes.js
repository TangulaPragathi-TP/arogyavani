'use strict';

const express = require('express');
const env = require('../config/env');
const { askGemini } = require('../services/ai.service');
const { findRelevantSources, getAllSources } = require('../services/sources.service');
const {
  detectEmergency,
  detectDiagnosisOrPrescriptionRequest,
  getDiagnosisCaution,
  getDisclaimer,
} = require('../services/safety.service');

const router = express.Router();

const MAX_QUESTION_LENGTH = 1000;

function getStatusMessage(aiStatus, lang) {
  const messages = {
    not_configured: {
      en: 'The free-tier Gemini API key is not configured on the backend yet. Please add GEMINI_API_KEY in your .env file to enable live AI answers. Meanwhile, here are verified public-health sources for your topic.',
      te: 'బ్యాకెండ్‌లో ఉచిత Gemini API కీ ఇంకా సెట్ చేయబడలేదు. ప్రత్యక్ష AI సమాధానాల కోసం మీ .env ఫైల్‌లో GEMINI_API_KEY జోడించండి. ప్రస్తుతానికి, మీ అంశానికి సంబంధించిన ధృవీకరించిన ఆరోగ్య మూలాలు ఇక్కడ ఉన్నాయి.',
    },
    quota_exceeded: {
      en: 'The free-tier AI usage limit has been temporarily reached. Please wait a little while before asking again, or explore the verified sources below.',
      te: 'ఉచిత AI వినియోగ పరిమితి తాత్కాలికంగా ముగిసింది. దయచేసి కొంచెం సేపు ఆగి మళ్లీ ప్రయత్నించండి లేదా క్రింది ధృవీకరించిన మూలాలను చూడండి.',
    },
    invalid_key: {
      en: 'The configured AI API key was rejected by the provider. Please verify GEMINI_API_KEY on the backend.',
      te: 'సెట్ చేసిన AI API కీ ఆమోదించబడలేదు. దయచేసి బ్యాకెండ్‌లో GEMINI_API_KEY ను తనిఖీ చేయండి.',
    },
    unavailable: {
      en: 'The AI service is temporarily unreachable (network or timeout). Please try again shortly, or use the verified sources below.',
      te: 'AI సేవ తాత్కాలికంగా అందుబాటులో లేదు. దయచేసి కొంచెం సేపట్లో మళ్లీ ప్రయత్నించండి లేదా క్రింది ధృవీకరించిన మూలాలను ఉపయోగించండి.',
    },
  };

  const entry = messages[aiStatus] || messages.unavailable;
  return entry[lang] || entry.en;
}

/**
 * GET /api/assistant/status
 * Honest status of AI configuration and privacy behavior.
 */
router.get('/status', (_req, res) => {
  res.status(200).json({
    ok: true,
    provider: 'google-gemini-free-tier',
    model: env.geminiModel,
    aiConfigured: Boolean(env.geminiApiKey),
    storesConversationsByDefault: false,
    supportedLanguages: ['en', 'te'],
  });
});

/**
 * GET /api/assistant/sources
 * Returns curated, verifiable healthcare portals.
 */
router.get('/sources', (req, res) => {
  const lang = req.query.lang === 'te' ? 'te' : 'en';
  res.status(200).json({
    ok: true,
    ...getAllSources(lang),
  });
});

/**
 * POST /api/assistant/ask
 * Body: { question: string, language?: 'en' | 'te' }
 * Privacy: Conversations are NEVER stored or logged.
 */
router.post('/ask', async (req, res) => {
  const rawQuestion = req.body && req.body.question;
  const language = req.body && req.body.language === 'te' ? 'te' : 'en';

  if (typeof rawQuestion !== 'string' || !rawQuestion.trim()) {
    return res.status(400).json({
      ok: false,
      error:
        language === 'te'
          ? 'దయచేసి మీ ఆరోగ్య ప్రశ్నను నమోదు చేయండి.'
          : 'Please enter a healthcare question.',
    });
  }

  const question = rawQuestion.trim();

  if (question.length > MAX_QUESTION_LENGTH) {
    return res.status(400).json({
      ok: false,
      error:
        language === 'te'
          ? `ప్రశ్న ${MAX_QUESTION_LENGTH} అక్షరాలకు మించకూడదు.`
          : `Question must be ${MAX_QUESTION_LENGTH} characters or fewer.`,
    });
  }

  const sources = findRelevantSources(question, language, 4);
  const disclaimer = getDisclaimer(language);

  // Step 1: Immediate emergency check (never delay on external AI calls)
  const emergencyCheck = detectEmergency(question, language);
  if (emergencyCheck.isEmergency) {
    return res.status(200).json({
      ok: true,
      saved: false,
      language,
      emergency: true,
      emergencyInfo: emergencyCheck,
      aiStatus: 'bypassed_emergency',
      answer: null,
      message: emergencyCheck.instructions,
      safetyNotice: null,
      sources,
      disclaimer,
      timestamp: new Date().toISOString(),
    });
  }

  // Step 2: Check for diagnosis/prescription requests to attach targeted caution
  const needsCaution = detectDiagnosisOrPrescriptionRequest(question);
  const safetyNotice = needsCaution ? getDiagnosisCaution(language) : null;

  // Step 3: Call free-tier Gemini API (never fakes an answer when unavailable)
  const aiResult = await askGemini(question, language);

  if (!aiResult.ok) {
    return res.status(200).json({
      ok: true,
      saved: false,
      language,
      emergency: false,
      emergencyInfo: null,
      aiStatus: aiResult.aiStatus,
      model: aiResult.model,
      answer: null,
      message: getStatusMessage(aiResult.aiStatus, language),
      safetyNotice,
      sources,
      disclaimer,
      timestamp: new Date().toISOString(),
    });
  }

  return res.status(200).json({
    ok: true,
    saved: false,
    language,
    emergency: false,
    emergencyInfo: null,
    aiStatus: 'ok',
    model: aiResult.model,
    answer: aiResult.text,
    message: null,
    safetyNotice,
    sources,
    disclaimer,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
