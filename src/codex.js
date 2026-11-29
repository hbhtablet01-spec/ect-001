// Codex: lore entries (people, factions, places...) with terminal-style portraits.
// Kept in its own small database on this tablet, shared by LIVE and TRAINING
// and untouched by START NEW EVENT. Pictures are never part of the app files.

export const CODEX_CATEGORIES = [
  'ENCLAVE PERSONNEL', 'FACTIONS', 'LOCATIONS', 'ITEMS & TECHNOLOGY', 'CREATURES & CONTAGIONS', 'HISTORY & LORE',
];
export const CODEX_LIMITS = { name: 60, title: 80, affiliation: 80, status: 40, description: 4000 };
const PIC_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PIC_CHARS = 400000;

const DB_NAME = 'ect-codex';

const req = (r) => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });

async function withEntries(mode, fn) {
  const open = globalThis.indexedDB.open(DB_NAME, 1);
  open.onupgradeneeded = () => open.result.createObjectStore('entries', { keyPath: 'id' });
  const db = await req(open);
  try {
    const tx = db.transaction('entries', mode);
    const finished = new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('CODEX NOT SAVED'));
    });
    const out = await fn(tx.objectStore('entries'));
    await finished;
    return out;
  } finally { db.close(); }
}

/** Cleans an entry from a form or file. Throws if it can't be used. */
export function cleanEntry(raw) {
  const text = (k) => String(raw?.[k] ?? '').trim().slice(0, CODEX_LIMITS[k]);
  const e = {
    id: /^[\w-]{1,60}$/.test(raw?.id ?? '') ? raw.id : `CDX-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    category: CODEX_CATEGORIES.includes(raw?.category) ? raw.category : CODEX_CATEGORIES[0],
    name: text('name').toUpperCase(),
    title: text('title'),
    affiliation: text('affiliation'),
    status: text('status'),
    description: text('description'),
    pic: typeof raw?.pic === 'string' && raw.pic.length <= MAX_PIC_CHARS && PIC_PATTERN.test(raw.pic) ? raw.pic : null,
    updatedAt: Number.isNaN(Date.parse(raw?.updatedAt)) ? new Date().toISOString() : new Date(raw.updatedAt).toISOString(),
  };
  if (!e.name) throw new Error('NAME REQUIRED');
  return e;
}

export async function listEntries() {
  const all = await withEntries('readonly', (s) => req(s.getAll()));
  return all.sort((a, b) => CODEX_CATEGORIES.indexOf(a.category) - CODEX_CATEGORIES.indexOf(b.category) || a.name.localeCompare(b.name));
}
export const getEntry = (id) => withEntries('readonly', (s) => req(s.get(id)));
export async function saveEntry(raw) {
  const e = cleanEntry({ ...raw, updatedAt: new Date().toISOString() });
  await withEntries('readwrite', (s) => req(s.put(e)));
  return e;
}
export const removeEntry = (id) => withEntries('readwrite', (s) => req(s.delete(id)));

// ---------- files ----------
export async function exportCodex() {
  return { format: 'ECT-CODEX', version: 1, exportedAt: new Date().toISOString(), entries: await listEntries() };
}

/**
 * Adds the entries of a Codex file. Never removes anything. An entry that is
 * already here is only replaced by a newer copy.
 */
export async function importCodex(payload) {
  if (payload?.format !== 'ECT-CODEX' || !Array.isArray(payload.entries)) throw new Error('NOT A CODEX FILE');
  const clean = [];
  let skipped = 0;
  for (const raw of payload.entries) { try { clean.push(cleanEntry(raw)); } catch { skipped += 1; } }
  return withEntries('readwrite', async (s) => {
    const res = { added: 0, updated: 0, unchanged: 0, skipped };
    for (const e of clean) {
      const old = await req(s.get(e.id));
      if (old && old.updatedAt >= e.updatedAt) { res.unchanged += 1; continue; }
      s.put(e);
      res[old ? 'updated' : 'added'] += 1;
    }
    return res;
  });
}

// ---------- portraits ----------
const STORED = 320; // size kept in the entry (gray, square)
const SCREEN = 160; // size of the visible "terminal pixels"

/**
 * Cuts a square out of a picture and turns it gray.
 * crop: { zoom 1-4, x 0-1, y 0-1 (where the square sits), bright -100..100 }
 */
export function cropPortrait(img, { zoom = 1, x = 0.5, y = 0.5, bright = 0 } = {}) {
  const side = Math.min(img.width, img.height) / zoom;
  const c = document.createElement('canvas');
  c.width = STORED; c.height = STORED;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, STORED, STORED);
  ctx.drawImage(img, (img.width - side) * x, (img.height - side) * y, side, side, 0, 0, STORED, STORED);
  const d = ctx.getImageData(0, 0, STORED, STORED);
  const px = d.data;
  const hist = new Uint32Array(256);
  const gray = new Uint8Array(STORED * STORED);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = (px[i * 4] * 77 + px[i * 4 + 1] * 150 + px[i * 4 + 2] * 29) >> 8;
    hist[gray[i]] += 1;
  }
  // Auto contrast: stretch the darkest and brightest 2% to black and white.
  const cut = gray.length * 0.02;
  let lo = 0; let hi = 255;
  for (let n = 0; lo < 254 && (n += hist[lo]) < cut; lo++);
  for (let n = 0; hi > lo + 1 && (n += hist[hi]) < cut; hi--);
  for (let i = 0; i < gray.length; i++) {
    const v = ((gray[i] - lo) / (hi - lo)) * 255 + bright;
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v;
    px[i * 4 + 3] = 255;
  }
  ctx.putImageData(d, 0, 0);
  return c;
}

const loadImage = (src) => new Promise((resolve, reject) => {
  const i = new Image();
  i.onload = () => resolve(i);
  i.onerror = () => reject(new Error('PICTURE COULD NOT BE READ'));
  i.src = src;
});
export const imageFromFile = async (file) => {
  const url = URL.createObjectURL(file);
  try { return await loadImage(url); } finally { URL.revokeObjectURL(url); }
};

// 4x4 ordered dither, the classic low-color computer picture pattern.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const LEVELS = 5;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * Draws a portrait as chunky, dithered terminal pixels in the current text
 * color, with raster lines. `source` is a canvas or a stored picture.
 */
export async function drawPortrait(canvas, source) {
  const img = typeof source === 'string' ? await loadImage(source) : source;
  const css = getComputedStyle(document.documentElement);
  let dark = rgb(css.getPropertyValue('--bg').trim());
  let light = rgb(css.getPropertyValue('--phosphor').trim());
  // Daylight mode has dark text on a light screen: swap so faces aren't negatives.
  if (dark[0] + dark[1] + dark[2] > light[0] + light[1] + light[2]) [dark, light] = [light, dark];
  canvas.width = SCREEN; canvas.height = SCREEN;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, SCREEN, SCREEN);
  const d = ctx.getImageData(0, 0, SCREEN, SCREEN);
  const px = d.data;
  for (let y = 0; y < SCREEN; y++) {
    const line = y % 4 === 3 ? 0.78 : 1; // darker raster line
    for (let x = 0; x < SCREEN; x++) {
      const i = (y * SCREEN + x) * 4;
      const v = px[i] / 255 + BAYER[(y % 4) * 4 + (x % 4)] / (LEVELS - 1);
      const t = (Math.round(Math.max(0, Math.min(1, v)) * (LEVELS - 1)) / (LEVELS - 1)) * line;
      for (let k = 0; k < 3; k++) px[i + k] = dark[k] + (light[k] - dark[k]) * t;
      px[i + 3] = 255;
    }
  }
  ctx.putImageData(d, 0, 0);
}

/** "NO IMAGE ON FILE" figure for entries without a picture. */
export function placeholderPortrait(category) {
  const c = document.createElement('canvas');
  c.width = STORED; c.height = STORED;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(0, 0, STORED, STORED);
  ctx.fillStyle = '#8a8a8a';
  if (category === CODEX_CATEGORIES[0]) {
    ctx.beginPath(); ctx.arc(160, 125, 58, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(160, 300, 115, 100, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.font = 'bold 200px "Courier New", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 160, 170);
  }
  return c;
}
