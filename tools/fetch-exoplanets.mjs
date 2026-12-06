#!/usr/bin/env node
/**
 * Fetch the 30 curated nearby & benchmark confirmed exoplanets from the live
 * NASA Exoplanet Archive TAP API (`pscomppars` table, `format=json`),
 * compute deterministic canonical SHA-256 provenance over each TAP row,
 * and write `data/d001/data.json`..`data/d030/data.json`.
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { serializeCanonicalJson, parseSafeJson } from './canonical.mjs';
import { boundedText, publicFetch } from './public-fetch.mjs';
import { validateExoplanetItem } from './desk-check/exoplanet-item.mjs';

export const TARGET_PLANETS = Object.freeze([
  'Proxima Cen b',
  'Proxima Cen d',
  'Barnard b',
  'eps Eri b',
  'GJ 887 b',
  'Ross 128 b',
  'GJ 15 A b',
  'tau Cet f',
  "Teegarden's Star b",
  "Teegarden's Star c",
  'GJ 1002 b',
  'LTT 1445 A b',
  'GJ 367 b',
  'Wolf 1069 b',
  'L 98-59 d',
  'TRAPPIST-1 b',
  'TRAPPIST-1 d',
  'TRAPPIST-1 e',
  'TRAPPIST-1 f',
  'TRAPPIST-1 g',
  'LHS 475 b',
  '55 Cnc e',
  'GJ 1214 b',
  'LHS 1140 b',
  '51 Peg b',
  'HD 189733 b',
  'TOI-700 d',
  'K2-18 b',
  'Kepler-186 f',
  'WASP-39 b'
]);

export const TAP_COLUMNS = Object.freeze([
  'pl_name',
  'hostname',
  'discoverymethod',
  'disc_year',
  'disc_facility',
  'pl_orbper',
  'pl_orbsmax',
  'pl_rade',
  'pl_bmasse',
  'pl_eqt',
  'pl_insol',
  'st_teff',
  'st_rad',
  'st_mass',
  'sy_dist',
  'ra',
  'dec'
]);

const TAP_ENDPOINT = 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync';

export function buildTapQuery(planets = TARGET_PLANETS) {
  const escaped = planets.map((name) => `'${name.replace(/'/g, "''")}'`).join(',');
  return [
    `select ${TAP_COLUMNS.join(',')}`,
    'from pscomppars',
    `where pl_name in (${escaped})`,
    'order by sy_dist asc, pl_name asc'
  ].join(' ');
}

function sha256Hex(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

export function buildRecordFromTapRow(row, planetId) {
  for (const col of TAP_COLUMNS) {
    if (row[col] === null || row[col] === undefined) {
      throw new Error(`Missing TAP column "${col}" for ${row.pl_name || planetId}`);
    }
  }
  const canonicalRow = serializeCanonicalJson(row);
  const canonicalBuf = Buffer.from(canonicalRow, 'utf8');
  return {
    attested_original: true,
    dec_deg: row.dec,
    discovery_facility: String(row.disc_facility).trim(),
    discovery_method: String(row.discoverymethod).trim(),
    discovery_year: Number(row.disc_year),
    distance_ly: Number((row.sy_dist * 3.26156).toFixed(3)),
    distance_pc: row.sy_dist,
    equilibrium_temp_k: row.pl_eqt,
    hostname: String(row.hostname).trim(),
    insolation_earth: row.pl_insol,
    licence: 'CC0-1.0',
    mass_earth: row.pl_bmasse,
    orbital_period_days: row.pl_orbper,
    planet_id: planetId,
    planet_name: String(row.pl_name).trim(),
    ra_deg: row.ra,
    radius_earth: row.pl_rade,
    semi_major_axis_au: row.pl_orbsmax,
    source_bytes: canonicalBuf.length,
    source_sha256: sha256Hex(canonicalBuf),
    source_url: `https://exoplanetarchive.ipac.caltech.edu/overview/${encodeURIComponent(String(row.pl_name).trim())}`,
    stellar_mass_solar: row.st_mass,
    stellar_radius_solar: row.st_rad,
    stellar_teff_k: row.st_teff,
    title: String(row.pl_name).trim()
  };
}

export async function fetchExoplanets({ outDir = path.resolve('data'), fetchImpl = null } = {}) {
  const query = buildTapQuery();
  const url = `${TAP_ENDPOINT}?${new URLSearchParams({ query, format: 'json' }).toString()}`;
  const res = await publicFetch(url, {
    fetchImpl,
    allowedHost: 'exoplanetarchive.ipac.caltech.edu',
    headers: { Accept: 'application/json' },
    timeoutMs: 60000
  });
  if (!res.ok) {
    throw new Error(`NASA TAP API returned HTTP ${res.status}`);
  }
  const rawText = await boundedText(res, 4 * 1024 * 1024);
  const rows = parseSafeJson(rawText);
  if (!Array.isArray(rows) || rows.length !== TARGET_PLANETS.length) {
    throw new Error(`Expected ${TARGET_PLANETS.length} rows from NASA TAP, got ${Array.isArray(rows) ? rows.length : typeof rows}`);
  }

  rows.sort((a, b) => {
    if (a.sy_dist !== b.sy_dist) return a.sy_dist - b.sy_dist;
    return String(a.pl_name).localeCompare(String(b.pl_name), 'en');
  });

  const written = [];
  for (let i = 0; i < rows.length; i++) {
    const id = `d${String(i + 1).padStart(3, '0')}`;
    const record = buildRecordFromTapRow(rows[i], id);
    const jsonText = serializeCanonicalJson(record);
    const slotPath = path.resolve('desk/items', `${id}.json`);
    const slot = fs.existsSync(slotPath) ? JSON.parse(fs.readFileSync(slotPath, 'utf8')) : { item_id: id };
    const check = validateExoplanetItem(jsonText, slot);
    if (!check.ok) {
      throw new Error(`Validation failed for ${id} (${record.planet_name}): ${check.errors.join('; ')}`);
    }
    const targetDir = path.join(outDir, id);
    fs.mkdirSync(targetDir, { recursive: true });
    const targetFile = path.join(targetDir, 'data.json');
    fs.writeFileSync(targetFile, jsonText, 'utf8');
    written.push({ id, planet_name: record.planet_name, file: targetFile, bytes: Buffer.byteLength(jsonText, 'utf8') });
  }
  return written;
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${fs.realpathSync(process.argv[1])}`).href;
if (isMain) {
  const results = await fetchExoplanets();
  console.log(`FETCHED ${results.length} exoplanets from live NASA Exoplanet Archive TAP API.`);
  for (const r of results) {
    console.log(`  ${r.id}  ${r.planet_name}  (${r.bytes} bytes)`);
  }
}
