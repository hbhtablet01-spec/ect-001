import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { Store } from '../src/store.js';
import { defaultEconomy, MERIT_RANKS } from '../src/economy.js';
import { CATEGORIES } from '../src/content.js';
import { COMMENDATIONS, commendationsFor, newCommendations, cleanCommendation } from '../src/commendations.js';
import { ICONS, isIcon, iconSvg, badgeSvg } from '../src/insignia.js';
import { generateMission } from '../src/generator.js';

const eco = { ...defaultEconomy(), ranks: { enabled: true, currencyId: 'merit', levels: MERIT_RANKS } };
let n = 0;
const done = (by, extra = {}) => {
  n += 1;
  return { id: `ASN-${n}`, contractorId: by, status: 'approved', reviewedAt: `2026-12-14T10:${String(n).padStart(2, '0')}:00Z`, snapshot: { title: `T${n}`, category: 'Bring Items' }, ...extra };
};
const ids = (list) => list.map((h) => h.id);

test('commendations: counts, thieves, bounties, chains, intel, every kind', () => {
  const me = { id: 'CTR-0001' };
  const as = [
    done('CTR-0001'),
    done('CTR-0002', { completedBy: 'CTR-0001' }),
    done('CTR-0001', { bounty: true }), done('CTR-0001', { bounty: true }), done('CTR-0001', { bounty: true }),
    done('CTR-0001', { snapshot: { category: 'Gather Intel', intel: { kind: 'person' }, chain: { step: 2, total: 3 } } }),
    { ...done('CTR-0001'), status: 'failed' },
    done('CTR-0002'),
  ];
  assert.deepEqual(ids(commendationsFor(me, as, [], eco)), ['first', 'elsewhere', 'proven', 'collector', 'chain', 'intel']);
  assert.equal(commendationsFor(me, as, [], eco).find((h) => h.id === 'proven').at, as[4].reviewedAt);
  // the assigned contractor gets nothing for a mission someone else delivered
  assert.deepEqual(ids(commendationsFor({ id: 'CTR-0002' }, as, [], eco)), ['first']);
  const kinds = CATEGORIES.map((category) => done('CTR-0003', { snapshot: { category } }));
  assert.ok(ids(commendationsFor({ id: 'CTR-0003' }, kinds, [], eco)).includes('spectrum'));
  assert.ok(!ids(commendationsFor({ id: 'CTR-0003' }, kinds.slice(1), [], eco)).includes('spectrum'));
});

test('commendations: rank ones follow rank, set by hand included; none when ranks are off', () => {
  const ledger = [{ contractorId: 'CTR-0001', currencyId: 'merit', amount: 6, physical: false, assignmentId: 'X' }];
  assert.deepEqual(ids(commendationsFor({ id: 'CTR-0001' }, [], ledger, eco)), ['advance']);
  assert.deepEqual(ids(commendationsFor({ id: 'CTR-0001', rankAdjust: 30 }, [], ledger, eco)), ['advance', 'apex']);
  const off = { ...eco, ranks: { ...eco.ranks, enabled: false } };
  assert.deepEqual(ids(commendationsFor({ id: 'CTR-0001', rankAdjust: 30 }, [], ledger, off)), []);
  assert.deepEqual(ids(commendationsFor({ id: 'CTR-0001' }, [], [{ ...ledger[0], reversed: true }], eco)), []);
});

test('commendations: with ranks by missions, ADVANCEMENT comes with the second title', () => {
  const missions = defaultEconomy();
  const led = (k) => Array.from({ length: k }, (_, i) => ({ contractorId: 'CTR-0001', currencyId: 'merit', amount: 1, assignmentId: `A${i}` }));
  assert.deepEqual(ids(commendationsFor({ id: 'CTR-0001' }, [], led(1), missions)), []);
  const two = commendationsFor({ id: 'CTR-0001' }, [], led(2), missions);
  assert.deepEqual(ids(two), ['advance']);
  assert.match(two[0].text, /PROVISIONAL ASSET/);
});

test('commendations: what one approval newly earned', () => {
  const me = { id: 'CTR-0009', commendations: [{ id: 'H-1', name: 'BRAVE', text: '', at: 'x' }] };
  const first = done('CTR-0009');
  const ledger = [{ contractorId: 'CTR-0009', currencyId: 'merit', amount: 5, physical: false, assignmentId: first.id }];
  assert.deepEqual(ids(newCommendations(me, [first], ledger, eco, first.id)), ['first', 'advance']);
  const second = done('CTR-0009');
  assert.deepEqual(newCommendations(me, [first, second], ledger, eco, second.id), []);
  assert.equal(commendationsFor(me, [first], ledger, eco).at(-1).hand, true);
});

