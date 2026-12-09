import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMission, buildFromTemplate, validateMission, chainStepMission, chainBlocked, countCores, coreKeyOf, CHAINS } from '../src/generator.js';
import { contractorKarma, karmaLevel, missionKarma, cleanKarma, storedKarma, levelScore, earnedKarma } from '../src/karma.js';
import { GRAPHICS_PRESETS, PRESET_ORDER, presetOf, presetPrefs, recommendPreset } from '../src/graphics.js';
import { TEMPLATES, CATEGORIES, NEEDS, POOLS } from '../src/content.js';
import { cleanPlan, planFromForm, planOptions, planProgress } from '../src/warplan.js';
import { scoreMission } from '../src/economy.js';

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
      const m = buildFromTemplate(t, { seed: s, pools: t.directive ? { ...PLAN_POOLS, [t.requires[0]]: ['THE TARGET'] } : PLAN_POOLS });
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
  assert.equal(templates.size, TEMPLATES.filter((t) => !t.directive).length, 'all templates get used (directives need a Codex order)');
  assert.ok(titles.size > 80, `only ${titles.size} distinct objectives`);
});

test('filters are respected', () => {
  for (let s = 0; s < 100; s++) {
    const m = generateMission({ seed: s, category: 'Bring Items', difficulty: 'hard' }).mission;
    assert.equal(m.category, 'Bring Items');
    assert.equal(m.difficulty, 'hard');
  }
});

