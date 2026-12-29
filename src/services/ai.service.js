'use strict';

const env = require('../config/env');

const GEMINI_ENDPOINT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const REQUEST_TIMEOUT_MS = 12000;

function buildSystemInstruction(lang) {
  const languageName = lang === 'te' ? 'Telugu (simple, clear Telugu script)' : 'English (simple, clear plain English)';
  return [
    'You are AROGYAVANI, a safe public-health information assistant for rural, semi-urban, and urban communities in India.',
    `Respond in ${languageName}.`,
    'Safety rules (mandatory):',
    '1. NEVER claim to diagnose any disease or condition.',
    '2. NEVER prescribe medicines, name specific doses to take, or advise starting, stopping, or changing prescribed dosages.',
    '3. Clearly distinguish general health information from professional medical advice.',
    '4. For severe warning signs or emergencies, advise calling 108 or 112 immediately (14416 for mental health crisis).',
    '5. Do NOT invent hospital availability, bed counts, government programme eligibility, or statistics.',
    '6. Refer only to trustworthy public-health organizations (WHO, MoHFW India, ICMR, MedlinePlus, NHS).',
    '7. Keep answers concise, structured, calm, and easy to read on a low-end smartphone (under ~180 words).',
    '8. End with one short safe next step (such as consulting a PHC/qualified doctor or calling 104 for advice).',
  ].join('\n');
}

/**
 * Calls Google Gemini API (free tier) from the backend only.
 * Never exposes the API key to the frontend or in URL query strings.
 * Returns honest status codes and never fabricates fallback AI answers.
 */
async function askGemini(question, lang = 'en', options = {}) {
  const apiKey = options.apiKey !== undefined ? options.apiKey : env.geminiApiKey;
  const model = options.model || env.geminiModel || 'gemini-2.0-flash';
  const fetchImpl = options.fetchImpl || global.fetch;
  const timeoutMs = options.timeoutMs || REQUEST_TIMEOUT_MS;

  if (!apiKey) {
    return {
      ok: false,
      aiStatus: 'not_configured',
      text: null,
      model,
    };
  }

  const endpoint = `${GEMINI_ENDPOINT_BASE}/${encodeURIComponent(model)}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemInstruction(lang) }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: question }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 500,
        },
      }),
      signal: controller.signal,
    });

    if (response.status === 429) {
      return {
        ok: false,
        aiStatus: 'quota_exceeded',
        text: null,
        model,
      };
    }

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        aiStatus: 'invalid_key',
        text: null,
        model,
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        aiStatus: 'unavailable',
        text: null,
        model,
      };
    }

    const payload = await response.json();
    const candidate = payload && payload.candidates && payload.candidates[0];
    const parts = candidate && candidate.content && candidate.content.parts;
    const text = Array.isArray(parts)
      ? parts
          .map((p) => (typeof p.text === 'string' ? p.text : ''))
          .join('\n')
          .trim()
      : '';

    if (!text) {
      return {
        ok: false,
        aiStatus: 'unavailable',
        text: null,
        model,
      };
    }

    return {
      ok: true,
      aiStatus: 'ok',
      text,
      model,
    };
  } catch (_err) {
    return {
      ok: false,
      aiStatus: 'unavailable',
      text: null,
      model,
    };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  askGemini,
  buildSystemInstruction,
};
