import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { Store } from '../src/store.js';
import { generateMission, chainStepMission } from '../src/generator.js';
import { balances } from '../src/economy.js';
import { TEMPLATES } from '../src/content.js';

async function fresh(env = 'live', idb = new IDBFactory()) {
  return { store: await new Store(env, idb).open(), idb };
}
// A plain mission with no reward sheet (like a hand-written one), so rewards use the per-difficulty table.
const gen = (seed, difficulty = 'hard') => {
  const { score, tier, single, ...m } = generateMission({ seed, difficulty }).mission;
  return m;
};

test('full lifecycle: register, create, assign, approve, pay', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'ghost' });
  assert.equal(c.id, 'CTR-0001'); assert.equal(c.callsign, 'GHOST');
  const m = await store.createMission(gen(1));
  assert.equal(m.id, 'OP-0001');
  const a = await store.assign(m.id, c.id);
  assert.deepEqual(a.reward, { chits: 3, merit: 4, caps: 1 });
  await store.review(a.id, 'approve', 'good work');
  const ledger = await store.all('ledger');
  assert.equal(ledger.length, 3);
  const chitEntry = ledger.find((e) => e.currencyId === 'chits');
  await store.markPaid(chitEntry.id);
  const b = balances(await store.all('ledger'))['CTR-0001'];
  assert.deepEqual(b.chits, { earned: 3, paid: 3, owed: 0 });
  assert.deepEqual(b.caps, { earned: 1, paid: 0, owed: 1 });
  assert.equal(b.merit.earned, 4);
});

test('approving twice never pays twice', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const m = await store.createMission(gen(2));
  const a = await store.assign(m.id, c.id);
  const results = await Promise.allSettled([store.review(a.id, 'approve'), store.review(a.id, 'approve')]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  await assert.rejects(store.review(a.id, 'approve'), /ALREADY APPROVED/);
  const ledger = await store.all('ledger');
  assert.equal(ledger.length, Object.keys(a.reward).length);
});

test('paying twice is blocked', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const a = await store.assign((await store.createMission(gen(3))).id, c.id);
  await store.review(a.id, 'approve');
  const [e] = (await store.all('ledger')).filter((x) => x.physical);
  await store.markPaid(e.id);
  await assert.rejects(store.markPaid(e.id), /ALREADY PAID/);
});

test('reward is frozen at assignment even if settings change later', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const a = await store.assign((await store.createMission(gen(4))).id, c.id);
  const s = await store.settings();
  s.economy.currencies[0].amounts.hard = 99;
  await store.saveSettings(s);
  await store.review(a.id, 'approve');
  const chits = (await store.all('ledger')).find((e) => e.currencyId === 'chits');
  assert.equal(chits.amount, 3);
});

test('active assignment limit', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  for (let i = 0; i < 2; i++) await store.assign((await store.createMission(gen(10 + i, 'easy'))).id, c.id);
  const m3 = await store.createMission(gen(20, 'easy'));
  await assert.rejects(store.assign(m3.id, c.id), /ACTIVE LIMIT/);
  await store.assign(m3.id, c.id, { override: true });
});

test('caps budget blocks over-promising', async () => {
  const { store } = await fresh();
  const s = await store.settings(); s.economy.budget.caps = 1; s.maxActivePerContractor = 10;
  await store.saveSettings(s);
  const c = await store.registerContractor({ callsign: 'A' });
  const a = await store.assign((await store.createMission(gen(30))).id, c.id);
  await store.review(a.id, 'approve');
  await assert.rejects(store.assign((await store.createMission(gen(31))).id, c.id), /BUDGET/);
});

test('NEEDS REVISION is gone; fail and cancel close it without reward', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const a = await store.assign((await store.createMission(gen(40, 'easy'))).id, c.id);
  await assert.rejects(store.review(a.id, 'revise', 'add a slogan'), /bad decision/);
  await store.review(a.id, 'fail');
  assert.equal((await store.all('ledger')).length, 0);
});

test('chain approval unlocks next step reserved for that contractor', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const other = await store.registerContractor({ callsign: 'B' });
  const m = await store.createMission(chainStepMission('health-levy', 0, 5));
  const a = await store.assign(m.id, c.id);
  const { unlocked } = await store.review(a.id, 'approve');
  assert.equal(unlocked.chain.step, 1);
  assert.equal(unlocked.reservedFor, c.id);
  await assert.rejects(store.assign(unlocked.id, other.id), /RESERVED/);
  await store.assign(unlocked.id, c.id);
});

