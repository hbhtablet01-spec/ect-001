// GRAPHICS QUALITY presets: one tap sets every screen effect, from LOW (lightest
// on the tablet) to ULTRA (every effect on). The diagnostics test measures each
// one and recommends the best this device can run smoothly.

// Keys are the display settings as look() returns them.
export const GRAPHICS_PRESETS = {
  low: { label: 'LOW', note: 'No effects. Smoothest, longest battery.', scan: 'off', glow: 'off', roll: 'off', curve: 'off', damage: 'off', dust: 'off', distortion: 0, wave: 0 },
  medium: { label: 'MEDIUM', note: 'Light scanlines and glow, curved screen, nothing moving.', scan: 'light', glow: 'light', roll: 'off', curve: 'on', damage: 'off', dust: 'off', distortion: 0, wave: 0 },
  high: { label: 'HIGH', note: 'The standard look, with the rolling band.', scan: 'light', glow: 'light', roll: 'on', curve: 'on', damage: 'off', dust: 'off', distortion: 0, wave: 35 },
  ultra: { label: 'ULTRA', note: 'Heavy scanlines and glow, wear and tear, distortion.', scan: 'heavy', glow: 'heavy', roll: 'on', curve: 'on', damage: 'light', dust: 'light', distortion: 35, wave: 60 },
};
export const PRESET_ORDER = ['low', 'medium', 'high', 'ultra'];
const KEYS = ['scan', 'glow', 'roll', 'curve', 'damage', 'dust', 'distortion', 'wave'];
// The saved setting each key is stored under.
export const PREF_NAMES = { scan: 'scanlines', glow: 'glow', roll: 'roll', curve: 'curve', damage: 'damage', dust: 'dust', distortion: 'distortion', wave: 'wave' };

/** The preset the current settings match exactly, or 'custom'. */
export function presetOf(look) {
  return PRESET_ORDER.find((id) => KEYS.every((k) => String(GRAPHICS_PRESETS[id][k]) === String(look[k]))) ?? 'custom';
}

/** Saved settings ({ prefName: value }) for a preset. */
export const presetPrefs = (id) => Object.fromEntries(KEYS.map((k) => [PREF_NAMES[k], GRAPHICS_PRESETS[id][k]]));

/**
 * The best preset that ran smoothly in the test: the highest one that keeps
 * 50 frames a second (or, on a screen that can't reach that, stays within 10% of
 * LOW) without many more choppy frames than LOW. LOW if none does.
 * graphics: { [presetId]: { fps, slowPct, paused } }. Null if the test was interrupted.
 */
export function recommendPreset(graphics) {
  const runs = PRESET_ORDER.filter((id) => graphics?.[id]);
  if (!runs.includes('low') || runs.some((id) => graphics[id].paused)) return null;
  const base = graphics.low;
  const smooth = (g) => g.fps >= Math.min(50, base.fps * 0.9) && g.slowPct <= Math.max(10, base.slowPct + 10);
  return [...runs].reverse().find((id) => smooth(graphics[id])) ?? 'low';
}
