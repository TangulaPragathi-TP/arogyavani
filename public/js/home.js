'use strict';

/**
 * Home page controller:
 * - Loads real backend status from GET /api/health
 * - Loads planned Phase 2 modules honestly from GET /api/phase2
 * Uses safe DOM creation (textContent) — never injects untrusted HTML.
 */
(function () {
  function makeElement(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === 'string') el.textContent = text;
    return el;
  }

  function renderStatusItem(label, value, note) {
    const item = makeElement('div', 'status-item');
    item.appendChild(makeElement('div', 'status-item__label', label));
    item.appendChild(makeElement('div', 'status-item__value', value));
    if (note) {
      item.appendChild(makeElement('div', 'status-item__note', note));
    }
    return item;
  }

  async function loadHealthStatus() {
    const container = document.getElementById('system-status');
    if (!container || !window.ArogyavaniApi || !window.ArogyavaniI18n) return;

    const { t } = window.ArogyavaniI18n;
    container.replaceChildren(makeElement('p', 'muted', t('statusLoading')));

    try {
      const data = await window.ArogyavaniApi.getJson('/api/health');
      const grid = makeElement('div', 'status-list');

      grid.appendChild(
        renderStatusItem(
          t('statusServerLabel'),
          data.ok ? `Online (v${data.version})` : 'Offline',
          `Env: ${data.environment} · Uptime: ${data.uptimeSeconds}s`
        )
      );

      grid.appendChild(
        renderStatusItem(
          t('statusDbLabel'),
          data.database && data.database.connected ? 'Connected' : data.database.status,
          (data.database && data.database.note) || ''
        )
      );

      grid.appendChild(
        renderStatusItem(
          t('statusAiLabel'),
          data.ai ? data.ai.status : 'unknown',
          (data.ai && data.ai.note) || ''
        )
      );

      container.replaceChildren(grid);
    } catch (_err) {
      const alert = makeElement('div', 'notice notice--warning');
      alert.appendChild(makeElement('strong', '', t('statusError')));
      container.replaceChildren(alert);
    }
  }

  async function loadPhase2Roadmap() {
    const container = document.getElementById('phase2-list');
    if (!container || !window.ArogyavaniApi || !window.ArogyavaniI18n) return;

    const { t } = window.ArogyavaniI18n;
    container.replaceChildren(makeElement('p', 'muted', t('phase2Loading')));

    try {
      const data = await window.ArogyavaniApi.getJson('/api/phase2');
      const grid = makeElement('div', 'grid grid--2');
      const modules = data && data.modules ? Object.values(data.modules) : [];

      modules.forEach((mod) => {
        const card = makeElement('article', 'card card--planned');
        card.appendChild(makeElement('span', 'badge badge--planned', t('badgePlanned')));
        card.appendChild(makeElement('h3', '', mod.name));
        card.appendChild(makeElement('p', '', mod.description));
        grid.appendChild(card);
      });

      container.replaceChildren(grid);
    } catch (_err) {
      container.replaceChildren(makeElement('p', 'muted', t('phase2Error')));
    }
  }

  function initHome() {
    loadHealthStatus();
    loadPhase2Roadmap();

    window.addEventListener('arogyavani:langchange', () => {
      loadHealthStatus();
      loadPhase2Roadmap();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHome);
  } else {
    initHome();
  }
})();
