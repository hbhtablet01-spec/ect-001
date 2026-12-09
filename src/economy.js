// Flexible reward economy. Each "currency" can be switched on or off,
// renamed, and given an amount per difficulty. Nothing here is hard-coded
// into missions: a mission copies (snapshots) its reward when assigned, so
// changing settings later never changes what someone was already promised.

import { SCARCITY } from './content.js';

export const PRESETS = {
  chits: { label: 'Chits only', enabled: ['chits'] },
  rank: { label: 'Merit / rank only', enabled: ['merit'] },
  caps: { label: 'Caps only', enabled: ['caps'] },
  mixed: { label: 'Mixed (chits + Merit + a few caps)', enabled: ['chits', 'merit', 'caps'] },
};

// Not a reward: ranks based on MISSIONS count the missions (and bounties) a contractor
// was paid for. balances() adds it beside the reward types; '@' keeps it apart from them.
export const MISSIONS = '@missions';
export const MISSIONS_NAME = 'Missions completed';
/** The older default ranks, based on Merit (kept for the tests and as an example). */
export const MERIT_RANKS = [
  { name: 'PROBATIONARY CONTRACTOR', min: 0 }, { name: 'FIELD CONTRACTOR', min: 5 },
  { name: 'SENIOR CONTRACTOR', min: 12 }, { name: 'CDC AGENT', min: 25 },
];

export function defaultEconomy() {
  return {
    preset: 'mixed',
    currencies: [
      // physical: true means something is physically handed over, so the
      // ledger tracks "owed" vs "paid". false = just recorded (like Merit).
      { id: 'chits', name: 'Requisition Chits', physical: true, enabled: true, amounts: { easy: 1, standard: 2, hard: 3 } },
      { id: 'merit', name: 'Merit', physical: false, enabled: true, amounts: { easy: 1, standard: 2, hard: 4 } },
      { id: 'caps', name: 'Caps', physical: true, enabled: true, amounts: { easy: 0, standard: 0, hard: 1 } },
    ],
    // Ranks go up with every mission completed (MISSIONS), or follow a reward type such as Merit.
    ranks: {
      enabled: true,
      currencyId: MISSIONS,
      levels: [
        { name: 'UNRANKED', min: 0 }, // before the first mission
        { name: 'PROBATIONARY ASSET', min: 1 },
        { name: 'PROVISIONAL ASSET', min: 2 },
        { name: 'REGISTERED ASSET', min: 3 },
        { name: 'CLEARED ASSET', min: 4 },
        { name: 'TRUSTED ASSET', min: 5 },
        { name: 'FIELD OPERATIVE', min: 6 },
        { name: 'OPERATIVE FIRST CLASS', min: 7 },
        { name: 'SENIOR OPERATIVE', min: 8 },
        { name: 'VETTED OPERATIVE', min: 9 },
        { name: 'SPECIALIST', min: 10 },
        { name: 'SENIOR SPECIALIST', min: 11 },
        { name: 'MASTER SPECIALIST', min: 12 },
        { name: 'AGENT', min: 13 },
        { name: 'SENIOR AGENT', min: 14 },
        { name: 'SPECIAL AGENT', min: 15 },
        { name: 'SUPERVISING AGENT', min: 16 },
        { name: 'PRINCIPAL AGENT', min: 17 },
        { name: 'DISTINGUISHED AGENT', min: 18 },
        { name: 'ATTACHE', min: 19 },
        { name: 'SENIOR ATTACHE', min: 20 },
        { name: 'ENVOY', min: 21 },
        { name: 'ENVOY PLENIPOTENTIARY', min: 22 },
        { name: 'COMMISSIONER', min: 23 },
        { name: 'HIGH COMMISSIONER', min: 24 },
        { name: 'PREFECT', min: 25 },
        { name: 'HIGH PREFECT', min: 26 },
        { name: 'CONSUL', min: 27 },
        { name: 'PROCONSUL', min: 28 },
        { name: 'PATRIOT OF THE ENCLAVE', min: 29 },
        { name: 'EXALTED PATRIOT OF THE ENCLAVE', min: 30 },
      ],
    },
    // Optional cap on how much of each physical currency the CDC can
    // promise this event. null = no limit.
    budget: { chits: null, caps: 10 },
    // Scored rewards: Merit comes from the mission's scoring sheet and
    // Credits from how much it benefits the Enclave (see scoreMission).
    scoring: { enabled: true, meritId: 'merit', creditsId: 'chits' },
  };
}

