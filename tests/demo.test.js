import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { Store } from '../src/store.js';
import { seedDemo } from '../src/demo.js';
import { commendationsFor } from '../src/commendations.js';

test('demo: a separate database, filled with sample records, refilled on reset', async () => {
  const idb = new IDBFactory();
  const live = await new Store('live', idb).open();
  await live.registerContractor({ callsign: 'real' });
  await assert.rejects(seedDemo(live), /ONLY IN DEMO MODE/);
  const demo = await new Store('demo', idb).open();
  await seedDemo(demo);
  const [cs, ms, as, ls] = await Promise.all(['contractors', 'missions', 'assignments', 'ledger'].map((n) => demo.all(n)));
  const s = await demo.settings();
  assert.equal(s.eventName, 'DEMONSTRATION');
  assert.equal(cs.length, 8);
  assert.ok(cs.every((c) => c.icon));
  assert.ok(as.some((a) => a.status === 'assigned' && a.history.some((h) => h.status === 'revision requested')));
  assert.ok(as.some((a) => a.status === 'failed') && as.some((a) => a.bounty) && as.some((a) => a.completedBy));
  assert.ok(ms.some((m) => m.status === 'available' && m.access === 'open'));
  assert.ok(ls.some((e) => e.paidAt) && ls.some((e) => e.physical && !e.paidAt));
  const vulture = cs.find((c) => c.callsign === 'VULTURE');
  assert.ok(commendationsFor(vulture, as, ls, s.economy).some((h) => h.id === 'proven'));
  await demo.registerContractor({ callsign: 'extra' });
  await seedDemo(demo);
  assert.equal((await demo.all('contractors')).length, 8);
  assert.equal((await live.all('contractors')).length, 1); // live untouched
});

test('demo: every demonstration starts the same; the sample Codex covers every category', async () => {
  const { DEMO_CODEX, seedDemoCodex } = await import('../src/demo.js');
  const { CODEX_CATEGORIES, cleanEntry } = await import('../src/codex.js');
  assert.deepEqual([...new Set(DEMO_CODEX.map((e) => e.category))].sort(), [...CODEX_CATEGORIES].sort());
  const book = new Map();
  await seedDemoCodex({ save: async (e) => book.set(e.id, cleanEntry(e)), clear: async () => book.clear(), picture: async () => null });
  assert.equal(book.size, DEMO_CODEX.length);
  const titles = async () => {
    const st = await new Store('demo', new IDBFactory()).open();
    st.codex = async () => [...book.values()];
    await seedDemo(st);
    const out = (await st.all('missions')).map((m) => `${m.title}|${m.refs?.join()}`);
    st.close();
    return out;
  };
  assert.deepEqual(await titles(), await titles());
});
