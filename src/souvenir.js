// Codex entry -> animated GIF (basic green, light scanlines, rolling band),
// for sharing in chat apps such as Discord.
import { drawPortrait, placeholderPortrait, roleLine, SOUVENIR_COLORS } from './codex.js';
import { encodeGif, diffFrame } from './gif.js';

const W = 640;
const PAD = 26;
const FONT = '"Courier New", "Lucida Console", monospace';
const SHADES = 60; // palette shades; index 63 = unchanged pixel
const CLEAR = 63;
const FRAMES = 60;
const DELAY = 10; // hundredths of a second

function wrap(ctx, text, width) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= width) { line = next; continue; }
      if (line) out.push(line);
      line = word;
      while (ctx.measureText(line).width > width) { // a very long word
        let n = line.length - 1;
        while (n > 1 && ctx.measureText(line.slice(0, n)).width > width) n -= 1;
        out.push(line.slice(0, n));
        line = line.slice(n);
      }
    }
    out.push(line);
  }
  return out;
}

/** Draws the still card in shades of gray (brightness = how brightly it glows). */
async function drawCard(entry, footer) {
  const c = document.createElement('canvas');
  let ctx = c.getContext('2d');
  const body = `17px ${FONT}`;
  const side = PAD + 218; // text column beside the picture
  const rows = [];
  const add = (text, font, shade, gap) => { ctx.font = font; for (const l of wrap(ctx, text, W - PAD - side)) rows.push({ l, font, shade, gap }); };
  add(entry.name, `bold 26px ${FONT}`, 255, 33);
  if (entry.title) add(roleLine(entry), body, 255, 23);
  add(`AFFILIATION: ${entry.affiliation || 'N/A'}`, body, 190, 23);
  add(`STATUS: ${entry.status || 'N/A'}`, body, 190, 23);
  ctx.font = body;
  const lines = wrap(ctx, entry.description || 'NO FURTHER INFORMATION ON FILE.', W - PAD * 2);
  const top = 70;
  const block = Math.max(200, rows.reduce((n, r) => n + r.gap, 0) + 6);
  const textTop = top + block + 44;
  const H = Math.ceil((textTop + lines.length * 23 + 50) / 2) * 2;
  c.width = W; c.height = H;
  ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const gray = (v) => `rgb(${v},${v},${v})`;
  ctx.strokeStyle = gray(150); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(5, 5, W - 10, H - 10, 22); ctx.stroke();
  const dash = (y) => { ctx.strokeStyle = gray(90); ctx.lineWidth = 1; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke(); ctx.setLineDash([]); };
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(255,255,255,.45)'; ctx.shadowBlur = 5;
  ctx.font = `16px ${FONT}`; ctx.fillStyle = gray(185);
  const head = `ENCLAVE ARCHIVE // ${entry.category}`;
  ctx.fillText(head, PAD, 42);
  const cursor = { x: Math.round(PAD + ctx.measureText(head).width + 8), y: 28, w: 10, h: 17 };
  let y = top + 24;
  for (const r of rows) { ctx.font = r.font; ctx.fillStyle = gray(r.shade); ctx.fillText(r.l, side, y); y += r.gap; }
  ctx.font = body; ctx.fillStyle = gray(255);
  lines.forEach((l, i) => ctx.fillText(l, PAD, textTop + i * 23));
  ctx.font = `13px ${FONT}`; ctx.fillStyle = gray(160);
  ctx.fillText(footer, PAD, H - 22);
  ctx.shadowBlur = 0;
  dash(56); dash(top + block + 14); dash(H - 42);
  const pic = document.createElement('canvas');
  await drawPortrait(pic, entry.pic ?? placeholderPortrait(entry.category), { bg: '#000000', phosphor: '#ffffff' });
  ctx.imageSmoothingEnabled = false;
  ctx.strokeStyle = gray(150); ctx.lineWidth = 2;
  ctx.strokeRect(PAD + 1, top + 1, 198, 198);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(pic, PAD + 8, top + 8, 184, 184);
  return { ctx, H, cursor };
}

export async function souvenirGif(entry, footer) {
  const { ctx, H, cursor } = await drawCard(entry, footer);
  const px = ctx.getImageData(0, 0, W, H).data;
  // Brightness of every pixel after the light scanlines.
  const base = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const scan = y % 4 >= 2 ? 0.75 : 1;
    for (let x = 0; x < W; x++) base[y * W + x] = (px[(y * W + x) * 4] / 255) * scan;
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const bg = hex(SOUVENIR_COLORS.bg); const fg = hex(SOUVENIR_COLORS.phosphor);
  const palette = Array.from({ length: SHADES }, (_, i) => bg.map((b, k) => Math.round(b + (fg[k] - b) * (i / (SHADES - 1)))));
  const band = 150;
  const frame = (n) => {
    const out = new Uint8Array(W * H);
    const at = -band + ((H + band) * n) / FRAMES;
    const blink = Math.floor(n / 5) % 2 === 0;
    for (let y = 0; y < H; y++) {
      const d = (y - at) / band;
      const glow = d > 0 && d < 1 ? 0.15 * Math.sin(Math.PI * d) * (y % 4 >= 2 ? 0.75 : 1) : 0;
      const onCursor = blink && y >= cursor.y && y < cursor.y + cursor.h;
      for (let x = 0; x < W; x++) {
        let v = base[y * W + x];
        if (onCursor && x >= cursor.x && x < cursor.x + cursor.w) v = y % 4 >= 2 ? 0.6 : 0.8;
        out[y * W + x] = Math.min(SHADES - 1, Math.round((v + glow) * (SHADES - 1)));
      }
    }
    return out;
  };
  let prev = frame(0);
  const frames = [{ x: 0, y: 0, w: W, h: H, pixels: prev, delay: DELAY }];
  for (let n = 1; n < FRAMES; n++) {
    const cur = frame(n);
    frames.push(diffFrame(prev, cur, W, H, CLEAR, DELAY));
    prev = cur;
    if (n % 10 === 0) await new Promise((r) => setTimeout(r, 0)); // keep the screen responsive
  }
  return { name: `${entry.file ?? `CODEX_${entry.name.replace(/\W+/g, '_')}`}.gif`, bytes: encodeGif({ width: W, height: H, palette, frames, transparent: CLEAR }) };
}
