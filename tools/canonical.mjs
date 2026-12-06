/**
 * Byte-deterministic canonical JSON serializer and safe parser for exoplanet-atlas.
 *
 * Guarantees:
 * - Recursively sorted object keys
 * - Finite numbers only (rejects NaN / Infinity; normalizes -0 to 0)
 * - Rejects prototype-pollution keys (__proto__, constructor, prototype) and duplicate keys
 * - 2-space indentation, UTF-8, LF line endings, single trailing newline
 * - Zero timestamps
 */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function assertSafeKey(key) {
  if (FORBIDDEN_KEYS.has(key)) {
    throw new Error(`Forbidden JSON key "${key}"`);
  }
}

/**
 * Strict RFC 8259 scanner that rejects duplicate keys and prototype-pollution keys
 * before delegating value decoding to JSON.parse.
 */
function scanJsonSafety(text) {
  let i = 0;
  const len = text.length;

  function skipWs() {
    while (i < len) {
      const c = text.charCodeAt(i);
      if (c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0d) i++;
      else break;
    }
  }

  function readString() {
    if (text.charCodeAt(i) !== 0x22) throw new Error('Expected string');
    const start = i;
    i++;
    while (i < len) {
      const ch = text.charCodeAt(i);
      if (ch === 0x5c) {
        i += 2;
        continue;
      }
      if (ch === 0x22) {
        i++;
        return JSON.parse(text.slice(start, i));
      }
      if (ch < 0x20) throw new Error('Unescaped control character in JSON string');
      i++;
    }
    throw new Error('Unterminated JSON string');
  }

  function skipPrimitive() {
    const ch = text.charCodeAt(i);
    if (ch === 0x74) {
      if (text.slice(i, i + 4) !== 'true') throw new Error('Invalid literal');
      i += 4;
      return;
    }
    if (ch === 0x66) {
      if (text.slice(i, i + 5) !== 'false') throw new Error('Invalid literal');
      i += 5;
      return;
    }
    if (ch === 0x6e) {
      if (text.slice(i, i + 4) !== 'null') throw new Error('Invalid literal');
      i += 4;
      return;
    }
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i));
    if (!match) throw new Error(`Invalid JSON syntax at offset ${i}`);
    i += match[0].length;
  }

  function scanValue() {
    skipWs();
    if (i >= len) throw new Error('Unexpected end of JSON input');
    const ch = text.charCodeAt(i);
    if (ch === 0x7b) {
      i++;
      skipWs();
      const seen = new Set();
      if (i < len && text.charCodeAt(i) === 0x7d) {
        i++;
        return;
      }
      while (true) {
        skipWs();
        const key = readString();
        assertSafeKey(key);
        if (seen.has(key)) {
          throw new Error(`Duplicate JSON key "${key}"`);
        }
        seen.add(key);
        skipWs();
        if (text.charCodeAt(i) !== 0x3a) throw new Error('Expected ":" after JSON object key');
        i++;
        scanValue();
        skipWs();
        const sep = text.charCodeAt(i);
        if (sep === 0x2c) {
          i++;
          continue;
        }
        if (sep === 0x7d) {
          i++;
          return;
        }
        throw new Error('Expected "," or "}" in JSON object');
      }
    }
    if (ch === 0x5b) {
      i++;
      skipWs();
      if (i < len && text.charCodeAt(i) === 0x5d) {
        i++;
        return;
      }
      while (true) {
        scanValue();
        skipWs();
        const sep = text.charCodeAt(i);
        if (sep === 0x2c) {
          i++;
          continue;
        }
        if (sep === 0x5d) {
          i++;
          return;
        }
        throw new Error('Expected "," or "]" in JSON array');
      }
    }
    if (ch === 0x22) {
      readString();
      return;
    }
    skipPrimitive();
  }

  scanValue();
  skipWs();
  if (i !== len) throw new Error(`Unexpected trailing JSON content at offset ${i}`);
}

export function parseSafeJson(text) {
  if (typeof text !== 'string' || text.length === 0) {
    throw new Error('JSON input must be a non-empty string');
  }
  scanJsonSafety(text);
  return JSON.parse(text);
}

export function sortKeysDeep(value, keyPath = '') {
  if (value === null) return null;
  if (typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Non-finite numeric value${keyPath ? ` for key "${keyPath}"` : ''}`);
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (Array.isArray(value)) {
    return value.map((item, idx) => sortKeysDeep(item, `${keyPath}[${idx}]`));
  }
  if (typeof value === 'object') {
    const out = {};
    const keys = Object.keys(value).sort();
    for (const k of keys) {
      assertSafeKey(k);
      if (value[k] === undefined) {
        throw new Error(`Undefined value for key "${k}"`);
      }
      out[k] = sortKeysDeep(value[k], k);
    }
    return out;
  }
  throw new Error(`Unsupported value type "${typeof value}"${keyPath ? ` for key "${keyPath}"` : ''}`);
}

export function serializeCanonicalJson(record) {
  const normalized = sortKeysDeep(record);
  return JSON.stringify(normalized, null, 2) + '\n';
}