// ---------- scored rewards ----------
// Merit sheet: four scores of 0-2 each, added up, then looked up in MERIT_TABLE.
export const DIFFICULTY_SCORE = { easy: 0, standard: 1, hard: 2 };
export const SCORE_PARTS = [
  ['difficulty', 'DIFFICULTY'], ['risk', 'RISK'], ['value', 'STRATEGIC VALUE'], ['initiative', 'INITIATIVE'],
];
// [lowest total, Merit awarded]. A total of 0 still earns 1 Merit.
export const MERIT_TABLE = [[0, 1], [3, 2], [5, 3], [7, 5]];
// Credits by benefit to the Enclave.
export const BENEFIT_TIERS = { minor: 1, useful: 2, major: 3, critical: 5 };

export const scoringOn = (economy) => economy?.scoring?.enabled !== false;

export function meritForTotal(total) {
  let merit = MERIT_TABLE[0][1];
  for (const [min, m] of MERIT_TABLE) if (total >= min) merit = m;
  return merit;
}

/**
 * The scoring sheet for a mission, or null if it has none (hand-written missions).
 * mission: { difficulty, score: { risk, value, initiative }, tier }
 */
export function scoreMission(mission) {
  if (!mission?.score || !BENEFIT_TIERS[mission.tier]) return null;
  const clamp = (v) => Math.max(0, Math.min(2, Math.round(Number(v) || 0)));
  const parts = {
    difficulty: DIFFICULTY_SCORE[mission.difficulty] ?? 1,
    risk: clamp(mission.score.risk),
    value: clamp(mission.score.value),
    initiative: clamp(mission.score.initiative),
  };
  const total = parts.difficulty + parts.risk + parts.value + parts.initiative;
  const bonus = SCARCITY[mission.scarcity]?.bonus ?? 0; // rarer items pay more
  return { parts, total, bonus, merit: meritForTotal(total) + bonus, tier: mission.tier, credits: BENEFIT_TIERS[mission.tier] + bonus };
}

export function applyPreset(economy, presetId) {
  const preset = PRESETS[presetId];
  if (!preset) throw new Error(`Unknown preset ${presetId}`);
  const next = structuredClone(economy);
  next.preset = presetId;
  for (const c of next.currencies) {
    if (['chits', 'merit', 'caps'].includes(c.id)) c.enabled = preset.enabled.includes(c.id);
  }
  if (next.ranks.currencyId !== MISSIONS) next.ranks.enabled = preset.enabled.includes(next.ranks.currencyId);
  return next;
}

export function addCurrency(economy, name, physical) {
  const clean = String(name || '').trim();
  if (!clean) throw new Error('Name required');
  let id = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'reward';
  while (economy.currencies.some((c) => c.id === id)) id += '-x';
  const next = structuredClone(economy);
  next.currencies.push({ id, name: clean, physical: !!physical, enabled: true, amounts: { easy: 1, standard: 1, hard: 1 } });
  next.preset = 'custom';
  return next;
}

export function validateEconomy(e) {
  const problems = [];
  if (!e || !Array.isArray(e.currencies)) return ['economy missing'];
  const ids = new Set();
  for (const c of e.currencies) {
    if (!c.id || ids.has(c.id)) problems.push(`duplicate or missing id: ${c.id}`);
    ids.add(c.id);
    for (const d of ['easy', 'standard', 'hard']) {
      const v = c.amounts?.[d];
      if (!Number.isInteger(v) || v < 0) problems.push(`${c.name} ${d} amount must be a whole number 0 or more`);
    }
  }
  if (e.ranks?.enabled) {
    const mins = e.ranks.levels.map((l) => l.min);
    if (mins[0] !== 0) problems.push('first rank must start at 0');
    for (let i = 1; i < mins.length; i++) if (!(mins[i] > mins[i - 1])) problems.push('ranks must go up in order');
  }
  return problems;
}

/**
 * The reward a new assignment would earn. With scored rewards on and a
 * mission that has a scoring sheet, Merit and Credits come from the sheet;
 * every other reward type uses the per-difficulty table.
 */
export function rewardFor(economy, difficulty, mission = null) {
  const sheet = scoringOn(economy) ? scoreMission(mission) : null;
  const scored = sheet ? {
    [economy.scoring?.meritId ?? 'merit']: sheet.merit,
    [economy.scoring?.creditsId ?? 'chits']: sheet.credits,
  } : {};
  const out = {};
  for (const c of economy.currencies) {
    if (!c.enabled) continue;
    const amt = scored[c.id] ?? c.amounts?.[difficulty] ?? 0;
    if (amt > 0) out[c.id] = amt;
  }
  return out;
}

