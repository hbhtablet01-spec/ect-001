// TUTORIAL: two guided tours of the terminal, each switched on and off in
// SETTINGS → TUTORIAL (or on HELP). PARTIAL covers the five everyday jobs;
// FULL visits every page. A box at the bottom of the screen explains one thing
// at a time and points at it with a dashed outline; the terminal stays usable
// while it is open. Progress is remembered on this tablet, so closing the app
// picks up where it left off.
//
// Each step: page (the tab it belongs to), title, text (plain text), target (CSS
// selectors tried in order; the first one on screen is outlined. A drop-down taller
// than the screen outlines only its heading, so nothing needs scrolling), need (a
// PERMS id, or a list of them: the step is skipped when all of them are turned off
// in the current mode), warn (optional: a caution line shown under the text).
// A step is also skipped when its page is not SHOWN in this mode (PERMISSIONS page →
// PAGES). The [CLASSIFIED] step stays while its tab is there, to explain the padlock.
// Never mention what [CLASSIFIED] holds: the tour is seen by everyone.

const NAV_TARGET = ['nav.main'];

const PARTIAL = [
  { page: 'home', title: 'WELCOME', target: NAV_TARGET,
    text: 'This tour walks through the five everyday jobs. The pages are the buttons along the top. Press NEXT to go on, BACK to go back, or END TOUR to stop. You can keep using the terminal while this box is open.' },
  { page: 'contractors', title: '1. REGISTER', target: ['[data-form="register"]'],
    text: 'Everyone who wants work signs up here. Type their callsign (never a real name), pick an icon and press REGISTER. Each one gets an ID (CTR-0001…): search by it or by callsign to find them later.' },
  { page: 'missions', title: '2. MAKE A MISSION', target: ['[data-fold="generator"]'], need: 'generate',
    text: 'Leave the filters on ANY, or narrow them down, then press GENERATE. The new mission appears just below. Read it: PUBLISH TO BOARD puts it up, REGENERATE makes another one, DISCARD throws it away.' },
  { page: 'missions', title: 'THE MISSION BOARD', target: ['[data-fold="bounties"]', '[data-fold="board"]'],
    text: 'Published missions wait here. OPEN BOUNTIES are for anyone: when someone brings the goods in, press CASH IN. RANKED MISSIONS go to one contractor who holds the rank; you can assign them right here or on the ASSIGN page.' },
  { page: 'assign', title: '3. ASSIGN', target: ['[data-form="assign"]'],
    text: 'Pick the contractor and a ranked mission, then press CONFIRM ASSIGNMENT. Read them the briefing that appears: what to do, what to bring back, and what they will be paid.' },
  { page: 'review', title: '4. REVIEW', target: ['#view .card', '#view h1'],
    text: 'When they come back, find their mission here and go through the CHECK list. APPROVE pays them, FAILED closes it with no reward. Not done yet? Just leave it open. If someone else brought it in, pick that person under COMPLETED BY first: they get paid instead.' },
  { page: 'ledger', title: '5. PAY', target: ['#view .panel:has([data-action="paid"])', '#view > .panel:nth-of-type(2)'],
    text: 'Everything owed waits here. Hand over the caps or items, then press MARK PAID.' },
  { page: 'settings', title: 'SAVE A BACKUP', target: ['[data-fold="set-safety"]'],
    text: 'Records live only on this tablet. Every 2 hours, open DATA BACKUP and press SAVE BACKUP FILE NOW. The file goes to the Downloads folder.' },
  { page: 'help', title: 'PARTIAL TOUR COMPLETE', target: ['[data-fold="help-five"]'],
    text: 'Register, make a mission, assign, review, pay. These five steps are also written here on HELP. Tap any ? beside a heading to learn what that section does. Turn a tour back on any time under SETTINGS → TUTORIAL, or on this page.' },
];