test('live and training are fully separate', async () => {
  const idb = new IDBFactory();
  const live = await new Store('live', idb).open();
  const train = await new Store('training', idb).open();
  await train.registerContractor({ callsign: 'TEST DUMMY' });
  assert.equal((await live.all('contractors')).length, 0);
  assert.equal((await train.all('contractors')).length, 1);
});

test('backup round trip restores everything', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const a = await store.assign((await store.createMission(gen(50))).id, c.id);
  await store.review(a.id, 'approve');
  const backup = JSON.parse(JSON.stringify(await store.exportData()));
  const { store: other } = await fresh();
  assert.equal((await other.checkBackup(backup)).ok, true);
  await other.restore(backup);
  for (const s of ['contractors', 'missions', 'assignments', 'ledger']) {
    assert.deepEqual(await other.all(s), await store.all(s), s);
  }
  // Counters restored too: next ID continues, not restarting at 0001.
  assert.equal((await other.registerContractor({ callsign: 'B' })).id, 'CTR-0002');
});

test('damaged, wrong-environment or junk backups are rejected without changes', async () => {
  const { store } = await fresh();
  await store.registerContractor({ callsign: 'KEEP ME' });
  const good = JSON.parse(JSON.stringify(await store.exportData()));
  const tampered = structuredClone(good); tampered.data.contractors[0].callsign = 'HACKED';
  await assert.rejects(store.restore(tampered), /damaged/);
  const wrongEnv = structuredClone(good); wrongEnv.environment = 'training';
  await assert.rejects(store.restore(wrongEnv), /TRAINING/);
  await assert.rejects(store.restore({ hello: 1 }), /Not an ECT backup/);
  assert.equal((await store.all('contractors'))[0].callsign, 'KEEP ME');
});

test('new event clears people and rewards but keeps mission library and settings', async () => {
  const { store } = await fresh();
  const s = await store.settings(); s.maxActivePerContractor = 5; await store.saveSettings(s);
  const c = await store.registerContractor({ callsign: 'A' });
  const m = await store.createMission(gen(60));
  const a = await store.assign(m.id, c.id);
  await store.review(a.id, 'approve');
  await store.startNewEvent('REV 2027');
  assert.equal((await store.all('contractors')).length, 0);
  assert.equal((await store.all('ledger')).length, 0);
  assert.equal((await store.all('assignments')).length, 0);
  assert.equal((await store.all('missions')).length, 1);
  const after = await store.settings();
  assert.equal(after.maxActivePerContractor, 5);
  assert.equal(after.eventName, 'REV 2027');
  assert.equal((await store.registerContractor({ callsign: 'B' })).id, 'CTR-0001');
});

test('blank callsign and invalid missions are refused', async () => {
  const { store } = await fresh();
  await assert.rejects(store.registerContractor({ callsign: '  ' }), /CALLSIGN/);
  await assert.rejects(store.createMission({ title: 'X' }), /MISSION REJECTED/);
});

test('stress: 500 contractors and 2000 assignments', async () => {
  const { store } = await fresh();
  const s = await store.settings(); s.maxActivePerContractor = 100; s.economy.budget = {}; await store.saveSettings(s);
  const t0 = Date.now();
  const cs = [];
  for (let i = 0; i < 500; i++) cs.push(await store.registerContractor({ callsign: `C${i}` }));
  const ms = [];
  for (let i = 0; i < 40; i++) ms.push(await store.createMission(gen(1000 + i, 'easy')));
  for (let i = 0; i < 2000; i++) await store.assign(ms[i % 40].id, cs[Math.floor(i / 4)].id);
  assert.equal((await store.all('assignments')).length, 2000);
  console.log(`  stress time: ${Date.now() - t0} ms`);
});

