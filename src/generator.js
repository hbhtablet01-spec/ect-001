// Procedural mission generator. No AI: it picks a template by weight,
// fills its {slots} from word lists, and checks the result.
import { createRng, makeSeed } from './rng.js';
import { TEMPLATES, POOLS, CHAINS, DIFFICULTIES, SCARCITY, PRIORITY, LEVY, QUESTIONS } from './content.js';
import { departmentById, chainTitle } from './departments.js';

// The terminal's department (pools.dept = [id]; the CDC when none is given).
const deptOf = (pools) => departmentById(pools?.dept?.[0]);

export const GENERATOR_VERSION = 1;
const MAX_ATTEMPTS = 25;

function fill(text, slots, rng, chosen, pools) {
  return text.replace(/\{(\w+)\}/g, (m, key) => {
    if (chosen[key] !== undefined) return chosen[key];
    const pool = slots?.[key] ?? pools[key];
    if (!pool?.length) return m; // left unresolved; validation will catch it
    chosen[key] = rng.pick(pool);
    return chosen[key];
  });
}

// ---------- core missions: what the player actually has to do ----------
const keyFor = (t, diff, slots) => [t.id, t.sized ? slots[t.sized.key] : t.scale ? diff : '', ...(t.core ?? []).map((k) => String(slots[k] ?? '').toLowerCase())].join('|');

/** The core a mission belongs to (wording, names and serial numbers don't count), or null if hand-written. */
export function coreKeyOf(m) {
  const t = TEMPLATES.find((x) => x.id === m?.templateId);
  return t && m.generation?.slots ? keyFor(t, m.difficulty, m.generation.slots) : null;
}

// ---------- quantities: scarcity, need and caps ----------
const factOf = (facts, slot, name) => facts?.get(`${slot}|${String(name ?? '').toLowerCase()}`);
const capsFor = (pools, n, value) => String(Math.max(1, Math.round(n * (value ?? (3 * pools.levy.standard) / LEVY.standard))));
/** Quantity words for a sized template, or null when none are wanted any more. */
function sizing(t, diff, slots, pools, facts) {
  if (!t.sized) return {};
  const f = factOf(facts, t.sized.slot, slots[t.sized.slot]) ?? {};
  const n = Math.min(SCARCITY[f.scarcity ?? 'uncommon'].size[diff], f.max ?? Infinity);
  if (n < 1) return null;
  return { [t.sized.key]: String(n), ...(t.sized.caps ? { capSub: capsFor(pools, n, f.value) } : {}) };
}
// Amounts of caps written in a template grow or shrink with the War Plan's levy.
function scaled(t, diff, pools) {
  const out = { ...(t.scale?.[diff] ?? {}) };
  for (const k of ['capCount', 'capSub']) if (out[k]) out[k] = String(Math.max(1, Math.round((Number(out[k]) * pools.levy[diff]) / LEVY[diff])));
  return out;
}

/** Every core mission a template can make: [{ key, difficulties, fixed, planned, weight }] */
function coresOf(t, pools, { difficulty, planned, facts } = {}) {
  let combos = [{}];
  for (const k of t.core ?? []) combos = combos.flatMap((c) => (t.slots?.[k] ?? pools[k] ?? []).map((v) => ({ ...c, [k]: v })));
  const diffs = t.difficulties.filter((d) => !difficulty || d === difficulty);
  const out = new Map();
  for (const fixed of combos) {
    for (const d of diffs) {
      const size = sizing(t, d, fixed, pools, facts);
      if (!size) continue; // nothing more of this is needed, or none is left
      const key = keyFor(t, d, { ...fixed, ...size });
      const weight = Math.max(...Object.entries(fixed).map(([k, v]) => PRIORITY[factOf(facts, k, v)?.priority ?? 'normal']), Object.keys(fixed).length ? 0 : 1);
      if (!out.has(key)) out.set(key, { key, difficulties: [], fixed: { ...fixed, ...size }, weight, planned: Math.max(0, ...Object.values(fixed).map((v) => planned?.get(v.toLowerCase()) ?? 0)) });
      out.get(key).difficulties.push(d);
    }
  }
  return [...out.values()];
}

