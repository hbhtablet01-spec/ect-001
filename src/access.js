// ACCESS: what each mode sees of each page and which chain missions it may start,
// plus the TERMINAL SETTINGS FILE that carries a terminal's defaults to another device.
// All of it is set in Developer Mode (PERMISSIONS page and SETTINGS). Developer Mode
// always sees and may do everything: whoever has the developer code is the developer.
//
// A page is SHOWN, [CLASSIFIED] (its tab shows a padlock and opening it asks for the
// DIRECTOR code) or HIDDEN (no tab, no links). DIRECTOR mode has no [CLASSIFIED]
// setting: it already holds the code. COMMAND, SETTINGS, HELP and ABOUT are always shown,
// so nobody is ever locked out of backups or switching modes.

export const PAGE_CHOICES = { shown: 'SHOWN', classified: '[CLASSIFIED]', hidden: 'HIDDEN' };
export const ACCESS_MODES = ['base', 'director'];

// actions / inputs: refused while the page is not SHOWN. hide: what else disappears
// when it is HIDDEN (links to the page itself always go).
export const PAGES = [
  { id: 'contractors', label: 'CONTRACTORS AND SERVICE RECORDS', base: 'shown', director: 'shown' },
  { id: 'missions', label: 'MISSIONS', base: 'shown', director: 'shown' },
  { id: 'assign', label: 'ASSIGN', base: 'shown', director: 'shown' },
  { id: 'review', label: 'REVIEW', base: 'shown', director: 'shown' },
  { id: 'ledger', label: 'REWARDS', base: 'shown', director: 'shown' },
  { id: 'leaderboard', label: 'LEADERBOARD', base: 'shown', director: 'shown', actions: ['lb-board'] },
  { id: 'map', label: 'FIELD MAP', base: 'shown', director: 'shown', actions: ['map-zoom'] },
  { id: 'codex', label: 'CODEX', base: 'shown', director: 'shown', actions: ['codex-open', 'codex-filter'], inputs: ['codexsearch'] },
  { id: 'testing', label: 'TESTING: G.O.A.T. AND HEALTH SCREENING', base: 'hidden', director: 'shown',
    actions: ['test-start', 'test-answer', 'test-quit', 'test-back'], hide: '[data-test-link]' },
  { id: 'summary', label: 'EVENT SUMMARY', base: 'shown', director: 'shown', actions: ['copy-summary', 'save-summary'] },
  // BASIC: HIDDEN to start, so BASIC sees only the [CLASSIFIED] padlock. SHOWN or
  // [CLASSIFIED] gives it its own WAR PLAN tab there.
  { id: 'warplan', label: 'WAR PLAN', base: 'hidden', director: 'shown' },
  // The agenda can never be plainly shown in BASIC: at most it asks for the code.
  { id: 'classified', label: '[CLASSIFIED]: THE DIRECTOR\'S AGENDA', base: 'hidden', director: 'hidden', never: ['shown'] },
];
const byPage = Object.fromEntries(PAGES.map((p) => [p.id, p]));
// Routes that belong to a page: a service record is part of CONTRACTORS.
export const pageOfRoute = (name) => (name === 'contractor' ? 'contractors' : name);

/** The settings a mode may choose for a page. */
export function pageChoices(mode, page) {
  const p = byPage[page];
  if (!p || !ACCESS_MODES.includes(mode)) return [];
  const all = mode === 'director' ? ['shown', 'hidden'] : ['shown', 'classified', 'hidden'];
  return all.filter((c) => !(mode === 'base' && p.never?.includes(c)));
}

/** SHOWN, CLASSIFIED or HIDDEN for this mode. Developer and pages not on the list: always SHOWN. */
export function pageAccess(saved, mode, page) {
  if (mode === 'developer' || !byPage[page]) return 'shown';
  const v = saved?.[mode]?.[page];
  return pageChoices(mode, page).includes(v) ? v : byPage[page][mode];
}

/** The saved page settings after one change. Anything back at its original setting is left out. */
export function withPage(saved, mode, page, choice) {
  const out = Object.fromEntries(ACCESS_MODES.map((m) => [m, Object.fromEntries(PAGES
    .filter((p) => pageAccess(saved, m, p.id) !== p[m]).map((p) => [p.id, pageAccess(saved, m, p.id)]))]));
  if (!pageChoices(mode, page).includes(choice)) return out;
  if (choice === byPage[page][mode]) delete out[mode][page];
  else out[mode][page] = choice;
  return out;
}

// Before dev-39 these pages were ticks on the PERMISSIONS list. A tick that was off becomes HIDDEN.
const OLD_PAGE_PERMS = { leaderboard: 'leaderboard', testing: 'testing', read: 'codex', map: 'map', summary: 'summary' };
export function migratePages(oldPerms) {
  const out = { base: {}, director: {} };
  for (const m of ACCESS_MODES) {
    for (const [perm, page] of Object.entries(OLD_PAGE_PERMS)) if (oldPerms?.[m]?.[perm] === false) out[m][page] = 'hidden';
  }
  return out;
}