test('deleting a contractor removes their record, cancels active work, keeps history and owed rewards', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'gone', notes: 'private note' });
  const keep = await store.registerContractor({ callsign: 'stays' });
  const m1 = await store.createMission(gen(11));
  const m2 = await store.createMission(gen(12));
  const done1 = await store.assign(m1.id, c.id);
  await store.review(done1.id, 'approve');
  const active = await store.assign(m2.id, c.id);
  await store.assign(m2.id, keep.id);
  const r = await store.deleteContractor(c.id);
  assert.equal(r.canceled, 1);
  assert.equal(await store.get('contractors', c.id), undefined);
  assert.ok(await store.get('contractors', keep.id));
  const as = await store.all('assignments');
  assert.equal(as.find((a) => a.id === active.id).status, 'cancelled');
  assert.equal(as.find((a) => a.id === done1.id).status, 'approved');
  assert.ok((await store.all('ledger')).some((e) => e.contractorId === c.id), 'ledger entries kept');
  await assert.rejects(store.deleteContractor(c.id), /NOT FOUND/);
});

test('someone else can complete a mission and gets paid instead', async () => {
  const { store } = await fresh();
  const courier = await store.registerContractor({ callsign: 'COURIER' });
  const thief = await store.registerContractor({ callsign: 'THIEF' });
  const m = await store.createMission(chainStepMission('health-levy', 0, 5));
  const a = await store.assign(m.id, courier.id);
  const { assignment, unlocked } = await store.review(a.id, 'approve', '', { completedBy: thief.id });
  assert.equal(assignment.completedBy, thief.id);
  const ledger = await store.all('ledger');
  assert.ok(ledger.length > 0);
  assert.ok(ledger.every((e) => e.contractorId === thief.id));
  assert.equal(unlocked.reservedFor, thief.id);
  await assert.rejects(store.review(a.id, 'approve', '', { completedBy: 'CTR-9999' }), /ALREADY/);
});

test('unknown completing contractor is rejected and nothing is paid', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const m = await store.createMission(generateMission({ seed: 3 }).mission);
  const a = await store.assign(m.id, c.id);
  await assert.rejects(store.review(a.id, 'approve', '', { completedBy: 'CTR-9999' }), /NOT FOUND/);
  assert.equal((await store.all('ledger')).length, 0);
  assert.equal((await store.get('assignments', a.id)).status, 'assigned');
});

test('published missions keep fallback, prep and reward sheet', async () => {
  const { store } = await fresh();
  for (let seed = 1; seed <= 40; seed++) {
    const g = generateMission({ seed }).mission;
    const m = await store.createMission(g);
    for (const k of ['needs', 'fallback', 'prep', 'score', 'tier', 'issued', 'single']) assert.deepEqual(m[k], g[k], `${g.templateId} ${k}`);
  }
});

test('missions damaged by dev-9/dev-10 publishing are repaired on open', async () => {
  const idb = new IDBFactory();
  const store = await new Store('live', idb).open();
  const g = generateMission({ seed: 11, category: 'Bring Caps' }).mission;
  const m = await store.createMission(g);
  const bad = { ...m };
  for (const k of ['needs', 'fallback', 'score', 'tier']) delete bad[k];
  const tx = store.db.transaction('missions', 'readwrite');
  tx.objectStore('missions').put(bad);
  await new Promise((r) => { tx.oncomplete = r; });
  store.close();
  const again = await new Store('live', idb).open();
  const fixed = await again.get('missions', m.id);
  for (const k of ['needs', 'fallback', 'score', 'tier']) assert.deepEqual(fixed[k], g[k], k);
});

const bountyMission = (seed) => ({ ...generateMission({ seed, bountyOnly: true }).mission, access: 'open' });

test('open bounty pays anyone once, ignoring rank and active limit', async () => {
  const { store } = await fresh();
  const s = await store.settings(); s.maxActivePerContractor = 1; await store.saveSettings(s);
  const c = await store.registerContractor({ callsign: 'HUNTER' });
  const busy = await store.createMission({ ...generateMission({ seed: 4 }).mission, minRank: 0 });
  await store.assign(busy.id, c.id);
  const m = await store.createMission(bountyMission(5));
  const { assignment } = await store.cashIn(m.id, c.id);
  assert.equal(assignment.status, 'approved');
  assert.ok((await store.all('ledger')).some((e) => e.assignmentId === assignment.id));
  await assert.rejects(store.cashIn(m.id, c.id), /CLOSED/);
});

test('a double-tapped cash-in only pays once', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'HUNTER' });
  const m = await store.createMission(bountyMission(6));
  const r = await Promise.allSettled([store.cashIn(m.id, c.id), store.cashIn(m.id, c.id)]);
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal((await store.all('assignments')).length, 1);
});

