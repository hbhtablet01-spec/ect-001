import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeGif, diffFrame } from '../src/gif.js';

// A small independent GIF reader, to prove what we write can be read back.
function decode(b) {
  const u16 = (i) => b[i] | (b[i + 1] << 8);
  let i = 13 + 64 * 3;
  const frames = [];
  for (;;) {
    if (b[i] === 0x3b) return { w: u16(6), h: u16(8), frames, end: i + 1 };
    if (b[i] === 0x21) { i += 2; while (b[i]) i += b[i] + 1; i += 1; continue; }
    assert.equal(b[i], 0x2c);
    const f = { x: u16(i + 1), y: u16(i + 3), w: u16(i + 5), h: u16(i + 7) };
    i += 10;
    const min = b[i]; i += 1;
    const data = [];
    while (b[i]) { data.push(...b.slice(i + 1, i + 1 + b[i])); i += b[i] + 1; }
    i += 1;
    const clear = 1 << min; const out = [];
    let size = min + 1; let dict = []; let pos = 0; let prev = null;
    const reset = () => { dict = []; for (let k = 0; k < clear + 2; k++) dict.push(k < clear ? [k] : null); size = min + 1; prev = null; };
    for (;;) {
      let code = 0;
      for (let k = 0; k < size; k++, pos++) code |= ((data[pos >> 3] >> (pos & 7)) & 1) << k;
      if (code === clear) { reset(); continue; }
      if (code === clear + 1) break;
      const entry = dict[code] ?? [...prev, prev[0]];
      out.push(...entry);
      if (prev && dict.length < 4096) dict.push([...prev, entry[0]]);
      if (dict.length === 1 << size && size < 12) size += 1;
      prev = entry;
    }
    f.pixels = Uint8Array.from(out);
    frames.push(f);
  }
}

test('gif: frames read back exactly, including long noisy ones', () => {
  const w = 320; const h = 200;
  let x = 7;
  const noise = Uint8Array.from({ length: w * h }, () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return (x >> 8) % 60; });
  const flat = new Uint8Array(w * h).fill(5);
  const next = flat.slice(); next.fill(9, w * 40, w * 60);
  const frames = [{ x: 0, y: 0, w, h, pixels: noise, delay: 10 }, { x: 0, y: 0, w, h, pixels: flat, delay: 10 }, diffFrame(flat, next, w, h, 63, 10)];
  const out = encodeGif({ width: w, height: h, palette: Array.from({ length: 60 }, (_, i) => [0, i * 4, 0]), frames, transparent: 63 });
  const d = decode(out);
  assert.equal(d.end, out.length);
  assert.deepEqual([d.w, d.h, d.frames.length], [w, h, 3]);
  d.frames.forEach((f, i) => assert.deepEqual(f.pixels, frames[i].pixels, `frame ${i}`));
  assert.deepEqual([d.frames[2].y, d.frames[2].h], [40, 20]);
});
