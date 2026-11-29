import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMission, buildFromTemplate, validateMission, chainStepMission, countCores, coreKeyOf, CHAINS } from '../src/generator.js';
import { TEMPLATES, CATEGORIES, NEEDS, POOLS } from '../src/content.js';
import { cleanPlan, planOptions, planProgress } from '../src/warplan.js';

const PLAN = planOptions({ victory: 'Fusion Core, 3\nBunker Keycard', supplies: 'Rad-Away, 10', rivals: 'Raiders\nGunners', allies: 'Vault 9', people: 'Dr. Morrow' }, POOLS, [
  { id: 'c1', name: 'TRADER JOAN', category: 'WASTELANDERS' },
  { id: 'c2', name: 'OLD MILL', category: 'LOCATIONS' },
  { id: 'c3', name: 'PULSE COIL', category: 'ITEMS & TECHNOLOGY' },
  { id: 'c4', name: 'GUNNERS', category: 'FACTIONS' },
  { id: 'c5', name: 'VAULT 9', category: 'FACTIONS' },
  { id: 'c6', name: 'COLONEL TEST', category: 'ENCLAVE PERSONNEL' },
  { id: 'c7', name: 'HIDDEN MAN', category: 'WASTELANDERS', inMissions: false },
  { id: 'c8', name: 'UNREVIEWED', category: 'WASTELANDERS', pending: true },
  { id: 'c9', name: 'Fusion Core', category: 'ITEMS & TECHNOLOGY' },
]);
const PLAN_POOLS = { ...POOLS, ...PLAN.pools };

test('every template builds a valid mission', () => {
  for (const t of TEMPLATES) {
    for (let s = 1; s <= 20; s++) {
      const m = buildFromTemplate(t, { seed: s, pools: PLAN_POOLS });
      assert.deepEqual(validateMission(m), [], `${t.id} seed ${s}`);
    }
  }
});

test('every template uses a known category', () => {
  for (const t of TEMPLATES) assert.ok(CATEGORIES.includes(t.category), t.id);
});

test('same seed gives the same mission', () => {
  const a = generateMission({ seed: 42 }).mission;
  const b = generateMission({ seed: 42 }).mission;
  assert.deepEqual(a, b);
});

test('500 generated missions are all valid and varied', () => {
  const titles = new Set(); const templates = new Set();
  for (let s = 0; s < 500; s++) {
    const r = generateMission({ seed: s, ...PLAN });
    assert.ok(r.mission, r.error);
    assert.deepEqual(validateMission(r.mission), []);
    titles.add(r.mission.objective); templates.add(r.mission.templateId);
  }
  assert.equal(templates.size, TEMPLATES.length, 'all templates get used');
  assert.ok(titles.size > 80, `only ${titles.size} distinct objectives`);
});

test('filters are respected', () => {
  for (let s = 0; s < 100; s++) {
    const m = generateMission({ seed: s, category: 'Specimen Requisition', difficulty: 'hard' }).mission;
    assert.equal(m.category, 'Specimen Requisition');
    assert.equal(m.difficulty, 'hard');
  }
});

test('impossible filter returns an error instead of looping', () => {
  const r = generateMission({ seed: 1, category: 'Dead Drop Recovery', difficulty: 'easy' });
  assert.ok(r.error);
});

test('recently used templates are avoided', () => {
  const allButOne = TEMPLATES.slice(1).map((t) => t.id);
  for (let s = 0; s < 30; s++) {
    assert.equal(generateMission({ seed: s, ...PLAN, recentTemplateIds: allButOne }).mission.templateId, TEMPLATES[0].id);
  }
});

test('zero weights are never chosen and all-zero is a clean error', () => {
  const zero = TEMPLATES.map((t) => ({ ...t, weight: 0 }));
  assert.ok(generateMission({ seed: 3, templates: zero }).error);
});

test('chains reference real templates and build each step', () => {
  for (const c of CHAINS) {
    c.steps.forEach((_, i) => {
      const m = chainStepMission(c.id, i, 7);
      assert.ok(m, `${c.id} step ${i}`);
      assert.deepEqual(validateMission(m), []);
      assert.equal(m.chain.step, i);
    });
    assert.equal(chainStepMission(c.id, c.steps.length), null);
  }
});