test('open bounties respect the reward budget and cannot be assigned', async () => {
  const { store } = await fresh();
  const s = await store.settings(); s.economy.budget.chits = 0; await store.saveSettings(s);
  const c = await store.registerContractor({ callsign: 'A' });
  const m = await store.createMission(bountyMission(7));
  await assert.rejects(store.assign(m.id, c.id), /OPEN BOUNTY/);
  await assert.rejects(store.cashIn(m.id, c.id), /BUDGET/);
  assert.equal((await store.all('ledger')).length, 0);
  assert.equal((await store.get('missions', m.id)).status, 'available');
});

test('ranked missions need the rank, unless overridden; ranked cannot be cashed in', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'ROOKIE' });
  const m = await store.createMission({ ...generateMission({ seed: 8, category: 'Bring Caps' }).mission, minRank: 5 });
  await assert.rejects(store.assign(m.id, c.id), /RANK TOO LOW: REQUIRES SENIOR OPERATIVE/);
  await assert.rejects(store.cashIn(m.id, c.id), /NOT AN OPEN BOUNTY/);
  await store.assign(m.id, c.id, { override: true });
  const s = await store.settings(); s.economy.ranks.enabled = false; await store.saveSettings(s);
  const d = await store.registerContractor({ callsign: 'NORANKS' });
  await store.assign(m.id, d.id);
});

test('completing enough missions unlocks a ranked mission', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'CLIMBER' });
  const m = await store.createMission({ ...generateMission({ seed: 8, category: 'Bring Caps' }).mission, minRank: 5 });
  for (let i = 0; i < 5; i++) await store.cashIn((await store.createMission(bountyMission(20 + i))).id, c.id);
  await store.assign(m.id, c.id);
});

test('a chain part earned by a low-rank thief is still theirs to take', async () => {
  const { store } = await fresh();
  const a1 = await store.registerContractor({ callsign: 'A' });
  const thief = await store.registerContractor({ callsign: 'B' });
  const m = await store.createMission({ ...chainStepMission('health-levy', 0, 5), minRank: 0 });
  const a = await store.assign(m.id, a1.id);
  const { unlocked } = await store.review(a.id, 'approve', '', { completedBy: thief.id });
  await store.assign(unlocked.id, thief.id);
});

test('chains and issued-item missions cannot be open bounties', async () => {
  const { store } = await fresh();
  await assert.rejects(store.createMission({ ...chainStepMission('health-levy', 0, 5), access: 'open' }), /CHAIN/);
  const x = await store.createMission(generateMission({ seed: 1, category: 'Trade Up' }).mission);
  await assert.rejects(store.setMissionAccess(x.id, { access: 'open' }), /ISSUED/);
});

test('one-of-a-kind missions leave the board while held and return if failed', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const d = await store.registerContractor({ callsign: 'B' });
  const m = await store.createMission(generateMission({ seed: 1, category: 'Recover a Hidden Item' }).mission);
  const a = await store.assign(m.id, c.id);
  await assert.rejects(store.assign(m.id, d.id), /NOT AVAILABLE/);
  await store.review(a.id, 'fail');
  await store.assign(m.id, d.id);
});

test('a held one-of-a-kind mission returns when its holder is deleted or a new event starts', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const m = await store.createMission(generateMission({ seed: 1, category: 'Recover a Hidden Item' }).mission);
  await store.assign(m.id, c.id);
  assert.equal((await store.get('missions', m.id)).status, 'taken');
  await store.deleteContractor(c.id);
  assert.equal((await store.get('missions', m.id)).status, 'available');
  const d = await store.registerContractor({ callsign: 'B' });
  await store.assign(m.id, d.id);
  await store.startNewEvent('NEXT');
  assert.equal((await store.get('missions', m.id)).status, 'available');
});

test('a published generated mission pays its reward sheet, not the table', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const g = generateMission({ seed: 1, category: 'Bring Caps', difficulty: 'hard' }).mission;
  const a = await store.assign((await store.createMission(g)).id, c.id);
  assert.equal(a.reward.merit, 3); // 2 difficulty + 1 risk + 2 value + 1 initiative = 6
  assert.equal(a.reward.chits, 3); // major benefit
});

