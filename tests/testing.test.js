import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { Store } from '../src/store.js';
import { defaultEconomy } from '../src/economy.js';
import {
  SPECIAL, GOAT_QUESTIONS, HEALTH_QUESTIONS, CONDITIONS, OCCUPATIONS,
  specialFromAnswers, cleanSpecial, specialTotal, occupationFor, diagnosisFromAnswers, diagnosisView,
} from '../src/testing.js';
import { boardsFor, leaderboard } from '../src/leaderboard.js';

const keys = SPECIAL.map(([k]) => k);

test('G.O.A.T.: every answer is valid and every combination gives 1 to 10 in each stat', () => {
  for (const q of GOAT_QUESTIONS) {
    assert.equal(q.answers.length, 4);
    for (const a of q.answers) for (const k of Object.keys(a.add)) assert.ok(keys.includes(k), k);
  }
  for (let pick = 0; pick < 4; pick += 1) {
    const sp = specialFromAnswers(GOAT_QUESTIONS.map(() => pick));
    for (const k of keys) assert.ok(sp[k] >= 1 && sp[k] <= 10, `${k}=${sp[k]}`);
    assert.ok(Object.values(OCCUPATIONS).includes(occupationFor(sp)));
  }
  assert.throws(() => specialFromAnswers([0, 1]), /EVERY QUESTION/);
  assert.throws(() => specialFromAnswers(GOAT_QUESTIONS.map(() => 7)), /EVERY QUESTION/);
});

test('G.O.A.T.: stored scores are checked', () => {
  assert.equal(cleanSpecial(null), null);
  assert.equal(cleanSpecial({ S: 3 }), null);
  const sp = cleanSpecial({ S: 12, P: 0, E: 5, C: 5, I: 5, A: 5, L: 5 });
  assert.equal(sp.S, 10);
  assert.equal(sp.P, 1);
  assert.equal(specialTotal(sp), 36);
  assert.equal(specialTotal(null), 0);
});

test('health screening: every answer names a condition; all-first answers are SUSPICIOUSLY HEALTHY', () => {
  const ids = CONDITIONS.map((c) => c.id);
  for (const q of HEALTH_QUESTIONS) for (const a of q.answers) assert.ok(ids.includes(a.condition), a.condition);
  const fine = diagnosisFromAnswers(HEALTH_QUESTIONS.map(() => 0));
  assert.deepEqual(fine, { condition: 'healthy', severity: null });
  assert.equal(diagnosisView(fine).title, 'SUSPICIOUSLY HEALTHY');
  // second answers lean on several conditions; whatever wins has a severity
  const d = diagnosisFromAnswers(HEALTH_QUESTIONS.map(() => 1));
  assert.notEqual(d.condition, 'healthy');
  assert.ok(['MILD', 'MODERATE', 'SEVERE'].includes(d.severity));
  assert.ok(diagnosisView(d).title.startsWith(d.severity));
  assert.equal(diagnosisView({ condition: 'nope' }), null);
  assert.throws(() => diagnosisFromAnswers([]), /EVERY QUESTION/);
});

test('leaderboard: missions, rewards, rank and S.P.E.C.I.A.L. boards, ties share a place', () => {
  const economy = defaultEconomy();
  const boards = boardsFor(economy).map((b) => b.id);
  assert.ok(boards.includes('missions') && boards.includes('special') && boards.includes('bounties'));
  const contractors = [
    { id: 'CTR-0001', callsign: 'ALPHA', status: 'active' },
    { id: 'CTR-0002', callsign: 'BRAVO', status: 'active', special: { S: 9, P: 9, E: 9, C: 9, I: 9, A: 9, L: 9 } },
    { id: 'CTR-0003', callsign: 'CHARLIE', status: 'inactive' },
  ];
  const ok = (id, extra = {}) => ({ id: `A-${Math.random()}`, contractorId: id, status: 'approved', snapshot: { category: 'Bring Items' }, ...extra });
  const assignments = [
    ok('CTR-0001'), ok('CTR-0001'), ok('CTR-0002'), ok('CTR-0003'), ok('CTR-0003', { bounty: true }),
    ok('CTR-0001', { completedBy: 'CTR-0002' }), // a thief: counts for BRAVO
    { id: 'A-x', contractorId: 'CTR-0001', status: 'assigned', snapshot: {} },
  ];
  const rows = leaderboard('missions', { contractors, assignments, ledger: [], economy });
  assert.deepEqual(rows.map((r) => [r.place, r.contractor.callsign, r.value]), [[1, 'ALPHA', 2], [1, 'BRAVO', 2], [1, 'CHARLIE', 2]]);
  assert.deepEqual(leaderboard('bounties', { contractors, assignments, ledger: [], economy }).map((r) => r.contractor.callsign), ['CHARLIE']);
  assert.deepEqual(leaderboard('special', { contractors, assignments, ledger: [], economy }).map((r) => [r.contractor.callsign, r.value]), [['BRAVO', 63]]);
  const meritId = economy.scoring?.meritId ?? 'merit';
  const ledger = [
    { contractorId: 'CTR-0002', currencyId: meritId, amount: 5, physical: false },
    { contractorId: 'CTR-0001', currencyId: meritId, amount: 3, physical: false },
    { contractorId: 'CTR-0001', currencyId: meritId, amount: 9, physical: false, reversed: true },
  ];
  if (boards.includes('merit')) {
    assert.deepEqual(leaderboard('merit', { contractors, assignments, ledger, economy }).map((r) => [r.place, r.contractor.callsign, r.value]), [[1, 'BRAVO', 5], [2, 'ALPHA', 3]]);
  }
  assert.equal(leaderboard('missions', { contractors, assignments, ledger, economy, limit: 1 }).length, 1);
  assert.deepEqual(leaderboard('nope', { contractors, assignments, ledger, economy }), []);
});

test('store: test results are saved on the contractor and replace the old one', async () => {
  const store = await new Store('live', new IDBFactory()).open();
  const c = await store.registerContractor({ callsign: 'Delta' });
  const sp = specialFromAnswers(GOAT_QUESTIONS.map(() => 0));
  await store.recordTest(c.id, 'special', sp);
  await store.recordTest(c.id, 'health', { condition: 'glow', severity: 'MILD' });
  await store.recordTest(c.id, 'health', { condition: 'fleas', severity: 'SEVERE' });
  const saved = await store.get('contractors', c.id);
  assert.deepEqual(cleanSpecial(saved.special), sp);
  assert.equal(saved.health.condition, 'fleas');
  assert.ok(saved.health.at);
  await assert.rejects(() => store.recordTest(c.id, 'other', {}), /UNKNOWN TEST/);
  await assert.rejects(() => store.recordTest('CTR-9999', 'health', {}), /NOT FOUND/);
});
