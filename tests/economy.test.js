import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultEconomy, applyPreset, rewardFor, balances, rankFor, budgetProblems, validateEconomy, addCurrency } from '../src/economy.js';

test('default economy is valid', () => assert.deepEqual(validateEconomy(defaultEconomy()), []));

test('presets switch currencies on and off', () => {
  const e = defaultEconomy();
  assert.deepEqual(Object.keys(rewardFor(applyPreset(e, 'chits'), 'hard')), ['chits']);
  assert.deepEqual(Object.keys(rewardFor(applyPreset(e, 'rank'), 'hard')), ['merit']);
  assert.deepEqual(Object.keys(rewardFor(applyPreset(e, 'caps'), 'hard')), ['caps']);
  assert.equal(applyPreset(e, 'chits').ranks.enabled, false);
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

test('rank follows merit', () => {
  const e = defaultEconomy();
  assert.equal(rankFor(e, { merit: { earned: 0 } }).name, 'PROBATIONARY CONTRACTOR');
  assert.equal(rankFor(e, { merit: { earned: 12 } }).name, 'SENIOR CONTRACTOR');
  assert.equal(rankFor(applyPreset(e, 'chits'), { merit: { earned: 12 } }), null);
});

test('budget limit is enforced', () => {
  const e = defaultEconomy(); // caps budget 10
  const entries = [{ currencyId: 'caps', amount: 10 }];
  assert.equal(budgetProblems(e, entries, { caps: 1 }).length, 1);
  assert.equal(budgetProblems(e, [], { caps: 1 }).length, 0);
});

test('bad amounts are rejected', () => {
  const e = defaultEconomy(); e.currencies[0].amounts.easy = -1;
  assert.ok(validateEconomy(e).length > 0);
});
