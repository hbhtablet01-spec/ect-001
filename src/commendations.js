// COMMENDATIONS: achievements on a contractor's service record.
// Most are worked out from what is already on file (approved missions, bounties,
// rewards, rank), so nothing extra is stored and a correction updates them too.
// Hand-awarded ones are written by the director and kept on the contractor.
import { CATEGORIES, renameCategory } from './content.js';
import { balances, rankFor, ranksActive, MISSIONS } from './economy.js';

// badge: [frame, glyph] drawn by src/insignia.js.
export const COMMENDATIONS = [
  { id: 'first', name: 'INITIAL COMPLIANCE', text: 'Completed a first contract.', badge: ['circle', 'check'] },
  { id: 'proven', name: 'PROVEN ASSET', text: 'Completed five contracts.', badge: ['shield', 'chevrons2'] },
  { id: 'distinguished', name: 'DISTINGUISHED ASSET', text: 'Completed ten contracts.', badge: ['hex', 'chevrons3'] },
  { id: 'elsewhere', name: 'ACQUIRED ELSEWHERE', text: 'Delivered a contract that was assigned to someone else.', badge: ['diamond', 'swap'] },
  { id: 'collector', name: 'BOUNTY COLLECTOR', text: 'Cashed in three open bounties.', badge: ['circle', 'crosshair'] },
  { id: 'chain', name: 'CHAIN OF CUSTODY', text: 'Finished every part of a mission chain.', badge: ['hex', 'links'] },
  { id: 'intel', name: 'INTELLIGENCE ASSET', text: 'Brought in field intelligence for the archive.', badge: ['diamond', 'eye'] },
  { id: 'advance', name: 'ADVANCEMENT ON RECORD', text: 'Rose above the entry rank.', badge: ['shield', 'arrow'] },
  { id: 'apex', name: 'APEX CLEARANCE', text: 'Reached the highest rank.', badge: ['star', 'dot'] },
  { id: 'spectrum', name: 'FULL-SPECTRUM OPERATIVE', text: 'Completed every kind of mission.', badge: ['ring', 'atom'] },
];
export const HAND_BADGE = ['seal', 'wings'];
export const HAND_LIMITS = { name: 40, text: 120 };
const byId = Object.fromEntries(COMMENDATIONS.map((c) => [c.id, c]));

const time = (a) => a.reviewedAt ?? a.assignedAt ?? '';

/**
 * Every commendation a contractor holds, oldest first:
 * [{ id, name, text, badge, at, hand }]. `ledger` is the raw reward list.
 */
export function commendationsFor(contractor, assignments, ledger, economy) {
  const id = contractor.id;
  const done = assignments.filter((a) => a.status === 'approved' && (a.completedBy ?? a.contractorId) === id)
    .sort((a, b) => time(a).localeCompare(time(b)));
  const out = [];
  const add = (key, at = null, extra = {}) => out.push({ ...byId[key], at, hand: false, ...extra });
  const nth = (list, n) => (list.length >= n ? time(list[n - 1]) : undefined);
  const when = (list, n, key) => { const at = nth(list, n); if (at !== undefined) add(key, at); };
  when(done, 1, 'first');
  when(done, 5, 'proven');
  when(done, 10, 'distinguished');
  when(done.filter((a) => a.completedBy === id && a.contractorId !== id), 1, 'elsewhere');
  when(done.filter((a) => a.bounty), 3, 'collector');
  when(done.filter((a) => a.snapshot?.chain && a.snapshot.chain.step + 1 === a.snapshot.chain.total), 1, 'chain');
  when(done.filter((a) => a.snapshot?.intel), 1, 'intel');
  const kinds = new Set();
  for (const a of done) {
    kinds.add(renameCategory(a.snapshot?.category));
    if (CATEGORIES.every((k) => kinds.has(k))) { add('spectrum', time(a)); break; }
  }
  if (ranksActive(economy)) {
    const levels = economy.ranks.levels;
    const rank = rankFor(economy, balances(ledger.filter((e) => e.contractorId === id))[id], contractor.rankAdjust);
    const i = levels.findIndex((l) => l.name === rank?.name);
    // Ranks by missions start UNRANKED, so the first title comes with the first mission: advancing means the one after it.
    const above = economy.ranks.currencyId === MISSIONS ? 2 : 1;
    if (i >= above && levels[above]) add('advance', null, { text: `Reached the rank of ${levels[above].name}.` });
    if (levels.length > 1 && i === levels.length - 1) add('apex', null, { text: `Reached the highest rank: ${levels[i].name}.` });
  }
  out.sort((x, y) => (x.at == null) - (y.at == null) || (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)); // oldest first; rank ones (no date) last
  for (const h of contractor.commendations ?? []) out.push({ id: h.id, name: h.name, text: h.text, badge: HAND_BADGE, at: h.at, hand: true });
  return out;
}

/** What one approval or cash-in just earned: held now, but not without that assignment. */
export function newCommendations(contractor, assignments, ledger, economy, assignmentId) {
  const before = new Set(commendationsFor(contractor, assignments.filter((a) => a.id !== assignmentId),
    ledger.filter((e) => e.assignmentId !== assignmentId), economy).map((c) => c.id));
  return commendationsFor(contractor, assignments, ledger, economy).filter((c) => !c.hand && !before.has(c.id));
}

/** A hand-awarded commendation, checked and trimmed. */
export function cleanCommendation({ name, text }) {
  const n = String(name ?? '').trim().toUpperCase().slice(0, HAND_LIMITS.name);
  if (!n) throw new Error('COMMENDATION NAME REQUIRED');
  return { name: n, text: String(text ?? '').trim().slice(0, HAND_LIMITS.text) };
}
