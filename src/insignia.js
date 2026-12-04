// INSIGNIA: the 12 contractor icons and the commendation badges.
// Simple line drawings made for this app, drawn in the screen's text color.
// Icons are shown through the Codex picture filter (terminal pixels); badges stay sharp.

const f = (n) => Number(n.toFixed(1));
const at = (r, deg, cx = 24, cy = 24) => [f(cx + r * Math.cos((deg * Math.PI) / 180)), f(cy + r * Math.sin((deg * Math.PI) / 180))];
const poly = (pts) => `M${pts.map((p) => p.join(' ')).join('L')}Z`;
const ring = (n, r1, r2, cx = 24, cy = 24, turn = -90) => poly(Array.from({ length: n * 2 }, (_, i) => at(i % 2 ? r2 : r1, turn + (i * 180) / n, cx, cy)));

const gear = (() => {
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = i * 45; pts.push(at(13, a - 17), at(18, a - 9), at(18, a + 9), at(13, a + 17)); }
  return poly(pts);
})();
const FILL = 'fill="currentColor" stroke="none"';

// Line drawings on a 48 x 48 grid.
const DRAW = {
  wings: `<path d="M20 15h8v11l-4 5-4-5z"/><path d="M17 17L4 13M17 21L6 19M17 25L9 25M18 29L13 31M31 17L44 13M31 21L42 19M31 25L39 25M30 29L35 31"/><path d="M21 34l3 8 3-8"/>`,
  skull: `<path d="M12 24a12 12 0 1 1 24 0v6h-4v6H16v-6h-4z"/><circle cx="18.5" cy="23" r="3.2" ${FILL}/><circle cx="29.5" cy="23" r="3.2" ${FILL}/><path d="M24 27l-2 3h4z" ${FILL}/><path d="M20.5 36v-3.5M24 36v-3.5M27.5 36v-3.5"/>`,
  gasmask: `<path d="M14 13h20l2 15-6 8H18l-6-8z"/><circle cx="19" cy="21" r="3.6"/><circle cx="29" cy="21" r="3.6"/><path d="M14 15L7 10M34 15l7-5"/><path d="M20 36h8v7h-8z"/><path d="M20 39.5h8"/>`,
  biohazard: `<circle cx="24" cy="15.5" r="8"/><circle cx="16.6" cy="28.3" r="8"/><circle cx="31.4" cy="28.3" r="8"/><circle cx="24" cy="24" r="3.4" ${FILL}/><circle cx="24" cy="24" r="20" stroke-dasharray="7 5"/>`,
  radiation: `<circle cx="24" cy="24" r="3.4" ${FILL}/><g ${FILL}><path d="M21 18.8L16 10.1A16 16 0 0 1 32 10.1L27 18.8A6 6 0 0 0 21 18.8Z"/><path d="M30 24L40 24A16 16 0 0 1 32 37.9L27 29.2A6 6 0 0 0 30 24Z"/><path d="M21 29.2L16 37.9A16 16 0 0 1 8 24L18 24A6 6 0 0 0 21 29.2Z"/></g><circle cx="24" cy="24" r="21"/>`,
  crosshair: `<circle cx="24" cy="24" r="14"/><circle cx="24" cy="24" r="6"/><path d="M24 3v12M24 33v12M3 24h12M33 24h12"/><circle cx="24" cy="24" r="1.6" ${FILL}/>`,
  paw: `<ellipse cx="24" cy="31" rx="8.5" ry="7" ${FILL}/><circle cx="12.5" cy="21" r="3.8" ${FILL}/><circle cx="19" cy="13.5" r="3.8" ${FILL}/><circle cx="29" cy="13.5" r="3.8" ${FILL}/><circle cx="35.5" cy="21" r="3.8" ${FILL}/>`,
  gear: `<path d="${gear}"/><circle cx="24" cy="24" r="5.5"/>`,
  bolt: `<path d="M28 3L11 27h11l-4 18 19-26H26z"/>`,
  bottlecap: `<path d="${ring(14, 20, 17)}"/><circle cx="24" cy="24" r="12"/><path d="${ring(5, 7, 3)}" ${FILL}/>`,
  syringe: `<g transform="rotate(-45 24 24)"><path d="M12 20h18v8H12zM30 24h6M36 18v12M30 17v14M12 24H3"/><path d="M16 20v3M20 20v3M24 20v3"/></g>`,
  atom: `<ellipse cx="24" cy="24" rx="20" ry="7.5"/><ellipse cx="24" cy="24" rx="20" ry="7.5" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="20" ry="7.5" transform="rotate(120 24 24)"/><circle cx="24" cy="24" r="3.6" ${FILL}/>`,
  // badge-only marks
  check: `<path d="M11 25l9 9 17-19"/>`,
  chevrons2: `<path d="M10 22l14-9 14 9M10 34l14-9 14 9"/>`,
  chevrons3: `<path d="M10 15l14-8 14 8M10 26l14-8 14 8M10 37l14-8 14 8"/>`,
  swap: `<path d="M6 16h30M30 9l7 7-7 7M42 32H12M18 25l-7 7 7 7"/>`,
  links: `<g transform="rotate(-35 24 24)"><rect x="3" y="17" width="24" height="14" rx="7"/><rect x="21" y="17" width="24" height="14" rx="7"/></g>`,
  eye: `<path d="M3 24c9-13 33-13 42 0-9 13-33 13-42 0z"/><circle cx="24" cy="24" r="6.5" ${FILL}/>`,
  arrow: `<path d="M24 43V9M11 22L24 9l13 13"/>`,
  dot: `<circle cx="24" cy="24" r="9" ${FILL}/>`,
};

