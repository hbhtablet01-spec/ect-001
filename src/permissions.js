// PERMISSIONS: what BASIC and DIRECTOR mode may do. Set in Developer Mode.
// DEVELOPER may always do all of it. Which PAGES each mode sees, and which chain
// missions it may start, are set beside this list (src/access.js). Never listed here:
// - Codex fields marked [CLASSIFIED] and directives (DIRECTOR mode and Developer);
// - what could break the app (Developer only): page layout, defaults, restore, new
//   event, erasing, diagnostics, the codes and this list;
// - the everyday core, always on: register, assign, approve, pay, backup, help.
//
// base / director: the original setting. null = never allowed in that mode.
// actions, forms, inputs: what is refused when it is off ("review:cancel" = the review
// button whose data-decision is cancel). hide: what disappears from the screen.
export const PERMS = [
  { group: 'MISSIONS' },
  { id: 'generate', label: 'GENERATE MISSIONS AND START CHAINS', base: true, director: true,
    actions: ['regen', 'discard-draft', 'publish-draft', 'start-chain', 'goal-mission'], forms: ['generate'], inputs: ['draft-access'],
    hide: '[data-fold="generator"], #draft, [data-fold="chains"], .quick a[href="#/missions"], [data-action="goal-mission"]' },
  { id: 'manual', label: 'WRITE A MISSION BY HAND', base: true, director: true, forms: ['manual'], hide: '[data-fold="manual"]' },
  { id: 'board', label: 'WITHDRAW MISSIONS, CHANGE WHO CAN DO THEM', base: false, director: true,
    actions: ['withdraw'], inputs: ['mission-access'],
    hide: '[data-action="withdraw"], label:has(+ [data-input="mission-access"]), [data-input="mission-access"]' },
  { id: 'cancel', label: 'CANCEL ASSIGNMENTS', base: false, director: true, actions: ['review:cancel'], hide: '[data-decision="cancel"]' },
  { id: 'override', label: 'OVERRIDE RANK, ACTIVE-MISSION AND BUDGET LIMITS', base: false, director: true, hide: 'label:has([name="override"])' },
  { group: 'CONTRACTORS AND REWARDS' },
  { id: 'notes', label: 'OFFICER NOTES', base: true, director: true, forms: ['contractor-notes'], hide: '[data-form="contractor-notes"]' },
  { id: 'profile', label: 'EDIT PROFILES: CALLSIGN, ID, AFFILIATION, RANK', base: false, director: true, forms: ['contractor-edit'], hide: '[data-fold="contractor-edit"]' },
  { id: 'karma', label: 'SET A CONTRACTOR\'S KARMA BY HAND', base: false, director: true, forms: ['contractor-karma'], actions: ['karma-undo'], hide: '[data-fold="contractor-karma"]' },
  { id: 'karmasetup', label: 'KARMA SETTINGS: LEVELS AND POINTS PER MISSION', base: false, director: true, forms: ['karma-setup'], actions: ['karma-reset'], hide: '[data-fold="set-karma"]' },
  { id: 'icon', label: 'CHANGE CONTRACTOR ICONS', base: true, director: true, actions: ['contractor-icon'], hide: '[data-action="contractor-icon"]' },
  { id: 'commend', label: 'AWARD AND WITHDRAW COMMENDATIONS BY HAND', base: false, director: true,
    actions: ['commend', 'revoke-commendation'], hide: '[data-action="commend"], [data-action="revoke-commendation"]' },
  { id: 'remove', label: 'MARK CONTRACTORS INACTIVE, DELETE THEM', base: false, director: true,
    actions: ['toggle-contractor', 'delete-contractor'], hide: '[data-action="toggle-contractor"], [data-action="delete-contractor"]' },
  { id: 'corrections', label: 'REVERSE REWARDS', base: false, director: true, actions: ['reverse'] },
  { id: 'economy', label: 'ECONOMY, RANKS AND LIMITS SETUP', base: false, director: false, actions: ['preset', 'add-currency', 'ranks-default'], forms: ['economy'] },
  { group: 'TESTING' },
  { id: 'goat', label: 'GIVE THE G.O.A.T. (APTITUDE TEST)', base: false, director: false, actions: ['test-start:special'], hide: '[data-test="special"] > :not([data-fold^="test-input"])' },
  { id: 'health', label: 'GIVE THE CDC HEALTH SCREENING', base: false, director: false, actions: ['test-start:health'], hide: '[data-test="health"] > :not([data-fold^="test-input"])' },
  { id: 'testinput', label: 'INPUT TEST RESULTS FROM ANOTHER TERMINAL', base: false, director: true,
    forms: ['test-input-special', 'test-input-health'], hide: '[data-fold^="test-input"]' },
  { group: 'CODEX' },
  { id: 'codex', label: 'ADD, EDIT AND REMOVE ENTRIES', base: false, director: true, actions: ['codex-add', 'annex-codexedit'] },
  { id: 'inbox', label: 'INTEL INBOX: ACCEPT OR DISCARD REPORTS', base: false, director: true, actions: ['inbox-accept', 'inbox-discard'] },
  { id: 'souvenir', label: 'SAVE SOUVENIR FILES (CODEX ENTRIES AND SERVICE RECORDS)', base: false, director: true,
    actions: ['record-gif', 'record-page'], hide: '[data-action="record-gif"], [data-action="record-page"]' },
  { id: 'codexfile', label: 'SAVE AND LOAD CODEX FILES', base: null, director: true, actions: ['codex-export'], inputs: ['codexfile'] }, // the file holds the real text of hidden fields
  { group: 'MAP' },
  { id: 'mapedit', label: 'CHANGE THE MAP AND WAYPOINTS', base: false, director: true,
    actions: ['map-download', 'map-remove', 'wp-add', 'wp-cancel', 'wp-rename', 'wp-remove'], inputs: ['mapfile'],
    hide: '[data-action^="wp-"], .panel:has(> [data-action="map-download"])' },
  { group: 'TERMINAL' },
  { id: 'operator', label: 'CHANGE THE TERMINAL OPERATOR (NAME, RANK, DEPARTMENT)', base: false, director: true, forms: ['operator'], hide: '[data-fold="set-operator"]' },
  // No actions listed: canArrange() in app.js decides, so the [CLASSIFIED] page stays arrangeable in [CLASSIFIED] mode.
  { id: 'arrange', label: 'ARRANGE PAGES: ORDER OF SECTIONS AND TILES (NOT THE TABS)', base: false, director: true },
  { id: 'training', label: 'ENTER TRAINING SIMULATION', base: false, director: false, actions: ['env:training'], hide: '[data-env="training"]' },
  { id: 'demo', label: 'ENTER DEMO MODE AND RESET ITS SAMPLE DATA', base: true, director: true, actions: ['env:demo', 'reset-demo'], hide: '[data-env="demo"], [data-action="reset-demo"]' },
  { id: 'display', label: 'DISPLAY SETTINGS', base: true, director: true,
    actions: ['theme', 'color', 'contrast', 'scanlines', 'glow', 'roll', 'gfx-preset', 'curve', 'bootpref', 'wear', 'helpmarks', 'immersion', 'defaults-apply', 'fullscreen'], inputs: ['distortion', 'wave'],
    hide: '[data-fold="set-display"]' },
  { id: 'sounds', label: 'SOUND SETTINGS', base: true, director: true,
    actions: ['sound-master', 'sound-toggle', 'sound-test'], inputs: ['sound-volume', 'sound-hum', 'sound-crunch'], hide: '[data-fold="set-sounds"]' },
];
export const PERM_MODES = ['base', 'director'];
const byId = Object.fromEntries(PERMS.filter((p) => p.id).map((p) => [p.id, p]));