test('impossible filter returns an error instead of looping', () => {
  const r = generateMission({ seed: 1, category: 'Recover a Hidden Item', difficulty: 'easy' });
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

// A War Plan and Codex with something for every directive.
const FULL = planOptions({ victory: 'Fusion Core', supplies: 'Rad-Away, 10', rivals: 'Raiders' }, POOLS, [
  { id: 'd1', name: 'TRADER JOAN', category: 'WASTELANDERS', directive: 'ASSIST' },
  { id: 'd2', name: 'SCAR', category: 'WASTELANDERS', directive: 'ATTACK' },
  { id: 'd3', name: 'LOST KID', category: 'WASTELANDERS', directive: 'RESCUE' },
  { id: 'd4', name: 'GUNNERS', category: 'FACTIONS', directive: 'ASSIST' },
  { id: 'd5', name: 'SLAVERS', category: 'FACTIONS', directive: 'ATTACK' },
  { id: 'd6', name: 'TRADERS', category: 'FACTIONS', directive: 'SABOTAGE' },
  { id: 'd7', name: 'OLD MILL', category: 'LOCATIONS', directive: 'DEFEND' },
  { id: 'd8', name: 'THE PIT', category: 'LOCATIONS', directive: 'ATTACK' },
  { id: 'd9', name: 'KILO', category: 'LOCATIONS', directive: 'COMMANDEER' },
  { id: 'd10', name: 'PULSE COIL', category: 'ITEMS & TECHNOLOGY', directive: 'RETRIEVE' },
  { id: 'd11', name: 'RED BOX', category: 'ITEMS & TECHNOLOGY', directive: 'DESTROY' },
  { id: 'd12', name: 'BLUE KEY', category: 'ITEMS & TECHNOLOGY', directive: 'HIDE' },
  { id: 'd13', name: 'GRAY COUGH', category: 'CREATURES & CONTAGIONS', directive: 'SECURE' },
  { id: 'd14', name: 'MIRE RATS', category: 'CREATURES & CONTAGIONS', directive: 'DESTROY' },
  { id: 'd15', name: 'THE FALL', category: 'HISTORY & LORE', directive: 'MISINFORM' },
  { id: 'd16', name: 'NOT ME', category: 'HISTORY & LORE', directive: 'ATTACK' }, // not a directive for lore: ignored
]);

test('chains reference real templates and build each step', () => {
  for (const c of CHAINS) {
    assert.equal(chainBlocked(c.id, FULL), null, c.id);
    c.steps.forEach((_, i) => {
      const m = chainStepMission(c.id, i, 7, FULL);
      assert.ok(m, `${c.id} step ${i}`);
      assert.deepEqual(validateMission(m), []);
      assert.equal(m.chain.step, i);
    });
    assert.equal(chainStepMission(c.id, c.steps.length), null);
  }
});

test('chains that need the War Plan or Codex say so, and build nothing without them', () => {
  const bare = planOptions({}, POOLS, []);
  for (const id of ['health-levy', 'cold-chain', 'field-hospital', 'bureau-archive', 'outbreak-response', 'procurement-order']) assert.equal(chainBlocked(id, bare), null, id);
  assert.match(chainBlocked('supply-war', bare), /PART 1 NEEDS A RIVAL FACTION/);
  assert.match(chainBlocked('the-informant', bare), /PART 3 NEEDS AN ITEM OF INTEREST/);
  assert.match(chainBlocked('standing-orders', bare), /PART 2 NEEDS A \[CLASSIFIED\] DIRECTIVE/);
  assert.equal(chainStepMission('supply-war', 0, 3, bare), null);
  // An alternative part: the War Plan supply when there is one, otherwise a salvage drive.
  assert.equal(chainStepMission('procurement-order', 2, 3, bare).templateId, 'salvage-drive');
  assert.equal(chainStepMission('procurement-order', 2, 3, FULL).templateId, 'stockpile');
});

test('directives: each Codex order makes its own missions, aimed at that entry', () => {
  const want = { 'aid-parcel': 'TRADER JOAN', 'hostile-notice': 'SCAR', extraction: 'LOST KID', 'goodwill-shipment': 'GUNNERS', 'punitive-raid': 'SLAVERS', 'quarantine-notice': 'TRADERS', 'garrison-supply': 'OLD MILL', 'strike-order': 'THE PIT', 'claim-stake': 'KILO', 'priority-retrieval': 'PULSE COIL', 'disposal-order': 'RED BOX', 'concealment-order': 'BLUE KEY', 'containment-order': 'GRAY COUGH', 'burn-order': 'MIRE RATS', 'whisper-campaign': 'THE FALL' };
  const directive = TEMPLATES.filter((t) => t.directive);
  assert.deepEqual(directive.map((t) => t.id).sort(), Object.keys(want).sort());
  for (const t of directive) {
    for (const difficulty of t.difficulties) {
      const m = generateMission({ ...FULL, seed: 5, templates: [t], difficulty }).mission;
      assert.ok(m, t.id);
      assert.deepEqual(validateMission(m), [], t.id);
      assert.ok(m.objective.includes(want[t.id]), t.id);
      assert.equal(m.directive, t.directive);
    }
    assert.ok(generateMission({ seed: 5, templates: [t] }).error, `${t.id} needs its directive`);
  }
  assert.ok(!FULL.pools.attackLore);
  // Intel prefers directive targets over everything else.
  for (let s = 0; s < 20; s++) assert.ok(['OLD MILL', 'THE PIT', 'KILO'].includes(generateMission({ ...FULL, seed: s, templates: TEMPLATES.filter((t) => t.id === 'intel-place') }).mission.intel.subject));
  assert.equal(FULL.planned.get('kilo'), 3);
});

test('karma: missions carry it, contractors add it up, five levels', () => {
  assert.equal(missionKarma({ templateId: 'rival-raid' }), -2);
  assert.equal(missionKarma({ templateId: 'rival-raid', karma: 1 }), 1);
  assert.equal(missionKarma({ templateId: 'courier' }), 0);
  assert.equal(missionKarma({}), 0);
  assert.equal(missionKarma(generateMission({ ...FULL, seed: 1, templates: TEMPLATES.filter((t) => t.id === 'aid-parcel') }).mission), 2);
  assert.deepEqual([-9, -8, -7, -3, -2, 2, 3, 7, 8].map((n) => karmaLevel(n).id), ['very-evil', 'very-evil', 'evil', 'evil', 'neutral', 'neutral', 'good', 'good', 'very-good']);
  const as = [
    { status: 'approved', contractorId: 'A', snapshot: { karma: 2 } },
    { status: 'approved', contractorId: 'A', snapshot: { templateId: 'exchange' } },
    { status: 'approved', contractorId: 'B', completedBy: 'A', snapshot: { karma: 2 } }, // taken from B: 2 - 1
    { status: 'assigned', contractorId: 'A', snapshot: { karma: 2 } },
    { status: 'failed', contractorId: 'A', snapshot: { karma: -2 } },
  ];
  assert.equal(contractorKarma('A', as).score, 4);
  assert.equal(contractorKarma('A', as).level.title, 'GOOD NEIGHBOR');
  assert.equal(contractorKarma('B', as).score, 0);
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
    assert.ok(/caps|item|currency|photo|note|supply/.test(t.deliverable.toLowerCase()), `${t.id} deliverable is not tangible`);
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
  assert.equal(keys.size, 5); // one per waypoint
});

test('war plan missions only appear once the plan names something', () => {
  for (let s = 0; s < 300; s++) assert.notEqual(generateMission({ seed: s }).mission.category, 'Capture Wanted Items');
  const seen = new Set();
  for (let s = 0; s < 400; s++) {
    const m = generateMission({ seed: s, ...PLAN, category: 'Capture Wanted Items' }).mission;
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

test('wording: no rules, staff, printer or sealed props, and no department named outright', () => {
  const text = JSON.stringify([TEMPLATES, CHAINS.map((c) => c.title)]).replace(/\{\w+\}/g, ''); // {bureau} is filled from the department
  assert.doesNotMatch(text, /CDC/);
  for (const w of [/bureau(?!-archive)/i, /\brules?\b/i, /\bevent\b(?! )/i, /event caps|event item/i, /\bslips?\b/i, /rubbing/i, /sealed/i, /token/i, /\bsample\b/i, /(?<!gameplay )(?<!play)\bgame items?\b/i]) assert.doesNotMatch(text, w);
});

const asCount = (m) => Number(m.generation.slots.count);
const planWith = (victory, extra = {}, state = {}) => planOptions({ victory, ...extra }, POOLS, [], state);
const recovery = TEMPLATES.filter((x) => x.id === 'victory-recovery');

test('scarcity sets the quantity for each difficulty', () => {
  const want = { common: [2, 4, 6], uncommon: [1, 2, 3], rare: [1, 1, 2], unique: [1, 1, 1] };
  for (const [scarcity, sizes] of Object.entries(want)) {
    const opts = planWith([{ name: 'Rod', need: 50, scarcity }]);
    ['easy', 'standard', 'hard'].forEach((difficulty, i) => {
      const m = generateMission({ ...opts, templates: recovery, difficulty, seed: i }).mission;
      assert.equal(asCount(m), sizes[i], `${scarcity} ${difficulty}`);
      assert.equal(m.goal.count, sizes[i]);
      assert.equal(!!m.single, scarcity === 'unique');
    });
  }
});

test('never asks for more than is needed or exists; met goals stop', () => {
  const most = (o) => Math.max(...Array.from({ length: 40 }, (_, s) => asCount(generateMission({ ...o, templates: recovery, seed: s }).mission)));
  assert.equal(most(planWith([{ name: 'Rod', need: 5, scarcity: 'common' }])), 5);
  assert.equal(most(planWith([{ name: 'Rod', need: 5, scarcity: 'common' }], {}, { 'victory|rod': { delivered: 2, onOrder: 1 } })), 2);
  assert.equal(most(planWith([{ name: 'Rod', need: 9, scarcity: 'common', exists: 3 }])), 3);
  assert.equal(most(planWith([{ name: 'Rod', need: 2, per: 'person', scarcity: 'common' }], { headcount: 2 })), 4);
  for (const [need, extra, st] of [[5, {}, { delivered: 5, onOrder: 0 }], [5, {}, { delivered: 2, onOrder: 3 }], [3, { scarcity: 'unique' }, { delivered: 0, onOrder: 1 }], [9, { exists: 3 }, { delivered: 3, onOrder: 0 }]]) {
    assert.ok(generateMission({ ...planWith([{ name: 'Rod', need, ...extra }], {}, { 'victory|rod': st }), templates: recovery }).error);
  }
});

test('same quantity at two difficulties is one core mission', () => {
  assert.equal(countCores({ ...planWith([{ name: 'Rod', need: 50, scarcity: 'rare' }]), templates: recovery }).total, 2);
  assert.equal(countCores({ ...planWith([{ name: 'Rod', need: 50, scarcity: 'common' }]), templates: recovery }).total, 3);
});

test('priority sets how often something comes up', () => {
  const opts = planWith([{ name: 'A', need: 9, priority: 'critical' }, { name: 'B', need: 9, priority: 'low' }]);
  let a = 0;
  for (let s = 0; s < 400; s++) if (generateMission({ ...opts, templates: recovery, seed: s }).mission.goal.name === 'A') a += 1;
  assert.ok(a > 310 && a < 390, `${a} of 400`); // 8 to 1
  const places = planOptions({ places: [{ name: 'Mill', priority: 'critical' }, { name: 'Shed', priority: 'low' }] }, POOLS);
  let mill = 0;
  for (let s = 0; s < 400; s++) if (generateMission({ ...places, templates: TEMPLATES.filter((x) => x.id === 'intel-place'), seed: s }).mission.intel.subject === 'Mill') mill += 1;
  assert.ok(mill > 310, `${mill} of 400`);
});

test('rarer items pay more', () => {
  const pay = (scarcity) => scoreMission(generateMission({ ...planWith([{ name: 'Rod', need: 50, scarcity }]), templates: recovery, difficulty: 'standard', seed: 1 }).mission);
  const [u, r, q] = ['uncommon', 'rare', 'unique'].map(pay);
  assert.deepEqual([r.merit - u.merit, r.credits - u.credits, q.merit - u.merit, q.credits - u.credits], [1, 1, 2, 2]);
});

test('caps follow the levy, item worth, and list the currency', () => {
  const opts = planOptions({ levyEasy: 10, levyStandard: 20, levyHard: 40, caps: [{ name: 'Blue cap', value: 1 }, { name: 'Gold cap', value: 5 }], itemKinds: [{ name: 'vials', value: 7, scarcity: 'common' }] }, POOLS);
  const make = (id, difficulty) => generateMission({ ...opts, templates: TEMPLATES.filter((x) => x.id === id), difficulty }).mission;
  assert.match(make('cap-levy', 'hard').deliverable, /^40 /);
  assert.match(make('cap-levy', 'easy').objective, /Accepted: Blue cap \(worth 1\), Gold cap \(worth 5\)\./);
  assert.match(make('salvage-drive', 'standard').fallback, /Pay 14 caps/); // 7, doubled
  const s = make('specimen-requisition', 'standard');
  assert.match(s.deliverable, /^4 vials/);
  assert.match(s.fallback, /Pay 28 caps/);
});

test('the ending has this year\'s name everywhere', () => {
  const opts = planOptions({ ending: 'the Great Flood', supplies: [{ name: 'Water', need: 9 }] }, POOLS);
  for (let s = 0; s < 300; s++) assert.doesNotMatch(JSON.stringify(generateMission({ ...opts, seed: s }).mission), /the final event|the end\b/);
  assert.match(generateMission({ ...opts, templates: TEMPLATES.filter((x) => x.id === 'stockpile') }).mission.objective, /for the Great Flood/);
});

test('intel missions carry two different follow-up questions', () => {
  for (let s = 0; s < 200; s++) {
    const m = generateMission({ seed: s, category: 'Gather Intel' }).mission;
    assert.equal(new Set(m.ask).size, 2);
  }
});

test('war plan form rows become a plan; older plans still load', () => {
  const p = planFromForm({ focus: 'intel', ending: ' the  Flood ', 'row:victory:0:name': 'Rod', 'row:victory:0:need': '2', 'row:victory:0:per': 'person', 'row:victory:0:scarcity': 'rare', 'row:victory:0:priority': 'high', 'row:victory:0:exists': '10', 'row:victory:4:name': 'Key', 'row:victory:4:need': '', 'row:victory:4:scarcity': 'uncommon', 'row:victory:4:priority': 'normal', 'row:victory:9:name': '', 'row:caps:0:name': 'Blue', 'row:caps:0:value': '', 'row:places:1:name': 'Mill', 'row:places:1:priority': 'bogus', levyEasy: '', headcount: '3' });
  assert.deepEqual(p.victory, [{ name: 'Rod', need: 2, per: 'person', scarcity: 'rare', priority: 'high', exists: 10 }, { name: 'Key', need: 1 }]);
  assert.deepEqual([p.caps, p.places, p.levyEasy, p.levyHard, p.headcount, p.ending], [[{ name: 'Blue' }], [{ name: 'Mill' }], 5, 15, 3, 'the Flood']);
  assert.deepEqual(cleanPlan(p), p);
  const old = cleanPlan({ victory: [{ name: 'Rod', need: 2, per: 'group' }], places: ['Mill', 'Shed'], itemKinds: ['vials'], headcount: 1, groups: 2 });
  assert.deepEqual([old.victory, old.places, old.itemKinds], [[{ name: 'Rod', need: 2, per: 'group' }], [{ name: 'Mill' }, { name: 'Shed' }], [{ name: 'vials' }]]);
});

test('karma settings: levels, points per mission and theft can be changed; bad input is fixed', () => {
  const k = cleanKarma({ levels: [{ title: ' villain <b>', max: -10 }, { max: -20 }, { max: '' }, { max: 5 }, { max: 3 }], values: { 'rival-raid': -5, courier: '9', exchange: 1, nope: 3 }, theft: 3 });
  assert.equal(k.levels[0].title, 'VILLAIN B');
  assert.deepEqual(k.levels.map((l) => l.max), [-10, -9, 2, 5, Infinity]); // each starts above the last
  assert.deepEqual(k.values, { 'rival-raid': -5, courier: 5 }); // exchange is its default (+1): not stored
  assert.equal(k.theft, 3);
  assert.deepEqual(cleanKarma(JSON.parse(JSON.stringify(storedKarma(k)))), k);
  assert.equal(missionKarma({ templateId: 'rival-raid' }, k), -5);
  assert.equal(missionKarma({ templateId: 'rival-raid', karma: 1 }, k), 1); // set by hand on the mission
  assert.equal(earnedKarma({ contractorId: 'B', completedBy: 'A', snapshot: { templateId: 'courier' } }, k), 2);
  assert.deepEqual(['very-evil', 'evil', 'neutral', 'good', 'very-good'].map((id) => levelScore(id)), [-8, -5, 0, 5, 8]);
  assert.equal(karmaLevel(levelScore('good', k), k).id, 'good');
  const as = [{ status: 'approved', contractorId: 'A', snapshot: { karma: 2 } }];
  const r = contractorKarma('A', as, { adjust: -9 });
  assert.deepEqual([r.earned, r.adjust, r.score, r.level.id], [2, -9, -7, 'evil']);
});

test('graphics presets: one matches the factory look, each is recognised, and the test recommends the best smooth one', () => {
  assert.equal(presetOf({ scan: 'light', glow: 'light', roll: 'on', curve: 'on', damage: 'off', dust: 'off', distortion: 0, wave: 35 }), 'high');
  for (const id of PRESET_ORDER) assert.equal(presetOf(GRAPHICS_PRESETS[id]), id);
  assert.equal(presetOf({ ...GRAPHICS_PRESETS.low, curve: 'on' }), 'custom');
  assert.deepEqual(Object.keys(presetPrefs('low')).sort(), ['curve', 'damage', 'distortion', 'dust', 'glow', 'roll', 'scanlines', 'wave']);
  const g = (low, medium, high, ultra) => ({ low, medium, high, ultra });
  const f = (fps, slowPct = 0) => ({ fps, slowPct });
  assert.equal(recommendPreset(g(f(60), f(60), f(58, 4), f(31, 40))), 'high');
  assert.equal(recommendPreset(g(f(60), f(59), f(60), f(60))), 'ultra');
  assert.equal(recommendPreset(g(f(55), f(44, 30), f(35), f(20))), 'low'); // only LOW is smooth
  assert.equal(recommendPreset(g(f(45, 20), f(42, 25), f(30), f(20))), 'medium'); // none smooth: the highest at 40+
  assert.equal(recommendPreset(g(f(25), f(20), f(15), f(10))), 'low');
  assert.equal(recommendPreset(g(f(31, 74), f(30.9, 75), f(31, 73), f(30.8, 76))), 'ultra'); // a 30 Hz screen: all as smooth as it gets
  assert.equal(recommendPreset(g(f(60), { paused: true }, f(60), f(60))), null);
  assert.equal(recommendPreset({}), null);
});

test('departments: read from the ROLE; words, lists, weights and chain names follow it', async () => {
  const { departmentFor, departmentPools, chainTitle, DEPARTMENTS } = await import('../src/departments.js');
  assert.equal(departmentFor('Field Commander, CDC').id, 'cdc');
  assert.equal(departmentFor('Field Commander').id, 'military');
  assert.equal(departmentFor('Intelligence Officer').id, 'intelligence');
  assert.equal(departmentFor('Lead Researcher').id, 'science');
  assert.equal(departmentFor('Quartermaster').id, 'logistics');
  assert.equal(departmentFor('Radio Operator').id, 'communications');
  assert.equal(departmentFor('Director').id, 'enclave');
  assert.equal(departmentFor('').id, 'enclave');
  const levy = TEMPLATES.filter((t) => t.id === 'cap-levy');
  const cdc = generateMission({ templates: levy, seed: 3 }).mission; // no department given: the CDC
  assert.match(cdc.title, /^PUBLIC-HEALTH LEVY /);
  assert.match(cdc.objective, /^The CDC's /);
  const mil = DEPARTMENTS.find((d) => d.id === 'military');
  const m = generateMission({ templates: levy, seed: 3, pools: departmentPools(mil) }).mission;
  assert.match(m.title, /^WAR LEVY /);
  assert.match(m.objective, /^Enclave Command's Operation /);
  assert.deepEqual(validateMission(m), []);
  for (const d of DEPARTMENTS) {
    for (const t of TEMPLATES.filter((x) => !(x.requires ?? []).length)) {
      const r = generateMission({ templates: [t], seed: 5, pools: departmentPools(d) });
      if (r.mission) assert.doesNotMatch(JSON.stringify(r.mission), /\{\w+\}/, `${d.id} ${t.id}`);
    }
  }
  assert.equal(chainTitle(CHAINS.find((c) => c.id === 'health-levy'), mil), 'THE WAR LEVY');
  assert.equal(chainTitle(CHAINS.find((c) => c.id === 'relay-run'), mil), 'RELAY RUN');
  const intel = DEPARTMENTS.find((d) => d.id === 'intelligence');
  const count = (pools) => Array.from({ length: 300 }, (_, i) => generateMission({ seed: i, pools, allowRepeats: true }).mission?.category).filter((c) => c === 'Gather Intel').length;
  assert.ok(count(departmentPools(intel)) > count({}), 'Intelligence gets more intel missions');
});

test('mission generation settings: departments on or off, and each one\'s mix', async () => {
  const { departmentFor, departmentPools, withGen, mixOf, departmentOn, DEPARTMENTS } = await import('../src/departments.js');
  const cdc = DEPARTMENTS.find((d) => d.id === 'cdc');
  assert.deepEqual(withGen({}), { off: [], mix: {} }); // everything on, every mix original
  let cfg = withGen({}, { dept: 'cdc', cat: 'Gather Intel', mix: 1.5 });
  assert.deepEqual(cfg, { off: [], mix: { cdc: { 'Gather Intel': 1.5 } } });
  assert.equal(mixOf(cdc, 'Gather Intel', cfg), 1.5);
  assert.equal(departmentFor('Medic', cfg).weights['Gather Intel'], 1.5);
  cfg = withGen(cfg, { dept: 'cdc', cat: 'Gather Intel', mix: 1 });
  assert.deepEqual(cfg.mix, {}); // back to the original: not saved
  cfg = withGen(cfg, { dept: 'cdc', on: false });
  assert.equal(departmentOn(cdc, cfg), false);
  assert.equal(departmentFor('Medic, CDC', cfg).id, 'enclave');
  assert.equal(withGen(cfg, { dept: 'enclave', on: false }).off.includes('enclave'), false); // THE ENCLAVE is always on
  // OFF: that kind never comes up when no category is picked, but can still be asked for.
  const noIntel = departmentFor('Intelligence Officer', withGen({}, { dept: 'intelligence', cat: 'Gather Intel', mix: 0 }));
  const cats = Array.from({ length: 120 }, (_, i) => generateMission({ seed: i, pools: departmentPools(noIntel), allowRepeats: true }).mission?.category);
  assert.ok(!cats.includes('Gather Intel'));
  assert.ok(generateMission({ seed: 1, category: 'Gather Intel', pools: departmentPools(noIntel) }).mission);
  // Every kind OFF would leave nothing: then all are normal.
  let all = {};
  for (const c of ['Bring Caps', 'Bring Items', 'Trade Up', 'Deliver a Package', 'Recover a Hidden Item', 'Gather Intel', 'Capture Wanted Items']) all = withGen(all, { dept: 'cdc', cat: c, mix: 0 });
  assert.equal(departmentFor('CDC', all).weights['Trade Up'], 1);
});
