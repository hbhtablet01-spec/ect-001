// Karma: kind missions raise a contractor's standing, cruel ones lower it.
// Five levels, like the old wasteland reputation scale, under our own names.
// The level names, where they start and what each kind of mission is worth can
// be changed in SETTINGS → KARMA ([CLASSIFIED] and Developer). They are saved
// with each event's settings (and so in backups); a contractor's karma can also
// be set by hand on their service record.
import { TEMPLATES } from './content.js';

export const KARMA_LEVELS = [
  { id: 'very-evil', label: 'VERY EVIL', title: 'SCOURGE OF THE WASTES', max: -8 },
  { id: 'evil', label: 'EVIL', title: 'WASTELAND PREDATOR', max: -3 },
  { id: 'neutral', label: 'NEUTRAL', title: 'DRIFTER', max: 2 },
  { id: 'good', label: 'GOOD', title: 'GOOD NEIGHBOR', max: 7 },
  { id: 'very-good', label: 'VERY GOOD', title: 'PARAGON OF THE WASTES', max: Infinity },
];
export const KARMA_MAX = 5; // most one mission may be worth, either way
export const KARMA_RANGE = Array.from({ length: 2 * KARMA_MAX + 1 }, (_, i) => i - KARMA_MAX);
const THEFT = 1; // extra cost of delivering someone else's contract

const whole = (n, lo, hi, d) => { const v = Math.round(Number(n)); return Number.isFinite(v) && String(n).trim() !== '' ? Math.max(lo, Math.min(hi, v)) : d; };

/**
 * Karma settings from the form or from storage. Always complete:
 * { levels: [{ id, label, title, max }], values: { templateId: n } (only what differs), theft }.
 */
export function cleanKarma(raw = {}) {
  let floor = -Infinity;
  const levels = KARMA_LEVELS.map((l, i) => {
    const r = raw?.levels?.[i] ?? {};
    const title = String(r.title ?? '').replace(/[<>{}]/g, '').trim().toUpperCase().slice(0, 40) || l.title;
    // Each level must start above the last; the top one has no ceiling.
    const max = l.max === Infinity ? Infinity : Math.max(floor + 1, whole(r.max, -99, 99, l.max));
    floor = max;
    return { ...l, title, max };
  });
  const values = {};
  for (const t of TEMPLATES) {
    const v = raw?.values?.[t.id];
    if (v === undefined || v === '') continue;
    const n = whole(v, -KARMA_MAX, KARMA_MAX, t.karma ?? 0);
    if (n !== (t.karma ?? 0)) values[t.id] = n;
  }
  return { levels, values, theft: whole(raw?.theft, 0, KARMA_MAX, THEFT) };
}
/** For storage: Infinity becomes null. cleanKarma reads it back. */
export const storedKarma = (cfg) => ({ ...cfg, levels: cfg.levels.map((l) => ({ title: l.title, max: l.max === Infinity ? null : l.max })) });

let current = cleanKarma();
/** Use this event's karma settings for everything below (called on every page draw). */
export const setKarmaConfig = (raw) => { current = cleanKarma(raw); return current; };
export const karmaConfig = () => current;

/** The level for a karma total. */
export const karmaLevel = (score, cfg = current) => cfg.levels.find((l) => score <= l.max);
/** A level by its id (Codex entries store the id), or null. */
export const karmaById = (id, cfg = current) => cfg.levels.find((l) => l.id === id) ?? null;
/** "+2", "-1" or "0". */
export const signed = (n) => (n > 0 ? `+${n}` : String(n));
/** What a kind of mission is worth under these settings. */
export const templateKarma = (templateId, cfg = current) => cfg.values[templateId] ?? TEMPLATES.find((t) => t.id === templateId)?.karma ?? 0;

/** What one mission is worth: set on the mission by hand, else its kind's value, else 0. */
export function missionKarma(m, cfg = current) {
  if (Number.isFinite(m?.karma)) return Math.max(-KARMA_MAX, Math.min(KARMA_MAX, Math.round(m.karma)));
  return m?.templateId ? templateKarma(m.templateId, cfg) : 0;
}

/** Karma one approved assignment earned for whoever delivered it. */
export const earnedKarma = (a, cfg = current) => missionKarma(a.snapshot, cfg) - (a.completedBy && a.completedBy !== a.contractorId ? cfg.theft : 0);

/**
 * A contractor's karma: what their approved missions earned, plus anything set
 * by hand (adjust, from the contractor's karmaAdjust).
 */
export function contractorKarma(id, assignments, { adjust = 0, cfg = current } = {}) {
  let earned = 0;
  for (const a of assignments) if (a.status === 'approved' && (a.completedBy ?? a.contractorId) === id) earned += earnedKarma(a, cfg);
  const score = earned + (Number(adjust) || 0);
  return { score, earned, adjust: Number(adjust) || 0, level: karmaLevel(score, cfg) };
}

/** A typical score inside a level (used when a level is picked by hand). */
export function levelScore(id, cfg = current) {
  const i = cfg.levels.findIndex((l) => l.id === id);
  if (i < 0) return 0;
  const lo = i === 0 ? -Infinity : cfg.levels[i - 1].max + 1;
  const hi = cfg.levels[i].max;
  if (lo === -Infinity) return hi;
  if (hi === Infinity) return lo;
  return Math.round((lo + hi) / 2);
}
