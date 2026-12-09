import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const version = source.match(/const VERSION = '([^']+)'/)[1];
const appVersion = readFileSync(new URL('../src/store.js', import.meta.url), 'utf8').match(/APP_VERSION = '([^']+)'/)[1];

// Runs the service worker's install step with stand-ins for the browser's fetch and cache.
async function install({ failOn = null, active = false, held = false } = {}) {
  const fetched = [];
  const saved = new Map();
  const handlers = {};
  let waiting = null;
  const sandbox = {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting: async () => {}, clients: { claim: async () => {} }, registration: { active: active ? {} : null } },
    caches: { open: async () => ({ put: async (key, res) => { saved.set(key, res); } }), keys: async () => [], delete: async () => true, has: async (name) => held && name === 'ect-hold' },
    fetch: async (req) => { fetched.push(req); return { ok: !(failOn && req.url.startsWith(failOn)), status: failOn && req.url.startsWith(failOn) ? 404 : 200 }; },
    Request: class { constructor(url, init) { this.url = url; this.init = init; } },
    encodeURIComponent,
  };
  vm.runInNewContext(source, sandbox);
  handlers.install({ waitUntil: (p) => { waiting = p; } });
  let error = null;
  try { await waiting; } catch (e) { error = e; }
  return { fetched, saved, error, files: vm.runInNewContext(`${source}; FILES`, { ...sandbox, self: { addEventListener() {} } }) };
}

test('service worker: VERSION matches the app version', () => {
  assert.equal(version, `ect-v${appVersion}`);
});

test('service worker: every file is fetched fresh at a per-version address and saved under its plain address', async () => {
  const { fetched, saved, error, files } = await install();
  assert.equal(error, null);
  assert.equal(fetched.length, files.length);
  for (const req of fetched) {
    assert.ok(req.url.endsWith(`?v=${encodeURIComponent(version)}`), req.url); // GitHub's 10-minute copies can't be reused
    assert.equal(req.init.cache, 'reload'); // nor the browser's own
  }
  assert.deepEqual([...saved.keys()].sort(), [...files].sort());
  for (const f of ['./src/app.js', './icons/emblem.png', './src/testing.js']) assert.ok(files.includes(f), f);
});

test('service worker: a missing file stops the install, so the old version stays in use', async () => {
  const { error } = await install({ failOn: './src/app.js' });
  assert.match(String(error), /app\.js: 404/);
});

test('service worker: HOLD UPDATES makes a new version refuse to install, so the installed one stays', async () => {
  const { error, fetched } = await install({ active: true, held: true });
  assert.match(String(error), /updates held/);
  assert.equal(fetched.length, 0);
  assert.equal((await install({ active: true, held: false })).error, null); // not held: updates as usual
  assert.equal((await install({ active: false, held: true })).error, null); // nothing installed yet: never blocked
});

test('service worker: clearing old versions never removes the hold', async () => {
  const deleted = [];
  const handlers = {};
  let waiting = null;
  vm.runInNewContext(source, {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, clients: { claim: async () => {} } },
    caches: { keys: async () => ['ect-v0.0.1', 'ect-hold', version], delete: async (k) => { deleted.push(k); return true; } },
  });
  handlers.activate({ waitUntil: (p) => { waiting = p; } });
  await waiting;
  assert.deepEqual(deleted, ['ect-v0.0.1']);
});
