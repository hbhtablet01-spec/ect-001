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

/** Erases this database and fills it with the demonstration records. The store must be the DEMO one. */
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
  const chain = await store.createMission(chainStepMission(CHAINS[0].id, 0, undefined, await store.generatorOptions().catch(() => ({}))));
  const part1 = await store.assign(chain.id, who.COPPERHEAD, { override: true });
  await store.review(part1.id, 'approve', 'Chain part 1 done.'); // part 2 is now reserved for COPPERHEAD

  // Still open: something for REVIEW, including one sent back for revision.
  await job('VULTURE');
  await job('MAGPIE');
  await job('ASH');
  const back = await job('NIGHTJAR');
  await store.review(back.id, 'revise', 'Seal on the container was broken. Bring a sealed one.');

  // Two open bounties left on the board for anyone.
  for (let i = 0; i < 2; i++) await publish(true);

  // Some rewards already handed over, and a commendation written by hand.
  const owed = (await store.all('ledger')).filter((e) => e.physical && !e.paidAt);
  for (const e of owed.slice(0, Math.ceil(owed.length / 2))) await store.markPaid(e.id);
  await store.commend(who['DOC HOLLOW'], { name: 'FIELD TRIAGE UNDER FIRE', text: 'Kept the checkpoint crew standing through a raid.' });
  await store.updateContractor(who.STRAY, { notes: 'Walked in from the east road. Wants work, has no gear.' });
}
