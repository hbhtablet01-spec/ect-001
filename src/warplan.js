// War Plan: this year's circumstances, typed in by the director during the
// event. It feeds the mission generator, so missions chase what actually
// matters this year. Stored with the event settings (LIVE and TRAINING have
// separate plans), included in backups, cleared by START NEW EVENT.

import { SCARCITY, PRIORITY, LEVY, DIRECTIVES } from './content.js';

export const FOCUS = {
  balanced: 'BALANCED', victory: 'VICTORY ITEMS FIRST', supplies: 'SURVIVAL SUPPLIES FIRST', intel: 'INTEL FIRST',
};

// kind: rows = a table, one row per thing (columns listed last); list = one per
// line; text = free text; num = a number (its default is the fifth value)
export const COLUMNS = {
  name: ['text', 'NAME'],
  need: ['num', 'HOW MANY WE NEED'],
  per: ['select', 'COUNTED', { '': 'IN TOTAL', person: 'PER PERSON', group: 'PER GROUP' }],
  scarcity: ['select', 'SCARCITY', Object.fromEntries(Object.entries(SCARCITY).map(([k, v]) => [k, v.label]))],
  priority: ['select', 'PRIORITY', { low: 'LOW', normal: 'NORMAL', high: 'HIGH', critical: 'CRITICAL' }],
  exists: ['num', 'HOW MANY EXIST (BLANK = UNKNOWN)'],
  value: ['num', 'WORTH IN CAPS (BLANK = UNKNOWN)'],
};
export const ROW_DEFAULTS = { need: 1, per: '', scarcity: 'uncommon', priority: 'normal' };
const GOAL_COLUMNS = ['name', 'need', 'per', 'scarcity', 'priority', 'exists'];

export const PLAN_FIELDS = [
  ['condition', 'text', 'HOW DO WE WIN OR SURVIVE THIS YEAR?', 'For your reference. Not shown to players.', 'e.g. Be inside the bunker with a powered beacon by 4 PM Sunday'],
  ['ending', 'text', 'WHAT IS THE ENDING CALLED THIS YEAR?', 'Used in mission wording, e.g. "stockpiling Rad-Away for THE GREAT FLOOD". Blank = the final event.', 'e.g. the Great Flood'],
  ['deadline', 'text', 'DEADLINE', 'For your reference.', 'e.g. Sunday 4:00 PM'],
  ['headcount', 'num', 'HOW MANY OF OUR PEOPLE?', 'Multiplies items counted PER PERSON.', 1],
  ['groups', 'num', 'HOW MANY OF OUR GROUPS?', 'Multiplies items counted PER GROUP.', 1],
  ['victory', 'rows', 'VICTORY ITEMS', 'Creates capture and recovery missions.', 'Fusion Core', GOAL_COLUMNS],
  ['supplies', 'rows', 'SURVIVAL SUPPLIES', 'Creates stockpile missions.', 'Rad-Away', GOAL_COLUMNS],
  ['caps', 'rows', 'CURRENCY IN PLAY', 'Each kind of cap or money and what it is worth. Listed on levy missions.', 'Blue cap', ['name', 'value']],
  ['levyEasy', 'num', 'CAPS ASKED FOR BY AN EASY LEVY', 'Other amounts of caps grow or shrink to match these three.', LEVY.easy],
  ['levyStandard', 'num', 'BY A STANDARD LEVY', '', LEVY.standard],
  ['levyHard', 'num', 'BY A HARD LEVY', '', LEVY.hard],
  ['rivals', 'list', 'RIVAL FACTIONS', 'One per line. Missions may take assets from them or gather intel on them.', 'Raiders'],
  ['allies', 'list', 'ALLIES AND PROTECTED FACTIONS', 'One per line. Missions warn contractors not to take from them.', 'Vault Dwellers'],
  ['people', 'list', 'PERSONS OF INTEREST', 'One per line, character names only. Intel missions target these first.', ''],
  ['places', 'rows', 'LOCATIONS OF INTEREST', 'Intel missions target these first. A higher priority comes up more often.', 'The Old Mill', ['name', 'priority']],
  ['items', 'list', 'ITEMS OF INTEREST', 'One per line. Intel missions target these first.', ''],
  ['concepts', 'list', 'RUMORS AND CONCEPTS OF INTEREST', 'One per line. Intel missions target these first.', ''],
  ['itemKinds', 'rows', 'GAMEPLAY ITEMS IN PLAY THIS YEAR', 'Plural names. Replaces the built-in guesses in item missions. Worth in caps sets what may be paid instead.', 'stimpack vials', ['name', 'value', 'scarcity', 'priority']],
];

