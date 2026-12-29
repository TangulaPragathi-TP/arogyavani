'use strict';

/**
 * Medical Report Upload & Safe Explainer UI (Stage 6).
 * Files are processed strictly in backend memory and never saved by default.
 * Synthetic demo samples are provided so users never need real patient reports.
 */
(function () {
  let lastResult = null;
  let lastSourceMode = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
  }

  function safeExternalUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (_err) {
      // Ignore invalid URL
    }
    return null;
  }

  function getStatusMeta(status) {
    const { t } = window.ArogyavaniI18n;
    const map = {
      below_range: { label: t('reportStatusBelow'), cls: 'badge badge--warning-strong' },
      above_range: { label: t('reportStatusAbove'), cls: 'badge badge--warning-strong' },
      within_range: { label: t('reportStatusWithin'), cls: 'badge badge--active' },
      term_only: { label: t('reportStatusTermOnly'), cls: 'badge badge--upcoming' },
    };
    return map[status] || map.term_only;
  }

  function renderFindings(data) {
    const container = document.getElementById('report-results');
    if (!container || !window.ArogyavaniI18n) return;
    const { t } = window.ArogyavaniI18n;

    const wrapper = el('div', 'report-results-inner');

    if (data.message) {
      const noticeCls =
        data.extractionStatus === 'ok' ? 'notice' : 'notice notice--warning';
      const notice = el('div', noticeCls);
      notice.appendChild(el('strong', '', `${t('reportStatusHeading')}: ${data.extractionStatus}`));
      notice.appendChild(el('span', '', data.message));
      wrapper.appendChild(notice);
    }

    if (Array.isArray(data.findings) && data.findings.length > 0) {
      wrapper.appendChild(
        el('h2', 'section-subheading', `${t('reportFindingsTitle')} (${data.matchedCount})`)
      );

      const grid = el('div', 'grid grid--2');
      data.findings.forEach((item) => {
        const card = el('article', 'card finding-card');

        const top = el('div', 'helpline-card__top');
        const meta = getStatusMeta(item.status);
        top.appendChild(el('span', meta.cls, meta.label));
        if (item.value !== null && item.value !== undefined) {
          top.appendChild(
            el('strong', 'finding-value', `${item.value} ${item.unit || ''}`.trim())
          );
        }
        card.appendChild(top);

        card.appendChild(el('h3', '', item.name));

        if (item.referenceDisplay) {
          card.appendChild(
            el('div', 'finding-ref', `${t('reportRefLabel')}: ${item.referenceDisplay}`)
          );
        }

        card.appendChild(el('p', '', item.explanation));
        if (item.status !== 'term_only' && item.statusNote) {
          card.appendChild(el('p', 'finding-note', item.statusNote));
        }

        const sourceLine = el('div', 'helpline-card__source');
        sourceLine.appendChild(el('span', '', `${t('helplineSourceLabel')}: `));
        const validUrl = safeExternalUrl(item.sourceUrl);
        if (validUrl) {
          const link = el('a', '', item.sourceName);
          link.href = validUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          sourceLine.appendChild(link);
        } else {
          sourceLine.appendChild(el('span', '', item.sourceName));
        }
        card.appendChild(sourceLine);

        grid.appendChild(card);
      });
      wrapper.appendChild(grid);
    }

    if (data.rangeNote) {
      const refBox = el('div', 'notice mt-2');
      refBox.appendChild(el('strong', '', t('reportRangeNoteTitle')));
      refBox.appendChild(el('span', '', data.rangeNote));
      wrapper.appendChild(refBox);
    }

    if (data.disclaimer) {
      wrapper.appendChild(el('p', 'chat-disclaimer mt-1', data.disclaimer));
    }

    wrapper.appendChild(
      el(
        'p',
        'muted small-meta',
        `${t('reportPrivacyConfirm')} · ${t('chatReviewedLabel')}: ${data.lastReviewed}`
      )
    );

    container.replaceChildren(wrapper);
  }

  async function analyzeFile(file) {
    const container = document.getElementById('report-results');
    const { getLanguage, t } = window.ArogyavaniI18n;
    const lang = getLanguage();

    if (file.size > 5 * 1024 * 1024) {
      const errBox = el('div', 'notice notice--warning');
      errBox.appendChild(el('strong', '', t('reportTooLargeErr')));
      container.replaceChildren(errBox);
      return;
    }

    container.replaceChildren(el('p', 'muted', t('reportAnalyzing')));

    const formData = new FormData();
    formData.append('report', file);
    formData.append('language', lang);

    try {
      const res = await window.fetch('/api/reports/analyze', {
        method: 'POST',
        body: formData,
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || t('reportGenericErr'));
      }
      lastResult = payload;
      lastSourceMode = 'file';
      renderFindings(payload);
    } catch (err) {
      const errBox = el('div', 'notice notice--warning');
      errBox.appendChild(el('strong', '', err.message || t('reportGenericErr')));
      container.replaceChildren(errBox);
    }
  }

  async function analyzeText(text) {
    const container = document.getElementById('report-results');
    const { getLanguage, t } = window.ArogyavaniI18n;
    const lang = getLanguage();

    container.replaceChildren(el('p', 'muted', t('reportAnalyzing')));

    try {
      const payload = await window.ArogyavaniApi.postJson('/api/reports/analyze', {
        text,
        language: lang,
      });
      lastResult = payload;
      lastSourceMode = 'text';
      renderFindings(payload);
    } catch (err) {
      const errBox = el('div', 'notice notice--warning');
      errBox.appendChild(el('strong', '', err.message || t('reportGenericErr')));
      container.replaceChildren(errBox);
    }
  }

  async function loadSyntheticSample(sampleUrl) {
    const textarea = document.getElementById('report-text');
    const { t } = window.ArogyavaniI18n;
    if (!textarea) return;

    try {
      const res = await window.fetch(sampleUrl);
      if (!res.ok) throw new Error('Sample load failed');
      const text = await res.text();
      textarea.value = text;
      textarea.focus();
      await analyzeText(text);
    } catch (_err) {
      const container = document.getElementById('report-results');
      if (container) {
        container.replaceChildren(el('p', 'muted', t('reportSampleErr')));
      }
    }
  }

  async function loadGlossaryPreview() {
    const list = document.getElementById('glossary-list');
    if (!list || !window.ArogyavaniApi || !window.ArogyavaniI18n) return;
    const lang = window.ArogyavaniI18n.getLanguage();

    try {
      const data = await window.ArogyavaniApi.getJson(`/api/reports/glossary?lang=${lang}`);
      const chips = el('div', 'filter-chips');
      (data.terms || []).forEach((term) => {
        chips.appendChild(el('span', 'voice-pill voice-pill--ok', term.name));
      });
      list.replaceChildren(chips);
    } catch (_err) {
      list.replaceChildren();
    }
  }

  function initReports() {
    const fileForm = document.getElementById('report-file-form');
    const fileInput = document.getElementById('report-file');
    const textForm = document.getElementById('report-text-form');
    const textInput = document.getElementById('report-text');
    const sampleCbc = document.getElementById('load-sample-cbc');
    const sampleMetabolic = document.getElementById('load-sample-metabolic');
    const clearBtn = document.getElementById('report-clear');

    if (fileForm && fileInput) {
      fileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const file = fileInput.files && fileInput.files[0];
        if (!file) {
          fileInput.focus();
          return;
        }
        analyzeFile(file);
      });
    }

    if (textForm && textInput) {
      textForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = textInput.value.trim();
        if (!text) {
          textInput.focus();
          return;
        }
        analyzeText(text);
      });
    }

    if (sampleCbc) {
      sampleCbc.addEventListener('click', () =>
        loadSyntheticSample('/samples/synthetic-cbc-report.txt')
      );
    }
    if (sampleMetabolic) {
      sampleMetabolic.addEventListener('click', () =>
        loadSyntheticSample('/samples/synthetic-metabolic-report.txt')
      );
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (fileInput) fileInput.value = '';
        if (textInput) textInput.value = '';
        lastResult = null;
        lastSourceMode = null;
        const container = document.getElementById('report-results');
        if (container) container.replaceChildren();
      });
    }

    function updatePlaceholders() {
      if (textInput && window.ArogyavaniI18n) {
        textInput.placeholder = window.ArogyavaniI18n.t('reportTextPlaceholder');
      }
    }

    updatePlaceholders();
    loadGlossaryPreview();

    window.addEventListener('arogyavani:langchange', () => {
      updatePlaceholders();
      loadGlossaryPreview();
      // Re-analyze pasted text in new language for translated explanations
      if (lastSourceMode === 'text' && textInput && textInput.value.trim()) {
        analyzeText(textInput.value.trim());
      } else if (lastResult) {
        renderFindings(lastResult);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initReports);
  } else {
    initReports();
  }
})();
