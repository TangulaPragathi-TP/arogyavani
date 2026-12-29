'use strict';

/**
 * Interactive bilingual Helplines directory page.
 * Fetches verified entries from GET /api/helplines with safe DOM rendering.
 */
(function () {
  let activeCategory = 'all';
  let searchQuery = '';
  let cachedPayload = null;
  let searchTimer = null;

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
      // Invalid URL falls back safely
    }
    return null;
  }

  function sanitizeTel(number) {
    return String(number || '').replace(/[^0-9+]/g, '');
  }

  function renderCategoryFilters(categories) {
    const container = document.getElementById('helpline-filters');
    if (!container || !window.ArogyavaniI18n) return;
    const lang = window.ArogyavaniI18n.getLanguage();

    const fragment = document.createDocumentFragment();
    categories.forEach((cat) => {
      const btn = el(
        'button',
        `filter-chip${activeCategory === cat.id ? ' is-active' : ''}`,
        cat.label[lang] || cat.label.en
      );
      btn.type = 'button';
      btn.setAttribute('aria-pressed', activeCategory === cat.id ? 'true' : 'false');
      btn.addEventListener('click', () => {
        activeCategory = cat.id;
        loadHelplines();
      });
      fragment.appendChild(btn);
    });

    container.replaceChildren(fragment);
  }

  function renderHelplineCards(data) {
    const listContainer = document.getElementById('helpline-list');
    const metaContainer = document.getElementById('helpline-meta');
    if (!listContainer || !window.ArogyavaniI18n) return;

    const { getLanguage, t } = window.ArogyavaniI18n;
    const lang = getLanguage();

    if (metaContainer) {
      metaContainer.textContent = `${data.count} ${t('helplineCountLabel')} · ${t('helplineLastVerified')}: ${data.lastVerified}`;
    }

    if (!data.helplines || data.helplines.length === 0) {
      const empty = el('div', 'notice');
      empty.appendChild(el('strong', '', t('helplineEmptyTitle')));
      empty.appendChild(el('span', '', t('helplineEmptyBody')));
      listContainer.replaceChildren(empty);
      return;
    }

    const grid = el('div', 'grid grid--2');
    data.helplines.forEach((item) => {
      const card = el(
        'article',
        `card helpline-card${item.category === 'emergency' ? ' helpline-card--emergency' : ''}`
      );

      const topRow = el('div', 'helpline-card__top');
      const badgeClass =
        item.category === 'emergency' ? 'badge badge--danger' : 'badge badge--upcoming';
      topRow.appendChild(el('span', badgeClass, lang === 'te' ? item.coverageTe : item.coverage));
      topRow.appendChild(
        el('span', 'helpline-card__avail', lang === 'te' ? item.availabilityTe : item.availability)
      );
      card.appendChild(topRow);

      card.appendChild(el('h3', '', item.name[lang] || item.name.en));
      card.appendChild(el('div', 'helpline-card__number', item.number));
      card.appendChild(el('p', '', item.description[lang] || item.description.en));

      const actions = el('div', 'helpline-card__actions');
      const callLink = el(
        'a',
        `btn ${item.category === 'emergency' ? 'btn--danger' : 'btn--primary'}`,
        `${t('helplineCallBtn')} ${item.number}`
      );
      callLink.href = `tel:${sanitizeTel(item.number)}`;
      actions.appendChild(callLink);

      (item.altNumbers || []).forEach((alt) => {
        const altLink = el('a', 'btn btn--secondary', `${t('helplineAltBtn')} ${alt}`);
        altLink.href = `tel:${sanitizeTel(alt)}`;
        actions.appendChild(altLink);
      });
      card.appendChild(actions);

      const sourceLine = el('div', 'helpline-card__source');
      const validUrl = safeExternalUrl(item.sourceUrl);
      sourceLine.appendChild(el('span', '', `${t('helplineSourceLabel')}: `));
      if (validUrl) {
        const link = el('a', '', item.sourceName);
        link.href = validUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        sourceLine.appendChild(link);
      } else {
        sourceLine.appendChild(el('span', '', item.sourceName));
      }
      sourceLine.appendChild(
        el('span', '', ` · ${t('helplineLastVerified')}: ${item.lastVerified}`)
      );
      card.appendChild(sourceLine);

      grid.appendChild(card);
    });

    listContainer.replaceChildren(grid);
  }

  async function loadHelplines() {
    const listContainer = document.getElementById('helpline-list');
    if (!listContainer || !window.ArogyavaniApi || !window.ArogyavaniI18n) return;

    const { t } = window.ArogyavaniI18n;
    const params = new URLSearchParams();
    if (activeCategory && activeCategory !== 'all') {
      params.set('category', activeCategory);
    }
    if (searchQuery) {
      params.set('q', searchQuery);
    }

    const qs = params.toString();
    const url = qs ? `/api/helplines?${qs}` : '/api/helplines';

    listContainer.replaceChildren(el('p', 'muted', t('helplineLoading')));

    try {
      const data = await window.ArogyavaniApi.getJson(url);
      cachedPayload = data;
      renderCategoryFilters(data.categories || []);
      renderHelplineCards(data);
    } catch (_err) {
      const alert = el('div', 'notice notice--warning');
      alert.appendChild(el('strong', '', t('helplineError')));
      listContainer.replaceChildren(alert);
    }
  }

  function initHelplines() {
    const searchInput = document.getElementById('helpline-search');
    if (searchInput) {
      searchInput.addEventListener('input', (event) => {
        searchQuery = event.target.value.trim();
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(loadHelplines, 220);
      });
    }

    const clearBtn = document.getElementById('helpline-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        activeCategory = 'all';
        searchQuery = '';
        if (searchInput) searchInput.value = '';
        loadHelplines();
      });
    }

    function updatePlaceholders() {
      if (searchInput && window.ArogyavaniI18n) {
        searchInput.placeholder = window.ArogyavaniI18n.t('helplineSearchPlaceholder');
      }
    }

    updatePlaceholders();
    loadHelplines();

    window.addEventListener('arogyavani:langchange', () => {
      updatePlaceholders();
      if (cachedPayload) {
        renderCategoryFilters(cachedPayload.categories || []);
        renderHelplineCards(cachedPayload);
      } else {
        loadHelplines();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHelplines);
  } else {
    initHelplines();
  }
})();
