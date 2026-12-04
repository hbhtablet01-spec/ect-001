// Karma: kind missions raise a contractor's standing, cruel ones lower it.
// Five levels, like the old wasteland reputation scale, under our own names.
import { TEMPLATES } from './content.js';

export const KARMA_LEVELS = [
  { id: 'very-evil', label: 'VERY EVIL', title: 'SCOURGE OF THE WASTES', max: -8 },
  { id: 'evil', label: 'EVIL', title: 'WASTELAND PREDATOR', max: -3 },
  { id: 'neutral', label: 'NEUTRAL', title: 'DRIFTER', max: 2 },
  { id: 'good', label: 'GOOD', title: 'GOOD NEIGHBOR', max: 7 },
  { id: 'very-good', label: 'VERY GOOD', title: 'PARAGON OF THE WASTES', max: Infinity },
];
export const KARMA_RANGE = [-2, -1, 0, 1, 2]; // what one mission may be worth

/** The level for a karma total. */
export const karmaLevel = (score) => KARMA_LEVELS.find((l) => score <= l.max);
/** A level by its id (Codex entries store the id), or null. */
export const karmaById = (id) => KARMA_LEVELS.find((l) => l.id === id) ?? null;
/** "+2", "-1" or "0". */
export const signed = (n) => (n > 0 ? `+${n}` : String(n));

/** What one mission is worth: set on the mission, else its template's, else 0. */
export function missionKarma(m) {
  if (Number.isFinite(m?.karma)) return Math.max(-2, Math.min(2, Math.round(m.karma)));
  return TEMPLATES.find((t) => t.id === m?.templateId)?.karma ?? 0;
}

/**
 * A contractor's karma from their approved missions. Delivering a mission
 * assigned to someone else (taking it from them) costs 1 more.
 */
export function contractorKarma(id, assignments) {
  let score = 0;
  for (const a of assignments) {
    if (a.status !== 'approved' || (a.completedBy ?? a.contractorId) !== id) continue;
    score += missionKarma(a.snapshot) - (a.completedBy && a.completedBy !== a.contractorId ? 1 : 0);
  }
  return { score, level: karmaLevel(score) };
}
