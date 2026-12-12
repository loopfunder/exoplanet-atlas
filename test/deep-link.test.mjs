import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  filterPlanets,
  parseAtlasState,
  serializeAtlasState
} from '../src/atlas-state.js';
import { initAtlasApp } from '../src/app.js';

const SAMPLE_DATA = {
  planets: [
    {
      planet_id: 'd014',
      planet_name: 'Wolf 1069 b',
      title: 'Wolf 1069 b',
      hostname: 'Wolf 1069',
      discovery_method: 'Radial Velocity',
      discovery_year: 2023,
      discovery_facility: 'Calar Alto Observatory',
      distance_pc: 9.58341,
      distance_ly: 31.257,
      radius_earth: 1.08,
      mass_earth: 1.26,
      orbital_period_days: 15.564,
      semi_major_axis_au: 0.0672,
      equilibrium_temp_k: 250,
      insolation_earth: 0.65,
      stellar_teff_k: 3158,
      stellar_radius_solar: 0.18,
      stellar_mass_solar: 0.17,
      ra_deg: 306.5,
      dec_deg: 58.3,
      source_url: 'https://exoplanetarchive.ipac.caltech.edu/overview/Wolf%201069%20b',
      source_sha256: 'a'.repeat(64),
      source_bytes: 400,
      licence: 'CC0-1.0',
      attested_original: true
    },
    {
      planet_id: 'd001',
      planet_name: 'Proxima Cen b',
      title: 'Proxima Cen b',
      hostname: 'Proxima Cen',
      discovery_method: 'Radial Velocity',
      discovery_year: 2016,
      discovery_facility: 'European Southern Observatory',
      distance_pc: 1.30119,
      distance_ly: 4.244,
      radius_earth: 1.02,
      mass_earth: 1.055,
      orbital_period_days: 11.18465,
      semi_major_axis_au: 0.04848,
      equilibrium_temp_k: 218,
      insolation_earth: 0.641,
      stellar_teff_k: 2900,
      stellar_radius_solar: 0.141,
      stellar_mass_solar: 0.1221,
      ra_deg: 217.39,
      dec_deg: -62.67,
      source_url: 'https://exoplanetarchive.ipac.caltech.edu/overview/Proxima%20Cen%20b',
      source_sha256: 'b'.repeat(64),
      source_bytes: 428,
      licence: 'CC0-1.0',
      attested_original: true
    },
    {
      planet_id: 'd012',
      planet_name: 'LTT 1445 A b',
      title: 'LTT 1445 A b',
      hostname: 'LTT 1445 A',
      discovery_method: 'Transit',
      discovery_year: 2019,
      discovery_facility: 'Transiting Exoplanet Survey Satellite (TESS)',
      distance_pc: 6.86929,
      distance_ly: 22.405,
      radius_earth: 1.34,
      mass_earth: 2.73,
      orbital_period_days: 5.35877,
      semi_major_axis_au: 0.0381,
      equilibrium_temp_k: 431,
      insolation_earth: 5.7,
      stellar_teff_k: 3340,
      stellar_radius_solar: 0.27,
      stellar_mass_solar: 0.26,
      ra_deg: 45.4,
      dec_deg: -16.6,
      source_url: 'https://exoplanetarchive.ipac.caltech.edu/overview/LTT%201445%20A%20b',
      source_sha256: 'c'.repeat(64),
      source_bytes: 410,
      licence: 'CC0-1.0',
      attested_original: true
    }
  ]
};