test('published intel and war plan missions keep their extra fields', async () => {
  const { store } = await fresh();
  const s = await store.settings();
  s.warPlan = { victory: [{ name: 'Fusion Core', need: 3 }], rivals: ['Raiders'] };
  await store.saveSettings(s);
  store.codex = async () => [{ id: 'c1', name: 'JOAN', category: 'WASTELANDERS' }, { id: 'c2', name: 'COL', category: 'ENCLAVE PERSONNEL' }];
  const opts = await store.generatorOptions();
  for (let seed = 0; seed < 60; seed++) {
    const g = generateMission({ seed, ...opts }).mission;
    const m = await store.createMission(g);
    for (const k of ['intel', 'goal', 'vital', 'sponsor', 'refs']) assert.deepEqual(m[k], g[k], `${g.templateId} ${k}`);
  }
});

test('used cores: board and played missions count, unplayed withdrawn ones do not, new event resets', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'A' });
  const m = await store.createMission(bountyMission(30));
  assert.equal((await store.usedCores()).size, 1);
  await store.setMissionStatus(m.id, 'withdrawn');
  assert.equal((await store.usedCores()).size, 0);
  const n = await store.createMission(bountyMission(31));
  await store.cashIn(n.id, c.id);
  assert.equal((await store.usedCores()).size, 1);
  const s = await store.settings(); s.warPlan = { rivals: ['Raiders'] }; await store.saveSettings(s);
  await store.startNewEvent('NEXT');
  assert.equal((await store.usedCores()).size, 0);
  assert.deepEqual((await store.settings()).warPlan.rivals, []);
});

test('goal state: board and held missions are on order, approved ones are delivered; unique goals stay single', async () => {
  const { store } = await fresh();
  const s = await store.settings();
  s.warPlan = { supplies: [{ name: 'Rod', need: 3, scarcity: 'unique' }] };
  await store.saveSettings(s);
  const make = async () => generateMission({ ...(await store.generatorOptions()), templates: TEMPLATES.filter((x) => x.id === 'stockpile') });
  const m = await store.createMission((await make()).mission);
  assert.equal(m.scarcity, 'unique');
  assert.deepEqual(await store.goalState(), { 'supplies|rod': { delivered: 0, onOrder: 1 } });
  assert.ok((await make()).error);
  const c = await store.registerContractor({ callsign: 'A' });
  const a = await store.assign(m.id, c.id, { override: true });
  assert.equal((await store.goalState())['supplies|rod'].onOrder, 1);
  await store.review(a.id, 'fail');
  assert.equal((await store.get('missions', m.id)).status, 'available'); // someone else may take it
  const b = await store.assign(m.id, c.id, { override: true });
  await store.review(b.id, 'approve');
  assert.deepEqual((await store.goalState())['supplies|rod'], { delivered: 1, onOrder: 0 });
});

test('mission kinds with old names are renamed on open, on the board and in assignments', async () => {
  const idb = new IDBFactory();
  const store = await new Store('live', idb).open();
  const c = await store.registerContractor({ callsign: 'OLDTIMER' });
  const m = await store.createMission({ ...generateMission({ seed: 3, category: 'Bring Items' }).mission, minRank: 0 });
  const done = await store.createMission({ ...generateMission({ seed: 5, category: 'Gather Intel' }).mission, minRank: 0 });
  const a = await store.assign(done.id, c.id);
  await store.review(a.id, 'approve', '');
  const tx = store.db.transaction(['missions', 'assignments'], 'readwrite');
  tx.objectStore('missions').put({ ...m, category: 'Specimen Requisition' });
  const old = await new Promise((r) => { tx.objectStore('assignments').get(a.id).onsuccess = (e) => r(e.target.result); });
  tx.objectStore('assignments').put({ ...old, snapshot: { ...old.snapshot, category: 'Field Intelligence' } });
  await new Promise((r) => { tx.oncomplete = r; });
  store.close();
  const again = await new Store('live', idb).open();
  assert.equal((await again.get('missions', m.id)).category, 'Bring Items');
  assert.equal((await again.get('assignments', a.id)).snapshot.category, 'Gather Intel');
  assert.equal((await again.createMission({ ...generateMission({ seed: 2 }).mission, category: 'Asset Capture' })).category, 'Capture Wanted Items');
});

