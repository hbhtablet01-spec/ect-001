import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { cleanEntry, saveEntry, listEntries, removeEntry, exportCodex, importCodex, CODEX_CATEGORIES } from '../src/codex.js';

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