test('parseAtlasState resolves defaults, compare filters, aliases, hash fallback, and rejects XSS/bogus params', () => {
  const def = parseAtlasState('', '', SAMPLE_DATA);
  assert.deepEqual(def, {
    view: 'single',
    planet: 'd001',
    planets: [],
    method: '',
    max_dist_pc: '',
    q: '',
    hadUnknownParams: false
  });

  const single = parseAtlasState('?view=single&planet=d014', '', SAMPLE_DATA);
  assert.equal(single.view, 'single');
  assert.equal(single.planet, 'd014');
  assert.equal(single.hadUnknownParams, false);

  const cmp = parseAtlasState(
    '?view=compare&planets=d014,d001,d014&method=transit&max_dist_pc=20&q=TESS',
    '',
    SAMPLE_DATA
  );
  assert.equal(cmp.view, 'compare');
  assert.deepEqual(cmp.planets, ['d001', 'd014']);
  assert.equal(cmp.method, 'Transit');
  assert.equal(cmp.max_dist_pc, 20);
  assert.equal(cmp.q, 'TESS');
  assert.equal(cmp.hadUnknownParams, false);

  const hashState = parseAtlasState('', '#view=compare&method=radial%20velocity&max_dist_pc=5', SAMPLE_DATA);
  assert.equal(hashState.view, 'compare');
  assert.equal(hashState.method, 'Radial Velocity');
  assert.equal(hashState.max_dist_pc, 5);

  const tabAlias = parseAtlasState('?tab=catalog', '', SAMPLE_DATA);
  assert.equal(tabAlias.view, 'catalog');

  const searchWins = parseAtlasState('?view=single&planet=d012', '#view=catalog', SAMPLE_DATA);
  assert.equal(searchWins.view, 'single');
  assert.equal(searchWins.planet, 'd012');

  const bogus = parseAtlasState(
    '?view=<script>alert(1)</script>&planet=nope&planets=d001,<img src=x>&method=bogus&max_dist_pc=-5&extra=1',
    '',
    SAMPLE_DATA
  );
  assert.equal(bogus.view, 'compare');
  assert.equal(bogus.planet, 'd001');
  assert.deepEqual(bogus.planets, ['d001']);
  assert.equal(bogus.method, '');
  assert.equal(bogus.max_dist_pc, '');
  assert.equal(bogus.hadUnknownParams, true);
});

test('serializeAtlasState and filterPlanets round-trip cleanly', () => {
  assert.equal(
    serializeAtlasState(
      { view: 'single', planet: 'd001', planets: [], method: '', max_dist_pc: '', q: '' },
      { view: 'single', planet: 'd001', omitDefaults: true }
    ),
    ''
  );

  const qs = serializeAtlasState({
    view: 'compare',
    method: 'Transit',
    max_dist_pc: 20,
    q: 'LTT',
    planets: ['d012']
  });
  assert.equal(qs, '?view=compare&method=Transit&max_dist_pc=20&q=LTT&planets=d012');
  const back = parseAtlasState(qs, '', SAMPLE_DATA);
  assert.equal(back.view, 'compare');
  assert.equal(back.method, 'Transit');
  assert.equal(back.max_dist_pc, 20);
  assert.equal(back.q, 'LTT');
  assert.deepEqual(back.planets, ['d012']);

  assert.deepEqual(
    filterPlanets(SAMPLE_DATA.planets, { method: 'Transit' }).map((p) => p.planet_id),
    ['d012']
  );
  assert.deepEqual(
    filterPlanets(SAMPLE_DATA.planets, { max_dist_pc: 7 }).map((p) => p.planet_id),
    ['d001', 'd012']
  );
  assert.deepEqual(
    filterPlanets(SAMPLE_DATA.planets, { q: 'calar alto' }).map((p) => p.planet_id),
    ['d014']
  );
});

