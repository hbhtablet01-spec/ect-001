import test from 'node:test';
import assert from 'node:assert/strict';
import { PERMS, allowed, withTick, needForAction, needForForm, needForInput } from '../src/permissions.js';

test('permissions: built-in defaults (dev-45)', () => {
  assert.equal(allowed({}, 'director', 'economy'), false);
  for (const id of ['goat', 'health']) for (const m of ['base', 'director']) assert.equal(allowed({}, m, id), false);
  assert.equal(allowed({}, 'director', 'testinput'), true);
  assert.equal(allowed({}, 'director', 'arrange'), true);
  for (const id of ['board', 'cancel', 'remove', 'mapedit']) assert.equal(allowed({}, 'base', id), false, id);
  for (const id of ['override', 'corrections', 'codex', 'inbox', 'souvenir']) {
    assert.equal(allowed({}, 'base', id), false);
    assert.equal(allowed({}, 'director', id), true);
  }
  for (const id of ['generate', 'manual', 'notes', 'icon', 'display', 'sounds', 'demo']) assert.equal(allowed({}, 'base', id), true);
  for (const m of ['base', 'director']) assert.equal(allowed({}, m, 'training'), false); // hidden by default since dev-46
  assert.equal(allowed({}, 'base', 'nonsense'), false);
  assert.equal(allowed({}, 'developer', 'mapedit'), false); // developer is decided in app.js, not by the list
  // Pages moved to the PAGES table (src/access.js) in dev-39.
  for (const id of ['read', 'map', 'testing', 'leaderboard', 'summary']) assert.equal(allowed({}, 'base', id), false, id);
});

test('permissions: only changes are saved, damaged lists fall back, dashes stay off', () => {
  let p = withTick({}, 'base', 'codex', true);
  assert.deepEqual(p, { base: { codex: true }, director: {} });
  p = withTick(p, 'director', 'mapedit', false);
  assert.equal(allowed(p, 'director', 'mapedit'), false);
  assert.deepEqual(withTick(p, 'base', 'codex', false), { base: {}, director: { mapedit: false } });
  assert.equal(allowed({ base: { notes: 'no' } }, 'base', 'notes'), true);
  assert.equal(allowed({ base: { codexfile: true } }, 'base', 'codexfile'), false);
  assert.deepEqual(withTick({}, 'base', 'codexfile', true), { base: {}, director: {} });
});

test('permissions: buttons, forms, inputs and screens find their permission', () => {
  assert.equal(needForAction('withdraw'), 'board');
  assert.equal(needForAction('review', { decision: 'cancel' }), 'cancel');
  assert.equal(needForAction('review', { decision: 'approve' }), undefined);
  assert.equal(needForAction('env', { env: 'training' }), 'training');
  assert.equal(needForAction('env', { env: 'live' }), undefined); // always a way back
  assert.equal(needForForm('economy'), 'economy');
  assert.equal(needForInput('wave'), 'display');
});

test('permissions: the agenda, the War Plan and app-breaking controls are never on the list', () => {
  const all = PERMS.flatMap((p) => [...(p.actions ?? []), ...(p.forms ?? [])]);
  for (const a of ['to-director', 'to-developer', 'set-code', 'do-restore', 'new-event', 'wipe-training', 'bench', 'arrange', 'defaults-save', 'perms-reset', 'warplan', 'backup', 'to-base']) assert.ok(!all.includes(a), a);
});

test('permissions: icons, commendations and service record souvenirs', () => {
  assert.equal(needForAction('contractor-icon'), 'icon');
  assert.equal(needForAction('commend'), 'commend');
  assert.equal(needForAction('revoke-commendation'), 'commend');
  assert.equal(needForAction('record-gif'), 'souvenir');
  assert.equal(allowed({}, 'base', 'icon'), true);
  assert.equal(allowed({}, 'base', 'commend'), false);
  assert.equal(allowed({}, 'director', 'commend'), true);
});

test('permissions: demo mode', () => {
  assert.equal(needForAction('env', { env: 'demo' }), 'demo');
  assert.equal(needForAction('reset-demo'), 'demo');
  assert.equal(allowed({}, 'base', 'demo'), true);
});

test('permissions: ARRANGE is on the list, off for BASE and on for DIRECTOR', async () => {
  const { allowed: ok, withTick: tick } = await import('../src/permissions.js');
  assert.equal(ok({}, 'base', 'arrange'), false);
  assert.equal(ok({}, 'director', 'arrange'), true);
  assert.equal(ok(tick({}, 'base', 'arrange', true), 'base', 'arrange'), true);
});

test('permissions: changing the terminal operator is DIRECTOR-only to start', () => {
  assert.equal(needForForm('operator'), 'operator');
  assert.equal(allowed({}, 'base', 'operator'), false);
  assert.equal(allowed({}, 'director', 'operator'), true);
});