test('edit profile: callsigns may repeat, IDs may not, a new ID carries history, rank set by hand', async () => {
  const { store } = await fresh();
  const s = await store.settings(); s.economy.ranks.enabled = true; await store.saveSettings(s);
  const a = await store.registerContractor({ callsign: 'ghost' });
  const b = await store.registerContractor({ callsign: 'ghost' });
  assert.equal(b.callsign, 'GHOST');
  await assert.rejects(store.editContractor(b.id, { newId: a.id }), /ALREADY IN USE/);
  await assert.rejects(store.editContractor(b.id, { newId: 'bad id!' }), /LETTERS/);
  const m = await store.createMission({ ...gen(1), minRank: 0 });
  const asn = await store.assign(m.id, a.id);
  await store.review(asn.id, 'approve', '');
  const moved = await store.editContractor(a.id, { newId: 'cdc-7', callsign: 'shade' });
  assert.equal(moved.id, 'CDC-7'); assert.equal(moved.callsign, 'SHADE');
  assert.equal(await store.get('contractors', a.id), undefined);
  assert.equal((await store.get('assignments', asn.id)).contractorId, 'CDC-7');
  assert.ok((await store.all('ledger')).every((e) => e.contractorId === 'CDC-7'));
  // the old ID is free again only once no history uses it: here history moved, so it is free
  await store.editContractor(b.id, { newId: a.id });
  // a typed-in ID is skipped by new registrations
  await store.editContractor('CDC-7', { newId: 'CTR-0003' });
  assert.equal((await store.registerContractor({ callsign: 'next' })).id, 'CTR-0004');
  // rank by hand: a high rank lets them take a mission above their earnings
  const levels = (await store.settings()).economy.ranks.levels;
  const top = levels.at(-1).min;
  const hard = await store.createMission({ ...gen(2), minRank: top });
  await assert.rejects(store.assign(hard.id, a.id), /RANK/);
  await store.editContractor(a.id, { rankAdjust: top });
  assert.ok(await store.assign(hard.id, a.id));
  assert.equal((await store.editContractor(a.id, { rankAdjust: 0 })).rankAdjust, undefined);
});

test('contractor: last known location is saved, trimmed and cleared when emptied', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'drifter' });
  let saved = await store.updateContractor(c.id, { location: '  North gate, 14:20  ' });
  assert.equal(saved.location, 'North gate, 14:20');
  saved = await store.updateContractor(c.id, { location: 'x'.repeat(300) });
  assert.equal(saved.location.length, 120);
  saved = await store.updateContractor(c.id, { notes: 'quiet', location: '' });
  assert.ok(!('location' in saved));
  assert.equal(saved.notes, 'quiet');
});

test('assign: ASSIGNED BY is kept on the record when given', async () => {
  const { store } = await fresh();
  const c = await store.registerContractor({ callsign: 'runner' });
  const m1 = await store.createMission(gen(11));
  const m2 = await store.createMission(gen(12));
  const a = await store.assign(m1.id, c.id, { by: '  MAJOR ELLIS CROWE ' });
  assert.equal(a.assignedBy, 'MAJOR ELLIS CROWE');
  const b = await store.assign(m2.id, c.id);
  assert.ok(!('assignedBy' in b));
});

test('lastChangeAt: the newest logged change, null when nothing was done', async () => {
  const { store } = await fresh();
  const before = await store.lastChangeAt();
  await store.registerContractor({ callsign: 'A' });
  const after = await store.lastChangeAt();
  assert.ok(after && (!before || after >= before));
});

test('the Enclave currency is called Credits; old default names are renamed, changed names kept', async () => {
  const { store } = await fresh();
  let s = await store.settings();
  assert.equal(s.economy.currencies.find((c) => c.id === 'chits').name, 'Credits');
  s.economy.currencies.find((c) => c.id === 'chits').name = 'Requisition Chits';
  await store.saveSettings(s);
  assert.equal((await store.settings()).economy.currencies.find((c) => c.id === 'chits').name, 'Credits');
  s = await store.settings();
  s.economy.currencies.find((c) => c.id === 'chits').name = 'Scrip';
  await store.saveSettings(s);
  assert.equal((await store.settings()).economy.currencies.find((c) => c.id === 'chits').name, 'Scrip');
});
