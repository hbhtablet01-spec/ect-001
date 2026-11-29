import test from 'node:test';
import assert from 'node:assert/strict';
import { Annex, cleanItem, cleanData, keepTarget, itemStatus } from '../src/annex.js';
import { mergeOrder } from '../src/arrange.js';
import { bootLines } from '../src/startup.js';
import { itemOrder, validateMission } from '../src/generator.js';
import { cleanPlan, planText, planProgress } from '../src/warplan.js';

const box = () => {
  const m = new Map();
  return { m, get: (k, d) => m.get(k) ?? d, set: (k, v) => m.set(k, String(v)), del: (k) => m.delete(k) };
};

test('annex: only the code or the recovery key opens it, and nothing readable is stored', async () => {
  const b = box();
  const a = new Annex(b);
  assert.equal(await a.unlock('SECRET1234'), false); // not set up
  await a.create('SECRET1234', 'AAAA-BBBB-CCCC');
  await a.save('live', { items: [cleanItem({ name: 'Fuel Rod', each: 1, units: 2 })] });
  assert.ok(![...b.m.values()].join('').includes('Fuel'));
  a.lock();
  await assert.rejects(a.save('live', {}));
  assert.equal(await a.unlock('SECRET9999'), false);
  assert.equal(await a.unlock('secret1234'), true);
  assert.equal((await a.load('live')).items[0].name, 'Fuel Rod');
  assert.equal((await a.load('training')).items.length, 0);
  a.lock();
  assert.equal(await a.unlock('AAAABBBBCCCC', { recovery: true }), true);
  await a.changeCode('NEWCODE777');
  a.lock();
  assert.equal(await a.unlock('SECRET1234'), false);
  assert.equal(await a.unlock('NEWCODE777'), true);
  assert.equal((await a.load('live')).items[0].name, 'Fuel Rod'); // records survive a code change
});

test('annex: backups restore to a blank terminal, never over a different key', async () => {
  const b1 = box(); const a1 = new Annex(b1);
  await a1.create('SECRET1234', 'K');
  await a1.save('live', { items: [{ name: 'Rod' }] });
  const saved = JSON.parse(JSON.stringify(a1.forBackup('live')));
  const b2 = box(); const a2 = new Annex(b2);
  a2.fromBackup('live', saved);
  assert.equal(await a2.unlock('SECRET1234'), true);
  assert.equal((await a2.load('live')).items[0].name, 'Rod');
  const b3 = box(); const a3 = new Annex(b3);
  await a3.create('OTHERCODE1', 'K');
  await a3.save('live', { items: [{ name: 'Mine' }] });
  a3.fromBackup('live', saved);
  assert.equal((await a3.load('live')).items[0].name, 'Mine');
  a3.fromBackup('live', undefined); // backup without CDC records changes nothing
  assert.equal((await a3.load('live')).items[0].name, 'Mine');
  assert.equal(new Annex(box()).forBackup('live'), undefined);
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
  assert.deepEqual(cleanPlan({ ...p, victory: planText(p, 'victory', 'goal') }), p); // survives editing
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