// War Plan subjects first, then Codex ones, then the built-in ones.
function preferred(cores) {
  const best = Math.max(...cores.map((c) => c.planned));
  return cores.filter((c) => c.planned === best);
}

// Ties a finished mission to the Codex: pictures for anything it names, an
// Enclave officer as sponsor now and then, and which file new intel belongs to.
function link(mission, { codex = [], sponsors = [], facts }, rng) {
  const t = TEMPLATES.find((x) => x.id === mission.templateId);
  const f = t?.sized ? factOf(facts, t.sized.slot, mission.generation.slots[t.sized.slot]) : null;
  if (f?.scarcity) mission.scarcity = f.scarcity;
  if (f?.scarcity === 'unique') mission.single = true; // one at a time; back on the board if it fails
  if (sponsors.length && rng.next() < 0.4) {
    mission.sponsor = rng.pick(sponsors);
    mission.objective += ` Requested by ${mission.sponsor}.`;
  }
  const idOf = (name) => codex.find((e) => e.name.toLowerCase() === String(name).toLowerCase())?.id;
  const named = [...Object.entries(mission.generation.slots).filter(([k]) => !['alliesNote', 'capNote', 'ending'].includes(k)).map(([, v]) => v), mission.sponsor];
  const refs = [...new Set(named.map(idOf).filter(Boolean))];
  if (refs.length) mission.refs = refs;
  if (mission.intel && idOf(mission.intel.subject)) mission.intel.codexId = idOf(mission.intel.subject);
}

function matching(options) {
  const pools = { ...POOLS, ...options.pools };
  let list = (options.templates ?? TEMPLATES).filter((t) => (t.weight ?? 1) > 0 && (t.requires ?? []).every((k) => pools[k]?.length));
  if (options.category) list = list.filter((t) => t.category === options.category);
  if (options.difficulty) list = list.filter((t) => t.difficulties.includes(options.difficulty));
  if (options.maxMinutes) list = list.filter((t) => t.minutes[0] <= options.maxMinutes);
  if (options.bountyOnly) list = list.filter((t) => !t.issued);
  if (options.selfContained) list = list.filter((t) => !t.needs?.length);
  return { pools, list };
}

/** How many core missions fit these options, and how many are still unused. */
export function countCores(options = {}) {
  const { pools, list } = matching(options);
  const all = list.flatMap((t) => coresOf(t, pools, options));
  return { total: all.length, left: all.filter((c) => !options.used?.has(c.key)).length };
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
  // (War Plan items are vital: there no substitute is acceptable.)
  if (m.needs?.length && !m.vital && !String(m.fallback || '').trim()) problems.push('depends on the field but has no fallback');
  return problems;
}

/**
 * Build one mission from a specific template.
 */
