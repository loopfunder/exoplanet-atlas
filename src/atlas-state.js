/**
 * Pure URL state parser, serializer, and planet filter for Nearby Exoplanet Atlas.
 * Zero DOM dependencies so it can run in browsers via ESM and in Node unit tests.
 */

export const VALID_ATLAS_VIEWS = Object.freeze(['single', 'compare', 'catalog']);
export const DEFAULT_ATLAS_VIEW = 'single';
export const KNOWN_ATLAS_PARAMS = Object.freeze([
  'view',
  'tab',
  'planet',
  'planets',
  'method',
  'max_dist_pc',
  'q'
]);

const KNOWN_PARAM_SET = new Set(KNOWN_ATLAS_PARAMS);

// Only a finite positive distance can place a record on a distance scale.
function distanceOf(planet) {
  const value = planet?.distance_pc;
  return Number.isFinite(value) && value > 0 ? value : Infinity;
}

export function distanceRange(planets) {
  const values = planets.map(distanceOf).filter(Number.isFinite);
  if (!values.length) return 'Distance unavailable';
  const left = Math.min(...values);
  const right = Math.max(...values);
  if (left === right) return left.toFixed(2) + ' pc';
  return left.toFixed(2) + ' – ' + right.toFixed(1) + ' pc';
}

// The cards, numeric table and exported artwork should agree, including on
// nulls. Small orbital values need enough precision to avoid a spurious zero.
export function measurement(value, unit = '', digits = 2) {
  if (!Number.isFinite(value)) return '—';
  const number = value.toLocaleString('en-US', {
    ...(value !== 0 && Math.abs(value) < 1
      ? { maximumSignificantDigits: Math.max(3, digits) }
      : { maximumFractionDigits: digits })
  });
  return number + (unit && unit !== '°' ? ' ' : '') + unit;
}

export function sortPlanets(planets, sortBy = 'distance') {
  const list = [...(Array.isArray(planets) ? planets : [])];
  if (sortBy === 'name') {
    return list.sort((a, b) => {
      const byName = String(a?.planet_name || '').localeCompare(String(b?.planet_name || ''), 'en');
      if (byName !== 0) return byName;
      return String(a?.planet_id || '').localeCompare(String(b?.planet_id || ''), 'en');
    });
  }
  return list.sort((a, b) => {
    const da = distanceOf(a);
    const db = distanceOf(b);
    if (da !== db) return da - db;
    const byName = String(a?.planet_name || '').localeCompare(String(b?.planet_name || ''), 'en');
    if (byName !== 0) return byName;
    return String(a?.planet_id || '').localeCompare(String(b?.planet_id || ''), 'en');
  });
}

