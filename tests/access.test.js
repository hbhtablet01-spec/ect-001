import test from 'node:test';
import assert from 'node:assert/strict';
import { designation,
  PAGES, pageChoices, pageAccess, withPage, migratePages, pageOfRoute, pageForAction, pageForInput, pageHideSelector,
  chainAllowed, withChain, cleanOperator, operatorLine, buildSettingsFile, readSettingsFile, SETTINGS_FILE_KIND,
} from '../src/access.js';

test('pages: original settings', () => {
  assert.equal(pageAccess({}, 'base', 'testing'), 'hidden'); // built-in defaults, dev-45
  assert.equal(pageAccess({}, 'base', 'classified'), 'hidden');
  assert.equal(pageAccess({}, 'base', 'warplan'), 'hidden');
  assert.equal(pageAccess({}, 'director', 'classified'), 'hidden'); // the agenda is the developer's alone
  assert.equal(pageAccess({}, 'director', 'testing'), 'shown');
  assert.equal(pageAccess({}, 'director', 'warplan'), 'shown');
  assert.equal(pageAccess({}, 'base', 'home'), 'shown'); // not on the list: always shown
  assert.equal(pageAccess({}, 'base', 'settings'), 'shown');
  assert.ok(!PAGES.some((p) => ['home', 'settings', 'help', 'about'].includes(p.id)));
});

test('pages: developer always sees everything', () => {
  const saved = { base: { codex: 'hidden' }, director: { classified: 'hidden', codex: 'hidden' } };
  for (const p of PAGES) assert.equal(pageAccess(saved, 'developer', p.id), 'shown');
});

test('pages: the agenda is never plainly shown in BASE; DIRECTOR has no padlock', () => {
  assert.deepEqual(pageChoices('base', 'classified'), ['classified', 'hidden']);
  assert.deepEqual(pageChoices('base', 'warplan'), ['shown', 'classified', 'hidden']); // the War Plan can be unclassified
  assert.deepEqual(pageChoices('director', 'testing'), ['shown', 'hidden']);
  assert.equal(pageAccess({ base: { classified: 'shown' } }, 'base', 'classified'), 'hidden');
  assert.equal(pageAccess({ director: { testing: 'classified' } }, 'director', 'testing'), 'shown');
  assert.deepEqual(withPage({}, 'base', 'classified', 'shown'), { base: {}, director: {} });
});

test('pages: only changes are saved', () => {
  let s = withPage({}, 'base', 'testing', 'classified');
  assert.deepEqual(s, { base: { testing: 'classified' }, director: {} });
  s = withPage(s, 'base', 'warplan', 'shown');
  assert.equal(pageAccess(s, 'base', 'warplan'), 'shown');
  s = withPage(s, 'base', 'testing', 'hidden');
  assert.deepEqual(s, { base: { warplan: 'shown' }, director: {} });
});

test('pages: old page ticks that were off become HIDDEN', () => {
  const m = migratePages({ base: { testing: false, read: false, map: true }, director: { summary: false } });
  assert.deepEqual(m, { base: { testing: 'hidden', codex: 'hidden' }, director: { summary: 'hidden' } });
  assert.deepEqual(migratePages(null), { base: {}, director: {} });
});

test('pages: routes, buttons and links', () => {
  assert.equal(pageOfRoute('contractor'), 'contractors');
  assert.equal(pageForAction('test-start'), 'testing');
  assert.equal(pageForAction('codex-open'), 'codex');
  assert.equal(pageForAction('approve'), undefined);
  assert.equal(pageForInput('codexsearch'), 'codex');
  assert.match(pageHideSelector('testing'), /a\[href="#\/testing"\].*\[data-test-link\]/);
});

test('chains: all off to start; directive chains are DIRECTOR only; developer always', () => {
  const plain = { id: 'relay-run' };
  const secret = { id: 'standing-orders', directive: true };
  assert.equal(chainAllowed({}, 'base', plain), false);
  assert.equal(chainAllowed({}, 'director', secret), false);
  assert.equal(chainAllowed({}, 'developer', plain), true);
  const on = withChain({}, 'base', 'relay-run', true);
  assert.equal(chainAllowed(on, 'base', plain), true);
  assert.equal(chainAllowed(on, 'director', plain), false);
  assert.equal(chainAllowed(withChain({}, 'base', 'standing-orders', true), 'base', secret), false);
  assert.equal(chainAllowed(withChain({}, 'director', 'standing-orders', true), 'director', secret), true);
  assert.deepEqual(withChain(on, 'base', 'relay-run', false), { base: {}, director: {} });
});

test('operator: all three fields, trimmed; written RANK NAME', () => {
  const o = cleanOperator({ name: '  Ellis   Crowe ', rank: 'Major', role: 'Field Commander' });
  assert.deepEqual(o, { name: 'Ellis Crowe', rank: 'Major', role: 'Field Commander' });
  assert.equal(operatorLine(o), 'MAJOR ELLIS CROWE');
  assert.throws(() => cleanOperator({ name: 'X', rank: '', role: 'Y' }), /RANK REQUIRED/);
  assert.equal(cleanOperator({ name: 'x'.repeat(99), rank: 'r', role: 'r' }).name.length, 40);
});

test('settings file: round trip, parts, and what it never holds', () => {
  const file = buildSettingsFile({
    version: 'x', access: { perms: { base: { codex: true } }, pages: { base: { testing: 'hidden' } }, chains: {} },
    look: { look: { color: 'blue' }, sound: { on: true }, order: {} }, economy: { economy: { currencies: [] }, eventName: 'REV' },
  });
  assert.equal(file.kind, SETTINGS_FILE_KIND);
  const back = readSettingsFile(JSON.stringify(file));
  assert.deepEqual(Object.keys(back.parts).sort(), ['access', 'economy', 'look']);
  assert.equal(back.parts.access.pages.base.testing, 'hidden');
  for (const k of ['operator', 'warPlan', 'ccode', 'dcode', 'contractors']) assert.ok(!JSON.stringify(file).includes(k), k);
  assert.ok(!('code' in file));
});

test('settings file: anything else is refused; an old developer code is left out', () => {
  assert.throws(() => readSettingsFile('not json'), /NOT A TERMINAL SETTINGS FILE/);
  assert.throws(() => readSettingsFile(JSON.stringify({ kind: 'ect-backup' })), /NOT A TERMINAL SETTINGS FILE/);
  assert.throws(() => readSettingsFile(JSON.stringify({ kind: SETTINGS_FILE_KIND })), /NO SETTINGS/);
  const f = readSettingsFile(JSON.stringify({ kind: SETTINGS_FILE_KIND, access: {}, code: { salt: 'a'.repeat(32), hash: 'b'.repeat(64), rsalt: 'c'.repeat(32), rhash: 'd'.repeat(64) } }));
  assert.deepEqual(Object.keys(f.parts), ['access']);
});

test('designation: ECT- and the operator name, ECT-001 before registration', () => {
  assert.equal(designation({ name: 'Ellis  Crowe' }), 'ECT-ELLIS-CROWE');
  assert.equal(designation({ name: "O'Neil-Smith " }), 'ECT-O-NEIL-SMITH');
  assert.equal(designation(null), 'ECT-001');
  assert.equal(designation({ name: '***' }), 'ECT-001');
});
