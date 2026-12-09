// SOUVENIR MERGE (Developer Mode, after an event): reads the ordinary backup files of
// several terminals and puts each player's service across all of them into one record,
// for a combined souvenir. Nothing is saved: the files are only read, and the result
// lives on screen until the page is left. Officer notes, locations and anything
// [CLASSIFIED] are never used. Contact details are kept outside the terminal.
import { commendationsFor } from './commendations.js';
import { contractorKarma } from './karma.js';

const time = (a) => a.reviewedAt ?? a.assignedAt ?? '';
const norm = (name) => String(name ?? '').trim().replace(/\s+/g, ' ').toUpperCase();

/** One backup file, read for merging: { label, event, contractors, assignments, ledger, economy }. Throws if it is not a backup. */
export function readMergeFile(text, label = '') {
  let p;
  try { p = JSON.parse(text); } catch { throw new Error('NOT A BACKUP FILE'); }
  if (p?.format !== 'ECT-BACKUP' || !p.data) throw new Error('NOT A BACKUP FILE');
  const list = (k) => (Array.isArray(p.data[k]) ? p.data[k] : []);
  const settings = list('meta').find((m) => m.key === 'settings')?.value ?? {};
  return {
    label: String(p.terminal || label || settings.eventName || 'TERMINAL').slice(0, 60), // backups since dev-42 name their terminal
    event: String(settings.eventName ?? ''),
    environment: String(p.environment ?? ''),
    contractors: list('contractors'),
    assignments: list('assignments'),
    ledger: list('ledger'),
    economy: settings.economy ?? null,
  };
}

/** Everyone in the files: [{ key, file, id, callsign, done }]. key = "fileIndex:contractorId". */
export function mergeRows(files) {
  return files.flatMap((f, fi) => f.contractors.map((c) => ({
    key: `${fi}:${c.id}`, file: fi, id: c.id, callsign: c.callsign,
    done: f.assignments.filter((a) => a.status === 'approved' && (a.completedBy ?? a.contractorId) === c.id).length,
  })));
}

/**
 * Players, each with every record that belongs to them. names: { key: player name }
 * (a row left out of names keeps its callsign); out: Set of keys left out.
 * Rows with the same player name (capitals and spaces ignored) are one player.
 */
export function mergePlayers(files, { names = {}, out = new Set() } = {}) {
  const groups = new Map();
  for (const r of mergeRows(files)) {
    if (out.has(r.key)) continue;
    const name = norm(names[r.key] ?? r.callsign) || norm(r.callsign);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(r);
  }
  return [...groups].map(([name, rows]) => buildPlayer(files, name, rows)).sort((a, b) => b.done.length - a.done.length || a.name.localeCompare(b.name));
}

const ME = '@player';
function buildPlayer(files, name, rows) {
  // Every assignment, renamed so ids from different terminals never clash, with this player as ME.
  const mine = (fi, id) => rows.some((r) => r.file === fi && r.id === id);
  const assignments = files.flatMap((f, fi) => f.assignments
    .filter((a) => mine(fi, a.contractorId) || mine(fi, a.completedBy))
    .map((a) => ({
      ...a, id: `${fi}:${a.id}`, terminal: fi,
      contractorId: mine(fi, a.contractorId) ? ME : `${fi}:${a.contractorId}`,
      ...(a.completedBy ? { completedBy: mine(fi, a.completedBy) ? ME : `${fi}:${a.completedBy}` } : {}),
    })));
  const people = rows.map((r) => ({ row: r, c: files[r.file].contractors.find((x) => x.id === r.id) }));
  // Counted commendations from everything together; rank ones from each terminal (ranks differ).
  const together = commendationsFor({ id: ME }, assignments, [], {}).filter((h) => !h.hand);
  const seen = new Set(together.map((h) => h.id));
  const rankOnes = [];
  const hand = [];
  for (const { row, c } of people) {
    const f = files[row.file];
    for (const h of commendationsFor(c, f.assignments, f.ledger, f.economy ?? {})) {
      if (h.hand) hand.push({ ...h, terminal: row.file });
      else if (['advance', 'apex'].includes(h.id) && !seen.has(h.id)) { seen.add(h.id); rankOnes.push({ ...h, terminal: row.file }); }
    }
  }
  const done = assignments.filter((a) => a.status === 'approved' && (a.completedBy ?? a.contractorId) === ME).sort((a, b) => time(a).localeCompare(time(b)));
  const adjust = people.reduce((n, { c }) => n + (Number(c.karmaAdjust) || 0), 0);
  return {
    name,
    rows,
    terminals: [...new Set(rows.map((r) => r.file))],
    contractors: people.map((p) => p.c),
    done,
    bounties: done.filter((a) => a.bounty).length,
    commendations: [...together, ...rankOnes, ...hand],
    karma: contractorKarma(ME, assignments, { adjust }),
  };
}