function extractQueryParams(search, hash) {
  const searchStr = typeof search === 'string' ? search.replace(/^\?/, '') : '';
  const searchParams = new URLSearchParams(searchStr);
  const hasKnownSearch = KNOWN_ATLAS_PARAMS.some((k) => searchParams.has(k));
  if (hasKnownSearch) {
    return searchParams;
  }

  const hashStr = typeof hash === 'string' ? hash.replace(/^#/, '').replace(/^\?/, '') : '';
  if (hashStr && hashStr.includes('=')) {
    const hashParams = new URLSearchParams(hashStr);
    const hasKnownHash = KNOWN_ATLAS_PARAMS.some((k) => hashParams.has(k));
    if (hasKnownHash) {
      return hashParams;
    }
  }
  return searchParams;
}

export function parseAtlasState(search, hash, data) {
  const sortedPlanets = sortPlanets(data?.planets ?? data?.records ?? []);
  const planetById = new Map(sortedPlanets.map((p) => [p.planet_id, p]));
  const methodByLower = new Map();
  for (const p of sortedPlanets) {
    const m = typeof p?.discovery_method === 'string' ? p.discovery_method.trim() : '';
    if (m && !methodByLower.has(m.toLowerCase())) {
      methodByLower.set(m.toLowerCase(), m);
    }
  }

  const defaultPlanet = sortedPlanets[0]?.planet_id || '';
  const params = extractQueryParams(search, hash);

  let hadUnknownParams = false;
  for (const key of params.keys()) {
    if (!KNOWN_PARAM_SET.has(key)) {
      hadUnknownParams = true;
    }
  }

  let method = '';
  if (params.has('method')) {
    const rawMethod = (params.get('method') || '').trim();
    if (rawMethod) {
      const matched = methodByLower.get(rawMethod.toLowerCase());
      if (matched) {
        method = matched;
      } else {
        hadUnknownParams = true;
      }
    }
  }

  let maxDistPc = '';
  if (params.has('max_dist_pc')) {
    const rawDist = (params.get('max_dist_pc') || '').trim();
    if (rawDist) {
      const num = Number(rawDist);
      if (Number.isFinite(num) && num > 0 && num <= 10000) {
        maxDistPc = num;
      } else {
        hadUnknownParams = true;
      }
    }
  }

  let q = '';
  if (params.has('q')) {
    const rawQ = (params.get('q') || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
    q = rawQ.slice(0, 80);
  }

  let selectedPlanets = [];
  if (params.has('planets')) {
    const rawList = (params.get('planets') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const validIds = new Set();
    for (const id of rawList) {
      if (planetById.has(id)) {
        validIds.add(id);
      } else {
        hadUnknownParams = true;
      }
    }
    selectedPlanets = sortPlanets([...validIds].map((id) => planetById.get(id))).map((p) => p.planet_id);
  }

  const hasCompareFilter = selectedPlanets.length > 0 || Boolean(method) || maxDistPc !== '' || Boolean(q);
  const rawView = (params.get('view') ?? params.get('tab') ?? '').trim().toLowerCase();
  let view;
  if (rawView) {
    if (VALID_ATLAS_VIEWS.includes(rawView)) {
      view = rawView;
    } else {
      hadUnknownParams = true;
      view = hasCompareFilter ? 'compare' : DEFAULT_ATLAS_VIEW;
    }
  } else {
    view = hasCompareFilter ? 'compare' : DEFAULT_ATLAS_VIEW;
  }

  const rawPlanet = (params.get('planet') || '').trim();
  let planet = defaultPlanet;
  if (rawPlanet) {
    if (planetById.has(rawPlanet)) {
      planet = rawPlanet;
    } else {
      hadUnknownParams = true;
    }
  }

  return {
    view,
    planet,
    planets: selectedPlanets,
    method,
    max_dist_pc: maxDistPc,
    q,
    hadUnknownParams
  };
}

export function serializeAtlasState(state, defaults = {}) {
  const view = VALID_ATLAS_VIEWS.includes(state?.view) ? state.view : DEFAULT_ATLAS_VIEW;
  const planet = typeof state?.planet === 'string' && state.planet.trim() ? state.planet.trim() : '';
  const method = typeof state?.method === 'string' && state.method.trim() ? state.method.trim() : '';
  const q = typeof state?.q === 'string' && state.q.trim() ? state.q.trim().slice(0, 80) : '';
  const rawDist = state?.max_dist_pc;
  const maxDistPc =
    rawDist !== '' && rawDist !== null && rawDist !== undefined && Number.isFinite(Number(rawDist)) && Number(rawDist) > 0
      ? Number(rawDist)
      : '';
  const planets = Array.isArray(state?.planets)
    ? [...new Set(state.planets.map((s) => String(s || '').trim()).filter(Boolean))]
    : [];

  const defaultView = defaults?.view || DEFAULT_ATLAS_VIEW;
  const defaultPlanet = defaults?.planet || '';

  if (
    defaults?.omitDefaults &&
    view === defaultView &&
    (!planet || planet === defaultPlanet) &&
    planets.length === 0 &&
    !method &&
    maxDistPc === '' &&
    !q
  ) {
    return '';
  }

  const params = new URLSearchParams();
  params.set('view', view);

  if (view === 'single') {
    if (planet) params.set('planet', planet);
  } else if (view === 'compare') {
    if (method) params.set('method', method);
    if (maxDistPc !== '') params.set('max_dist_pc', String(maxDistPc));
    if (q) params.set('q', q);
    if (planets.length > 0) params.set('planets', planets.join(','));
  }

  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function filterPlanets(planets, { q = '', method = '', max_dist_pc = '', selectedIds = [] } = {}) {
  const sorted = sortPlanets(planets);
  const cleanMethod = typeof method === 'string' ? method.trim().toLowerCase() : '';
  const cleanQ = typeof q === 'string' ? q.trim().toLowerCase() : '';
  const maxDistNum =
    max_dist_pc !== '' && max_dist_pc !== null && max_dist_pc !== undefined ? Number(max_dist_pc) : NaN;
  const hasMaxDist = Number.isFinite(maxDistNum) && maxDistNum > 0;
  const idSet = new Set(
    (Array.isArray(selectedIds) ? selectedIds : []).map((s) => String(s || '').trim()).filter(Boolean)
  );

  return sorted.filter((p) => {
    if (cleanMethod && String(p?.discovery_method || '').trim().toLowerCase() !== cleanMethod) {
      return false;
    }
    if (hasMaxDist && distanceOf(p) > maxDistNum) {
      return false;
    }
    if (idSet.size > 0 && !idSet.has(p?.planet_id)) {
      return false;
    }
    if (cleanQ) {
      const haystack = [
        p?.planet_id,
        p?.planet_name,
        p?.hostname,
        p?.discovery_facility,
        p?.discovery_method
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(cleanQ)) {
        return false;
      }
    }
    return true;
  });
}

// Fit the largest radius to one cell. A common denominator keeps diameters
// comparable without making very small planets look disproportionately large.
export function sizeStudy(rows) {
  if (!rows.length) return [];
  const bodies = [
    { id: null, label: 'Earth', radius: 1 },
    ...rows.map(({ planet_id, planet_name, radius_earth }) => ({
      id: planet_id,
      label: planet_name,
      radius: Number.isFinite(radius_earth) && radius_earth > 0 ? radius_earth : null,
    }))
  ];
  const largest = Math.max(...bodies.map(body => body.radius || 0));
  return bodies.map(body => ({
    ...body,
    diameter: body.radius === null ? null : body.radius / largest
  }));
}