const MAX_LINES = 30;
const tidy = (s, n = 60) => String(s ?? '').replace(/[{}|]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const whole = (n, d = 1) => Math.max(1, Math.min(999, Math.round(Number(n)) || d));
const some = (n) => (n === '' || n == null || !(Number(n) > 0) ? undefined : Math.min(9999, Math.round(Number(n)) || 1));

function lines(raw) {
  const seen = new Set();
  return (Array.isArray(raw) ? raw : String(raw ?? '').split('\n'))
    .map((l) => tidy(l)).filter((l) => l && !seen.has(l.toLowerCase()) && seen.add(l.toLowerCase())).slice(0, MAX_LINES);
}
// Rows from the form, from storage, or from older plans ("NAME, 3 per person" lines).
function rows(raw, columns) {
  const seen = new Set();
  return (Array.isArray(raw) ? raw : String(raw ?? '').split('\n')).map((l) => {
    let x = l;
    if (!l || typeof l !== 'object') {
      const m = columns.includes('need') ? String(l ?? '').match(/^(.*?)(?:,\s*(\d+)\s*(?:(?:per|each|a|\/)\s*(person|group)|(each))?\s*)?$/i) : null;
      x = m ? { name: m[1].replace(/,\s*$/, ''), need: m[2] ?? 1, per: m[4] ? 'person' : m[3]?.toLowerCase() } : { name: l };
    }
    const out = { name: tidy(x.name) };
    if (columns.includes('need')) out.need = whole(x.need);
    // Only what differs from the default is stored.
    if (columns.includes('per') && ['person', 'group'].includes(x.per)) out.per = x.per;
    if (columns.includes('scarcity') && SCARCITY[x.scarcity] && x.scarcity !== 'uncommon') out.scarcity = x.scarcity;
    if (columns.includes('priority') && PRIORITY[x.priority] && x.priority !== 'normal') out.priority = x.priority;
    for (const k of ['exists', 'value']) if (columns.includes(k) && some(x[k])) out[k] = some(x[k]);
    return out;
  }).filter((g) => g.name && !seen.has(g.name.toLowerCase()) && seen.add(g.name.toLowerCase())).slice(0, MAX_LINES);
}

/** Cleans a plan from the form or from storage. Always returns every field. */
export function cleanPlan(raw = {}) {
  const out = { focus: FOCUS[raw?.focus] ? raw.focus : 'balanced' };
  for (const [key, kind, , , extra, columns] of PLAN_FIELDS) {
    const v = raw?.[key];
    if (kind === 'num') out[key] = whole(v === '' || v == null ? extra : v, extra);
    else if (kind === 'rows') out[key] = rows(v, columns);
    else if (kind === 'list') out[key] = lines(v);
    else out[key] = key === 'ending' ? tidy(v) : String(v ?? '').trim().slice(0, 500);
  }
  const ally = new Set(out.allies.map((a) => a.toLowerCase()));
  out.rivals = out.rivals.filter((r) => !ally.has(r.toLowerCase()));
  return out;
}

/** The form's "row:victory:0:name" boxes gathered into lists of rows. */
export function planFromForm(fd) {
  const out = {};
  for (const [k, v] of Object.entries(fd)) {
    const m = k.match(/^row:(\w+):(\d+):(\w+)$/);
    if (!m) { out[k] = v; continue; }
    const list = (out[m[1]] ??= []);
    (list[Number(m[2])] ??= {})[m[3]] = v;
  }
  for (const k of Object.keys(out)) if (Array.isArray(out[k])) out[k] = out[k].filter(Boolean);
  return cleanPlan(out);
}

export const planText = (plan, key, kind) => (kind === 'list' ? plan[key].join('\n') : plan[key]);

/**
 * Turns the plan and the Codex into word lists for the generator.
 * Order of preference: War Plan, then Codex, then the built-in subjects.
 * Codex: Wastelanders become intel targets and contacts; Factions, Locations,
 * Items, Creatures and Lore become intel subjects; Enclave Personnel sign the
 * orders ("Requested by"). Entries can opt out (inMissions: false).
 */
export function planOptions(rawPlan, defaults, codex = [], state = {}, { directives = true } = {}) {
  const plan = cleanPlan(rawPlan);
  const usable = codex.filter((e) => e.inMissions !== false && !e.pending);
  const named = (...cats) => usable.filter((e) => cats.includes(e.category)).map((e) => tidy(e.name));
  const mix = (...lists) => {
    const seen = new Set();
    return lists.flat().filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()));
  };
  const places = plan.places.map((p) => p.name);
  const ending = plan.ending || defaults.ending[0];
  const base = (list) => list.map((x) => x.replace(defaults.ending[0], ending));
  const own = new Set(named('ENCLAVE PERSONNEL').map((x) => x.toLowerCase()));
  const ally = new Set(plan.allies.map((x) => x.toLowerCase()));
  const fromCodex = {
    person: named('WASTELANDERS'), place: named('LOCATIONS'), thing: named('ITEMS & TECHNOLOGY'),
    concept: named('HISTORY & LORE', 'CREATURES & CONTAGIONS'),
    faction: named('FACTIONS').filter((x) => !ally.has(x.toLowerCase()) && !/\benclave\b/i.test(x)),
  };
  const pools = {
    victoryItem: plan.victory.map((g) => g.name),
    supply: plan.supplies.map((g) => g.name),
    rival: plan.rivals,
    faction: mix(plan.rivals, fromCodex.faction),
    alliesNote: [plan.allies.length ? ` Do not take from: ${plan.allies.join(', ')}.` : ''],
    person: mix(plan.people, fromCodex.person, base(defaults.person)).filter((x) => !own.has(x.toLowerCase())),
    place: mix(places, fromCodex.place, base(defaults.place)),
    thing: mix(plan.items, fromCodex.thing, base(defaults.thing)),
    concept: mix(plan.concepts, fromCodex.concept, base(defaults.concept)),
    ending: [ending],
    levy: { easy: plan.levyEasy, standard: plan.levyStandard, hard: plan.levyHard },
    capFlat: [String(plan.levyStandard)],
    capNote: [plan.caps.length ? ` Accepted: ${plan.caps.map((c) => (c.value ? `${c.name} (worth ${c.value})` : c.name)).join(', ')}.` : ''],
    // Only real, named things: used by missions that make no sense without one.
    contact: fromCodex.person,
    knownPlace: mix(places, fromCodex.place),
    knownItem: mix(plan.items, fromCodex.thing).filter((x) => !plan.victory.some((g) => g.name.toLowerCase() === x.toLowerCase())),
    ...(plan.itemKinds.length ? { itemType: plan.itemKinds.map((k) => k.name) } : {}),
  };
  // [CLASSIFIED] directives: each target feeds the matching directive missions.
  const targets = [];
  for (const e of directives ? usable : []) { // off: the agenda does not shape missions on this tablet
    const pool = DIRECTIVES[e.category]?.[e.directive];
    if (!pool) continue;
    (pools[pool] ??= []).push(tidy(e.name));
    targets.push(tidy(e.name));
  }
  const planned = new Map();
  for (const x of Object.values(fromCodex).flat()) planned.set(x.toLowerCase(), 1);
  for (const x of [plan.people, places, plan.items, plan.concepts, plan.rivals].flat()) planned.set(x.toLowerCase(), 2);
  for (const x of targets) planned.set(x.toLowerCase(), 3); // directive targets come first
  // What is known about each thing: scarcity, priority, worth, and how many more are wanted.
  const facts = new Map();
  const know = (slot, x, more = {}) => facts.set(`${slot}|${x.name.toLowerCase()}`, { scarcity: x.scarcity, priority: x.priority, value: x.value, ...more });
  for (const [list, slot] of [['victory', 'victoryItem'], ['supplies', 'supply']]) {
    for (const g of plan[list]) {
      const s = state[`${list}|${g.name.toLowerCase()}`] ?? { delivered: 0, onOrder: 0 };
      const ceiling = Math.min(goalTotal(plan, g), g.exists ?? Infinity, g.scarcity === 'unique' ? 1 : Infinity);
      know(slot, g, { max: Math.max(0, ceiling - s.delivered - s.onOrder) });
    }
  }
  for (const k of plan.itemKinds) know('itemType', k);
  for (const p of plan.places) { know('place', p); know('knownPlace', p); }
  return { pools, planned, facts, focus: plan.focus, sponsors: named('ENCLAVE PERSONNEL'), codex: codex.filter((e) => !e.pending).map((e) => ({ id: e.id, name: tidy(e.name) })) };
}

