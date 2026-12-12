// Browser viewer controller for Nearby Exoplanet Atlas.
import {
  KNOWN_ATLAS_PARAMS,
  filterPlanets,
  measurement,
  parseAtlasState,
  serializeAtlasState,
  sizeStudy,
  sortPlanets
} from './atlas-state.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Each cell has the same pixel width. The two models use identical framing.
export function renderSizeStudy(rows, { links = false } = {}) {
  return sizeStudy(rows).map(({ id, label, radius, diameter }, index) => {
    const image = diameter === null
      ? '<span class="unknown" aria-hidden="true">?</span>'
      : '<img alt="" width="640" height="640" src="src/models/' + (index ? 'planet' : 'earth') +
          '.webp" style="width:' + (diameter * 100).toFixed(6) + '%" />';
    const caption = '<span class="body-name">' + esc(label) + '</span>' +
      '<span class="body-size">' + (radius ? esc(measurement(radius, 'R⊕', 5)) : 'Radius unavailable') + '</span>';
    const content = '<span class="body-orb">' + image + '</span>' + caption;
    if (links && id) {
      return '<a class="body-cell" data-view-link href="?view=single&amp;planet=' +
        encodeURIComponent(id) + '">' + content + '</a>';
    }
    return '<div class="body-cell" data-reference="' + (index === 0) + '">' + content + '</div>';
  }).join('');
}

