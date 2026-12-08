// LEADERBOARD: top contractors, worked out from what is on file (nothing is stored).
import { balances, rankFor, ranksActive, currencyName } from './economy.js';
import { commendationsFor } from './commendations.js';
import { cleanSpecial, specialTotal } from './testing.js';

/** The boards that can be shown with these settings: [{ id, label, unit }]. */
export function boardsFor(economy) {
  const on = (id) => economy.currencies.some((c) => c.id === id && c.enabled);
  const meritId = economy.scoring?.meritId ?? 'merit';
  const creditsId = economy.scoring?.creditsId ?? 'chits';
  return [
    { id: 'missions', label: 'MISSIONS COMPLETED', unit: 'MISSIONS' },
    on(meritId) ? { id: 'merit', label: currencyName(economy, meritId).toUpperCase(), unit: currencyName(economy, meritId).toUpperCase(), currencyId: meritId } : null,
    ranksActive(economy) ? { id: 'rank', label: 'RANK', unit: currencyName(economy, economy.ranks.currencyId).toUpperCase() } : null,
    on(creditsId) && creditsId !== meritId ? { id: 'credits', label: currencyName(economy, creditsId).toUpperCase(), unit: currencyName(economy, creditsId).toUpperCase(), currencyId: creditsId } : null,
    { id: 'bounties', label: 'BOUNTIES CASHED IN', unit: 'BOUNTIES' },
    { id: 'commendations', label: 'COMMENDATIONS', unit: 'COMMENDATIONS' },
    { id: 'special', label: 'S.P.E.C.I.A.L. TOTAL', unit: 'POINTS' },
  ].filter(Boolean);
}

/**
 * One board, best first: [{ place, contractor, value, note }].
 * Contractors with nothing to show (0) are left out. Equal values share a place.
 */
export function leaderboard(boardId, { contractors, assignments, ledger, economy, limit = 10 }) {
  const board = boardsFor(economy).find((b) => b.id === boardId);
  if (!board) return [];
  const done = (id) => assignments.filter((a) => a.status === 'approved' && (a.completedBy ?? a.contractorId) === id);
  const bal = balances(ledger);
  const rows = contractors.map((c) => {
    let value = 0;
    let note = '';
    if (board.id === 'missions') value = done(c.id).length;
    else if (board.id === 'bounties') value = done(c.id).filter((a) => a.bounty).length;
    else if (board.id === 'merit' || board.id === 'credits') value = bal[c.id]?.[board.currencyId]?.earned ?? 0;
    else if (board.id === 'rank') { const r = rankFor(economy, bal[c.id], c.rankAdjust); value = r?.total ?? 0; note = r?.name ?? ''; }
    else if (board.id === 'commendations') value = commendationsFor(c, assignments, ledger, economy).length;
    else if (board.id === 'special') value = specialTotal(cleanSpecial(c.special));
    return { contractor: c, value, note };
  }).filter((r) => r.value > 0);
  rows.sort((x, y) => y.value - x.value || x.contractor.callsign.localeCompare(y.contractor.callsign));
  let place = 0;
  rows.forEach((r, i) => { place = i && r.value === rows[i - 1].value ? place : i + 1; r.place = place; });
  return rows.slice(0, limit);
}
