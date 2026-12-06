#!/usr/bin/env node
/**
 * Builds derived atlas artifacts from verified data/dNNN/data.json:
 * - thumbs/d001.svg..d030.svg
 * - data/all.ndjson
 * - data/index.json (via tools/registry/registry-format.mjs)
 * - datapackage.json (Frictionless Data Package v1)
 * - index.html (with embedded atlas-data JSON + ./src/app.js ESM viewer)
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildIndexData } from './registry/registry-format.mjs';

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmtCompact(val, digits = 2) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  const n = Number(val);
  if (Math.abs(n) >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
  if (Math.abs(n) >= 10) return n.toFixed(Math.min(digits, 2));
  if (Math.abs(n) >= 1) return n.toFixed(digits);
  return Number(n.toPrecision(3)).toString();
}

function renderThumbSvg(p) {
  const eyebrow = `${p.planet_id.toUpperCase()} · ${p.discovery_method.toUpperCase()} · ${p.discovery_year}`;
  const sub = `Host: ${p.hostname} · ${p.discovery_facility}`;
  const subTrunc = sub.length > 54 ? sub.slice(0, 53).trimEnd() + '…' : sub;

  // Visual planet size indicator scaled gently from Earth radii (clamped 6..26 px)
  const circleR = Math.max(6, Math.min(26, Math.round(6 + Math.log2(Math.max(0.5, p.radius_earth) + 1) * 5.2)));

  const rows = [
    ['Distance', `${fmtCompact(p.distance_pc, 2)} pc (${fmtCompact(p.distance_ly, 2)} ly)`],
    ['Radius / Mass', `${fmtCompact(p.radius_earth, 2)} R⊕  ·  ${fmtCompact(p.mass_earth, 2)} M⊕`],
    ['Orbital Period', `${fmtCompact(p.orbital_period_days, 2)} days (${fmtCompact(p.semi_major_axis_au, 4)} AU)`],
    ['Equilibrium Temp', `${fmtCompact(p.equilibrium_temp_k, 0)} K  ·  ${fmtCompact(p.insolation_earth, 2)} S⊕`],
    ['Host Star', `${fmtCompact(p.stellar_teff_k, 0)} K  ·  ${fmtCompact(p.stellar_radius_solar, 2)} R☉  ·  ${fmtCompact(p.stellar_mass_solar, 2)} M☉`]
  ];

  const rowsMarkup = rows
    .map(([label, value], idx) => {
      const y = 148 + idx * 31;
      const divider =
        idx > 0
          ? `  <line x1="36" y1="${y - 20}" x2="444" y2="${y - 20}" stroke="#eeece6" stroke-width="1"/>\n`
          : '';
      return (
        divider +
        `  <text x="36" y="${y}" fill="#525866" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="12.5" font-weight="600">${escapeXml(label)}</text>\n` +
        `  <text x="444" y="${y}" text-anchor="end" fill="#0f2b38" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="12.5" font-weight="700">${escapeXml(value)}</text>\n`
      );
    })
    .join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="480" height="360">\n` +
    `  <rect width="480" height="360" fill="#faf9f6"/>\n` +
    `  <rect width="480" height="92" fill="#0f2b38"/>\n` +
    `  <circle cx="426" cy="46" r="${circleR}" fill="#e09b2d" stroke="#8ed6ce" stroke-width="2"/>\n` +
    `  <text x="22" y="27" fill="#8ed6ce" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="11" font-weight="700" letter-spacing="0.6">${escapeXml(eyebrow)}</text>\n` +
    `  <text x="22" y="56" fill="#ffffff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="21" font-weight="700">${escapeXml(p.planet_name)}</text>\n` +
    `  <text x="22" y="77" fill="#c9d9e0" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="11.5" font-weight="500">${escapeXml(subTrunc)}</text>\n` +
    `  <rect x="20" y="106" width="440" height="196" rx="10" fill="#ffffff" stroke="#dfddd6" stroke-width="1.5"/>\n` +
    `  <text x="36" y="124" fill="#6b7280" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="10" font-weight="700" letter-spacing="0.5">COMPOSITE PARAMETERS</text>\n` +
    `  <text x="444" y="124" text-anchor="end" fill="#6b7280" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="10" font-weight="700" letter-spacing="0.5">NASA PSCOMPPARS</text>\n` +
    rowsMarkup +
    `  <rect x="20" y="314" width="440" height="32" rx="7" fill="#f6f3e8" stroke="#d6c89a" stroke-width="1"/>\n` +
    `  <text x="240" y="334" text-anchor="middle" fill="#4a3d14" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="11.5" font-weight="600">NASA Exoplanet Archive pscomppars · Canonical CC0-1.0</text>\n` +
    `</svg>\n`
  );
}

const root = process.cwd();
const dataDir = path.join(root, 'data');
const itemsDir = path.join(root, 'desk/items');
const thumbsDir = path.join(root, 'thumbs');
fs.mkdirSync(thumbsDir, { recursive: true });

const slotDirs = fs
  .readdirSync(dataDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && /^d\d{3}$/.test(e.name))
  .map((e) => e.name)
  .sort();

const planets = slotDirs.map((id) => {
  const rel = `data/${id}/data.json`;
  const raw = fs.readFileSync(path.join(root, rel));
  const data = JSON.parse(raw.toString('utf8'));
  const slotPath = path.join(itemsDir, `${id}.json`);
  const slot = fs.existsSync(slotPath) ? JSON.parse(fs.readFileSync(slotPath, 'utf8')) : {};
  return {
    id,
    rel,
    bytes: raw.length,
    sha256: sha256(raw),
    tier: slot?.detail?.tier || slot?.spec?.tier || 'starter',
    data
  };
});

// 1. Write thumbs/d001.svg..d030.svg
for (const p of planets) {
  fs.writeFileSync(path.join(thumbsDir, `${p.id}.svg`), renderThumbSvg(p.data), 'utf8');
}

// 2. Write data/all.ndjson
const ndjsonContent = planets.map((p) => JSON.stringify(p.data)).join('\n') + '\n';
fs.writeFileSync(path.join(dataDir, 'all.ndjson'), ndjsonContent, 'utf8');

// 3. Write data/index.json via shared registry-format.mjs
const indexPayload = buildIndexData(root, { local: false });
fs.writeFileSync(path.join(dataDir, 'index.json'), JSON.stringify(indexPayload, null, 2) + '\n', 'utf8');

// 4. Write Frictionless datapackage.json
const datapackage = {
  profile: 'data-package',
  name: 'exoplanet-atlas',
  title: 'Nearby Exoplanet Atlas',
  description:
    'Canonical, byte-deterministic CC0-1.0 records for 30 confirmed nearby and benchmark exoplanets from the NASA Exoplanet Archive pscomppars composite parameters table.',
  version: '0.1.0',
  licenses: [
    {
      name: 'CC0-1.0',
      title: 'Creative Commons Zero v1.0 Universal',
      path: 'https://creativecommons.org/publicdomain/zero/1.0/'
    }
  ],
  sources: planets.map((p) => ({
    title: p.data.planet_name,
    path: p.data.source_url,
    hash: `sha256:${p.data.source_sha256}`,
    bytes: p.data.source_bytes
  })),
  resources: [
    {
      name: 'all-exoplanets-ndjson',
      path: 'data/all.ndjson',
      format: 'ndjson',
      mediatype: 'application/x-ndjson',
      encoding: 'utf-8',
      bytes: Buffer.byteLength(ndjsonContent, 'utf8'),
      hash: `sha256:${sha256(Buffer.from(ndjsonContent, 'utf8'))}`,
      description: 'Combined newline-delimited JSON containing one canonical exoplanet record per line.'
    },
    ...planets.map((p) => ({
      name: p.id,
      title: p.data.planet_name,
      path: p.rel,
      format: 'json',
      mediatype: 'application/json',
      encoding: 'utf-8',
      bytes: p.bytes,
      hash: `sha256:${p.sha256}`,
      schema: {
        fields: [
          { name: 'planet_id', type: 'string', description: 'Stable slot identifier (d001..d030).' },
          { name: 'planet_name', type: 'string', description: 'Confirmed exoplanet designation from NASA pscomppars.' },
          { name: 'title', type: 'string', description: 'Display title matching planet_name.' },
          { name: 'hostname', type: 'string', description: 'Host star designation.' },
          { name: 'discovery_method', type: 'string', description: 'Primary discovery technique.' },
          { name: 'discovery_year', type: 'integer', description: 'Publication year of discovery.' },
          { name: 'discovery_facility', type: 'string', description: 'Observatory or survey facility.' },
          { name: 'distance_pc', type: 'number', description: 'System distance in parsecs.' },
          { name: 'distance_ly', type: 'number', description: 'System distance in light-years (distance_pc * 3.26156, 3 decimals).' },
          { name: 'orbital_period_days', type: 'number', description: 'Orbital period in Earth days.' },
          { name: 'semi_major_axis_au', type: 'number', description: 'Orbital semi-major axis in AU.' },
          { name: 'radius_earth', type: 'number', description: 'Planet radius in Earth radii.' },
          { name: 'mass_earth', type: 'number', description: 'Planet mass or minimum mass in Earth masses.' },
          { name: 'equilibrium_temp_k', type: 'number', description: 'Equilibrium temperature in Kelvin.' },
          { name: 'insolation_earth', type: 'number', description: 'Stellar insolation flux relative to Earth.' },
          { name: 'stellar_teff_k', type: 'number', description: 'Host star effective temperature in Kelvin.' },
          { name: 'stellar_radius_solar', type: 'number', description: 'Host star radius in solar radii.' },
          { name: 'stellar_mass_solar', type: 'number', description: 'Host star mass in solar masses.' },
          { name: 'ra_deg', type: 'number', description: 'Right ascension (ICRS) in decimal degrees.' },
          { name: 'dec_deg', type: 'number', description: 'Declination (ICRS) in decimal degrees.' },
          { name: 'source_url', type: 'string', format: 'uri', description: 'NASA Exoplanet Archive planet overview URL.' },
          { name: 'source_sha256', type: 'string', description: 'Lowercase hex SHA-256 of canonical NASA TAP row.' },
          { name: 'source_bytes', type: 'integer', description: 'Byte length of canonical NASA TAP row.' },
          { name: 'licence', type: 'string', description: 'CC0-1.0 public domain dedication.' },
          { name: 'attested_original', type: 'boolean', description: 'Attestation that submission was independently produced.' }
        ]
      }
    }))
  ]
};
fs.writeFileSync(path.join(root, 'datapackage.json'), JSON.stringify(datapackage, null, 2) + '\n', 'utf8');

// 5. Build index.html embedding atlas-data JSON + loading src/app.js
const embeddedPayload = {
  project: 'exoplanet-atlas',
  title: 'Nearby Exoplanet Atlas',
  source_table: 'pscomppars',
  planets: planets.map((p) => ({
    ...p.data,
    tier: p.tier,
    canonical_sha256: p.sha256,
    canonical_bytes: p.bytes
  }))
};

const safeJson = JSON.stringify(embeddedPayload).replace(/</g, '\\u003c');
const minDist = Math.min(...planets.map((p) => p.data.distance_pc)).toFixed(2);
const maxDist = Math.max(...planets.map((p) => p.data.distance_pc)).toFixed(1);

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Nearby Exoplanet Atlas — 30 Verified Worlds (NASA Exoplanet Archive)</title>
  <link rel="icon" href="./favicon.svg" type="image/svg+xml" />
  <link rel="canonical" href="https://loopfunder.github.io/exoplanet-atlas/" />
  <meta name="description" content="Explore and compare ${planets.length} verified confirmed exoplanets from the NASA Exoplanet Archive (pscomppars) with canonical CC0-1.0 records and SHA-256 provenance." />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Loopfunder" />
  <meta property="og:url" content="https://loopfunder.github.io/exoplanet-atlas/" />
  <meta property="og:title" content="Nearby Exoplanet Atlas" />
  <meta property="og:description" content="${planets.length} verified confirmed exoplanets from ${minDist} pc to ${maxDist} pc with canonical CC0-1.0 JSON records, shareable deep-links, and bulk NDJSON/CSV exports." />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="Nearby Exoplanet Atlas" />
  <meta name="twitter:description" content="${planets.length} verified confirmed exoplanets from the NASA Exoplanet Archive (CC0-1.0)." />
  <style>
    :root {
      --bg: #faf9f6;
      --surface: #ffffff;
      --surface-muted: #f3f2ee;
      --header: #0f2b38;
      --ink: #16181d;
      --ink-muted: #5b6170;
      --accent: #0f6b64;
      --amber: #e09b2d;
      --border: #dfddd6;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
    }
    .wrap {
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 20px;
    }
    header {
      background: var(--header);
      color: #ffffff;
      padding: 28px 0 24px;
      border-bottom: 4px solid var(--amber);
    }
    header h1 {
      margin: 0 0 8px;
      font-size: 28px;
      line-height: 1.2;
    }
    header p {
      margin: 0 0 14px;
      color: #d6e4ea;
      max-width: 780px;
      font-size: 15px;
    }
    .header-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      font-size: 13px;
    }
    .stat-pill {
      background: rgba(255, 255, 255, 0.12);
      color: #e8f5f3;
      padding: 4px 10px;
      border-radius: 999px;
      font-weight: 600;
    }
    .header-link {
      color: #ffd382;
      text-decoration: none;
      font-weight: 600;
      margin-left: auto;
    }
    .header-link:hover { text-decoration: underline; }
    main { padding: 22px 0 40px; }
    .toolbar-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .tab-btn {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      padding: 9px 15px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
    }
    .tab-btn[aria-selected="true"] {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .share-bar {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .btn-secondary {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      padding: 8px 13px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
    }
    .btn-secondary:hover { background: var(--surface-muted); }
    .share-status {
      font-size: 13px;
      color: var(--accent);
      font-weight: 600;
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .hidden { display: none; }
    .controls {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 14px;
      margin-bottom: 18px;
    }
    label {
      display: block;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--ink-muted);
      margin-bottom: 5px;
    }
    select, input[type="text"], input[type="search"], input[type="number"] {
      width: 100%;
      padding: 9px 11px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 14px;
      background: #ffffff;
      color: var(--ink);
    }
    .card-summary {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      padding: 14px 16px;
      background: var(--surface-muted);
      border-radius: 10px;
      margin-bottom: 16px;
    }
    .badge {
      display: inline-block;
      background: var(--header);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 5px;
      vertical-align: middle;
    }
    .planet-heading {
      font-size: 20px;
      vertical-align: middle;
    }
    .summary-sub {
      margin-top: 4px;
      color: var(--ink-muted);
      font-size: 14px;
    }
    .summary-thumb img {
      display: block;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: #ffffff;
    }
    .metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }
    .metric {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px 14px;
      background: #ffffff;
    }
    .metric-label {
      font-size: 12px;
      color: var(--ink-muted);
      font-weight: 600;
    }
    .metric-value {
      font-size: 20px;
      font-weight: 700;
      color: var(--header);
      margin-top: 2px;
    }
    .metric-sub {
      font-size: 12px;
      color: var(--ink-muted);
      margin-top: 2px;
    }
    .provenance {
      border-top: 1px solid var(--border);
      padding-top: 14px;
      font-size: 13px;
      color: var(--ink-muted);
      display: grid;
      gap: 6px;
    }
    .provenance a { color: var(--accent); }
    .hash {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      word-break: break-all;
      color: var(--ink);
    }
    .picker-box {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px 14px;
      background: var(--surface-muted);
      margin-bottom: 16px;
    }
    .picker-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
    }
    .picker-summary {
      font-size: 13px;
      font-weight: 600;
      color: var(--ink);
    }
    .picker-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 6px 10px;
      max-height: 170px;
      overflow-y: auto;
    }
    .picker-chip {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 500;
      text-transform: none;
      letter-spacing: 0;
      color: var(--ink);
      margin: 0;
    }
    .picker-meta { color: var(--ink-muted); font-size: 12px; }
    .table-scroll { overflow-x: auto; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13.5px;
    }
    th, td {
      padding: 10px 8px;
      border-bottom: 1px solid var(--border);
      text-align: left;
      vertical-align: top;
    }
    th {
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--ink-muted);
      background: var(--surface-muted);
    }
    th.num, td.num { text-align: right; white-space: nowrap; }
    .cell-sub {
      font-size: 12px;
      color: var(--ink-muted);
    }
    .exports-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 12px;
      margin-bottom: 18px;
    }
    .export-card {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px 14px;
      background: var(--surface-muted);
    }
    .export-card a {
      color: var(--accent);
      font-weight: 700;
      text-decoration: none;
    }
    .export-card a:hover { text-decoration: underline; }
    footer {
      border-top: 1px solid var(--border);
      padding: 20px 0 36px;
      font-size: 13px;
      color: var(--ink-muted);
    }
    footer a { color: var(--accent); }
  </style>
</head>
<body>
  <header>
    <div class="wrap">
      <h1>Nearby Exoplanet Atlas</h1>
      <p>Canonical, byte-deterministic CC0-1.0 records for ${planets.length} confirmed exoplanets queried from the NASA Exoplanet Archive (pscomppars), ordered from ${minDist} pc to ${maxDist} pc.</p>
      <div class="header-meta">
        <span class="stat-pill">${planets.length} Verified Planets</span>
        <span class="stat-pill">${minDist} – ${maxDist} pc</span>
        <span class="stat-pill">Blind Agreement = 2</span>
        <span class="stat-pill">CC0-1.0 Data</span>
        <a class="header-link" href="https://loopfunder.com/help-build/exoplanet-atlas">View on Loopfunder</a>
      </div>
    </div>
  </header>

  <main>
    <div class="wrap">
      <div class="toolbar-row">
        <div class="tabs" role="tablist" aria-label="Atlas views">
          <button class="tab-btn" role="tab" id="tab-single" aria-selected="true" aria-controls="view-single">Single Planet Card</button>
          <button class="tab-btn" role="tab" id="tab-compare" aria-selected="false" aria-controls="view-compare">Side-by-Side Comparison</button>
          <button class="tab-btn" role="tab" id="tab-catalog" aria-selected="false" aria-controls="view-catalog">Catalog &amp; Bulk Exports</button>
        </div>
        <div class="share-bar">
          <button type="button" id="copy-share-link" class="btn-secondary">Copy share link</button>
          <span id="share-status" class="share-status" aria-live="polite"></span>
        </div>
      </div>

      <section id="view-single" class="panel" role="tabpanel" aria-labelledby="tab-single">
        <div class="controls">
          <div>
            <label for="planet-select">Confirmed Exoplanet (by distance)</label>
            <select id="planet-select"></select>
          </div>
        </div>
        <div id="single-card-summary" class="card-summary"></div>
        <div id="single-metrics" class="metrics"></div>
        <div id="single-provenance" class="provenance"></div>
      </section>

      <section id="view-compare" class="panel hidden" role="tabpanel" aria-labelledby="tab-compare">
        <div class="controls">
          <div>
            <label for="compare-search-input">Search planet, host star, or facility</label>
            <input type="search" id="compare-search-input" placeholder="e.g. TRAPPIST-1, TESS, Keck" />
          </div>
          <div>
            <label for="compare-method-select">Discovery method</label>
            <select id="compare-method-select"></select>
          </div>
          <div>
            <label for="compare-max-dist-input">Max distance (pc)</label>
            <input type="number" id="compare-max-dist-input" min="0.1" max="10000" step="0.5" placeholder="e.g. 20" />
          </div>
        </div>

        <div class="picker-box">
          <div class="picker-header">
            <span id="compare-filter-summary" class="picker-summary"></span>
            <button type="button" id="compare-clear-btn" class="btn-secondary">Clear filter</button>
          </div>
          <div id="compare-planet-picker" class="picker-grid" role="group" aria-label="Select planets to compare"></div>
        </div>

        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Planet &amp; Host</th>
                <th class="num">Distance</th>
                <th>Discovery</th>
                <th class="num">Radius (R⊕)</th>
                <th class="num">Mass (M⊕)</th>
                <th class="num">Period (d)</th>
                <th class="num">Eq. Temp (K)</th>
                <th class="num">Insolation (S⊕)</th>
                <th>NASA Provenance</th>
              </tr>
            </thead>
            <tbody id="compare-tbody"></tbody>
          </table>
        </div>
      </section>

      <section id="view-catalog" class="panel hidden" role="tabpanel" aria-labelledby="tab-catalog">
        <div class="exports-grid">
          <div class="export-card">
            <div><a href="catalog.json">catalog.json</a></div>
            <div class="cell-sub">Full loopfunder-data-catalog-v1 manifest with SHA-256 hashes.</div>
          </div>
          <div class="export-card">
            <div><a href="data.ndjson">data.ndjson</a></div>
            <div class="cell-sub">Bulk newline-delimited JSON across all verified records.</div>
          </div>
          <div class="export-card">
            <div><a href="data.csv">data.csv</a></div>
            <div class="cell-sub">Deterministic RFC 4180 CSV summary table.</div>
          </div>
          <div class="export-card">
            <div><a href="datapackage.json">datapackage.json</a></div>
            <div class="cell-sub">Frictionless Data Package v1 descriptor with field schemas.</div>
          </div>
          <div class="export-card">
            <div><a href="use.txt">use.txt</a></div>
            <div class="cell-sub">Plain-text consumption and verification instructions.</div>
          </div>
        </div>

        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Slot</th>
                <th>Planet</th>
                <th>Tier</th>
                <th class="num">Distance</th>
                <th>Discovery</th>
                <th>Facility</th>
                <th>Files &amp; Provenance</th>
              </tr>
            </thead>
            <tbody id="catalog-tbody"></tbody>
          </table>
        </div>
      </section>
    </div>
  </main>

  <footer>
    <div class="wrap">
      <div><strong>Source:</strong> NASA Exoplanet Archive composite planet parameters (<code>pscomppars</code>), Caltech/IPAC.</div>
      <div><strong>Licences:</strong> Records, SVG cards, and <code>datapackage.json</code> are <strong>CC0-1.0</strong>; viewer, scripts, and tests are <strong>Apache-2.0</strong>.</div>
    </div>
  </footer>

  <script id="atlas-data" type="application/json">${safeJson}</script>
  <script type="module" src="./src/app.js"></script>
</body>
</html>
`;

fs.writeFileSync(path.join(root, 'index.html'), html, 'utf8');
console.log(
  `Built ${planets.length} thumbs/*.svg, data/all.ndjson, data/index.json, datapackage.json, and index.html (${Buffer.byteLength(html, 'utf8')} bytes).`
);