/** The total needed for a goal. */
export const goalTotal = (plan, g) => g.need * (g.per === 'person' ? plan.headcount : g.per === 'group' ? plan.groups : 1);

/** How much of each goal has been delivered, from approved missions. */
export function planProgress(rawPlan, assignments) {
  const plan = cleanPlan(rawPlan);
  const got = {};
  for (const a of assignments) {
    const g = a.status === 'approved' ? a.snapshot?.goal : null;
    if (g) { const k = `${g.list}|${g.name.toLowerCase()}`; got[k] = (got[k] ?? 0) + g.count; }
  }
  return ['victory', 'supplies'].flatMap((list) => plan[list].map((g) => ({ list, ...g, need: goalTotal(plan, g), have: got[`${list}|${g.name.toLowerCase()}`] ?? 0 })));
}

// ---------- War Plan file (dev-48) ----------
// The War Plan is the same for the whole Enclave at an event, so it can be passed
// between terminals as a file. It holds the War Plan only: never the agenda, the
// Codex, records, codes or the mission focus (each terminal keeps its own focus).
export const PLAN_FILE_KIND = 'ect-war-plan';
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

export function buildPlanFile(rawPlan, { version = '', from = '', savedAt = new Date().toISOString() } = {}) {
  const { focus, ...plan } = cleanPlan(rawPlan);
  return { kind: PLAN_FILE_KIND, version, savedAt, from: tidy(from, 40), plan };
}