test('no Warhammer terms in content', () => {
  const text = JSON.stringify(TEMPLATES).toLowerCase();
  for (const w of ['warhammer', 'nurgle', 'death guard', 'night lords', '40k']) assert.ok(!text.includes(w), w);
});

test('every template that depends on the field has a fallback', () => {
  for (const t of TEMPLATES) {
    for (const n of t.needs ?? []) assert.ok(NEEDS[n], `${t.id}: unknown need ${n}`);
    if (t.needs?.length && !t.vital) assert.ok(t.fallback && t.fallback.trim(), `${t.id} needs a fallback`);
  }
});

test('a dependent mission without a fallback is rejected', () => {
  const m = buildFromTemplate(TEMPLATES.find((t) => t.needs?.length && !t.vital), { seed: 1 });
  assert.deepEqual(validateMission(m), []);
  delete m.fallback;
  assert.ok(validateMission(m).some((p) => p.includes('fallback')));
});

test('self-contained filter never picks a dependent template', () => {
  for (let s = 0; s < 200; s++) {
    const m = generateMission({ seed: s, selfContained: true }).mission;
    assert.ok(!m.needs, m.templateId);
  }
});

test('every template has a reward sheet', () => {
  for (const t of TEMPLATES) {
    assert.ok(['minor', 'useful', 'major', 'critical'].includes(t.tier), `${t.id} tier`);
    for (const k of ['risk', 'value', 'initiative']) assert.ok([0, 1, 2].includes(t.score?.[k]), `${t.id} ${k}`);
  }
});

test('every mission hands over something physical (no write/draw missions)', () => {
  for (const t of TEMPLATES) {
    const text = `${t.objective} ${t.deliverable} ${t.fallback ?? ''}`.toLowerCase();
    assert.ok(!/\b(write|draw|sketch|design|describe)\b/.test(text), `${t.id} asks for made-up work`);
    assert.ok(/caps|item|token|sample|slip|photo|rubbing|supply/.test(t.deliverable.toLowerCase()), `${t.id} deliverable is not tangible`);
  }
});

test('difficulty scaling covers every difficulty a template offers', () => {
  for (const t of TEMPLATES) {
    if (!t.scale) continue;
    for (const d of t.difficulties) assert.ok(t.scale[d], `${t.id} has no scale for ${d}`);
  }
  const levy = TEMPLATES.find((t) => t.id === 'cap-levy');
  assert.match(buildFromTemplate(levy, { seed: 1, difficulty: 'easy' }).deliverable, /^5 /);
  assert.match(buildFromTemplate(levy, { seed: 1, difficulty: 'hard' }).deliverable, /^15 /);
});

test('no repeats: every core comes up exactly once, then a clear message', () => {
  for (const options of [{}, PLAN]) {
    const used = new Set();
    const { total } = countCores({ ...options });
    for (let i = 0; i < total; i++) {
      const { mission, error } = generateMission({ ...options, seed: i, used });
      assert.ok(mission, `${i}/${total} ${error}`);
      const key = coreKeyOf(mission);
      assert.ok(!used.has(key), `repeat ${key}`);
      used.add(key);
    }
    assert.equal(countCores({ ...options, used }).left, 0);
    assert.match(generateMission({ ...options, used }).error, /NO NEW CORE/);
    assert.ok(generateMission({ ...options, used, allowRepeats: true }).mission);
  }
});

test('wording and serial numbers do not make a new core', () => {
  const t = TEMPLATES.find((x) => x.id === 'dead-drop');
  const keys = new Set();
  for (let s = 0; s < 60; s++) keys.add(coreKeyOf(buildFromTemplate(t, { seed: s })));
  assert.equal(keys.size, 3); // one per waypoint
});

test('war plan missions only appear once the plan names something', () => {
  for (let s = 0; s < 300; s++) assert.notEqual(generateMission({ seed: s }).mission.category, 'Asset Capture');
  const seen = new Set();
  for (let s = 0; s < 400; s++) {
    const m = generateMission({ seed: s, ...PLAN, category: 'Asset Capture' }).mission;
    seen.add(m.templateId);
    if (m.templateId === 'victory-capture') {
      assert.match(m.objective, /Fusion Core|Bunker Keycard/);
      assert.match(m.objective, /Raiders|Gunners/);
      assert.match(m.objective, /Do not take from: Vault 9/);
      assert.equal(m.fallback, undefined);
      assert.equal(m.goal.list, 'victory');
    }
  }
  assert.equal(seen.size, 5);
});

