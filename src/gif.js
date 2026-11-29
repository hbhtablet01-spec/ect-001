// A small animated-GIF writer (GIF89a, LZW), so souvenirs can be made on the
// tablet with no internet and no outside code.

function lzw(pixels, minCode) {
  const clear = 1 << minCode;
  const end = clear + 1;
  const out = [];
  let bits = 0; let acc = 0;
  let size = minCode + 1;
  let next = end + 1;
  let table = new Map();
  const emit = (code) => {
    acc |= code << bits;
    bits += size;
    while (bits >= 8) { out.push(acc & 255); acc >>>= 8; bits -= 8; }
  };
  emit(clear);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i];
    const key = (prefix << 8) | k;
    const hit = table.get(key);
    if (hit !== undefined) { prefix = hit; continue; }
    emit(prefix);
    if (next < 4096) {
      table.set(key, next);
      if (next === 1 << size && size < 12) size += 1;
      next += 1;
    } else {
      emit(clear);
      table = new Map();
      size = minCode + 1;
      next = end + 1;
    }
    prefix = k;
  }
  emit(prefix);
  emit(end);
  if (bits) out.push(acc & 255);
  return out;
}

/**
 * palette: array of [r, g, b], at most 64 colors.
 * frames: [{ x, y, w, h, pixels: Uint8Array of palette indexes, delay (1/100 s) }]
 * transparent: palette index meaning "keep what was there".
 */
export function encodeGif({ width, height, palette, frames, transparent }) {
  const parts = [];
  const bytes = (...b) => parts.push(Uint8Array.from(b));
  const u16 = (n) => [n & 255, (n >> 8) & 255];
  const text = (s) => parts.push(Uint8Array.from([...s].map((c) => c.charCodeAt(0))));
  text('GIF89a');
  bytes(...u16(width), ...u16(height), 0xd5, 0, 0); // global table of 64 colors
  const table = new Uint8Array(64 * 3);
  palette.forEach((c, i) => table.set(c, i * 3));
  parts.push(table);
  bytes(0x21, 0xff, 11); text('NETSCAPE2.0'); bytes(3, 1, 0, 0, 0); // loop forever
  for (const f of frames) {
    bytes(0x21, 0xf9, 4, 0x05, ...u16(f.delay), transparent, 0); // keep previous frame, has transparency
    bytes(0x2c, ...u16(f.x), ...u16(f.y), ...u16(f.w), ...u16(f.h), 0, 6);
    const data = lzw(f.pixels, 6);
    for (let i = 0; i < data.length; i += 255) {
      const block = data.slice(i, i + 255);
      bytes(block.length);
      parts.push(Uint8Array.from(block));
    }
    bytes(0);
  }
  bytes(0x3b);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** The smallest set of rows that changed, with unchanged pixels made transparent. */
export function diffFrame(prev, cur, width, height, transparent, delay) {
  let top = 0; let bottom = height - 1;
  const same = (y) => { for (let i = y * width; i < (y + 1) * width; i++) if (prev[i] !== cur[i]) return false; return true; };
  while (top < bottom && same(top)) top += 1;
  while (bottom > top && same(bottom)) bottom -= 1;
  const h = bottom - top + 1;
  const pixels = new Uint8Array(width * h);
  for (let i = 0, j = top * width; i < pixels.length; i++, j++) pixels[i] = prev[j] === cur[j] ? transparent : cur[j];
  return { x: 0, y: top, w: width, h, pixels, delay };
}
