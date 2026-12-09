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
      for (const n of [s.need ?? []].flat()) assert.ok(permIds.has(n), `${kind}: unknown permission ${n}`);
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
  for (const word of ['agenda', 'war plan', 'quota', 'real purpose', 'hiding place', 'directive']) assert.ok(!text.toLowerCase().includes(word), word);
});

test('tutorial: a page turned off is never toured, even by steps that need nothing else', () => {
  const noTesting = tourSteps('full', undefined, (p) => (p === 'testing' ? 'hidden' : 'shown'));
  assert.ok(!noTesting.some((s) => s.page === 'testing'));
  const locked = tourSteps('full', undefined, (p) => (p === 'codex' ? 'classified' : 'shown'));
  assert.ok(!locked.some((s) => s.page === 'codex')); // a padlocked page is not toured
  const agenda = (v) => tourSteps('full', undefined, (p) => (p === 'classified' ? v : 'shown')).some((s) => s.page === 'classified');
  assert.equal(agenda('classified'), true); // its padlock is explained
  assert.equal(agenda('hidden'), false);
});

test('tutorial: a step needing any of several things stays while one is on', () => {
  const demoOnly = tourSteps('full', (id) => id !== 'training');
  assert.ok(demoOnly.some((s) => s.title === 'PRACTICE: TRAINING AND DEMO'));
  const neither = tourSteps('full', (id) => id !== 'training' && id !== 'demo');
  assert.ok(!neither.some((s) => s.title === 'PRACTICE: TRAINING AND DEMO'));
});

test('tutorial: end headers, demo warning, no paper ID', () => {
  assert.equal(TOURS.partial.steps.at(-1).title, 'PARTIAL TOUR COMPLETE');
  assert.equal(TOURS.full.steps.at(-1).title, 'FULL TOUR COMPLETE');
  const practice = TOURS.full.steps.find((s) => s.title === 'PRACTICE: TRAINING AND DEMO');
  assert.match(practice.warn, /LIVE.*overwrites/);
  for (const kind of TOUR_KINDS) for (const s of TOURS[kind].steps) assert.ok(!/on their card/i.test(s.text), s.title);
});