const FULL = [
  { page: 'home', title: 'WELCOME', target: NAV_TARGET,
    text: 'This tour visits every page of the terminal. The pages are the buttons along the top. Press NEXT to go on, BACK to go back, or END TOUR to stop. You can keep using the terminal while this box is open.' },
  { page: 'home', title: 'COMMAND: THE STATUS BOARD', target: ['#view .grid'],
    text: 'Missions on the board, contractors out on missions, missions completed, and rewards still owed, at a glance.' },
  { page: 'home', title: 'QUICK ACTIONS', target: ['#view .panel.quick'],
    text: 'Shortcuts to the everyday jobs. The numbers in brackets show how many are waiting for you.' },
  { page: 'contractors', title: 'REGISTER A CONTRACTOR', target: ['[data-form="register"]'],
    text: 'Type a callsign (never a real name), an affiliation if they have one, pick an icon (or upload a picture), and press REGISTER. Each one gets an ID (CTR-0001…) to find them by.' },
  { page: 'contractors', title: 'CONTRACTORS ON FILE', target: ['#view > div.panel', '#view h1'],
    text: 'Everyone registered, with rank, karma and how many missions they hold. Search by callsign or ID. OPEN shows their service record: rank, rewards earned and owed, commendations, test results, officer notes and mission history.' },
  { page: 'leaderboard', title: 'LEADERBOARD', target: ['#view h1'],
    text: 'The top contractors on each board: missions, rewards, rank, bounties, commendations and S.P.E.C.I.A.L. Pick a board with the buttons. It is worked out from the records, so there is nothing to update by hand.' },
  { page: 'missions', title: 'THE MISSION GENERATOR', target: ['[data-fold="generator"]'], need: 'generate',
    text: 'Choose a category, difficulty, time and who can do it, or leave them on ANY, then press GENERATE. ALWAYS FINISHABLE ONLY skips missions that need caps, items or trading. The same core mission is never made twice in an event unless ALLOW REPEATS is ticked.' },
  { page: 'missions', title: 'READING A MISSION', target: ['#draft .card', '[data-fold="bounties"] .card', '[data-fold="board"] .card', '[data-fold="generator"]'],
    text: 'Each mission card shows who can do it, its kind, difficulty and rough time, then the objective, what to bring back, and the checklist you will use on REVIEW. Missions that depend on caps or items carry an IF NOT POSSIBLE task. A new one is only a proposal until you press PUBLISH TO BOARD.' },
  { page: 'missions', title: 'CHAIN MISSIONS', target: ['[data-fold="chains"] > summary'], need: 'generate',
    text: 'Story missions in several parts. Starting one posts part 1; when a contractor\'s part is approved, the next part unlocks just for them.' },
  { page: 'missions', title: 'WRITE A MISSION BY HAND', target: ['[data-fold="manual"] > summary'], need: 'manual',
    text: 'For a mission of your own: title, objective, what to bring back and a checklist. It goes on the board when you press PUBLISH.' },
  { page: 'missions', title: 'OPEN BOUNTIES', target: ['[data-fold="bounties"]'],
    text: 'Anyone may go after these, whatever their rank, without signing up. The first one to bring the goods in is paid with CASH IN, and the bounty closes. Someone not registered yet can be added right there.' },
  { page: 'missions', title: 'RANKED MISSIONS', target: ['[data-fold="board"]'],
    text: 'These go to one contractor holding the listed rank or higher. ASSIGN TO hands one out right here. WITHDRAW takes a mission off the board, and WHO CAN DO IT changes its rank or turns it into an open bounty.' },
  { page: 'assign', title: 'QUICK ASSIGNMENT', target: ['[data-form="assign"]'],
    text: 'Pick the contractor and a ranked mission, then CONFIRM ASSIGNMENT. Ranks that are too low are greyed out. Their reward is locked in now, so later setting changes never change what they were promised. Read them the briefing that appears.' },
  { page: 'review', title: 'COMPLETION REVIEW', target: ['#view .card', '#view h1'],
    text: 'Everyone out on a mission. When the goods come in, check them against the CHECK list. APPROVE pays, FAILED closes it with no reward. Not done yet? Just leave it open. If someone else delivered it (they took it from them), pick that person under COMPLETED BY: they get paid instead.' },
  { page: 'ledger', title: 'REWARDS OWED', target: ['#view .panel:has([data-action="paid"])', '#view > .panel:nth-of-type(2)'],
    text: 'Physical rewards earned but not handed over yet. Hand them over, then press MARK PAID.' },
  { page: 'ledger', title: 'TOTALS THIS EVENT', target: ['#view > .panel:nth-of-type(1)'],
    text: 'How much of each reward has been given out, compared with any budget that was set.' },
  { page: 'map', title: 'FIELD MAP', target: ['.map-panel', '#view > .panel'],
    text: 'The field map in the terminal\'s colors. Use + and − to zoom and drag to move around. Up to five numbered WAYPOINTS can be placed on it, for example where something is hidden.' },
  { page: 'codex', title: 'THE CODEX', target: ['#view .panel:has([data-input="codexsearch"])', '#view h1'],
    text: 'Background files on the people, factions, places and things of the wasteland. Search, or pick a category, then tap an entry to read it. When a mission names a Codex entry, its picture shows on the mission.' },
  { page: 'testing', title: 'TESTING', target: ['#view > .panel:nth-of-type(2)', '#view h1'],
    text: 'Two CDC questionnaires a contractor answers on the terminal. Pick their callsign, then start the G.O.A.T. (a S.P.E.C.I.A.L. score and a suggested job) or the CDC HEALTH SCREENING (an official diagnosis). Results go on their service record. Which tests this mode may give is set by the developer.' },
  { page: 'classified', title: '[CLASSIFIED]', target: ['#view h1', '#view > .panel'],
    text: 'Restricted: it opens with the DIRECTOR code. Any tab with a padlock works the same way. Nothing on it is needed for everyday running.' },
  { page: 'settings', title: 'ACCESS MODE', target: ['[data-fold="set-access"]'],
    text: 'BASIC is the everyday mode and needs no code: use it when you hand the tablet to someone else. DIRECTOR is your own mode and needs your DIRECTOR code. A tab with a padlock also asks for that code.' },
  { page: 'settings', title: 'PRACTICE: TRAINING AND DEMO', target: ['[data-fold="set-environment"]'], need: ['training', 'demo'],
    text: 'ENTER TRAINING SIMULATION opens a completely separate practice copy: nothing done there touches the real records. DEMO MODE is filled with made-up records for showing the terminal off. RETURN TO LIVE goes back.',
    warn: 'WARNING: In LIVE, every change is made to the real records and overwrites them. Practice in TRAINING or DEMO instead.' },
  { page: 'settings', title: 'DATA BACKUP', target: ['[data-fold="set-safety"]'],
    text: 'Records live only on this tablet. Every 2 hours, press SAVE BACKUP FILE NOW. The file goes to the Downloads folder: copy it off the tablet too.' },
  { page: 'settings', title: 'DISPLAY', target: ['[data-fold="set-display"] > summary'], need: 'display',
    text: 'Text color, contrast color, daylight mode for bright sun, and the screen effects. If the terminal feels slow, pick a lower GRAPHICS QUALITY. A− and A+ at the top of every page change the text size.' },
  { page: 'settings', title: 'SOUNDS', target: ['[data-fold="set-sounds"] > summary'], need: 'sounds',
    text: 'Turn sound effects on or off, set the volume, and choose which sounds play.' },
  { page: 'summary', title: 'EVENT SUMMARY', target: ['#view h1'],
    text: 'Totals for the event: who took part, missions finished, rewards handed out and the most active contractors. COPY SUMMARY gives plain text to share.' },
  { page: 'help', title: 'HELP', target: ['[data-fold="help-five"]'],
    text: 'The five everyday jobs, more on bounties, ranks and intel, keeping data safe, and a glossary. Tap any ? beside a heading anywhere in the terminal to learn what that section does.' },
  { page: 'help', title: 'FULL TOUR COMPLETE', target: ['[data-tour-panel]'],
    text: 'That is the whole terminal. Turn a tour back on any time here or under SETTINGS → TUTORIAL. PARTIAL covers just the five everyday jobs.' },
];

export const TOURS = {
  partial: { label: 'PARTIAL TOUR', note: 'The five everyday jobs: register, make a mission, assign, review, pay.', steps: PARTIAL },
  full: { label: 'FULL TOUR', note: 'Every page of the terminal, one thing at a time.', steps: FULL },
};
export const TOUR_KINDS = Object.keys(TOURS);

/**
 * The steps of a tour this mode can follow. can(id): is that permission on?
 * page(id): 'shown', 'classified' or 'hidden' for this mode. Steps for anything turned
 * off, or on a page that is not shown, are left out.
 */
export function tourSteps(kind, can = () => true, page = () => 'shown') {
  const ok = (need) => !need || [need].flat().some((n) => can(n));
  const seen = (s) => page(s.page) === 'shown' || (s.page === 'classified' && page(s.page) === 'classified');
  return (TOURS[kind]?.steps ?? []).filter((s) => ok(s.need) && seen(s));
}

/** A step number kept inside the tour (for a tour that got shorter after a mode change). */
export const clampStep = (i, n) => Math.max(0, Math.min(n - 1, Number.isInteger(i) ? i : 0));
