'use strict';

/**
 * Government Hospital & PHC Locator UI (Stage 7).
 * Uses OpenStreetMap Nominatim & Overpass API via backend.
 * Low-data first: shows a fast text list by default and loads the embedded
 * OpenStreetMap iframe only when the user explicitly clicks "Show map".
 * Coordinates are never stored in any database.
 */
(function () {
  let currentCoords = null;
  let currentLabel = '';
  let lastData = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
  }

  function safeOsmUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' && parsed.hostname === 'www.openstreetmap.org') {
        return parsed.href;
      }
    } catch (_err) {
      // Ignore invalid URL
    }
    return null;
  }

  function sanitizeTel(phone) {
    return String(phone || '').replace(/[^0-9+]/g, '');
  }

  function getSelectedRadius() {
    const select = document.getElementById('locator-radius');
    return select ? Number.parseInt(select.value, 10) || 10000 : 10000;
  }

  function isGovtOnly() {
    const toggle = document.getElementById('locator-govt-only');
    return Boolean(toggle && toggle.checked);
  }

  function buildEmbedUrl(lat, lon) {
    const delta = 0.04;
    const bbox = [lon - delta, lat - delta, lon + delta, lat + delta].join(',');
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(`${lat},${lon}`)}`;
  }

  function hideMap() {
    const mapWrap = document.getElementById('locator-map-wrap');
    if (mapWrap) {
      mapWrap.replaceChildren();
      mapWrap.hidden = true;
    }
  }

  function showMap(lat, lon, title) {
    const mapWrap = document.getElementById('locator-map-wrap');
    if (!mapWrap) return;

    const iframe = document.createElement('iframe');
    iframe.className = 'osm-map-frame';
    iframe.src = buildEmbedUrl(lat, lon);
    iframe.title = title || 'OpenStreetMap location view';
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer';

    mapWrap.replaceChildren(iframe);
    mapWrap.hidden = false;
  }

  function renderStatus(message, isWarning) {
    const status = document.getElementById('locator-status');
    if (!status) return;
    if (!message) {
      status.replaceChildren();
      return;
    }
    const box = el('div', `notice${isWarning ? ' notice--warning' : ''}`);
    box.appendChild(el('span', '', message));
    status.replaceChildren(box);
  }

  function renderPlaceChoices(places) {
    const container = document.getElementById('locator-places');
    if (!container || !window.ArogyavaniI18n) return;
    const { t } = window.ArogyavaniI18n;

    if (!places || places.length === 0) {
      container.replaceChildren(el('p', 'muted', t('locatorNoPlaces')));
      return;
    }

    const wrap = el('div', 'place-choices');
    wrap.appendChild(el('div', 'quick-prompts__label', t('locatorChoosePlace')));

    const list = el('div', 'filter-chips');
    places.forEach((place) => {
      const btn = el('button', 'filter-chip', place.displayName);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        currentCoords = { lat: place.lat, lon: place.lon };
        currentLabel = place.displayName;
        container.replaceChildren();
        loadNearbyFacilities();
      });
      list.appendChild(btn);
    });
    wrap.appendChild(list);
    container.replaceChildren(wrap);
  }

  function renderFacilities(data) {
    const container = document.getElementById('locator-results');
    const meta = document.getElementById('locator-meta');
    if (!container || !window.ArogyavaniI18n) return;

    const { t } = window.ArogyavaniI18n;

    if (meta) {
      const labelPart = currentLabel ? `${currentLabel} · ` : '';
      const cachePart = data.cached ? ` (${t('locatorCachedLabel')})` : '';
      meta.textContent = `${labelPart}${data.count} / ${data.totalFound} ${t('locatorShownLabel')} · ${data.governmentTaggedCount} ${t('locatorGovtTaggedCount')}${cachePart}`;
    }

    const wrapper = el('div');

    if (currentCoords) {
      const mapRow = el('div', 'locator-map-actions');
      const mapBtn = el('button', 'btn btn--secondary btn--sm', t('locatorShowMapBtn'));
      mapBtn.type = 'button';
      mapBtn.addEventListener('click', () => {
        showMap(currentCoords.lat, currentCoords.lon, currentLabel || 'Selected area');
      });
      mapRow.appendChild(mapBtn);
      wrapper.appendChild(mapRow);
    }

    if (!data.facilities || data.facilities.length === 0) {
      const empty = el('div', 'notice mt-1');
      empty.appendChild(el('strong', '', t('locatorEmptyTitle')));
      empty.appendChild(el('span', '', t('locatorEmptyBody')));
      wrapper.appendChild(empty);
      container.replaceChildren(wrapper);
      return;
    }

    const grid = el('div', 'grid grid--2 mt-1');
    data.facilities.forEach((f) => {
      const card = el(
        'article',
        `card facility-card${f.isGovernmentTagged ? ' facility-card--govt' : ''}`
      );

      const top = el('div', 'helpline-card__top');
      top.appendChild(
        el(
          'span',
          f.isGovernmentTagged ? 'badge badge--active' : 'badge badge--upcoming',
          f.isGovernmentTagged ? t('locatorBadgeGovt') : t('locatorBadgeUntagged')
        )
      );
      top.appendChild(el('strong', 'facility-distance', `${f.distanceKm} km`));
      card.appendChild(top);

      card.appendChild(el('h3', '', f.name));
      card.appendChild(
        el('div', 'facility-type muted', `${t('locatorTypeLabel')}: ${f.facilityType.toUpperCase()}`)
      );

      if (f.address) {
        card.appendChild(el('p', '', f.address));
      }
      if (f.openingHours) {
        card.appendChild(el('div', 'facility-detail', `${t('locatorHoursLabel')}: ${f.openingHours}`));
      }
      if (f.emergencyTag) {
        card.appendChild(el('div', 'facility-detail', `${t('locatorEmergencyTag')}: ${f.emergencyTag}`));
      }

      const actions = el('div', 'helpline-card__actions');
      const dirUrl = safeOsmUrl(f.directionsUrl);
      if (dirUrl) {
        const dirLink = el('a', 'btn btn--primary btn--sm', t('locatorDirectionsBtn'));
        dirLink.href = dirUrl;
        dirLink.target = '_blank';
        dirLink.rel = 'noopener noreferrer';
        actions.appendChild(dirLink);
      }

      const pinBtn = el('button', 'btn btn--secondary btn--sm', t('locatorPinMapBtn'));
      pinBtn.type = 'button';
      pinBtn.addEventListener('click', () => {
        showMap(f.lat, f.lon, f.name);
        const mapWrap = document.getElementById('locator-map-wrap');
        if (mapWrap) mapWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      actions.appendChild(pinBtn);

      if (f.phone) {
        const telLink = el('a', 'btn btn--secondary btn--sm', `${t('helplineCallBtn')} ${f.phone}`);
        telLink.href = `tel:${sanitizeTel(f.phone)}`;
        actions.appendChild(telLink);
      }

      const osmUrl = safeOsmUrl(f.osmUrl);
      if (osmUrl) {
        const osmLink = el('a', 'btn btn--secondary btn--sm', 'OpenStreetMap');
        osmLink.href = osmUrl;
        osmLink.target = '_blank';
        osmLink.rel = 'noopener noreferrer';
        actions.appendChild(osmLink);
      }

      card.appendChild(actions);
      grid.appendChild(card);
    });

    wrapper.appendChild(grid);

    if (data.disclaimer) {
      wrapper.appendChild(el('p', 'chat-disclaimer mt-2', data.disclaimer));
    }

    container.replaceChildren(wrapper);
  }

  async function loadNearbyFacilities() {
    if (!currentCoords || !window.ArogyavaniApi || !window.ArogyavaniI18n) return;
    const { t } = window.ArogyavaniI18n;
    const container = document.getElementById('locator-results');

    hideMap();
    renderStatus('', false);
    if (container) container.replaceChildren(el('p', 'muted', t('locatorLoadingFacilities')));

    const params = new URLSearchParams({
      lat: String(currentCoords.lat),
      lon: String(currentCoords.lon),
      radius: String(getSelectedRadius()),
      govtOnly: isGovtOnly() ? 'true' : 'false',
    });

    try {
      const data = await window.ArogyavaniApi.getJson(`/api/locator/nearby?${params.toString()}`, 15000);
      lastData = data;
      renderFacilities(data);
    } catch (err) {
      lastData = null;
      if (container) container.replaceChildren();
      renderStatus(err.message || t('locatorFetchErr'), true);
    }
  }

  async function handlePlaceSearch(event) {
    event.preventDefault();
    const input = document.getElementById('locator-query');
    if (!input || !window.ArogyavaniApi || !window.ArogyavaniI18n) return;
    const { t } = window.ArogyavaniI18n;
    const query = input.value.trim();
    if (query.length < 2) {
      input.focus();
      return;
    }

    hideMap();
    renderStatus(t('locatorSearchingPlace'), false);

    try {
      const data = await window.ArogyavaniApi.getJson(
        `/api/locator/search?q=${encodeURIComponent(query)}`,
        15000
      );
      renderStatus('', false);
      if (data.places && data.places.length === 1) {
        currentCoords = { lat: data.places[0].lat, lon: data.places[0].lon };
        currentLabel = data.places[0].displayName;
        document.getElementById('locator-places').replaceChildren();
        loadNearbyFacilities();
      } else {
        renderPlaceChoices(data.places || []);
      }
    } catch (err) {
      renderStatus(err.message || t('locatorSearchErr'), true);
    }
  }

  function handleUseMyLocation() {
    const { t } = window.ArogyavaniI18n;
    if (!navigator.geolocation) {
      renderStatus(t('locatorGeoUnsupported'), true);
      return;
    }

    renderStatus(t('locatorGeoRequesting'), false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        currentCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        currentLabel = t('locatorYourLocation');
        document.getElementById('locator-places').replaceChildren();
        loadNearbyFacilities();
      },
      () => {
        renderStatus(t('locatorGeoDenied'), true);
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }

  function initLocator() {
    const form = document.getElementById('locator-form');
    const geoBtn = document.getElementById('locator-geo-btn');
    const radiusSelect = document.getElementById('locator-radius');
    const govtToggle = document.getElementById('locator-govt-only');
    const input = document.getElementById('locator-query');

    if (form) form.addEventListener('submit', handlePlaceSearch);
    if (geoBtn) geoBtn.addEventListener('click', handleUseMyLocation);
    if (radiusSelect) {
      radiusSelect.addEventListener('change', () => {
        if (currentCoords) loadNearbyFacilities();
      });
    }
    if (govtToggle) {
      govtToggle.addEventListener('change', () => {
        if (currentCoords) loadNearbyFacilities();
      });
    }

    function updatePlaceholders() {
      if (input && window.ArogyavaniI18n) {
        input.placeholder = window.ArogyavaniI18n.t('locatorSearchPlaceholder');
      }
    }

    updatePlaceholders();

    window.addEventListener('arogyavani:langchange', () => {
      updatePlaceholders();
      if (lastData) renderFacilities(lastData);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLocator);
  } else {
    initLocator();
  }
})();
