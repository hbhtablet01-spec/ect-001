// DEMO MODE: a third, separate database filled with made-up records, for showing
// what the terminal does. Built with the same store calls an officer would use,
// so everything in it behaves like real data. Callsigns are invented.
import { generateMission, chainStepMission, CHAINS } from './generator.js';
import { suggestedMinRank } from './economy.js';

const PEOPLE = [
  ['VULTURE', 'Enclave CDC', 'skull'], ['MAGPIE', 'Free Wastelanders', 'bottlecap'], ['RUST', 'Scrappers Union', 'gear'],
  ['NIGHTJAR', '', 'gasmask'], ['COPPERHEAD', 'Free Wastelanders', 'bolt'], ['ASH', '', 'radiation'],
  ['DOC HOLLOW', 'Enclave CDC', 'syringe'], ['STRAY', '', 'paw'],
];
const DIFFS = ['easy', 'standard', 'hard'];

// One sample entry for each Codex category. Invented; nothing from outside the game.
// Some carry a karma level and a [CLASSIFIED] directive, to show both off.
// icon: drawn from the contractor icons (src/insignia.js) as its picture; none = the usual placeholder.
export const DEMO_CODEX = [
  { id: 'DEMO-crowe', category: 'ENCLAVE PERSONNEL', name: 'MAJOR ELLIS CROWE', title: 'Field Commander, CDC Detachment', affiliation: 'Enclave CDC', status: 'Under review', classified: ['status'], karma: 'evil',
    description: 'Runs the CDC field post and signs every requisition. Known for paying on time and remembering who did not deliver.' },
  { id: 'DEMO-marge', category: 'WASTELANDERS', name: 'OLD MARGE', title: 'Trader, east road', affiliation: 'Independent', status: 'Active', karma: 'good', directive: 'ASSIST',
    description: 'Trades anything for anything. Buys scrap at fair prices and sells information at unfair ones. Will not deal with anyone who has robbed her.' },
  { id: 'DEMO-scrappers', category: 'FACTIONS', name: 'THE SCRAPPERS UNION', title: 'Salvage crews', affiliation: 'Scrappers Union', status: 'Neutral', icon: 'gear', karma: 'neutral', directive: 'SABOTAGE',
    description: 'Salvage crews who strip anything left standing. They sell to whoever pays and hold grudges against whoever does not.' },
  { id: 'DEMO-kilo', category: 'LOCATIONS', name: 'RELAY STATION KILO', title: 'Abandoned signal relay', affiliation: 'Contested', status: 'Unsecured', icon: 'crosshair', directive: 'COMMANDEER',
    description: 'A burned-out relay on the high ground. Good sight lines, one way in. Whoever holds it sees the whole valley.' },
  { id: 'DEMO-canister', category: 'ITEMS & TECHNOLOGY', name: 'SAMPLE CANISTER', title: 'CDC specimen container', affiliation: 'Enclave CDC', status: 'Several in circulation', icon: 'syringe',
    description: 'A marked steel canister for carrying specimens. The CDC pays for every one returned, full or empty.' },
  { id: 'DEMO-graycough', category: 'CREATURES & CONTAGIONS', name: 'THE GRAY COUGH', title: 'Respiratory contagion', affiliation: 'N/A', status: 'Spreading', icon: 'biohazard', directive: 'SECURE',
    description: 'Starts as a dry cough and gray skin around the eyes. The CDC wants samples from anyone showing signs, and wants the sick kept apart.' },
  { id: 'DEMO-tower', category: 'HISTORY & LORE', name: 'THE NIGHT THE TOWER FELL', title: 'Local legend', affiliation: 'N/A', status: 'Disputed', icon: 'bolt', directive: 'MISINFORM',
    description: 'Every faction tells it differently: a raid, a fire, an accident. All agree the relay tower came down in one night and nobody claimed it.' },
];

/** Fills the (already selected) sample Codex. save/clear come from codex.js; picture(icon) returns a data URL or null. */
export async function seedDemoCodex({ save, clear, picture = async () => null }) {
  await clear();
  for (const { icon, ...e } of DEMO_CODEX) await save({ ...e, pic: icon ? await picture(icon) : null, inMissions: true });
}

