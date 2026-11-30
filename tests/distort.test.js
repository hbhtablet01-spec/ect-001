import test from 'node:test';
import assert from 'node:assert/strict';
import { waveFrames } from '../src/distort.js';

const x = (f) => Number(/translateX\((-?[\d.]+)px/.exec(f.transform)[1]);

test('page wave: every row starts and ends in place and stays within its size', () => {
  for (const y of [0, 150, 333, 790]) {
    const f = waveFrames(y, 60, { height: 800, size: 40 });
    assert.equal(Math.abs(x(f[0])), 0);
    assert.equal(Math.abs(x(f.at(-1))), 0);
    assert.ok(f.every((k) => Math.abs(x(k)) <= 40));
  }
});

test('page wave: rows at different heights move differently, tall blocks do not lean', () => {
  const opts = { height: 800, size: 40 };
  assert.notDeepEqual(waveFrames(100, 60, opts), waveFrames(220, 60, opts));
  assert.ok(waveFrames(400, 300, opts).every((k) => k.transform.endsWith('skewX(0.00deg)')));
});