/** Is it ticked? saved holds only what was changed: { base: { id: true }, director: {} }. */
export function allowed(saved, mode, id) {
  const p = byId[id];
  if (!p || !PERM_MODES.includes(mode) || p[mode] == null) return false;
  const v = saved?.[mode]?.[id];
  return typeof v === 'boolean' ? v : p[mode];
}

/** The saved list after one tick. Anything back at its original setting is left out. */
export function withTick(saved, mode, id, on) {
  const out = Object.fromEntries(PERM_MODES.map((m) => [m, Object.fromEntries(Object.keys(byId)
    .filter((k) => byId[k][m] != null && allowed(saved, m, k) !== byId[k][m]).map((k) => [k, allowed(saved, m, k)]))]));
  if (!PERM_MODES.includes(mode) || byId[id]?.[mode] == null) return out;
  if (on === byId[id][mode]) delete out[mode][id];
  else out[mode][id] = !!on;
  return out;
}

const find = (kind, name) => PERMS.find((p) => p[kind]?.includes(name))?.id;
/** Which permission a button, form, input or screen needs, if any. */
export const needForAction = (action, { decision, env, test } = {}) => find('actions', action)
  ?? (decision ? find('actions', `${action}:${decision}`) : undefined) ?? (env ? find('actions', `${action}:${env}`) : undefined)
  ?? (test ? find('actions', `${action}:${test}`) : undefined);
export const needForForm = (form) => find('forms', form);
export const needForInput = (input) => find('inputs', input);