/** Reads a War Plan file. Throws if it is not one or holds nothing. */
export function readPlanFile(text) {
  let f;
  try { f = JSON.parse(text); } catch { throw new Error('NOT A WAR PLAN FILE'); }
  if (!isObj(f) || f.kind !== PLAN_FILE_KIND || !isObj(f.plan)) throw new Error('NOT A WAR PLAN FILE');
  const { focus, ...plan } = cleanPlan(f.plan);
  if (!planCounts(plan).length) throw new Error('THE FILE HOLDS AN EMPTY WAR PLAN');
  return { version: String(f.version ?? '').slice(0, 40), savedAt: String(f.savedAt ?? '').slice(0, 40), from: tidy(f.from, 40), plan };
}

/** What a plan holds, for a preview: [label, count or text], filled fields only. */
export function planCounts(plan) {
  const blank = cleanPlan({});
  return PLAN_FIELDS.flatMap(([key, kind, label]) => {
    const v = plan[key];
    if (kind === 'rows' || kind === 'list') return v?.length ? [[label, v.length]] : [];
    if (kind === 'num') return v !== blank[key] ? [[label, v]] : [];
    return v ? [[label, v]] : [];
  });
}

/**
 * ADD: this terminal's plan with the file's added. Lists and tables: everything
 * from both (same name = this terminal's row kept). Text and numbers: this
 * terminal's, unless blank or left at the built-in value. Focus: this terminal's.
 */
export function mergePlans(mineRaw, theirsRaw) {
  const mine = cleanPlan(mineRaw);
  const theirs = cleanPlan(theirsRaw);
  const blank = cleanPlan({});
  const out = { focus: mine.focus };
  for (const [key, kind] of PLAN_FIELDS) {
    if (kind === 'rows' || kind === 'list') out[key] = [...mine[key], ...theirs[key]]; // cleanPlan drops repeats
    else out[key] = mine[key] && mine[key] !== blank[key] ? mine[key] : theirs[key];
  }
  return cleanPlan(out);
}

/** REPLACE: the file's plan, with this terminal's own mission focus. */
export const replacePlan = (mineRaw, theirsRaw) => cleanPlan({ ...theirsRaw, focus: cleanPlan(mineRaw).focus });