test('named intel subjects come before built-in ones', () => {
  const used = new Set();
  const t = TEMPLATES.filter((x) => x.id === 'intel-person');
  const first = generateMission({ ...PLAN, templates: t, used }).mission;
  assert.equal(first.intel.subject, 'Dr. Morrow');
  used.add(coreKeyOf(first));
  assert.notEqual(generateMission({ ...PLAN, templates: t, used }).mission.intel.subject, 'Dr. Morrow');
});

test('focus favors matching missions', () => {
  let n = 0;
  for (let s = 0; s < 300; s++) if (generateMission({ seed: s, ...PLAN, focus: 'victory' }).mission.goal?.list === 'victory') n += 1;
  assert.ok(n > 120, `only ${n}`);
});

test('plan is cleaned: limits, duplicates, braces, allies never rivals', () => {
  const p = cleanPlan({ victory: 'A, 2\na, 9\nB{x}, 5000\n,\nC, D, 4', rivals: 'X\nY', allies: 'x', focus: 'nope' });
  assert.deepEqual(p.victory, [{ name: 'A', need: 2 }, { name: 'Bx', need: 999 }, { name: 'C, D', need: 4 }]);
  assert.deepEqual(p.rivals, ['Y']);
  assert.equal(p.focus, 'balanced');
  assert.deepEqual(cleanPlan(p), p);
  assert.deepEqual(cleanPlan(undefined).victory, []);
});

test('plan progress counts approved goal missions only', () => {
  const goal = (name, count, status) => ({ status, snapshot: { goal: { list: 'victory', name, count } } });
  const r = planProgress({ victory: 'Fusion Core, 3' }, [goal('fusion core', 2, 'approved'), goal('Fusion Core', 1, 'failed'), goal('Fusion Core', 1, 'assigned')]);
  assert.deepEqual(r, [{ list: 'victory', name: 'Fusion Core', need: 3, have: 2 }]);
});

test('codex entries feed missions, with picture references', () => {
  const seen = { refs: new Set(), sponsor: 0 };
  for (let s = 0; s < 1500; s++) {
    const m = generateMission({ seed: s, ...PLAN }).mission;
    const text = JSON.stringify(m);
    assert.ok(!/HIDDEN MAN|UNREVIEWED/.test(text), text);
    assert.notEqual(m.intel?.subject, 'COLONEL TEST', 'never spy on our own');
    assert.notEqual(m.generation.slots.faction, 'VAULT 9', 'allies are not intel targets');
    if (m.sponsor) { seen.sponsor += 1; assert.match(m.objective, /Requested by COLONEL TEST\./); assert.ok(m.refs.includes('c6')); }
    for (const id of m.refs ?? []) seen.refs.add(id);
    if (m.generation.slots.victoryItem === 'Fusion Core') assert.ok(m.refs.includes('c9'));
    if (m.generation.slots.rival === 'Gunners') assert.ok(m.refs.includes('c4'));
  }
  assert.ok(seen.sponsor > 300 && seen.sponsor < 900);
  for (const id of ['c1', 'c2', 'c3', 'c4', 'c6', 'c9']) assert.ok(seen.refs.has(id), id);
  assert.ok(!seen.refs.has('c5'));
});

test('order of preference: war plan, then codex, then built-in', () => {
  const t = TEMPLATES.filter((x) => x.id === 'intel-person');
  const used = new Set(); const got = [];
  for (let i = 0; i < 3; i++) { const m = generateMission({ ...PLAN, templates: t, used }).mission; used.add(coreKeyOf(m)); got.push(m); }
  assert.deepEqual(got.slice(0, 2).map((m) => m.intel.subject), ['Dr. Morrow', 'TRADER JOAN']);
  assert.equal(got[1].intel.codexId, 'c1');
  assert.ok(POOLS.person.includes(got[2].intel.subject));
});

test('no codex: no sponsor, no references, no codex-only missions', () => {
  for (let s = 0; s < 200; s++) {
    const m = generateMission({ seed: s }).mission;
    assert.equal(m.sponsor, undefined);
    assert.equal(m.refs, undefined);
    assert.ok(!['courier', 'site-drop', 'item-recovery'].includes(m.templateId));
  }
});
