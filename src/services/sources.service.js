'use strict';

const trustedSourcesData = require('../data/trustedSources.json');

/**
 * Returns curated, verifiable healthcare source links relevant to a question.
 * Never invents URLs — only draws from trustedSources.json.
 */
function findRelevantSources(question, lang = 'en', limit = 4) {
  const text = String(question || '').toLowerCase();

  const scored = trustedSourcesData.sources.map((src) => {
    let score = 0;
    for (const kw of src.keywords) {
      if (kw !== 'general' && text.includes(kw.toLowerCase())) {
        score += 2;
      }
    }
    if (src.keywords.includes('general')) {
      score += 0.5;
    }
    return { src, score };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ src }) => ({
    id: src.id,
    name: src.name,
    url: src.url,
    description: src.description[lang] || src.description.en,
    lastReviewed: src.lastReviewed,
  }));
}

function getAllSources(lang = 'en') {
  return {
    lastReviewed: trustedSourcesData.lastReviewed,
    sources: trustedSourcesData.sources.map((src) => ({
      id: src.id,
      name: src.name,
      url: src.url,
      description: src.description[lang] || src.description.en,
      lastReviewed: src.lastReviewed,
    })),
  };
}

module.exports = {
  findRelevantSources,
  getAllSources,
};
