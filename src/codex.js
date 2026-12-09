// Codex: lore entries (people, factions, places...) with terminal-style portraits.
import { DIRECTIVES } from './content.js';
import { karmaById } from './karma.js';
// Kept in its own small database on this tablet, shared by LIVE and TRAINING
// and untouched by START NEW EVENT. Pictures are never part of the app files.

export const CODEX_CATEGORIES = [
  'ENCLAVE PERSONNEL', 'WASTELANDERS', 'FACTIONS', 'LOCATIONS', 'ITEMS & TECHNOLOGY', 'CREATURES & CONTAGIONS', 'HISTORY & LORE',
];
export const CODEX_LIMITS = { name: 60, title: 80, affiliation: 80, status: 40, location: 120, description: 4000, source: 120 };
// Fields that can be marked [CLASSIFIED]: shown only on the [CLASSIFIED] page.
export const CLASSIFIABLE = { title: 'ROLE', affiliation: 'AFFILIATION', status: 'STATUS', location: 'LAST KNOWN LOCATION', description: 'DESCRIPTION', pic: 'PICTURE' };
export const CLASSIFIED = '[CLASSIFIED]';
// People and factions carry a karma level, set by hand.
export const KARMA_CATEGORIES = ['ENCLAVE PERSONNEL', 'WASTELANDERS', 'FACTIONS'];
// Entries about one person carry a LAST KNOWN LOCATION.
export const PEOPLE_CATEGORIES = ['ENCLAVE PERSONNEL', 'WASTELANDERS'];
/** A copy that is safe to show: the real text of marked fields is not in it, nor the [CLASSIFIED] directive. */
export function publicEntry(e) {
  const out = { ...e };
  delete out.directive;
  for (const k of e?.classified ?? []) out[k] = k === 'pic' ? null : CLASSIFIED;
  return out;
}
const PIC_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PIC_CHARS = 400000;

// LIVE and TRAINING share the real Codex; DEMO MODE has its own sample Codex.
export const CODEX_DBS = { main: 'ect-codex', demo: 'ect-codex-demo' };
let DB_NAME = CODEX_DBS.main;
export const useCodex = (book) => { DB_NAME = CODEX_DBS[book] ?? CODEX_DBS.main; };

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
    location: text('location'), // people only: see below
    description: text('description'),
    pic: typeof raw?.pic === 'string' && raw.pic.length <= MAX_PIC_CHARS && PIC_PATTERN.test(raw.pic) ? raw.pic : null,
    pending: raw?.pending === true, // filed by an intel mission, not accepted yet
    source: text('source'),
    classified: Object.keys(CLASSIFIABLE).filter((k) => Array.isArray(raw?.classified) && raw.classified.includes(k)),
    inMissions: raw?.inMissions !== false, // may the mission generator use this entry?
    forId: /^[\w-]{1,60}$/.test(raw?.forId ?? '') ? raw.forId : null, // inbox report about an existing entry
    directive: '', // [CLASSIFIED] order for missions about this entry
    karma: '', // karma level id (people and factions)
    updatedAt: Number.isNaN(Date.parse(raw?.updatedAt)) ? new Date().toISOString() : new Date(raw.updatedAt).toISOString(),
  };
  if (!e.name) throw new Error('NAME REQUIRED');
  if (!PEOPLE_CATEGORIES.includes(e.category) || !e.location) { delete e.location; e.classified = e.classified.filter((k) => k !== 'location'); }
  if (DIRECTIVES[e.category]?.[raw?.directive]) e.directive = raw.directive; else delete e.directive;
  if (KARMA_CATEGORIES.includes(e.category) && karmaById(raw?.karma)) e.karma = raw.karma; else delete e.karma;
  return e;
}

/** Accepted entries, or the intel inbox with { pending: true }. */
export async function listEntries({ pending = false } = {}) {
  const all = (await withEntries('readonly', (s) => req(s.getAll()))).filter((e) => !!e.pending === pending);
  return all.sort((a, b) => CODEX_CATEGORIES.indexOf(a.category) - CODEX_CATEGORIES.indexOf(b.category) || a.name.localeCompare(b.name));
}
export const getEntry = (id) => withEntries('readonly', (s) => req(s.get(id)));
export async function saveEntry(raw) {
  const e = cleanEntry({ ...raw, updatedAt: new Date().toISOString() });
  await withEntries('readwrite', (s) => req(s.put(e)));
  return e;
}
export const removeEntry = (id) => withEntries('readwrite', (s) => req(s.delete(id)));
export const clearEntries = () => withEntries('readwrite', (s) => req(s.clear()));