test('insignia: 12 distinct icons, a badge for every commendation, hand-awarded names checked', () => {
  assert.equal(ICONS.length, 12);
  assert.equal(new Set(ICONS.map((i) => i.id)).size, 12);
  for (const i of ICONS) assert.match(iconSvg(i.id), /^<svg[^>]*viewBox="0 0 48 48"[^>]*>.*<(path|circle|ellipse|g)/);
  for (const c of COMMENDATIONS) assert.match(badgeSvg(c.badge, c.name), /currentColor/);
  assert.equal(new Set(COMMENDATIONS.map((c) => c.badge.join())).size, COMMENDATIONS.length); // no two badges alike
  assert.ok(isIcon('skull') && !isIcon('nope') && !isIcon(undefined));
  assert.throws(() => cleanCommendation({ name: '  ' }), /REQUIRED/);
  assert.deepEqual(cleanCommendation({ name: 'brave ' + 'x'.repeat(60), text: ' held ' }), { name: `BRAVE ${'X'.repeat(34)}`, text: 'held' });
});

test('store: icons and pictures on contractors, hand-awarded commendations follow an ID change', async () => {
  const store = await new Store('live', new IDBFactory()).open();
  const a = await store.registerContractor({ callsign: 'a', icon: 'skull' });
  assert.equal(a.icon, 'skull');
  const b = await store.registerContractor({ callsign: 'b', icon: 'not-an-icon' });
  assert.equal(b.icon, undefined);
  const pic = 'data:image/jpeg;base64,AAAA';
  const c = await store.registerContractor({ callsign: 'c', icon: 'skull', pic });
  assert.equal(c.pic, pic); assert.equal(c.icon, undefined);
  await assert.rejects(store.registerContractor({ callsign: 'd', pic: 'javascript:alert(1)' }), /PICTURE NOT ACCEPTED/);
  let e = await store.editContractor(a.id, { pic });
  assert.equal(e.pic, pic); assert.equal(e.icon, undefined);
  e = await store.editContractor(a.id, { icon: 'atom', pic: null });
  assert.equal(e.icon, 'atom'); assert.equal(e.pic, undefined);
  e = await store.editContractor(a.id, { callsign: 'renamed' }); // other edits leave the icon alone
  assert.equal(e.icon, 'atom');
  await assert.rejects(store.editContractor(a.id, { pic: 'bad' }), /PICTURE NOT ACCEPTED/);
  assert.equal((await store.get('contractors', a.id)).icon, 'atom');

  const h = await store.commend(a.id, { name: 'held the line', text: 'Alone.' });
  assert.equal(h.name, 'HELD THE LINE');
  await assert.rejects(store.commend(a.id, { name: '' }), /REQUIRED/);
  await store.editContractor(a.id, { newId: 'ALPHA-1' });
  const moved = await store.get('contractors', 'ALPHA-1');
  assert.equal(moved.commendations.length, 1);
  await store.revokeCommendation('ALPHA-1', h.id);
  assert.equal((await store.get('contractors', 'ALPHA-1')).commendations.length, 0);
  await assert.rejects(store.revokeCommendation('ALPHA-1', h.id), /NOT FOUND/);
});

test('store: a real approval earns INITIAL COMPLIANCE for whoever delivered it', async () => {
  const store = await new Store('live', new IDBFactory()).open();
  const owner = await store.registerContractor({ callsign: 'owner' });
  const thief = await store.registerContractor({ callsign: 'thief' });
  const { score, tier, single, ...m } = generateMission({ seed: 4, difficulty: 'easy' }).mission;
  delete m.intel;
  const pub = await store.createMission(m);
  const asn = await store.assign(pub.id, owner.id);
  const { assignment } = await store.review(asn.id, 'approve', '', { completedBy: thief.id });
  const [as, ls] = [await store.all('assignments'), await store.all('ledger')];
  const s = await store.settings();
  assert.deepEqual(ids(newCommendations(thief, as, ls, s.economy, assignment.id)), ['first', 'elsewhere']);
  assert.deepEqual(newCommendations(owner, as, ls, s.economy, assignment.id), []);
});
