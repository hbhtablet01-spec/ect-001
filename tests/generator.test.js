import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMission, buildFromTemplate, validateMission, chainStepMission, CHAINS } from '../src/generator.js';
import { TEMPLATES, CATEGORIES, NEEDS } from '../src/content.js';

test('every template builds a valid mission', () => {
  for (const t of TEMPLATES) {
    for (let s = 1; s <= 20; s++) {
      const m = buildFromTemplate(t, { seed: s });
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
    const r = generateMission({ seed: s });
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
    assert.equal(generateMission({ seed: s, recentTemplateIds: allButOne }).mission.templateId, TEMPLATES[0].id);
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
    if (t.needs?.length) assert.ok(t.fallback && t.fallback.trim(), `${t.id} needs a fallback`);
  }
});

test('a dependent mission without a fallback is rejected', () => {
  const m = buildFromTemplate(TEMPLATES.find((t) => t.needs?.length), { seed: 1 });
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
    assert.ok(/caps|item|token|sample|supplies|chems|scrap|components/.test(t.deliverable.toLowerCase()), `${t.id} deliverable is not tangible`);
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
