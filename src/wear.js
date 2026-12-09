// DAMAGE and DUST screen effects, drawn once and shown as two still pictures
// inside the CRT overlay (cheap for the battery). They are pictures only: buttons
// work and stay where they look. Cracks and grime gather toward the edges so text
// stays readable. Plain pictures (not canvases on screen) share one layer with the
// glass, so the graphics chip has fewer full-screen layers to blend every frame.
import { createRng } from './rng.js';

const LEVELS = ['off', 'light', 'heavy'];

function layer(name) {
  const crt = document.getElementById('crt');
  let el = crt.querySelector(`.wear.${name}`);
  if (!el) {
    el = document.createElement('div');
    el.className = `wear ${name}`;
    crt.insertBefore(el, crt.querySelector('.glass'));
  }
  return el;
}

// A jagged crack that wanders and sometimes splits.
function crack(ctx, rng, x, y, angle, length, width, depth = 0) {
  const pts = [[x, y]];
  let left = length;
  while (left > 0) {
    const step = 8 + rng.next() * 22;
    angle += (rng.next() - 0.5) * 0.7;
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    pts.push([x, y]);
    left -= step;
    if (depth < 2 && rng.next() < 0.16) crack(ctx, rng, x, y, angle + (rng.next() < 0.5 ? -1 : 1) * (0.4 + rng.next() * 0.7), left * 0.5, width * 0.6, depth + 1);
  }
  // Dark gap with a bright broken-glass edge beside it.
  for (const [dx, color, w] of [[1.2, 'rgba(255,255,255,.34)', width * 0.7], [0, 'rgba(0,0,0,.9)', width]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px + dx, py + dx) : ctx.moveTo(px + dx, py + dx)));
    ctx.stroke();
  }
}

function drawDamage(ctx, w, h, level) {
  const rng = createRng(2077);
  const heavy = level === 'heavy';
  const size = Math.max(w, h);
  // Burned-in stains.
  for (let i = 0; i < (heavy ? 5 : 2); i++) {
    const x = rng.next() * w; const y = rng.next() * h; const r = size * (0.08 + rng.next() * 0.14);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${heavy ? 0.4 : 0.25})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Dead lines of the picture tube.
  for (let i = 0; i < (heavy ? 7 : 2); i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.35 + rng.next() * 0.3})`;
    if (rng.next() < 0.6) ctx.fillRect(0, rng.next() * h, w, 1 + rng.next() * 2);
    else ctx.fillRect(rng.next() * w, 0, 1 + rng.next() * 2, h);
  }
  // Dead pixel clusters.
  for (let i = 0; i < (heavy ? 26 : 8); i++) {
    const x = rng.next() * w; const y = rng.next() * h;
    ctx.fillStyle = rng.next() < 0.75 ? 'rgba(0,0,0,.85)' : 'rgba(255,255,255,.55)';
    for (let k = 0; k < 4; k++) ctx.fillRect(x + Math.round(rng.next() * 4) * 3, y + Math.round(rng.next() * 3) * 3, 3, 3);
  }
  // Cracks run in from the corners.
  crack(ctx, rng, w, h * 0.06, Math.PI * 0.82, size * (heavy ? 0.5 : 0.28), 1.8);
  crack(ctx, rng, 0, h * 0.94, -Math.PI * 0.2, size * (heavy ? 0.42 : 0.2), 1.6);
  if (!heavy) return;
  crack(ctx, rng, 0, h * 0.22, 0.35, size * 0.22, 1.5);
  crack(ctx, rng, w, h * 0.72, Math.PI * 1.1, size * 0.28, 1.5);
  // Bullet strike near the top right: a web of short cracks.
  const bx = w * 0.88; const by = h * 0.16;
  for (let i = 0; i < 13; i++) crack(ctx, rng, bx, by, (i / 13) * Math.PI * 2 + rng.next() * 0.3, size * (0.05 + rng.next() * 0.09), 1.4, 1);
  ctx.fillStyle = 'rgba(0,0,0,.92)';
  ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.stroke();
}

function drawDust(ctx, w, h, level, day) {
  const rng = createRng(1957);
  const heavy = level === 'heavy';
  const tone = day ? '92,74,48' : '196,178,142';
  const dust = (a) => `rgba(${tone},${a})`;
  // Grime built up along the edges and corners.
  const edge = Math.min(w, h) * (heavy ? 0.3 : 0.17);
  const strength = heavy ? 0.34 : 0.17;
  for (const [x0, y0, x1, y1] of [[0, 0, 0, edge], [0, h, 0, h - edge], [0, 0, edge, 0], [w, 0, w - edge, 0]]) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, dust(strength));
    g.addColorStop(1, dust(0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // Smudges where someone wiped it with a sleeve.
  ctx.lineCap = 'round';
  for (let i = 0; i < (heavy ? 9 : 3); i++) {
    const x = rng.next() * w; const y = rng.next() * h; const len = 80 + rng.next() * 220; const a = rng.next() * Math.PI;
    for (let k = 0; k < 14; k++) {
      ctx.strokeStyle = dust(0.015 + rng.next() * 0.03);
      ctx.lineWidth = 1 + rng.next() * 7;
      const o = (rng.next() - 0.5) * 46;
      ctx.beginPath();
      ctx.moveTo(x - Math.sin(a) * o, y + Math.cos(a) * o);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + 18, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len - Math.sin(a) * o, y + Math.sin(a) * len + Math.cos(a) * o);
      ctx.stroke();
    }
  }
  // Specks: more toward the edges.
  const n = Math.round((w * h) / (heavy ? 320 : 1100));
  for (let i = 0; i < n; i++) {
    const x = rng.next() * w; const y = rng.next() * h;
    const toEdge = Math.max(Math.abs(x / w - 0.5), Math.abs(y / h - 0.5)) * 2;
    if (rng.next() > 0.25 + toEdge * 0.75) continue;
    ctx.fillStyle = dust((heavy ? 0.12 : 0.1) + rng.next() * 0.32);
    const s = 0.5 + rng.next() * rng.next() * 2.4;
    ctx.fillRect(x, y, s, s);
  }
  // Hairs, fibers and light scratches.
  for (let i = 0; i < (heavy ? 22 : 6); i++) {
    const x = rng.next() * w; const y = rng.next() * h;
    ctx.strokeStyle = dust(0.2 + rng.next() * 0.25);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rng.next() - 0.5) * 60, y + (rng.next() - 0.5) * 60, x + (rng.next() - 0.5) * 90, y + (rng.next() - 0.5) * 90);
    ctx.stroke();
  }
}

let last = { damage: 'off', dust: 'off', day: false };
export function applyWear(damage, dust, day) {
  last = { damage: LEVELS.includes(damage) ? damage : 'off', dust: LEVELS.includes(dust) ? dust : 'off', day: !!day };
  const w = window.innerWidth; const h = window.innerHeight;
  for (const name of ['damage', 'dust']) {
    const el = layer(name);
    const key = `${last[name]}|${w}x${h}|${last.day}`;
    if (el.dataset.key === key) continue;
    el.dataset.key = key;
    el.hidden = last[name] === 'off';
    el.style.backgroundImage = '';
    if (el.hidden) continue;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (name === 'damage') drawDamage(ctx, w, h, last.damage); else drawDust(ctx, w, h, last.dust, last.day);
    el.style.backgroundImage = `url(${c.toDataURL()})`;
  }
}

export function watchWear() {
  let timer = null;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => applyWear(last.damage, last.dust, last.day), 250);
  });
}
