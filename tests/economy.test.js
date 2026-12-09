import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreMission, meritForTotal, defaultEconomy, applyPreset, rewardFor, balances, rankFor, budgetProblems, validateEconomy, addCurrency, MERIT_RANKS } from '../src/economy.js';

test('default economy is valid', () => assert.deepEqual(validateEconomy(defaultEconomy()), []));

test('presets switch currencies on and off', () => {
  const e = defaultEconomy();
  assert.deepEqual(Object.keys(rewardFor(applyPreset(e, 'chits'), 'hard')), ['chits']);
  assert.deepEqual(Object.keys(rewardFor(applyPreset(e, 'rank'), 'hard')), ['merit']);
  assert.deepEqual(Object.keys(rewardFor(applyPreset(e, 'caps'), 'hard')), ['caps']);
  assert.equal(applyPreset({ ...e, ranks: { enabled: true, currencyId: 'merit', levels: MERIT_RANKS } }, 'chits').ranks.enabled, false);
});

test('zero amounts are left out of rewards', () => {
  assert.equal(rewardFor(defaultEconomy(), 'easy').caps, undefined);
});

test('custom currency can be added', () => {
  const e = addCurrency(defaultEconomy(), 'Enclave Patch', true);
  assert.ok(rewardFor(e, 'easy')['enclave-patch'] === 1);
  assert.deepEqual(validateEconomy(e), []);
});

test('balances split owed and paid; merit is not owed', () => {
  const entries = [
    { contractorId: 'C1', currencyId: 'chits', amount: 2, physical: true, paidAt: null },
    { contractorId: 'C1', currencyId: 'chits', amount: 1, physical: true, paidAt: 'x' },
    { contractorId: 'C1', currencyId: 'merit', amount: 4, physical: false, paidAt: null },
    { contractorId: 'C1', currencyId: 'chits', amount: 9, physical: true, paidAt: null, reversed: true },
  ];
  const b = balances(entries).C1;
  assert.deepEqual(b.chits, { earned: 3, paid: 1, owed: 2 });
  assert.deepEqual(b.merit, { earned: 4, paid: 0, owed: 0 });
});

test('default ranks: one per mission completed, 15 titles', () => {
  const e = defaultEconomy();
  assert.equal(e.ranks.levels.length, 16); // UNRANKED + 15 titles
  assert.equal(rankFor(e, {}).name, 'UNRANKED');
  const bal = balances([{ contractorId: 'C', assignmentId: 'A1', currencyId: 'merit', amount: 2 }, { contractorId: 'C', assignmentId: 'A1', currencyId: 'chits', amount: 1 },
    { contractorId: 'C', assignmentId: 'A2', currencyId: 'merit', amount: 1 }, { contractorId: 'C', assignmentId: 'A3', currencyId: 'merit', amount: 1, reversed: true }]);
  assert.equal(bal.C['@missions'].earned, 2);
  assert.equal(rankFor(e, bal.C).name, 'REGISTERED ASSET');
  assert.equal(rankFor(e, bal.C).next.need, 1);
  assert.equal(rankFor(e, {}, 15).name, 'EXALTED PATRIOT OF THE ENCLAVE');
  assert.equal(rankFor(applyPreset(e, 'chits'), bal.C).name, 'REGISTERED ASSET'); // presets leave mission ranks on
});

test('rank follows merit', () => {
  const e = defaultEconomy();
  e.ranks = { enabled: true, currencyId: 'merit', levels: MERIT_RANKS };
  assert.equal(rankFor(e, { merit: { earned: 0 } }).name, 'PROBATIONARY CONTRACTOR');
  assert.equal(rankFor(e, { merit: { earned: 12 } }).name, 'SENIOR CONTRACTOR');
  assert.equal(rankFor(applyPreset(e, 'chits'), { merit: { earned: 12 } }), null);
});

test('budget limit is enforced', () => {
  const e = defaultEconomy(); e.budget.caps = 10; // no limits by default
  assert.equal(budgetProblems(defaultEconomy(), [{ currencyId: 'caps', amount: 99 }], { caps: 1 }).length, 0);
  const entries = [{ currencyId: 'caps', amount: 10 }];
  assert.equal(budgetProblems(e, entries, { caps: 1 }).length, 1);
  assert.equal(budgetProblems(e, [], { caps: 1 }).length, 0);
});

test('bad amounts are rejected', () => {
  const e = defaultEconomy(); e.currencies[0].amounts.easy = -1;
  assert.ok(validateEconomy(e).length > 0);
});

test('merit table follows the scoring sheet', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(meritForTotal), [1, 1, 1, 2, 2, 3, 3, 5, 5]);
});

test('scored mission: merit from the sheet, credits from the benefit tier', () => {
  const m = { difficulty: 'hard', score: { risk: 1, value: 2, initiative: 1 }, tier: 'major' };
  const sheet = scoreMission(m);
  assert.equal(sheet.total, 6);
  assert.equal(sheet.merit, 3);
  assert.equal(sheet.credits, 3);
  const r = rewardFor(defaultEconomy(), 'hard', m);
  assert.equal(r.merit, 3);
  assert.equal(r.chits, 3);
  assert.equal(r.caps, 1, 'caps still use the difficulty table');
});

test('scoring off, or no sheet, falls back to the difficulty table', () => {
  const e = defaultEconomy();
  const m = { difficulty: 'easy', score: { risk: 2, value: 2, initiative: 2 }, tier: 'critical' };
  assert.equal(rewardFor({ ...e, scoring: { enabled: false } }, 'easy', m).chits, 1);
  assert.equal(rewardFor(e, 'easy', { difficulty: 'easy' }).chits, 1);
  assert.equal(scoreMission({ difficulty: 'easy' }), null);
});

test('scored rewards respect switched-off currencies', () => {
  const m = { difficulty: 'standard', score: { risk: 0, value: 0, initiative: 0 }, tier: 'useful' };
  const r = rewardFor(applyPreset(defaultEconomy(), 'rank'), 'standard', m);
  assert.deepEqual(Object.keys(r), ['merit']);
});