/**
 * Erases this database and fills it with the demonstration records. The store must be the DEMO one.
 * Fixed seeds, so every demonstration starts the same (given the same sample Codex).
 */
export async function seedDemo(store) {
  if (store.env !== 'demo') throw new Error('DEMO DATA GOES ONLY IN DEMO MODE');
  await store.wipeAll();
  const s = await store.settings();
  s.eventName = 'DEMONSTRATION';
  s.economy.budget = Object.fromEntries(Object.keys(s.economy.budget ?? {}).map((k) => [k, null]));
  await store.saveSettings(s);

  const who = {};
  for (const [callsign, affiliation, icon] of PEOPLE) who[callsign] = (await store.registerContractor({ callsign, affiliation, icon })).id;

  let seed = 9100;
  const publish = async (bounty) => {
    for (let tries = 0; tries < 40; tries++) {
      seed += 1;
      const opts = await store.generatorOptions().catch(() => ({}));
      const r = generateMission({ ...opts, seed, difficulty: DIFFS[seed % 3], bountyOnly: bounty, allowRepeats: tries > 20 });
      if (r.error || (bounty && (r.mission.issued || r.mission.chain))) continue;
      const access = bounty ? { access: 'open', minRank: 0 } : { access: 'ranked', minRank: suggestedMinRank(s.economy, r.mission.difficulty) };
      return store.createMission({ ...r.mission, ...access });
    }
    throw new Error('DEMO: COULD NOT GENERATE MISSIONS');
  };
  // Ranked missions stay on the board for others, so a handful is shared out in turn.
  const board = [];
  for (let i = 0; i < 6; i++) board.push(await publish(false));
  let next = 0;
  const job = async (to, decision = null, { by = null, note = '' } = {}) => {
    let a = null;
    for (let i = 0; i < board.length && !a; i++) { // a one-of-a-kind mission is off the board while held
      a = await store.assign(board[next++ % board.length].id, who[to], { override: true }).catch(() => null);
    }
    if (!a) { board.push(await publish(false)); a = await store.assign(board.at(-1).id, who[to], { override: true }); }
    if (decision) await store.review(a.id, decision, note, { completedBy: by ? who[by] : null });
    return a;
  };

  // Finished work: VULTURE is the veteran, MAGPIE hunts bounties, RUST delivered NIGHTJAR's contract.
  for (let i = 0; i < 5; i++) await job('VULTURE', 'approve', { note: 'Delivered in full.' });
  for (let i = 0; i < 3; i++) await store.cashIn((await publish(true)).id, who.MAGPIE);
  await job('NIGHTJAR', 'approve', { by: 'RUST', note: 'Recovered from another crew.' });
  await job('COPPERHEAD', 'fail', { note: 'Deliverable lost in the field.' });
  const chain = await store.createMission(chainStepMission(CHAINS[0].id, 0, 8800, await store.generatorOptions().catch(() => ({}))));
  const part1 = await store.assign(chain.id, who.COPPERHEAD, { override: true });
  await store.review(part1.id, 'approve', 'Chain part 1 done.'); // part 2 is now reserved for COPPERHEAD

  // Still open: something for REVIEW, including one sent back for revision.
  await job('VULTURE');
  await job('MAGPIE');
  await job('ASH');
  const back = await job('NIGHTJAR');
  await store.review(back.id, 'revise', 'Photo too dark to make out. Bring a clearer one.');

  // Two open bounties left on the board for anyone.
  for (let i = 0; i < 2; i++) await publish(true);

  // Some rewards already handed over, and a commendation written by hand.
  const owed = (await store.all('ledger')).filter((e) => e.physical && !e.paidAt);
  for (const e of owed.slice(0, Math.ceil(owed.length / 2))) await store.markPaid(e.id);
  await store.commend(who['DOC HOLLOW'], { name: 'FIELD TRIAGE UNDER FIRE', text: 'Kept the checkpoint crew standing through a raid.' });
  await store.updateContractor(who.STRAY, { notes: 'Walked in from the east road. Wants work, has no gear.' });
}
