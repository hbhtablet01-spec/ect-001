import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { cleanEntry, saveEntry, listEntries, removeEntry, publicEntry, exportCodex, importCodex, buildSouvenir, CODEX_CATEGORIES } from '../src/codex.js';

const PIC = 'data:image/jpeg;base64,AAAA';
const reset = () => { globalThis.indexedDB = new IDBFactory(); };

test('codex: save, list in category order, remove', async () => {
  reset();
  await saveEntry({ name: 'Raven Rock', category: 'LOCATIONS' });
  const b = await saveEntry({ name: 'boyd', category: 'ENCLAVE PERSONNEL', pic: PIC });
  await saveEntry({ name: 'Autumn', category: 'ENCLAVE PERSONNEL' });
  assert.deepEqual((await listEntries()).map((e) => e.name), ['AUTUMN', 'BOYD', 'RAVEN ROCK']);
  await removeEntry(b.id);
  assert.equal((await listEntries()).length, 2);
});

test('codex: classified fields are kept in the file but not in the public copy', async () => {
  reset();
  const a = await saveEntry({ name: 'A', title: 'SECRET ROLE', description: 'SECRET TEXT', status: 'Active', pic: PIC, classified: ['title', 'description', 'pic', 'name', 'bogus'] });
  assert.deepEqual(a.classified, ['title', 'description', 'pic']);
  const p = publicEntry(a);
  assert.doesNotMatch(JSON.stringify(p), /SECRET|base64/);
  assert.equal(p.title, '[CLASSIFIED]');
  assert.equal(p.status, 'Active');
  assert.equal(a.title, 'SECRET ROLE');
  const file = JSON.parse(JSON.stringify(await exportCodex()));
  reset();
  await importCodex(file);
  assert.equal((await listEntries())[0].description, 'SECRET TEXT');
  assert.deepEqual((await listEntries())[0].classified, a.classified);
  assert.deepEqual(publicEntry({ name: 'OLD', title: 'x' }), { name: 'OLD', title: 'x' }); // entries from older versions
});

test('codex: editing keeps the same entry', async () => {
  reset();
  const a = await saveEntry({ name: 'A' });
  await saveEntry({ ...a, title: 'Colonel' });
  const list = await listEntries();
  assert.equal(list.length, 1);
  assert.equal(list[0].title, 'Colonel');
});

test('codex: unsafe or bad input is refused or dropped', () => {
  assert.throws(() => cleanEntry({ name: '  ' }), /NAME REQUIRED/);
  assert.equal(cleanEntry({ name: 'A', pic: 'https://example.com/x.png' }).pic, null);
  assert.equal(cleanEntry({ name: 'A', pic: 'data:image/svg+xml;base64,AAAA' }).pic, null);
  assert.equal(cleanEntry({ name: 'A', category: 'NOPE' }).category, CODEX_CATEGORIES[0]);
  assert.notEqual(cleanEntry({ name: 'A', id: '"><img>' }).id, '"><img>');
  assert.equal(cleanEntry({ name: 'A', description: 'x'.repeat(9999) }).description.length, 4000);
});

test('codex: file round trip; newer wins; nothing is removed', async () => {
  reset();
  const a = await saveEntry({ name: 'A', pic: PIC });
  const file = JSON.parse(JSON.stringify(await exportCodex()));
  await new Promise((r) => setTimeout(r, 5));
  await saveEntry({ ...a, title: 'NEWER' });
  await saveEntry({ name: 'B' });
  assert.deepEqual(await importCodex(file), { added: 0, updated: 0, unchanged: 1, skipped: 0 });
  assert.equal((await listEntries()).find((e) => e.id === a.id).title, 'NEWER');
  reset();
  assert.deepEqual(await importCodex(file), { added: 1, updated: 0, unchanged: 0, skipped: 0 });
  assert.equal((await listEntries())[0].pic, PIC);
  await assert.rejects(importCodex({ format: 'ECT-BACKUP' }), /NOT A CODEX/);
});

test('codex: intel reports wait in the inbox until accepted, and travel in files', async () => {
  reset();
  const stub = await saveEntry({ name: 'a trading post', category: 'LOCATIONS', pending: true, source: 'ASN-0001' });
  assert.equal((await listEntries()).length, 0);
  assert.equal((await listEntries({ pending: true })).length, 1);
  assert.equal((await exportCodex()).entries.length, 1);
  await saveEntry({ ...stub, name: 'Megaton', pending: false });
  assert.equal((await listEntries({ pending: true })).length, 0);
  assert.equal((await listEntries())[0].name, 'MEGATON');
});

test('codex: souvenir file has no scripts and escapes everything', () => {
  const html = buildSouvenir({ name: '<script>x</script>', category: 'LOCATIONS', title: 'a"b', description: '<img src=x onerror=y>' }, 'data:image/png;base64,AAAA', 'f<b>');
  assert.ok(!/<script|<img src=x|f<b>/.test(html));
  assert.ok(!/https?:/.test(html));
  assert.match(html, /&lt;img src=x/);
});

test('codex: directives are kept only where they fit, and never in the public copy; karma only for people and factions', () => {
  const e = cleanEntry({ name: 'Kilo', category: 'LOCATIONS', directive: 'COMMANDEER', karma: 'evil' });
  assert.equal(e.directive, 'COMMANDEER');
  assert.equal(e.karma, undefined);
  assert.equal(publicEntry(e).directive, undefined);
  assert.equal(cleanEntry({ name: 'Kilo', category: 'LOCATIONS', directive: 'RESCUE' }).directive, undefined);
  const p = cleanEntry({ name: 'Scar', category: 'WASTELANDERS', directive: 'ATTACK', karma: 'very-evil' });
  assert.deepEqual([p.directive, p.karma], ['ATTACK', 'very-evil']);
  assert.equal(cleanEntry({ name: 'Scar', category: 'FACTIONS', karma: 'bogus' }).karma, undefined);
});

test('codex: last known location for people only, and it can be classified', () => {
  const person = cleanEntry({ name: 'drifter', category: 'WASTELANDERS', location: ' Old water tower ', classified: ['location'] });
  assert.equal(person.location, 'Old water tower');
  assert.deepEqual(person.classified, ['location']);
  assert.equal(publicEntry(person).location, '[CLASSIFIED]');
  const place = cleanEntry({ name: 'relay', category: 'LOCATIONS', location: 'somewhere', classified: ['location'] });
  assert.ok(!('location' in place));
  assert.deepEqual(place.classified, []);
});
