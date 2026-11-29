// War Plan: this year's circumstances, typed in by the director during the
// event. It feeds the mission generator, so missions chase what actually
// matters this year. Stored with the event settings (LIVE and TRAINING have
// separate plans), included in backups, cleared by START NEW EVENT.

export const FOCUS = {
  balanced: 'BALANCED', victory: 'VICTORY ITEMS FIRST', supplies: 'SURVIVAL SUPPLIES FIRST', intel: 'INTEL FIRST',
};

// kind: goal = "NAME, HOW MANY" per line; list = one per line; text = free text; num = a number
// A goal may end in "per person" or "per group": it is multiplied by the headcounts.
export const PLAN_FIELDS = [
  ['condition', 'text', 'HOW DO WE WIN OR SURVIVE THIS YEAR?', 'For your reference. Not shown to players.', 'e.g. Be inside the bunker with a powered beacon by 4 PM Sunday'],
  ['deadline', 'text', 'DEADLINE OR FINAL EVENT', 'For your reference.', 'e.g. Sunday 4:00 PM'],
  ['headcount', 'num', 'HOW MANY OF OUR PEOPLE?', 'Multiplies goals written "per person".', '1'],
  ['groups', 'num', 'HOW MANY OF OUR GROUPS?', 'Multiplies goals written "per group".', '1'],
  ['victory', 'goal', 'VICTORY ITEMS', 'One per line: name, how many we need. A plain number is the total. Add "per person" or "per group" to multiply it. Creates capture and recovery missions.', 'Fusion Core, 3\nFuel Rod, 1 per person\nBunker Keycard, 1 per group'],
  ['supplies', 'goal', 'SURVIVAL SUPPLIES', 'One per line: name, how many we need (a total, or add "per person" or "per group"). Creates stockpile missions.', 'Rad-Away, 10\nClean Water, 2 per person'],
  ['rivals', 'list', 'RIVAL FACTIONS', 'One per line. Missions may take assets from them or gather intel on them.', 'Raiders'],
  ['allies', 'list', 'ALLIES AND PROTECTED FACTIONS', 'One per line. Missions warn contractors not to take from them.', 'Vault Dwellers'],
  ['people', 'list', 'PERSONS OF INTEREST', 'One per line, character names only. Intel missions target these first.', ''],
  ['places', 'list', 'LOCATIONS OF INTEREST', 'One per line. Intel missions target these first.', ''],
  ['items', 'list', 'ITEMS OF INTEREST', 'One per line. Intel missions target these first.', ''],
  ['concepts', 'list', 'RUMORS AND CONCEPTS OF INTEREST', 'One per line. Intel missions target these first.', ''],
  ['itemKinds', 'list', 'ITEM KINDS IN PLAY THIS YEAR', 'One per line, plural. Replaces the built-in guesses in item missions.', 'stimpack vials\nweapon parts'],
];

const MAX_LINES = 30;
const tidy = (s, n = 60) => String(s ?? '').replace(/[{}|]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

const whole = (n) => Math.max(1, Math.min(999, Math.round(Number(n)) || 1));

function lines(raw) {
  const seen = new Set();
  return (Array.isArray(raw) ? raw : String(raw ?? '').split('\n'))
    .map((l) => tidy(l)).filter((l) => l && !seen.has(l.toLowerCase()) && seen.add(l.toLowerCase())).slice(0, MAX_LINES);
}
function goals(raw) {
  const seen = new Set();
  return (Array.isArray(raw) ? raw : String(raw ?? '').split('\n')).map((l) => {
    if (l && typeof l === 'object') return { name: tidy(l.name), need: Number(l.need), per: l.per };
    const m = String(l).match(/^(.*?)(?:,\s*(\d+)\s*(?:(?:per|each|a|\/)\s*(person|group)|(each))?\s*)?$/i);
    return { name: tidy(m[1].replace(/,\s*$/, '')), need: Number(m[2] ?? 1), per: m[4] ? 'person' : m[3]?.toLowerCase() };
  }).filter((g) => g.name && !seen.has(g.name.toLowerCase()) && seen.add(g.name.toLowerCase()))
    .map((g) => ({ name: g.name, need: whole(g.need), ...(['person', 'group'].includes(g.per) ? { per: g.per } : {}) })).slice(0, MAX_LINES);
}

/** Cleans a plan from the form or from storage. Always returns every field. */
export function cleanPlan(raw = {}) {
  const out = { focus: FOCUS[raw?.focus] ? raw.focus : 'balanced' };
  for (const [key, kind] of PLAN_FIELDS) {
    if (kind === 'num') { out[key] = whole(raw?.[key]); continue; }
    out[key] = kind === 'text' ? String(raw?.[key] ?? '').trim().slice(0, 500) : (kind === 'goal' ? goals : lines)(raw?.[key]);
  }
  const ally = new Set(out.allies.map((a) => a.toLowerCase()));
  out.rivals = out.rivals.filter((r) => !ally.has(r.toLowerCase()));
  return out;
}

export const planText = (plan, key, kind) => (kind === 'goal' ? plan[key].map((g) => `${g.name}, ${g.need}${g.per ? ` per ${g.per}` : ''}`).join('\n')
  : kind === 'list' ? plan[key].join('\n') : plan[key]);

/**
 * Turns the plan and the Codex into word lists for the generator.
 * Order of preference: War Plan, then Codex, then the built-in subjects.
 * Codex: Wastelanders become intel targets and contacts; Factions, Locations,
 * Items, Creatures and Lore become intel subjects; Enclave Personnel sign the
 * orders ("Requested by"). Entries can opt out (inMissions: false).
 */
export function planOptions(rawPlan, defaults, codex = []) {
  const plan = cleanPlan(rawPlan);
  const usable = codex.filter((e) => e.inMissions !== false && !e.pending);
  const named = (...cats) => usable.filter((e) => cats.includes(e.category)).map((e) => tidy(e.name));
  const mix = (...lists) => {
    const seen = new Set();
    return lists.flat().filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()));
  };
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
    person: mix(plan.people, fromCodex.person, defaults.person).filter((x) => !own.has(x.toLowerCase())),
    place: mix(plan.places, fromCodex.place, defaults.place),
    thing: mix(plan.items, fromCodex.thing, defaults.thing),
    concept: mix(plan.concepts, fromCodex.concept, defaults.concept),
    // Only real, named things: used by missions that make no sense without one.
    contact: fromCodex.person,
    knownPlace: mix(plan.places, fromCodex.place),
    knownItem: mix(plan.items, fromCodex.thing).filter((x) => !plan.victory.some((g) => g.name.toLowerCase() === x.toLowerCase())),
    ...(plan.itemKinds.length ? { itemType: plan.itemKinds } : {}),
  };
  const planned = new Map();
  for (const x of Object.values(fromCodex).flat()) planned.set(x.toLowerCase(), 1);
  for (const x of [plan.people, plan.places, plan.items, plan.concepts, plan.rivals].flat()) planned.set(x.toLowerCase(), 2);
  return { pools, planned, focus: plan.focus, sponsors: named('ENCLAVE PERSONNEL'), codex: codex.filter((e) => !e.pending).map((e) => ({ id: e.id, name: tidy(e.name) })) };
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
