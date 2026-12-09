import test from 'node:test';
import assert from 'node:assert/strict';
import { readMergeFile, mergeRows, mergePlayers } from '../src/merge.js';

const asn = (id, who, extra = {}) => ({ id, missionId: `OP-${id}`, contractorId: who, status: 'approved', assignedAt: `2026-12-12T1${id.at(-1)}:00:00Z`, reviewedAt: `2026-12-12T1${id.at(-1)}:30:00Z`, snapshot: { title: `JOB ${id}`, category: 'Bring Caps' }, ...extra });
const backup = (event, contractors, assignments) => JSON.stringify({
  format: 'ECT-BACKUP', environment: 'live',
  data: { meta: [{ key: 'settings', value: { eventName: event, economy: { ranks: { enabled: false }, currencies: [] } } }], contractors, assignments, ledger: [], missions: [], log: [] },
});

const A = readMergeFile(backup('REV 2026', [{ id: 'CTR-0001', callsign: 'GHOST', notes: 'secret note', location: 'gate' }, { id: 'CTR-0002', callsign: 'MOTH' }],
  [asn('ASN-0001', 'CTR-0001'), asn('ASN-0002', 'CTR-0001'), asn('ASN-0003', 'CTR-0002', { status: 'assigned' })]), 'MY TABLET');
const B = readMergeFile(backup('REV 2026', [{ id: 'CTR-0001', callsign: 'ghost ' }],
  [asn('ASN-0001', 'CTR-0001'), asn('ASN-0002', 'CTR-0001'), asn('ASN-0003', 'CTR-0001', { bounty: true })]));

test('merge: reads backups only', () => {
  assert.throws(() => readMergeFile('{}'), /NOT A BACKUP FILE/);
  assert.throws(() => readMergeFile('nope'), /NOT A BACKUP FILE/);
  assert.equal(A.label, 'MY TABLET');
  assert.equal(B.label, 'REV 2026'); // no label given: the event name
});

test('merge: same callsign on two terminals is one player; ids never clash', () => {
  assert.equal(mergeRows([A, B]).length, 3);
  const [ghost, moth] = mergePlayers([A, B]);
  assert.equal(ghost.name, 'GHOST');
  assert.deepEqual(ghost.terminals, [0, 1]);
  assert.equal(ghost.done.length, 5);
  assert.equal(new Set(ghost.done.map((a) => a.id)).size, 5);
  assert.equal(ghost.bounties, 1);
  assert.ok(ghost.commendations.some((h) => h.id === 'proven')); // 5 contracts across both terminals
  assert.equal(moth.done.length, 0);
});

test('merge: names regroup players, left-out rows are dropped', () => {
  const split = mergePlayers([A, B], { names: { '1:CTR-0001': 'GHOST TWO' } });
  assert.deepEqual(split.map((p) => p.name).sort(), ['GHOST', 'GHOST TWO', 'MOTH']);
  const joined = mergePlayers([A, B], { names: { '0:CTR-0002': 'ghost' } });
  assert.equal(joined.length, 1);
  assert.equal(mergePlayers([A, B], { out: new Set(['0:CTR-0002']) }).length, 1);
});

test('merge: notes and locations are never part of a player', () => {
  const [ghost] = mergePlayers([A, B]);
  const text = JSON.stringify({ ...ghost, contractors: undefined });
  assert.ok(!text.includes('secret note') && !text.includes('"gate"'));
});

test('merge: a backup that names its terminal uses that name', () => {
  const p = JSON.parse(backup('REV 2026', [], []));
  p.terminal = 'ECT-ELLIS-CROWE';
  assert.equal(readMergeFile(JSON.stringify(p), 'TERMINAL 1').label, 'ECT-ELLIS-CROWE');
});