export function buildFromTemplate(template, { seed, difficulty, fixed = {}, pools = POOLS } = {}) {
  const s = seed ?? makeSeed();
  const rng = createRng(s);
  const diff = difficulty && template.difficulties.includes(difficulty)
    ? difficulty : rng.pick(template.difficulties);
  // The department's words ({bureau}...) and quantities that grow with difficulty (e.g. 5 / 10 / 15 caps) are fixed first.
  const chosen = { ...deptOf(pools).words, ...scaled(template, diff, pools), ...fixed };
  if (template.sized && chosen[template.sized.key] === undefined) Object.assign(chosen, sizing(template, diff, chosen, pools));
  const [lo, hi] = template.minutes;
  const minutes = Math.round(rng.int(lo, hi) / 5) * 5 || lo;
  const mission = {
    templateId: template.id,
    category: template.category,
    difficulty: diff,
    minutes,
    title: fill(template.title, template.slots, rng, chosen, pools),
    objective: fill(template.objective, template.slots, rng, chosen, pools),
    deliverable: fill(template.deliverable, template.slots, rng, chosen, pools),
    verification: template.verification.map((v) => fill(v, template.slots, rng, chosen, pools)),
    benefit: fill(template.benefit, template.slots, rng, chosen, pools),
    ...(template.needs?.length ? { needs: [...template.needs] } : {}),
    ...(template.fallback ? { fallback: fill(template.fallback, template.slots, rng, chosen, pools) } : {}),
    ...(template.prep ? { prep: fill(template.prep, template.slots, rng, chosen, pools) } : {}),
    ...(template.score ? { score: { ...template.score }, tier: template.tier } : {}),
    ...(template.vital ? { vital: true } : {}),
    ...(template.issued ? { issued: true } : {}),
    ...(template.single ? { single: true } : {}),
    ...(template.directive ? { directive: template.directive } : {}),
    generation: { seed: s, generatorVersion: GENERATOR_VERSION, slots: chosen },
  };
  if (template.intel) {
    const left = [...QUESTIONS[template.intel.kind]];
    mission.ask = [0, 1].map(() => left.splice(rng.int(0, left.length - 1), 1)[0]);
  }
  if (template.intel) mission.intel = { kind: template.intel.kind, subject: chosen[template.intel.slot], category: template.intel.category };
  if (template.goal) mission.goal = { list: template.goal.list, name: chosen[template.goal.slot], count: Number(chosen.count) };
  return mission;
}

/**
 * Generate a mission proposal.
 * options: { seed, category, difficulty, maxMinutes, selfContained, bountyOnly, recentTemplateIds, templates,
 *   pools, planned, focus (from the War Plan), used (Set of core keys already made), allowRepeats }
 * bountyOnly: only templates that can be open bounties (nothing issued at assignment).
 * selfContained: only templates that never depend on the field (no `needs`).
 * Returns { mission } or { error } — never loops forever.
 */
