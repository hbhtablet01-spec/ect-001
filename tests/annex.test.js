import test from 'node:test';
import assert from 'node:assert/strict';
import { Annex, cleanItem, cleanData, keepTarget, itemStatus } from '../src/annex.js';
import { mergeOrder } from '../src/arrange.js';
import { bootLines } from '../src/startup.js';
import { itemOrder, validateMission } from '../src/generator.js';
import { cleanPlan, planProgress } from '../src/warplan.js';

const box = () => {
  const m = new Map();
  return { m, get: (k, d) => m.get(k) ?? d, set: (k, v) => m.set(k, String(v)), del: (k) => m.delete(k) };
};

test('annex: records are kept apart per environment and can be cleared', async () => {
  const a = new Annex(box());
  await a.save('live', { items: [{ name: 'Fuel Rod', units: 2 }] });
  assert.equal((await a.load('live')).items[0].name, 'Fuel Rod');
  assert.equal((await a.load('training')).items.length, 0);
  a.clear('live');
  assert.equal((await a.load('live')).items.length, 0);
});

test('annex: quota sums per person, per group and fixed, with extras', () => {
  assert.equal(keepTarget(cleanItem({ name: 'x', each: 2, basis: 'person', units: 4, spare: 1 })), 9);
  assert.equal(keepTarget(cleanItem({ name: 'x', each: 10, basis: 'group', units: 2 })), 20);
  assert.equal(keepTarget(cleanItem({ name: 'x', each: 10, basis: 'total', units: 7 })), 10);
  const item = cleanItem({ id: 'i', name: 'Fuel Rod', each: 1, basis: 'person', units: 3, spare: 1, exists: 10, byHand: 1 });
  const data = cleanData({
    items: [item],
    orders: [{ missionId: 'OP-1', itemId: 'i', count: 5, kind: 'deny' }, { missionId: 'OP-2', itemId: 'i', count: 2, kind: 'deny' }],
    caches: [{ itemId: 'i', count: 1, where: 'x' }, { itemId: 'i', count: 1, where: 'y', recovered: true }],
  });
  const s = itemStatus(item, data, [{ id: 'OP-2', status: 'available' }], [{ missionId: 'OP-1', status: 'approved' }]);
  assert.deepEqual([s.target, s.delivered, s.kept, s.extra, s.hidden, s.toHide, s.onOrder, s.inPlay, s.wantSecure, s.wantDeny], [4, 6, 4, 2, 1, 1, 2, 4, 0, 2]);
});

test('item orders read like ordinary missions, for an exact count', () => {
  for (const kind of ['stockpile', 'recovery', 'capture']) {
    const m = itemOrder({ name: 'Fuel Rod', count: 7, kind, difficulty: 'hard' }, { pools: { rival: ['Raiders'] } });
    assert.deepEqual(validateMission(m), []);
    assert.match(m.deliverable, /7 × Fuel Rod/);
    assert.doesNotMatch(JSON.stringify(m), /secret|annex|hide|deny/i);
  }
});

test('war plan goals can be per person or per group', () => {
  const p = cleanPlan({ headcount: '4', groups: 2, victory: 'Fuel Rod, 1 per person\nKeycard, 3 per group\nCore, 2\nSpoon, 2 each\nPer Diem, 5' });
  assert.deepEqual(planProgress(p, []).map((g) => g.need), [4, 6, 2, 8, 5]);
  assert.deepEqual(cleanPlan(p), p);
  assert.equal(cleanPlan({ headcount: 'x' }).headcount, 1);
});

test('arranged order: saved order wins, new sections stay behind their neighbor, missing ones are dropped', () => {
  assert.deepEqual(mergeOrder(['a', 'b', 'c'], ['c', 'a', 'b']), ['c', 'a', 'b']);
  assert.deepEqual(mergeOrder(['a', 'b', 'new', 'c'], ['c', 'gone', 'b', 'a']), ['c', 'b', 'new', 'a']);
  assert.deepEqual(mergeOrder(['n', 'a'], ['a']), ['n', 'a']);
  assert.deepEqual(mergeOrder(['a', 'b'], ['b', 'b', 'a']), ['b', 'a']);
});

test('startup text changes and always ends ready', () => {
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    const l = bootLines('live', false);
    assert.equal(l.at(-1), 'SYSTEM READY.');
    seen.add(l.join());
  }
  assert.ok(seen.size > 10);
});

test('field map: light pictures are recognized so they can be turned around', async () => {
  const { isLightImage } = await import('../src/fieldmap.js');
  const px = (v) => new Uint8ClampedArray(Array.from({ length: 400 }, (_, i) => (i % 4 === 3 ? 255 : v)));
  assert.equal(isLightImage(px(240)), true);
  assert.equal(isLightImage(px(20)), false);
});
