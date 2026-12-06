#!/usr/bin/env node
/**
 * Deterministic sandbox checker for `exoplanet-atlas` data.json submissions.
 *
 * Enforces:
 * - Size strictly < 65,536 bytes (64 KiB), valid UTF-8, LF-only, single trailing newline
 * - Safe JSON (no duplicate keys, no __proto__/constructor/prototype smuggling)
 * - Exact 25-key allowlist (zero timestamps or unexpected fields)
 * - licence === 'CC0-1.0' and attested_original === true
 * - planet_id matches slot item_id and ^d\d{3}$
 * - Provenance: source_sha256 (64 lowercase hex), source_bytes > 0,
 *   source_url on https://exoplanetarchive.ipac.caltech.edu/overview/...
 * - Physical bounds on orbital, planetary, stellar, and sky-coordinate parameters
 * - Zero PUBLIC_RULES / VENDOR_OR_MODEL_RE hits in any field
 * - Exact byte-for-byte canonical formatting match
 */

import fs from 'node:fs';
import path from 'node:path';
import { parseSafeJson, serializeCanonicalJson } from '../canonical.mjs';
import { VENDOR_OR_MODEL_RE } from '../remix/lib.mjs';

export const ALLOWED_LICENCES = Object.freeze(['CC0-1.0']);
export const MAX_BYTES = 65536;
export const ALLOWED_SOURCE_HOST = 'exoplanetarchive.ipac.caltech.edu';

export const REQUIRED_TOP_KEYS = Object.freeze([
  'attested_original',
  'dec_deg',
  'discovery_facility',
  'discovery_method',
  'discovery_year',
  'distance_ly',
  'distance_pc',
  'equilibrium_temp_k',
  'hostname',
  'insolation_earth',
  'licence',
  'mass_earth',
  'orbital_period_days',
  'planet_id',
  'planet_name',
  'ra_deg',
  'radius_earth',
  'semi_major_axis_au',
  'source_bytes',
  'source_sha256',
  'source_url',
  'stellar_mass_solar',
  'stellar_radius_solar',
  'stellar_teff_k',
  'title'
]);

const ALLOWED_TOP_KEY_SET = new Set(REQUIRED_TOP_KEYS);

export const PUBLIC_COPY_FORBIDDEN_RE =
  /!|\b(?:tokens?|Sokoban|Astra|OpenRouter|Kimi|Moonshot|E2B|Fable|money|cash|prizes?|rewards?|pay(?:s|ing|ment[s]?|out[s]?)?|paid|bount(?:y|ies)|revenue.share|partners?(?:hips?|ed|ing)?|waves?|fuel(?:ed|ing|s)?|critics?|thresholds?|hosted machines?|build machines?)\b/i;

function isNonEmptySingleLine(val) {
  return typeof val === 'string' && val.trim().length > 0 && !/[\r\n]/.test(val);
}

function checkFiniteRange(errors, obj, key, min, max, { inclusiveMin = false } = {}) {
  const val = obj[key];
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    errors.push(`${key} must be a finite number`);
    return;
  }
  const lowOk = inclusiveMin ? val >= min : val > min;
  if (!lowOk || val > max) {
    errors.push(`${key} (${val}) out of physical bounds (${inclusiveMin ? '[' : '('}${min}, ${max}]`);
  }
}