function createMockDom(initialUrl, embeddedJson) {
  const elements = new Map();
  const urlObj = new URL(initialUrl);
  const historyCalls = [];
  const clipboardWrites = [];
  const windowListeners = new Map();

  function makeClassList() {
    const set = new Set();
    return {
      add(cls) { set.add(cls); },
      remove(cls) { set.delete(cls); },
      contains(cls) { return set.has(cls); },
      toggle(cls, force) {
        if (force === undefined) {
          if (set.has(cls)) { set.delete(cls); return false; }
          set.add(cls); return true;
        }
        if (force) set.add(cls);
        else set.delete(cls);
        return Boolean(force);
      }
    };
  }

  function makeElement(tag, id = '') {
    const listeners = new Map();
    const attrs = new Map();
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      id,
      value: '',
      checked: false,
      type: '',
      className: '',
      textContent: '',
      _innerHTML: '',
      children,
      classList: makeClassList(),
      set innerHTML(html) { el._innerHTML = String(html); },
      get innerHTML() { return el._innerHTML; },
      appendChild(child) {
        children.push(child);
        if (tag === 'select' && children.length === 1 && !el.value) el.value = child.value;
        return child;
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      focus() { el.focused = true; },
      select() { el.selected = true; },
      async dispatchEvent(type, init = {}) {
        const results = [];
        for (const fn of listeners.get(type) || []) results.push(await fn({ type, target: el, ...init }));
        return results;
      },
      querySelectorAll(selector) {
        const found = [];
        function walk(node) {
          for (const c of node.children) {
            if (selector === 'input[type="checkbox"]' && c.tagName === 'INPUT' && c.type === 'checkbox') {
              found.push(c);
            }
            walk(c);
          }
        }
        walk(el);
        return found;
      }
    };
    if (id) elements.set(id, el);
    return el;
  }

  for (const id of [
    'tab-single',
    'tab-compare',
    'tab-catalog',
    'view-single',
    'view-compare',
    'view-catalog',
    'planet-select',
    'compare-search-input',
    'compare-method-select',
    'compare-max-dist-input',
    'compare-planet-picker',
    'compare-clear-btn',
    'compare-filter-summary',
    'copy-share-link',
    'share-status',
    'share-url',
    'compare-clear-picks',
    'compare-dist-note',
    'radius-study',
    'radius-bodies',
    'radius-nav',
    'radius-next',
    'radius-prev',
    'single-card-summary',
    'single-metrics',
    'single-provenance',
    'compare-tbody',
    'catalog-tbody'
  ]) {
    const tag = id.includes('select') ? 'select' : id.includes('input') ? 'input' : id.includes('tbody') ? 'tbody' : 'div';
    const el = makeElement(tag, id);
    if (id === 'view-compare' || id === 'view-catalog') el.classList.add('hidden');
  }

  const atlasNode = makeElement('script', 'atlas-data');
  atlasNode.textContent = embeddedJson;

  return {
    elements,
    historyCalls,
    clipboardWrites,
    windowObj: {
      location: {
        get origin() { return urlObj.origin; },
        get pathname() { return urlObj.pathname; },
        get search() { return urlObj.search; },
        get hash() { return urlObj.hash; }
      },
      history: {
        pushState(_s, _t, next) {
          const updated = new URL(next, urlObj.origin);
          urlObj.pathname = updated.pathname;
          urlObj.search = updated.search;
          urlObj.hash = updated.hash;
          historyCalls.push({ method: 'pushState', url: next });
        },
        replaceState(_s, _t, next) {
          const updated = new URL(next, urlObj.origin);
          urlObj.pathname = updated.pathname;
          urlObj.search = updated.search;
          urlObj.hash = updated.hash;
          historyCalls.push({ method: 'replaceState', url: next });
        }
      },
      addEventListener(type, fn) {
        if (!windowListeners.has(type)) windowListeners.set(type, []);
        windowListeners.get(type).push(fn);
      },
      triggerHash(nextHash) {
        urlObj.hash = nextHash;
        for (const fn of windowListeners.get('hashchange') || []) fn({ type: 'hashchange' });
      },
      triggerPopstate(nextUrl) {
        const updated = new URL(nextUrl, urlObj.origin);
        urlObj.pathname = updated.pathname;
        urlObj.search = updated.search;
        urlObj.hash = updated.hash;
        for (const fn of windowListeners.get('popstate') || []) fn({ type: 'popstate' });
      }
    },
    documentObj: {
      getElementById(id) { return elements.get(id) || null; },
      createElement(tag) { return makeElement(tag); }
    },
    navigatorObj: {
      clipboard: {
        async writeText(txt) { clipboardWrites.push(txt); }
      }
    }
  };
}