const findPage = (kind, name) => PAGES.find((p) => p[kind]?.includes(name))?.id;
/** Which page a button or input belongs to, if it only works there. */
export const pageForAction = (action) => findPage('actions', action);
export const pageForInput = (input) => findPage('inputs', input);
/** What disappears when a page is HIDDEN: links to it, plus its own extras. */
export const pageHideSelector = (page) => [`a[href="#/${page}"]`, `a[href^="#/${page}/"]`, byPage[page]?.hide].filter(Boolean).join(', ');

// ---------- chain missions ----------
// Saved: { base: { chainId: true }, director: {} }. Everything starts OFF: the developer turns chains on.
// Chains with a directive are for DIRECTOR (and Developer) only, whatever is ticked.
export function chainAllowed(saved, mode, chain) {
  if (!chain) return false;
  if (mode === 'developer') return true;
  if (chain.directive && mode !== 'director') return false;
  return saved?.[mode]?.[chain.id] === true;
}
export function withChain(saved, mode, id, on) {
  const out = { base: { ...(saved?.base ?? {}) }, director: { ...(saved?.director ?? {}) } };
  if (!ACCESS_MODES.includes(mode)) return out;
  if (on) out[mode][id] = true; else delete out[mode][id];
  return out;
}

// ---------- terminal operator (who uses this tablet) ----------
export const OPERATOR_LIMITS = { name: 40, rank: 40, role: 40 };
/** Cleans the operator typed at first start. Throws if a field is missing. */
export function cleanOperator(raw) {
  const o = {};
  for (const [k, max] of Object.entries(OPERATOR_LIMITS)) {
    o[k] = String(raw?.[k] ?? '').trim().replace(/\s+/g, ' ').slice(0, max);
    if (!o[k]) throw new Error(`${k.toUpperCase()} REQUIRED`);
  }
  return o;
}
/** "RANK NAME", as it is written on records. */
/**
 * This terminal's system designation: ECT- and the operator's name (ECT-ELLIS-CROWE).
 * ECT-001 before anyone has registered. Shown on the loading screens and written into backups,
 * so a glance tells which tablet a record or a complaint came from. ABOUT and the SETTINGS
 * version line keep the app's own name, ECT-001.
 */
export function designation(op) {
  const name = String(op?.name ?? '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `ECT-${name || '001'}`;
}
export const operatorLine = (o) => (o ? `${o.rank} ${o.name}`.toUpperCase() : '');

// ---------- terminal settings file ----------
// Saved in Developer Mode and loaded in Developer Mode on another device: the
// terminal's defaults. Never holds records, the War Plan, the operator or the
// DIRECTOR code. It may hold the developer code (only its scrambled form), so it
// must be kept private.
export const SETTINGS_FILE_KIND = 'ect-terminal-settings';
export const SETTINGS_PARTS = {
  access: 'PERMISSIONS, PAGES, CHAIN MISSIONS AND MISSION GENERATION',
  look: 'DEFAULT LOOK, SOUND AND PAGE LAYOUT',
  economy: 'ECONOMY, RANKS, LIMITS, KARMA AND EVENT NAME',
  code: 'DEVELOPER CODE (SAME CODE AND RECOVERY KEY AS THE TABLET IT WAS SAVED ON)',
};
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const HEX = /^[0-9a-f]{16,128}$/;
const okCode = (c) => isObj(c) && ['salt', 'hash', 'rsalt', 'rhash'].every((k) => typeof c[k] === 'string' && HEX.test(c[k]));

export function buildSettingsFile({ version, savedAt = new Date().toISOString(), access, look, economy, code }) {
  const out = { kind: SETTINGS_FILE_KIND, version, savedAt };
  if (access) out.access = { perms: access.perms ?? {}, pages: access.pages ?? {}, chains: access.chains ?? {}, gen: access.gen ?? {} };
  if (look) out.look = look;
  if (economy) out.economy = economy;
  if (code && okCode(code)) out.code = code;
  return out;
}

/** Reads a settings file. Returns the parts it holds; throws if it is not one. */
export function readSettingsFile(text) {
  let f;
  try { f = JSON.parse(text); } catch { throw new Error('NOT A TERMINAL SETTINGS FILE'); }
  if (!isObj(f) || f.kind !== SETTINGS_FILE_KIND) throw new Error('NOT A TERMINAL SETTINGS FILE');
  const parts = {};
  if (isObj(f.access)) {
    parts.access = {
      perms: isObj(f.access.perms) ? f.access.perms : {},
      pages: isObj(f.access.pages) ? f.access.pages : {},
      chains: isObj(f.access.chains) ? f.access.chains : {},
      gen: isObj(f.access.gen) ? f.access.gen : {},
    };
  }
  if (isObj(f.look) && isObj(f.look.look) && isObj(f.look.sound)) parts.look = { look: f.look.look, sound: f.look.sound, order: isObj(f.look.order) ? f.look.order : {} };
  if (isObj(f.economy) && isObj(f.economy.economy)) parts.economy = f.economy;
  if (okCode(f.code)) parts.code = f.code;
  if (!Object.keys(parts).length) throw new Error('THE FILE HOLDS NO SETTINGS');
  return { version: String(f.version ?? ''), savedAt: String(f.savedAt ?? ''), parts };
}
