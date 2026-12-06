import assert from 'node:assert/strict';
import dns from 'node:dns';
import test from 'node:test';

import { parseSafeJson, serializeCanonicalJson } from '../tools/canonical.mjs';
import {
  assertPublicUrl,
  boundedText,
  isPublicAddress,
  publicFetch,
  publicLookup
} from '../tools/public-fetch.mjs';

test('assertPublicUrl and isPublicAddress reject HTTP, credentials, non-443 ports, and private/loopback IPs', () => {
  for (const badUrl of [
    'http://exoplanetarchive.ipac.caltech.edu/TAP/sync',
    'https://user:pass@exoplanetarchive.ipac.caltech.edu/TAP/sync',
    'https://exoplanetarchive.ipac.caltech.edu:8443/TAP/sync',
    'https://127.0.0.1/TAP/sync',
    'https://10.0.0.1/TAP/sync',
    'https://172.16.0.1/TAP/sync',
    'https://192.168.1.1/TAP/sync',
    'https://169.254.169.254/latest/meta-data',
    'https://[::1]/TAP/sync',
    'https://localhost/TAP/sync',
    'https://internal/TAP/sync'
  ]) {
    assert.throws(() => assertPublicUrl(badUrl), /Forbidden/);
  }

  for (const privIp of [
    '127.0.0.1',
    '10.1.2.3',
    '172.20.1.1',
    '192.168.0.1',
    '169.254.169.254',
    '100.64.0.1',
    '::1',
    'fc00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '2001:db8::1'
  ]) {
    assert.equal(isPublicAddress(privIp), false, `expected ${privIp} to be rejected`);
  }
  assert.equal(isPublicAddress('134.4.54.81'), true);
  assert.equal(isPublicAddress('2606:4700:4700::1111'), true);
});

test('publicFetch rejects redirects to private IPs, alternate hosts, or HTTP before second request', async () => {
  for (const target of [
    'https://127.0.0.1/secret',
    'https://127.1/secret',
    'https://10.0.0.5/secret',
    'https://169.254.169.254/latest',
    'https://[::ffff:127.0.0.1]/secret',
    'http://exoplanetarchive.ipac.caltech.edu/TAP/sync',
    'https://evil.example.org/TAP/sync'
  ]) {
    let calls = 0;
    await assert.rejects(
      () =>
        publicFetch('https://exoplanetarchive.ipac.caltech.edu/TAP/sync', {
          allowedHost: 'exoplanetarchive.ipac.caltech.edu',
          fetchImpl: async () => {
            calls++;
            return new Response(null, { status: 302, headers: { location: target } });
          }
        }),
      /Forbidden|Redirect/
    );
    assert.equal(calls, 1);
  }
});

test('publicLookup rejects mixed public/private DNS answers and pins public answers', async (t) => {
  const runLookup = (answers) => {
    t.mock.method(dns, 'lookup', (_host, _opts, cb) => cb(null, answers));
    return new Promise((resolve) => publicLookup('exoplanetarchive.ipac.caltech.edu', {}, (...args) => resolve(args)));
  };

  const mixed = await runLookup([
    { address: '134.4.54.81', family: 4 },
    { address: '10.0.0.1', family: 4 }
  ]);
  assert.match(String(mixed[0]), /Forbidden non-public DNS answer/);
  t.mock.restoreAll();

  const pinned = await runLookup([{ address: '134.4.54.81', family: 4 }]);
  assert.deepEqual(pinned, [null, '134.4.54.81', 4]);
});

test('boundedText rejects oversized responses and invalid UTF-8 bytes', async () => {
  const bigRes = new Response('a'.repeat(2048));
  await assert.rejects(() => boundedText(bigRes, 1024), /size limit/);

  const badUtf8Res = new Response(new Uint8Array([0x7b, 0xff, 0x7d]));
  await assert.rejects(() => boundedText(badUtf8Res, 1024));
});

test('parseSafeJson and serializeCanonicalJson reject prototype pollution, duplicate keys, and trailing data', () => {
  assert.throws(
    () => parseSafeJson('{"__proto__":{"polluted":true},"a":1}'),
    /Forbidden JSON key/
  );
  assert.throws(
    () => parseSafeJson('{"constructor":{"prototype":{"polluted":true}}}'),
    /Forbidden JSON key/
  );
  assert.throws(
    () => parseSafeJson('{"attested_original":false,"attested_original":true}'),
    /Duplicate JSON key/
  );
  assert.throws(
    () => parseSafeJson('{"a":1}TRAILING'),
    /trailing/
  );
  assert.equal({}.polluted, undefined);

  const objWithProto = JSON.parse('{"__proto__":{"polluted":true}}');
  assert.throws(() => serializeCanonicalJson(objWithProto), /Forbidden JSON key/);
  assert.throws(() => serializeCanonicalJson({ constructor: {} }), /Forbidden JSON key/);
  assert.throws(() => serializeCanonicalJson({ prototype: {} }), /Forbidden JSON key/);
  assert.equal({}.polluted, undefined);
});