test('index.html + src/app.js restores deep-linked compare state, filters, updates history, and copies share link', async () => {
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.match(html, /<script type="module" src="\.\/src\/app\.js"><\/script>/);
  const dataMatch = /<script id="atlas-data" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(dataMatch, 'index.html must embed atlas-data JSON');
  const rawJson = dataMatch[1].replace(/\\u003c/g, '<');
  const embedded = JSON.parse(rawJson);
  assert.equal(embedded.planets.length, 30, 'index.html must embed all 30 exoplanets');

  const initialUrl =
    'https://loopfunder.github.io/exoplanet-atlas/?view=compare&planets=d001,d014&method=Transit&max_dist_pc=20&bogus=<script>alert(1)</script>';
  const dom = createMockDom(initialUrl, rawJson);

  initAtlasApp({
    windowObj: dom.windowObj,
    documentObj: dom.documentObj,
    navigatorObj: dom.navigatorObj
  });

  // Bogus param stripped via replaceState; compare view active
  assert.ok(dom.historyCalls.some((c) => c.method === 'replaceState' && !c.url.includes('bogus')));
  assert.equal(dom.elements.get('tab-compare').getAttribute('aria-selected'), 'true');
  assert.equal(dom.elements.get('view-compare').classList.contains('hidden'), false);
  assert.equal(dom.elements.get('view-single').classList.contains('hidden'), true);
  assert.equal(dom.elements.get('compare-method-select').value, 'Transit');
  assert.equal(dom.elements.get('compare-max-dist-input').value, '20');
  assert.doesNotMatch(dom.elements.get('compare-tbody').innerHTML, /<script>/);

  // Clear filter and search for TRAPPIST-1
  await dom.elements.get('compare-clear-btn').dispatchEvent('click');
  dom.elements.get('compare-search-input').value = 'TRAPPIST-1';
  await dom.elements.get('compare-search-input').dispatchEvent('input');
  const trappistRows = [...dom.elements.get('compare-tbody').innerHTML.matchAll(/data-planet-id="([^"]+)"/g)].map(
    (m) => m[1]
  );
  assert.deepEqual(trappistRows, ['d016', 'd017', 'd018', 'd019', 'd020']);

  // Switch to single tab -> pushState, select d007 (GJ 15 A b) -> replaceState
  await dom.elements.get('tab-single').dispatchEvent('click');
  assert.equal(dom.historyCalls.at(-1).method, 'pushState');
  dom.elements.get('planet-select').value = 'd007';
  await dom.elements.get('planet-select').dispatchEvent('change');
  assert.match(dom.elements.get('single-card-summary').innerHTML, /GJ 15 A b/);
  assert.match(dom.windowObj.location.search, /planet=d007/);

  // Copy share link writes canonical URL and updates aria-live status
  await dom.elements.get('copy-share-link').dispatchEvent('click');
  assert.equal(dom.clipboardWrites.length, 1);
  assert.match(dom.clipboardWrites[0], /\?view=single&planet=d007/);
  assert.equal(dom.elements.get('share-status').textContent, 'Share link copied.');

  // Browser popstate restores catalog view
  dom.windowObj.triggerPopstate('https://loopfunder.github.io/exoplanet-atlas/?view=catalog');
  assert.equal(dom.elements.get('tab-catalog').getAttribute('aria-selected'), 'true');
  assert.equal(dom.elements.get('view-catalog').classList.contains('hidden'), false);
});

function start(url = 'https://loopfunder.github.io/exoplanet-atlas/') {
  const dom = createMockDom(url, JSON.stringify(SAMPLE_DATA));
  const app = initAtlasApp(dom);
  return { ...dom, ...app, el: id => dom.elements.get(id) };
}

test('tab focus wraps, supports Home and End and records each actual switch once', async () => {
  const { el, getState, historyCalls } = start();
  const keys = ['single', 'compare', 'catalog'];
  let prevented = 0;
  async function press(key, expected) {
    await el('tab-' + getState().view).dispatchEvent('keydown', {key, preventDefault() { prevented++; }});
    assert.equal(getState().view, expected);
    assert.equal(el('tab-' + expected).focused, true);
    for (const s of keys) {
      assert.equal(el('tab-' + s).tabIndex, s === expected ? 0 : -1);
      assert.equal(el('view-' + s).classList.contains('hidden'), s !== expected);
    }
  }
  await press('ArrowLeft', 'catalog');
  await press('ArrowRight', 'single');
  await press('End', 'catalog');
  await press('Home', 'single');
  await el('tab-single').dispatchEvent('click');
  assert.equal(prevented, 4);
  assert.equal(historyCalls.length, 4);
});