export function generateMission(options = {}) {
  const recent = new Set(options.recentTemplateIds ?? []);
  const rng = createRng(options.seed ?? makeSeed());
  const { pools, list } = matching(options);
  if (list.length === 0) {
    return { error: 'NO MATCHING DIRECTIVES. Loosen the category, difficulty or time filter.' };
  }
  let candidates = list.map((t) => {
    const cores = coresOf(t, pools, options).filter((c) => options.allowRepeats || !options.used?.has(c.key));
    // A department gets more of its own kind of work (its mix; none when a category was asked for).
    const dept = options.category ? 1 : (pools.deptMix?.[0] ?? deptOf(pools).weights)[t.category] ?? 1;
    return { ...t, weight: (t.weight ?? 1) * dept * (options.focus && t.focus === options.focus ? 6 : 1) * Math.max(0, ...cores.map((c) => c.weight)), template: t, cores };
  }).filter((c) => c.cores.length && c.weight > 0); // a kind set to OFF for the department never comes up
  if (candidates.length === 0) {
    return { error: 'NO NEW CORE MISSIONS LEFT FOR THESE FILTERS. Loosen them, add to the War Plan, or tick ALLOW REPEATS.' };
  }
  // Prefer templates not used recently; fall back to all if every one was recent.
  const fresh = candidates.filter((t) => !recent.has(t.id));
  if (fresh.length) candidates = fresh;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const pick = rng.weighted(candidates);
    if (!pick) break;
    const core = rng.weighted(preferred(pick.cores));
    const seed = Math.floor(rng.next() * 0xffffffff) >>> 0;
    const mission = buildFromTemplate(pick.template, { seed, difficulty: rng.pick(core.difficulties), fixed: core.fixed, pools });
    if (options.maxMinutes && mission.minutes > options.maxMinutes) mission.minutes = options.maxMinutes;
    link(mission, options, rng);
    if (validateMission(mission).length === 0) return { mission };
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

// What a chain part needs before it can be built, in plain words.
const REQUIRE_TEXT = {
  rival: 'A RIVAL FACTION IN THE WAR PLAN', supply: 'A SURVIVAL SUPPLY IN THE WAR PLAN', victoryItem: 'A VICTORY ITEM IN THE WAR PLAN',
  contact: 'A WASTELANDER IN THE CODEX', knownPlace: 'A LOCATION IN THE WAR PLAN OR CODEX', knownItem: 'AN ITEM OF INTEREST IN THE WAR PLAN OR CODEX',
  faction: 'A FACTION (WAR PLAN RIVAL OR CODEX)',
};
const stepIds = (step) => (Array.isArray(step) ? step : [step]);

/** The template and cores a chain part would be built from, or null when none can be. */
function chainStep(chain, stepIndex, all, { planned, facts }, seed) {
  const options = stepIds(chain.steps[stepIndex]).map((id) => TEMPLATES.find((t) => t.id === id))
    .filter((t) => t && (t.requires ?? []).every((k) => all[k]?.length))
    .map((template) => ({ template, cores: coresOf(template, all, { planned, facts }) }))
    .filter((o) => o.cores.length);
  if (!options.length) return null;
  if (options.length === 1) return options[0];
  // Several are possible: the ones about a [CLASSIFIED] directive or War Plan subject first.
  const top = (o) => Math.max(...o.cores.map((c) => c.planned));
  const best = Math.max(...options.map(top));
  const tied = options.filter((o) => top(o) === best);
  return Array.isArray(chain.steps[stepIndex]) && chain.directive ? createRng((seed ^ 0x5bd1e995) >>> 0).pick(tied) : tied[0];
}

/** Why a chain cannot be started now (the first part that can't be built), or null when every part can. */
export function chainBlocked(chainId, options = {}) {
  const chain = CHAINS.find((c) => c.id === chainId);
  if (!chain) return 'UNKNOWN CHAIN';
  const all = { ...POOLS, ...options.pools };
  for (let i = 0; i < chain.steps.length; i++) {
    if (chainStep(chain, i, all, options, 1)) continue;
    const missing = stepIds(chain.steps[i]).flatMap((id) => TEMPLATES.find((t) => t.id === id)?.requires ?? []).filter((k) => !all[k]?.length);
    const words = [...new Set(missing.map((k) => REQUIRE_TEXT[k] ?? 'A [CLASSIFIED] DIRECTIVE IN THE CODEX'))];
    return `PART ${i + 1} NEEDS ${words.join(' OR ') || 'MORE TO WORK WITH'}`;
  }
  return null;
}

/** One part of a chain. Picks a core mission not used yet when there is one. Null when the part can't be built. */
export function chainStepMission(chainId, stepIndex, seed, options = {}) {
  const { pools, used } = options;
  const chain = CHAINS.find((c) => c.id === chainId);
  if (!chain || stepIndex < 0 || stepIndex >= chain.steps.length) return null;
  const s = seed ?? makeSeed();
  const all = { ...POOLS, ...pools };
  const step = chainStep(chain, stepIndex, all, options, s);
  if (!step) return null;
  const { template, cores } = step;
  const unused = cores.filter((c) => !used?.has(c.key));
  const from = unused.length ? unused : cores;
  const rng = createRng(s);
  const core = rng.weighted(preferred(from));
  const m = buildFromTemplate(template, { seed: s, difficulty: rng.pick(core.difficulties), fixed: core.fixed, pools: all });
  link(m, options, rng);
  m.title = `${chainTitle(chain, deptOf(all))} — PART ${stepIndex + 1} OF ${chain.steps.length}`;
  m.chain = { id: chainId, step: stepIndex, total: chain.steps.length };
  return m;
}

/**
 * An order for an exact number of one named item, in the usual wording and at
 * the usual reward. kind: 'stockpile' | 'recovery' | 'capture' (needs a rival).
 */
export function itemOrder({ name, count, kind = 'stockpile', difficulty, seed }, options = {}) {
  const t = TEMPLATES.find((x) => x.id === { stockpile: 'stockpile', recovery: 'victory-recovery', capture: 'victory-capture' }[kind]);
  const s = seed ?? makeSeed();
  const m = buildFromTemplate(t, { seed: s, difficulty, fixed: { [t.goal.slot]: name, count: String(count) }, pools: { ...POOLS, ...options.pools } });
  link(m, options, createRng(s));
  return m;
}

export { CHAINS };
