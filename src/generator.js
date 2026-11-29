// Procedural mission generator. No AI: it picks a template by weight,
// fills its {slots} from word lists, and checks the result.
import { createRng, makeSeed } from './rng.js';
import { TEMPLATES, POOLS, CHAINS, DIFFICULTIES } from './content.js';

export const GENERATOR_VERSION = 1;
const MAX_ATTEMPTS = 25;

function fill(text, slots, rng, chosen) {
  return text.replace(/\{(\w+)\}/g, (m, key) => {
    if (chosen[key] !== undefined) return chosen[key];
    const pool = slots?.[key] ?? POOLS[key];
    if (!pool) return m; // left unresolved; validation will catch it
    chosen[key] = rng.pick(pool);
    return chosen[key];
  });
}

export function validateMission(m) {
  const problems = [];
  for (const field of ['title', 'objective', 'deliverable', 'benefit']) {
    if (!m[field] || !String(m[field]).trim()) problems.push(`missing ${field}`);
  }
  const all = [m.title, m.objective, m.deliverable, m.benefit, m.fallback, m.prep, ...(m.verification || [])].join(' ');
  if (/\{\w+\}/.test(all)) problems.push('unfilled placeholder');
  if (!DIFFICULTIES.includes(m.difficulty)) problems.push('bad difficulty');
  if (!(m.minutes > 0)) problems.push('bad duration');
  if (!m.verification || m.verification.length === 0) problems.push('no verification checklist');
  // Always finishable: anything that depends on the field needs a fallback.
  if (m.needs?.length && !String(m.fallback || '').trim()) problems.push('depends on the field but has no fallback');
  return problems;
}

/**
 * Build one mission from a specific template.
 */
export function buildFromTemplate(template, { seed, difficulty } = {}) {
  const s = seed ?? makeSeed();
  const rng = createRng(s);
  const diff = difficulty && template.difficulties.includes(difficulty)
    ? difficulty : rng.pick(template.difficulties);
  // Quantities that grow with difficulty (e.g. 5 / 10 / 15 caps) are fixed first.
  const chosen = { ...(template.scale?.[diff] ?? {}) };
  const [lo, hi] = template.minutes;
  const minutes = Math.round(rng.int(lo, hi) / 5) * 5 || lo;
  const mission = {
    templateId: template.id,
    category: template.category,
    difficulty: diff,
    minutes,
    title: fill(template.title, template.slots, rng, chosen),
    objective: fill(template.objective, template.slots, rng, chosen),
    deliverable: fill(template.deliverable, template.slots, rng, chosen),
    verification: template.verification.map((v) => fill(v, template.slots, rng, chosen)),
    benefit: fill(template.benefit, template.slots, rng, chosen),
    ...(template.needs?.length ? { needs: [...template.needs] } : {}),
    ...(template.fallback ? { fallback: fill(template.fallback, template.slots, rng, chosen) } : {}),
    ...(template.prep ? { prep: fill(template.prep, template.slots, rng, chosen) } : {}),
    ...(template.score ? { score: { ...template.score }, tier: template.tier } : {}),
    ...(template.issued ? { issued: true } : {}),
    ...(template.single ? { single: true } : {}),
    generation: { seed: s, generatorVersion: GENERATOR_VERSION, slots: chosen },
  };
  return mission;
}

/**
 * Generate a mission proposal.
 * options: { seed, category, difficulty, maxMinutes, selfContained, recentTemplateIds, templates }
 * bountyOnly: only templates that can be open bounties (nothing issued at assignment).
 * selfContained: only templates that never depend on the field (no `needs`).
 * Returns { mission } or { error } — never loops forever.
 */
export function generateMission(options = {}) {
  const templates = options.templates ?? TEMPLATES;
  const recent = new Set(options.recentTemplateIds ?? []);
  const baseSeed = options.seed ?? makeSeed();
  const rng = createRng(baseSeed);

  let candidates = templates.filter((t) => (t.weight ?? 1) > 0);
  if (options.category) candidates = candidates.filter((t) => t.category === options.category);
  if (options.difficulty) candidates = candidates.filter((t) => t.difficulties.includes(options.difficulty));
  if (options.maxMinutes) candidates = candidates.filter((t) => t.minutes[0] <= options.maxMinutes);
  if (options.bountyOnly) candidates = candidates.filter((t) => !t.issued);
  if (options.selfContained) candidates = candidates.filter((t) => !t.needs?.length);

  if (candidates.length === 0) {
    return { error: 'NO MATCHING DIRECTIVES. Loosen the category, difficulty or time filter.' };
  }

  // Prefer templates not used recently; fall back to all if every one was recent.
  const fresh = candidates.filter((t) => !recent.has(t.id));
  const pool = fresh.length > 0 ? fresh : candidates;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const template = rng.weighted(pool);
    if (!template) break;
    const seed = Math.floor(rng.next() * 0xffffffff) >>> 0;
    const mission = buildFromTemplate(template, { seed, difficulty: options.difficulty });
    if (options.maxMinutes && mission.minutes > options.maxMinutes) mission.minutes = options.maxMinutes;
    const problems = validateMission(mission);
    if (problems.length === 0) return { mission };
  }
  return { error: 'GENERATOR COULD NOT BUILD A VALID DIRECTIVE. Check the content library.' };
}

/**
 * Versions dev-9 and dev-10 dropped a generated mission's backup task, prep
 * line and reward sheet when it was published. They can be rebuilt exactly,
 * because the words the generator picked were saved with the mission.
 * Returns the missing fields, or null if there is nothing to repair.
 */
export function missingMissionFields(m) {
  if (!m?.templateId || m.tier || !m.generation?.slots) return null;
  const t = TEMPLATES.find((x) => x.id === m.templateId);
  if (!t) return null;
  const put = (text) => text.replace(/\{(\w+)\}/g, (all, k) => m.generation.slots[k] ?? all);
  const out = { score: { ...t.score }, tier: t.tier };
  if (t.needs?.length) out.needs = [...t.needs];
  if (t.fallback) out.fallback = put(t.fallback);
  if (t.prep) out.prep = put(t.prep);
  if (t.issued) out.issued = true;
  if (t.single) out.single = true;
  return /\{\w+\}/.test(`${out.fallback} ${out.prep}`) ? null : out;
}

export function chainStepMission(chainId, stepIndex, seed) {
  const chain = CHAINS.find((c) => c.id === chainId);
  if (!chain || stepIndex < 0 || stepIndex >= chain.steps.length) return null;
  const template = TEMPLATES.find((t) => t.id === chain.steps[stepIndex]);
  if (!template) return null;
  const m = buildFromTemplate(template, { seed });
  m.title = `${chain.title} — PART ${stepIndex + 1} OF ${chain.steps.length}`;
  m.chain = { id: chainId, step: stepIndex, total: chain.steps.length };
  return m;
}

export { CHAINS };