// ---------- files ----------
export async function exportCodex() {
  return { format: 'ECT-CODEX', version: 1, exportedAt: new Date().toISOString(), entries: [...await listEntries(), ...await listEntries({ pending: true })] };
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
 * crop: { zoom 0.5-4 (below 1 shows the whole picture), x 0-1, y 0-1 (where
 * the square sits), bright -100..100, invert }
 */
export function cropPortrait(img, { zoom = 1, x = 0.5, y = 0.5, bright = 0, invert = false } = {}) {
  const side = Math.min(img.width, img.height) / zoom;
  const c = document.createElement('canvas');
  c.width = STORED; c.height = STORED;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = backdrop(img);
  ctx.fillRect(0, 0, STORED, STORED);
  const k = STORED / side;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -(img.width - side) * x * k, -(img.height - side) * y * k, img.width * k, img.height * k);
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
    const v = ((gray[i] - lo) / (hi - lo)) * 255 * (invert ? -1 : 1) + (invert ? 255 : 0) + bright;
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v;
    px[i * 4 + 3] = 255;
  }
  ctx.putImageData(d, 0, 0);
  return c;
}

// Color behind see-through pictures and around small ones: the opposite of the
// ink for transparent logos, otherwise the picture's own border.
function backdrop(img) {
  const n = 24;
  const c = document.createElement('canvas');
  c.width = n; c.height = n;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, n, n);
  const px = ctx.getImageData(0, 0, n, n).data;
  let alpha = 0; let ink = 0; let border = 0; let edges = 0;
  for (let i = 0; i < n * n; i++) {
    const a = px[i * 4 + 3] / 255;
    const l = (px[i * 4] * 77 + px[i * 4 + 1] * 150 + px[i * 4 + 2] * 29) / 256;
    alpha += a; ink += l * a;
    if (i < n || i >= n * (n - 1) || i % n === 0 || i % n === n - 1) { border += l; edges += 1; }
  }
  if (alpha < n * n * 0.95) return alpha && ink / alpha < 128 ? '#fff' : '#000';
  const v = Math.round(border / edges);
  return `rgb(${v},${v},${v})`;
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
 * color (or `colors`), with raster lines. `source` is a canvas or a stored picture.
 */
// Finished portraits, kept so a page full of them isn't worked out again on every redraw.
const drawn = new Map(); // string pictures, by picture and colors
const drawnObj = new WeakMap(); // canvas pictures: object -> Map(colors -> result)
const MAX_DRAWN = 80;

export async function drawPortrait(canvas, source, colors = null) {
  const css = getComputedStyle(document.documentElement);
  let dark = rgb(colors?.bg ?? css.getPropertyValue('--bg').trim());
  let light = rgb(colors?.phosphor ?? css.getPropertyValue('--phosphor').trim());
  // Daylight mode has dark text on a light screen: swap so faces aren't negatives.
  if (dark[0] + dark[1] + dark[2] > light[0] + light[1] + light[2]) [dark, light] = [light, dark];
  const tint = `${dark}|${light}`;
  const byObj = typeof source === 'string' ? null : (drawnObj.get(source) ?? drawnObj.set(source, new Map()).get(source));
  const hit = byObj ? byObj.get(tint) : drawn.get(`${tint}|${source}`);
  canvas.width = SCREEN; canvas.height = SCREEN;
  if (hit) { canvas.getContext('2d').drawImage(hit, 0, 0); return; }
  const img = typeof source === 'string' ? await loadImage(source) : source;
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
  const keep = document.createElement('canvas');
  keep.width = SCREEN; keep.height = SCREEN;
  keep.getContext('2d').drawImage(canvas, 0, 0);
  if (byObj) byObj.set(tint, keep);
  else {
    if (drawn.size >= MAX_DRAWN) drawn.delete(drawn.keys().next().value);
    drawn.set(`${tint}|${source}`, keep);
  }
}

