import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlanFile, readPlanFile, planCounts, mergePlans, replacePlan, cleanPlan, PLAN_FILE_KIND } from '../src/warplan.js';

const theirs = {
  focus: 'intel', condition: 'Hold the bunker', ending: 'the Great Flood', headcount: 12,
  victory: [{ name: 'Fusion Core', need: 3, priority: 'high' }], rivals: ['Raiders', 'Gunners'], allies: ['Vault Dwellers'],
  caps: [{ name: 'Blue cap', value: 5 }], places: [{ name: 'The Old Mill' }],
};

test('war plan file: round trip, never the focus, nothing else in it', () => {
  const file = buildPlanFile(theirs, { version: 'x', from: 'ECT-RAVEN' });
  assert.equal(file.kind, PLAN_FILE_KIND);
  assert.equal(file.from, 'ECT-RAVEN');
  assert.ok(!('focus' in file.plan));
  assert.deepEqual(Object.keys(file).sort(), ['from', 'kind', 'plan', 'savedAt', 'version']);
  const back = readPlanFile(JSON.stringify(file));
  assert.deepEqual(back.plan.rivals, ['Raiders', 'Gunners']);
  assert.equal(back.plan.victory[0].priority, 'high');
  assert.ok(!('focus' in back.plan));
});

test('war plan file: other files and empty plans are refused', () => {
  assert.throws(() => readPlanFile('nope'), /NOT A WAR PLAN FILE/);
  assert.throws(() => readPlanFile(JSON.stringify({ kind: 'ect-terminal-settings', plan: {} })), /NOT A WAR PLAN FILE/);
  assert.throws(() => readPlanFile(JSON.stringify(buildPlanFile({}))), /EMPTY/);
});

test('war plan file: preview lists only what is filled in', () => {
  const labels = planCounts(cleanPlan(theirs)).map(([l]) => l);
  assert.ok(labels.includes('RIVAL FACTIONS') && labels.includes('HOW MANY OF OUR PEOPLE?'));
  assert.ok(!labels.includes('SURVIVAL SUPPLIES') && !labels.includes('HOW MANY OF OUR GROUPS?'));
});

test('war plan file: ADD keeps this terminal and adds the rest; REPLACE keeps only the focus', () => {
  const mine = { focus: 'supplies', ending: 'the Long Night', victory: [{ name: 'fusion core', need: 9 }], rivals: ['Raiders', 'Slavers'] };
  const m = mergePlans(mine, theirs);
  assert.equal(m.focus, 'supplies');
  assert.equal(m.ending, 'the Long Night'); // mine kept
  assert.equal(m.condition, 'Hold the bunker'); // mine was blank
  assert.equal(m.headcount, 12); // mine was the built-in value
  assert.deepEqual(m.victory, [{ name: 'fusion core', need: 9 }]); // same name: mine kept
  assert.deepEqual(m.rivals, ['Raiders', 'Slavers', 'Gunners']);
  assert.deepEqual(m.allies, ['Vault Dwellers']);
  const r = replacePlan(mine, theirs);
  assert.equal(r.focus, 'supplies');
  assert.equal(r.ending, 'the Great Flood');
  assert.deepEqual(r.rivals, ['Raiders', 'Gunners']);
});
