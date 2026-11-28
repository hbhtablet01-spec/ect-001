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

/**
 * Draw the map into `canvas`, recolored: dark parts of the image become the
 * screen background, bright parts become the text color (Pip-Boy style).
 */
export async function drawThemedMap(canvas, blob) {
  const css = getComputedStyle(document.documentElement);
  const bg = rgbOf(css.getPropertyValue('--bg').trim() || '#000');
  const fg = rgbOf(css.getPropertyValue('--phosphor').trim() || '#0f0');
  const img = await createImageBitmap(blob);
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  img.close?.();
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  // Lookup table: brightness 0-255 -> output color (with a little contrast boost).
  const lut = new Uint8ClampedArray(256 * 3);
  for (let l = 0; l < 256; l++) {
    const t = Math.min(1, Math.max(0, (l / 255 - 0.06) * 1.25));
    for (let k = 0; k < 3; k++) lut[l * 3 + k] = bg[k] + (fg[k] - bg[k]) * t;
  }
  for (let i = 0; i < px.length; i += 4) {
    const l = (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8;
    px[i] = lut[l * 3]; px[i + 1] = lut[l * 3 + 1]; px[i + 2] = lut[l * 3 + 2];
  }
  ctx.putImageData(data, 0, 0);
}