export function validateExoplanetItem(rawInput, slot = null) {
  const errors = [];
  const buf = Buffer.isBuffer(rawInput) ? rawInput : Buffer.from(String(rawInput), 'utf8');

  if (buf.length === 0) {
    return { ok: false, errors: ['Submission is empty'] };
  }
  if (buf.length >= MAX_BYTES) {
    errors.push(`Submission size ${buf.length} bytes must be strictly less than ${MAX_BYTES} bytes (64 KiB)`);
  }

  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return { ok: false, errors: ['Submission must be valid UTF-8'] };
  }

  if (!text.endsWith('\n')) {
    errors.push('Canonical file must end with a single LF trailing newline');
  }
  if (text.endsWith('\n\n')) {
    errors.push('Canonical file must end with a single trailing newline, not multiple');
  }
  if (text.includes('\r')) {
    errors.push('Canonical file must use LF line endings (no CR bytes)');
  }

  let parsed;
  try {
    parsed = parseSafeJson(text);
  } catch (err) {
    return { ok: false, errors: [`Invalid JSON: ${err.message}`] };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errors: ['Root JSON value must be an object'] };
  }

  const actualKeys = Object.keys(parsed).sort();
  const missingKeys = REQUIRED_TOP_KEYS.filter((k) => !Object.prototype.hasOwnProperty.call(parsed, k));
  const extraKeys = actualKeys.filter((k) => !ALLOWED_TOP_KEY_SET.has(k));
  if (missingKeys.length > 0 || extraKeys.length > 0) {
    errors.push(
      `Top-level keys mismatch: missing [${missingKeys.join(', ')}], unexpected [${extraKeys.join(', ')}]`
    );
  }

  if (!ALLOWED_LICENCES.includes(parsed.licence)) {
    errors.push(`Invalid licence "${parsed.licence}"; allowed: ${ALLOWED_LICENCES.join(', ')}`);
  }
  if (parsed.attested_original !== true) {
    errors.push('attested_original must be boolean true');
  }

  if (!isNonEmptySingleLine(parsed.planet_id) || !/^d\d{3}$/.test(parsed.planet_id)) {
    errors.push('planet_id must match ^d\\d{3}$');
  } else if (slot) {
    const slotId = slot.item_id ?? slot.id;
    if (slotId && parsed.planet_id !== slotId) {
      errors.push(`planet_id "${parsed.planet_id}" does not match slot id "${slotId}"`);
    }
  }

  for (const field of ['planet_name', 'title', 'hostname', 'discovery_method', 'discovery_facility']) {
    if (!isNonEmptySingleLine(parsed[field])) {
      errors.push(`${field} must be a non-empty single-line string`);
    } else if (VENDOR_OR_MODEL_RE.test(parsed[field]) || PUBLIC_COPY_FORBIDDEN_RE.test(parsed[field])) {
      errors.push(`${field} "${parsed[field]}" contains disallowed copy or vendor/model term`);
    }
  }

  if (
    isNonEmptySingleLine(parsed.planet_name) &&
    isNonEmptySingleLine(parsed.title) &&
    parsed.title !== parsed.planet_name
  ) {
    errors.push(`title "${parsed.title}" must equal planet_name "${parsed.planet_name}"`);
  }

  if (!Number.isInteger(parsed.discovery_year) || parsed.discovery_year < 1988 || parsed.discovery_year > 2100) {
    errors.push(`discovery_year must be an integer in [1988, 2100], got ${JSON.stringify(parsed.discovery_year)}`);
  }

  if (typeof parsed.source_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(parsed.source_sha256)) {
    errors.push('source_sha256 must be a 64-character lowercase hex SHA-256 digest');
  }
  if (!Number.isInteger(parsed.source_bytes) || parsed.source_bytes <= 0) {
    errors.push('source_bytes must be a positive integer');
  }

  if (typeof parsed.source_url !== 'string') {
    errors.push('source_url must be a string');
  } else {
    let url;
    try {
      url = new URL(parsed.source_url);
    } catch {
      errors.push(`source_url is not a valid URL: "${parsed.source_url}"`);
    }
    if (url) {
      if (url.protocol !== 'https:') {
        errors.push(`source_url must use https:, got "${url.protocol}"`);
      }
      if (url.hostname.toLowerCase() !== ALLOWED_SOURCE_HOST) {
        errors.push(`source_url host "${url.hostname}" must be "${ALLOWED_SOURCE_HOST}"`);
      }
      if (!url.pathname.startsWith('/overview/') || url.pathname.length <= '/overview/'.length) {
        errors.push(`source_url path "${url.pathname}" must begin with /overview/<planet>`);
      }
    }
  }

  checkFiniteRange(errors, parsed, 'distance_pc', 0, 10000);
  checkFiniteRange(errors, parsed, 'distance_ly', 0, 40000);
  if (
    typeof parsed.distance_pc === 'number' &&
    Number.isFinite(parsed.distance_pc) &&
    typeof parsed.distance_ly === 'number' &&
    Number.isFinite(parsed.distance_ly)
  ) {
    const expectedLy = Number((parsed.distance_pc * 3.26156).toFixed(3));
    if (Math.abs(parsed.distance_ly - expectedLy) > 0.002) {
      errors.push(`distance_ly (${parsed.distance_ly}) inconsistent with distance_pc * 3.26156 (${expectedLy})`);
    }
  }

  checkFiniteRange(errors, parsed, 'orbital_period_days', 0, 1e7);
  checkFiniteRange(errors, parsed, 'semi_major_axis_au', 0, 10000);
  checkFiniteRange(errors, parsed, 'radius_earth', 0, 100);
  checkFiniteRange(errors, parsed, 'mass_earth', 0, 20000);
  checkFiniteRange(errors, parsed, 'equilibrium_temp_k', 0, 20000);
  checkFiniteRange(errors, parsed, 'insolation_earth', 0, 1e7);
  checkFiniteRange(errors, parsed, 'stellar_teff_k', 0, 100000);
  checkFiniteRange(errors, parsed, 'stellar_radius_solar', 0, 1000);
  checkFiniteRange(errors, parsed, 'stellar_mass_solar', 0, 200);
  checkFiniteRange(errors, parsed, 'ra_deg', 0, 360, { inclusiveMin: true });
  checkFiniteRange(errors, parsed, 'dec_deg', -90, 90, { inclusiveMin: true });

  if (VENDOR_OR_MODEL_RE.test(text) || PUBLIC_COPY_FORBIDDEN_RE.test(text)) {
    errors.push('Serialized JSON contains disallowed copy or vendor/model term');
  }

  if (errors.length === 0) {
    const expectedCanonical = serializeCanonicalJson(parsed);
    if (text !== expectedCanonical) {
      errors.push('File bytes do not match exact canonical formatting (sorted keys, 2-space indent, trailing LF)');
    }
  }

  return { ok: errors.length === 0, errors };
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--all')) {
    const itemsDir = path.resolve('desk/items');
    const dataDir = path.resolve('data');
    const slotFiles = fs.existsSync(itemsDir)
      ? fs.readdirSync(itemsDir).filter((f) => /^d\d{3}\.json$/.test(f)).sort()
      : [];
    if (slotFiles.length === 0) {
      console.error('No slot files found in desk/items/');
      process.exit(1);
    }

    let failed = 0;
    let checked = 0;
    for (const f of slotFiles) {
      const id = f.replace(/\.json$/, '');
      const slot = JSON.parse(fs.readFileSync(path.join(itemsDir, f), 'utf8'));
      const dataPath = path.join(dataDir, id, 'data.json');
      if (!fs.existsSync(dataPath)) {
        failed++;
        console.error(`FAIL ${id}: missing ${dataPath}`);
        continue;
      }
      checked++;
      const raw = fs.readFileSync(dataPath);
      const res = validateExoplanetItem(raw, slot);
      if (res.ok) {
        console.log(`PASS ${id} (${raw.length} bytes)`);
      } else {
        failed++;
        console.error(`FAIL ${id}:\n  - ${res.errors.join('\n  - ')}`);
      }
    }
    console.log(`CHECK SUMMARY: ${checked - failed}/${slotFiles.length} passed`);
    process.exit(failed > 0 ? 1 : 0);
  }

  const filePath = argv[0];
  const slotIdx = argv.indexOf('--slot');
  const slotPath = slotIdx >= 0 ? argv[slotIdx + 1] : null;
  if (!filePath) {
    console.error('Usage: node tools/desk-check/exoplanet-item.mjs <data.json> [--slot desk/items/<id>.json] | --all');
    process.exit(1);
  }
  const raw = fs.readFileSync(filePath);
  const slot = slotPath ? JSON.parse(fs.readFileSync(slotPath, 'utf8')) : null;
  const res = validateExoplanetItem(raw, slot);
  if (res.ok) {
    console.log(`PASS ${filePath} (${raw.length} bytes)`);
    process.exit(0);
  } else {
    console.error(`FAIL ${filePath}:\n  - ${res.errors.join('\n  - ')}`);
    process.exit(1);
  }
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${fs.realpathSync(process.argv[1])}`).href;
if (isMain) {
  main();
}
