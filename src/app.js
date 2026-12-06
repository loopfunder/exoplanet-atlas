// Browser viewer controller for Nearby Exoplanet Atlas.
import {
  filterPlanets,
  parseAtlasState,
  serializeAtlasState,
  sortPlanets
} from './atlas-state.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(val, digits = 2) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  const n = Number(val);
  if (Math.abs(n) >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
  if (Math.abs(n) >= 10) return n.toFixed(Math.min(digits, 2));
  if (Math.abs(n) >= 1) return n.toFixed(digits);
  return Number(n.toPrecision(3)).toString();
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

  for (const p of planets) {
    const opt = documentObj.createElement('option');
    opt.value = p.planet_id;
    opt.textContent = p.planet_id.toUpperCase() + ' · ' + p.planet_name + ' (' + fmtNum(p.distance_pc, 2) + ' pc)';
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
      esc(fmtNum(p.distance_pc, 2)) +
      ' pc)</span>';
    lbl.appendChild(cb);
    lbl.appendChild(span);
    pickerEl.appendChild(lbl);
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
      documentObj.getElementById(btnId).setAttribute('aria-selected', active ? 'true' : 'false');
      documentObj.getElementById(panelId).classList.toggle('hidden', !active);
    }
  }

  function syncControlsFromState() {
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

    documentObj.getElementById('single-card-summary').innerHTML =
      '<div class="summary-main">' +
      '<span class="badge">' + esc(p.planet_id.toUpperCase()) + '</span> ' +
      '<strong class="planet-heading">' + esc(p.planet_name) + '</strong>' +
      '<div class="summary-sub">Host Star: <strong>' + esc(p.hostname) + '</strong> · ' +
      esc(p.discovery_method) + ' (' + esc(String(p.discovery_year)) + ') · ' +
      esc(p.discovery_facility) + '</div>' +
      '</div>' +
      '<div class="summary-thumb">' +
      '<img src="thumbs/' + esc(p.planet_id) + '.svg" alt="' + esc(p.planet_name) + ' parameter card" width="240" height="180" />' +
      '</div>';

    const cards = [
      { label: 'Distance', value: fmtNum(p.distance_pc, 2) + ' pc', sub: fmtNum(p.distance_ly, 2) + ' light-years' },
      { label: 'Planet Radius', value: fmtNum(p.radius_earth, 2) + ' R⊕', sub: 'Earth radii' },
      { label: 'Planet Mass', value: fmtNum(p.mass_earth, 2) + ' M⊕', sub: 'Earth masses' },
      { label: 'Orbital Period', value: fmtNum(p.orbital_period_days, 2) + ' d', sub: 'Semi-major axis ' + fmtNum(p.semi_major_axis_au, 4) + ' AU' },
      { label: 'Equilibrium Temp', value: fmtNum(p.equilibrium_temp_k, 0) + ' K', sub: 'Zero-albedo estimate' },
      { label: 'Insolation Flux', value: fmtNum(p.insolation_earth, 2) + ' S⊕', sub: 'Relative to Earth' },
      { label: 'Host Star Teff', value: fmtNum(p.stellar_teff_k, 0) + ' K', sub: 'Radius ' + fmtNum(p.stellar_radius_solar, 3) + ' R☉ · Mass ' + fmtNum(p.stellar_mass_solar, 3) + ' M☉' },
      { label: 'Sky Coordinates', value: fmtNum(p.ra_deg, 3) + '° / ' + fmtNum(p.dec_deg, 3) + '°', sub: 'ICRS RA / Dec' }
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
      '<div><strong>NASA Exoplanet Archive Overview:</strong> <a href="' + esc(p.source_url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.source_url) + '</a></div>' +
      '<div><strong>Canonical Slot File:</strong> <a href="data/' + esc(p.planet_id) + '/data.json">data/' + esc(p.planet_id) + '/data.json</a> (' + esc(String(p.canonical_bytes || '')) + ' bytes) · Licence: <strong>' + esc(p.licence) + '</strong></div>' +
      '<div><strong>NASA TAP Row SHA-256:</strong> <span class="hash">' + esc(p.source_sha256) + '</span> (' + esc(String(p.source_bytes)) + ' canonical bytes)</div>' +
      (p.canonical_sha256
        ? '<div><strong>Canonical data.json SHA-256:</strong> <span class="hash">' + esc(p.canonical_sha256) + '</span></div>'
        : '');
  }

  function renderCompare() {
    const filtered = filterPlanets(planets, {
      q: state.q,
      method: state.method,
      max_dist_pc: state.max_dist_pc,
      selectedIds: state.planets
    });

    const parts = ['Showing ' + filtered.length + ' of ' + planets.length + ' exoplanets (sorted by distance)'];
    if (state.method) parts.push('Method: ' + state.method);
    if (state.max_dist_pc !== '') parts.push('Max distance: ' + state.max_dist_pc + ' pc');
    if (state.q) parts.push('Search: "' + state.q + '"');
    if (state.planets.length > 0) parts.push(state.planets.length + ' selected');
    filterSummaryEl.textContent = parts.join(' · ');

    const tbody = documentObj.getElementById('compare-tbody');
    if (filtered.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="9" style="color:var(--ink-muted);text-align:center;padding:18px;">No exoplanets match the active search, method, distance, and selection filters. Use Clear filter to reset.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (p) =>
          '<tr data-planet-id="' + esc(p.planet_id) + '">' +
          '<td><strong>' + esc(p.planet_name) + '</strong><div class="cell-sub">' + esc(p.planet_id.toUpperCase()) + ' · Host: ' + esc(p.hostname) + '</div></td>' +
          '<td class="num">' + esc(fmtNum(p.distance_pc, 2)) + ' pc<div class="cell-sub">' + esc(fmtNum(p.distance_ly, 2)) + ' ly</div></td>' +
          '<td>' + esc(p.discovery_method) + ' (' + esc(String(p.discovery_year)) + ')<div class="cell-sub">' + esc(p.discovery_facility) + '</div></td>' +
          '<td class="num">' + esc(fmtNum(p.radius_earth, 2)) + '</td>' +
          '<td class="num">' + esc(fmtNum(p.mass_earth, 2)) + '</td>' +
          '<td class="num">' + esc(fmtNum(p.orbital_period_days, 2)) + '</td>' +
          '<td class="num">' + esc(fmtNum(p.equilibrium_temp_k, 0)) + '</td>' +
          '<td class="num">' + esc(fmtNum(p.insolation_earth, 2)) + '</td>' +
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
          '<td><strong>' + esc(p.planet_name) + '</strong><div class="cell-sub">Host: ' + esc(p.hostname) + '</div></td>' +
          '<td>' + esc(p.tier || 'starter') + '</td>' +
          '<td class="num">' + esc(fmtNum(p.distance_pc, 2)) + ' pc</td>' +
          '<td>' + esc(p.discovery_method) + ' (' + esc(String(p.discovery_year)) + ')</td>' +
          '<td>' + esc(p.discovery_facility) + '</td>' +
          '<td><a href="data/' + esc(p.planet_id) + '/data.json">data.json</a> · <a href="thumbs/' + esc(p.planet_id) + '.svg">card.svg</a> · <a href="' + esc(p.source_url) + '" target="_blank" rel="noopener noreferrer">NASA</a></td>' +
          '</tr>'
      )
      .join('');
  }

  function applyUrlFromWindow(replaceInvalid) {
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

  for (const [key, btnId] of tabs) {
    documentObj.getElementById(btnId).addEventListener('click', () => {
      state.view = key;
      setActiveTab(key);
      pushUrlState('push');
    });
  }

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
    const qs = serializeAtlasState(state);
    const origin =
      windowObj?.location?.origin && windowObj.location.origin !== 'null'
        ? windowObj.location.origin
        : '';
    const pathname = windowObj?.location?.pathname || '/';
    const shareUrl = origin + pathname + qs;
    pushUrlState('replace');
    try {
      if (navigatorObj?.clipboard && typeof navigatorObj.clipboard.writeText === 'function') {
        await navigatorObj.clipboard.writeText(shareUrl);
        shareStatusEl.textContent = 'Share link copied.';
      } else {
        shareStatusEl.textContent = 'Share URL ready: ' + shareUrl;
      }
    } catch {
      shareStatusEl.textContent = 'Share URL ready: ' + shareUrl;
    }
  });

  if (windowObj && typeof windowObj.addEventListener === 'function') {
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
