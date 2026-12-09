// Field map: Ballahack Airsoft's published field map, stored on this tablet
// and redrawn in the terminal's own colors.
// The image is NOT part of the app files (it belongs to Ballahack). The
// tablet downloads it once from their website while online, then keeps it in
// its own small database so the MAP page works offline.

export const BALLAHACK_MAP_URL = 'https://ballahackairsoft.com/cdn/shop/files/blank_ballahack_map_24_2000x.jpg?v=1724874732';
export const BALLAHACK_MAP_PAGE = 'https://ballahackairsoft.com/pages/the-field';

const DB_NAME = 'ect-map';
const KEY = 'field';

function openDb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function withStore(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('files', mode);
      const out = fn(tx.objectStore('files'));
      tx.oncomplete = () => resolve(out?.result);
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
}

/** { blob, source, savedAt } or undefined */
export const loadMap = () => withStore('readonly', (s) => s.get(KEY));
export const saveMap = (blob, source) => withStore('readwrite', (s) => s.put({ blob, source, savedAt: new Date().toISOString() }, KEY));
export const removeMap = () => withStore('readwrite', (s) => s.delete(KEY));

export async function downloadBallahackMap() {
  const res = await fetch(BALLAHACK_MAP_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error(`DOWNLOAD FAILED (${res.status})`);
  const blob = await res.blob();
  if (!blob.type.startsWith('image/')) throw new Error('DOWNLOAD WAS NOT AN IMAGE');
  await saveMap(blob, 'Ballahack Airsoft website');
  return blob;
}

// Any CSS color -> [r, g, b]
function rgbOf(color) {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = '#000';
  c.fillStyle = color;
  const v = c.fillStyle;
  if (v.startsWith('#')) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
  return (v.match(/\d+/g) || [0, 0, 0]).slice(0, 3).map(Number);
}

// Where the A-J / 1-16 grid sits inside Ballahack's 2000 x 2920 map image,
// as fractions of the image (measured from the published file).
export const BALLAHACK_GRID = { x0: 192 / 2000, x1: 1832 / 2000, y0: 117 / 2920, y1: 2752 / 2920, cols: 'ABCDEFGHIJ', rows: 16 };

/** Grid square like "D-7" for a point given as fractions of the image, or null if off the grid. */
export function gridRef(fx, fy, g = BALLAHACK_GRID) {
  const cx = (fx - g.x0) / (g.x1 - g.x0);
  const cy = (fy - g.y0) / (g.y1 - g.y0);
  if (cx < 0 || cx >= 1 || cy < 0 || cy >= 1) return null;
  return `${g.cols[Math.floor(cx * g.cols.length)]}-${Math.floor(cy * g.rows) + 1}`;
}

/** Is the picture mostly light? (average brightness of a sample of pixels above the middle) */
export function isLightImage(px) {
  let sum = 0;
  let n = 0;
  const step = Math.max(4, Math.floor(px.length / 4 / 20000) * 4);
  for (let i = 0; i < px.length; i += step) { sum += (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8; n += 1; }
  return n > 0 && sum / n > 128;
}

// The last recolored map, so redrawing the page (zoom, waypoints) is instant.
let cache = null;

/**
 * Draw the map into `canvas`, recolored: dark parts of the image become the
 * screen background, bright parts become the text color (Pip-Boy style).
 * `version` identifies the stored file (its saved time) for the cache.
 */
export async function drawThemedMap(canvas, blob, version = '') {
  const css = getComputedStyle(document.documentElement);
  const bg = rgbOf(css.getPropertyValue('--bg').trim() || '#000');
  const fg = rgbOf(css.getPropertyValue('--phosphor').trim() || '#0f0');
  const key = `${version}|${bg}|${fg}`;
  if (cache?.key === key) {
    canvas.width = cache.canvas.width;
    canvas.height = cache.canvas.height;
    canvas.getContext('2d').drawImage(cache.canvas, 0, 0);
    return;
  }
  const img = await createImageBitmap(blob);
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  img.close?.();
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  // A light map (dark lines on white paper, like an event map handed to players) is turned
  // around, so the paper becomes the dark screen and the lines glow in the text color.
  const flip = isLightImage(px);
  // Lookup table: brightness 0-255 -> output color (with a little contrast boost).
  const lut = new Uint8ClampedArray(256 * 3);
  for (let l = 0; l < 256; l++) {
    const t = Math.min(1, Math.max(0, (l / 255 - 0.06) * 1.25));
    for (let k = 0; k < 3; k++) lut[l * 3 + k] = bg[k] + (fg[k] - bg[k]) * t;
  }
  for (let i = 0; i < px.length; i += 4) {
    const l0 = (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8;
    const l = flip ? 255 - l0 : l0;
    px[i] = lut[l * 3]; px[i + 1] = lut[l * 3 + 1]; px[i + 2] = lut[l * 3 + 2];
  }
  ctx.putImageData(data, 0, 0);
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext('2d').drawImage(canvas, 0, 0);
  cache = { key, canvas: copy };
}
