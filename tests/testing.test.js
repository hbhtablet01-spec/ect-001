import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { Store } from '../src/store.js';
import { defaultEconomy } from '../src/economy.js';
import {
  SPECIAL, GOAT_QUESTIONS, HEALTH_QUESTIONS, CONDITIONS, OCCUPATIONS, GOAT_LENGTH, HEALTH_LENGTH, GOAT_REACH, HEALTH_REACH,
  drawTest, specialFromPicks, cleanSpecial, specialTotal, occupationFor, diagnosisFromPicks, diagnosisView,
} from '../src/testing.js';
import { boardsFor, leaderboard } from '../src/leaderboard.js';

const keys = SPECIAL.map(([k]) => k);

// A repeatable stand-in for Math.random.
const seeded = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

test('G.O.A.T. bank: dozens of questions, every answer worth +2 to one stat and +1 to another', () => {
  assert.ok(GOAT_QUESTIONS.length >= 36, `only ${GOAT_QUESTIONS.length}`);
  const texts = new Set();
  for (const q of GOAT_QUESTIONS) {
    assert.ok(!texts.has(q.q), `repeated: ${q.q}`); texts.add(q.q);
    assert.equal(q.answers.length, 4);
    const twos = q.answers.map((ans) => {
      const entries = Object.entries(ans.add);
      assert.equal(entries.length, 2, q.q);
      assert.deepEqual(entries.map(([, v]) => v).sort(), [1, 2], q.q);
      for (const [k] of entries) assert.ok(keys.includes(k), k);
      return entries.find(([, v]) => v === 2)[0];
    });
    assert.equal(new Set(twos).size, 4, `+2 stats repeat in: ${q.q}`);
  }
});

test('G.O.A.T. sittings: right length, no repeats, every stat can still reach 10, and they differ', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 300; seed += 1) {
    const sitting = drawTest('special', seeded(seed));
    assert.equal(sitting.length, GOAT_LENGTH);
    assert.equal(new Set(sitting.map((q) => q.q)).size, GOAT_LENGTH);
    for (const k of keys) {
      const offers = sitting.filter((q) => q.answers.some((ans) => ans.add[k] === 2)).length;
      assert.ok(offers >= GOAT_REACH, `seed ${seed}: ${k} offered ${offers} times`);
      // best case for this stat: always pick its +2 (or else its +1) answer
      const best = specialFromPicks(sitting.map((q) => q.answers.reduce((x, y) => ((y.add[k] ?? 0) > (x.add[k] ?? 0) ? y : x))));
      assert.equal(best[k], 10, `seed ${seed}: ${k} can only reach ${best[k]}`);
    }
    // the same 30 points are shared out whatever is picked (before the 1-to-10 limits)
    for (let pick = 0; pick < 4; pick += 1) {
      const sp = specialFromPicks(sitting.map((q) => q.answers[pick]));
      for (const k of keys) assert.ok(sp[k] >= 1 && sp[k] <= 10);
      assert.ok(Object.values(OCCUPATIONS).includes(occupationFor(sp)));
      assert.equal(sitting.reduce((t, q) => t + Object.values(q.answers[pick].add).reduce((a, b) => a + b, 0), 0), 30);
    }
    seen.add(sitting.map((q) => q.q).join('|'));
  }
  assert.ok(seen.size > 290, `only ${seen.size} different sittings`);
  assert.throws(() => specialFromPicks([]), /EVERY QUESTION/);
  assert.throws(() => drawTest('nope'), /UNKNOWN TEST/);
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

test('health bank and sittings: dozens of questions, one healthy answer each, every condition reachable', () => {
  assert.ok(HEALTH_QUESTIONS.length >= 30, `only ${HEALTH_QUESTIONS.length}`);
  const ids = CONDITIONS.map((c) => c.id);
  for (const q of HEALTH_QUESTIONS) {
    assert.equal(q.answers.length, 4);
    for (const ans of q.answers) assert.ok(ids.includes(ans.condition), ans.condition);
    assert.equal(q.answers.filter((ans) => ans.condition === 'healthy').length, 1, q.q);
  }
  const seen = new Set();
  for (let seed = 1; seed <= 300; seed += 1) {
    const sitting = drawTest('health', seeded(seed));
    assert.equal(sitting.length, HEALTH_LENGTH);
    assert.equal(new Set(sitting.map((q) => q.q)).size, HEALTH_LENGTH);
    for (const id of ids.filter((x) => x !== 'healthy')) {
      assert.ok(sitting.filter((q) => q.answers.some((ans) => ans.condition === id)).length >= HEALTH_REACH, `seed ${seed}: ${id}`);
    }
    const fine = diagnosisFromPicks(sitting.map((q) => q.answers.find((ans) => ans.condition === 'healthy')));
    assert.deepEqual(fine, { condition: 'healthy', severity: null });
    seen.add(sitting.map((q) => q.q).join('|'));
  }
  assert.ok(seen.size > 290);
  const glow = diagnosisFromPicks(Array.from({ length: HEALTH_LENGTH }, (_, i) => ({ condition: i < 6 ? 'glow' : 'healthy' })));
  assert.deepEqual(glow, { condition: 'glow', severity: 'SEVERE' });
  assert.equal(diagnosisView(glow).title, 'SEVERE ACUTE GLOW SYNDROME');
  assert.equal(diagnosisView({ condition: 'healthy' }).title, 'SUSPICIOUSLY HEALTHY');
  assert.equal(diagnosisView({ condition: 'nope' }), null);
  assert.throws(() => diagnosisFromPicks([]), /EVERY QUESTION/);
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
  const sp = specialFromPicks(drawTest('special', seeded(7)).map((q) => q.answers[0]));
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

test('input results: typed-in results are checked and marked', async () => {
  const { enteredResult } = await import('../src/testing.js');
  const sp = enteredResult('special', { S: '7', P: 5, E: 4, C: 10, I: 1, A: 3, L: 6 });
  assert.deepEqual(sp, { S: 7, P: 5, E: 4, C: 10, I: 1, A: 3, L: 6, entered: true });
  assert.throws(() => enteredResult('special', { S: 11, P: 5, E: 4, C: 10, I: 1, A: 3, L: 6 }), /1 TO 10/);
  assert.throws(() => enteredResult('special', { S: 5 }), /1 TO 10/);
  assert.deepEqual(enteredResult('health', { condition: 'healthy', severity: 'SEVERE' }), { condition: 'healthy', severity: null, entered: true });
  assert.deepEqual(enteredResult('health', { condition: 'glow', severity: 'MODERATE' }), { condition: 'glow', severity: 'MODERATE', entered: true });
  assert.throws(() => enteredResult('health', { condition: 'glow' }), /SEVERITY/);
  assert.throws(() => enteredResult('health', {}), /DIAGNOSIS/);
});