test('filter applies to matching choices and the chart while keeping prior picks reachable', async () => {
  const { el, getState } = start('https://example.org/?view=compare');
  const choices = el('compare-planet-picker');
  const visibleIds = () => choices.children.filter(label => !label.hidden).map(label => label.children[0].value);
  choices.children[0].children[0].checked = true;
  await choices.dispatchEvent('change');
  el('compare-search-input').value = 'TESS';
  await el('compare-search-input').dispatchEvent('input');
  assert.deepEqual(visibleIds(), ['d001', 'd012']);
  assert.equal(el('radius-study').hidden, true);
  assert.match(el('compare-filter-summary').textContent, /1 outside/);
  await el('compare-clear-picks').dispatchEvent('click');
  assert.deepEqual(getState().planets, []);
  assert.deepEqual(visibleIds(), ['d012']);
  assert.equal(el('compare-search-input').value, 'TESS');
  assert.equal(el('radius-study').hidden, false);
  assert.match(el('radius-bodies').innerHTML, /href="\?view=single&amp;planet=d012"/);
  assert.doesNotMatch(el('radius-bodies').innerHTML, /planet=d001/);
});

test('bad distances are explained without leaking them into URLs or persisting on reset', async () => {
  const {el, getState, windowObj} = start('https://example.org/?view=compare');
  const dist = el('compare-max-dist-input');
  for (const input of ['0', '-0.5', '10001', 'no']) {
    dist.value = input;
    await dist.dispatchEvent('input');
    assert.equal(dist.getAttribute('aria-invalid'), 'true');
    assert.match(el('compare-dist-note').textContent, /10,000/);
    assert.equal(getState().max_dist_pc, '');
    assert.doesNotMatch(windowObj.location.search, /max_dist/);
  }
  await el('compare-clear-btn').dispatchEvent('click');
  assert.equal(el('compare-dist-note').textContent, '');
  assert.equal(dist.getAttribute('aria-invalid'), 'false');
  dist.value = '5.2';
  await dist.dispatchEvent('input');
  assert.equal(getState().max_dist_pc, 5.2);
});

test('blocked clipboard gives a selectable public URL and drops stale links on edits', async () => {
  const {el,navigatorObj} = start('file:///Users/example/Documents/play/index.html?view=compare&q=TESS');
  navigatorObj.clipboard.writeText = async () => { throw new Error('denied'); };
  await el('copy-share-link').dispatchEvent('click');
  const fallback = el('share-url');
  assert.equal(fallback.value, 'https://loopfunder.github.io/exoplanet-atlas/?view=compare&q=TESS');
  assert.ok(fallback.selected && !fallback.hidden);
  await el('compare-clear-btn').dispatchEvent('click');
  assert.ok(fallback.hidden);
  assert.equal(el('share-status').textContent, '');
});

test('late clipboard replies never confirm a different view', async () => {
  const {el,navigatorObj} = start();
  let finish;
  navigatorObj.clipboard.writeText = () => new Promise(resolve => { finish = resolve; });
  const copying = el('copy-share-link').dispatchEvent('click');
  await el('tab-compare').dispatchEvent('click');
  finish();
  await copying;
  assert.equal(el('share-status').textContent, '');
});

test('legacy hash links work after load while document anchors leave selection intact', () => {
  const { windowObj, getState } = start();
  windowObj.triggerHash('#?planet=d014');
  assert.equal(getState().planet, 'd014');
  assert.equal(windowObj.location.hash, '');
  assert.match(windowObj.location.search, /planet=d014/);
  windowObj.triggerHash('#about-measurements');
  assert.equal(getState().planet, 'd014');
  assert.equal(windowObj.location.hash, '#about-measurements');
});