// The 12 contractor icons, in the order shown.
export const ICONS = [
  ['wings', 'WINGS'], ['skull', 'SKULL'], ['gasmask', 'GAS MASK'], ['biohazard', 'BIOHAZARD'],
  ['radiation', 'RADIATION'], ['crosshair', 'CROSSHAIR'], ['paw', 'PAW PRINT'], ['gear', 'GEAR'],
  ['bolt', 'LIGHTNING'], ['bottlecap', 'BOTTLE CAP'], ['syringe', 'SYRINGE'], ['atom', 'ATOM'],
].map(([id, name]) => ({ id, name }));
export const isIcon = (id) => ICONS.some((i) => i.id === id);

const svg = (body, { stroke = 'currentColor', width = 2.6, cls = '', label = '' } = {}) => `<svg ${cls ? `class="${cls}" ` : ''}viewBox="0 0 48 48" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="square" stroke-linejoin="miter">${body}</svg>`;

/** An icon as sharp SVG in the text color (for buttons). */
export const iconSvg = (id, cls = 'icon') => svg(DRAW[id] ?? '', { cls });

// Badge outlines; s = size of the mark inside, dy = nudge down.
const FRAMES = {
  circle: { d: '<circle cx="24" cy="24" r="21.5"/>', s: 0.5 },
  ring: { d: '<circle cx="24" cy="24" r="21.5"/><circle cx="24" cy="24" r="17.5" stroke-width="1.4"/>', s: 0.46 },
  shield: { d: '<path d="M24 2.5l19 6v14c0 12-8.5 19.5-19 23-10.5-3.5-19-11-19-23v-14z"/>', s: 0.46, dy: -1 },
  hex: { d: `<path d="${poly(Array.from({ length: 6 }, (_, i) => at(22, -90 + i * 60)))}"/>`, s: 0.5 },
  diamond: { d: '<path d="M24 1.5L46.5 24 24 46.5 1.5 24z"/>', s: 0.42 },
  star: { d: `<path d="${ring(5, 23, 10.5, 24, 26)}"/>`, s: 0.3, dy: 2 },
  seal: { d: `<path d="${ring(16, 23, 20)}"/><circle cx="24" cy="24" r="16.5" stroke-width="1.4"/>`, s: 0.5 },
};

/** A commendation badge as sharp SVG in the text color. badge = [frame, mark]. */
export function badgeSvg([frame, mark], label = '') {
  const fr = FRAMES[frame] ?? FRAMES.circle;
  const k = 24 - 24 * fr.s;
  return svg(`${fr.d}<g transform="translate(${f(k)} ${f(k + (fr.dy ?? 0))}) scale(${fr.s})" stroke-width="${f(2.6 / fr.s)}">${DRAW[mark] ?? ''}</g>`, { cls: 'badge', label });
}

// ---------- icons as pictures (for the terminal-pixel filter and souvenirs) ----------
const STORED = 320; // same size as a Codex picture
const cache = new Map();
/** A premade icon drawn light on dark gray, ready for drawPortrait(). Browser only. */
export async function iconPicture(id) {
  if (!cache.has(id)) {
    cache.set(id, (async () => {
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg(DRAW[id] ?? '', { stroke: '#dedede', width: 2.8 }).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${STORED}" height="${STORED}" `).replaceAll('currentColor', '#dedede'))}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = STORED; c.height = STORED;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1c1c1c';
      ctx.fillRect(0, 0, STORED, STORED);
      ctx.drawImage(img, 26, 26, STORED - 52, STORED - 52);
      return c;
    })());
  }
  return cache.get(id);
}
