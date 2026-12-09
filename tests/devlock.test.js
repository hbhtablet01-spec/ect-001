import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normPass, pbkdf2, passRecord, checkPassphrase, okPin, makePin, checkPin, PIN_ITER } from '../src/devlock.js';
import { DEV_PASSPHRASE } from '../src/devpass.js';

// Same value as Python's hashlib.pbkdf2_hmac('sha256', ...), which the PC script uses.
const REC = { salt: '00112233445566778899aabbccddeeff', iter: 600000, hash: '42fae9f0d2e0038b57f9b35b4bc0e3fa86bc063b7ee44c69608257b7eef19a09' };

test('devlock: the passphrase matches the PC script; case and spaces ignored', async () => {
  assert.equal(await pbkdf2('iron rain over the capital wasteland', REC.salt, REC.iter), REC.hash);
  assert.equal(normPass('  Iron  RAIN over\tthe Capital Wasteland '), 'iron rain over the capital wasteland');
  assert.ok(await checkPassphrase('Iron Rain  over the capital wasteland', REC));
  assert.ok(!(await checkPassphrase('iron rain over the capital', REC)));
  assert.ok(!(await checkPassphrase('anything', null)));
});

test('devlock: only a well-formed, slow passphrase record counts', () => {
  assert.deepEqual(passRecord(REC), REC);
  assert.equal(passRecord({ ...REC, iter: 1000 }), null);
  assert.equal(passRecord({ ...REC, hash: 'zz' }), null);
  assert.equal(passRecord(null), null);
  if (DEV_PASSPHRASE !== null) assert.ok(passRecord(DEV_PASSPHRASE), 'src/devpass.js holds a bad record');
});

test('devlock: PIN of 1 to 8 digits, slow scrambled form; old codes still checked', async () => {
  assert.ok(okPin('1') && okPin('1234') && okPin('12345678'));
  assert.ok(!okPin('') && !okPin('123456789') && !okPin('12a456') && !okPin(null));
  const rec = await makePin('246810');
  assert.equal(rec.iter, PIN_ITER);
  assert.ok(!JSON.stringify(rec).includes('246810'));
  assert.ok(await checkPin('246810', rec));
  assert.ok(!(await checkPin('246811', rec)));
  // before dev-47: salted SHA-256, no iter
  assert.ok(await checkPin('1234', { salt: 'ab', hash: 'df9d3ed6c4b0a5c1f2b8c6b1a3e0b7a0' }) === false);
  const { createHash } = await import('node:crypto');
  const old = { salt: 'ab', hash: createHash('sha256').update('ab:1234').digest('hex') };
  assert.ok(await checkPin('1234', old));
  assert.ok(!(await checkPin('1234', null)));
});

test('devlock: the passphrase itself is never in the repo files', () => {
  const src = readFileSync(new URL('../src/devpass.js', import.meta.url), 'utf8');
  assert.ok(!/passphrase\s*[:=]\s*['"]/i.test(src));
});
