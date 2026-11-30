import test from 'node:test';
import assert from 'node:assert/strict';
import { waveFrames } from '../src/distort.js';

const x = (f) => Number(/translateX\((-?[\d.]+)px/.exec(f.transform)[1]);
const opts = { height: 800, size: 40, crunch: 0.6, duration: 600 };

test('page wave: every row starts and ends in place and stays near its size', () => {
  for (const y of [0, 150, 333, 790]) {
    const f = waveFrames(y, 60, opts);
    assert.equal(Math.abs(x(f[0])), 0);
    assert.equal(Math.abs(x(f.at(-1))), 0);
    assert.ok(f.every((k) => Math.abs(x(k)) <= 40 * 1.5 + 6));
  }
});

test('page wave: no size means no movement; more crunch means fewer, coarser steps', () => {
  assert.ok(waveFrames(100, 60, { ...opts, size: 0 }).every((k) => x(k) === 0));
  const mild = waveFrames(100, 60, { ...opts, crunch: 0.25 });
  const harsh = waveFrames(100, 60, { ...opts, crunch: 1 });
  assert.ok(harsh.length < mild.length);
  assert.ok(harsh.every((k) => Math.abs(x(k)) % 6 < 0.01));
});