export function currencyName(economy, id) {
  if (id === MISSIONS) return MISSIONS_NAME;
  return economy.currencies.find((c) => c.id === id)?.name ?? id;
}

export function isPhysical(economy, id) {
  return economy.currencies.find((c) => c.id === id)?.physical ?? true;
}

export function formatReward(economy, reward) {
  const parts = Object.entries(reward || {}).filter(([, v]) => v > 0)
    .map(([id, v]) => `${v} ${currencyName(economy, id)}`);
  return parts.length ? parts.join(' + ') : 'COMMENDATION ONLY';
}

/**
 * Totals from ledger entries.
 * entry: { contractorId, currencyId, amount, physical, paidAt|null, reversed? }
 * returns { [contractorId]: { [currencyId]: { earned, paid, owed } } }
 */
export function balances(entries) {
  const out = {};
  const paidFor = {}; // contractorId -> Set of assignments with a reward still standing
  for (const e of entries) {
    if (e.reversed) continue;
    (paidFor[e.contractorId] ??= new Set()).add(e.assignmentId);
    const c = (out[e.contractorId] ??= {});
    const b = (c[e.currencyId] ??= { earned: 0, paid: 0, owed: 0 });
    b.earned += e.amount;
    if (!e.physical) continue;
    if (e.paidAt) b.paid += e.amount; else b.owed += e.amount;
  }
  for (const [id, set] of Object.entries(paidFor)) out[id][MISSIONS] = { earned: set.size, paid: 0, owed: 0 };
  return out;
}

/** Total promised (paid + owed) of each currency across everyone. */
export function totalsPromised(entries) {
  const out = {};
  for (const e of entries) {
    if (e.reversed) continue;
    out[e.currencyId] = (out[e.currencyId] ?? 0) + e.amount;
  }
  return out;
}

/** Would this reward go over the event budget? Returns list of problems. */
export function budgetProblems(economy, entries, reward) {
  const promised = totalsPromised(entries);
  const problems = [];
  for (const [id, amt] of Object.entries(reward)) {
    const limit = economy.budget?.[id];
    if (limit == null) continue;
    const after = (promised[id] ?? 0) + amt;
    if (after > limit) problems.push(`${currencyName(economy, id)}: ${after} of ${limit} budget`);
  }
  return problems;
}

// adjust: points a contractor's rank was moved by hand (EDIT PROFILE), added to what they earned.
export function rankFor(economy, earnedByCurrency, adjust = 0) {
  if (!ranksActive(economy)) return null;
  const total = rankTotal(economy, earnedByCurrency, adjust);
  let rank = economy.ranks.levels[0];
  for (const l of economy.ranks.levels) if (total >= l.min) rank = l;
  const idx = economy.ranks.levels.indexOf(rank);
  const nextLevel = economy.ranks.levels[idx + 1] ?? null;
  return { name: rank.name, total, next: nextLevel ? { name: nextLevel.name, need: nextLevel.min - total } : null };
}

// ---------- rank requirements (ranked missions) ----------
/** Are ranks switched on and measurable? If not, ranked missions are open to every contractor. */
export function ranksActive(economy) {
  if (!economy.ranks?.enabled) return false;
  if (economy.ranks.currencyId === MISSIONS) return true;
  return !!economy.currencies.find((c) => c.id === economy.ranks.currencyId)?.enabled;
}

/** The rank total (e.g. Merit) a contractor has, from balances()[contractorId]. */
export function rankTotal(economy, earnedByCurrency, adjust = 0) {
  return Math.max(0, (earnedByCurrency?.[economy.ranks?.currencyId]?.earned ?? 0) + (Number(adjust) || 0));
}

/** Suggested requirement: easy = 1st rank, standard = 2nd, hard = 3rd. */
export function suggestedMinRank(economy, difficulty) {
  const levels = economy.ranks?.levels ?? [];
  if (!ranksActive(economy) || !levels.length) return 0;
  const i = { easy: 0, standard: 1, hard: 2 }[difficulty] ?? 0;
  return levels[Math.min(i, levels.length - 1)].min;
}

/** Name of the rank a requirement stands for, e.g. 12 -> SENIOR CONTRACTOR. */
export function rankNameAt(economy, min) {
  let name = economy.ranks?.levels?.[0]?.name ?? 'CONTRACTOR';
  for (const l of economy.ranks?.levels ?? []) if (min >= l.min) name = l.name;
  return name;
}

export function meetsRank(economy, earnedByCurrency, min, adjust = 0) {
  if (!ranksActive(economy) || !(min > 0)) return true;
  return rankTotal(economy, earnedByCurrency, adjust) >= min;
}