export function initAtlasApp({
  windowObj = typeof window !== 'undefined' ? window : undefined,
  documentObj = typeof document !== 'undefined' ? document : undefined,
  navigatorObj = typeof navigator !== 'undefined' ? navigator : undefined
} = {}) {
  const dataEl = documentObj?.getElementById('atlas-data');
  if (!dataEl) return null;

  const DATA = JSON.parse(dataEl.textContent);
  const planets = sortPlanets(DATA.planets || []);
  const planetById = new Map(planets.map((p) => [p.planet_id, p]));
  const methods = [...new Set(planets.map((p) => (p.discovery_method || '').trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'en')
  );

  const planetSel = documentObj.getElementById('planet-select');
  const searchInput = documentObj.getElementById('compare-search-input');
  const methodSel = documentObj.getElementById('compare-method-select');
  const maxDistInput = documentObj.getElementById('compare-max-dist-input');
  const pickerEl = documentObj.getElementById('compare-planet-picker');
  const clearBtn = documentObj.getElementById('compare-clear-btn');
  const filterSummaryEl = documentObj.getElementById('compare-filter-summary');
  const copyShareBtn = documentObj.getElementById('copy-share-link');
  const shareStatusEl = documentObj.getElementById('share-status');
  const shareLink = documentObj.getElementById('share-url');
  const distanceNote = documentObj.getElementById('compare-dist-note');
  const clearPicks = documentObj.getElementById('compare-clear-picks');
  const study = documentObj.getElementById('radius-study');
  const chart = documentObj.getElementById('radius-bodies');
  const chartNav = documentObj.getElementById('radius-nav');
  const prev = documentObj.getElementById('radius-prev');
  const next = documentObj.getElementById('radius-next');
  let shareRevision = 0;

  function clearShare() {
    shareRevision++;
    shareStatusEl.textContent = '';
    shareLink.hidden = true;
    shareLink.value = '';
  }

  function distanceError(invalid) {
    maxDistInput.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    distanceNote.textContent = invalid
      ? 'Enter a distance above 0 and up to 10,000 pc. Distance filtering is off.'
      : '';
  }

  function updateChartNav() {
    const remaining = chart.scrollWidth - chart.clientWidth;
    chartNav.hidden = study.hidden || remaining <= 1;
    prev.disabled = chart.scrollLeft <= 1;
    next.disabled = chart.scrollLeft >= remaining - 1;
  }

  function stepChart(direction) {
    // Move by whole globes, leaving one in common between adjacent views.
    const [first, second] = chart.children;
    if (!second) return;
    const stride = second.offsetLeft - first.offsetLeft;
    chart.scrollLeft += direction * stride * Math.max(1, Math.floor(chart.clientWidth / stride) - 1);
    updateChartNav();
  }

  prev.addEventListener('click', () => stepChart(-1));
  next.addEventListener('click', () => stepChart(1));
  chart.addEventListener('scroll', updateChartNav, { passive: true });
  windowObj?.addEventListener?.('resize', updateChartNav);

  for (const p of planets) {
    const opt = documentObj.createElement('option');
    opt.value = p.planet_id;
    opt.textContent = p.planet_id.toUpperCase() + ' · ' + p.planet_name + ' (' + measurement(p.distance_pc, 'pc') + ')';
    planetSel.appendChild(opt);
  }

  const allMethodsOpt = documentObj.createElement('option');
  allMethodsOpt.value = '';
  allMethodsOpt.textContent = 'All discovery methods (' + methods.length + ')';
  methodSel.appendChild(allMethodsOpt);
  for (const m of methods) {
    const opt = documentObj.createElement('option');
    opt.value = m;
    opt.textContent = m;
    methodSel.appendChild(opt);
  }

  const choices = [];
  for (const p of planets) {
    const lbl = documentObj.createElement('label');
    lbl.className = 'picker-chip';
    const cb = documentObj.createElement('input');
    cb.type = 'checkbox';
    cb.value = p.planet_id;
    cb.setAttribute('data-planet-id', p.planet_id);
    const span = documentObj.createElement('span');
    span.innerHTML =
      esc(p.planet_name) +
      ' <span class="picker-meta">(' +
      esc(measurement(p.distance_pc, 'pc')) +
      ')</span>';
    lbl.appendChild(cb);
    lbl.appendChild(span);
    pickerEl.appendChild(lbl);
    choices.push({ label: lbl, id: cb.value });
  }

  const defaultState = {
    view: 'single',
    planet: planets[0]?.planet_id || ''
  };

  let state = {
    view: defaultState.view,
    planet: defaultState.planet,
    planets: [],
    method: '',
    max_dist_pc: '',
    q: ''
  };

  const tabs = [
    ['single', 'tab-single', 'view-single'],
    ['compare', 'tab-compare', 'view-compare'],
    ['catalog', 'tab-catalog', 'view-catalog']
  ];

  function setActiveTab(view) {
    for (const [key, btnId, panelId] of tabs) {
      const active = key === view;
      const tab = documentObj.getElementById(btnId);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
      documentObj.getElementById(panelId).classList.toggle('hidden', !active);
    }
    if (view === 'compare') updateChartNav();
  }

  function syncControlsFromState() {
    distanceError(false);
    setActiveTab(state.view);
    planetSel.value = planetById.has(state.planet) ? state.planet : defaultState.planet;
    methodSel.value = state.method || '';
    maxDistInput.value = state.max_dist_pc !== '' && state.max_dist_pc !== undefined ? String(state.max_dist_pc) : '';
    searchInput.value = state.q || '';
    const selectedSet = new Set(state.planets || []);
    const checkboxes = pickerEl.querySelectorAll('input[type="checkbox"]');
    for (const cb of checkboxes) {
      cb.checked = selectedSet.has(cb.value);
    }
  }

  function pushUrlState(mode) {
    clearShare();
    if (!windowObj || !windowObj.history) return;
    const fn = mode === 'push' ? windowObj.history.pushState : windowObj.history.replaceState;
    if (typeof fn !== 'function') return;
    const qs = serializeAtlasState(state, { ...defaultState, omitDefaults: true });
    const pathname = windowObj.location?.pathname || '/';
    const nextUrl = pathname + qs;
    try {
      fn.call(windowObj.history, null, '', nextUrl);
    } catch {
      // Ignore in restricted origins
    }
  }

  function renderSingle() {
    const p = planetById.get(planetSel.value) || planets[0];
    if (!p) return;

    const system = planets.filter(other => other.hostname === p.hostname);
    const others = system.length > 1;
    documentObj.getElementById('single-card-summary').innerHTML =
      '<div class="summary-main">' +
        '<div class="eyebrow">' + esc(p.planet_id.toUpperCase()) + ' &nbsp; / &nbsp; ' + esc(measurement(p.distance_ly, 'light-years', 3)) + '</div>' +
        '<h2 class="planet-heading">' + esc(p.planet_name) + '</h2>' +
        '<p>Orbits <strong>' + esc(p.hostname) + '</strong>' +
          (p.orbital_period_days > 0 ? ' every ' + esc(measurement(p.orbital_period_days, 'Earth days', 3)) : '') + '.</p>' +
        '<p class="discovery">' + esc(p.discovery_method) + ' · ' + esc(p.discovery_year) + '<br>' + esc(p.discovery_facility) + '</p>' +
        '<div class="summary-links"><a data-view-link href="' +
          esc(serializeAtlasState({view:'compare', planets:system.map(q=>q.planet_id)})) +
          '">' + (others ? 'Compare this system' : 'Choose comparison') + '</a>' +
          '<a href="thumbs/' + esc(p.planet_id) + '.svg">Data card</a></div>' +
      '</div>' +
      '<figure class="radius-view"><figcaption>Radius relative to Earth</figcaption>' +
      '<div class="size-pair">' + renderSizeStudy([p]) + '</div></figure>';
    const cards = [
      { label: 'Distance', value: measurement(p.distance_pc, 'pc'), sub: measurement(p.distance_ly, 'light-years') },
      { label: 'Planet radius', value: measurement(p.radius_earth, 'R⊕', 3), sub: 'Earth radii' },
      { label: 'Planet mass', value: measurement(p.mass_earth, 'M⊕', 3), sub: 'Earth masses' },
      { label: 'Orbital period', value: measurement(p.orbital_period_days, 'd', 3), sub: 'Semi-major axis ' + measurement(p.semi_major_axis_au, 'AU', 4) },
      { label: 'Equilibrium temperature', value: measurement(p.equilibrium_temp_k, 'K', 0), sub: 'Blackbody estimate' },
      { label: 'Insolation', value: measurement(p.insolation_earth, 'S⊕', 3), sub: 'Flux relative to Earth' },
      { label: 'Host star temperature', value: measurement(p.stellar_teff_k, 'K', 0), sub: 'Radius ' + measurement(p.stellar_radius_solar, 'R☉', 3) + ' · Mass ' + measurement(p.stellar_mass_solar, 'M☉', 3) },
      { label: 'Sky coordinates', value: measurement(p.ra_deg, '°', 3) + ' / ' + measurement(p.dec_deg, '°', 3), sub: 'ICRS RA / Dec' }
    ];
    documentObj.getElementById('single-metrics').innerHTML = cards
      .map(
        (c) =>
          '<div class="metric">' +
          '<div class="metric-label">' + esc(c.label) + '</div>' +
          '<div class="metric-value">' + esc(c.value) + '</div>' +
          '<div class="metric-sub">' + esc(c.sub) + '</div>' +
          '</div>'
      )
      .join('');

    documentObj.getElementById('single-provenance').innerHTML =
      '<div class="source-links"><a href="' + esc(p.source_url) + '" target="_blank" rel="noopener noreferrer">' +
        'NASA archive for ' + esc(p.planet_name) + '</a>' +
        '<a href="data/' + esc(p.planet_id) + '/data.json">Source record · ' + esc(p.canonical_bytes) + ' bytes</a></div>' +
      '<details><summary>Verify source files</summary><dl class="hash-list">' +
      '<dt>NASA TAP row · ' + esc(p.source_bytes) + ' bytes</dt><dd>' + esc(p.source_sha256) + '</dd>' +
      (p.canonical_sha256 ? '<dt>Record · ' + esc(p.licence) + '</dt><dd>' + esc(p.canonical_sha256) + '</dd>' : '') +
      '</dl><p>Both digests use SHA-256.</p></details>';
  }

  function renderCompare() {
    const matches = filterPlanets(planets, {
      q: state.q, method: state.method, max_dist_pc: state.max_dist_pc
    });
    const matching = new Set(matches.map(p => p.planet_id));
    const selected = new Set(state.planets);
    const filtered = selected.size ? matches.filter(p => selected.has(p.planet_id)) : matches;
    const outside = selected.size ? selected.size - filtered.length : 0;
    for (const { label, id } of choices) label.hidden = !matching.has(id) && !selected.has(id);
    pickerEl.hidden = !matches.length && !selected.size;
    clearPicks.hidden = !selected.size;
    const parts = ['Showing ' + filtered.length + ' of ' + planets.length + ' planets by distance'];
    if (selected.size) parts.push(selected.size + ' selected');
    if (outside) parts.push(outside + ' outside the filters');
    filterSummaryEl.textContent = parts.join(' · ');

    study.hidden = filtered.length === 0;
    chart.innerHTML = renderSizeStudy(filtered, { links: true });
    chart.scrollLeft = 0;
    updateChartNav();
    const tbody = documentObj.getElementById('compare-tbody');
    if (filtered.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="9" style="color:var(--ink-muted);text-align:center;padding:18px;">No planets match. Try removing a selection or clearing the filters.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (p) =>
          '<tr data-planet-id="' + esc(p.planet_id) + '">' +
          '<td><a data-view-link href="?view=single&amp;planet=' + encodeURIComponent(p.planet_id) + '">' + esc(p.planet_name) + '</a><div class="cell-sub">' + esc(p.planet_id.toUpperCase()) + ' · Host: ' + esc(p.hostname) + '</div></td>' +
          '<td class="num">' + esc(measurement(p.distance_pc, 'pc')) + '<div class="cell-sub">' + esc(measurement(p.distance_ly, 'ly')) + '</div></td>' +
          '<td>' + esc(p.discovery_method) + ' (' + esc(String(p.discovery_year)) + ')<div class="cell-sub">' + esc(p.discovery_facility) + '</div></td>' +
          '<td class="num">' + esc(measurement(p.radius_earth, '', 3)) + '</td>' +
          '<td class="num">' + esc(measurement(p.mass_earth, '', 3)) + '</td>' +
          '<td class="num">' + esc(measurement(p.orbital_period_days, '', 3)) + '</td>' +
          '<td class="num">' + esc(measurement(p.equilibrium_temp_k, '', 0)) + '</td>' +
          '<td class="num">' + esc(measurement(p.insolation_earth, '', 3)) + '</td>' +
          '<td><a href="' + esc(p.source_url) + '" target="_blank" rel="noopener noreferrer">NASA Archive</a>' +
          '<div class="cell-sub"><span class="hash" title="' + esc(p.source_sha256) + '">' + esc(p.source_sha256.slice(0, 14)) + '…</span></div></td>' +
          '</tr>'
      )
      .join('');
  }

  function renderCatalog() {
    const tbody = documentObj.getElementById('catalog-tbody');
    tbody.innerHTML = planets
      .map(
        (p) =>
          '<tr data-planet-id="' + esc(p.planet_id) + '">' +
          '<td><code>' + esc(p.planet_id) + '</code></td>' +
          '<td><a data-view-link href="?view=single&amp;planet=' + encodeURIComponent(p.planet_id) + '">' + esc(p.planet_name) + '</a><div class="cell-sub">Host: ' + esc(p.hostname) + '</div></td>' +
          '<td>' + esc(p.tier || 'starter') + '</td>' +
          '<td class="num">' + esc(measurement(p.distance_pc, 'pc')) + '</td>' +
          '<td>' + esc(p.discovery_method) + ' (' + esc(String(p.discovery_year)) + ')</td>' +
          '<td>' + esc(p.discovery_facility) + '</td>' +
          '<td><a href="data/' + esc(p.planet_id) + '/data.json">data.json</a> · <a href="thumbs/' + esc(p.planet_id) + '.svg">card.svg</a> · <a href="' + esc(p.source_url) + '" target="_blank" rel="noopener noreferrer">NASA</a></td>' +
          '</tr>'
      )
      .join('');
  }

  function applyUrlFromWindow(replaceInvalid) {
    clearShare();
    const search = windowObj?.location?.search || '';
    const hash = windowObj?.location?.hash || '';
    const parsed = parseAtlasState(search, hash, DATA);
    state = {
      view: parsed.view,
      planet: parsed.planet,
      planets: parsed.planets,
      method: parsed.method,
      max_dist_pc: parsed.max_dist_pc,
      q: parsed.q
    };
    syncControlsFromState();
    renderSingle();
    renderCompare();
    if (replaceInvalid && (parsed.hadUnknownParams || (hash && hash.includes('=')))) {
      pushUrlState('replace');
    }
  }

  function activate(key) {
    if (state.view === key) return;
    state.view = key;
    setActiveTab(key);
    pushUrlState('push');
  }

  tabs.forEach(([key, btnId], index) => {
    const tab = documentObj.getElementById(btnId);
    tab.addEventListener('click', () => activate(key));
    tab.addEventListener('keydown', e => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      const pos = {
        Home: 0, End: tabs.length - 1,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length
      }[e.key];
      if (!Number.isInteger(pos)) return;
      e.preventDefault();
      const [target, id] = tabs[pos];
      activate(target);
      documentObj.getElementById(id).focus();
    });
  });

  planetSel.addEventListener('change', () => {
    state.planet = planetSel.value;
    renderSingle();
    pushUrlState('replace');
  });

  function onFilterChange() {
    state.q = (searchInput.value || '').trim().slice(0, 80);
    state.method = methodSel.value || '';
    const rawDist = (maxDistInput.value || '').trim();
    const numDist = rawDist ? Number(rawDist) : NaN;
    state.max_dist_pc = Number.isFinite(numDist) && numDist > 0 && numDist <= 10000 ? numDist : '';
    distanceError(Boolean(maxDistInput.validity?.badInput || (rawDist && state.max_dist_pc === '')));
    pickerEl.scrollTop = 0;
    renderCompare();
    pushUrlState('replace');
  }

  searchInput.addEventListener('input', onFilterChange);
  searchInput.addEventListener('change', onFilterChange);
  methodSel.addEventListener('change', onFilterChange);
  maxDistInput.addEventListener('input', onFilterChange);
  maxDistInput.addEventListener('change', onFilterChange);

  pickerEl.addEventListener('change', () => {
    const checked = [];
    for (const cb of pickerEl.querySelectorAll('input[type="checkbox"]')) {
      if (cb.checked) checked.push(cb.value);
    }
    state.planets = checked;
    renderCompare();
    pushUrlState('replace');
  });

  clearPicks.addEventListener('click', () => {
    state.planets = [];
    for (const cb of pickerEl.querySelectorAll('input[type="checkbox"]')) cb.checked = false;
    renderCompare();
    searchInput.focus();
    pushUrlState('replace');
  });

  clearBtn.addEventListener('click', () => {
    state.q = '';
    state.method = '';
    state.max_dist_pc = '';
    state.planets = [];
    syncControlsFromState();
    renderCompare();
    pushUrlState('replace');
  });

  copyShareBtn.addEventListener('click', async () => {
    const { origin = '', pathname = '/' } = windowObj?.location || {};
    const base = /^https?:\/\//.test(origin) ? origin + pathname : 'https://loopfunder.github.io/exoplanet-atlas/';
    const shareUrl = base + serializeAtlasState(state);
    pushUrlState('replace');
    const requested = shareRevision;
    if (typeof navigatorObj?.clipboard?.writeText === 'function') {
      try {
        await navigatorObj.clipboard.writeText(shareUrl);
        if (requested === shareRevision) shareStatusEl.textContent = 'Share link copied.';
        return;
      } catch {
        // Restricted clipboard. Select the same URL for manual copying below.
      }
    }
    if (requested !== shareRevision) return;
    shareStatusEl.textContent = 'Select and copy this link.';
    shareLink.value = shareUrl;
    shareLink.hidden = false;
    shareLink.focus();
    shareLink.select();
  });

  if (windowObj && typeof windowObj.addEventListener === 'function') {
    windowObj.addEventListener('hashchange', () => {
      const hash = new URLSearchParams((windowObj.location.hash || '').replace(/^#\??/, ''));
      if (KNOWN_ATLAS_PARAMS.some(key => hash.has(key))) applyUrlFromWindow(true);
    });
    windowObj.addEventListener('popstate', () => {
      applyUrlFromWindow(false);
    });
  }

  applyUrlFromWindow(true);
  renderCatalog();
  return { getState: () => ({ ...state }) };
}

if (typeof document !== 'undefined' && document.getElementById('atlas-data')) {
  initAtlasApp();
}
