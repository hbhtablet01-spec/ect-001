import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOURS, TOUR_KINDS, tourSteps, clampStep } from '../src/tutorial.js';
import { PERMS } from '../src/permissions.js';

const PAGES = ['home', 'contractors', 'missions', 'assign', 'review', 'ledger', 'map', 'codex', 'testing', 'classified', 'settings', 'help', 'leaderboard', 'summary'];
const permIds = new Set(PERMS.filter((p) => p.id).map((p) => p.id));

test('tutorial: two tours, PARTIAL shorter than FULL', () => {
  assert.deepEqual(TOUR_KINDS, ['partial', 'full']);
  assert.ok(TOURS.partial.steps.length < TOURS.full.steps.length);
});

test('tutorial: every step is complete and points at real pages and permissions', () => {
  for (const kind of TOUR_KINDS) {
    for (const s of TOURS[kind].steps) {
      assert.ok(PAGES.includes(s.page), `${kind}: unknown page ${s.page}`);
      assert.ok(s.title && s.text && s.target?.length, `${kind}: ${s.title} incomplete`);
      if (s.need) assert.ok(permIds.has(s.need), `${kind}: unknown permission ${s.need}`);
    }
  }
});

test('tutorial: the FULL tour visits every page', () => {
  const seen = new Set(TOURS.full.steps.map((s) => s.page));
  for (const p of PAGES) assert.ok(seen.has(p), `FULL tour misses ${p}`);
});

test('tutorial: steps for anything turned off are skipped', () => {
  const all = tourSteps('full').length;
  const none = tourSteps('full', () => false);
  assert.ok(none.length < all);
  assert.ok(none.every((s) => !s.need));
  assert.deepEqual(tourSteps('nope'), []);
});

test('tutorial: step numbers stay inside the tour', () => {
  assert.equal(clampStep(99, 9), 8);
  assert.equal(clampStep(-3, 9), 0);
  assert.equal(clampStep(NaN, 9), 0);
});

test('tutorial: never names what [CLASSIFIED] holds', () => {
  const text = readFileSync(new URL('../src/tutorial.js', import.meta.url), 'utf8');
  for (const word of ['agenda', 'war plan', 'quota', 'real purpose', 'hiding place', 'director']) assert.ok(!text.toLowerCase().includes(word), word);
});