/** "NO IMAGE ON FILE" figure for entries without a picture (made once per kind). */
const placeholders = {};
export function placeholderPortrait(category) {
  if (category === 'ENCLAVE PERSONNEL') {
    const emblem = loadEmblem();
    if (emblem.complete && emblem.naturalWidth) return (placeholders.enclave ??= drawEmblem(emblem));
  }
  const kind = CODEX_CATEGORIES.indexOf(category) < 2 ? 'person' : 'other';
  return (placeholders[kind] ??= drawPlaceholder(category));
}
// ENCLAVE PERSONNEL without a picture show the Enclave emblem (icons/emblem.png: white on clear).
let emblemImg = null;
/** Starts loading the emblem (call at startup, so it is ready before the Codex is opened). */
export function loadEmblem() {
  if (!emblemImg && typeof Image !== 'undefined') { emblemImg = new Image(); emblemImg.src = './icons/emblem.png'; }
  return emblemImg ?? {};
}
function drawEmblem(img) {
  const c = document.createElement('canvas');
  c.width = STORED; c.height = STORED;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(0, 0, STORED, STORED);
  const size = STORED * 0.78;
  ctx.globalAlpha = 0.85;
  ctx.drawImage(img, (STORED - size) / 2, (STORED - size) / 2, size, size);
  return c;
}
function drawPlaceholder(category) {
  const c = document.createElement('canvas');
  c.width = STORED; c.height = STORED;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(0, 0, STORED, STORED);
  ctx.fillStyle = '#8a8a8a';
  if (CODEX_CATEGORIES.indexOf(category) < 2) {
    ctx.beginPath(); ctx.arc(160, 125, 58, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(160, 300, 115, 100, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.font = 'bold 200px "Courier New", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 160, 170);
  }
  return c;
}

// ---------- souvenir / review file ----------
export const roleLine = (e) => (/^n\/a$/i.test(e.title) ? 'ROLE: N/A' : e.title);
export const SOUVENIR_COLORS = { bg: '#050F08', phosphor: '#1AFF80' };
const safe = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * One entry as a single stand-alone web page: basic green, light scanlines.
 * No scripts and no internet, so it opens on any phone or computer.
 * `portrait` is a picture already drawn in SOUVENIR_COLORS. entry.badgesHtml (service records)
 * is trusted markup made by the app; entry.file names the file.
 */
export function buildSouvenir(entry, portrait, footer) {
  const row = (label, v) => `<p><span>${label}:</span> ${safe(v || 'N/A')}</p>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safe(entry.name)} - Enclave Archive</title>
<style>
*{box-sizing:border-box}
html,body{margin:0;background:#020302;color:#1AFF80;font:17px/1.5 "Courier New","Lucida Console",monospace;text-shadow:0 0 3px #1AFF8066}
body{min-height:100vh;display:flex;justify-content:center;align-items:flex-start;padding:26px 14px}
main{width:100%;max-width:760px;background:#050F08;border:2px solid #14B85C;border-radius:26px;padding:22px 20px;box-shadow:inset 0 0 80px 10px rgba(0,0,0,.75),0 0 24px #1AFF8033;position:relative;overflow:hidden}
main::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:2;background:repeating-linear-gradient(to bottom,transparent 0 2px,rgba(0,0,0,.25) 2px 4px)}
main::after{content:"";position:absolute;left:0;right:0;top:0;height:140px;pointer-events:none;z-index:2;opacity:.25;background:linear-gradient(to bottom,transparent,#1AFF8066 50%,transparent);animation:roll 8s linear infinite}
@keyframes roll{from{transform:translateY(-160px)}to{transform:translateY(110vh)}}
@media (prefers-reduced-motion:reduce){main::after{display:none}}
.bar,footer,span{color:#14B85C}
.bar{border-bottom:1px dashed #0C5A2E;padding-bottom:8px;margin:0 0 16px;letter-spacing:.08em}
.top{display:flex;flex-wrap:wrap;gap:20px}
.pic{padding:8px;border:2px solid #14B85C;align-self:flex-start}
.pic img{display:block;width:240px;max-width:100%;height:auto;image-rendering:pixelated}
.who{flex:1 1 220px;min-width:0;overflow-wrap:anywhere}
h1{font-size:1.5rem;letter-spacing:.06em;margin:.1em 0 .4em}
.who p{margin:.4em 0}
.text{white-space:pre-wrap;overflow-wrap:anywhere;border-top:1px dashed #0C5A2E;margin:18px 0 0;padding-top:14px}
.medals{display:flex;flex-wrap:wrap;gap:12px 18px;border-top:1px dashed #0C5A2E;margin:18px 0 0;padding-top:14px}.medal{display:flex;gap:10px;align-items:center;flex:1 1 260px;min-width:0}.medal svg{width:56px;height:56px;flex:none;filter:drop-shadow(0 0 3px #1AFF8066)}
footer{border-top:1px dashed #0C5A2E;margin-top:20px;padding-top:10px;font-size:.8rem}
</style></head><body><main>
<p class="bar">ENCLAVE ARCHIVE // ${safe(entry.category)}</p>
<div class="top"><div class="pic"><img src="${safe(portrait)}" alt="${safe(entry.name)}"></div>
<div class="who"><h1>${safe(entry.name)}</h1>${entry.title ? `<p>${safe(roleLine(entry))}</p>` : ''}${row('AFFILIATION', entry.affiliation)}${row('STATUS', entry.status)}</div></div>
${entry.badgesHtml ? `<div class="medals">${entry.badgesHtml}</div>` : ''}
<div class="text">${safe(entry.description) || 'NO FURTHER INFORMATION ON FILE.'}</div>
<footer>${safe(footer)}</footer>
</main></body></html>
`;
}

export async function souvenirFile(entry, footer) {
  const canvas = document.createElement('canvas');
  await drawPortrait(canvas, entry.pic ?? placeholderPortrait(entry.category), SOUVENIR_COLORS);
  return { name: `${entry.file ?? `CODEX_${entry.name.replace(/\W+/g, '_')}`}.html`, html: buildSouvenir(entry, canvas.toDataURL('image/png'), footer) };
}
