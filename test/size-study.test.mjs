import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as scale from '../src/atlas-state.js';

test('every diameter follows one linear scale, including Earth', () => {
  const rows = [{radius_earth:0.5}, {radius_earth:2}, {radius_earth:14.1}];
  const result = scale.sizeStudy(rows);
  assert.equal(result.length, 4);
  assert.equal(result[0].label, 'Earth');
  assert.equal(result[3].diameter, 1);
  for (let i=0; i<rows.length; i++) {
    assert.ok(Math.abs(result[i+1].diameter/result[0].diameter - rows[i].radius_earth) < 1e-9);
  }
});

test('Earth is the largest disk in a system of smaller worlds', () => {
  const study = scale.sizeStudy([{radius_earth:0.7}]);
  assert.equal(study[0].diameter, 1);
  assert.equal(study[1].diameter, 0.7);
});

test('a missing radius has a label and no made-up disk', () => {
  for (const missing of [undefined,0,-1,Infinity,'',null]) {
    const [reference,row] = scale.sizeStudy([{planet_name:'Unknown', radius_earth:missing}]);
    assert.equal(reference.diameter, 1);
    assert.equal(row.diameter, null);
    assert.equal(row.label, 'Unknown');
  }
  assert.deepEqual(scale.sizeStudy([]), []);
});

test('all 30 archive entries fit and retain their own identities', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const data = JSON.parse(html.match(/<script[^>]+id="atlas-data"[^>]*>(.*?)<\/script>/s)[1]);
  const comparison = scale.sizeStudy(data.planets);
  assert.equal(comparison.length, 31);
  assert.deepEqual(comparison.slice(1).map(r=>r.id),data.planets.map(p=>p.planet_id));
  assert.match(html, /id="radius-study"/);
  assert.match(html, /mass.radius relationship/i);
  assert.doesNotMatch(html,/zero-albedo/i);
});
