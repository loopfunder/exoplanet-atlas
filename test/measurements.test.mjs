import test from 'node:test';
import assert from 'node:assert/strict';
import * as atlas from '../src/atlas-state.js';

const bad = [null,undefined,'','  ','not supplied',Infinity,-1,0,false];
const unknown = bad.map((distance_pc,i) => ({planet_id:'m'+i, planet_name:'A'+i, distance_pc}));
const near = {planet_id:'d001',planet_name:'Proxima Cen b',distance_pc:1.30119};
const far = {planet_id:'d002',planet_name:'WASP-39 b',distance_pc:214};

test('unknown distances stay at the end, separate from the closest system', () => {
  const rows = [...unknown,far,near];
  assert.deepEqual(atlas.sortPlanets(rows).slice(0,2), [near,far]);
  assert.equal(atlas.filterPlanets(rows).length, rows.length);
  assert.equal(rows[0].planet_id, 'm0');
});

test('a distance limit includes the boundary and needs a usable distance', () => {
  assert.deepEqual(atlas.filterPlanets([far,...unknown,near], {max_dist_pc:1.30119}), [near]);
  assert.deepEqual(atlas.filterPlanets([near], {max_dist_pc:1.30}), []);
});

test('format a missing measurement without an orphaned unit or a false zero', () => {
  for (const n of bad.slice(0,6)) assert.equal(atlas.measurement(n, 'K', 0), '—');
  assert.equal(atlas.measurement(0, '°', 2), '0°');
  assert.equal(atlas.measurement(-62.67, '°', 2), '-62.67°');
  assert.equal(atlas.measurement(0.04848,'AU',4), '0.04848 AU');
  assert.equal(atlas.measurement(218,'K',0), '218 K');
  assert.equal(atlas.measurement(1.025,'R⊕',3), '1.025 R⊕');
});

test('distance summaries use the same valid rows as the filter', () => {
  assert.equal(atlas.distanceRange(unknown), 'Distance unavailable');
  assert.equal(atlas.distanceRange([near, ...unknown, far]), '1.30 – 214.0 pc');
});
