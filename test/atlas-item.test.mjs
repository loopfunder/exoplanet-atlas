import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { serializeCanonicalJson } from '../tools/canonical.mjs';
import { MAX_BYTES, validateExoplanetItem } from '../tools/desk-check/exoplanet-item.mjs';

test('serializeCanonicalJson sorts keys recursively, normalizes -0, and rejects non-finite values', () => {
  const out = serializeCanonicalJson({ z: 1, a: -0, nested: { d: 4, b: 2 } });
  assert.equal(out, '{\n  "a": 0,\n  "nested": {\n    "b": 2,\n    "d": 4\n  },\n  "z": 1\n}\n');
  assert.throws(() => serializeCanonicalJson({ x: NaN }), /Non-finite/);
  assert.throws(() => serializeCanonicalJson({ x: Infinity }), /Non-finite/);
});

test('all 30 live NASA TAP records in data/d001..d030 pass validateExoplanetItem against desk/items', () => {
  const itemsDir = path.resolve('desk/items');
  const slotFiles = fs.readdirSync(itemsDir).filter((f) => /^d\d{3}\.json$/.test(f)).sort();
  assert.equal(slotFiles.length, 30, 'expected 30 slot specs in desk/items/');

  for (const f of slotFiles) {
    const id = f.replace(/\.json$/, '');
    const slot = JSON.parse(fs.readFileSync(path.join(itemsDir, f), 'utf8'));
    const raw = fs.readFileSync(path.resolve('data', id, 'data.json'));
    const res = validateExoplanetItem(raw, slot);
    assert.equal(res.ok, true, `${id} failed validation: ${res.errors.join('; ')}`);
  }
});

test('validateExoplanetItem rejects invalid licences, timestamps, CRLF, bad provenance, bounds, and banned words', () => {
  const slot = JSON.parse(fs.readFileSync(path.resolve('desk/items/d001.json'), 'utf8'));
  const validRaw = fs.readFileSync(path.resolve('data/d001/data.json'), 'utf8');
  const base = JSON.parse(validRaw);

  // Non-CC0-1.0 licence
  const badLicence = serializeCanonicalJson({ ...base, licence: 'MIT' });
  assert.equal(validateExoplanetItem(badLicence, slot).ok, false);

  // attested_original false
  const unattested = serializeCanonicalJson({ ...base, attested_original: false });
  assert.equal(validateExoplanetItem(unattested, slot).ok, false);

  // Timestamp / unexpected field
  const withTimestamp = serializeCanonicalJson({ ...base, fetched_at: '2026-12-06T00:00:00Z' });
  assert.equal(validateExoplanetItem(withTimestamp, slot).ok, false);

  // CRLF and missing trailing newline
  assert.equal(validateExoplanetItem(validRaw.replace(/\n/g, '\r\n'), slot).ok, false);
  assert.equal(validateExoplanetItem(validRaw.trimEnd(), slot).ok, false);

  // Oversized >= 65536 bytes
  const padded = validRaw + ' '.repeat(MAX_BYTES);
  assert.equal(validateExoplanetItem(padded, slot).ok, false);

  // Mismatched slot ID
  const wrongSlot = { item_id: 'd002' };
  assert.equal(validateExoplanetItem(validRaw, wrongSlot).ok, false);

  // Invalid source_sha256, source_bytes, and source_url
  assert.equal(validateExoplanetItem(serializeCanonicalJson({ ...base, source_sha256: 'abc' }), slot).ok, false);
  assert.equal(validateExoplanetItem(serializeCanonicalJson({ ...base, source_bytes: 0 }), slot).ok, false);
  assert.equal(
    validateExoplanetItem(serializeCanonicalJson({ ...base, source_url: 'http://exoplanetarchive.ipac.caltech.edu/overview/x' }), slot).ok,
    false
  );
  assert.equal(
    validateExoplanetItem(serializeCanonicalJson({ ...base, source_url: 'https://example.org/overview/x' }), slot).ok,
    false
  );

  // Out-of-bounds physical values
  assert.equal(validateExoplanetItem(serializeCanonicalJson({ ...base, radius_earth: -1 }), slot).ok, false);
  assert.equal(validateExoplanetItem(serializeCanonicalJson({ ...base, dec_deg: 95 }), slot).ok, false);
  assert.equal(validateExoplanetItem(serializeCanonicalJson({ ...base, distance_ly: 999 }), slot).ok, false);

  // Forbidden PUBLIC_RULES / VENDOR_OR_MODEL_RE word
  const forbiddenFacility = serializeCanonicalJson({ ...base, discovery_facility: 'Gemini Observatory' });
  assert.equal(validateExoplanetItem(forbiddenFacility, slot).ok, false);

  // Non-canonical key ordering (manually shuffled)
  const shuffled = JSON.stringify({ title: base.title, ...base }, null, 2) + '\n';
  assert.equal(validateExoplanetItem(shuffled, slot).ok, false);
});
