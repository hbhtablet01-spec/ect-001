// Screens and buttons. Everything that saves data goes through store.js.
import { DEPARTMENTS, departmentFor, chainTitle, MIX_LEVELS, mixOf, departmentOn, withGen } from './departments.js';
import { Store, APP_VERSION } from './store.js';
import { generateMission, chainStepMission, chainBlocked, countCores, coreKeyOf, itemOrder, CHAINS, GENERATOR_VERSION } from './generator.js';
import { CATEGORIES, renameCategory, DIFFICULTIES, NEEDS, TEMPLATES, POOLS, SCARCITY, DIRECTIVES } from './content.js';
import { GRAPHICS_PRESETS, PRESET_ORDER, presetOf, presetPrefs } from './graphics.js';
import { contractorKarma, karmaById, karmaConfig, KARMA_RANGE, KARMA_MAX, missionKarma, earnedKarma, signed, setKarmaConfig, cleanKarma, storedKarma, templateKarma, levelScore } from './karma.js';
import { souvenirGif } from './souvenir.js';
import { applyDistortion, pageWave } from './distort.js';
import { bootLines, loadingLine } from './startup.js';
import { applyOrder, currentOrder, startArranging, stopArranging, arranging } from './arrange.js';
import { Annex, BASIS, EXTRAS, cleanItem, itemStatus, newId } from './annex.js';
import { cleanPlan, planFromForm, planText, planOptions, planProgress, PLAN_FIELDS, COLUMNS, ROW_DEFAULTS, FOCUS, buildPlanFile, readPlanFile, planCounts, mergePlans, replacePlan } from './warplan.js';
import { applyWear, watchWear } from './wear.js';
import { ICONS, iconSvg, badgeSvg, iconPicture } from './insignia.js';
import { COMMENDATIONS, commendationsFor, newCommendations, HAND_LIMITS } from './commendations.js';
import { seedDemo, seedDemoCodex } from './demo.js';
import { SPECIAL, GOAT_LENGTH, HEALTH_LENGTH, CONDITIONS, SEVERITIES, enteredResult, drawTest, specialFromPicks, cleanSpecial, specialTotal, occupationFor, diagnosisFromPicks, diagnosisView } from './testing.js';
import { boardsFor, leaderboard as leaderRows } from './leaderboard.js';
import { TOURS, TOUR_KINDS, tourSteps, clampStep } from './tutorial.js';
import { readMergeFile, mergeRows, mergePlayers } from './merge.js';
import { passRecord, checkPassphrase, okPin, makePin, checkPin } from './devlock.js';
import { PERMS, PERM_MODES, allowed, withTick, needForAction, needForForm, needForInput } from './permissions.js';
import { PAGES, PAGE_CHOICES, ACCESS_MODES, pageChoices, pageAccess, withPage, migratePages, pageOfRoute, pageForAction, pageForInput, pageHideSelector,
  chainAllowed, withChain, cleanOperator, operatorLine, designation, buildSettingsFile, readSettingsFile, SETTINGS_PARTS } from './access.js';
import {
  scoreMission, scoringOn, SCORE_PARTS, MERIT_TABLE, BENEFIT_TIERS,
  PRESETS, applyPreset, addCurrency, formatReward, balances, rankFor, currencyName, totalsPromised, rewardFor,
  ranksActive, rankTotal, suggestedMinRank, rankNameAt, MISSIONS, MISSIONS_NAME, defaultEconomy,
} from './economy.js';
import {
  runBenchmark, formatReport, batteryLog, batterySupported, startBatteryLog, resumeBatteryLog, stopBatteryLog,
  batterySummary, formatBatteryLog,
} from './diagnostics.js';
import {
  SOUND_LIST, SOUND_DEFAULTS, soundSettings, saveSoundSettings, play, unlockAudioOnFirstGesture,
} from './sound.js';
import {
  loadMap, saveMap, removeMap, downloadBallahackMap, drawThemedMap, gridRef, BALLAHACK_MAP_PAGE,
} from './fieldmap.js';
import {
  CODEX_CATEGORIES, CODEX_LIMITS, listEntries, getEntry, saveEntry, removeEntry, clearEntries, useCodex, exportCodex, importCodex,
  cropPortrait, drawPortrait, imageFromFile, placeholderPortrait, loadEmblem, souvenirFile, roleLine, CLASSIFIABLE, publicEntry, KARMA_CATEGORIES, PEOPLE_CATEGORIES,
} from './codex.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const statusLabel = (st) => (st === 'cancelled' ? 'CANCELED' : String(st).toUpperCase());

const prefs = {
  get(k, d) { try { return localStorage.getItem(`ect:${k}`) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`ect:${k}`, v); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem(`ect:${k}`); } catch { /* ignore */ } },
};
// Access modes. BASIC needs no code: for handing the tablet to someone else.
// DIRECTOR is the operator's own mode (the DIRECTOR code, set at first start). It is
// never saved, so closing the app always returns to BASIC. DEVELOPER is entered only by
// pressing DEVELOPED BY … on the ABOUT page and giving the developer PIN (and, once on each
// device, the developer passphrase: src/devlock.js); it sees and
// may do everything, on any tablet. (Older versions stored 'simple', 'basic' or
// 'complex': all of those are BASIC now.) What BASIC and DIRECTOR may do and see is set in
// Developer Mode (src/permissions.js, src/access.js).
const TIERS = { base: 'BASIC', director: 'DIRECTOR', developer: 'DEVELOPER' };
let director = false;
const tier = () => (director ? 'director' : prefs.get('layout', 'base') === 'developer' ? 'developer' : 'base');
const dev = () => tier() === 'developer';
const perms = () => { try { return JSON.parse(prefs.get('perms', 'null')) ?? {}; } catch { return {}; } };
const can = (what) => dev() || allowed(perms(), tier(), what);
const refused = (need) => need && !can(need);
// Sees what is marked [CLASSIFIED]: Codex fields, directives, the agenda.
const cleared = () => director || dev();
const readJson = (key, fallback) => { try { return JSON.parse(prefs.get(key, 'null')) ?? fallback; } catch { return fallback; } };
const pagesSaved = () => readJson('pages', {});
const chainsSaved = () => readJson('chainperm', {});
/** 'shown', 'classified' or 'hidden' for this mode (src/access.js). */
const pageOf = (name) => pageAccess(pagesSaved(), tier(), pageOfRoute(name));
const chainOk = (c) => chainAllowed(chainsSaved(), tier(), c) && (!c.directive || agendaInMissions());
// Developer switches (PERMISSIONS page), kept on this tablet only:
// DIRECTOR WITHOUT A CODE: for players whose own device already asks them to log in.
const directorOpen = () => prefs.get('directoropen', 'off') === 'on';
// THE AGENDA SHAPES GENERATED MISSIONS: [CLASSIFIED] directives feed missions and chains only where this is on.
const agendaInMissions = () => prefs.get('agendagen', 'off') === 'on';
const canPlan = () => pageOf('warplan') === 'shown';
// A button or input that only works on a page this mode can't open.
const offPage = (page) => page && pageOf(page) !== 'shown';
function hideRefused(root) {
  if (dev()) return;
  for (const p of PERMS) if (p.hide && !can(p.id)) root.querySelectorAll(p.hide).forEach((el) => el.remove());
  for (const p of PAGES) if (pageOf(p.id) === 'hidden') root.querySelectorAll(pageHideSelector(p.id)).forEach((el) => el.remove());
}
// ---------------- terminal operator (first start) ----------------
const operator = () => { try { return cleanOperator(readJson('operator', null)); } catch { return null; } };
// The terminal's department, read from the operator's DEPARTMENT field (stored as `role`) (src/departments.js).
// MISSION GENERATION settings (PERMISSIONS page): departments on or off, and each one's mix.
const genConfig = () => readJson('genconfig', {});
const department = () => departmentFor(operator()?.role, genConfig());
/** Every chain, the department's own first. */
const chainsForDepartment = () => { const f = department().featured; return [...CHAINS].sort((x, y) => (f.includes(y.id) ? 1 : 0) - (f.includes(x.id) ? 1 : 0)); };
// Solid padlock drawn in the current text color, so it follows the display palette.
const LOCK_ICON = '<svg class="lock" viewBox="0 0 16 18" aria-hidden="true"><path fill="currentColor" d="M3 8V5.5a5 5 0 0 1 10 0V8h1a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h1Zm2.5 0h5V5.5a2.5 2.5 0 0 0-5 0V8Z"/></svg>';

const annex = new Annex(prefs);
let store;
let draft = null; // generated mission waiting for approval

// ---------------- look: Pip-Boy text colors + CRT effects ----------------
// Main colors follow the Pip-Boy display options in Fallout 3 / New Vegas.
const PALETTES = {
  green: {
    label: 'GREEN',
    dark: { phosphor: '#1AFF80', green: '#14B85C', dim: '#0C5A2E', bg: '#050F08', panel: '#08170D' },
    day: { phosphor: '#06351A', green: '#1D5E38', dim: '#7FB596', bg: '#DDF5E6', panel: '#CBEBD7' },
  },
  orange: {
    label: 'ORANGE',
    dark: { phosphor: '#FFB642', green: '#B8822F', dim: '#5E4218', bg: '#120C04', panel: '#1A1207' },
    day: { phosphor: '#3D2600', green: '#6B4A12', dim: '#C9A46A', bg: '#FBEFD9', panel: '#F3E1BF' },
  },
  blue: {
    label: 'BLUE',
    dark: { phosphor: '#2ECFFF', green: '#2193B5', dim: '#114A5C', bg: '#040D12', panel: '#07141B' },
    day: { phosphor: '#03303F', green: '#19566A', dim: '#7FB3C4', bg: '#DDF3FA', panel: '#C8E7F2' },
  },
  white: {
    label: 'WHITE',
    dark: { phosphor: '#C0FFFF', green: '#8AB8B8', dim: '#455C5C', bg: '#0A0D0D', panel: '#101515' },
    day: { phosphor: '#102020', green: '#3A5050', dim: '#9AB0B0', bg: '#EEF5F5', panel: '#DDE8E8' },
  },
};
// The contrast color marks warnings and sensitive details. The yellow is a
// lemon shade so it stays apart from the orange text option.
const CONTRASTS = {
  pink: { label: 'PINK', dark: { caution: '#FF7EB6', danger: '#FF4D5E' }, day: { caution: '#A0105A', danger: '#B0001E' } },
  yellow: { label: 'YELLOW', dark: { caution: '#F4FF3A', danger: '#FF4D5E' }, day: { caution: '#5C5600', danger: '#B0001E' } },
  red: { label: 'RED', dark: { caution: '#FF5A4D', danger: '#FF4D5E' }, day: { caution: '#B0001E', danger: '#B0001E' } },
  purple: { label: 'PURPLE', dark: { caution: '#C792FF', danger: '#FF4D5E' }, day: { caution: '#5B1AA8', danger: '#B0001E' } },
};
const SCAN_LEVELS = ['off', 'light', 'heavy'];
const TEXT_SIZES = [80, 90, 100, 115, 130, 150, 175]; // percent

function look() {
  const scanPref = prefs.get('scanlines', 'light');
  return {
    color: PALETTES[prefs.get('color', 'green')] ? prefs.get('color', 'green') : 'green',
    contrast: CONTRASTS[prefs.get('contrast', 'yellow')] ? prefs.get('contrast', 'yellow') : 'yellow',
    day: prefs.get('theme', 'dark') === 'day',
    scan: scanPref === 'on' ? 'heavy' : (SCAN_LEVELS.includes(scanPref) ? scanPref : 'light'),
    curve: prefs.get('curve', 'on') === 'off' ? 'off' : 'on',
    // Text glow: its own setting since dev-29; before that it followed the scanlines.
    glow: SCAN_LEVELS.includes(prefs.get('glow', '')) ? prefs.get('glow', '') : (scanPref === 'on' ? 'heavy' : (SCAN_LEVELS.includes(scanPref) ? scanPref : 'light')),
    roll: prefs.get('roll', 'on') === 'off' ? 'off' : 'on',
    damage: SCAN_LEVELS.includes(prefs.get('damage', 'off')) ? prefs.get('damage', 'off') : 'off',
    dust: SCAN_LEVELS.includes(prefs.get('dust', 'off')) ? prefs.get('dust', 'off') : 'off',
    distortion: Math.max(0, Math.min(100, Number(prefs.get('distortion', 0)) || 0)),
    wave: Math.max(0, Math.min(100, Number(prefs.get('wave', FACTORY_LOOK.wave)) || 0)),
    text: TEXT_SIZES.includes(Number(prefs.get('textsize', 100))) ? Number(prefs.get('textsize', 100)) : 100,
  };
}
const lookSummary = () => { const l = look(); return `${PALETTES[l.color].label} text, ${CONTRASTS[l.contrast].label} contrast, ${l.day ? 'daylight' : 'night'} mode, graphics ${GRAPHICS_PRESETS[presetOf(l)]?.label ?? 'CUSTOM'}, scanlines ${l.scan.toUpperCase()}, glow ${l.glow.toUpperCase()}, rolling band ${l.roll.toUpperCase()}, screen curve ${l.curve.toUpperCase()}, damage ${l.damage.toUpperCase()}, dust ${l.dust.toUpperCase()}, distortion ${l.distortion}%, page wave ${l.wave}%, text ${l.text}%`; };

// ---------------- defaults (set by the director in DEVELOPER mode) ----------------
const FACTORY_LOOK = { color: 'green', contrast: 'yellow', theme: 'dark', scanlines: 'light', glow: 'light', roll: 'on', curve: 'on', boot: 'on', textsize: 100, immersion: 'off', damage: 'off', dust: 'off', distortion: 0, wave: 35, helpmarks: 'on' };
function savedDefaults() {
  try {
    const d = JSON.parse(prefs.get('defaults', 'null'));
    if (d?.look && d?.sound) return { ...d, look: { ...FACTORY_LOOK, ...d.look }, order: d.order ?? {}, custom: true };
  } catch { /* fall through */ }
  return { look: FACTORY_LOOK, sound: SOUND_DEFAULTS, order: {}, custom: false };
}
// Section order of each page (Developer Mode, ARRANGE).
const orders = () => { try { return JSON.parse(prefs.get('order', '{}')) ?? {}; } catch { return {}; } };
const saveOrders = (o) => prefs.set('order', JSON.stringify(o));

function currentLookPrefs() {
  const l = look();
  return { color: l.color, contrast: l.contrast, theme: l.day ? 'day' : 'dark', scanlines: l.scan, glow: l.glow, roll: l.roll, curve: l.curve, boot: prefs.get('boot', 'on'), textsize: l.text, immersion: prefs.get('immersion', 'off'), damage: l.damage, dust: l.dust, distortion: l.distortion, wave: l.wave, helpmarks: helpMarks() ? 'on' : 'off' };
}
function describeDefaults(d) {
  const s = d.sound;
  return `${PALETTES[d.look.color]?.label ?? d.look.color} text · ${CONTRASTS[d.look.contrast]?.label ?? 'PINK'} contrast · page layout ${Object.keys(d.order ?? {}).length ? 'REARRANGED' : 'ORIGINAL'} · ${d.look.theme === 'day' ? 'daylight' : 'night'} mode · scanlines ${String(d.look.scanlines).toUpperCase()} · glow ${String(d.look.glow ?? d.look.scanlines).toUpperCase()} · rolling band ${String(d.look.roll ?? 'on').toUpperCase()} · curve ${String(d.look.curve).toUpperCase()} · startup text ${String(d.look.boot).toUpperCase()} · text ${d.look.textsize}% · immersion ${String(d.look.immersion).toUpperCase()} · damage ${String(d.look.damage).toUpperCase()} · dust ${String(d.look.dust).toUpperCase()} · distortion ${d.look.distortion}% · help markers ${String(d.look.helpmarks).toUpperCase()} · sounds ${s.on ? `ON ${s.volume}%, crunch ${s.crunch}%` : 'OFF'}${s.hum ? `, hum ${s.humVolume}%` : ''}`;
}
function applyDefaults(d = savedDefaults()) {
  for (const [k, v] of Object.entries(d.look)) prefs.set(k, v);
  saveSoundSettings({ ...SOUND_DEFAULTS, ...d.sound });
  saveOrders(d.order ?? {});
  applyLook();
  applyImmersion();
}

function applyLook(override = {}) {
  const l = { ...look(), ...override };
  const root = document.documentElement;
  const mode = l.day ? 'day' : 'dark';
  const pal = PALETTES[l.color][mode];
  for (const [k, v] of Object.entries({ ...pal, ...CONTRASTS[l.contrast][mode] })) root.style.setProperty(`--${k}`, v);
  root.style.setProperty('--on-caution', l.day ? '#fff' : '#000');
  root.style.setProperty('--glow', `${pal.phosphor}66`);
  root.dataset.theme = mode;
  root.dataset.scan = l.scan;
  root.dataset.glow = l.glow;
  root.dataset.roll = l.roll;
  root.dataset.curve = l.curve;
  root.dataset.damage = l.damage;
  applyWear(l.damage, l.dust, l.day);
  applyDistortion(l.distortion, l.wave);
  root.style.setProperty('--text-scale', l.text / 100);
  $('meta[name=theme-color]')?.setAttribute('content', pal.bg);
}

// ---------------- immersion filter ----------------
// When on, real-world words on screen are swapped for in-world ones
// ("Ballahack Airsoft" -> "the Wasteland"). Only what is SHOWN changes:
// stored records, typed fields and backups are never altered.
// Order matters: longer phrases first.
const IMMERSION_WORDS = [
  [/\bBallahack Airsoft's\b/gi, "the Wasteland's"],
  [/\bBallahack Airsoft\b/gi, 'the Wasteland'],
  [/\bBallahack\b/gi, 'the Wasteland'],
  [/\bairsoft\b/gi, 'combat'],
  [/\bofficial event caps\b/gi, 'official caps'],
  [/\bevent caps\b/gi, 'caps'],
  [/\bevent-issued\b/gi, 'official'],
  [/\bin-game\b/gi, 'wasteland'],
  [/\bgameplay items\b/gi, 'salvage items'],
  [/\bgameplay item\b/gi, 'salvage item'],
  [/\bgame items\b/gi, 'salvage items'],
  [/\bgame item\b/gi, 'salvage item'],
  [/\bevent rules\b/gi, 'laws of the wasteland'],
  [/\bevents\b/gi, 'campaigns'],
  [/\bevent\b/gi, 'campaign'],
  [/\bplayers\b/gi, 'wastelanders'],
  [/\bplayer\b/gi, 'wastelander'],
  [/\btablets\b/gi, 'terminals'],
  [/\btablet\b/gi, 'terminal'],
  [/\bWi-Fi\b/gi, 'uplink'],
  [/\bwebsite\b/gi, 'archive'],
  [/\bDownloads folder\b/gi, 'data vault'],
  [/\bapp\b/gi, 'terminal'],
];
const immersionOn = () => prefs.get('immersion', 'off') === 'on';

// Keep the original word's capitals: ALL CAPS, Capitalized, or lower case.
function matchCase(src, word) {
  if (src === src.toUpperCase() && /[A-Z]/.test(src)) return word.toUpperCase();
  if (word.startsWith('the ')) return word; // "Ballahack" mid-sentence -> "the Wasteland", not "The"
  if (src[0] === src[0].toUpperCase() && /[A-Z]/.test(src[0])) return word[0].toUpperCase() + word.slice(1);
  return word;
}
function immerseText(text) {
  let out = text;
  for (const [re, word] of IMMERSION_WORDS) out = out.replace(re, (m) => matchCase(m, word));
  return out;
}
const SKIP_TAGS = new Set(['TEXTAREA', 'SCRIPT', 'STYLE', 'INPUT', 'SELECT', 'OPTION']);
function immerse(node) {
  if (!immersionOn() || !node) return;
  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentElement;
    if (!parent || SKIP_TAGS.has(parent.tagName) || parent.closest('.no-immerse')) return;
    const next = immerseText(node.nodeValue);
    if (next !== node.nodeValue) node.nodeValue = next;
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE || SKIP_TAGS.has(node.tagName)) return;
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) immerse(n);
  for (const el of node.querySelectorAll?.('[placeholder]') ?? []) el.placeholder = immerseText(el.placeholder);
}
function startImmersionWatch() {
  new MutationObserver((records) => {
    if (!immersionOn()) return;
    for (const r of records) {
      if (r.type === 'characterData') immerse(r.target);
      else r.addedNodes.forEach(immerse);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
function applyImmersion() {
  document.documentElement.dataset.immersion = immersionOn() ? 'on' : 'off';
  immerse(document.body);
}

// ---------------- boot ----------------
// NO LONG-PRESS MENUS (dev-50). Pressing and holding text, a link or a picture opens the
// browser's own menu (copy, share, search, open in a new tab), a way out of kiosk mode.
// Text can't be selected (styles/terminal.css) and that menu never opens, except in typing boxes.
const typingBox = (el) => !!el?.closest?.('input, textarea, select, [contenteditable="true"]');
function noLongPress() {
  document.addEventListener('contextmenu', (e) => { if (!typingBox(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (!typingBox(e.target)) e.preventDefault(); });
}
// BACK BUTTON GUARD. In the installed app, Android's Back steps back through the pages and,
// past the first one, closes the terminal; while app pinning (kiosk) is on, that leaves the
// screen stuck on the app's launch icon. So a marker entry sits under the first page: landing
// on it puts the terminal straight back, and Back can never leave. Only when installed
// (standalone or full screen), so a browser tab on a PC still behaves like a web page.
const installedApp = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches || navigator.standalone === true;
function guardBackButton() {
  if (!installedApp()) return;
  history.replaceState({ ectBottom: true }, '');
  history.pushState({ ect: true }, '');
  window.addEventListener('popstate', (ev) => {
    if (ev.state?.ectBottom) history.pushState({ ect: true }, '');
  });
}

async function start() {
  if ($('#app p')) $('#app p').textContent = loadingLine();
  applyLook();
  loadEmblem(); // the picture for ENCLAVE PERSONNEL without one
  applyImmersion();
  startImmersionWatch();
  watchWear();
  if (prefs.get('pages', null) == null) prefs.set('pages', JSON.stringify(migratePages(perms()))); // dev-39: page ticks became the PAGES table
  // Built-in defaults for a new tablet (first start, or after a factory reset): it starts in
  // DEMO, and HOLD UPDATES is on, so the developer decides when each tablet takes a new version.
  // A tablet already registered before dev-45 keeps what it had.
  if (prefs.get('firstrun', null) == null) {
    if (!operator()) { prefs.set('env', 'demo'); await setUpdatesHeld(true).catch(() => {}); }
    prefs.set('firstrun', 'done');
  }
  const env = prefs.get('env', 'demo');
  await switchEnv(env, { quiet: true, keep: true });
  document.addEventListener('fullscreenchange', () => { if (route().name === 'settings') render(); }); // button label follows Esc too
  window.addEventListener('hashchange', async () => { play('page'); stopArranging(); await render(); pageWave(); });
  guardBackButton();
  document.addEventListener('click', onClick);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('change', onChange);
  document.addEventListener('invalid', onInvalid, true);
  // Remember which fold-out sections are open (the "toggle" event doesn't bubble, so listen on capture).
  document.addEventListener('toggle', (e) => {
    const key = e.target.dataset?.fold;
    if (key && !arranging() && !('was' in e.target.dataset)) prefs.set(`fold:${key}`, e.target.open ? 'open' : 'closed');
  }, true);
  noLongPress();
  // Sounds: button clicks and key clacks.
  unlockAudioOnFirstGesture();
  document.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('button, a.btn, nav.main a, summary, select, input[type=checkbox]');
    if (t && !t.matches('a[href^="#/"]')) play('button'); // page links play the page-change sound instead
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.target.matches?.('input, textarea') && !e.repeat) play('key');
  }, true);
  if (prefs.get('boot', 'on') === 'on') await bootSequence();
  render();
  resumeBatteryLog();
  setInterval(autosaveTick, 60e3);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js').catch(() => { /* file:// or unsupported */ });
  }
}

async function bootSequence() {
  const lines = bootLines(store.env, navigator.onLine, designation(operator()));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let skip = false;

  // 1) "PLEASE STAND BY" test card (original artwork).
  const card = document.createElement('div');
  card.id = 'standby';
  card.innerHTML = `<div class="tube">${standbySvg(designation(operator()))}</div>`; // tap anywhere to skip
  document.body.appendChild(card);
  card.addEventListener('click', () => { skip = true; });
  play('power');
  for (let i = 0; i < 35 && !skip; i += 1) await wait(100); // ~3.5 s
  card.remove();

  // 2) Startup text, typed out a character at a time.
  const el = document.createElement('div');
  el.id = 'boot';
  el.innerHTML = '<span class="t"></span><span class="cursor">█</span>'; // tap anywhere to skip
  document.body.appendChild(el);
  el.addEventListener('click', () => { skip = true; });
  const t = $('.t', el);
  for (const line of lines) {
    if (skip) break;
    for (const ch of line) {
      if (skip) break;
      t.textContent += ch;
      if (ch !== ' ') play('print');
      await wait(9);
    }
    t.textContent += '\n';
    await wait(90);
  }
  if (!skip) await wait(500);
  el.remove();
}

// "Please stand by" test card: the faction emblem (icons/emblem.png, supplied by the owner)
// as the centerpiece inside one bold ring, with calibration bars at the sides. Colors follow the chosen text color:
// the emblem picture is only used as a shape (mask), filled with the text color.
const standbySvg = (terminal) => `<svg class="card" viewBox="0 0 400 300" role="img" aria-label="Please stand by">
  <defs><mask id="emblem-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="300">
    <image href="./icons/emblem.png" x="131" y="40" width="138" height="138"/></mask></defs>
  <circle cx="200" cy="140" r="118" fill="none" stroke="currentColor" stroke-width="5"/>
  <g fill="currentColor">
    ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${28 + i * 0}" y="${46 + i * 32}" width="34" height="24" opacity="${1 - i * 0.15}"/><rect x="338" y="${46 + i * 32}" width="34" height="24" opacity="${0.25 + i * 0.15}"/>`).join('')}
  </g>
  <rect x="131" y="40" width="138" height="138" fill="currentColor" mask="url(#emblem-mask)"/>
  <rect x="66" y="188" width="268" height="44" style="fill:var(--bg)" stroke="currentColor" stroke-width="3"/>
  <text x="200" y="218" text-anchor="middle" font-family="Courier New, monospace" font-weight="bold" font-size="23" fill="currentColor" letter-spacing="1">PLEASE STAND BY</text>
  <text x="200" y="286" text-anchor="middle" font-family="Courier New, monospace" font-size="12" fill="currentColor" letter-spacing="3"${terminal.length > 10 ? ' textLength="384" lengthAdjust="spacingAndGlyphs"' : ''}>ENCLAVE COMMAND TERMINAL · ${esc(terminal)}</text>
</svg>`;

async function switchEnv(env, { quiet, keep } = {}) {
  store?.close();
  store = await new Store(env).open();
  store.codex = () => listEntries();
  store.agenda = agendaInMissions();
  store.department = department();
  prefs.set('env', env);
  draft = null;
  useCodex(env === 'demo' ? 'demo' : 'main');
  // DEMO starts from the same sample every time it is entered, so each demonstration shows the same thing.
  // Opening the app again while in DEMO (keep) carries on with what is there, once it has records.
  if (env === 'demo' && !(keep && (await store.all('contractors')).length)) await resetDemo();
  if (!quiet) toast(ENV_TOAST[env]);
}
async function resetDemo() {
  annex.clear('demo');
  await seedDemoCodex({ save: saveEntry, clear: clearEntries, picture: async (icon) => (await iconPicture(icon)).toDataURL('image/jpeg', 0.85) });
  await seedDemo(store);
}
const ENV_NAMES = { live: 'LIVE EVENT', training: 'TRAINING SIMULATION', demo: 'DEMO MODE' };
const ENV_TOAST = {
  live: 'LIVE OPERATIONS RESUMED.',
  training: 'TRAINING SIMULATION ENGAGED. LIVE RECORDS UNTOUCHED.',
  demo: 'DEMO MODE ENGAGED: SAMPLE RECORDS LOADED FRESH. LIVE RECORDS UNTOUCHED.',
};

// ---------------- helpers ----------------
let toastTimer;
// undo: { label, run } adds a button to the banner (e.g. UNDO after a cancellation) and keeps it up longer.
function toast(msg, isErr = false, undo = null) {
  const t = $('#toast');
  t.textContent = msg;
  if (undo) {
    const b = document.createElement('button');
    b.className = 'toast-undo';
    b.textContent = undo.label;
    b.addEventListener('click', () => { t.className = ''; guard(undo.run); }, { once: true });
    t.append(' ', b);
  }
  t.className = `show${isErr ? ' err' : ''}`;
  play(isErr ? 'deny' : 'confirm');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, undo ? 10000 : isErr ? 6000 : 3000);
}
async function guard(fn) {
  try { return await fn(); } catch (e) { console.error(e); toast(e.message || String(e), true); return undefined; }
}
function route() {
  const [, name = 'home', arg = ''] = (location.hash || '#/home').split('/');
  return { name, arg: decodeURIComponent(arg) };
}
const NAV = [
  ['home', 'COMMAND'], ['contractors', 'CONTRACTORS'], ['missions', 'MISSIONS'],
  ['assign', 'ASSIGN'], ['review', 'REVIEW'], ['ledger', 'REWARDS'], ['map', 'MAP'], ['codex', 'CODEX'], ['testing', 'TESTING'], ['warplan', 'WAR PLAN'], ['classified', '[CLASSIFIED]'], ['settings', 'SETTINGS'], ['permissions', 'PERMISSIONS'], ['help', 'HELP'],
];

// ---------------- pop-ups ----------------
const INFO = {
  overview: ['COMMAND OVERVIEW', 'The status board at a glance: missions posted, players currently out on missions, missions finished, and physical rewards you still owe.'],
  quick: ['QUICK ACTIONS', 'Shortcuts to the everyday jobs. Numbers in brackets show how many are waiting.'],
  safety: ['DATA BACKUP', 'Shows when the last backup file was saved. Records live only on this tablet, so save a backup about every 2 hours and copy it off the tablet. Each backup is named after the SYSTEM DESIGNATION of this terminal (ECT- and the operator name, shown on the loading screen), so you can tell which tablet it came from.'],
  autosave: ['AUTO-SAVE', 'Saves a backup file to Downloads by itself at the interval you pick, but only in LIVE, only while the terminal is open on screen, and only when something has changed since the last backup. A backup you save by hand restarts the count. The tablet may ask once whether this site may download several files: allow it. Each auto-save is a new file, so delete old ones now and then.'],
  register: ['REGISTER NEW CONTRACTOR', 'Signs up a new player. Callsign only: never enter real names, phone numbers or emails.'],
  onfile: ['CONTRACTORS ON FILE', 'All registered players. Search by callsign or ID, then press OPEN to see their service record.'],
  record: ['SERVICE RECORD', "One player's file: icon, rank, rewards earned and owed, commendations, officer notes and mission history."],
  profile: ['EDIT PROFILE', 'Change the callsign, ID, affiliation or rank. Callsigns may repeat; IDs may not, and a new ID moves their missions and rewards with them. RANK set here moves them to that rank now; later rewards still promote them from there. FROM REWARDS ONLY undoes a rank set by hand.'],
  icon: ['ICON', 'The picture on the service record and in the registry. Pick one of the 12 icons, or UPLOAD PICTURE to use a patch, drawing or photo; it is shown in the same terminal style as Codex pictures. Change it later with CHANGE ICON on the service record.'],
  commendations: ['COMMENDATIONS', 'Awards on the service record. Most are earned by themselves from what is on file: missions completed, bounties cashed in, chains finished, intel brought in, rank reached, every kind of mission done. When one is earned at APPROVE or CASH IN, a box tells you, so you can tell the contractor. AWARD A COMMENDATION writes one by hand. SAVE SERVICE RECORD makes a souvenir (GIF or web page) with rank, missions and commendations, never officer notes.'],
  history: ['ASSIGNMENT HISTORY', 'Every mission this player has been given and how it ended.'],
  control: ['MISSION CONTROL', 'Where missions are made: generate one automatically, start a story chain, or write your own.'],
  generator: ['PROCEDURAL GENERATOR', 'Builds a new mission from the terminal\'s mission library. Nothing goes on the board until you press PUBLISH. Don\'t like it? Press REGENERATE. Missions that depend on caps, items or trading always come with an IF NOT POSSIBLE task the player can do instead. Tick ALWAYS FINISHABLE ONLY to skip them. The same core mission is never made twice in an event unless ALLOW REPEATS is ticked. New names, diseases and serial numbers do not count as new.'],
  chains: ['CHAIN MISSIONS', "Multi-part story missions. Starting one posts part 1. When a player's part is approved, the next part unlocks just for that player."],
  manual: ['WRITE A MISSION BY HAND', 'Write your own mission. It goes straight onto the board when you press PUBLISH.'],
  bounties: ['OPEN BOUNTIES', 'Anyone may go after these, whatever their rank, and nobody has to sign up first. The first person to bring the deliverable in is paid with CASH IN, and the bounty closes. A player who is not registered yet can be added right there by callsign.'],
  board: ['RANKED MISSIONS', 'These are assigned to one contractor, who must hold the listed rank or higher. The rank limits who may TAKE the mission. If someone else steals the goods and delivers them, pick that person under COMPLETED BY on the REVIEW screen. Change WHO CAN DO IT to turn a mission into an open bounty or move its rank. Missions where the CDC hands something over, and chain parts, cannot be open bounties.'],
  warplan: ['WAR PLAN', "This year's circumstances. What you type here steers the mission generator: victory items and supplies become capture and stockpile missions, rivals become targets, allies are protected, and your intel targets come before the built-in ones. Seen and changed in DIRECTOR and Developer mode, and in BASIC only if the developer shows it there (PERMISSIONS → PAGES). Cleared by START NEW EVENT, after a backup. SCARCITY limits how many of an item one mission asks for (common 2/4/6, uncommon 1/2/3, rare 1/1/2 for easy/standard/hard; unique always 1, one mission at a time) and rarer items pay more. Missions never ask for more than is still needed or exists. PRIORITY sets how often an item or place comes up. Rows left blank are ignored."],
  planfile: ['SHARE THE WAR PLAN', 'The War Plan is the same for the whole Enclave, so one terminal can fill it in and pass it on. SAVE WAR PLAN FILE puts the saved War Plan in one file. On another terminal, LOAD it and choose REPLACE (use the file instead) or ADD TO MY WAR PLAN (lists and tables from both; your own answers kept where you have them). Each terminal keeps its own MISSION FOCUS. The file never holds the Codex, records or codes.'],
  objectives: ['OBJECTIVES', 'How much of each goal has been delivered. Counted automatically when a War Plan mission is approved or cashed in. MAKE A MISSION writes one for that goal.'],
  examples: ['EXAMPLE MISSIONS', 'Check your wording before players see it. Each press shows a different core mission, until all have been shown. Pictures appear when a name matches a Codex entry exactly (capitals do not matter). The count is how many different core missions the built-in library, the Codex and the questionnaire can make together for the kind chosen. PUBLISH THIS EXAMPLE puts the one on screen on the mission board.'],
  arrange: ['ARRANGE', 'In Developer Mode, press ARRANGE at the top of any page to change the order of its sections, the tabs, the COMMAND tiles and the QUICK ACTIONS. BASIC and DIRECTOR mode may arrange sections and tiles (not the tabs) when it is ticked on the PERMISSIONS page. The new order is used in every access mode on this tablet. The WAR PLAN page is arranged in DIRECTOR mode, with the same button. Press SAVE CURRENT AS DEFAULT under DEFAULT LOOK & SOUND (Developer Mode) to keep it as the default.'],
  inbox: ['INTEL INBOX', 'Reports from finished intel missions. Nothing joins the Codex until you open a report, check it and press SAVE ENTRY.'],
  agenda: ['DIRECTOR\'S AGENDA', 'The CDC\'s own goals, seen only in DIRECTOR and Developer mode: item quotas, orders that look like ordinary missions, the real purpose behind them and where items are hidden. All of it is in backup files, so keep those private.'],
  quotas: ['ITEM QUOTAS', 'How many of each item to keep. KEEP = how many are needed for each person or group, times how many, plus spares. Approved orders count by themselves; +1 BY HAND and -1 fix anything that came in or was lost another way. ISSUE AN ORDER writes an ordinary-looking mission for that item at normal pay.'],
  additem: ['ADD AN ITEM', 'A new quota. HOW MANY ARE NEEDED and COUNTED AS set the target (per person, per group or a fixed total). HOW MANY EXIST stops orders asking for more than exists: leave it blank if unknown. EXTRAS says what happens to any beyond the quota.'],
  orders: ['ORDERS AND THEIR REAL PURPOSE', 'Every mission that has a hidden purpose. Contractors only ever see the ordinary mission. FORGET REAL PURPOSE turns it back into a plain mission; one made for a quota then stops counting toward it.'],
  purpose: ['GIVE ANY MISSION A REAL PURPOSE', 'Adds a private note to a mission that is on the board or out with a contractor. It is shown nowhere else.'],
  caches: ['HIDING PLACES', 'Where items have been hidden, so everything can be found and returned after the game. Press RECOVERED once it is picked up.'],
  classfields: ['CLASSIFIED CODEX FIELDS', 'Codex fields ticked [CLASSIFIED], with their real text. BASIC mode sees [CLASSIFIED] in their place. EDIT changes or unmarks them.'],
  ccode: ['DIRECTOR CODE', 'Changes the code for DIRECTOR mode, which also opens every page marked [CLASSIFIED]. There is no recovery key: if it is lost, Developer Mode can set a new one (SETTINGS → ACCESS MODE).'],
  focus: ['MISSION FOCUS', 'Which kind of mission the generator picks more often: victory items, survival supplies, intel, or an even mix.'],
  'plan-win': ['WINNING AND SURVIVING', 'This year\'s objective, the name of the ending, the deadline, and how many people and groups you have. People and groups multiply goals counted PER PERSON or PER GROUP.'],
  'plan-assets': ['VICTORY ITEMS AND SUPPLIES', 'What the CDC must get hold of. Victory items create capture and recovery missions; supplies create stockpile missions. Each row: how many are needed, how they are counted, how scarce they are (how many one mission asks for), how important (how often they come up) and how many exist.'],
  'plan-caps': ['CAPS AND CURRENCY', 'The kinds of caps or money in play and what each is worth, listed on levy missions. The three levy sizes set how many caps easy, standard and hard levies ask for.'],
  'plan-kinds': ['GAMEPLAY ITEMS', 'The gameplay items in play this year, as plural names. They replace the built-in guesses in item missions. Worth in caps sets what may be paid instead.'],
  'plan-factions': ['RIVALS AND ALLIES', 'Rivals become targets for raids and intel. Allies are protected: missions tell contractors not to take from them.'],
  'plan-intel': ['INTEL TARGETS', 'People, places, items and rumors to learn about. Intel missions use these before the built-in ones.'],
  wear: ['WEAR AND TEAR', 'DAMAGE adds cracks, dead lines and, on HEAVY, a bullet strike and an occasional picture glitch. DUST adds grime, smudges and specks. DISTORTION corrupts the picture more the higher it is set: color fringing, static and tracking bars, plus short bursts of warping and scrambled characters, and static whenever the page changes. PAGE WAVE sets how far the picture also sways sideways on a page change (0 = static only); moving it shows a sample. Both need DISTORTION above 0. They always clear by themselves. It pauses while you type or a pop-up is open. Pictures only: buttons work the same and records are never touched.'],
  codex: ['CODEX', 'Background files on the people, factions, places and things of the wasteland. Tap an entry to read it. Entries can be added, edited and removed in DIRECTOR mode and Developer Mode. The Codex is included in SAVE BACKUP and is kept when a new event starts. Missions use Codex entries: Wastelanders, factions, places, items and lore become subjects, Enclave personnel sign the orders, and the pictures are shown on the mission. Untick MISSIONS MAY USE THIS ENTRY to leave one out. Fields ticked [CLASSIFIED] are hidden in BASIC mode; their real text is shown and changed only in DIRECTOR and Developer mode. Souvenir files never contain it.'],
  assign: ['QUICK ASSIGNMENT', 'Gives a posted mission to a player. Their reward is locked in at this moment, so later setting changes never change what they were promised. Read them the briefing that appears.'],
  review: ['COMPLETION REVIEW', 'Players currently out on missions. When a deliverable comes in, check it against the list. If someone other than the assigned contractor brought it (for example, they took it from them), pick them under COMPLETED BY: they get paid instead. APPROVE pays, FAILED closes it with no reward. Not done yet? Leave it open: they stay on this list.'],
  ledger: ['REWARD LEDGER', 'Tracks every reward earned, owed and handed over.'],
  totals: ['TOTALS THIS EVENT', 'How much of each reward type has been given out this event, compared with any budget that was set.'],
  owed: ['OWED', 'Physical rewards a player has earned but not received yet. Hand it over, then press MARK PAID.'],
  corrections: ['RECENT ENTRIES / CORRECTIONS', 'Recent reward history. REVERSE undoes a mistaken reward: it asks for a reason and keeps a record instead of deleting anything.'],
  settings: ['SETTINGS', 'Terminal settings: layout, practice mode, rewards, display, backups and diagnostics.'],
  layout: ['ACCESS MODE', 'BASIC needs no code: use it when you hand the tablet to someone else. DIRECTOR is your own mode and needs your DIRECTOR code; it shows what is marked [CLASSIFIED] and runs the operation. The same code opens any page marked [CLASSIFIED]. What each mode may see and do is set by the developer. One mode at a time; closing the app returns to BASIC.'],
  environment: ['ENVIRONMENT', 'LIVE holds the real event records. TRAINING SIMULATION is a completely separate practice copy: nothing done there touches live records. DEMO MODE is a third separate copy, with its own sample Codex, filled with made-up contractors, missions, rewards and commendations for showing what the terminal can do. It starts from the same sample every time it is entered, so changes made during a demonstration never carry over; RESET DEMO DATA starts it over at once. A bright bar shows whenever you are not in LIVE.'],
  economy: ['ECONOMY', 'Which rewards exist and how much each difficulty pays. The quick buttons switch reward types on and off.'],
  scoring: ['SCORED REWARDS', 'Each generated mission has a reward sheet. Merit is worked out from four scores of 0 to 2 (difficulty, risk, strategic value, initiative). Credits depend on how much the mission benefits the Enclave: minor 1, useful 2, major 3, critical 5. The reward is locked in when the mission is assigned.'],
  permissions: ['PERMISSIONS', 'Its own page, with a tab that only shows in Developer Mode. PAGES: whether BASIC and DIRECTOR see each page, or (BASIC) need the DIRECTOR code for it. WHAT EACH MODE MAY DO: tick what each mode may do; whatever is off disappears from the screen. CHAIN MISSIONS: which chains each mode may start. Everything saves by itself, on this tablet only (not in backups); the TERMINAL SETTINGS FILE copies it to another tablet. Developer Mode always sees and may do everything. A dash means never allowed in that mode.'],
  pageperms: ['PAGES', 'SHOWN: the page works as normal. [CLASSIFIED]: its tab shows a padlock and opening it asks for the DIRECTOR code (BASIC only: DIRECTOR already has it). HIDDEN: no tab and no links. COMMAND, SETTINGS, HELP and ABOUT are always shown. The [CLASSIFIED] page (the agenda) is never plainly shown in BASIC. The tutorial skips pages that are not shown.'],
  chainperms: ['CHAIN MISSIONS', 'Every chain starts OFF. Tick a chain to put it on the START A CHAIN MISSION list in that mode. Chains built on directives are for DIRECTOR mode only, and need THE AGENDA SHAPES GENERATED MISSIONS. Parts already on the board or out with a contractor are not affected.'],
  devswitches: ['DEVELOPER SWITCHES', 'Kept on this tablet only. DIRECTOR MODE WITHOUT A CODE: the DIRECTOR button (and any page marked [CLASSIFIED]) opens with one tap, and a new registration asks for no code. Off on every tablet to start.'],
  gencfg: ['MISSION GENERATION', 'Each terminal works for the department its operator typed under DEPARTMENT (CDC, INTELLIGENCE, SCIENCE, QUARTERMASTER, COMMUNICATIONS, ARMED FORCES), or for THE ENCLAVE when none is named. The department sets the wording of missions, its chain names, and its mix: how often each kind of mission comes up. Every department starts ON with its own mix. These settings travel in the TERMINAL SETTINGS FILE (with the permissions); THE AGENDA SHAPES GENERATED MISSIONS never does.'],
  merge: ['SOUVENIR MERGE', 'Developer Mode only, for after the event. Load the backup file of every terminal (yours and your friends\'). Rows with the same PLAYER name become one player: their contracts, bounties, karma and commendations from every terminal are put together (commendations like PROVEN ASSET count contracts from all of them; rank ones come from each terminal). Save a combined souvenir GIF or web page for each player. Nothing is saved or changed, and the page forgets the files when you leave it. Officer notes, locations and anything [CLASSIFIED] are never used. Keep players\' contact details outside the terminal.'],
  testinput: ['INPUT RESULTS', 'For a contractor who took the test on another terminal. Terminals never share data, so copy their result here: pick the contractor in step 1, type in their result, and save. It goes on their service record marked PUT IN FROM ANOTHER TERMINAL. Only in modes the developer allows (PERMISSIONS → TESTING); off by default.'],
  factory: ['FACTORY RESET', 'Developer Mode only. Erases everything the terminal keeps on this tablet: all records (LIVE, TRAINING, DEMO), the Codex, the map, the War Plan and agenda, every setting, the operator, both codes and HOLD UPDATES. A backup of LIVE (and TRAINING, if it has records) goes to Downloads first. You must type ERASE. The app stays installed and starts again at TERMINAL REGISTRATION.'],
  operator: ['TERMINAL OPERATOR', 'Who uses this terminal: entered the first time the terminal opens on a tablet. Shown on COMMAND and written on every assignment as ASSIGNED BY. Kept on this tablet only, never in backups or settings files.'],
  settingsfile: ['TERMINAL SETTINGS FILE', 'Developer Mode only. SAVE SETTINGS FILE puts the defaults of this terminal in one file: permissions, pages and chain missions; the default look, sound and layout; and the economy, ranks, limits, karma and event name. LOAD it on another tablet in Developer Mode and tick the parts to use. It never holds records, the War Plan, the operator, the developer PIN or a DIRECTOR code.'],
  immersion: ['IMMERSION FILTER', 'Hides real-world words on screen and uses in-world ones instead: Ballahack Airsoft becomes the Wasteland, players become wastelanders, the tablet becomes the terminal, and so on. Only the display changes: records, typed text and backups stay exactly as entered. Real-world details such as web addresses are hidden.'],
  waypoints: ['WAYPOINTS', 'Up to five numbered markers on the map, e.g. where you hid a dead drop. Press ADD WAYPOINT, then tap the map. Dead Drop missions refer to WAYPOINT 1 to 5. Removing one renumbers the rest.'],
  map: ['FIELD MAP', "Ballahack Airsoft's field map, redrawn in the terminal's colors. Get it once while online, or load a map picture saved on this tablet (for example the event map given to players). After that it is stored on this tablet and works offline. Light maps (dark lines on white) are turned around so they glow like the rest of the screen. Use + and - to zoom, and drag to move around."],
  ranks: ['RANKS', 'Ranks are earned automatically. BASED ON MISSIONS COMPLETED (the default): every mission or bounty a contractor is paid for counts one, and the default list gives a new title for each of the first 15. Or base them on a reward total such as Merit. One per line: amount needed, rank name; the first must be 0. USE DEFAULT RANKS puts back the 15 titles, one per mission.'],
  limits: ['LIMITS', 'How many missions one player can hold at once, and the name of the event.'],
  karmasetup: ['KARMA', 'Kind missions raise a contractor\'s karma and cruel ones lower it. Here you rename the five levels, set where each one starts, and set the points every kind of mission is worth (−5 to +5), plus what it costs to deliver someone else\'s contract. Saved with this event\'s settings and in backups.'],
  karmahand: ['SET KARMA BY HAND', 'Pick a level or type the points the contractor should have now. Missions approved later still add or take away karma on top. FROM MISSIONS ONLY removes the hand setting.'],
  graphics: ['GRAPHICS QUALITY', 'One tap sets every screen effect. LOW has none and runs smoothest; MEDIUM adds light scanlines, glow and the curved screen; HIGH is the standard look with the rolling band; ULTRA adds heavy scanlines, wear and tear and distortion. If the tablet feels slow, pick a lower one. Run the DIAGNOSTICS test (Developer Mode) to have one recommended (marked ★). Changing any single effect afterwards shows CUSTOM.'],
  display: ['DISPLAY', 'Text color, contrast color (warnings and sensitive details), text size, daylight mode for bright sun, and CRT screen effects. These belong to this tablet only and are not in backups.'],
  backup: ['BACKUP AND RESTORE', 'SAVE BACKUP puts a file in the tablet\'s Downloads folder. Restoring replaces current records with a backup, after saving a safety copy first.'],
  newevent: ['START NEW EVENT', 'Clears players, assignments, rewards, finished bounties, the War Plan and the agenda records for a fresh event, after saving a backup. Settings, the Codex and posted missions are kept.'],
  leaderboard: ['LEADERBOARD', 'The top contractors, worked out from what is on file: missions completed, rewards earned, rank, bounties, commendations and S.P.E.C.I.A.L. scores. Pick a board with the buttons. Equal scores share a place; anyone with nothing yet is left off.'],
  testing: ['TESTING', 'Two CDC questionnaires a contractor takes on the terminal. Pick their callsign first, then start a test. The result goes on their service record; taking a test again replaces the old result. The developer sets who may give each test (PERMISSIONS → TESTING): by default the HEALTH SCREENING is given in DIRECTOR mode only. A record with no result reads SEE REQUIRED PERSONNEL FOR TESTING.'],
  tests: ['TEST RESULTS', 'Results from the TESTING page: the G.O.A.T. gives a S.P.E.C.I.A.L. score (1 to 10 in each of seven stats) and a suggested job; the health screening gives a (completely made-up) diagnosis.'],
  fullscreen: ['FULL SCREEN', 'For running the terminal in a web browser on a computer: hides the tabs, the address bar and the taskbar so only the terminal shows. Press the button again, or the Esc key, to leave. It is not a lock: anyone at the keyboard can leave full screen.'],
  about: ['ABOUT THIS TERMINAL', 'Version, developer credit, notices and credits. Out of character: this page talks about the real world.'],
  datamap: ['WHERE DATA IS STORED', 'Exactly what the terminal saves and where it sits on Android and Apple devices, plus how to view or erase it. Developer Mode only. The section for the device you are using is marked THIS DEVICE.'],
  defaults: ['DEFAULT LOOK & SOUND', 'Saves the current display and sound settings, and the order of each page (ARRANGE), as this terminal\'s default. RESET (here, or the reset button under DISPLAY in either layout) puts everything back to that default. RESTORE FACTORY DEFAULT forgets your saved default and uses the original one.'],
  sounds: ['SOUNDS', 'Terminal sound effects. Turn everything on or off, set the volume, and switch each kind of sound on or off. TEST plays a sample. Saved on this tablet only.'],
  summary: ['EVENT SUMMARY', 'Totals for the current event: who took part, how many missions were finished, rewards handed out, and the most active contractors. COPY SUMMARY gives you plain text to share.'],
  updates: ['UPDATES', 'Developer Mode only. HOLD UPDATES keeps the version this tablet has, even if it goes online: a newer version is refused, and the installed one keeps working offline. It does not stop the tablet asking the website whether a newer version exists. Turn it off and go online to update. Saved on this tablet only.'],
  tutorial: ['TUTORIAL', 'Two guided tours. PARTIAL covers the five everyday jobs; FULL visits every page. Turn one on and a box at the bottom of the screen explains one thing at a time, with a dashed outline around it. NEXT and BACK move through the steps, GO TO jumps to the right page, END TOUR stops. Only one tour runs at a time, and turning one on starts it from the beginning. Progress is kept on this tablet, so closing the app picks up where it left off. Steps for anything turned off in this mode are skipped.'],
  diagnostics: ['DIAGNOSTICS', 'Tests this tablet\'s speed and graphics automatically and builds a report you can copy and send to the developer. The battery log measures drain while the terminal sits open, so you don\'t have to watch it.'],
};
// What each mode may do right now, for the ACCESS MODE help.
function modesHelp() {
  const mark = (on) => (on ? '✓' : '—');
  const p = perms();
  const pg = pagesSaved();
  return `<h3>EVERY MODE</h3><ul>
      <li>Register contractors and view service records</li>
      <li>Assign missions, review deliveries, cash in bounties, pay rewards</li>
      <li>SAVE BACKUP, text size, help</li></ul>
    <h3>SET BY THE DEVELOPER</h3>
    <div class="table-wrap"><table><tr><th>PAGE</th><th>BASIC</th><th>DIRECTOR</th></tr>
      ${PAGES.map((x) => `<tr><td>${esc(x.label)}</td><td>${PAGE_CHOICES[pageAccess(pg, 'base', x.id)]}</td><td>${PAGE_CHOICES[pageAccess(pg, 'director', x.id)]}</td></tr>`).join('')}</table></div>
    <div class="table-wrap"><table><tr><th></th><th>BASIC</th><th>DIRECTOR</th></tr>
      ${PERMS.map((x) => (x.group ? `<tr><th colspan="3">${x.group}</th></tr>` : `<tr><td>${x.label}</td><td>${mark(allowed(p, 'base', x.id))}</td><td>${mark(allowed(p, 'director', x.id))}</td></tr>`)).join('')}</table></div>
    <h3>DIRECTOR ONLY (DIRECTOR CODE)</h3><ul>
      <li>Codex fields marked [CLASSIFIED], and directives</li>
      <li>The [CLASSIFIED] page (its tab reads WAR PLAN in this mode) and ARRANGE for it</li>
      <li>The same code opens any page marked [CLASSIFIED] in BASIC</li>
      <li>Returns to BASIC when the app is closed, or by tapping Director Access Enabled</li></ul>
    <p class="muted">The developer has a separate way in. While it is on, a red DEVELOPER MODE banner shows at the top of the screen.</p>`;
}
const helpMarks = () => prefs.get('helpmarks', 'on') !== 'off';
const q = (key) => (helpMarks() && INFO[key] ? `<button type="button" class="qmark" data-action="info" data-key="${key}" aria-label="What is this section?">?</button>` : '');

function closeModal() { $('#modal')?.remove(); }
function openModal(html, size = '') {
  closeModal();
  const m = document.createElement('div');
  m.id = 'modal';
  m.innerHTML = `<div class="box ${size}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(m);
  return m;
}
function showMessage(title, html) {
  const m = openModal(`<h2>${esc(title)}</h2>${html}<button class="primary" data-close>CLOSE</button>`);
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); });
  return m;
}
// Third entry (optional) is trusted, fixed HTML written in this file, for lists.
function showInfo(key) {
  const [title, text] = INFO[key];
  const html = key === 'layout' ? modesHelp() : '';
  // The immersion help explains the real words, so it is never filtered itself.
  showMessage(title, `<div class="${key === 'immersion' ? 'no-immerse' : ''}"><p>${esc(text)}</p>${html}</div>`);
}

// Yes/no warning box. Resolves true only if the confirm button is pressed.
function confirmBox(title, html, confirmLabel) {
  return new Promise((resolve) => {
    const m = openModal(`<h2 class="danger">${esc(title)}</h2>${html}
      <button class="danger" data-yes>${esc(confirmLabel)}</button><button class="primary" data-close>CANCEL</button>`);
    play('deny');
    m.addEventListener('click', (e) => {
      if (e.target.closest('[data-yes]')) { closeModal(); resolve(true); } else if (e.target === m || e.target.closest('[data-close]')) { closeModal(); resolve(false); }
    });
  });
}

async function deleteContractorFlow(id) {
  const c = await store.get('contractors', id);
  if (!c) return;
  const [as, ls] = await Promise.all([store.all('assignments'), store.all('ledger')]);
  const active = as.filter((a) => a.contractorId === id && a.status === 'assigned').length;
  const owed = ls.filter((e) => e.contractorId === id && e.physical && !e.paidAt && !e.reversed).length;
  const ok = await confirmBox(`DELETE ${c.callsign}?`, `
    <p class="caution"><b>WARNING: THIS CANNOT BE UNDONE.</b></p>
    <ul>
      <li>${esc(c.callsign)}'s record (callsign, affiliation and officer notes) is erased permanently.</li>
      ${active ? `<li>${active} active assignment${active > 1 ? 's' : ''} will be canceled.</li>` : ''}
      <li>Completed missions and rewards stay in the event totals, listed only as <b>${esc(c.id)}</b>.</li>
      ${owed ? `<li class="caution">${owed} reward${owed > 1 ? 's are' : ' is'} still OWED and will stay on the REWARDS screen under ${esc(c.id)}.</li>` : ''}
      <li>Older backup files still contain the record. Delete those separately if needed.</li>
    </ul>`, 'DELETE PERMANENTLY');
  if (!ok) { toast('DELETION CANCELED. NOTHING CHANGED.'); return; }
  await store.deleteContractor(id);
  toast(`CONTRACTOR ${id} DELETED.`);
  location.hash = '#/contractors';
}

// Pick a registered, active contractor. Resolves the ID or null.
// allowNew: a walk-up can be registered on the spot by callsign.
async function pickContractor(title, text, { allowNew = false } = {}) {
  const cs = (await store.all('contractors')).filter((c) => c.status === 'active');
  if (!cs.length && !allowNew) { toast('NO ACTIVE CONTRACTORS. REGISTER ONE FIRST.', true); return null; }
  return new Promise((resolve) => {
    const m = openModal(`<h2>${esc(title)}</h2><p>${esc(text)}</p>
      <form data-modal-form><label>CONTRACTOR</label><select name="who"><option value="">— SELECT —</option>
        ${cs.map((c) => `<option value="${esc(c.id)}">${esc(c.id)} · ${esc(c.callsign)}</option>`).join('')}</select>
      ${allowNew ? '<label>OR A NEW WALK-UP: CALLSIGN</label><input name="callsign" maxlength="40" autocomplete="off" autocapitalize="characters">' : ''}
      <button class="primary" type="submit">✓ CONFIRM</button><button type="button" data-close>CANCEL</button></form>`);
    let busy = false;
    m.addEventListener('submit', async (e) => {
      e.preventDefault(); e.stopPropagation();
      if (busy) return;
      const { who, callsign = '' } = Object.fromEntries(new FormData(e.target));
      if (!who === !callsign.trim()) { toast(who ? 'CHOOSE ONE: CONTRACTOR OR NEW CALLSIGN.' : 'SELECT WHO DELIVERED IT.', true); return; }
      busy = true;
      let id = who;
      if (!who) await guard(async () => { id = (await store.registerContractor({ callsign, icon: randomIcon() })).id; });
      closeModal();
      resolve(id || null);
    });
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) { closeModal(); resolve(null); } });
  });
}

// Replaces the browser's own "please fill out this field" bubble with one that
// matches the terminal. All of a form's problems are listed together.
let invalidFields = null;
function onInvalid(ev) {
  ev.preventDefault();
  const el = ev.target;
  el.classList.add('bad');
  el.addEventListener('input', () => el.classList.remove('bad'), { once: true });
  if (invalidFields) { invalidFields.push(el); return; }
  invalidFields = [el];
  setTimeout(() => {
    const fields = invalidFields;
    invalidFields = null;
    const label = (f) => {
      let n = f.labels?.[0] ?? f.previousElementSibling;
      while (n && n.tagName !== 'LABEL') n = n.previousElementSibling;
      return (n?.textContent || f.placeholder || f.name || 'FIELD').trim();
    };
    const what = (f) => (f.validity.valueMissing ? 'REQUIRED' : f.validationMessage.toUpperCase());
    if (fields[0].closest('#modal')) { toast(`${label(fields[0]).toUpperCase()}: ${what(fields[0])}`, true); fields[0].focus(); return; }
    const m = showMessage('INFORMATION MISSING', `<p class="caution">THE TERMINAL CANNOT PROCEED UNTIL THESE ARE FILLED IN:</p>
      <ul>${fields.map((f) => `<li><b>${esc(label(f).toUpperCase())}</b>: ${esc(what(f))}</li>`).join('')}</ul>`);
    play('deny');
    fields[0].closest('details:not([open])')?.setAttribute('open', '');
    m.addEventListener('click', () => { if (!m.isConnected) fields[0].focus(); });
  }, 0);
}

// extra: a third button's label; pressing it resolves to ask.EXTRA.
function ask(title, text, { secret = false, optional = false, value = '', extra = '' } = {}) {
  return new Promise((resolve) => {
    const m = openModal(`<h2>${esc(title)}</h2><p>${esc(text)}</p>
      <form data-modal-form><div class="row"><input class="grow" name="v" value="${esc(value)}" ${secret === 'words' ? 'type="password" autocapitalize="off" spellcheck="false"' : secret ? 'type="password" inputmode="numeric"' : ''} autocomplete="off" ${optional ? '' : 'required'}>
      ${secret ? '<button type="button" data-reveal aria-label="Show or hide the code">SHOW</button>' : ''}</div>
      <button class="primary" type="submit">OK</button><button type="button" data-close>CANCEL</button>${extra ? `<button type="button" class="txt" data-extra>${esc(extra)}</button>` : ''}</form>`);
    $('[data-extra]', m)?.addEventListener('click', () => { closeModal(); resolve(ask.EXTRA); });
    const input = $('input', m);
    input.focus();
    $('[data-reveal]', m)?.addEventListener('click', (e) => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      e.currentTarget.textContent = showing ? 'SHOW' : 'HIDE';
      input.focus();
    });
    m.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); const v = input.value; closeModal(); resolve(v); });
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) { closeModal(); resolve(null); } });
  });
}

// ---------------- developer lock (guards DEVELOPER mode, dev-47) ----------------
// The developer passphrase is asked once on each device (only its scrambled form is
// in the code, src/devpass.js); then a PIN of up to 8 digits kept on this device. A forgotten
// PIN is replaced with the passphrase. With no passphrase in src/devpass.js, the PIN alone.
ask.EXTRA = Symbol('extra');
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
async function sha(text, salt) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${text}`))));
}
const codeRecord = () => { try { return JSON.parse(prefs.get('dcode', 'null')); } catch { return null; } };
// This device was cleared with the current passphrase (a new passphrase clears every device again).
const passCleared = () => !passRecord() || prefs.get('devpass', '') === passRecord().salt;

async function setDeveloperPin() {
  const pin = await ask('SET DEVELOPER PIN', 'Choose a PIN of up to 8 digits for DEVELOPER mode on this device. Do not share it.', { secret: true });
  if (pin == null) return false;
  if (!okPin(pin)) { toast('PIN MUST BE 1 TO 8 DIGITS.', true); return false; }
  const c = classifiedCode();
  if (c && await sha(pin, c.salt) === c.hash) { toast('THAT IS THE DIRECTOR CODE. CHOOSE ANOTHER.', true); return false; }
  const again = await ask('CONFIRM DEVELOPER PIN', 'Enter the same PIN again.', { secret: true });
  if (again !== pin) { toast('PINS DID NOT MATCH. NOTHING CHANGED.', true); return false; }
  prefs.set('dcode', JSON.stringify(await makePin(pin)));
  return true;
}
// Asks for the passphrase; true when it is right.
async function passphraseOk(text) {
  const words = await ask('DEVELOPER PASSPHRASE', text, { secret: 'words' });
  if (words == null) return false;
  toast('CHECKING…');
  if (!(await checkPassphrase(words))) { toast('ACCESS DENIED. PASSPHRASE NOT RECOGNIZED.', true); return false; }
  return true;
}
// Passphrase, then a new PIN; the device is cleared only once both are done.
async function clearDevice(text) {
  if (!(await passphraseOk(text))) return false;
  toast('PASSPHRASE ACCEPTED. NOW SET THE DEVELOPER PIN FOR THIS DEVICE.');
  if (!(await setDeveloperPin())) return false;
  prefs.set('devpass', passRecord().salt);
  return true;
}
function enterDeveloper() {
  director = false;
  prefs.set('layout', 'developer');
  toast('DEVELOPER MODE ACTIVE. ALL CONTROLS UNLOCKED.');
  render();
}

// BASIC: no code needed.
function toBase() {
  director = false;
  closeModal();
  prefs.set('layout', 'base');
  toast('BASIC MODE ACTIVE.');
  render();
}
// DIRECTOR: the operator's own mode. One mode at a time.
async function toDirector(msg) {
  prefs.set('layout', 'base');
  director = true;
  toast(msg);
  await render();
}
// DEVELOPER: the passphrase once on each device, then the PIN.
async function toDeveloper() {
  const rec = codeRecord();
  if (passRecord() && (!passCleared() || !rec)) {
    if (await clearDevice('This device is not cleared for DEVELOPER mode. Enter the developer passphrase (asked once on each device).')) enterDeveloper();
    return;
  }
  if (!rec) { // no passphrase in this version: the PIN alone
    toast('FIRST, SET A DEVELOPER PIN.');
    if (await setDeveloperPin()) enterDeveloper();
    return;
  }
  const pin = await ask('DEVELOPER PIN REQUIRED', 'Enter the developer PIN to enter DEVELOPER mode.', { secret: true, extra: passRecord() ? 'FORGOT PIN? USE THE PASSPHRASE' : '' });
  if (pin === ask.EXTRA) return recoverCode();
  if (pin == null) return;
  toast('CHECKING…');
  if (!(await checkPin(pin, rec))) { toast('ACCESS DENIED. INCORRECT PIN.', true); return; }
  enterDeveloper();
}
// Forgotten PIN: the passphrase sets a new one.
async function recoverCode() {
  if (!passRecord()) return;
  if (await clearDevice('Enter the developer passphrase to set a new PIN on this device.')) enterDeveloper();
}

// First start on a tablet: who operates it (and their DIRECTOR code, if none is set yet).
// Nothing else opens until this is done. Kept on this tablet only, never in backups.
function registerTerminal() {
  shownPage = 'register';
  $('#tour')?.remove();
  document.documentElement.classList.remove('touring');
  const needCode = !classifiedCode() && !directorOpen();
  $('#app').innerHTML = `
    <header class="top"><div class="brand"><span class="emblem" aria-hidden="true"></span>ENCLAVE COMMAND TERMINAL</div></header>
    <main id="view"><h1>&gt; TERMINAL REGISTRATION</h1>
    <form class="panel" data-form="register-terminal">
      <p>This terminal is not registered yet. Enter who will operate it. It is kept on this tablet only, and written on the records you make (ASSIGNED BY on every assignment).</p>
      <label for="op-name">NAME</label><input id="op-name" name="name" required maxlength="40" autocomplete="off" placeholder="e.g. Ellis Crowe">
      <label for="op-rank">RANK</label><input id="op-rank" name="rank" required maxlength="40" autocomplete="off" placeholder="e.g. Major">
      <label for="op-role">DEPARTMENT</label><input id="op-role" name="role" required maxlength="40" autocomplete="off" placeholder="e.g. CDC">
      <p class="muted">Name your DEPARTMENT: ${DEPARTMENTS.filter((d) => d.keywords.length).map((d) => esc(d.short)).join(', ')}. It decides the wording of your missions.</p>
      ${needCode ? `<h3>YOUR DIRECTOR CODE</h3>
      <p class="muted">4 to 8 digits. It opens DIRECTOR mode, your own mode on this terminal, and any page marked [CLASSIFIED]. Hand the tablet to anyone else in BASIC mode.</p>
      <label for="op-code">DIRECTOR CODE</label><input id="op-code" name="code" type="password" inputmode="numeric" required pattern="[0-9]{4,8}" maxlength="8" autocomplete="off">
      <label for="op-code2">DIRECTOR CODE AGAIN</label><input id="op-code2" name="code2" type="password" inputmode="numeric" required pattern="[0-9]{4,8}" maxlength="8" autocomplete="off">` : ''}
      <button class="primary" type="submit">✓ REGISTER TERMINAL</button>
    </form></main>`;
}
async function saveTerminalRegistration(fd) {
  const o = cleanOperator(fd);
  if (!classifiedCode() && !directorOpen()) {
    if (!/^\d{4,8}$/.test(fd.code ?? '')) throw new Error('DIRECTOR CODE: 4 TO 8 DIGITS');
    if (fd.code !== fd.code2) throw new Error('THE TWO DIRECTOR CODES DO NOT MATCH');
    const d = codeRecord();
    if (d && await checkPin(fd.code, d)) throw new Error('THAT IS THE DEVELOPER PIN. CHOOSE ANOTHER');
    await saveDirectorCode(fd.code);
  }
  prefs.set('operator', JSON.stringify(o));
  store.department = department();
  play('confirm');
  toast(`TERMINAL REGISTERED. WELCOME, ${operatorLine(o)}.`);
  if (location.hash !== '#/home') location.hash = '#/home';
  else await render();
}
function operatorPanel() {
  const o = operator();
  const field = (k, label) => `<label for="so-${k}">${label}</label><input id="so-${k}" name="${k}" required maxlength="40" autocomplete="off" value="${esc(o?.[k])}">`;
  return fold('set-operator', false, `TERMINAL OPERATOR: ${esc(operatorLine(o))}${q('operator')}`, `<form data-form="operator">
      <p>DEPARTMENT: <b>${esc(department().name)}</b> <span class="muted">(READ FROM THE DEPARTMENT TYPED BELOW)</span></p>
      <p class="muted">Who uses this terminal. Shown on COMMAND and written on every assignment (ASSIGNED BY). Kept on this tablet only: not in backups or settings files.</p>
      ${field('name', 'NAME')}${field('rank', 'RANK')}${field('role', 'DEPARTMENT')}
      <button class="primary" type="submit">✓ SAVE OPERATOR</button></form>`);
}

// ---------------- terminal settings file (Developer Mode) ----------------
// The terminal's defaults in one file: saved on one tablet, loaded on another.
let pendingSettings = null; // a file read but not loaded yet
let pendingPlan = null; // a War Plan file read but not loaded yet

// ---------------- War Plan file (shared across the Enclave, dev-48) ----------------
async function savePlanFile() {
  const s = await store.settings();
  const file = buildPlanFile(s.warPlan, { version: APP_VERSION, from: designation(operator()) });
  if (!planCounts(file.plan).length) { toast('THE WAR PLAN IS EMPTY. FILL IT IN AND PRESS SAVE WAR PLAN FIRST.', true); return; }
  const name = `ECT_WAR_PLAN_${designation(operator())}_${new Date().toISOString().slice(0, 10)}.json`;
  downloadFile(name, JSON.stringify(file, null, 2), 'application/json');
  toast(`SAVED TO DOWNLOADS: ${name}`);
}
function previewPlanFile(text) {
  pendingPlan = null;
  const f = readPlanFile(text);
  pendingPlan = f;
  $('#plan-file-preview').innerHTML = `<p>WAR PLAN FILE${f.from ? ` FROM <b>${esc(f.from)}</b>` : ''}${f.savedAt ? `, SAVED ${fmtTime(f.savedAt)}` : ''}. IT HOLDS:</p>
    <ul>${planCounts(f.plan).map(([label, v]) => `<li>${esc(label)}: <b>${esc(v)}</b></li>`).join('')}</ul>
    <button class="primary" data-action="plan-file-apply" data-id="add">+ ADD TO MY WAR PLAN</button>
    <button class="warn" data-action="plan-file-apply" data-id="replace">REPLACE MY WAR PLAN</button>
    <p class="muted">ADD keeps everything here and adds what is new. REPLACE uses the file instead (your MISSION FOCUS stays). Missions already on the board are not changed.</p>`;
}
async function applyPlanFile(how) {
  if (!pendingPlan || !canPlan()) return;
  const s = await store.settings();
  s.warPlan = how === 'replace' ? replacePlan(s.warPlan, pendingPlan.plan) : mergePlans(s.warPlan, pendingPlan.plan);
  await store.saveSettings(s);
  pendingPlan = null;
  play('confirm');
  toast(how === 'replace' ? 'WAR PLAN REPLACED FROM THE FILE.' : 'WAR PLAN FILE ADDED TO THIS WAR PLAN.');
  await render();
  window.scrollTo(0, 0);
}
function settingsFilePanel() {
  return fold('set-file', false, `TERMINAL SETTINGS FILE${q('settingsfile')}`, `
      <p>This terminal's defaults in one file, to set up another tablet the same way. It holds: ${Object.values(SETTINGS_PARTS).map(esc).join('; ')}.</p>
      <p class="muted">It never holds records, the War Plan, the operator, the developer PIN or anyone's DIRECTOR code.</p>
      <button class="primary" data-action="settings-file-save">⬇ SAVE SETTINGS FILE</button>
      <label>LOAD A SETTINGS FILE ONTO THIS TABLET</label>
      <input type="file" accept=".json,application/json" data-input="settings-file">
      <div id="settings-file-preview"></div>`);
}
async function saveSettingsFile() {
  const s = await store.settings();
  const d = savedDefaults();
  const file = buildSettingsFile({
    version: APP_VERSION,
    access: { perms: perms(), pages: pagesSaved(), chains: chainsSaved(), gen: genConfig() },
    // The saved default when there is one; otherwise what this tablet shows now.
    look: d.custom ? { look: d.look, sound: d.sound, order: d.order } : { look: currentLookPrefs(), sound: soundSettings(), order: orders() },
    economy: { economy: s.economy, maxActivePerContractor: s.maxActivePerContractor, karma: s.karma ?? null, eventName: s.eventName },
  });
  const name = `ECT_TERMINAL_SETTINGS_${new Date().toISOString().slice(0, 10)}.json`;
  downloadFile(name, JSON.stringify(file, null, 2), 'application/json');
  toast(`SAVED TO DOWNLOADS: ${name}`);
}
function previewSettingsFile(text) {
  pendingSettings = readSettingsFile(text);
  const { parts, version, savedAt } = pendingSettings;
  $('#settings-file-preview').innerHTML = `<p>SETTINGS FILE FROM VERSION ${esc(version || '?')}${savedAt ? `, SAVED ${fmtTime(savedAt)}` : ''}. TICK WHAT TO LOAD:</p>
    ${Object.keys(parts).map((k) => `<label><input type="checkbox" data-part="${k}" checked> ${esc(SETTINGS_PARTS[k])}</label>`).join('')}
    ${parts.economy ? `<p class="muted">The economy goes into the ${esc(ENV_NAMES[store.env])} records you are in now.</p>` : ''}
    <button class="primary" data-action="settings-file-apply">✓ LOAD THESE SETTINGS</button>`;
}
async function applySettingsFile() {
  if (!pendingSettings) return;
  const picked = [...document.querySelectorAll('#settings-file-preview [data-part]')].filter((i) => i.checked).map((i) => i.dataset.part);
  if (!picked.length) { toast('NOTHING TICKED.', true); return; }
  const f = pendingSettings.parts;
  if (picked.includes('economy')) { // first: the only part that can be refused
    const s = await store.settings();
    const e = f.economy;
    s.economy = e.economy;
    const n = Number(e.maxActivePerContractor);
    if (Number.isInteger(n) && n >= 1 && n <= 20) s.maxActivePerContractor = n;
    if (e.karma && typeof e.karma === 'object') s.karma = storedKarma(cleanKarma(e.karma)); else delete s.karma;
    if (typeof e.eventName === 'string' && e.eventName.trim()) s.eventName = e.eventName.trim().slice(0, 60);
    await store.saveSettings(s); // refuses an economy that does not add up
  }
  if (picked.includes('access')) {
    prefs.set('perms', JSON.stringify(f.access.perms));
    prefs.set('pages', JSON.stringify(f.access.pages));
    prefs.set('chainperm', JSON.stringify(f.access.chains));
    prefs.set('genconfig', JSON.stringify(withGen(f.access.gen)));
    store.department = department();
  }
  if (picked.includes('look')) {
    prefs.set('defaults', JSON.stringify({ look: { ...FACTORY_LOOK, ...f.look.look }, sound: { ...SOUND_DEFAULTS, ...f.look.sound }, order: f.look.order }));
    applyDefaults(savedDefaults());
  }
  pendingSettings = null;
  play('confirm');
  toast(`SETTINGS LOADED: ${picked.length} OF ${Object.keys(f).length} PARTS.`);
  await render();
}

// ---------------- factory reset (Developer Mode) ----------------
// Everything this terminal keeps on the tablet, as if just installed. The app's own
// files stay, so it still opens offline and starts at TERMINAL REGISTRATION.
const ECT_DATABASES = ['ect-live', 'ect-training', 'ect-demo', 'ect-codex', 'ect-codex-demo', 'ect-map'];
function factoryPanel() {
  return fold('set-factory', false, `FACTORY RESET${q('factory')}`, `
      <p>Erases everything this terminal keeps on this tablet and starts it from scratch, as if just installed. The app itself stays and still works offline.</p>
      <p class="muted">A backup of LIVE (and of TRAINING, if it has records) is saved to Downloads first.</p>
      <button class="danger" data-action="factory-reset">FACTORY RESET…</button>`, 'warn');
}
async function factoryReset() {
  if (!dev()) return;
  const ok = await confirmBox('FACTORY RESET?', `<p class="caution"><b>WARNING: THIS CANNOT BE UNDONE ON THIS TABLET.</b></p>
    <p>Erased: LIVE, TRAINING and DEMO records; the Codex and its pictures; the field map and waypoints; the War Plan and the agenda records; every setting, permission and default; the terminal operator; the developer PIN (the passphrase is then asked again) and the DIRECTOR code; HOLD UPDATES.</p>
    <p>A backup of LIVE (and TRAINING, if it has records) is saved to Downloads first. The tablet then starts at TERMINAL REGISTRATION.</p>`, 'CONTINUE…');
  if (!ok) return;
  const typed = await ask('FACTORY RESET', 'Type ERASE to erase everything on this tablet.');
  if (typed == null) return;
  if (typed.trim().toUpperCase() !== 'ERASE') { toast('NOTHING ERASED: ERASE WAS NOT TYPED.', true); return; }
  for (const env of ['live', 'training']) { // backups first; a failure stops everything
    const st = env === store.env ? store : await new Store(env).open();
    try {
      const n = (await Promise.all(['contractors', 'missions', 'assignments'].map((k) => st.all(k)))).reduce((sum, l) => sum + l.length, 0);
      if (env === 'live' || n) await downloadBackup('BEFORE_FACTORY_RESET', st);
    } finally { if (st !== store) st.close(); }
  }
  showMessage('ERASING…', '<p>Backups saved to Downloads. The terminal restarts in a moment.</p>');
  await new Promise((r) => setTimeout(r, 2000)); // lets the backup downloads start
  store.close();
  await Promise.all(ECT_DATABASES.map((name) => new Promise((done) => {
    const r = indexedDB.deleteDatabase(name);
    r.onsuccess = r.onerror = r.onblocked = () => done();
  })));
  for (const k of Object.keys(localStorage)) if (k.startsWith('ect:')) localStorage.removeItem(k);
  try { await caches.delete(HOLD_CACHE); } catch { /* no cache storage */ }
  location.hash = '#/home';
  location.reload();
}

// ---------------- souvenir merge (Developer Mode) ----------------
// After an event: every terminal's backup file → one combined service record per player.
// Only read, never saved; forgotten when the page is left (src/merge.js).
const freshMerge = () => ({ files: [], names: {}, out: new Set() });
let mergeState = freshMerge();
const mergedPlayers = () => (mergeState.files.length ? mergePlayers(mergeState.files, mergeState) : []);
async function mergeScreen(view) {
  const { files, names, out } = mergeState;
  const rows = mergeRows(files);
  const players = mergedPlayers();
  view.innerHTML = `<div id="merge">
    <h1>&gt; SOUVENIR MERGE${q('merge')}</h1>
    <div class="panel"><h2>1. LOAD BACKUP FILES</h2>
      <p>After the event, load the backup file of every terminal: yours and your friends'. Each player's service on all of them becomes one record, for one souvenir. Nothing is saved or changed here: the files are only read, and everything on this page is forgotten when you leave it.</p>
      <input type="file" multiple accept=".json,application/json" data-input="merge-files">
      ${files.length ? `<div class="table-wrap"><table><tr><th>TERMINAL (AS WRITTEN ON THE SOUVENIR)</th><th>EVENT</th><th>CONTRACTORS</th><th></th></tr>
        ${files.map((f, i) => `<tr><td><input data-input="merge-label" data-id="${i}" maxlength="60" value="${esc(f.label)}" aria-label="Terminal name"></td><td>${esc(f.event)}</td><td>${f.contractors.length}</td>
          <td><button class="warn" data-action="merge-drop" data-id="${i}">REMOVE</button></td></tr>`).join('')}</table></div>` : '<p class="muted">NO FILES LOADED.</p>'}
    </div>
    ${rows.length ? `<div class="panel"><h2>2. MATCH PLAYERS</h2>
      <p>Rows with the same PLAYER name are one player. It starts as the callsign: change it to join records together or keep them apart. Untick a row to leave it out.</p>
      <div class="table-wrap"><table><tr><th>USE</th><th>TERMINAL</th><th>ID</th><th>CALLSIGN</th><th>DONE</th><th>PLAYER</th></tr>
        ${rows.map((r) => `<tr><td><input type="checkbox" data-input="merge-use" data-id="${esc(r.key)}" ${out.has(r.key) ? '' : 'checked'} aria-label="Use ${esc(r.callsign)}"></td>
          <td>${esc(files[r.file].label)}</td><td>${esc(r.id)}</td><td>${esc(r.callsign)}</td><td>${r.done}</td>
          <td><input data-input="merge-name" data-id="${esc(r.key)}" maxlength="40" value="${esc(names[r.key] ?? r.callsign)}" aria-label="Player name"></td></tr>`).join('')}</table></div>
    </div>
    <div class="panel"><h2>3. SOUVENIRS (${players.length} ${players.length === 1 ? 'PLAYER' : 'PLAYERS'})</h2>
      <p class="muted">Send each player their file only if they asked for it and gave you their contact details. Officer notes, locations and anything [CLASSIFIED] are never included.</p>
      ${players.map((p, i) => `<div class="card"><div class="head"><b>${esc(p.name)}</b><span>${p.done.length} ${p.done.length === 1 ? 'CONTRACT' : 'CONTRACTS'} · ${p.terminals.length} ${p.terminals.length === 1 ? 'TERMINAL' : 'TERMINALS'}</span></div>
        <p class="muted">${p.terminals.map((t) => esc(files[t].label)).join(' · ')} · KARMA ${esc(p.karma.level.title)} (${signed(p.karma.score)})</p>
        ${p.commendations.length ? `<div class="medals">${p.commendations.map((h) => medalHtml(h)).join('')}</div>` : '<p class="muted">NO COMMENDATIONS.</p>'}
        <button data-action="merge-gif" data-id="${i}">⬇ SAVE SOUVENIR GIF</button><button data-action="merge-page" data-id="${i}">⬇ SAVE WEB PAGE</button></div>`).join('')}
    </div>` : ''}</div>`;
}
async function mergeFilesChosen(list) {
  for (const file of list) {
    try {
      mergeState.files.push(readMergeFile(await file.text(), `TERMINAL ${mergeState.files.length + 1}`));
    } catch (e) { toast(`${file.name}: ${e.message}`, true); }
  }
  await rerenderKeep('#merge');
}
async function saveMergedSouvenir(i, gif) {
  const { files } = mergeState;
  const p = mergedPlayers()[i];
  if (!p) return;
  const terms = p.terminals.map((t) => files[t].label);
  const events = [...new Set(p.terminals.map((t) => files[t].event).filter(Boolean))];
  const lines = [
    `SERVED UNDER: ${terms.join(', ')}`,
    `CONTRACTS COMPLETED: ${p.done.length}${p.bounties ? ` (${p.bounties} OPEN ${p.bounties > 1 ? 'BOUNTIES' : 'BOUNTY'})` : ''}`,
    `KARMA: ${p.karma.level.title} (${signed(p.karma.score)})`,
    '', `COMMENDATIONS (${p.commendations.length}):`, ...(p.commendations.length ? p.commendations.map((h) => `* ${h.name}${h.text ? `: ${h.text}` : ''}`) : ['NONE ON RECORD.']),
    ...(p.done.length ? ['', 'CONTRACTS ON RECORD:', ...p.done.slice(-12).map((a) => `- ${a.snapshot?.title ?? 'CONTRACT'}`), ...(p.done.length > 12 ? [`- AND ${p.done.length - 12} EARLIER`] : [])] : []),
  ];
  const face = p.contractors.find((c) => c.pic || c.icon) ?? p.contractors[0];
  const entry = {
    name: p.name, category: 'COMBINED SERVICE RECORD', title: 'CONTRACTOR',
    affiliation: p.contractors.map((c) => c.affiliation).find(Boolean) ?? '', status: `${terms.length} ${terms.length === 1 ? 'TERMINAL' : 'TERMINALS'}`,
    description: lines.join('\n'), pic: await contractorPicture(face),
    file: `SERVICE_RECORD_${p.name.replace(/\W+/g, '_')}_COMBINED`,
    badgesHtml: p.commendations.map((h) => `<div class="medal">${badgeSvg(h.badge)}<div><b>${esc(h.name)}</b>${h.text ? `<br>${esc(h.text)}` : ''}</div></div>`).join(''),
  };
  await deliverSouvenir(entry, `ENCLAVE COMMAND TERMINAL // ${events.join(', ') || 'SERVICE RECORD'}`, gif);
}

// ---------------- render ----------------
// The agenda and the War Plan are two pages under one tab, so each keeps its own order.
// DIRECTOR mode can always arrange them; BASIC arranges a War Plan it is shown, if ARRANGE is on.
const canArrange = (name) => dev() || (director && ['classified', 'warplan'].includes(name)) || (name !== 'classified' && can('arrange'));
const pageKey = (name, arg) => (name === 'warplan' || (name === 'classified' && arg === 'warplan') ? 'classified-warplan' : name === 'classified' ? 'classified-agenda' : name);
// Where a tab goes and what it says. In DIRECTOR and Developer mode the agenda and the War
// Plan share one tab that reads WAR PLAN; in BASIC a War Plan that is shown has its own tab.
function navItems() {
  const lock = (id, label) => (pageOf(id) === 'classified' ? label + LOCK_ICON : label);
  return NAV.flatMap(([id, label]) => {
    if (id === 'permissions') return dev() ? [[id, label]] : [];
    if (id === 'warplan') return !cleared() && pageOf('warplan') !== 'hidden' ? [[id, lock(id, label)]] : [];
    if (id === 'classified') {
      if (cleared()) return pageOf('classified') === 'shown' || canPlan() ? [[pageOf('classified') === 'shown' ? id : 'warplan', 'WAR PLAN']] : [];
      return pageOf(id) === 'hidden' ? [] : [[id, label + LOCK_ICON]];
    }
    return pageOf(id) === 'hidden' ? [] : [[id, lock(id, label)]];
  });
}
let originalOrder = {}; // the order the screen was drawn in, before any saved order
async function render() {
  stopArranging();
  const { name: asked, arg } = route();
  if (!operator()) return registerTerminal();
  const name = pageOf(asked) === 'hidden' || (['permissions', 'merge'].includes(asked) && !dev()) ? 'home' : asked;
  if (name !== 'merge') mergeState = freshMerge(); // the merge page forgets its files when left
  const s = await store.settings();
  setKarmaConfig(s.karma);
  const training = store.env !== 'live';
  const banners = [
    dev() ? '<div class="dev-bar">◆ DEVELOPER MODE — ALL CONTROLS UNLOCKED ◆</div>' : '',
    store.env === 'training' ? '<div class="sim-bar">◆ TRAINING SIMULATION — PRACTICE DATA ONLY ◆</div>' : '',
  ].join('');
  $('#app').innerHTML = `
    ${director ? '<button class="director-bar" data-action="to-base" title="Return to Basic Mode">Director Access Enabled</button>' : ''}
    ${banners ? `<div class="banners">${banners}</div>` : ''}
    <header class="top">
      <div class="brand"><span class="emblem" aria-hidden="true"></span>ENCLAVE COMMAND TERMINAL · ${esc(s.eventName)}</div>
      <div class="head-right">
        ${canArrange(name) ? '<button class="txt" data-action="arrange">⇅ ARRANGE</button>' : ''}
        <button class="txt" data-action="textsize" data-id="-1" aria-label="Smaller text">A−</button>
        <button class="txt" data-action="textsize" data-id="1" aria-label="Larger text">A+</button>
        <div class="env ${training ? 'training' : ''}">${{ live: 'LIVE', training: 'SIMULATION', demo: 'DEMO' }[store.env]}</div>
      </div>
    </header>
    <nav class="main">${navItems().map(([id, label]) => `<a href="#/${id}" class="${name === id || ((name === 'contractor' || name === 'leaderboard') && id === 'contractors') || (cleared() && ['classified', 'warplan'].includes(name) && ['classified', 'warplan'].includes(id)) ? 'active' : ''}">${label}</a>`).join('')}</nav>
    <main id="view"></main>`;
  const view = $('#view');
  const screens = { home, contractors, contractor, missions, assign, review, ledger, map: fieldMap, codex, settings, help, summary, about, leaderboard, testing, permissions: permissionsScreen, classified: classifiedScreen, warplan: warplanScreen, merge: mergeScreen };
  shownPage = screens[name] ? name : 'home';
  // A page marked [CLASSIFIED] for this mode asks for the DIRECTOR code instead.
  if (screens[name] && pageOf(name) === 'classified' && name !== 'classified') lockedScreen(view);
  else await (screens[name] || home)(view, s, arg);
  if (view.isConnected) {
    hideRefused($('#app'));
    const page = pageKey(screens[name] ? name : 'home', arg);
    originalOrder = currentOrder(page);
    applyOrder(page, orders());
  }
  drawRefs(view).catch(console.error);
  drawTour();
}

// ---------------- screens ----------------
async function home(view, s) {
  const op = operator();
  const [missionList, assignments, ledgerList] = await Promise.all([store.all('missions'), store.all('assignments'), store.all('ledger')]);
  const available = missionList.filter((m) => m.status === 'available').length;
  const active = assignments.filter((a) => a.status === 'assigned').length;
  const done = assignments.filter((a) => a.status === 'approved').length;
  const owed = ledgerList.filter((e) => e.physical && !e.paidAt && !e.reversed).length;
  view.innerHTML = `
    <h1>&gt; COMMAND OVERVIEW${q('overview')}</h1>
    ${op ? `<p class="muted">TERMINAL OPERATOR: <b>${esc(operatorLine(op))}</b> · ${esc(op.role.toUpperCase())}</p>` : ''}
    <div class="grid">
      <div class="stat"><div class="n">${available}</div>MISSIONS ON BOARD</div>
      <div class="stat"><div class="n">${active}</div>ACTIVE ASSIGNMENTS</div>
      <div class="stat"><div class="n">${done}</div>COMPLETED</div>
      <div class="stat"><div class="n">${owed}</div>REWARDS OWED</div>
    </div>
    <div class="panel quick">
      <h2>QUICK ACTIONS${q('quick')}</h2>
      <a class="btn" href="#/contractors">+ REGISTER CONTRACTOR</a>
      <a class="btn" href="#/missions">⚙ GENERATE MISSION</a>
      <a class="btn" href="#/assign">▸ ASSIGN MISSION</a>
      <a class="btn" href="#/review">✓ REVIEW PROOF (${active})</a>
      <a class="btn" href="#/ledger">¤ PAY REWARDS (${owed})</a>
      <a class="btn" href="#/summary">▤ EVENT SUMMARY</a>
      <a class="btn" href="#/leaderboard">★ LEADERBOARD</a>
    </div>`;
}

// Last-backup status and the SAVE button (SETTINGS screen, every access level).
function dataBackupPanel(s) {
  const lastBackup = s.lastBackupAt ? fmtTime(s.lastBackupAt) : 'NEVER';
  const stale = !s.lastBackupAt || Date.now() - new Date(s.lastBackupAt) > 2 * 3600e3;
  return fold('set-safety', false, `DATA BACKUP${stale ? ' <span class="caution">· BACKUP DUE</span>' : ''}${q('safety')}`, `
      <p>LAST BACKUP: <b class="${stale ? 'caution' : ''}">${lastBackup}</b>${stale ? ' — BACKUP RECOMMENDED (EVERY 2 HOURS)' : ''}</p>
      <p class="muted">A backup is a file saved to the tablet's Downloads folder. Copy it off the tablet too.</p>
      <button class="primary" data-action="backup">⬇ SAVE BACKUP FILE NOW</button>
      <label for="autosave">AUTO-SAVE (LIVE ONLY, WHILE THE TERMINAL IS OPEN)${q('autosave')}</label>
      <select id="autosave" data-input="autosave" style="width:auto">${AUTOSAVE_CHOICES.map((m) => `<option value="${m}" ${m === autosaveMinutes() ? 'selected' : ''}>${m ? `EVERY ${m >= 60 ? `${m / 60} ${m === 60 ? 'HOUR' : 'HOURS'}` : `${m} MINUTES`}` : 'OFF'}</option>`).join('')}</select>
      ${autosaveMinutes() ? `<p class="muted">A backup file is saved to Downloads every ${autosaveMinutes()} minutes, only when something has changed since the last backup. Delete old ones now and then.</p>` : ''}
    `, stale ? 'warn' : '');
}

// AUTO-SAVE: a backup file every N minutes (pref 'autosave', 0 = off), checked once a minute.
// Only in LIVE, only while the terminal is on screen, and only when the records changed
// since the last backup (manual or automatic), so an idle tablet does not fill Downloads.
const AUTOSAVE_CHOICES = [0, 15, 30, 60, 120];
// Built-in default: every 30 minutes.
const autosaveMinutes = () => { const m = Number(prefs.get('autosave', '30')); return AUTOSAVE_CHOICES.includes(m) ? m : 0; };
let autosaveBusy = false;
async function autosaveTick() {
  const every = autosaveMinutes();
  if (!every || autosaveBusy || document.hidden || store?.env !== 'live' || !operator()) return;
  autosaveBusy = true;
  try {
    const s = await store.settings();
    const last = s.lastBackupAt ? Date.parse(s.lastBackupAt) : 0;
    if (Date.now() - last < every * 60e3) return;
    const changed = await store.lastChangeAt();
    if (!changed || (last && Date.parse(changed) <= last)) return;
    const name = await downloadBackup('AUTOSAVE');
    toast(`AUTO-SAVE: ${name}`);
    if (shownPage === 'settings') await rerenderKeep('#autosave');
  } catch (e) { console.error(e); } finally { autosaveBusy = false; }
}

// Developer Mode → RESTORE FROM BACKUP → MOVING DATA BETWEEN TABLETS.
const TABLET_MOVE = `
  <p>The tablets do not sync. A second tablet has only what was in the last backup file it was given, so use one tablet at a time.</p>
  <h3>ON THE TABLET THAT HAS THE DATA</h3>
  <ol><li>Be in the right place: LIVE for the event (a backup only restores into the same LIVE, TRAINING or DEMO it came from).</li>
    <li>SETTINGS → DATA BACKUP → <b>SAVE BACKUP FILE NOW</b>. The file lands in Downloads and holds contractors, missions, assignments, rewards, settings, the War Plan, the agenda's records and the Codex with its pictures.</li></ol>
  <h3>MOVE THE FILE (NO INTERNET NEEDED)</h3>
  <ul><li>Quick Share / Nearby Share from the Files app, or</li><li>a USB stick or USB-C drive, or</li><li>a cable to a computer, then copy it onto the other tablet.</li></ul>
  <h3>ON THE OTHER TABLET</h3>
  <ol><li>Open the terminal, enter DEVELOPER mode and the same environment (LIVE).</li>
    <li>RESTORE FROM BACKUP → choose the file → check the counts → confirm. A safety backup of what was there is saved first.</li></ol>
  <h3>NOT IN THE FILE: SET UP ONCE ON EACH TABLET</h3>
  <ul><li>The field map picture and its waypoints (download the map while online).</li>
    <li>Display, sound and permission settings, page layout: or load a TERMINAL SETTINGS FILE (Developer Mode).</li>
    <li>The terminal operator, the developer PIN and the DIRECTOR code.</li></ul>
  <p class="caution">Do it again whenever you switch tablets, and at the end of each day, so the spare is never far behind.</p>`;

// Developer Mode → KIOSK MODE: Android App pinning, built into the tablet, no extra app or cable.
const KIOSK = `
  <p>App pinning locks the tablet to the terminal: the home screen, notifications and other apps are out of reach until it is unpinned with the tablet's PIN. Nothing to install and no cable.</p>
  <h3>TURN IT ON (ONCE)</h3>
  <ol><li>The tablet needs a screen lock PIN: Settings → Lock screen → Screen lock type → PIN.</li>
    <li>Settings → Security and privacy → More security settings → <b>App pinning</b> (or <b>Pin windows</b>) → ON.</li>
    <li>Turn on <b>Ask for PIN before unpinning</b>.</li></ol>
  <p class="muted">Menu names differ between tablets and Android versions. If you can't find it, search Settings for "pin".</p>
  <h3>PIN THE TERMINAL</h3>
  <ol><li>Open the terminal from its home-screen icon (the installed app, not a browser tab).</li>
    <li>Open Recent apps (the ▥ button, or swipe up from the bottom and hold).</li>
    <li>Tap the terminal's icon at the top of its preview → <b>Pin this app</b>.</li></ol>
  <h3>UNPIN IT (TO LEAVE KIOSK MODE)</h3>
  <ul><li>Gesture navigation: swipe up from the bottom and hold.</li>
    <li>Button navigation: hold <b>Back</b> and <b>Recent apps</b> together.</li>
    <li>Enter the tablet's PIN.</li></ul>
  <h3>GOOD TO KNOW</h3>
  <ul><li>Saving a backup, a GIF or a web page still works while pinned; the file goes to Downloads.</li>
    <li>Keep the tablet's PIN with the officers, not the contractors.</li>
    <li>Pinning ends if the tablet restarts. Pin it again after a restart.</li>
    <li>BACK moves between pages but never closes the terminal (since dev-42). On an older version, Back on the first page closed it and left a pinned tablet stuck on the app icon: unpin, reopen, pin again.</li>
    <li>Set the screen timeout long (Settings → Display → Screen timeout) so it doesn't lock between contractors.</li></ul>`;

// ---------------- contractor icons and commendations ----------------
const randomIcon = () => ICONS[Math.floor(Math.random() * ICONS.length)].id;
const NO_ICON = 'ENCLAVE PERSONNEL'; // the Codex silhouette, for contractors without an icon
const contractorPicture = async (c) => c?.pic ?? (c?.icon ? iconPicture(c.icon) : placeholderPortrait(NO_ICON));
async function drawContractor(canvas, c) {
  if (!canvas) return;
  await drawPortrait(canvas, await contractorPicture(c)).catch(() => drawPortrait(canvas, placeholderPortrait(NO_ICON)));
}

// The 12 icons plus UPLOAD PICTURE (cropped like a Codex picture). Used when registering and in CHANGE ICON.
function iconPicker(current = null, hasPic = false) {
  const slider = (k, label, min, max, step, v) => `<label>${label}</label><input type="range" data-ic="${k}" min="${min}" max="${max}" step="${step}" value="${v}">`;
  return `<div class="icon-grid" role="radiogroup" aria-label="Icon">
      ${ICONS.map((i) => `<label class="icon-pick" title="${i.name}"><input type="radio" name="icon" value="${i.id}" ${!hasPic && current === i.id ? 'checked' : ''}>${iconSvg(i.id)}<span>${i.name}</span></label>`).join('')}
      <label class="icon-pick"><input type="radio" name="icon" value="upload" ${hasPic ? 'checked' : ''}><canvas class="up" aria-hidden="true"></canvas><span>UPLOAD PICTURE</span></label>
    </div>
    <input type="file" accept="image/*" data-iconfile hidden><input type="hidden" name="pic">
    <div class="codex-top" data-iconcrop hidden><div class="portrait-frame"><canvas class="portrait mid"></canvas></div><div>
      ${slider('zoom', 'ZOOM', 0.5, 4, 0.05, 1)}${slider('x', 'LEFT / RIGHT', 0, 1, 0.01, 0.5)}${slider('y', 'UP / DOWN', 0, 1, 0.01, 0.5)}${slider('bright', 'BRIGHTNESS', -100, 100, 5, 0)}
      <label><input type="checkbox" data-ic="invert"> INVERT (FOR DARK DRAWINGS ON WHITE)</label></div></div>`;
}
function bindIconPicker(root, existingPic = null) {
  const file = $('[data-iconfile]', root);
  const crop = $('[data-iconcrop]', root);
  const keep = $('[name=pic]', root);
  const tile = $('canvas.up', root);
  let img = null;
  keep.value = existingPic ?? '';
  const show = async () => {
    if (img) {
      const opts = Object.fromEntries([...root.querySelectorAll('[data-ic]')].map((i) => [i.dataset.ic, i.type === 'checkbox' ? i.checked : Number(i.value)]));
      const cut = cropPortrait(img, opts);
      keep.value = cut.toDataURL('image/jpeg', 0.85);
      await drawPortrait($('canvas', crop), cut);
    }
    if (keep.value) await drawPortrait(tile, keep.value);
    else { tile.width = 1; tile.height = 1; }
  };
  show().catch(console.error);
  root.addEventListener('input', (ev) => { if (ev.target.dataset.ic) show(); });
  // Tapping UPLOAD PICTURE always opens the file picker (also to replace a picture).
  root.addEventListener('click', (ev) => { if (ev.target.matches?.('input[name=icon][value=upload]')) file.click(); });
  root.addEventListener('change', async (ev) => {
    if (ev.target.name === 'icon') { crop.hidden = ev.target.value !== 'upload' || !img; return; }
    if (!('iconfile' in ev.target.dataset) || !ev.target.files[0]) return;
    await guard(async () => {
      img = await imageFromFile(ev.target.files[0]);
      $('input[name=icon][value=upload]', root).checked = true;
      crop.hidden = false;
      await show();
    });
  });
}
// From the form: { icon } or { pic }. Null if UPLOAD was chosen without a picture.
function chosenLook(fd) {
  if (fd.icon !== 'upload') return { icon: fd.icon || null, pic: null };
  if (!fd.pic) { toast('CHOOSE A PICTURE FILE, OR PICK ONE OF THE ICONS.', true); return null; }
  return { icon: null, pic: fd.pic };
}

async function changeIcon(id) {
  const c = await store.get('contractors', id);
  if (!c) return;
  const m = openModal(`<h2>ICON: ${esc(c.callsign)}</h2>
    <p class="muted">Pick one of the 12 icons, or upload a picture (a patch, a drawing or a photo).</p>
    <form data-modal-form>${iconPicker(c.icon, !!c.pic)}
      <div><button class="primary" type="submit">✓ SAVE ICON</button><button type="button" data-close>CANCEL</button></div></form>`, 'wide');
  bindIconPicker($('form', m), c.pic);
  m.addEventListener('click', (ev) => { if (ev.target.closest('[data-close]')) closeModal(); });
  m.addEventListener('submit', async (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    if (!can('icon')) return;
    const look = chosenLook(Object.fromEntries(new FormData(ev.target)));
    if (!look) return;
    await guard(async () => { await store.editContractor(id, look); closeModal(); toast('ICON SAVED.'); await render(); });
  });
}

// One commendation: badge, name, citation.
function medalHtml(h, { withdraw = null } = {}) {
  const line = [h.text, h.at ? fmtTime(h.at) : '', h.hand ? 'AWARDED BY HAND' : ''].filter(Boolean).map(esc).join(' · ');
  return `<div class="medal">${badgeSvg(h.badge, h.name)}<div><b>${esc(h.name)}</b>${line ? `<div class="muted">${line}</div>` : ''}
    ${withdraw && h.hand ? `<button class="txt" data-action="revoke-commendation" data-id="${esc(withdraw)}" data-cid="${esc(h.id)}">WITHDRAW</button>` : ''}</div></div>`;
}

// After APPROVE or CASH IN: tell the officer what the contractor just earned.
async function announceCommendations(assignment) {
  const s = await store.settings();
  const c = await store.get('contractors', assignment.completedBy ?? assignment.contractorId);
  if (!c) return;
  const [as, ls] = await Promise.all([store.all('assignments'), store.all('ledger')]);
  const fresh = newCommendations(c, as, ls, s.economy, assignment.id);
  if (!fresh.length) return;
  showMessage(fresh.length > 1 ? 'COMMENDATIONS EARNED' : 'COMMENDATION EARNED', `
    <p>Tell <b>${esc(c.callsign)}</b> (${esc(c.id)}):</p><div class="medals">${fresh.map((h) => medalHtml(h)).join('')}</div>
    <p class="muted">It is on their service record now.</p>`);
}

function awardCommendation(id) {
  const m = openModal(`<h2>AWARD A COMMENDATION</h2>
    <p class="muted">Written by hand, shown on the service record with its own seal.</p>
    <form data-modal-form>
      <label>NAME OF THE COMMENDATION</label><input name="name" required maxlength="${HAND_LIMITS.name}" autocomplete="off" autocapitalize="characters" placeholder="e.g. CONDUCT ABOVE REPROACH">
      <label>CITATION (OPTIONAL)</label><input name="text" maxlength="${HAND_LIMITS.text}" autocomplete="off" placeholder="e.g. Held the checkpoint alone until relieved.">
      <button class="primary" type="submit">✓ AWARD</button><button type="button" data-close>CANCEL</button></form>`);
  m.addEventListener('click', (ev) => { if (ev.target.closest('[data-close]')) closeModal(); });
  m.addEventListener('submit', async (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    if (!can('commend')) return;
    await guard(async () => {
      const h = await store.commend(id, Object.fromEntries(new FormData(ev.target)));
      closeModal(); toast(`COMMENDATION AWARDED: ${h.name}.`); await render();
    });
  });
}

// The service record as a souvenir: rank, missions and commendations. Never officer notes.
async function saveServiceRecord(id, gif) {
  const s = await store.settings();
  const c = await store.get('contractors', id);
  if (!c) return;
  const [as, ls] = await Promise.all([store.all('assignments'), store.all('ledger')]);
  const held = commendationsFor(c, as, ls, s.economy);
  const rank = rankFor(s.economy, balances(ls)[id], c.rankAdjust);
  const done = as.filter((a) => a.status === 'approved' && (a.completedBy ?? a.contractorId) === id)
    .sort((a, b) => String(a.reviewedAt).localeCompare(String(b.reviewedAt)));
  const bounties = done.filter((a) => a.bounty).length;
  const karma = contractorKarma(id, as, { adjust: c.karmaAdjust });
  const lines = [
    `CONTRACTOR ID: ${c.id}`,
    `CONTRACTS COMPLETED: ${done.length}${bounties ? ` (${bounties} OPEN ${bounties > 1 ? 'BOUNTIES' : 'BOUNTY'})` : ''}`,
    `KARMA: ${karma.level.title} (${signed(karma.score)})`,
    '', `COMMENDATIONS (${held.length}):`, ...(held.length ? held.map((h) => `* ${h.name}${h.text ? `: ${h.text}` : ''}`) : ['NONE ON RECORD.']),
    ...(done.length ? ['', 'CONTRACTS ON RECORD:', ...done.slice(-12).map((a) => `- ${a.snapshot.title}`), ...(done.length > 12 ? [`- AND ${done.length - 12} EARLIER`] : [])] : []),
  ];
  const entry = {
    name: c.callsign, category: 'SERVICE RECORD', title: rank ? `RANK: ${rank.name}` : 'CONTRACTOR',
    affiliation: c.affiliation, status: c.status === 'active' ? 'ACTIVE' : 'INACTIVE', description: lines.join('\n'),
    pic: await contractorPicture(c), file: `SERVICE_RECORD_${c.callsign.replace(/\W+/g, '_')}_${c.id.replace(/\W+/g, '_')}`,
    badgesHtml: held.map((h) => `<div class="medal">${badgeSvg(h.badge)}<div><b>${esc(h.name)}</b>${h.text ? `<br>${esc(h.text)}` : ''}</div></div>`).join(''),
  };
  await deliverSouvenir(entry, `ENCLAVE COMMAND TERMINAL // ${s.eventName}`, gif);
}
// A service record souvenir as a GIF or a stand-alone web page, saved to Downloads.
async function deliverSouvenir(entry, footer, gif) {
  if (gif) {
    toast('MAKING THE GIF. THIS TAKES A FEW SECONDS…');
    const f = await souvenirGif(entry, footer);
    downloadFile(f.name, f.bytes, 'image/gif');
    toast(`SAVED TO DOWNLOADS: ${f.name} (${(f.bytes.length / 1048576).toFixed(1)} MB)`);
  } else {
    const f = await souvenirFile(entry, footer);
    downloadFile(f.name, f.html, 'text/html');
    toast(`SAVED TO DOWNLOADS: ${f.name}`);
  }
}

async function contractors(view) {
  const [list, ledgerList, assignments] = await Promise.all([store.all('contractors'), store.all('ledger'), store.all('assignments')]);
  const s = await store.settings();
  const bal = balances(ledgerList);
  const qs = (prefs.get('csearch', '') || '').toUpperCase();
  const shown = list.filter((c) => !qs || c.callsign.includes(qs) || c.id.includes(qs)).reverse();
  view.innerHTML = `
    <h1>&gt; CONTRACTOR REGISTRY</h1>
    <p><a class="btn" href="#/leaderboard">★ LEADERBOARD</a></p>
    <form class="panel" data-form="register">
      <h2>REGISTER NEW CONTRACTOR${q('register')}</h2>
      <p class="muted">Callsign only. Do not enter real names or contact details.</p>
      <label for="callsign">CALLSIGN</label>
      <input id="callsign" name="callsign" required maxlength="40" autocomplete="off" autocapitalize="characters">
      <label for="affiliation">AFFILIATION (OPTIONAL)</label>
      <input id="affiliation" name="affiliation" maxlength="60" autocomplete="off">
      <label>ICON${q('icon')}</label>
      ${iconPicker(randomIcon())}
      <button class="primary" type="submit">REGISTER</button>
    </form>
    <div class="panel">
      <h2>ON FILE (${list.length})${q('onfile')}</h2>
      <div class="row"><input class="grow" data-input="csearch" placeholder="SEARCH CALLSIGN OR ID" value="${esc(qs)}"></div>
      <div class="table-wrap"><table>
        <tr><th></th><th>ID</th><th>CALLSIGN</th><th>RANK</th><th>KARMA</th><th>ACTIVE</th><th></th></tr>
        ${shown.map((c) => {
          const rank = rankFor(s.economy, bal[c.id], c.rankAdjust);
          const act = assignments.filter((a) => a.contractorId === c.id && a.status === 'assigned').length;
          return `<tr><td><canvas class="portrait mini" data-cicon="${esc(c.id)}" aria-hidden="true"></canvas></td><td>${esc(c.id)}</td><td><b>${esc(c.callsign)}</b>${c.status !== 'active' ? ' <span class="caution">(INACTIVE)</span>' : ''}</td>
            <td>${rank ? esc(rank.name) : '—'}</td><td>${esc(contractorKarma(c.id, assignments, { adjust: c.karmaAdjust }).level.title)}</td><td>${act}</td>
            <td><a class="btn" href="#/contractor/${encodeURIComponent(c.id)}">OPEN</a></td></tr>`;
        }).join('') || '<tr><td colspan="7" class="muted">NO CONTRACTORS ON FILE.</td></tr>'}
      </table></div>
    </div>`;
  bindIconPicker($('[data-form="register"]', view));
  const byId = Object.fromEntries(list.map((c) => [c.id, c]));
  for (const cv of view.querySelectorAll('canvas[data-cicon]')) drawContractor(cv, byId[cv.dataset.cicon]).catch(console.error);
}

async function contractor(view, s, id) {
  const c = await store.get('contractors', id);
  if (!c) { view.innerHTML = '<p class="danger">CONTRACTOR NOT FOUND.</p>'; return; }
  const [ledgerList, assignments] = await Promise.all([store.all('ledger'), store.all('assignments')]);
  const mine = balances(ledgerList)[id] || {};
  const rank = rankFor(s.economy, mine, c.rankAdjust);
  const theirs = assignments.filter((a) => a.contractorId === id || a.completedBy === id).reverse();
  const held = commendationsFor(c, assignments, ledgerList, s.economy);
  const karma = contractorKarma(id, assignments, { adjust: c.karmaAdjust });
  const heldIds = new Set(held.map((h) => h.id));
  const toEarn = COMMENDATIONS.filter((x) => !heldIds.has(x.id) && (ranksActive(s.economy) || !['advance', 'apex'].includes(x.id)));
  view.innerHTML = `
    <h1>&gt; SERVICE RECORD: ${esc(c.callsign)}${q('record')}</h1>
    <div class="panel">
      <div class="codex-top"><div class="portrait-frame"><canvas class="portrait mid" data-me role="img" aria-label="Icon of ${esc(c.callsign)}"></canvas></div><div>
      <p>ID: <b>${esc(c.id)}</b> · REGISTERED ${fmtTime(c.registeredAt)} · STATUS ${esc(c.status.toUpperCase())}</p>
      ${c.affiliation ? `<p>AFFILIATION: ${esc(c.affiliation)}</p>` : ''}
      ${c.location ? `<p>LAST KNOWN LOCATION: <b>${esc(c.location)}</b></p>` : ''}
      ${rank ? `<p>RANK: <b>${esc(rank.name)}</b> (${rank.total} ${esc(currencyName(s.economy, s.economy.ranks.currencyId))}${c.rankAdjust ? ', SET BY HAND' : ''})${rank.next ? ` · ${rank.next.need} MORE FOR ${esc(rank.next.name)}` : ''}</p>` : ''}
      <p>KARMA: <b>${esc(karma.level.title)}</b> (${esc(karma.level.label)}, ${signed(karma.score)}${karma.adjust ? ', SET BY HAND' : ''})</p>
      <p>COMMENDATIONS: <b>${held.length}</b></p>
      <button data-action="contractor-icon" data-id="${esc(c.id)}">CHANGE ICON…</button></div></div>
      <h3>REWARDS</h3>
      ${Object.keys(mine).filter((k) => k !== MISSIONS).length ? `<ul>${Object.entries(mine).filter(([cid]) => cid !== MISSIONS).map(([cid, b]) => `<li>${esc(currencyName(s.economy, cid))}: ${b.earned} earned${b.owed ? ` · <span class="caution">${b.owed} OWED</span>` : ''}</li>`).join('')}</ul>` : '<p class="muted">NONE YET.</p>'}
      <a class="btn primary" href="#/assign/${encodeURIComponent(c.id)}">▸ ASSIGN MISSION</a>
      <a class="btn" href="#/review/${encodeURIComponent(c.id)}">✓ REVIEW OPEN CONTRACTS (${theirs.filter((a) => a.status === 'assigned' && a.contractorId === id).length})</a>
      <button data-action="toggle-contractor" data-id="${esc(c.id)}">${c.status === 'active' ? 'MARK INACTIVE' : 'MARK ACTIVE'}</button>
      <button class="danger" data-action="delete-contractor" data-id="${esc(c.id)}">DELETE CONTRACTOR…</button>
    </div>
    ${fold('contractor-edit', false, `EDIT PROFILE${q('profile')}`, `<form data-form="contractor-edit" data-id="${esc(c.id)}">
      <label for="p-callsign">CALLSIGN (MAY BE THE SAME AS SOMEONE ELSE'S)</label>
      <input id="p-callsign" name="callsign" required maxlength="40" autocomplete="off" autocapitalize="characters" value="${esc(c.callsign)}">
      <label for="p-id">ID (MUST BE UNIQUE)</label>
      <input id="p-id" name="newId" required maxlength="20" autocomplete="off" autocapitalize="characters" value="${esc(c.id)}">
      <label for="p-aff">AFFILIATION (OPTIONAL)</label>
      <input id="p-aff" name="affiliation" maxlength="60" autocomplete="off" value="${esc(c.affiliation)}">
      ${ranksActive(s.economy) ? `<label for="p-rank">RANK</label><select id="p-rank" name="rank">
        <option value="">KEEP: ${esc(rank?.name ?? '—')}${c.rankAdjust ? ' (SET BY HAND)' : ''}</option>
        ${c.rankAdjust ? '<option value="auto">FROM REWARDS ONLY (UNDO RANK SET BY HAND)</option>' : ''}
        ${s.economy.ranks.levels.map((l, i) => `<option value="${i}">SET TO ${esc(l.name)}</option>`).join('')}</select>` : ''}
      <button class="primary" type="submit">✓ SAVE PROFILE</button>
    </form>`)}
    ${fold('contractor-karma', false, `SET KARMA BY HAND${q('karmahand')}`, `<form data-form="contractor-karma" data-id="${esc(c.id)}">
      <p>FROM MISSIONS: <b>${signed(karma.earned)}</b>${karma.adjust ? ` · SET BY HAND: <b>${signed(karma.adjust)}</b>` : ''} · NOW: <b>${signed(karma.score)}</b> (${esc(karma.level.title)})</p>
      <label for="k-level">SET KARMA LEVEL</label><select id="k-level" name="level"><option value="">— USE THE POINTS BELOW —</option>
        ${karmaConfig().levels.map((l) => `<option value="${l.id}">${esc(l.title)} (${esc(l.label)})</option>`).join('')}</select>
      <label for="k-points">OR SET KARMA POINTS TO</label><input id="k-points" class="num" type="number" min="-99" max="99" name="points" value="${karma.score}">
      <p class="muted">Later missions still add or take away karma on top of this.</p>
      <button class="primary" type="submit">✓ SET KARMA</button>
      ${karma.adjust ? `<button type="button" data-action="karma-undo" data-id="${esc(c.id)}">FROM MISSIONS ONLY (UNDO HAND SETTING)</button>` : ''}
    </form>`)}
    <div class="panel" data-panel="commendations"><h2>COMMENDATIONS (${held.filter((h) => !h.hand).length} OF ${held.filter((h) => !h.hand).length + toEarn.length}${held.some((h) => h.hand) ? ` + ${held.filter((h) => h.hand).length} BY HAND` : ''})${q('commendations')}</h2>
      ${held.length ? `<h3>EARNED</h3><div class="medals">${held.map((h) => medalHtml(h, { withdraw: c.id })).join('')}</div>` : '<p class="muted">NONE EARNED YET.</p>'}
      ${toEarn.length ? `<h3>STILL TO EARN (${toEarn.length})</h3><div class="medals locked">${toEarn.map((x) => `<div class="medal">${badgeSvg(x.badge)}<div><b>${esc(x.name)}</b><div class="muted">${esc(x.text)}</div></div></div>`).join('')}</div>` : ''}
      <button data-action="commend" data-id="${esc(c.id)}">+ AWARD A COMMENDATION…</button>
      <button data-action="record-gif" data-id="${esc(c.id)}">⬇ SAVE SERVICE RECORD GIF</button><button data-action="record-page" data-id="${esc(c.id)}">⬇ SAVE AS WEB PAGE</button>
    </div>
    ${testResultsPanel(c)}
    <form class="panel" data-form="contractor-notes" data-id="${esc(c.id)}">
      <label for="c-where">LAST KNOWN LOCATION (OPTIONAL)</label>
      <input id="c-where" name="location" maxlength="120" autocomplete="off" placeholder="e.g. North gate, 14:20" value="${esc(c.location ?? '')}">
      <label for="notes">OFFICER NOTES</label>
      <textarea id="notes" name="notes">${esc(c.notes)}</textarea>
      <button type="submit">SAVE NOTES AND LOCATION</button>
    </form>
    <div class="panel"><h2>ASSIGNMENT HISTORY${q('history')}</h2>
      ${theirs.map((a) => {
        const took = a.completedBy && a.completedBy !== a.contractorId;
        const tag = !took ? '' : a.completedBy === id ? ' · <span class="caution">COMPLETED IN PLACE OF ANOTHER CONTRACTOR</span>' : ` · <span class="caution">COMPLETED BY ${esc(a.completedBy)}</span>`;
        return `<div class="card"><div class="head"><b>${esc(a.snapshot.title)}</b><span>${esc(statusLabel(a.status))}${a.bounty ? ' · BOUNTY' : ''}</span></div>
        <div class="muted">${esc(a.id)} · ${fmtTime(a.assignedAt)}${a.assignedBy ? ` · ASSIGNED BY ${esc(a.assignedBy)}` : ''} · ${esc(formatReward(s.economy, a.reward))}${tag}</div></div>`;
      }).join('') || '<p class="muted">NO ASSIGNMENTS.</p>'}
    </div>`;
  drawContractor($('canvas[data-me]', view), c).catch(console.error);
}

// ---------------- leaderboard ----------------
async function leaderboard(view, s) {
  const [contractors, assignments, ledger] = await Promise.all([store.all('contractors'), store.all('assignments'), store.all('ledger')]);
  const boards = boardsFor(s.economy);
  const board = boards.find((b) => b.id === prefs.get('lb', 'missions')) ?? boards[0];
  const rows = leaderRows(board.id, { contractors, assignments, ledger, economy: s.economy, limit: 10 });
  view.innerHTML = `
    <h1>&gt; LEADERBOARD${q('leaderboard')}</h1>
    <div class="panel">
      <div>${boards.map((b) => `<button data-action="lb-board" data-id="${b.id}" class="${b.id === board.id ? 'selected primary' : ''}">${esc(b.label)}</button>`).join('')}</div>
      <h2>TOP CONTRACTORS: ${esc(board.label)}</h2>
      ${rows.length ? `<div class="table-wrap"><table>
        <tr><th>#</th><th>CONTRACTOR</th><th>${esc(board.unit)}</th></tr>
        ${rows.map((r) => `<tr class="${r.contractor.status === 'active' ? '' : 'muted'}"><td><b>${r.place}</b></td>
          <td><a href="#/contractor/${encodeURIComponent(r.contractor.id)}">${esc(r.contractor.callsign)}</a> <span class="muted">${esc(r.contractor.id)}</span></td>
          <td><b>${r.value}</b>${r.note ? ` <span class="muted">(${esc(r.note)})</span>` : ''}</td></tr>`).join('')}
      </table></div>` : '<p class="muted">NOBODY ON THIS BOARD YET.</p>'}
    </div>
    <p><a class="btn" href="#/contractors">◂ CONTRACTORS</a></p>`;
}

// ---------------- testing: G.O.A.T. and health screening ----------------
// One test at a time, one question per screen. Nothing is saved until the last answer.
// Each sitting draws its own questions from the bank and shuffles the answers (drawTest).
const TESTS = {
  special: { title: 'G.O.A.T.: GENERAL OCCUPATIONAL APTITUDE TEST' },
  health: { title: 'CDC HEALTH SCREENING' },
};
let testRun = null; // { kind, contractorId, questions: [{ q, answers }], picks: [answer] }
let testDone = null; // { kind, contractorId } after a finished test, to show its result
const specialBars = (sp) => `<div class="table-wrap"><table class="special">${SPECIAL.map(([k, name]) => `<tr><td><b>${k}</b></td><td>${name}</td><td><b>${sp[k]}</b></td><td>${'█'.repeat(sp[k])}<span class="muted">${'░'.repeat(10 - sp[k])}</span></td></tr>`).join('')}</table></div>`;
const diagnosisHtml = (d) => `<p><b>DIAGNOSIS: ${esc(d.title)}</b></p><p>${esc(d.text)}</p><p>PRESCRIPTION: ${esc(d.rx)}</p><p>STATUS: <b>${esc(d.duty)}</b></p>`;
function testResultsPanel(c) {
  const sp = cleanSpecial(c.special);
  const d = c.health ? diagnosisView(c.health) : null;
  return `<div class="panel" data-panel="tests"><h2>TEST RESULTS${q('tests')}</h2>
    <h3>S.P.E.C.I.A.L.${sp ? ` (TOTAL ${specialTotal(sp)})` : ''}</h3>
    ${sp ? `${specialBars(sp)}<p>SUGGESTED ASSIGNMENT: <b>${esc(occupationFor(sp))}</b> <span class="muted">· G.O.A.T. ${c.special.entered ? 'PUT IN FROM ANOTHER TERMINAL' : 'TAKEN'} ${fmtTime(c.special.at)}</span></p>` : '<p class="caution">SEE REQUIRED PERSONNEL FOR TESTING.</p>'}
    <h3>HEALTH SCREENING</h3>
    ${d ? `${diagnosisHtml(d)}<p class="muted">${c.health.entered ? 'PUT IN FROM ANOTHER TERMINAL' : 'SCREENED'} ${fmtTime(c.health.at)}</p>` : '<p class="caution">SEE REQUIRED PERSONNEL FOR TESTING.</p>'}
    <a class="btn" data-test-link href="#/testing/${encodeURIComponent(c.id)}">✎ TAKE A TEST</a>
  </div>`;
}
// INPUT RESULTS: a result the contractor got on another terminal, typed in here (offline: nothing is shared).
function inputResultsFold(kind) {
  const body = kind === 'special'
    ? `<p class="muted">For a contractor tested on another terminal: copy their S.P.E.C.I.A.L. score from their results (1 to 10 each).</p>
      <div class="special-input">${SPECIAL.map(([k, name]) => `<label>${k} · ${name}<input class="num" type="number" name="${k}" min="1" max="10" step="1" required></label>`).join('')}</div>`
    : `<p class="muted">For a contractor screened on another terminal: copy their diagnosis from their results.</p>
      <label>DIAGNOSIS</label><select name="condition" required><option value="">— PICK —</option>${CONDITIONS.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
      <label>SEVERITY (NOT FOR SUSPICIOUSLY HEALTHY)</label><select name="severity"><option value="">—</option>${SEVERITIES.map((v) => `<option>${v}</option>`).join('')}</select>`;
  return fold(`test-input-${kind}`, false, `INPUT RESULTS${q('testinput')}`, `<form data-form="test-input-${kind}">${body}
      <button class="primary" type="submit">SAVE TO THE SERVICE RECORD</button></form>`);
}
async function saveEnteredResult(kind, fd) {
  const who = $('#test-who')?.value;
  if (!who) throw new Error('PICK THE CONTRACTOR FIRST (STEP 1).');
  const result = enteredResult(kind, fd);
  const c = await store.get('contractors', who);
  if (c?.[kind]) {
    const ok = await confirmBox('REPLACE RESULT?', `<p><b>${esc(c.callsign)}</b> already has a ${kind === 'special' ? 'G.O.A.T.' : 'HEALTH SCREENING'} result. Replace it?</p>`, 'REPLACE');
    if (!ok) return;
  }
  await store.recordTest(who, kind, result);
  testDone = { kind, contractorId: who };
  toast('RESULTS PUT IN. SAVED TO THE SERVICE RECORD.');
  await render();
}
async function testing(view, s, arg) {
  const contractors = (await store.all('contractors')).filter((c) => c.status === 'active').sort((x, y) => x.callsign.localeCompare(y.callsign));
  const nameOf = (id) => contractors.find((c) => c.id === id)?.callsign ?? id;
  if (testRun) {
    const t = TESTS[testRun.kind];
    const i = testRun.picks.length;
    const item = testRun.questions[i];
    view.innerHTML = `
      <h1>&gt; ${esc(t.title)}</h1>
      <div class="panel">
        <p class="muted">CONTRACTOR: <b>${esc(nameOf(testRun.contractorId))}</b> · QUESTION ${i + 1} OF ${testRun.questions.length}</p>
        <h2>${esc(item.q)}</h2>
        <div class="test-answers">${item.answers.map((ans, k) => `<button class="test-answer" data-action="test-answer" data-id="${k}">${'ABCD'[k]}. ${esc(ans.text)}</button>`).join('')}</div>
      </div>
      <button class="warn" data-action="test-quit">✕ STOP THE TEST (NOTHING IS SAVED)</button>`;
    return;
  }
  if (testDone) {
    const c = await store.get('contractors', testDone.contractorId);
    const kind = testDone.kind;
    testDone = null;
    if (c) {
      const sp = cleanSpecial(c.special);
      const d = c.health ? diagnosisView(c.health) : null;
      view.innerHTML = `
        <h1>&gt; ${esc(TESTS[kind].title)}: RESULTS</h1>
        <div class="panel">
          <p>CONTRACTOR: <b>${esc(c.callsign)}</b> (${esc(c.id)})</p>
          ${kind === 'special' && sp ? `<h2>S.P.E.C.I.A.L. (TOTAL ${specialTotal(sp)})</h2>${specialBars(sp)}<p>SUGGESTED ASSIGNMENT: <b>${esc(occupationFor(sp))}</b></p>` : ''}
          ${kind === 'health' && d ? `<h2>CDC HEALTH SCREENING</h2>${diagnosisHtml(d)}` : ''}
          <p class="muted">SAVED TO THE SERVICE RECORD.</p>
        </div>
        <a class="btn primary" href="#/contractor/${encodeURIComponent(c.id)}">SERVICE RECORD ▸</a>
        <button data-action="test-back">◂ TESTING</button>`;
      return;
    }
  }
  const pick = contractors.some((c) => c.id === arg) ? arg : '';
  view.innerHTML = `
    <h1>&gt; TESTING${q('testing')}</h1>
    <div class="panel">
      <h2>1. WHO IS TAKING THE TEST?</h2>
      ${contractors.length ? `<label for="test-who">CONTRACTOR</label><select id="test-who">
        <option value="">— PICK A CALLSIGN —</option>
        ${contractors.map((c) => `<option value="${esc(c.id)}" ${c.id === pick ? 'selected' : ''}>${esc(c.callsign)} (${esc(c.id)})${c.special ? ' · G.O.A.T. ✓' : ''}${c.health ? ' · HEALTH ✓' : ''}</option>`).join('')}
      </select>` : '<p class="muted">NO ACTIVE CONTRACTORS. REGISTER ONE ON THE CONTRACTORS TAB FIRST.</p>'}
    </div>
    <div class="panel">
      <h2>2. PICK A TEST</h2>
      ${can('goat') || can('testinput') ? `<div data-test="special"><h3>G.O.A.T.: GENERAL OCCUPATIONAL APTITUDE TEST</h3>
      ${can('goat') ? `<p>${GOAT_LENGTH} questions, different every time. Gives a S.P.E.C.I.A.L. score (1 to 10 in each of seven stats) and a suggested assignment.</p>
      <button class="primary" data-action="test-start" data-id="special">▸ START THE G.O.A.T.</button>` : ''}
      ${can('testinput') ? inputResultsFold('special') : ''}</div>` : ''}
      ${can('health') || can('testinput') ? `<div data-test="health"><h3>CDC HEALTH SCREENING</h3>
      ${can('health') ? `<p>${HEALTH_LENGTH} questions, different every time. Gives an official CDC diagnosis.</p>
      <button class="primary" data-action="test-start" data-id="health">▸ START THE HEALTH SCREENING</button>` : ''}
      ${can('testinput') ? inputResultsFold('health') : ''}</div>` : ''}
      ${can('goat') || can('health') || can('testinput') ? '<p class="muted">Taking a test again, or putting in results, replaces that contractor\'s old result.</p>' : '<p class="caution">NO TESTS MAY BE GIVEN IN THIS MODE. SEE REQUIRED PERSONNEL FOR TESTING.</p>'}
    </div>`;
}

// Codex pictures for whatever a mission names. Tap one to read its file.
const refsHtml = (m) => (m.refs?.length ? `<div class="refs no-immerse">${m.refs.map((id) => `<button type="button" class="ref" data-action="codex-open" data-id="${esc(id)}" hidden><canvas class="portrait" data-ref="${esc(id)}" aria-hidden="true"></canvas><span></span></button>`).join('')}</div>` : '');
async function drawRefs(root = document) {
  const found = [...root.querySelectorAll('canvas[data-ref]')];
  if (!found.length) return;
  const entries = Object.fromEntries((await listEntries()).map((e) => [e.id, codexView(e)]));
  await Promise.all(found.map(async (c) => {
    const e = entries[c.dataset.ref];
    if (!e) return; // removed from the Codex: show nothing
    c.parentElement.querySelector('span').textContent = e.name;
    c.parentElement.hidden = false;
    await drawEntry(c, e);
  }));
}

// A contractor's callsign as a button to their service record.
const contractorLink = (id, callsign = {}) => `<a class="btn who" href="#/contractor/${encodeURIComponent(id)}">${esc(callsign[id] ?? id)} ▸</a>`;

function missionCard(m, economy, extra = '', callsign = null) {
  return `<div class="card">
    <div class="head"><b>${esc(m.title)}</b><span>${m.id ? esc(m.id) : '<span class="caution">PROPOSAL</span>'}</span></div>
    <div><span class="tag access">${esc(accessLabel(m, economy))}</span><span class="tag">${esc(m.category)}</span><span class="tag">${esc(m.difficulty.toUpperCase())}</span><span class="tag">~${m.minutes} MIN</span>
      ${m.intel ? '<span class="tag">INTEL → CODEX</span>' : ''}${m.goal ? `<span class="tag">${canPlan() ? 'WAR PLAN' : '[CLASSIFIED]'}</span>` : ''}${m.chain ? `<span class="tag">CHAIN ${m.chain.step + 1}/${m.chain.total}</span>` : ''}${missionKarma(m) ? `<span class="tag">KARMA ${signed(missionKarma(m))}</span>` : ''}${director && m.directive ? `<span class="tag caution">DIRECTIVE: ${esc(m.directive)}</span>` : ''}
      ${m.reservedFor ? `<a class="tag caution" href="#/contractor/${encodeURIComponent(m.reservedFor)}">RESERVED: ${esc(callsign?.[m.reservedFor] ?? m.reservedFor)} ▸</a>` : ''}</div>
    ${refsHtml(m)}
    ${m.prep ? `<p class="caution"><b>${esc(department().short)} PREP:</b> ${esc(m.prep)}</p>` : ''}
    <p><b>OBJECTIVE:</b> ${esc(m.objective)}</p>
    <p><b>DELIVERABLE:</b> ${esc(m.deliverable)}</p>
    <p><b>VERIFICATION:</b></p><ul class="check">${m.verification.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
    ${fallbackHtml(m)}
    <p><b>ENCLAVE BENEFIT:</b> ${esc(m.benefit)}${m.tier ? ` <span class="tag">${esc(m.tier.toUpperCase())}</span>` : ''}</p>
    <p><b>REWARD (CURRENT SETTINGS):</b> ${esc(formatReward(economy, rewardFor(economy, m.difficulty, m)))}</p>
    ${rewardSheetHtml(m, economy)}
    ${extra}</div>`;
}

// OPEN BOUNTY (anyone) or RANKED (a minimum rank).
function accessLabel(m, economy) {
  if (m.access === 'open') return 'OPEN BOUNTY: ANY RANK';
  return ranksActive(economy) ? `RANKED: ${rankNameAt(economy, m.minRank ?? 0)}${m.minRank > 0 ? '+' : ' (ANY CONTRACTOR)'}` : 'RANKED: ANY CONTRACTOR (RANKS ARE OFF)';
}
function accessOptions(economy, m, { bounty = true } = {}) {
  const cur = m?.access === 'open' ? 'open' : String(m?.minRank ?? 0);
  const levels = ranksActive(economy) ? economy.ranks.levels : [{ min: 0, name: 'ANY CONTRACTOR' }];
  const opts = levels.map((l) => [String(l.min), `RANKED: ${l.name}${l.min > 0 ? ' OR HIGHER' : ''}`]);
  if (cur !== 'open' && !opts.some(([v]) => v === cur)) opts.push([cur, `RANKED: ${cur}+ ${currencyName(economy, economy.ranks.currencyId).toUpperCase()}`]);
  if (bounty) opts.unshift(['open', 'OPEN BOUNTY: ANYONE']);
  return opts.map(([v, label]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`).join('');
}
const parseAccess = (v) => (v === 'open' ? { access: 'open', minRank: 0 } : { access: 'ranked', minRank: Number(v) || 0 });
const canBeBounty = (m) => !m.chain && !m.issued;

// "Always finishable": what the mission depends on, and what to accept instead.
function fallbackHtml(m) {
  if (m.vital) return '<p class="caution"><b>VITAL ITEM:</b> no substitute is accepted.</p>';
  if (!m.needs?.length) return '<p class="muted">✓ ALWAYS FINISHABLE: needs nothing from the field.</p>';
  return `<p><b>DEPENDS ON:</b> ${m.needs.map((n) => `<span class="tag caution">${esc(NEEDS[n] ?? n)}</span>`).join('')}</p>
    <p><b>IF NOT POSSIBLE:</b> ${esc(m.fallback)} <span class="muted">(Accept this instead, for the same reward.)</span></p>`;
}

// How the Merit and Credits were worked out (scored rewards).
function rewardSheetHtml(m, economy) {
  const sheet = scoringOn(economy) ? scoreMission(m) : null;
  if (!sheet) return '';
  const meritName = currencyName(economy, economy.scoring?.meritId ?? 'merit').toUpperCase();
  const creditName = currencyName(economy, economy.scoring?.creditsId ?? 'chits').toUpperCase();
  return `<details class="sheet"><summary class="muted">REWARD SHEET: SCORE ${sheet.total}/8 → ${sheet.merit} ${esc(meritName)} · ${esc(sheet.tier.toUpperCase())} BENEFIT → ${sheet.credits} ${esc(creditName)}${sheet.bonus ? ` (${esc(m.scarcity.toUpperCase())} ITEM +${sheet.bonus})` : ''}</summary>
    <p class="muted">${SCORE_PARTS.map(([k, label]) => `${label} ${sheet.parts[k]}`).join(' · ')}</p></details>`;
}

async function missions(view, s) {
  const list = (await store.all('missions')).filter((m) => m.status === 'available').reverse();
  const [as, cs] = await Promise.all([store.all('assignments'), store.all('contractors')]);
  const callsign = Object.fromEntries(cs.map((c) => [c.id, c.callsign]));
  const holders = {};
  for (const a of as) if (a.status === 'assigned') (holders[a.missionId] ??= []).push(a.contractorId);
  const whoHas = (m) => (holders[m.id]?.length ? `<p><b>ASSIGNED TO:</b> ${holders[m.id].map((id) => contractorLink(id, callsign)).join(' ')}</p>` : '');
  // One drop-down per kind of mission, inside OPEN BOUNTIES and RANKED MISSIONS.
  const byKind = (group, ms, card) => CATEGORIES.map((k) => [k, ms.filter((m) => renameCategory(m.category) === k)])
    .concat([['OTHER', ms.filter((m) => !CATEGORIES.includes(renameCategory(m.category)))]])
    .filter(([, l]) => l.length)
    .map(([k, l]) => fold(`${group}:${k}`, false, `${esc(k.toUpperCase())} (${l.length})`, l.map(card).join(''), 'kind')).join('');
  const opt = (vals, sel) => vals.map((v) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(v.toUpperCase())}</option>`).join('');
  const f = JSON.parse(prefs.get('genfilter', '{}'));
  const gopt = await store.generatorOptions();
  const left = countCores(genOptions(f, gopt));
  // Assign straight from a ranked mission: active contractors, too-low ranks greyed out unless overridden.
  const live = cs.filter((c) => c.status === 'active');
  const bal = balances(await store.all('ledger'));
  const ranks = ranksActive(s.economy);
  const totals = Object.fromEntries(live.map((c) => [c.id, rankTotal(s.economy, bal[c.id], c.rankAdjust)]));
  const assignHere = (m) => {
    const who = m.reservedFor ? live.filter((c) => c.id === m.reservedFor) : live;
    const min = ranks && !m.reservedFor ? (m.minRank ?? 0) : 0;
    return `<form class="assign-here" data-form="assign-here" data-mission="${esc(m.id)}">
      <label>ASSIGN TO</label><select name="contractorId" required><option value="">— SELECT CONTRACTOR —</option>
        ${who.map((c) => `<option value="${esc(c.id)}" ${totals[c.id] < min ? 'data-low disabled' : ''}>${esc(c.id)} · ${esc(c.callsign)}${ranks ? ` · ${esc(rankNameAt(s.economy, totals[c.id]))}` : ''}${totals[c.id] < min ? ' (RANK TOO LOW)' : ''}</option>`).join('')}</select>
      ${can('override') ? '<label><input type="checkbox" name="override"> OVERRIDE LIMITS (RANK / ACTIVE LIMIT / BUDGET)</label>' : ''}
      <button class="primary" type="submit" ${who.length ? '' : 'disabled'}>▸ ASSIGN</button>
      ${who.length ? '' : `<p class="caution">${m.reservedFor ? 'THE RESERVED CONTRACTOR IS INACTIVE.' : 'NO ACTIVE CONTRACTORS. <a href="#/contractors">REGISTER ONE FIRST.</a>'}</p>`}</form>`;
  };
  const open = list.filter((m) => m.access === 'open');
  const ranked = list.filter((m) => m.access !== 'open');
  const boardControls = (m) => `<button class="warn" data-action="withdraw" data-id="${esc(m.id)}">WITHDRAW</button>
      ${m.reservedFor ? '' : `<label>WHO CAN DO IT</label><select data-input="mission-access" data-id="${esc(m.id)}">${accessOptions(s.economy, m, { bounty: canBeBounty(m) })}</select>`}`;
  view.innerHTML = `
    <h1>&gt; MISSION CONTROL${q('control')}</h1>
    ${fold('generator', true, `PROCEDURAL GENERATOR${q('generator')}`, `<form data-form="generate">
      <div class="grid">
        <div><label>CATEGORY</label><select name="category"><option value="">ANY</option>${opt(CATEGORIES, renameCategory(f.category))}</select></div>
        <div><label>DIFFICULTY</label><select name="difficulty"><option value="">ANY</option>${opt(DIFFICULTIES, f.difficulty)}</select></div>
        <div><label>MAX MINUTES</label><select name="maxMinutes"><option value="">ANY</option>${[10, 15, 20, 30].map((n) => `<option ${String(n) === String(f.maxMinutes) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      </div>
      <label>WHO CAN DO IT</label><select name="access"><option value="">ANY</option>
        <option value="open" ${f.access === 'open' ? 'selected' : ''}>OPEN BOUNTY (ANYONE, NO RANK NEEDED)</option>
        <option value="ranked" ${f.access === 'ranked' ? 'selected' : ''}>RANKED (RANK SUGGESTED FROM DIFFICULTY)</option></select>
      <label><input type="checkbox" name="selfContained" ${f.selfContained ? 'checked' : ''}> ALWAYS FINISHABLE ONLY (NOTHING THAT NEEDS CAPS, ITEMS OR TRADING)</label>
      <label><input type="checkbox" name="allowRepeats" ${f.allowRepeats ? 'checked' : ''}> ALLOW REPEATS OF CORE MISSIONS</label>
      <p class="muted">CORE MISSIONS LEFT FOR THE LAST FILTERS USED: <b>${left.left}</b> OF ${left.total}.</p>
      <button class="primary" type="submit">⚙ GENERATE</button>
    </form>`)}
    <div id="draft" data-follow>${draft ? missionCard(draft, s.economy, `
      <label>WHO CAN DO IT</label><select data-input="draft-access">${accessOptions(s.economy, draft, { bounty: canBeBounty(draft) })}</select>
      <button class="primary" data-action="publish-draft">✓ PUBLISH TO BOARD</button>
      <button data-action="regen">↻ REGENERATE</button>
      <button class="warn" data-action="discard-draft">✕ DISCARD</button>`) : ''}</div>
    ${fold('chains', false, `START A CHAIN MISSION${q('chains')}`, `
      <p class="muted">Publishes part 1. Each approved part unlocks the next part for that same contractor.</p>
      ${chainsForDepartment().filter(chainOk).map((c) => {
        const why = chainBlocked(c.id, gopt);
        const star = department().featured.includes(c.id) ? `<span class="tag">${esc(department().short)}</span> ` : '';
        return `<div class="chain-row">${star}<button data-action="start-chain" data-id="${esc(c.id)}" ${why ? 'disabled' : ''}>${esc(chainTitle(c, department()))} (${c.steps.length} PARTS)</button>${why ? ` <span class="muted">${cleared() ? esc(why) : 'NOT AVAILABLE YET'}</span>` : ''}</div>`;
      }).join('') || '<p class="muted">NO CHAIN MISSIONS IN THIS MODE.</p>'}`)}
    ${fold('manual', false, `WRITE A MISSION BY HAND${q('manual')}`, `
      <form data-form="manual">
        <label>TITLE</label><input name="title" required>
        <div class="grid">
          <div><label>CATEGORY</label><select name="category">${opt(CATEGORIES)}</select></div>
          <div><label>DIFFICULTY</label><select name="difficulty">${opt(DIFFICULTIES, 'standard')}</select></div>
          <div><label>MINUTES</label><input name="minutes" type="number" min="5" max="240" value="15"></div>
          <div><label>KARMA</label><select name="karma">${KARMA_RANGE.map((n) => `<option value="${n}" ${n === 0 ? 'selected' : ''}>${signed(n)}${n > 0 ? ' (KIND)' : n < 0 ? ' (CRUEL)' : ''}</option>`).join('')}</select></div>
        </div>
        <label>WHO CAN DO IT</label><select name="access">${accessOptions(s.economy, { minRank: 0 })}</select>
        <label>OBJECTIVE (WHAT TO DO)</label><textarea name="objective" required></textarea>
        <label>DELIVERABLE (WHAT TO HAND BACK)</label><input name="deliverable" required>
        <label>VERIFICATION CHECKLIST (ONE PER LINE)</label><textarea name="verification" required></textarea>
        <label>ENCLAVE BENEFIT</label><input name="benefit">
        <button class="primary" type="submit">PUBLISH</button>
      </form>`)}
    ${fold('bounties', true, `OPEN BOUNTIES (${open.length})${q('bounties')}`, byKind('bounties', open, (m) => missionCard(m, s.economy, `
      <button class="primary" data-action="cash-in" data-id="${esc(m.id)}">¤ CASH IN</button>${boardControls(m)}`, callsign)) || '<p class="muted">NO OPEN BOUNTIES POSTED.</p>')}
    ${fold('board', true, `RANKED MISSIONS (${ranked.length})${q('board')}`, byKind('board', ranked, (m) => missionCard(m, s.economy, `${whoHas(m)}
      ${assignHere(m)}${boardControls(m)}`, callsign)) || '<p class="muted">NO RANKED MISSIONS POSTED.</p>')}`;
}

// A fold-out panel with a drop-down arrow. Open/closed is remembered on this tablet.
function fold(key, openByDefault, title, body, cls = '') {
  const open = prefs.get(`fold:${key}`, openByDefault ? 'open' : 'closed') === 'open';
  return `<details class="panel fold ${cls}" data-fold="${key}" ${open ? 'open' : ''}><summary><h2>${title}</h2></summary>${body}</details>`;
}

// Grey out missions the chosen contractor's rank is too low for.
function markEligible(form) {
  const c = form.elements.contractorId.selectedOptions[0];
  const override = form.elements.override?.checked;
  for (const o of form.elements.missionId.options) {
    if (!o.value) continue;
    o.disabled = !override && !!c?.value && o.dataset.ok !== undefined && o.dataset.for !== c.value && Number(c.dataset.total) < Number(o.dataset.ok);
  }
  if (form.elements.missionId.selectedOptions[0]?.disabled) form.elements.missionId.value = '';
}

async function assign(view, s) {
  const [, , pre = '', preMission = ''] = (location.hash || '').split('/').map(decodeURIComponent);
  const cs = (await store.all('contractors')).filter((c) => c.status === 'active');
  const ms = (await store.all('missions')).filter((m) => m.status === 'available' && m.access !== 'open');
  const bal = balances(await store.all('ledger'));
  const ranks = ranksActive(s.economy);
  view.innerHTML = `
    <h1>&gt; QUICK ASSIGNMENT${q('assign')}</h1>
    <form class="panel" data-form="assign">
      <label>CONTRACTOR</label>
      <select name="contractorId" required><option value="">— SELECT —</option>
        ${cs.map((c) => `<option value="${esc(c.id)}" data-total="${rankTotal(s.economy, bal[c.id], c.rankAdjust)}" ${c.id === pre ? 'selected' : ''}>${esc(c.id)} · ${esc(c.callsign)}${ranks ? ` · ${esc(rankNameAt(s.economy, rankTotal(s.economy, bal[c.id], c.rankAdjust)))}` : ''}</option>`).join('')}</select>
      <label>RANKED MISSION</label>
      <select name="missionId" required><option value="">— SELECT —</option>
        ${ms.map((m) => `<option value="${esc(m.id)}" ${ranks && m.minRank > 0 ? `data-ok="${m.minRank}" data-for="${esc(m.reservedFor ?? '')}"` : ''} ${m.id === preMission ? 'selected' : ''}>${esc(m.id)} · ${esc(m.title)} · ${esc(m.difficulty.toUpperCase())}${ranks && m.minRank > 0 ? ` · ${esc(rankNameAt(s.economy, m.minRank))}+` : ''}${m.reservedFor ? ` (FOR ${esc(m.reservedFor)})` : ''}</option>`).join('')}</select>
      <p class="muted">Open bounties are not assigned: use CASH IN on the MISSIONS screen when one is delivered.</p>
      ${!can('override') ? '' : '<label><input type="checkbox" name="override"> OVERRIDE LIMITS (RANK / ACTIVE LIMIT / BUDGET)</label>'}
      <button class="primary" type="submit">▸ CONFIRM ASSIGNMENT</button>
      ${!cs.length ? '<p class="caution">NO CONTRACTORS. <a href="#/contractors">REGISTER ONE FIRST.</a></p>' : ''}
      ${!ms.length ? '<p class="caution">NO RANKED MISSIONS ON BOARD. <a href="#/missions">GENERATE ONE FIRST.</a></p>' : ''}
    </form>
    <div id="mission-preview"></div>
    <div id="briefing" data-follow></div>`;
  assignPreview = { list: Object.fromEntries(ms.map((m) => [m.id, m])), economy: s.economy, callsign: Object.fromEntries((await store.all('contractors')).map((c) => [c.id, c.callsign])) };
  markEligible($('form', view));
  showPreview($('form', view));
}

// The Assign page shows the chosen mission in full, so its orders are easy to read before confirming.
let assignPreview = { list: {} };
function showPreview(form) {
  const box = $('#mission-preview');
  if (!box) return;
  const m = assignPreview.list[form.elements.missionId.value];
  box.innerHTML = m ? `<div class="panel"><h2>SELECTED MISSION</h2>${missionCard(m, assignPreview.economy, '', assignPreview.callsign)}</div>` : '';
  drawRefs(box).catch(console.error);
}

function briefingHtml(a, c, economy) {
  const m = a.snapshot;
  return `<div class="panel"><h2>CONTRACT AUTHORIZATION CONFIRMED</h2>
    <p>CONTRACTOR <b>${esc(c.callsign)}</b> (${esc(c.id)}) — ASSIGNMENT <b>${esc(a.id)}</b></p>
    ${a.assignedBy ? `<p>ASSIGNED BY: <b>${esc(a.assignedBy)}</b></p>` : ''}
    ${missionCard(m, economy)}
    <p><b>PROMISED REWARD:</b> ${esc(formatReward(economy, a.reward))}</p>
    <p class="muted">PROCEED WITH ASSIGNED OBJECTIVES. RETURN TO THIS TERMINAL WITH YOUR DELIVERABLE.</p></div>`;
}

async function review(view, s, only = '') {
  const [as, cs] = await Promise.all([store.all('assignments'), store.all('contractors')]);
  const name = Object.fromEntries(cs.map((c) => [c.id, c.callsign]));
  const active = as.filter((a) => a.status === 'assigned' && (!only || a.contractorId === only));
  const live = cs.filter((c) => c.status === 'active');
  const completer = (a) => `<label>COMPLETED BY</label>
      <select data-completer="${esc(a.id)}">
        <option value="${esc(a.contractorId)}">${esc(name[a.contractorId] ?? a.contractorId)} (ASSIGNED CONTRACTOR)</option>
        ${live.filter((c) => c.id !== a.contractorId).map((c) => `<option value="${esc(c.id)}">${esc(c.id)} · ${esc(c.callsign)}</option>`).join('')}
      </select>`;
  view.innerHTML = `
    <h1>&gt; COMPLETION REVIEW${only ? `: ${esc(name[only] ?? only)}` : ''} (${active.length})${q('review')}</h1>
    ${only ? `<p><a class="btn" href="#/contractor/${encodeURIComponent(only)}">◂ BACK TO SERVICE RECORD</a> <a class="btn" href="#/review">SHOW EVERYONE</a></p>` : ''}
    ${active.map((a) => `<div class="card">
      <div class="head"><b>${esc(a.snapshot.title)}</b><span>${esc(a.id)} · ${esc(name[a.contractorId] ?? a.contractorId)}</span></div>
      ${a.assignedBy ? `<p class="muted">ASSIGNED BY: ${esc(a.assignedBy)} · ${fmtTime(a.assignedAt)}</p>` : ''}
      ${refsHtml(a.snapshot)}
      <p><b>DELIVERABLE:</b> ${esc(a.snapshot.deliverable)}</p>
      <p><b>CHECK:</b></p><ul class="check">${a.snapshot.verification.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
      ${a.snapshot.fallback ? `<p><b>OR ACCEPT INSTEAD:</b> ${esc(a.snapshot.fallback)}</p>` : ''}
      <p><b>REWARD ON APPROVAL:</b> ${esc(formatReward(s.economy, a.reward))}</p>
      ${a.snapshot.ask?.length ? `<p><b>ASK THEM:</b></p><ul>${a.snapshot.ask.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${a.lastNote ? `<p class="caution">LAST NOTE: ${esc(a.lastNote)}</p>` : ''}
      ${completer(a)}
      <input data-note="${esc(a.id)}" placeholder="NOTE (OPTIONAL)">
      <div>
        <button class="primary" data-action="review" data-decision="approve" data-id="${esc(a.id)}">✓ APPROVE</button>
        <button class="warn" data-action="review" data-decision="fail" data-id="${esc(a.id)}">✕ FAILED</button>
        <button class="danger" data-action="review" data-decision="cancel" data-id="${esc(a.id)}">CANCEL</button>
      </div></div>`).join('') || `<p class="muted">NO ACTIVE ASSIGNMENTS AWAITING REVIEW${only ? ' FOR THIS CONTRACTOR' : ''}.</p>`}`;
}

async function ledger(view, s) {
  const [entries, cs] = await Promise.all([store.all('ledger'), store.all('contractors')]);
  const name = Object.fromEntries(cs.map((c) => [c.id, c.callsign]));
  const owed = entries.filter((e) => e.physical && !e.paidAt && !e.reversed);
  const promised = totalsPromised(entries);
  const recent = [...entries].sort((a, b) => (b.earnedAt > a.earnedAt ? 1 : -1)).slice(0, 50);
  view.innerHTML = `
    <h1>&gt; REWARD LEDGER${q('ledger')}</h1>
    <div class="panel"><h2>TOTALS THIS EVENT${q('totals')}</h2>
      <ul>${s.economy.currencies.filter((c) => c.enabled || promised[c.id]).map((c) => {
        const lim = s.economy.budget?.[c.id];
        return `<li>${esc(c.name)}: ${promised[c.id] ?? 0} given${lim != null ? ` of ${lim} budget` : ''}${c.physical ? '' : ' (recorded only)'}</li>`;
      }).join('')}</ul></div>
    <div class="panel"><h2>OWED — HAND OVER AND MARK PAID (${owed.length})${q('owed')}</h2>
      <div class="table-wrap"><table><tr><th>CONTRACTOR</th><th>REWARD</th><th>FOR</th><th></th></tr>
      ${owed.map((e) => `<tr><td>${esc(name[e.contractorId] ?? e.contractorId)}</td><td><b>${e.amount} ${esc(currencyName(s.economy, e.currencyId))}</b></td><td>${esc(e.assignmentId)}</td>
        <td><button class="primary" data-action="paid" data-id="${esc(e.id)}">MARK PAID</button></td></tr>`).join('') || '<tr><td colspan="4" class="muted">NOTHING OWED.</td></tr>'}
      </table></div></div>
    ${!can('corrections') ? '' : `<details class="panel"><summary><b>RECENT ENTRIES / CORRECTIONS</b>${q('corrections')}</summary>
      <div class="table-wrap"><table><tr><th>WHEN</th><th>CONTRACTOR</th><th>REWARD</th><th>STATE</th><th></th></tr>
      ${recent.map((e) => `<tr><td>${fmtTime(e.earnedAt)}</td><td>${esc(name[e.contractorId] ?? e.contractorId)}</td><td>${e.amount} ${esc(currencyName(s.economy, e.currencyId))}</td>
        <td>${e.reversed ? `REVERSED: ${esc(e.reversedReason)}` : e.physical ? (e.paidAt ? `PAID ${fmtTime(e.paidAt)}` : 'OWED') : 'RECORDED'}</td>
        <td>${e.reversed ? '' : `<button class="warn" data-action="reverse" data-id="${esc(e.id)}">REVERSE</button>`}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">NO ENTRIES.</td></tr>'}
      </table></div></details>`}`;
}

// ---------------- field map ----------------
let mapZoom = 1;
let placingWaypoint = false;
let mapScroll = null; // keeps the view in place when the page redraws
const MAX_WAYPOINTS = 5;
const waypoints = () => { try { return JSON.parse(prefs.get('waypoints', '[]')); } catch { return []; } };
const saveWaypoints = (list) => prefs.set('waypoints', JSON.stringify(list.slice(0, MAX_WAYPOINTS)));

async function fieldMap(view) {
  const saved = await loadMap().catch(() => null);
  const wps = waypoints();
  const isBallahack = saved?.source === 'Ballahack Airsoft website';
  const ref = (w) => (isBallahack ? gridRef(w.x, w.y) : null);
  view.innerHTML = `
    <h1>&gt; FIELD MAP${q('map')}</h1>
    ${saved ? `<div class="panel map-panel">
        <div class="row map-tools">
          <button data-action="map-zoom" data-id="-1" aria-label="Zoom out">−</button>
          <button data-action="map-zoom" data-id="0">FIT</button>
          <button data-action="map-zoom" data-id="1" aria-label="Zoom in">+</button>
          <span class="muted" id="map-zoom-label">ZOOM ${Math.round(mapZoom * 100)}%</span>
        </div>
        ${placingWaypoint ? `<p class="caution"><b>TAP THE MAP TO PLACE WAYPOINT ${wps.length + 1}.</b> <button data-action="wp-cancel">CANCEL</button></p>` : ''}
        <div class="map-wrap ${placingWaypoint ? 'placing' : ''}" id="map-wrap">
          <div class="map-stage" id="map-stage" style="width:${mapZoom * 100}%">
            <canvas id="map-canvas"></canvas>
            ${wps.map((w, i) => `<div class="wp" style="left:${w.x * 100}%;top:${w.y * 100}%"><span>${i + 1}</span></div>`).join('')}
          </div>
        </div>
        <p class="muted"><span class="real-only">MAP: BALLAHACK AIRSOFT (${esc(saved.source)}). </span>Saved on this tablet ${fmtTime(saved.savedAt)}.${isBallahack ? ' Grid squares are A–J across, 1–16 down.' : ''}</p>
      </div>
      <div class="panel"><h2>WAYPOINTS (${wps.length}/${MAX_WAYPOINTS})${q('waypoints')}</h2>
        ${wps.length ? `<ul>${wps.map((w, i) => `<li><b>WAYPOINT ${i + 1}</b>${w.name ? ` · ${esc(w.name)}` : ''}${ref(w) ? ` · GRID ${ref(w)}` : ''}
          <button data-action="wp-rename" data-id="${i}">RENAME</button><button class="warn" data-action="wp-remove" data-id="${i}">REMOVE</button></li>`).join('')}</ul>`
          : '<p class="muted">NO WAYPOINTS. Add up to five: dead drops, rally points, hazards.</p>'}
        ${wps.length < MAX_WAYPOINTS && !placingWaypoint ? '<button class="primary" data-action="wp-add">+ ADD WAYPOINT</button>' : ''}
      </div>` : `<div class="panel">
        <p>NO MAP STORED ON THIS TABLET YET.</p>
        <p class="muted">Connect to Wi-Fi, then press GET MAP. It downloads <span class="real-only">Ballahack Airsoft's </span>field map <span class="real-only">from their website </span>once and keeps it for offline use.</p>
      </div>`}
    <div class="panel"><h2>MAP FILE</h2>
      <button class="primary" data-action="map-download">⬇ ${saved ? 'RE-DOWNLOAD' : 'GET'} MAP<span class="real-only"> FROM BALLAHACK</span> (NEEDS WI-FI)</button>
      <label>OR LOAD A MAP PICTURE FROM THIS TABLET (FOR EXAMPLE THE EVENT MAP GIVEN TO PLAYERS)</label>
      <input type="file" accept="image/*" data-input="mapfile">
      ${saved ? '<button class="warn" data-action="map-remove">REMOVE MAP FROM THIS TABLET</button>' : ''}
      <p class="muted"><span class="real-only">Source: ${esc(BALLAHACK_MAP_PAGE)}. </span>The map and waypoints are stored only on this tablet and are not part of backups.</p>
    </div>`;
  if (saved) {
    await drawThemedMap($('#map-canvas'), saved.blob, saved.savedAt);
    const wrap = $('#map-wrap');
    if (mapScroll) { wrap.scrollLeft = mapScroll.l; wrap.scrollTop = mapScroll.t; }
    enableMapDrag(wrap);
  }
}

// Drag with a mouse or finger to move around a zoomed map. A tap (no drag)
// while placing a waypoint drops it there.
function enableMapDrag(wrap) {
  let start = null;
  wrap.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY, l: wrap.scrollLeft, t: wrap.scrollTop }; wrap.setPointerCapture(e.pointerId); });
  wrap.addEventListener('pointermove', (e) => {
    if (!start) return;
    wrap.scrollLeft = start.l - (e.clientX - start.x);
    wrap.scrollTop = start.t - (e.clientY - start.y);
  });
  wrap.addEventListener('pointerup', (e) => {
    const tap = start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8;
    start = null;
    mapScroll = { l: wrap.scrollLeft, t: wrap.scrollTop };
    if (!tap || !placingWaypoint) return;
    const r = $('#map-stage').getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    const list = waypoints();
    list.push({ x: Math.round(x * 10000) / 10000, y: Math.round(y * 10000) / 10000, name: '' });
    saveWaypoints(list);
    placingWaypoint = false;
    toast(`WAYPOINT ${list.length} PLACED.`);
    render();
  });
  wrap.addEventListener('pointercancel', () => { start = null; });
}

// ---------------- war plan ----------------
const PLAN_SECTIONS = [
  ['plan-win', 'WINNING AND SURVIVING', ['condition', 'ending', 'deadline', 'headcount', 'groups']],
  ['plan-assets', 'VICTORY ITEMS AND SUPPLIES', ['victory', 'supplies']],
  ['plan-caps', 'CAPS AND CURRENCY', ['caps', 'levyEasy', 'levyStandard', 'levyHard']],
  ['plan-kinds', 'GAMEPLAY ITEMS', ['itemKinds']],
  ['plan-factions', 'RIVALS AND ALLIES', ['rivals', 'allies']],
  ['plan-intel', 'INTEL TARGETS', ['people', 'places', 'items', 'concepts']],
];
// One row of a War Plan table.
function planRow(key, columns, n, row = {}, example = '') {
  return `<div class="plan-row" data-row="${key}">${columns.map((c) => {
    const [type, label, options] = COLUMNS[c];
    const name = `row:${key}:${n}:${c}`;
    const v = row[c] ?? ROW_DEFAULTS[c] ?? '';
    const input = type === 'select'
      ? `<select name="${name}">${Object.entries(options).map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`
      : `<input name="${name}" ${type === 'num' ? 'type="number" min="1" max="9999"' : `maxlength="60" placeholder="${esc(example)}" autocomplete="off"`} value="${esc(v)}">`;
    return `<label class="${c === 'name' ? 'wide' : ''}">${label}${input}</label>`;
  }).join('')}<button type="button" class="warn" data-action="plan-del-row" aria-label="Remove this row">✕</button></div>`;
}
async function warplan(view, s) {
  const plan = cleanPlan(s.warPlan);
  const progress = planProgress(plan, await store.all('assignments'));
  const state = await store.goalState();
  const opts = await store.generatorOptions();
  const left = countCores(opts);
  const field = (key) => {
    const [, kind, label, hint, example, columns] = PLAN_FIELDS.find((f) => f[0] === key);
    if (kind === 'rows') {
      return `<h3>${label}</h3><p class="muted">${esc(hint)}</p>
        <div data-rows="${key}">${[...plan[key], {}].map((row, n) => planRow(key, columns, n, row, example)).join('')}</div>
        <button type="button" data-action="plan-add-row" data-id="${key}">+ ADD ROW</button>`;
    }
    if (kind === 'num') return `<label for="plan-${key}">${label}</label><p class="muted">${esc(hint)}</p><input class="num" type="number" min="1" max="999" id="plan-${key}" name="${key}" value="${plan[key]}">`;
    return `<label for="plan-${key}">${label}</label><p class="muted">${esc(hint)}</p>
      <textarea id="plan-${key}" name="${key}" rows="${kind === 'text' ? 2 : 4}" placeholder="${esc(example)}">${esc(planText(plan, key, kind))}</textarea>`;
  };
  view.innerHTML = `
    <h1>&gt; WAR PLAN${q('warplan')}</h1>
    ${classifiedTabs('warplan')}
    <div class="panel"><h2>OBJECTIVES${q('objectives')}</h2>
      ${plan.condition ? `<p><b>OBJECTIVE:</b> ${esc(plan.condition)}</p>` : ''}${plan.deadline ? `<p><b>DEADLINE:</b> ${esc(plan.deadline)}</p>` : ''}
      ${progress.map((g) => `<div class="goal"><div><b>${esc(g.name)}</b> <span class="muted">${g.list === 'victory' ? 'VICTORY ITEM' : 'SUPPLY'}</span> ${g.scarcity ? `<span class="tag">${SCARCITY[g.scarcity].label}</span>` : ''}${g.priority ? `<span class="tag">${g.priority.toUpperCase()} PRIORITY</span>` : ''} · ${g.have} OF ${g.need}${g.have >= g.need ? ' ✓ SECURED' : ''}${state[`${g.list}|${g.name.toLowerCase()}`]?.onOrder ? ` · ${state[`${g.list}|${g.name.toLowerCase()}`].onOrder} ON THE BOARD OR OUT` : ''}</div>
        <progress max="${g.need}" value="${Math.min(g.have, g.need)}"></progress>
        ${g.have >= g.need ? '' : `<button data-action="goal-mission" data-id="${esc(`${g.list}|${g.name}`)}">⚙ MAKE A MISSION</button>`}</div>`).join('')
        || '<p class="muted">NO OBJECTIVES YET. Fill in the questionnaire below and press SAVE WAR PLAN.</p>'}
      <p class="muted">CORE MISSIONS AVAILABLE: ${left.left} UNUSED OF ${left.total}.</p>
    </div>
    <form data-form="warplan">
      <div class="panel"><label for="plan-focus">MISSION FOCUS${q('focus')}</label><p class="muted">Which kind of mission the generator should favor.</p>
        <select id="plan-focus" name="focus">${Object.entries(FOCUS).map(([k, v]) => `<option value="${k}" ${k === plan.focus ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      ${PLAN_SECTIONS.map(([key, title, fields], i) => fold(key, i === 1, `${title}${q(key)}`, fields.map(field).join(''))).join('')}
      <button class="primary" type="submit">✓ SAVE WAR PLAN</button>
    </form>
    <div class="panel"><h2>EXAMPLE MISSIONS${q('examples')}</h2>
      <p class="muted">What the generator makes from the questionnaire <b>as it reads right now</b>, saved or not, plus the Codex. Nothing is posted unless you press PUBLISH THIS EXAMPLE.</p>
      <label for="example-cat">KIND OF MISSION</label>
      <select id="example-cat" data-input="example-cat"><option value="">ANY</option>${CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
      <button class="primary" data-action="example">↻ REFRESH EXAMPLE</button>
      <div id="example"></div></div>
    ${fold('plan-file', false, `SHARE THE WAR PLAN${q('planfile')}`, `
      <p class="muted">The War Plan only: never the Codex, records or codes. For Enclave personnel only.</p>
      <button class="primary" data-action="plan-file-save">⬇ SAVE WAR PLAN FILE</button>
      <label>LOAD A WAR PLAN FILE FROM ANOTHER TERMINAL</label>
      <input type="file" accept=".json,application/json" data-input="plan-file">
      <div id="plan-file-preview"></div>`)}`;
  exampleSeen = new Set();
  await showExample();
}

// Examples don't repeat until every possible core mission has been shown.
let exampleSeen = new Set();
let example = null; // the example mission on screen
async function showExample() {
  example = null;
  const form = $('form[data-form="warplan"]');
  const box = $('#example');
  if (!form || !box) return;
  const s = await store.settings();
  const category = $('#example-cat').value || undefined;
  const opts = { ...planOptions(planFromForm(Object.fromEntries(new FormData(form))), POOLS, await listEntries(), await store.goalState(), { directives: agendaInMissions() }), category };
  const builtIn = countCores({ ...planOptions({}, POOLS, []), category }).total;
  let { total, left } = countCores({ ...opts, used: exampleSeen });
  if (!left) { exampleSeen = new Set(); left = total; }
  const r = generateMission({ ...opts, used: exampleSeen });
  if (r.error) { box.innerHTML = `<p class="caution">${esc(opts.category === 'Capture Wanted Items' ? 'NOTHING TO CAPTURE YET. FILL IN VICTORY ITEMS, SUPPLIES OR RIVALS ABOVE.' : r.error)}</p>`; return; }
  exampleSeen.add(coreKeyOf(r.mission));
  Object.assign(r.mission, parseAccess(suggestedMinRank(s.economy, r.mission.difficulty)));
  example = r.mission;
  const used = (await store.usedCores()).has(coreKeyOf(example));
  const added = total - builtIn;
  box.innerHTML = `<p>EXAMPLE ${total - left + 1} OF ${total} CORE MISSIONS <span class="muted">(${builtIn} BUILT IN${added > 0 ? ` + ${added} FROM THE CODEX AND THIS QUESTIONNAIRE` : added < 0 ? `, ${-added} FEWER WITH THIS QUESTIONNAIRE` : ''})</span></p>
    ${missionCard(example, s.economy, `
      <label>WHO CAN DO IT</label><select data-input="example-access">${accessOptions(s.economy, example, { bounty: canBeBounty(example) })}</select>
      ${used ? '<p class="caution">THIS CORE MISSION WAS ALREADY MADE THIS EVENT. PUBLISHING IT REPEATS IT.</p>' : ''}
      <button class="primary" data-action="publish-example">✓ PUBLISH THIS EXAMPLE</button>`)}`;
  await drawRefs(box);
}

// ---------------- private annex ----------------
// The [CLASSIFIED] tab. In BASIC it asks for the DIRECTOR code (or is hidden, if the
// developer chose so); it never opens plainly there. Published orders are ordinary
// missions; their real purpose is kept only in the records shown here.
const annexOpen = () => cleared() && pageOf('classified') === 'shown';
const classifiedCode = () => { try { return JSON.parse(prefs.get('ccode', 'null')); } catch { return null; } };
const DENIALS = [
  'CLEARANCE INSUFFICIENT. THIS INCIDENT HAS BEEN NOTED.',
  'YOU ARE NOT AUTHORIZED TO KNOW THAT YOU ARE NOT AUTHORIZED.',
  'REMAIN WHERE YOU ARE. A LOYALTY OFFICER IS NOT ON THE WAY.',
  'CURIOSITY IS A REPORTABLE SYMPTOM.',
  'THIS PAGE DOES NOT EXIST. NEITHER DID THE LAST PERSON WHO ASKED.',
  'THE ENCLAVE THANKS YOU FOR YOUR INTEREST. STOP.',
  'FILE SEALED BY ORDER OF THE PRESIDENT OF THE UNITED STATES.',
  'ACCESS ATTEMPT LOGGED UNDER: "WILL BE A PROBLEM LATER."',
  'YOUR GOVERNMENT KNOWS WHAT IS BEST FOR YOU.',
];
let denial = -1;
// Two sections, so typing in the War Plan is never lost when the agenda redraws.
// Shown only when this mode sees both (DIRECTOR and Developer, by default).
const classifiedTabs = (on) => (cleared() && pageOf('classified') === 'shown' && canPlan()
  ? `<div>${[['agenda', 'AGENDA'], ['warplan', 'WAR PLAN']].map(([id, label]) => `<a class="btn${on === id ? ' on' : ''}" href="#/classified/${id}">${label}</a>`).join('')}</div>` : '');
async function classifiedScreen(view, s, arg) {
  if (cleared()) {
    const agenda = pageOf('classified') === 'shown';
    if ((arg === 'warplan' || !agenda) && canPlan()) return warplan(view, s);
    if (agenda) return annexScreen(view, s);
    return home(view, s);
  }
  return lockedScreen(view);
}
// #/warplan: the War Plan on its own tab (BASIC, when the developer shows it there).
function warplanScreen(view, s, arg) {
  if (cleared() && pageOf('classified') === 'shown') return classifiedScreen(view, s, 'warplan');
  return canPlan() ? warplan(view, s) : lockedScreen(view);
}
// Any page marked [CLASSIFIED] for this mode: the DIRECTOR code opens it.
function lockedScreen(view) {
  denial = (denial + 1 + Math.floor(Math.random() * (DENIALS.length - 1))) % DENIALS.length; // never the same twice in a row
  const rec = classifiedCode();
  view.innerHTML = `<div class="panel denied"><h1>[CLASSIFIED]</h1>
      <div class="bars" aria-hidden="true">${[62, 80, 45, 71].map((n) => `<i style="width:${n}%"></i>`).join('')}</div>
      <p class="caution"><b>${DENIALS[denial]}</b></p>
      ${directorOpen() ? '<button class="primary" data-action="classified-enter">ENTER DIRECTOR MODE</button>' : rec ? '<button data-action="classified-enter">ENTER CODE</button>' : '<p class="muted">NO DIRECTOR CODE IS SET ON THIS TABLET.</p><button class="primary" data-action="classified-set">SET THE DIRECTOR CODE</button>'}</div>`;
  play('deny');
}
async function setClassifiedCode() {
  const code = await ask('SET DIRECTOR CODE', 'Choose 4 to 8 digits, different from the developer PIN. If it is lost, only Developer Mode can set a new one.', { secret: true });
  if (code == null) return;
  if (!/^\d{4,8}$/.test(code)) { toast('CODE MUST BE 4 TO 8 DIGITS.', true); return; }
  const d = codeRecord();
  if (d && await checkPin(code, d)) { toast('THAT IS THE DEVELOPER PIN. CHOOSE ANOTHER.', true); return; }
  if (await ask('CONFIRM DIRECTOR CODE', 'Enter the same code again.', { secret: true }) !== code) { toast('CODES DID NOT MATCH. NOTHING CHANGED.', true); return; }
  await saveDirectorCode(code);
  if (director || dev()) { toast('DIRECTOR CODE SAVED.'); await render(); } else await toDirector('DIRECTOR CODE SAVED.');
}
async function saveDirectorCode(code) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  prefs.set('ccode', JSON.stringify({ salt, hash: await sha(code, salt) }));
}
async function classifiedAction(action) {
  if (action === 'classified-enter') {
    if (directorOpen()) { await toDirector('WELCOME, DIRECTOR.'); return; }
    const code = await ask('[CLASSIFIED]', 'ENTER DIRECTOR CODE.', { secret: true });
    if (code == null) return;
    const rec = classifiedCode();
    if (rec && await sha(code, rec.salt) === rec.hash) await toDirector('CLEARANCE ACCEPTED. WELCOME, DIRECTOR.');
    else { toast('ACCESS DENIED.', true); await render(); }
  } else if (action === 'classified-set') {
    // Changed in DIRECTOR or Developer mode; set by anyone only while none exists (a new tablet).
    if (cleared() || !classifiedCode()) await setClassifiedCode();
  }
}

const annexBasis = (i) => (i.basis === 'total' ? `${i.each} IN TOTAL` : `${i.each} ${BASIS[i.basis]} × ${i.units}`) + (i.spare ? ` + ${i.spare} SPARE` : '');
function annexItemForm(i = {}) {
  const opt = (map, cur) => Object.entries(map).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${v}</option>`).join('');
  const num = (name, label, value, min = 0) => `<div><label>${label}</label><input type="number" name="${name}" min="${min}" max="9999" value="${value ?? ''}"></div>`;
  return `<input type="hidden" name="id" value="${esc(i.id)}">
    <label>ITEM (SINGULAR OR PLURAL, AS CONTRACTORS SHOULD READ IT)</label><input name="name" list="annex-names" maxlength="60" value="${esc(i.name)}" required autocomplete="off">
    <div class="grid">${num('each', 'HOW MANY ARE NEEDED', i.each ?? 1, 1)}
      <div><label>COUNTED AS</label><select name="basis">${opt(BASIS, i.basis)}</select></div>
      ${num('units', 'HOW MANY PEOPLE OR GROUPS', i.units ?? 1, 1)}
      ${num('spare', 'SPARES', i.spare ?? 0)}
      ${num('exists', 'HOW MANY EXIST IN THE GAME (BLANK = UNKNOWN)', i.exists, 1)}
      <div><label>EXTRAS (ANY BEYOND WHAT WE KEEP)</label><select name="extras">${opt(EXTRAS, i.extras)}</select></div></div>`;
}

async function annexScreen(view, s) {
  const [data, ms, as, entries] = await Promise.all([annex.load(store.env), store.all('missions'), store.all('assignments'), listEntries()]);
  const plan = cleanPlan(s.warPlan);
  const names = [...new Set([...plan.victory, ...plan.supplies].map((g) => g.name).concat(plan.items, entries.filter((e) => e.category === 'ITEMS & TECHNOLOGY').map((e) => e.name)))];
  const byId = Object.fromEntries(ms.map((m) => [m.id, m]));
  const itemName = (id) => data.items.find((i) => i.id === id)?.name ?? 'REMOVED ITEM';
  const state = (m) => {
    const mine = as.filter((a) => a.missionId === m?.id);
    if (!m) return 'GONE';
    const done = mine.filter((a) => a.status === 'approved').length;
    if (mine.some((a) => a.status === 'assigned')) return 'OUT WITH A CONTRACTOR';
    return done ? `DELIVERED${done > 1 ? ` × ${done}` : ''}` : statusLabel(m.status);
  };
  const live = ms.filter((m) => (m.status === 'available' || as.some((a) => a.missionId === m.id && a.status === 'assigned')) && !data.orders.some((o) => o.missionId === m.id));
  view.innerHTML = `
    <h1>&gt; [CLASSIFIED]: DIRECTOR'S AGENDA${q('agenda')}</h1>
    ${classifiedTabs('agenda')}
    <p class="caution">CENTER FOR DISEASE CONTROL // EYES ONLY. Shown only in DIRECTOR and Developer mode.</p>
    <div class="panel"><h2>ITEM QUOTAS${q('quotas')}</h2>
      ${data.items.map((i) => {
        const st = itemStatus(i, data, ms, as);
        const extraNote = { hide: `${st.hidden} HIDDEN${st.toHide ? ` · <span class="caution">${st.toHide} STILL TO HIDE</span>` : ''}`, hold: 'YOURS TO HOLD', trade: 'TO TRADE AWAY' }[i.extras];
        return `<div class="card"><div class="head"><b>${esc(i.name)}</b><span class="muted">${annexBasis(i)} = KEEP ${st.target}</span></div>
          <progress max="${st.target}" value="${st.kept}"></progress>
          <p>KEPT <b>${st.kept}</b> OF ${st.target}${st.kept >= st.target ? ' ✓ SECURED' : ''} · EXTRAS <b>${st.extra}</b> (${extraNote}) · ON ORDER ${st.onOrder}${st.inPlay == null ? '' : ` · STILL LOOSE IN THE WASTELAND <b>${st.inPlay}</b>`}</p>
          <button class="primary" data-action="annex-order" data-id="${esc(i.id)}">⚙ ISSUE AN ORDER</button>
          <button data-action="annex-cache" data-id="${esc(i.id)}">LOG A HIDING PLACE</button>
          <button data-action="annex-hand" data-id="${esc(i.id)}|1" title="Came in without an order">+1 BY HAND</button>
          <button data-action="annex-hand" data-id="${esc(i.id)}|-1">−1</button>
          <button data-action="annex-edit" data-id="${esc(i.id)}">EDIT</button>
          <button class="warn" data-action="annex-remove" data-id="${esc(i.id)}">REMOVE…</button></div>`;
      }).join('') || '<p class="muted">NO ITEMS YET. ADD ONE BELOW.</p>'}
      <p class="muted">Approved orders are counted automatically. Use +1 / −1 for anything that came in another way or was lost.</p></div>
    ${fold('annex-add', !data.items.length, `ADD AN ITEM${q('additem')}`, `<form data-form="annex-item">${annexItemForm()}<button class="primary" type="submit">✓ ADD ITEM</button></form>`)}
    <datalist id="annex-names">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
    ${fold('annex-orders', true, `ORDERS AND THEIR REAL PURPOSE (${data.orders.length})${q('orders')}`, data.orders.slice().reverse().map((o) => {
      const m = byId[o.missionId];
      return `<div class="card"><div class="head"><b>${esc(m?.title ?? 'MISSION NO LONGER ON FILE')}</b><span>${esc(o.missionId)} · ${esc(state(m))}</span></div>
        ${m ? `<p class="muted">CONTRACTORS ARE TOLD: ${esc(m.objective)}</p>` : ''}
        <p class="caution"><b>${{ secure: `SECURE ${o.count} × ${esc(itemName(o.itemId))}`, deny: `REMOVE ${o.count} × ${esc(itemName(o.itemId))} FROM PLAY`, note: 'REAL PURPOSE' }[o.kind]}:</b> ${esc(o.purpose)}</p>
        <button data-action="annex-forget" data-id="${esc(o.missionId)}">FORGET REAL PURPOSE…</button></div>`;
    }).join('') || '<p class="muted">NO ORDERS YET.</p>')}
    ${fold('annex-note', false, `GIVE ANY MISSION A REAL PURPOSE${q('purpose')}`, live.length ? `<form data-form="annex-note">
      <label>MISSION</label><select name="missionId">${live.map((m) => `<option value="${esc(m.id)}">${esc(m.id)} · ${esc(m.title)}</option>`).join('')}</select>
      <label>REAL PURPOSE (ONLY YOU SEE THIS)</label><textarea name="purpose" maxlength="300" required></textarea>
      <button class="primary" type="submit">✓ SAVE</button></form>` : '<p class="muted">NO OTHER MISSIONS ON THE BOARD OR OUT WITH CONTRACTORS.</p>')}
    ${fold('annex-caches', true, `HIDING PLACES (${data.caches.filter((c) => !c.recovered).length})${q('caches')}`, data.caches.slice().reverse().map((c) => `<p>${c.recovered ? '✓ RECOVERED: ' : ''}<b>${c.count} × ${esc(itemName(c.itemId))}</b> · ${esc(c.where)} <span class="muted">${fmtTime(c.at)}</span>
      ${c.recovered ? '' : `<button data-action="annex-recovered" data-id="${esc(c.id)}">RECOVERED</button>`}<button class="warn" data-action="annex-dropcache" data-id="${esc(c.id)}">REMOVE…</button></p>`).join('') || '<p class="muted">NOTHING HIDDEN YET.</p>')}
    ${fold('annex-directives', false, `CODEX DIRECTIVES (${entries.filter((e) => e.directive).length})`, `<p class="muted">Missions and chains go after these first. Set one with EDIT on a Codex entry.</p>${entries.filter((e) => e.directive).map((e) => `<p><b>${esc(e.directive)}</b> → ${esc(e.name)} <span class="muted">${esc(e.category)}</span> <button data-action="annex-codexedit" data-id="${esc(e.id)}">EDIT</button></p>`).join('') || '<p class="muted">NO DIRECTIVES YET.</p>'}`)}
    ${fold('annex-codex', false, `CLASSIFIED CODEX FIELDS (${entries.filter((e) => e.classified?.length).length})${q('classfields')}`, entries.filter((e) => e.classified?.length).map((e) => `<div class="card no-immerse"><b>${esc(e.name)}</b>
      ${e.classified.map((k) => `<p><span class="muted">${CLASSIFIABLE[k]}:</span> ${k === 'pic' ? '(picture hidden)' : esc(e[k]) || '(blank)'}</p>`).join('')}
      <button data-action="annex-codexedit" data-id="${esc(e.id)}">EDIT</button></div>`).join('') || '<p class="muted">NONE. Edit a Codex entry and tick the fields to classify.</p>')}
    ${fold('annex-code', false, `CODE${q('ccode')}`, '<button data-action="classified-set">CHANGE THE DIRECTOR CODE</button>')}`;
}

async function annexEdit(change) {
  const data = await annex.load(store.env);
  await change(data);
  await annex.save(store.env, data);
  return render();
}

async function annexSubmit(kind, fd) {
  if (kind === 'annex-item') {
    return annexEdit((d) => {
      if (d.items.some((i) => i.name.toLowerCase() === fd.name.trim().toLowerCase())) throw new Error('THAT ITEM IS ALREADY LISTED.');
      d.items.push(cleanItem({ ...fd, id: '' }));
    });
  }
  if (kind === 'annex-note') return annexEdit((d) => { d.orders.push({ missionId: fd.missionId, kind: 'note', purpose: fd.purpose, at: new Date().toISOString() }); });
  return undefined;
}

async function annexAction(action, id, s) {
  const find = (d, key = id) => {
    const i = d.items.find((x) => x.id === key);
    if (!i) throw new Error('ITEM NOT FOUND.');
    return i;
  };
  switch (action) {
    case 'annex-hand': { const [item, n] = id.split('|'); return annexEdit((d) => { find(d, item).byHand += Number(n); }); }
    case 'annex-remove':
      if (!(await confirmBox('REMOVE ITEM?', '<p>The quota and its hand counts are erased. Orders, missions and hiding places stay listed.</p>', 'REMOVE ITEM'))) return undefined;
      return annexEdit((d) => { d.items = d.items.filter((i) => i.id !== id); });
    case 'annex-forget':
      if (!(await confirmBox('FORGET REAL PURPOSE?', '<p>The mission stays exactly as it is and becomes an ordinary one. If it was for a quota, it no longer counts toward it.</p>', 'FORGET'))) return undefined;
      return annexEdit((d) => { d.orders = d.orders.filter((o) => o.missionId !== id); });
    case 'annex-recovered': return annexEdit((d) => { d.caches.find((c) => c.id === id).recovered = true; });
    case 'annex-dropcache':
      if (!(await confirmBox('REMOVE HIDING PLACE?', '<p class="caution">The note of where it is hidden is erased.</p>', 'REMOVE'))) return undefined;
      return annexEdit((d) => { d.caches = d.caches.filter((c) => c.id !== id); });
    case 'annex-edit': {
      const item = find(await annex.load(store.env));
      return annexModal(`<h2>EDIT ITEM</h2><form data-modal-form>${annexItemForm(item)}<button class="primary" type="submit">✓ SAVE</button><button type="button" data-close>CANCEL</button></form>`,
        (fd) => annexEdit((d) => { const k = d.items.findIndex((i) => i.id === id); d.items[k] = cleanItem({ ...d.items[k], ...fd }); }));
    }
    case 'annex-cache': {
      const item = find(await annex.load(store.env));
      const wps = waypoints().map((w, i) => `WAYPOINT ${i + 1}${w.name ? ` (${w.name})` : ''}`);
      return annexModal(`<h2>LOG A HIDING PLACE</h2><p>${esc(item.name)}</p><form data-modal-form>
        <label>HOW MANY</label><input type="number" name="count" min="1" max="999" value="1" required>
        <label>WHERE</label><input name="where" list="annex-where" maxlength="120" required autocomplete="off" placeholder="e.g. grid F7, under the blue barrel">
        <datalist id="annex-where">${wps.map((w) => `<option value="${esc(w)}">`).join('')}</datalist>
        <p class="muted">Kept here only, so everything can be found and returned after the game.</p>
        <button class="primary" type="submit">✓ SAVE</button><button type="button" data-close>CANCEL</button></form>`,
      (fd) => annexEdit((d) => { d.caches.push({ id: newId(), itemId: id, count: fd.count, where: fd.where, at: new Date().toISOString() }); }));
    }
    case 'annex-codexedit': { const e = await getEntry(id); if (e) editCodexEntry(e); return undefined; }
    case 'annex-order': return annexOrder(id, s);
    default: return undefined;
  }
}

function annexModal(html, onSave) {
  const m = openModal(html, 'wide');
  let busy = false;
  m.addEventListener('submit', async (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    const fd = Object.fromEntries(new FormData(ev.target));
    if (busy) return; // stops double-taps
    busy = true;
    await guard(async () => { if (!annexOpen()) return; await onSave(fd); closeModal(); });
    busy = false;
  });
  m.addEventListener('click', (ev) => { if (ev.target.closest('[data-close]')) closeModal(); });
  return m;
}

// Writes an ordinary-looking mission for an exact number of one item.
async function annexOrder(itemId, s) {
  const data = await annex.load(store.env);
  const item = data.items.find((i) => i.id === itemId);
  if (!item) return;
  const st = itemStatus(item, data, await store.all('missions'), await store.all('assignments'));
  const opts = await store.generatorOptions();
  const extras = { hide: 'Extras are hidden where nobody else will find them.', hold: 'Extras stay with the director.', trade: 'Extras are traded away for favors.' }[item.extras];
  const goals = cleanPlan(s.warPlan);
  const goalList = ['victory', 'supplies'].find((l) => goals[l].some((g) => g.name.toLowerCase() === item.name.toLowerCase()));
  const goal = goalList && goals[goalList].find((g) => g.name.toLowerCase() === item.name.toLowerCase());
  const want = { secure: st.wantSecure, deny: st.wantDeny ?? 1 };
  const start = want.secure ? 'secure' : 'deny';
  let mission = null;
  const m = annexModal(`<h2>ISSUE AN ORDER: ${esc(item.name)}</h2><form data-modal-form>
      <div class="grid"><div><label>REAL PURPOSE</label><select name="kind">
          <option value="secure" ${start === 'secure' ? 'selected' : ''}>SECURE OUR SHARE (${want.secure} STILL NEEDED)</option>
          <option value="deny" ${start === 'deny' ? 'selected' : ''}>TAKE EXTRAS OUT OF PLAY${st.wantDeny == null ? '' : ` (${st.wantDeny} LEFT)`}</option></select></div>
        <div><label>HOW MANY</label><input type="number" name="count" min="1" max="999" required value="${Math.max(1, want[start])}"></div>
        <div><label>COVER STORY</label><select name="cover"><option value="stockpile">STOCKPILE ORDER</option><option value="recovery">VITAL RECOVERY</option>${opts.pools.rival.length ? '<option value="capture">ASSET CAPTURE FROM A RIVAL</option>' : ''}</select></div>
        <div><label>DIFFICULTY (SETS THE REWARD)</label><select name="difficulty">${DIFFICULTIES.map((d) => `<option value="${d}" ${d === 'standard' ? 'selected' : ''}>${d.toUpperCase()}</option>`).join('')}</select></div></div>
      <label>NOTE TO YOURSELF (OPTIONAL)</label><input name="note" maxlength="200" autocomplete="off">
      ${goalList ? '<label><input type="checkbox" name="pub"> ALSO COUNT IT ON THE WAR PLAN</label>' : ''}
      <label>WHO CAN DO IT</label><select name="access">${accessOptions(s.economy, { access: 'open', minRank: 0 })}</select>
      <p class="caution" data-warn hidden></p>
      <p><b>WHAT CONTRACTORS WILL SEE:</b></p><div data-preview></div>
      <button class="primary" type="submit">✓ PUBLISH TO BOARD</button><button type="button" data-again>↻ REWORD</button><button type="button" data-close>CANCEL</button>
    </form>`, async (fd) => {
    const count = Number(fd.count);
    const posted = await store.createMission({ ...mission, ...parseAccess(fd.access) });
    await annexEdit((d) => { d.orders.push({ missionId: posted.id, itemId, count, kind: fd.kind, purpose: `${fd.kind === 'secure' ? 'Goes to the people on the CDC list.' : `Nobody else gets these. ${extras}`} ${fd.note}`.trim(), at: new Date().toISOString() }); });
    toast(`${posted.id} PUBLISHED TO BOARD.`);
  });
  const form = $('form', m);
  const draw = () => {
    const fd = Object.fromEntries(new FormData(form));
    mission = itemOrder({ name: item.name, count: Math.max(1, Math.min(999, Math.round(Number(fd.count)) || 1)), kind: fd.cover, difficulty: fd.difficulty }, opts);
    if (goalList && fd.pub) mission.goal.list = goalList; else delete mission.goal;
    Object.assign(mission, parseAccess(fd.access));
    // Orders are never limited, only warned about.
    const usual = SCARCITY[goal?.scarcity ?? 'uncommon'].size[fd.difficulty];
    const exists = item.exists ?? goal?.exists;
    const warns = [];
    if (Number(fd.count) > usual) warns.push(`That is more than the usual ${usual} for ${SCARCITY[goal?.scarcity ?? 'uncommon'].label} items at this difficulty.`);
    if (exists != null && Number(fd.count) > exists - st.delivered - st.onOrder) warns.push(`Only ${Math.max(0, exists - st.delivered - st.onOrder)} may still be out there.`);
    $('[data-warn]', m).textContent = warns.join(' ');
    $('[data-warn]', m).hidden = !warns.length;
    $('[data-preview]', m).innerHTML = missionCard(mission, s.economy);
  };
  form.addEventListener('change', (ev) => {
    if (ev.target.name === 'kind') form.elements.count.value = Math.max(1, want[ev.target.value]);
    if (ev.target.name !== 'note') draw();
  });
  $('[data-again]', m).addEventListener('click', draw);
  draw();
}

// ---------------- intel: from a finished mission to the Codex inbox ----------------
// The report is filed at once (so it can't be lost), then details can be typed in.
// Entries only join the Codex when accepted in DIRECTOR mode or Developer Mode.
async function fileIntel(assignment) {
  const intel = assignment.snapshot.intel;
  if (!intel) return;
  if (store.env === 'training') { toast('SIMULATION: INTEL IS NOT FILED IN THE REAL CODEX.'); return; } // DEMO files into its own sample Codex
  const who = await store.get('contractors', assignment.completedBy ?? assignment.contractorId);
  const stub = await saveEntry({
    pending: true, forId: intel.codexId, category: intel.category, name: intel.subject.slice(0, CODEX_LIMITS.name), description: '',
    source: `${assignment.id} · delivered by ${who?.callsign ?? assignment.contractorId}`,
  });
  await new Promise((resolve) => {
    const m = openModal(`<h2>FILE INTEL REPORT</h2>
      <p>Type in what the contractor learned. The report waits in the Codex inbox until it is accepted in DIRECTOR or Developer Mode.</p>
      <form data-modal-form>
        <label>NAME OF THE ${esc(intel.kind.toUpperCase())} (CHARACTER NAMES ONLY)</label><input name="name" maxlength="${CODEX_LIMITS.name}" value="${esc(stub.name)}" required autocomplete="off">
        <label>WHAT WE LEARNED</label><textarea name="description" rows="7" maxlength="${CODEX_LIMITS.description}"></textarea>
        <button class="primary" type="submit">✓ FILE REPORT</button><button type="button" data-close>ADD DETAILS LATER</button>
      </form>`, 'wide');
    m.addEventListener('submit', async (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      await guard(async () => {
        await saveEntry({ ...stub, ...Object.fromEntries(new FormData(ev.target)), pending: true });
        closeModal(); toast('INTEL FILED IN THE CODEX INBOX.'); resolve();
      });
    });
    m.addEventListener('click', (ev) => { if (ev.target.closest('[data-close]')) { closeModal(); resolve(); } });
  });
}

// ---------------- codex ----------------
let codexFilter = '';
let codexSearch = '';
async function codex(view) {
  const all = (await listEntries()).map(codexView);
  const needle = codexSearch.toUpperCase();
  const shown = all.filter((e) => (!codexFilter || e.category === codexFilter)
    && (!needle || [e.name, e.title, e.affiliation, e.location, e.description].join(' ').toUpperCase().includes(needle)));
  const inbox = can('inbox') ? await listEntries({ pending: true }) : [];
  const used = CODEX_CATEGORIES.filter((c) => all.some((e) => e.category === c));
  view.innerHTML = `
    <h1>&gt; CODEX${q('codex')}</h1>
    ${can('codex') || can('codexfile') ? `<div class="panel"><h2>CODEX CONTROLS</h2>
      ${can('codex') ? '<button class="primary" data-action="codex-add">+ ADD ENTRY</button>' : ''}
      ${can('codexfile') ? `<button data-action="codex-export">⬇ SAVE CODEX FILE</button>
      <label>LOAD A CODEX FILE (ADDS ENTRIES, REMOVES NONE)</label>
      <input type="file" accept=".json,application/json" data-input="codexfile">` : ''}</div>` : ''}
    ${can('inbox') ? `${fold('codex-inbox', true, `INTEL INBOX (${inbox.length})${q('inbox')}`, inbox.map((e) => `<div class="card no-immerse"><div class="head"><b>${esc(e.name)}</b><span class="muted">${e.forId ? 'UPDATE TO AN EXISTING FILE' : esc(e.category)}</span></div>
        <p class="muted">${esc(e.source)}</p><p class="codex-text">${esc(e.description) || 'NO DETAILS TYPED IN YET.'}</p>
        <button class="primary" data-action="inbox-accept" data-id="${esc(e.id)}">REVIEW AND ADD…</button>
        <button class="warn" data-action="inbox-discard" data-id="${esc(e.id)}">DISCARD…</button></div>`).join('') || '<p class="muted">NO REPORTS WAITING.</p>')}` : ''}
    <div class="panel">
      <input data-input="codexsearch" placeholder="SEARCH THE CODEX" value="${esc(codexSearch)}">
      <div><button data-action="codex-filter" data-id="" class="${codexFilter ? '' : 'selected'}">ALL (${all.length})</button>
        ${used.map((c) => `<button data-action="codex-filter" data-id="${esc(c)}" class="${codexFilter === c ? 'selected' : ''}">${esc(c)} (${all.filter((e) => e.category === c).length})</button>`).join('')}</div>
    </div>
    ${used.map((c) => [c, shown.filter((e) => e.category === c)]).filter(([, list]) => list.length).map(([c, list]) => `
      <h2>${esc(c)}</h2>
      <div class="codex-list no-immerse">${list.map((e) => `<button class="codex-item" data-action="codex-open" data-id="${esc(e.id)}">
        <canvas class="portrait" data-portrait="${esc(e.id)}" aria-hidden="true"></canvas>
        <span><b>${esc(e.name)}</b>${e.title ? `<br><span class="muted">${sealed(roleLine(e))}</span>` : ''}</span></button>`).join('')}</div>`).join('')
      || `<p class="muted">${all.length ? 'NO MATCHING ENTRIES.' : `NO CODEX ENTRIES ON FILE.${can('codex') ? ' PRESS ADD ENTRY TO CREATE ONE.' : ''}`}</p>`}`;
  await Promise.all(shown.map((e) => drawEntry($(`[data-portrait="${CSS.escape(e.id)}"]`, view), e)));
}

// A Codex entry as the current access mode may see it.
const codexView = (e) => (cleared() ? e : publicEntry(e));

// Escapes text and draws the word [CLASSIFIED] as a solid block.
const sealed = (t) => esc(t).replaceAll('[CLASSIFIED]', '<span class="classified">[CLASSIFIED]</span>');

async function drawEntry(canvas, e) {
  if (!canvas) return;
  await drawPortrait(canvas, e.pic ?? placeholderPortrait(e.category)).catch(() => drawPortrait(canvas, placeholderPortrait(e.category)));
}

async function openCodexEntry(id) {
  const full = await getEntry(id);
  if (!full) { toast('ENTRY NOT FOUND.', true); return; }
  const e = codexView(full); // hidden fields reach the screen only in DIRECTOR and Developer mode
  const keepsake = publicEntry(full); // and never a souvenir, which is given away
  const m = openModal(`<div class="codex-entry no-immerse">
      <p class="muted">ENCLAVE ARCHIVE // ${esc(e.category)}</p>
      <div class="codex-top">
        <div class="portrait-frame"><canvas class="portrait big" role="img" aria-label="Picture of ${esc(e.name)}"></canvas></div>
        <div><h2>${esc(e.name)}</h2>
          ${e.title ? `<p>${sealed(roleLine(e))}</p>` : ''}
          <p><span class="muted">AFFILIATION:</span> ${sealed(e.affiliation || 'N/A')}</p>
          <p><span class="muted">STATUS:</span> ${sealed(e.status || 'N/A')}</p>
          ${e.location ? `<p><span class="muted">LAST KNOWN LOCATION:</span> ${sealed(e.location)}</p>` : ''}
          ${karmaById(e.karma) ? `<p><span class="muted">KARMA:</span> ${esc(karmaById(e.karma).title)} (${esc(karmaById(e.karma).label)})</p>` : ''}
          ${cleared() && e.directive ? `<p class="caution"><span class="muted">DIRECTIVE:</span> <b>${esc(e.directive)}</b></p>` : ''}</div>
      </div>
      <p class="codex-text">${sealed(e.description) || '<span class="muted">NO FURTHER INFORMATION ON FILE.</span>'}</p>
    </div>
    <button class="primary" data-close>CLOSE</button>
    ${can('souvenir') ? '<button data-gif>⬇ SAVE SOUVENIR GIF</button><button data-souvenir>⬇ SAVE WEB PAGE</button>' : ''}
    ${can('codex') ? '<button data-edit>EDIT</button><button class="danger" data-remove>REMOVE ENTRY…</button>' : ''}`, 'wide');
  m.addEventListener('click', async (ev) => {
    if (ev.target === m || ev.target.closest('[data-close]')) closeModal();
    else if (ev.target.closest('[data-gif]')) {
      const btn = ev.target.closest('[data-gif]');
      btn.disabled = true;
      toast('MAKING THE GIF. THIS TAKES A FEW SECONDS…');
      await guard(async () => {
        const f = await souvenirGif(keepsake, `ENCLAVE COMMAND TERMINAL // ${(await store.settings()).eventName}`);
        downloadFile(f.name, f.bytes, 'image/gif');
        toast(`SAVED TO DOWNLOADS: ${f.name} (${(f.bytes.length / 1048576).toFixed(1)} MB)`);
      });
      btn.disabled = false;
    } else if (ev.target.closest('[data-souvenir]')) {
      await guard(async () => {
        const f = await souvenirFile(keepsake, `ENCLAVE COMMAND TERMINAL // ${(await store.settings()).eventName}`);
        downloadFile(f.name, f.html, 'text/html');
        toast(`SAVED TO DOWNLOADS: ${f.name}`);
      });
    } else if (ev.target.closest('[data-edit]')) editCodexEntry(full);
    else if (ev.target.closest('[data-remove]')) {
      const ok = await confirmBox(`REMOVE ${e.name}?`, `<p class="caution"><b>WARNING: THIS CANNOT BE UNDONE.</b></p><p>The entry and its picture are erased from this tablet. Older backup or Codex files still contain them.</p>`, 'REMOVE ENTRY');
      if (!ok || !can('codex')) return;
      await guard(async () => { await removeEntry(e.id); toast(`CODEX ENTRY REMOVED: ${e.name}`); await render(); });
    }
  });
  await drawEntry($('canvas', m), e);
}

// Add or edit an entry, or accept an intel report. In DIRECTOR and Developer mode hidden fields are shown and can be unmarked.
function editCodexEntry(e = {}, report = null) {
  const mayEdit = () => can(report || e.pending ? 'inbox' : 'codex');
  if (!mayEdit()) return;
  const unsealed = cleared();
  const hidden = unsealed ? [] : (e.classified ?? []);
  const isHidden = (k) => hidden.includes(k);
  const tick = (k) => `<label><input type="checkbox" name="seal-${k}" ${e.classified?.includes(k) ? 'checked' : ''} ${isHidden(k) ? 'disabled' : ''}> [CLASSIFIED]</label>`;
  const field = (k, label, hint = '') => `<label>${label}</label><input name="${k}" maxlength="${CODEX_LIMITS[k]}" value="${isHidden(k) ? '[CLASSIFIED]' : esc(e[k])}" ${isHidden(k) ? 'disabled' : ''} placeholder="${esc(hint)}" autocomplete="off" ${k === 'name' ? 'required' : ''}>${k === 'name' ? '' : tick(k)}`;
  const m = openModal(`<h2>${e.id ? 'EDIT' : 'NEW'} CODEX ENTRY</h2>
    <form data-modal-form>
      <label>CATEGORY</label><select name="category">${CODEX_CATEGORIES.map((c) => `<option ${c === e.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      ${field('name', 'NAME (CHARACTER NAME, NEVER A REAL NAME)')}
      ${field('title', 'RANK / ROLE / SHORT TAGLINE', 'e.g. Director, Center for Disease Control')}
      ${field('affiliation', 'AFFILIATION (OPTIONAL)', 'e.g. Enclave')}
      ${field('status', 'STATUS (OPTIONAL)', 'e.g. Active, Missing, Classified')}
      <div data-where-row>${field('location', 'LAST KNOWN LOCATION (OPTIONAL)', 'e.g. Seen at the old water tower, Saturday noon')}</div>
      <label>DESCRIPTION</label><textarea name="description" rows="7" maxlength="${CODEX_LIMITS.description}" ${isHidden('description') ? 'disabled' : ''}>${isHidden('description') ? '[CLASSIFIED]' : esc(e.description)}</textarea>${tick('description')}
      ${hidden.length ? '<p class="muted">Classified fields can be read, changed or unmarked only in DIRECTOR mode.</p>' : ''}
      <label><input type="checkbox" name="inMissions" ${e.inMissions === false ? '' : 'checked'}> MISSIONS MAY USE THIS ENTRY</label>
      <div data-karma-row><label>KARMA (PEOPLE AND FACTIONS)</label><select name="karma"><option value="">UNKNOWN</option>
        ${karmaConfig().levels.map((l) => `<option value="${l.id}" ${e.karma === l.id ? 'selected' : ''}>${esc(l.title)} (${esc(l.label)})</option>`).join('')}</select></div>
      ${cleared() ? `<div data-directive-row><label>DIRECTIVE ([CLASSIFIED])</label><select name="directive"></select>
        <p class="muted">Generated missions and chains go after entries with a directive first. Only seen in DIRECTOR and Developer mode.</p></div>` : ''}
      <label>PICTURE</label>${tick('pic')}<input type="file" accept="image/*" data-pic ${isHidden('pic') ? 'disabled' : ''}>
      <div class="codex-top"><div class="portrait-frame"><canvas class="portrait big"></canvas></div>
        <div data-crop hidden>
          <label>ZOOM</label><input type="range" data-c="zoom" min="0.5" max="4" step="0.05" value="1">
          <label>LEFT / RIGHT</label><input type="range" data-c="x" min="0" max="1" step="0.01" value="0.5">
          <label>UP / DOWN</label><input type="range" data-c="y" min="0" max="1" step="0.01" value="0.5">
          <label>BRIGHTNESS</label><input type="range" data-c="bright" min="-100" max="100" step="5" value="0">
          <label><input type="checkbox" data-c="invert"> INVERT (FOR DARK DRAWINGS ON WHITE)</label></div></div>
      <button type="button" class="warn" data-nopic ${e.pic && !isHidden('pic') ? '' : 'hidden'}>REMOVE PICTURE</button>
      <div><button class="primary" type="submit">✓ SAVE ENTRY</button><button type="button" data-close>CANCEL</button></div>
    </form>`, 'wide');
  const canvas = $('canvas', m);
  // Karma for people and factions; directives that fit the category.
  const fitCategory = () => {
    const cat = $('[name=category]', m).value;
    $('[data-karma-row]', m).hidden = !KARMA_CATEGORIES.includes(cat);
    $('[data-where-row]', m).hidden = !PEOPLE_CATEGORIES.includes(cat); // one person only
    const sel = $('[name=directive]', m);
    if (sel) {
      const cur = sel.value || e.directive || '';
      sel.innerHTML = `<option value="">NONE</option>${Object.keys(DIRECTIVES[cat] ?? {}).map((d) => `<option ${d === cur ? 'selected' : ''}>${d}</option>`).join('')}`;
    }
  };
  fitCategory();
  let pic = e.pic ?? null;
  let img = null;
  const preview = async () => {
    if (img) {
      const crop = Object.fromEntries([...m.querySelectorAll('[data-c]')].map((i) => [i.dataset.c, i.type === 'checkbox' ? i.checked : Number(i.value)]));
      const cut = cropPortrait(img, crop);
      pic = cut.toDataURL('image/jpeg', 0.85);
      await drawPortrait(canvas, cut);
    } else await drawEntry(canvas, { pic: isHidden('pic') ? null : pic, category: $('[name=category]', m).value });
  };
  preview();
  m.addEventListener('input', (ev) => { if (ev.target.dataset.c) preview(); });
  m.addEventListener('change', async (ev) => {
    if (ev.target.name === 'category') { preview(); fitCategory(); }
    if (!('pic' in ev.target.dataset) || !ev.target.files[0]) return;
    await guard(async () => {
      img = await imageFromFile(ev.target.files[0]);
      $('[data-crop]', m).hidden = false;
      $('[data-nopic]', m).hidden = false;
      await preview();
    });
  });
  m.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-close]')) closeModal(); // tapping outside does not close: typed text would be lost
    if (ev.target.closest('[data-nopic]')) {
      img = null; pic = null;
      $('[data-crop]', m).hidden = true; $('[data-nopic]', m).hidden = true; $('[data-pic]', m).value = '';
      preview();
    }
  });
  m.addEventListener('submit', async (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    if (!mayEdit()) return;
    const fd = Object.fromEntries(new FormData(ev.target));
    await guard(async () => {
      const kept = Object.fromEntries(hidden.filter((k) => k !== 'pic').map((k) => [k, e[k]])); // not shown, so not changed
      const classified = Object.keys(CLASSIFIABLE).filter((k) => isHidden(k) || fd[`seal-${k}`] === 'on');
      const saved = await saveEntry({ ...fd, ...kept, classified, inMissions: fd.inMissions === 'on', id: e.id, pic, source: e.source, pending: false, directive: cleared() ? fd.directive : e.directive });
      if (report) await removeEntry(report.id);
      closeModal();
      toast(`CODEX ENTRY SAVED: ${saved.name}`);
      await render();
    });
  });
}

function displayPanel() {
  const l = look();
  return fold('set-display', false, `DISPLAY${q('display')}`, `
      <label>TEXT COLOR</label>
      <div>${Object.entries(PALETTES).map(([id, p]) => `<button data-action="color" data-id="${id}" class="${l.color === id ? 'selected' : ''}"><span class="swatch" style="background:${p.dark.phosphor}"></span>${p.label}</button>`).join('')}</div>
      <label>CONTRAST COLOR (WARNINGS AND SENSITIVE DETAILS)</label>
      <div>${Object.entries(CONTRASTS).map(([cid, c]) => `<button data-action="contrast" data-id="${cid}" class="${l.contrast === cid ? 'selected' : ''}"><span class="swatch" style="background:${c[l.day ? 'day' : 'dark'].caution}"></span>${c.label}</button>`).join('')}</div>
      <label>TEXT SIZE: ${l.text}%</label>
      <button data-action="textsize" data-id="-1" ${l.text === TEXT_SIZES[0] ? 'disabled' : ''}>A− SMALLER</button>
      <button data-action="textsize" data-id="0">NORMAL</button>
      <button data-action="textsize" data-id="1" ${l.text === TEXT_SIZES.at(-1) ? 'disabled' : ''}>A+ LARGER</button>
      <label>GRAPHICS QUALITY${q('graphics')}</label>
      <div>${PRESET_ORDER.map((id) => `<button data-action="gfx-preset" data-id="${id}" class="${presetOf(l) === id ? 'selected' : ''}">${GRAPHICS_PRESETS[id].label}${lastBench()?.recommended === id ? ' ★' : ''}</button>`).join('')}</div>
      <p class="muted">${presetOf(l) === 'custom' ? 'NOW: CUSTOM (your own mix of the settings below).' : `NOW: ${GRAPHICS_PRESETS[presetOf(l)].label}. ${GRAPHICS_PRESETS[presetOf(l)].note}`}${lastBench()?.recommended ? ` ★ = RECOMMENDED BY THE LAST DIAGNOSTICS TEST.` : ' Lower is smoother on the tablet. DIAGNOSTICS can recommend one.'}</p>
      <label>SCREEN</label>
      <button data-action="theme">${l.day ? 'NIGHT MODE' : 'DAYLIGHT MODE (BRIGHT SUN)'}</button>
      <button data-action="scanlines">SCANLINES: ${l.scan.toUpperCase()}</button>
      <button data-action="glow">TEXT GLOW: ${l.glow.toUpperCase()}</button>
      <button data-action="roll">ROLLING BAND: ${l.roll.toUpperCase()}</button>
      <button data-action="curve">CURVED SCREEN: ${l.curve.toUpperCase()}</button>
      <button data-action="bootpref">STARTUP TEXT: ${prefs.get('boot', 'on').toUpperCase()}</button>
      <label>FULL SCREEN${q('fullscreen')}</label>
      ${document.fullscreenEnabled
        ? `<button data-action="fullscreen">${document.fullscreenElement ? '✕ EXIT FULL SCREEN' : '⛶ FULL SCREEN'}</button>`
        : '<p class="muted">NOT AVAILABLE HERE. (An installed tablet app already fills the screen.)</p>'}
      <label>WEAR AND TEAR${q('wear')}</label>
      <button data-action="wear" data-id="damage">DAMAGE: ${l.damage.toUpperCase()}</button>
      <button data-action="wear" data-id="dust">DUST: ${l.dust.toUpperCase()}</button>
      <label for="distortion">DISTORTION: ${l.distortion}%</label>
      <input id="distortion" type="range" min="0" max="100" step="5" value="${l.distortion}" data-input="distortion">
      <label for="wave">PAGE WAVE: ${l.wave}%${l.distortion ? '' : ' <span class="muted">(NEEDS DISTORTION ABOVE 0)</span>'}</label>
      <input id="wave" type="range" min="0" max="100" step="5" value="${l.wave}" data-input="wave">
      <label>HELP MARKERS</label>
      <button data-action="helpmarks" class="${helpMarks() ? 'selected' : ''}">"?" MARKERS: ${helpMarks() ? 'ON' : 'OFF'}</button>
      <label>IMMERSION${q('immersion')}</label>
      <button data-action="immersion" class="${immersionOn() ? 'selected' : ''}">IMMERSION FILTER: ${immersionOn() ? 'ON' : 'OFF'}</button>
      <label>RESET</label>
      <button class="warn" data-action="defaults-apply">↺ RESET DISPLAY, SOUNDS &amp; LAYOUT TO DEFAULT</button>
    `);
}

// SETTINGS → KARMA: level names, where each starts, and what each kind of mission is worth.
function karmaPanel(s) {
  const k = cleanKarma(s.karma);
  const shown = TEMPLATES.filter((t) => cleared() || !t.directive); // directive missions are listed only in DIRECTOR and Developer mode
  const name = (t) => t.title.replace(/\s*\{codeword\}/, '');
  return fold('set-karma', false, `KARMA${q('karmasetup')}`, `<form data-form="karma-setup">
      <h3>LEVELS</h3>
      <p class="muted">Each level runs up to the number shown. The last one has no top.</p>
      <div class="table-wrap"><table><tr><th>LEVEL</th><th>TITLE</th><th>UP TO</th></tr>
        ${k.levels.map((l, i) => `<tr><td>${esc(l.label)}</td><td><input name="title-${i}" maxlength="40" value="${esc(l.title)}" autocomplete="off"></td>
          <td>${l.max === Infinity ? '(NO TOP)' : `<input class="num" type="number" min="-99" max="99" name="max-${i}" value="${l.max}">`}</td></tr>`).join('')}</table></div>
      <h3>POINTS PER MISSION</h3>
      <p class="muted">From −${KARMA_MAX} (cruel) to +${KARMA_MAX} (kind). New values count for missions already approved too. Hand-written missions keep the points they were given.</p>
      <label>DELIVERING SOMEONE ELSE'S CONTRACT COSTS (POINTS)</label><input class="num" type="number" min="0" max="${KARMA_MAX}" name="theft" value="${k.theft}">
      ${CATEGORIES.map((cat) => [cat, shown.filter((t) => t.category === cat)]).filter(([, ts]) => ts.length).map(([cat, ts]) => `<h4>${esc(cat.toUpperCase())}</h4>
        <div class="table-wrap"><table>${ts.map((t) => `<tr><td>${esc(name(t))}${cleared() && t.directive ? ` <span class="tag caution">DIRECTIVE: ${esc(t.directive)}</span>` : ''}</td>
          <td><input class="num" type="number" min="-${KARMA_MAX}" max="${KARMA_MAX}" name="v-${esc(t.id)}" value="${templateKarma(t.id, k)}" aria-label="Karma for ${esc(name(t))}"></td></tr>`).join('')}</table></div>`).join('')}
      <button class="primary" type="submit">✓ SAVE KARMA SETTINGS</button>
      <button type="button" class="warn" data-action="karma-reset">↺ ORIGINAL KARMA SETTINGS</button>
    </form>`);
}

// HOLD UPDATES (Developer Mode): while on, this tablet keeps the version it has, even online.
// The mark is an empty cache named ect-hold, the one thing the service worker can see: a new
// version's install finds it and stops, so the installed version stays in use.
const HOLD_CACHE = 'ect-hold';
const updatesHeld = async () => { try { return 'caches' in window && await caches.has(HOLD_CACHE); } catch { return false; } };
async function setUpdatesHeld(on) {
  if (on) { await caches.open(HOLD_CACHE); return; }
  await caches.delete(HOLD_CACHE);
  navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}); // look for a newer version now, if online
}
function updatesPanel(held) {
  return fold('set-updates', false, `UPDATES: ${held ? '<span class="caution">HELD</span>' : 'ALLOWED'}${q('updates')}`, `
      <p>THIS TABLET IS ON VERSION <b>${APP_VERSION}</b>.</p>
      <p class="muted">HOLD UPDATES keeps this version even if the tablet goes online: a newer version is refused and the one installed keeps working. The tablet still asks the website whether there is a newer version; it just won't install it. Turn this off and go online to update. Saved on this tablet only, not in backups.</p>
      <button data-action="hold-updates" class="${held ? 'selected primary' : ''}">HOLD UPDATES: ${held ? 'ON' : 'OFF'}</button>`, held ? 'warn' : '');
}

// MISSION GENERATION (PERMISSIONS page): what shapes the missions this tablet generates.
function genPanel() {
  const cfg = genConfig();
  const here = department();
  const mixSel = (d, cat) => `<select data-input="genmix" data-id="${d.id}|${esc(cat)}" aria-label="${esc(d.name)}: ${esc(cat)}">${MIX_LEVELS
    .map(([v, label]) => `<option value="${v}" ${mixOf(d, cat, cfg) === v ? 'selected' : ''}>${label}</option>`).join('')}</select>`;
  return `<div class="panel" id="gen"><h2>MISSION GENERATION${q('gencfg')}</h2>
      <p>THIS TERMINAL: <b>${esc(here.name)}</b> <span class="muted">(FROM THE OPERATOR'S DEPARTMENT)</span></p>
      <label><input type="checkbox" data-input="devswitch" data-id="agendagen" ${agendaInMissions() ? 'checked' : ''}> THE AGENDA SHAPES GENERATED MISSIONS</label>
      <p class="muted">Off: generated missions and chains ignore [CLASSIFIED] directives, and STANDING ORDERS cannot be started. Kept on this tablet only. Turn it on only on your own tablet.</p>
      <h3>DEPARTMENTS AND THEIR MISSION MIX</h3>
      <p class="muted">ON: a terminal whose operator DEPARTMENT names it gets its wording, its chain names and its mix. OFF: it works for THE ENCLAVE instead. The mix says how often each kind of mission comes up when no category is picked: OFF never, LESS, NORMAL, MORE, MOST. Example: set GATHER INTEL to MORE for the CDC to give it more intelligence work.</p>
      <div class="table-wrap"><table class="perms"><tr><th>DEPARTMENT</th><th>ON</th>${CATEGORIES.map((c) => `<th>${esc(c.toUpperCase())}</th>`).join('')}</tr>
        ${DEPARTMENTS.map((d) => `<tr><td>${esc(d.name)}</td><td>${d.id === 'enclave' ? '—' : `<input type="checkbox" data-input="genon" data-id="${d.id}" aria-label="${esc(d.name)} on" ${departmentOn(d, cfg) ? 'checked' : ''}>`}</td>${CATEGORIES.map((c) => `<td>${mixSel(d, c)}</td>`).join('')}</tr>`).join('')}</table></div>
      <button class="warn" data-action="gen-reset">↺ ORIGINAL MISSION GENERATION</button>
    </div>`;
}

// PERMISSIONS page (Developer Mode only): what BASIC and DIRECTOR
// mode may see and do, plus what is never on the list and why.
async function permissionsScreen(view) {
  const p = perms();
  const pg = pagesSaved();
  const ch = chainsSaved();
  const head = (first) => `<tr><th>${first}</th>${PERM_MODES.map((m) => `<th>${TIERS[m]}</th>`).join('')}</tr>`;
  const box = (x, mode) => (x[mode] == null ? '—' : `<input type="checkbox" data-input="perm" data-id="${mode}|${x.id}" aria-label="${esc(x.label)}: ${TIERS[mode]}" ${allowed(p, mode, x.id) ? 'checked' : ''}>`);
  const pageSel = (x, mode) => `<select data-input="pageperm" data-id="${mode}|${x.id}" aria-label="${esc(x.label)}: ${TIERS[mode]}">${pageChoices(mode, x.id)
    .map((c) => `<option value="${c}" ${pageAccess(pg, mode, x.id) === c ? 'selected' : ''}>${PAGE_CHOICES[c]}</option>`).join('')}</select>`;
  const chainBox = (c, mode) => (c.directive && mode !== 'director' ? '—'
    : `<input type="checkbox" data-input="chainperm" data-id="${mode}|${c.id}" aria-label="${esc(chainTitle(c, department()))}: ${TIERS[mode]}" ${chainAllowed(ch, mode, c) ? 'checked' : ''}>`);
  view.innerHTML = `<div id="perms">
    <h1>&gt; PERMISSIONS${q('permissions')}</h1>
    <p class="muted">Everything here saves by itself, on this tablet only (not in backups). To set up another tablet the same way, use SETTINGS → TERMINAL SETTINGS FILE. DEVELOPER always sees and may do everything.</p>
    <div class="panel"><h2>PAGES${q('pageperms')}</h2>
      <p>SHOWN: as normal. [CLASSIFIED]: the tab shows a padlock, and opening it asks for the DIRECTOR code. HIDDEN: no tab and no links to it. COMMAND, SETTINGS, HELP and ABOUT are always shown.</p>
      <div class="table-wrap"><table class="perms">${head('PAGE')}
        ${PAGES.map((x) => `<tr><td>${esc(x.label)}</td>${PERM_MODES.map((m) => `<td>${pageSel(x, m)}</td>`).join('')}</tr>`).join('')}</table></div>
      <p class="muted">The agenda can never be plainly SHOWN in BASIC. A WAR PLAN shown in BASIC gets its own tab there, and can be changed there.</p>
      <button class="warn" data-action="pages-reset">↺ ORIGINAL PAGE SETTINGS</button>
    </div>
    <div class="panel"><h2>WHAT EACH MODE MAY DO</h2>
      <p>Whatever is off disappears from that mode's screens. A dash means never allowed in that mode.</p>
      <div class="table-wrap"><table class="perms">${head('')}
        ${PERMS.map((x) => (x.group ? `<tr><th colspan="3">${x.group}</th></tr>` : `<tr><td>${x.label}</td>${PERM_MODES.map((m) => `<td>${box(x, m)}</td>`).join('')}</tr>`)).join('')}</table></div>
      <button class="warn" data-action="perms-reset">↺ ORIGINAL PERMISSIONS</button>
    </div>
    <div class="panel"><h2>DEVELOPER SWITCHES${q('devswitches')}</h2>
      <label><input type="checkbox" data-input="devswitch" data-id="directoropen" ${directorOpen() ? 'checked' : ''}> DIRECTOR MODE WITHOUT A CODE</label>
      <p class="muted">DIRECTOR (and pages marked [CLASSIFIED]) open with one tap, no code. For players whose own device already makes them log in.</p>
    </div>
    ${genPanel()}
    <div class="panel"><h2>CHAIN MISSIONS${q('chainperms')}</h2>
      <p>Which chain missions each mode may start (GENERATE MISSIONS AND START CHAINS must be on too). Chains built on directives are for DIRECTOR only.</p>
      <div class="table-wrap"><table class="perms">${head('CHAIN')}
        ${chainsForDepartment().map((c) => `<tr><td>${esc(chainTitle(c, department()))} (${c.steps.length} PARTS)</td>${PERM_MODES.map((m) => `<td>${chainBox(c, m)}</td>`).join('')}</tr>`).join('')}</table></div>
      <button class="warn" data-action="chains-reset">↺ ORIGINAL CHAIN SETTINGS (ALL OFF)</button>
    </div>
    <div class="panel">
      <h2>NOT ON THE LIST</h2>
      <h3>ALWAYS ON, IN EVERY MODE</h3>
      <ul><li>Register contractors and open service records</li>
        <li>Assign missions, review deliveries, cash in bounties, pay rewards</li>
        <li>SAVE BACKUP, text size, HELP and the TUTORIAL</li></ul>
      <h3>DIRECTOR MODE ONLY</h3>
      <ul><li>Codex fields marked [CLASSIFIED], and directives</li>
        <li>Arranging the [CLASSIFIED] page, and changing the DIRECTOR code</li></ul>
      <h3>DEVELOPER ONLY</h3>
      <ul><li>This page, and moving the tabs with ARRANGE</li>
        <li>Default look, sound and layout; the TERMINAL SETTINGS FILE</li>
        <li>Restore from backup, start new event, erase training data</li>
        <li>Diagnostics, where data is stored, holding updates</li>
        <li>The developer PIN, and a new DIRECTOR code when it is lost</li></ul>
    </div></div>`;
}

function defaultsPanel() {
  const d = savedDefaults();
  return `<div id="defaults">${fold('set-defaults', false, `DEFAULT LOOK, SOUND &amp; LAYOUT${q('defaults')}${q('arrange')}`, `
      <p>CURRENT DEFAULT${d.custom ? ' (SET BY DEVELOPER)' : ' (FACTORY)'}:</p>
      <p class="muted">${esc(describeDefaults(d))}</p>
      <p>NOW SHOWING:</p>
      <p class="muted">${esc(describeDefaults({ look: currentLookPrefs(), sound: soundSettings(), order: orders() }))}</p>
      <button class="primary" data-action="defaults-save">SAVE CURRENT AS DEFAULT</button>
      <button data-action="defaults-apply">↺ RESET TO DEFAULT NOW</button>
      ${d.custom ? '<button class="warn" data-action="defaults-factory">RESTORE FACTORY DEFAULT</button>' : ''}
    `)}</div>`;
}

function soundsPanel() {
  const s = soundSettings();
  return `<div id="sounds">${fold('set-sounds', false, `SOUNDS${q('sounds')}`, `
      <button class="${s.on ? 'primary' : ''}" data-action="sound-master">ALL SOUNDS: ${s.on ? 'ON' : 'OFF'}</button>
      <label for="snd-vol">MASTER VOLUME: ${s.volume}%</label>
      <input id="snd-vol" type="range" min="0" max="100" step="5" value="${s.volume}" data-input="sound-volume">
      <div class="table-wrap"><table>
        ${SOUND_LIST.map(([id, name, desc]) => `<tr>
          <td><b>${name}</b><div class="muted">${desc}</div></td>
          <td style="white-space:nowrap"><button data-action="sound-toggle" data-id="${id}" class="${s[id] ? 'selected' : ''}">${s[id] ? 'ON' : 'OFF'}</button>
            ${id === 'hum' ? '' : `<button data-action="sound-test" data-id="${id}">▶ TEST</button>`}</td></tr>`).join('')}
      </table></div>
      <label for="snd-crunch">CRUNCH / DISTORTION: ${s.crunch}%</label>
      <input id="snd-crunch" type="range" min="0" max="100" step="5" value="${s.crunch}" data-input="sound-crunch">
      <p class="muted">0% is clean. Higher sounds like a small, gritty terminal speaker.</p>
      <label for="snd-hum">HUM VOLUME: ${s.humVolume}%</label>
      <input id="snd-hum" type="range" min="0" max="100" step="5" value="${s.humVolume}" data-input="sound-hum">
      <p class="muted">Sounds are made by the terminal itself (no recordings). The tablet's own volume buttons also apply. Sound starts after the first tap on the screen.</p>
    `)}</div>`;
}

function deviceKind() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'apple';
  if (/Android/.test(ua)) return 'android';
  return 'other';
}

function dataLocationsPanel() {
  const kind = deviceKind();
  const site = location.host || 'this site';
  const here = (k) => (kind === k ? ' <span class="tag caution">THIS DEVICE</span>' : '');
  return `<details class="panel fold" data-fold="datamap" ${prefs.get('fold:datamap', 'closed') === 'open' ? 'open' : ''}>
    <summary><h2>WHERE DATA IS STORED${q('datamap')}</h2></summary>
    <h3>WHAT THE TERMINAL SAVES</h3>
    <div class="table-wrap"><table>
      <tr><th>DATA</th><th>STORED AS</th></tr>
      <tr><td>Live records: contractors, missions, assignments, rewards, activity log</td><td>Browser database <b>ect-live</b> (IndexedDB)</td></tr>
      <tr><td>Training records</td><td>Browser database <b>ect-training</b> (IndexedDB)</td></tr>
      <tr><td>Demo records (sample data, refilled whenever DEMO MODE is entered)</td><td>Browser database <b>ect-demo</b> (IndexedDB)</td></tr>
      <tr><td>Demo sample Codex</td><td>Browser database <b>ect-codex-demo</b> (IndexedDB)</td></tr>
      <tr><td>Codex entries and their pictures (also inside backups)</td><td>Browser database <b>ect-codex</b> (IndexedDB)</td></tr>
      <tr><td>[CLASSIFIED] records (also inside backups, readable there)</td><td>Browser key-value store (localStorage), keys starting <b>ect:annex</b></td></tr>
      <tr><td>Field map image (not in backups)</td><td>Browser database <b>ect-map</b> (IndexedDB)</td></tr>
      <tr><td>Map waypoints, display, sounds, layout, saved defaults, open panels, developer-code and DIRECTOR-code fingerprints, terminal operator, page and chain settings, last diagnostics, battery log</td><td>Browser key-value store (localStorage), keys starting <b>ect:</b></td></tr>
      <tr><td>Offline copy of the app itself (no player data)</td><td>Browser cache <b>ect-v${esc(APP_VERSION)}</b></td></tr>
      <tr><td>Backups, diagnostics reports, event summaries</td><td>Ordinary files: <b>.json</b> (backups) and <b>.txt</b></td></tr>
    </table></div>
    <p class="muted">All browser data is filed under the web address <b>${esc(site)}</b>. Nothing is ever sent to the internet.</p>

    <h3>ANDROID: INSTALLED FROM CHROME${here('android')}</h3>
    <ul>
      <li><b>Records, settings, app copy:</b> inside Chrome's private storage on the tablet. You can't browse it in the Files app.</li>
      <li><b>Backup and report files:</b> Files app → <b>Downloads</b>.</li>
      <li><b>Erase everything:</b> Chrome → ⋮ → Settings → Site settings → All sites → <b>${esc(site)}</b> → Delete data. <span class="caution">Erases ALL records and settings. Save a backup first.</span></li>
      <li><b>Erase part of it:</b> in this terminal: DELETE CONTRACTOR, START NEW EVENT (live), ERASE ALL TRAINING DATA.</li>
      <li><b>View or edit raw records:</b> USB cable to a PC with Chrome → <b>chrome://inspect</b> → this terminal → Application → IndexedDB / Local Storage. Needs USB debugging on.</li>
    </ul>
    <h3>ANDROID: INSIDE A KIOSK APP (FreeKiosk, Webview Kiosk…)</h3>
    <ul>
      <li><b>Records and settings:</b> a <b>separate</b> copy inside that kiosk app's own storage, not Chrome's.</li>
      <li><b>Erase everything:</b> Android Settings → Apps → (kiosk app) → Storage → <b>Clear storage</b>. This also resets the kiosk app's own settings.</li>
      <li><b>Backup files:</b> Files app → <b>Downloads</b>, if the kiosk app allows downloads.</li>
    </ul>
    <h3>APPLE: IPHONE / IPAD, ADDED TO HOME SCREEN FROM SAFARI${here('apple')}</h3>
    <ul>
      <li><b>Records, settings, app copy:</b> inside the Home Screen app's own private storage (separate from Safari's).</li>
      <li><b>Backup and report files:</b> Files app → wherever you chose to save (usually On My iPhone/iPad → <b>Downloads</b>).</li>
      <li><b>Erase everything:</b> delete the terminal's Home Screen icon (this removes its stored data). If it was used in Safari itself: Settings → Apps → Safari → Advanced → Website Data → <b>${esc(site)}</b> → Delete.</li>
      <li><b>View or edit raw records:</b> needs a Mac: Safari → Develop menu → the device → Web Inspector → Storage.</li>
    </ul>
    <p class="caution">Old backup files keep whatever was in them. To erase a player completely, also delete or replace backups made before the deletion.</p>
  </details>`;
}

const lastBench = () => { try { return JSON.parse(prefs.get('lastbench', 'null')); } catch { return null; } };
function diagnosticsPanel() {
  const last = lastBench();
  const rec = GRAPHICS_PRESETS[last?.recommended];
  const log = batteryLog();
  const sum = batterySummary(log);
  return fold('set-diagnostics', false, `DIAGNOSTICS${q('diagnostics')}`, `
      <h3>SPEED AND GRAPHICS TEST (ABOUT 20 SECONDS)</h3>
      <p class="muted">Don't touch the screen while it runs. Your display settings are put back afterwards.</p>
      <button class="primary" data-action="bench">▶ RUN TEST</button>
      ${rec ? `<p>RECOMMENDED GRAPHICS QUALITY: <b>${rec.label}</b>${presetOf(look()) === last.recommended ? ' (IN USE)' : ''}</p>
        ${presetOf(look()) === last.recommended ? '' : `<button class="primary" data-action="gfx-preset" data-id="${last.recommended}">USE ${rec.label}</button>`}` : ''}
      ${last ? `<pre class="report">${esc(formatReport(last))}</pre>
        <button data-action="copy-report" data-id="bench">COPY REPORT</button>
        <button data-action="save-report" data-id="bench">SAVE REPORT FILE</button>` : ''}
      <h3>BATTERY LOG <span class="tag caution">ANDROID ONLY</span></h3>
      <p class="muted">Apple devices don't let apps read the battery level, so this log won't work on an iPhone or iPad.</p>
      ${batterySupported() ? `<p class="muted">Unplug the charger, set the brightness you'd use on the field, press START, and leave the terminal open. The screen stays on by itself. The log reads the battery every 5 minutes. Stop it after 1–2 hours.</p>
        ${log?.active ? `<p class="caution">LOG RUNNING SINCE ${new Date(log.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${log.samples.length} READINGS${log.samples.length ? ` · NOW ${log.samples[log.samples.length - 1].level}%` : ''}</p>
          <button class="warn" data-action="bat-stop">■ STOP BATTERY LOG</button>`
        : '<button data-action="bat-start">▶ START BATTERY LOG</button>'}
        ${log ? `${sum ? `<p>${esc(sum.text)}</p>` : ''}
          <button data-action="copy-report" data-id="battery">COPY BATTERY LOG</button>` : ''}`
      : '<p class="caution">THIS BROWSER DOES NOT REPORT BATTERY LEVEL.</p>'}
    `);
}

async function settings(view, s) {
  const e = s.economy;
  const held = dev() && await updatesHeld();
  const training = store.env === 'training';
  const t = tier();
  const envBtn = (env, label) => (store.env === env ? '' : `<button class="${env === 'live' ? 'primary' : 'warn'}" data-action="env" data-env="${env}">${label}</button>`);
  const environmentPanel = fold('set-environment', false, `ENVIRONMENT: ${{ live: 'LIVE', training: 'SIMULATION', demo: 'DEMO' }[store.env]}${q('environment')}`, `
      <p>NOW IN: <b>${ENV_NAMES[store.env]}</b>. The three have completely separate records.</p>
      ${envBtn('live', 'RETURN TO LIVE')}${envBtn('training', 'ENTER TRAINING SIMULATION')}${envBtn('demo', 'ENTER DEMO MODE')}
      ${store.env === 'demo' ? '<p class="muted">Demo mode is full of made-up records and its own sample Codex. Change anything you like: the same sample comes back every time DEMO MODE is entered, or now with RESET DEMO DATA.</p><button class="danger" data-action="reset-demo">RESET DEMO DATA</button>' : ''}`, store.env !== 'live' ? 'warn' : '');
  const tierBtn = (id) => `<button data-action="${{ base: 'to-base', director: 'to-director' }[id]}" class="${t === id ? 'selected primary' : ''}">${TIERS[id]}${id !== 'base' && t !== id ? ` ${LOCK_ICON}` : ''}</button>`;
  const layoutPanel = fold('set-access', true, `ACCESS MODE: ${TIERS[t]}${q('layout')}`, `
      <p class="muted">BASIC = for anyone you hand the tablet to, no code. DIRECTOR = your own mode, with your DIRECTOR code.</p>
      <div>${ACCESS_MODES.map(tierBtn).join('')}</div>
      ${t === 'developer' ? `<p class="caution">DEVELOPER MODE IS ON. Choose BASIC or DIRECTOR to leave it.</p>
        <button data-action="set-code">${codeRecord() ? 'CHANGE DEVELOPER PIN' : 'SET DEVELOPER PIN'}</button>
        <button data-action="classified-set">${classifiedCode() ? 'SET A NEW DIRECTOR CODE' : 'SET THE DIRECTOR CODE'}</button>` : ''}`);
  const common = `${layoutPanel}${operatorPanel()}${environmentPanel}${dev() ? dataBackupPanel(s) : ''}${tutorialPanel()}${displayPanel()}${soundsPanel()}`;
  const backupLast = dev() ? '' : dataBackupPanel(s); // BASIC and DIRECTOR: at the bottom
  if (!can('economy')) { // Developer always can, so it never stops here
    view.innerHTML = `
      <h1>&gt; SETTINGS${q('settings')}</h1>
      ${common}${backupLast}
      <p class="muted">ECT-001 · APP VERSION ${APP_VERSION} · DATABASE ${store.env.toUpperCase()} · <a href="#/about">ABOUT THIS TERMINAL</a></p>`;
    return;
  }
  view.innerHTML = `
    <h1>&gt; SETTINGS${q('settings')}</h1>
    ${common}
    ${fold('set-economy', false, `ECONOMY, RANKS AND LIMITS${q('economy')}`, `<form data-form="economy">
      <p class="muted">Quick switch (changes which rewards are ON). Amounts and names stay as you set them below.</p>
      <div>${Object.entries(PRESETS).map(([id, p]) => `<button type="button" class="${e.preset === id ? 'primary' : ''}" data-action="preset" data-id="${id}">${esc(p.label.toUpperCase())}</button>`).join('')}</div>
      <div class="table-wrap"><table>
        <tr><th>ON</th><th>NAME</th><th>HANDED OVER?</th><th>EASY</th><th>STANDARD</th><th>HARD</th><th>EVENT BUDGET</th></tr>
        ${e.currencies.map((c, i) => `<tr>
          <td><input type="checkbox" name="on-${i}" ${c.enabled ? 'checked' : ''}></td>
          <td><input name="name-${i}" value="${esc(c.name)}" required></td>
          <td><input type="checkbox" name="phys-${i}" ${c.physical ? 'checked' : ''}> <span class="muted">${c.physical ? 'YES' : 'RECORD ONLY'}</span></td>
          ${['easy', 'standard', 'hard'].map((d) => `<td><input class="num" type="number" min="0" step="1" name="amt-${i}-${d}" value="${c.amounts[d]}"></td>`).join('')}
          <td><input class="num" type="number" min="0" step="1" name="budget-${i}" value="${e.budget?.[c.id] ?? ''}" placeholder="NONE"></td></tr>`).join('')}
      </table></div>
      <div class="row"><input class="grow" name="newCurrency" placeholder="NEW REWARD TYPE, E.G. ENCLAVE PATCH"><button type="button" data-action="add-currency">+ ADD</button></div>
      <h3>SCORED REWARDS${q('scoring')}</h3>
      <label><input type="checkbox" name="scoringOn" ${scoringOn(e) ? 'checked' : ''}> MERIT AND CREDITS COME FROM EACH MISSION'S REWARD SHEET</label>
      <div class="grid">
        <div><label>MERIT REWARD TYPE</label><select name="meritId">${e.currencies.map((c) => `<option value="${esc(c.id)}" ${c.id === (e.scoring?.meritId ?? 'merit') ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div><label>CREDITS REWARD TYPE</label><select name="creditsId">${e.currencies.map((c) => `<option value="${esc(c.id)}" ${c.id === (e.scoring?.creditsId ?? 'chits') ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      </div>
      <p class="muted">MERIT: difficulty + risk + strategic value + initiative (0–2 each). Total ${MERIT_TABLE.map(([min, m], i) => `${min}${MERIT_TABLE[i + 1] ? `–${MERIT_TABLE[i + 1][0] - 1}` : '+'} → ${m}`).join(', ')}.
        CREDITS: ${Object.entries(BENEFIT_TIERS).map(([k, v]) => `${k} ${v}`).join(', ')}. Hand-written missions and other reward types use the table above.</p>
      <h3>RANKS${q('ranks')}</h3>
      <label><input type="checkbox" name="ranksOn" ${e.ranks.enabled ? 'checked' : ''}> RANKS ON, BASED ON
        <select name="rankCurrency" style="width:auto"><option value="${MISSIONS}" ${e.ranks.currencyId === MISSIONS ? 'selected' : ''}>${esc(MISSIONS_NAME.toUpperCase())}</option>${e.currencies.map((c) => `<option value="${esc(c.id)}" ${c.id === e.ranks.currencyId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label>RANK LIST — ONE PER LINE: AMOUNT NEEDED, NAME</label>
      <textarea name="ranks">${esc(e.ranks.levels.map((l) => `${l.min}, ${l.name}`).join('\n'))}</textarea>
      <button type="button" data-action="ranks-default">↺ USE DEFAULT RANKS (ONE PER MISSION)</button>
      <h3>LIMITS${q('limits')}</h3>
      <label>MAX ACTIVE MISSIONS PER CONTRACTOR</label><input class="num" type="number" min="1" max="20" name="maxActive" value="${s.maxActivePerContractor}">
      <label>EVENT NAME</label><input name="eventName" value="${esc(s.eventName)}">
      <button class="primary" type="submit">SAVE SETTINGS</button>
    </form>`)}
    ${karmaPanel(s)}
    ${!dev() ? '' : `${fold('set-perms', false, `PERMISSIONS${q('permissions')}`, '<p class="muted">What BASIC and DIRECTOR mode may do and see, page by page, has its own page.</p><a class="btn" href="#/permissions">⚿ OPEN PERMISSIONS ▸</a>')}
    ${fold('set-merge', false, `SOUVENIR MERGE${q('merge')}`, '<p class="muted">After the event: load every terminal\'s backup file and make one combined souvenir per player.</p><a class="btn" href="#/merge">⇄ OPEN SOUVENIR MERGE ▸</a>')}${settingsFilePanel()}${updatesPanel(held)}${defaultsPanel()}
    ${fold('set-restore', false, `RESTORE FROM BACKUP${q('backup')}`, `
      <button data-action="tablet-move">ⓘ MOVING DATA BETWEEN TABLETS</button>
      <label>RESTORE FROM A BACKUP FILE (REPLACES ${{ live: 'LIVE', training: 'TRAINING', demo: 'DEMO' }[store.env]} RECORDS)</label>
      <input type="file" accept=".json,application/json" data-input="restore">
      <div id="restore-preview"></div>`)}
    ${fold('set-kiosk', false, 'KIOSK MODE (APP PINNING)', `<p>Lock the tablet to the terminal so contractors can't leave it.</p>
      <button data-action="kiosk-help">ⓘ HOW TO TURN KIOSK MODE ON AND OFF</button>`)}
    ${fold('set-newevent', false, `START NEW EVENT${q('newevent')}`, `
      <p>Saves a backup first, then clears contractors, assignments, rewards, finished bounties, the War Plan and [CLASSIFIED] records. Keeps the mission board, the Codex and all settings.
        Look at the <a href="#/summary">EVENT SUMMARY</a> first. It's cleared too.</p>
      <button class="warn" data-action="new-event">START NEW EVENT…</button>
      ${training ? '<button class="danger" data-action="wipe-training">ERASE ALL TRAINING DATA</button>' : ''}`, 'warn')}
    <div id="diagnostics">${diagnosticsPanel()}</div>
    ${dataLocationsPanel()}${factoryPanel()}`}${backupLast}
    <p class="muted">ECT-001 · APP VERSION ${APP_VERSION} · DATABASE ${store.env.toUpperCase()} · <a href="#/about">ABOUT THIS TERMINAL</a></p>`;
}

// ---------------- end-of-event summary ----------------
async function eventStats(s) {
  const [cs, ms, as, ls] = await Promise.all(['contractors', 'missions', 'assignments', 'ledger'].map((n) => store.all(n)));
  const count = (st) => as.filter((a) => a.status === st).length;
  const approved = as.filter((a) => a.status === 'approved');
  const callsign = Object.fromEntries(cs.map((c) => [c.id, c.callsign]));
  const tally = (list, keyFn) => {
    const t = {};
    for (const x of list) { const k = keyFn(x); t[k] = (t[k] || 0) + 1; }
    return Object.entries(t).sort((a, b) => b[1] - a[1]);
  };
  const minutes = approved.filter((a) => a.reviewedAt && !a.bounty) // bounties are paid on the spot
    .map((a) => (new Date(a.reviewedAt) - new Date(a.assignedAt)) / 60000);
  const decided = approved.length + count('failed');
  const given = totalsPromised(ls);
  const owed = {};
  for (const e of ls) if (e.physical && !e.paidAt && !e.reversed) owed[e.currencyId] = (owed[e.currencyId] || 0) + e.amount;
  return {
    event: s.eventName,
    contractors: cs.length,
    tookPart: new Set(as.flatMap((a) => [a.contractorId, a.completedBy].filter(Boolean))).size,
    finishedOne: new Set(approved.map((a) => a.completedBy ?? a.contractorId)).size,
    published: ms.length,
    generated: ms.filter((m) => m.generation && !m.chain).length,
    written: ms.filter((m) => !m.generation && !m.chain).length,
    chainParts: ms.filter((m) => m.chain).length,
    assignments: as.length,
    approved: approved.length,
    failed: count('failed'),
    canceled: count('cancelled'),
    active: count('assigned'),
    successRate: decided ? Math.round((approved.length / decided) * 100) : null,
    avgMinutes: minutes.length ? Math.round(minutes.reduce((a, b) => a + b, 0) / minutes.length) : null,
    chainsFinished: approved.filter((a) => a.snapshot.chain && a.snapshot.chain.step + 1 === a.snapshot.chain.total).length,
    rewards: s.economy.currencies.filter((c) => given[c.id] || owed[c.id])
      .map((c) => ({ name: c.name, given: given[c.id] || 0, owed: owed[c.id] || 0, physical: c.physical })),
    byCategory: tally(approved, (a) => a.snapshot.category),
    byDay: tally(approved.filter((a) => a.reviewedAt), (a) => new Date(a.reviewedAt).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })),
    top: tally(approved, (a) => a.completedBy ?? a.contractorId).slice(0, 5).map(([id, n]) => [callsign[id] ?? id, n]),
    ...(() => {
      const held = cs.map((c) => [c, commendationsFor(c, as, ls, s.economy)]).filter(([, h]) => h.length);
      return {
        commendations: held.reduce((n, [, h]) => n + h.length, 0),
        commended: held.sort((a, b) => b[1].length - a[1].length).slice(0, 5).map(([c, h]) => [c.callsign, h.length]),
        commonest: tally(held.flatMap(([, h]) => h), (h) => h.name).slice(0, 5),
      };
    })(),
  };
}

function summaryText(st) {
  return [
    `ENCLAVE COMMAND TERMINAL: EVENT SUMMARY (${st.event})`,
    `Generated ${new Date().toLocaleString()}`,
    '',
    `Contractors registered: ${st.contractors} (${st.tookPart} took a mission, ${st.finishedOne} completed at least one)`,
    `Missions published: ${st.published} (${st.generated} generated, ${st.written} hand-written, ${st.chainParts} chain parts)`,
    `Assignments: ${st.assignments} (completed ${st.approved}, failed ${st.failed}, canceled ${st.canceled}, still active ${st.active})`,
    `Success rate: ${st.successRate ?? '—'}%   Average time to complete: ${st.avgMinutes ?? '—'} min   Chain stories finished: ${st.chainsFinished}`,
    '',
    'Rewards:',
    ...(st.rewards.length ? st.rewards.map((r) => `  ${r.name}: ${r.given} given${r.physical ? `, ${r.owed} still owed` : ' (recorded only)'}`) : ['  none']),
    '',
    `Completed by category: ${st.byCategory.map(([k, n]) => `${k} ${n}`).join(', ') || '—'}`,
    `Completed by day: ${st.byDay.map(([k, n]) => `${k} ${n}`).join(', ') || '—'}`,
    `Most active contractors: ${st.top.map(([k, n]) => `${k} (${n})`).join(', ') || '—'}`,
    `Commendations: ${st.commendations}. Most commended: ${st.commended.map(([k, n]) => `${k} (${n})`).join(', ') || '—'}`,
    `Most common commendations: ${st.commonest.map(([k, n]) => `${k} ${n}`).join(', ') || '—'}`,
  ].join('\n');
}

async function summary(view, s) {
  const st = await eventStats(s);
  const stat = (n, label) => `<div class="stat"><div class="n">${n}</div>${label}</div>`;
  const list = (rows, empty) => (rows.length ? `<ul>${rows.map(([k, n]) => `<li>${esc(k)}: <b>${n}</b></li>`).join('')}</ul>` : `<p class="muted">${empty}</p>`);
  view.innerHTML = `
    <h1>&gt; EVENT SUMMARY: ${esc(st.event)}${q('summary')}</h1>
    <div class="grid">
      ${stat(st.contractors, 'CONTRACTORS REGISTERED')}
      ${stat(st.approved, 'MISSIONS COMPLETED')}
      ${stat(st.successRate == null ? '—' : `${st.successRate}%`, 'SUCCESS RATE')}
      ${stat(st.avgMinutes == null ? '—' : `${st.avgMinutes}m`, 'AVG TIME TO COMPLETE')}
    </div>
    <div class="panel"><h2>PARTICIPATION</h2><ul>
      <li>${st.tookPart} of ${st.contractors} contractors took a mission; ${st.finishedOne} completed at least one.</li>
      <li>Missions published: <b>${st.published}</b> (${st.generated} generated, ${st.written} hand-written, ${st.chainParts} chain parts).</li>
      <li>Assignments: <b>${st.assignments}</b>: completed ${st.approved}, failed ${st.failed}, canceled ${st.canceled}, still active ${st.active}.</li>
      <li>Chain stories finished: <b>${st.chainsFinished}</b>.</li></ul></div>
    <div class="panel"><h2>REWARDS</h2>
      ${st.rewards.length ? `<ul>${st.rewards.map((r) => `<li>${esc(r.name)}: <b>${r.given}</b> given${r.physical ? (r.owed ? ` · <span class="caution">${r.owed} STILL OWED</span>` : ' · all handed over') : ' (recorded only)'}</li>`).join('')}</ul>` : '<p class="muted">NONE YET.</p>'}</div>
    <div class="grid">
      <div class="panel"><h2>COMPLETED BY CATEGORY</h2>${list(st.byCategory, 'NONE YET.')}</div>
      <div class="panel"><h2>COMPLETED BY DAY</h2>${list(st.byDay, 'NONE YET.')}</div>
      <div class="panel"><h2>MOST ACTIVE</h2>${list(st.top, 'NONE YET.')}</div>
    </div>
    <div class="grid">
      <div class="panel"><h2>MOST COMMENDED</h2>${list(st.commended, 'NONE YET.')}</div>
      <div class="panel"><h2>COMMENDATIONS AWARDED (${st.commendations})</h2>${list(st.commonest, 'NONE YET.')}</div>
    </div>
    <button class="primary" data-action="copy-summary">COPY SUMMARY</button>
    <button data-action="save-summary">SAVE SUMMARY FILE</button>`;
}

// ---------------- about (out of character: version, credit, notices) ----------------
// The developer's own name, by their choice (2026-12-07).
const DEVELOPER = 'HOUSTON HART';
async function about(view) {
  // .no-immerse: the Immersion Filter must not reword the notices (they name real companies on purpose).
  view.innerHTML = `<div class="no-immerse">
    <h1>&gt; ABOUT THIS TERMINAL${q('about')}</h1>
    <div class="panel">
      <h2>ENCLAVE COMMAND TERMINAL (ECT-001)</h2>
      <p>APP VERSION ${esc(APP_VERSION)} · DATABASE ${esc(store.env.toUpperCase())} · MISSION GENERATOR ${GENERATOR_VERSION}</p>
      <p><button type="button" class="plain" data-action="dev-credit">DEVELOPED BY ${DEVELOPER}</button></p>
      <p>© 2026 ${DEVELOPER}. ALL RIGHTS RESERVED.</p>
    </div>
    <div class="panel">
      <h2>FAN PROJECT NOTICE</h2>
      <p>Fan-made for an airsoft role-play event. Fallout and related names belong to their owners. This terminal is not affiliated with or endorsed by Bethesda, Ballahack Airsoft or the REV organizers.</p>
    </div>
    <div class="panel">
      <h2>CREDITS</h2>
      <ul>
        <li><b>Text:</b> the tablet's own built-in fonts.</li>
        <li><b>Sounds:</b> made in code by the terminal. No recordings are used.</li>
        <li><b>Icons and insignia:</b> drawn for this terminal.</li>
        <li><b>Field map:</b> the image belongs to Ballahack Airsoft. It is downloaded from their website only when GET MAP is pressed on the MAP tab, and kept only on this tablet.</li>
        <li><b>Testing:</b> fake-indexeddb (Apache-2.0 license), used only to test the terminal on a computer. It is not part of the app.</li>
      </ul>
    </div>
    <p><a class="btn" href="#/settings">◂ SETTINGS</a> <a class="btn" href="#/help">HELP</a></p></div>`;
}

async function help(view) {
  view.innerHTML = `
    <h1>&gt; HELP AND INSTRUCTIONS</h1>
    <div class="panel" data-tour-panel><h2>TUTORIAL${q('tutorial')}</h2>${tourChoices()}</div>
    ${fold('help-five', true, 'THE FIVE THINGS YOU DO', `
      <ol>
        <li><b>REGISTER</b> — CONTRACTORS tab. Type a callsign, press REGISTER. They get an ID (CTR-0001…) to find them by.</li>
        <li><b>MAKE A MISSION</b> — MISSIONS tab. Press GENERATE, read it, press PUBLISH (or REGENERATE).</li>
        <li><b>ASSIGN</b> — ASSIGN tab. Pick contractor and mission, CONFIRM. Read the briefing to them.</li>
        <li><b>REVIEW</b> — When they come back with their deliverable, REVIEW tab. Check the list, press APPROVE or FAILED. Not done yet? Leave it open.</li>
        <li><b>PAY</b> — REWARDS tab. Hand over what's owed, press MARK PAID.</li>
      </ol>
      <p class="muted">Not sure what a section does? Tap the <b>?</b> next to its heading. No ? showing? Turn on HELP MARKERS under SETTINGS → DISPLAY.</p>`)}
    ${fold('help-more', false, 'BOUNTIES, RANKS, INTEL AND THE WAR PLAN', `
      <ul>
        <li><b>Open bounty:</b> nobody signs up. First person to deliver gets CASH IN on the MISSIONS tab.</li>
        <li><b>Ranked mission:</b> assigned on the ASSIGN tab to someone with the rank. If a thief delivers it, pick them under COMPLETED BY on the REVIEW tab.</li>
        <li><b>Intel mission:</b> when one is approved, type what was learned. It waits in the Codex inbox until it is accepted in DIRECTOR or Developer Mode.</li>
        <li><b>No repeats:</b> the generator never makes the same core mission twice in an event unless ALLOW REPEATS is ticked.</li>
        <li><b>War Plan</b> (in DIRECTOR mode, under the WAR PLAN tab): enter this year's victory items, supplies, rivals and targets, and missions are built around them.</li>
      </ul>`)}
    ${fold('help-data', false, 'KEEPING DATA SAFE', `
      <ul>
        <li>Everything saves the moment you press a button. Closing the app is fine.</li>
        <li>Press SAVE BACKUP every 2 hours and at the end of each day. Files go to Downloads.</li>
        <li>Clearing the browser's site data, or uninstalling the app, ERASES records. Backups are the only protection.</li>
        <li>Practicing? Use SETTINGS → ENTER TRAINING SIMULATION. The bright SIMULATION bar means nothing you do counts.</li>
      </ul>`)}
    ${fold('help-glossary', false, 'GLOSSARY', `
      <ul>
        <li><b>Contractor</b> — a player who takes Enclave missions.</li>
        <li><b>Deliverable</b> — the thing they hand back as proof.</li>
        <li><b>Open bounty</b> — anyone can do it; whoever delivers first is paid on the spot.</li>
        <li><b>Ranked mission</b> — assigned to a contractor who holds the listed rank or higher.</li>
        <li><b>Chain mission</b> — a story in parts; finishing one part unlocks the next for that player.</li>
        <li><b>Owed</b> — earned but not yet physically handed over.</li>
        <li><b>Recorded only</b> — a reward like Merit that is tracked, not handed over.</li>
        <li><b>Leaderboard</b> — top contractors by missions, rewards, rank, bounties, commendations and S.P.E.C.I.A.L.: CONTRACTORS → ★ LEADERBOARD.</li>
        <li><b>Testing</b> — the G.O.A.T. (gives a S.P.E.C.I.A.L. score) and the CDC health screening (gives a joke diagnosis). Pick the contractor first; results go on their service record.</li>
        <li><b>About</b> — version, credits and notices: <a href="#/about">ABOUT THIS TERMINAL</a>.</li>
        <li><b>Access mode</b> — BASIC needs no code: use it when someone else holds the tablet. DIRECTOR is your own mode, with your DIRECTOR code: it reveals what is marked [CLASSIFIED] and runs the operation. The same code opens any tab with a padlock. Closing the app returns to BASIC.</li>
      </ul>`)}`;
}

// ---------------- diagnostics hooks ----------------
async function timeScreens() {
  const s = await store.settings();
  const out = {};
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1000px;visibility:hidden';
  document.body.appendChild(host);
  try {
    for (const [k, fn] of Object.entries({ home, contractors, missions, assign, review, ledger, settings })) {
      const t = performance.now();
      await fn(host, s, '');
      void host.offsetHeight; // force layout so the timing includes it
      out[k] = Math.round(performance.now() - t);
    }
  } finally { host.remove(); }
  return out;
}
async function recordCounts() {
  const [c, m, a, l] = await Promise.all(['contractors', 'missions', 'assignments', 'ledger'].map((n) => store.all(n)));
  return { env: store.env.toUpperCase(), text: `${c.length} contractors, ${m.length} missions, ${a.length} assignments, ${l.length} ledger entries` };
}
async function doBenchmark() {
  const m = openModal('<h2>DIAGNOSTICS RUNNING</h2><p id="bench-msg">STARTING…</p><p class="muted">About 20 seconds. Do not touch the screen.</p>');
  const progress = (msg) => { const el = $('#bench-msg', m); if (el) el.textContent = msg; };
  try {
    const report = await runBenchmark({
      version: APP_VERSION,
      lookSummary,
      progress,
      counts: recordCounts,
      timeScreens,
      setEffects: (v) => applyLook({ scan: v.scan, glow: v.glow, roll: v.roll, curve: v.curve, damage: v.damage, dust: v.dust, distortion: v.distortion, wave: v.wave }),
      restoreEffects: () => applyLook(),
    });
    prefs.set('lastbench', JSON.stringify(report));
    toast(report.recommended ? `DIAGNOSTICS COMPLETE. RECOMMENDED GRAPHICS: ${GRAPHICS_PRESETS[report.recommended].label}.` : 'DIAGNOSTICS COMPLETE. THE GRAPHICS TEST WAS INTERRUPTED: RUN IT AGAIN.');
  } finally {
    closeModal();
    await render();
    $('#diagnostics')?.scrollIntoView();
  }
}
function reportText(kind) {
  if (kind === 'battery') return formatBatteryLog();
  try { return formatReport(JSON.parse(prefs.get('lastbench', 'null'))); } catch { return ''; }
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('COPIED. PASTE IT INTO YOUR MESSAGE TO CLAUDE.');
  } catch {
    showMessage('COPY THIS TEXT', `<textarea readonly style="min-height:40vh">${esc(text)}</textarea><p class="muted">Press and hold inside the box, choose Select all, then Copy.</p>`);
  }
}
function downloadFile(name, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// Re-draw the screen but keep the panel the user was working in at the same spot.
async function rerenderKeep(sel) {
  const before = $(sel)?.getBoundingClientRect().top;
  await render();
  const el = $(sel);
  if (el && before != null) window.scrollBy(0, el.getBoundingClientRect().top - before);
}

// ---------------- tutorial ----------------
// Two guided tours (src/tutorial.js), one at a time. Saved on this tablet as
// prefs 'tour' (which one) and 'tour-step'. The box sits outside #app, so page
// redraws keep it; it scrolls to a step only once, so using the page while the
// tour is open never jumps back.
let shownPage = 'home'; // the page render() actually drew (a refused page draws COMMAND)
let tourShown = '';
const tourKind = () => (TOURS[prefs.get('tour', '')] ? prefs.get('tour', '') : '');
const PAGE_LABELS = { leaderboard: 'LEADERBOARD', summary: 'EVENT SUMMARY' };
function tourState() {
  const kind = tourKind();
  const steps = kind ? tourSteps(kind, can, pageOf) : [];
  if (!steps.length) return null;
  const i = clampStep(Number(prefs.get('tour-step', 0)), steps.length);
  return { kind, steps, i, step: steps[i] };
}
function tourOff() {
  prefs.del('tour');
  prefs.del('tour-step');
  drawTour();
}
// Go to the current step's page (the page change draws the tour), or redraw the box here.
function tourGo() {
  const t = tourState();
  tourShown = '';
  if (t && shownPage !== t.step.page) { location.hash = `#/${t.step.page}`; return undefined; }
  return drawTour();
}
function drawTour() {
  document.querySelectorAll('.tour-target').forEach((el) => el.classList.remove('tour-target'));
  const t = tourState();
  document.documentElement.classList.toggle('touring', !!t);
  if (!t) { $('#tour')?.remove(); tourShown = ''; return; }
  const { kind, steps, i, step } = t;
  const here = shownPage === step.page;
  const label = PAGE_LABELS[step.page] ?? NAV.find(([id]) => id === step.page)?.[1] ?? step.page.toUpperCase();
  let box = $('#tour');
  if (!box) {
    box = document.createElement('div');
    box.id = 'tour';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Tutorial');
    document.body.appendChild(box);
  }
  box.innerHTML = `<div class="tour-head"><span>${esc(TOURS[kind].label)} · STEP ${i + 1} OF ${steps.length}</span><button class="txt" data-action="tour-end">END TOUR ✕</button></div>
    <h2>${esc(step.title)}</h2><p>${esc(step.text)}</p>${step.warn ? `<p class="caution"><b>${esc(step.warn)}</b></p>` : ''}
    <div class="row">${i ? '<button data-action="tour-back">◂ BACK</button>' : ''}${here ? '' : `<button data-action="tour-go">GO TO ${esc(label)} ▸</button>`}<button class="primary" data-action="tour-next">${i === steps.length - 1 ? 'FINISH ✓' : 'NEXT ▸'}</button></div>`;
  if (!here) return;
  const el = (step.target ?? []).map((sel) => { try { return $(sel); } catch { return null; } }).find((e) => e && e.getClientRects().length);
  if (!el) return;
  el.classList.add('tour-target');
  for (let d = el.closest('details'); d; d = d.parentElement?.closest('details')) { // closed drop-downs around it, and itself
    if (d.open) continue;
    d.dataset.was = ''; // opened for the tour only: not remembered
    d.addEventListener('toggle', () => delete d.dataset.was, { once: true });
    d.open = true;
  }
  const key = `${kind}:${i}`;
  if (tourShown !== key) { tourShown = key; el.scrollIntoView({ block: 'start' }); }
}
// The two switches and what each tour covers (HELP and SETTINGS).
function tourChoices() {
  return `<ul>${TOUR_KINDS.map((k) => `<li><b>${TOURS[k].label}</b> (${tourSteps(k, can, pageOf).length} STEPS): ${esc(TOURS[k].note)}</li>`).join('')}</ul>
    ${TOUR_KINDS.map((k) => `<button data-action="tour" data-id="${k}" class="${tourKind() === k ? 'selected primary' : ''}">${TOURS[k].label}: ${tourKind() === k ? 'ON' : 'OFF'}</button>`).join('')}`;
}
const tutorialPanel = () => fold('set-tutorial', false, `TUTORIAL${q('tutorial')}`, `<div data-tour-panel>${tourChoices()}</div>`);

// ---------------- events ----------------
async function onSubmit(ev) {
  const form = ev.target.closest('form[data-form]');
  if (!form) return;
  ev.preventDefault();
  const fd = Object.fromEntries(new FormData(form));
  const kind = form.dataset.form;
  if (refused(needForForm(kind))) { toast('ACCESS DENIED.', true); return; }
  if (kind === 'register-terminal') { await guard(() => saveTerminalRegistration(fd)); return; }
  if (kind.startsWith('test-input-')) { await guard(() => saveEnteredResult(kind.slice(11), fd)); return; }
  if (kind === 'operator') {
    await guard(async () => {
      const o = cleanOperator(fd);
      prefs.set('operator', JSON.stringify(o));
      store.department = department();
      toast(`OPERATOR: ${operatorLine(o)} · ${department().name}`);
      await render();
    });
    return;
  }
  await guard(async () => {
    if (kind === 'register') {
      const look = chosenLook(fd);
      if (!look) return;
      const c = await store.registerContractor({ ...fd, ...look });
      toast(`CONTRACTOR ${c.id} REGISTERED: ${c.callsign}`);
      location.hash = `#/contractor/${encodeURIComponent(c.id)}`;
      return;
    }
    if (kind === 'contractor-karma') {
      const id = form.dataset.id;
      const c = await store.get('contractors', id);
      const now = contractorKarma(id, await store.all('assignments'), { adjust: c?.karmaAdjust });
      const target = fd.level ? levelScore(fd.level) : Math.round(Number(fd.points));
      if (!Number.isFinite(target)) throw new Error('ENTER A NUMBER OF KARMA POINTS.');
      await store.editContractor(id, { karmaAdjust: target - now.earned });
      toast(`KARMA SET TO ${signed(target)}.`);
      return render();
    }
    if (kind === 'karma-setup') {
      const s = await store.settings();
      const old = cleanKarma(s.karma);
      const values = { ...old.values };
      for (const [k, v] of Object.entries(fd)) if (k.startsWith('v-')) values[k.slice(2)] = v;
      const next = cleanKarma({ levels: old.levels.map((l, i) => ({ title: fd[`title-${i}`] ?? l.title, max: fd[`max-${i}`] ?? l.max })), theft: fd.theft, values });
      s.karma = storedKarma(next);
      await store.saveSettings(s);
      toast('KARMA SETTINGS SAVED.');
      return render();
    }
    if (kind === 'contractor-edit') {
      const s = await store.settings();
      const c = await store.get('contractors', form.dataset.id);
      const earned = rankTotal(s.economy, balances(await store.all('ledger'))[form.dataset.id]);
      const level = s.economy.ranks?.levels?.[Number(fd.rank)];
      const rankAdjust = fd.rank === 'auto' ? 0 : fd.rank && level ? level.min - earned : undefined;
      const saved = await store.editContractor(form.dataset.id, { callsign: fd.callsign, affiliation: fd.affiliation, newId: fd.newId, rankAdjust });
      toast(`PROFILE SAVED: ${saved.callsign} (${saved.id})${saved.id !== c?.id ? `, WAS ${c?.id}` : ''}.`);
      if (saved.id !== form.dataset.id) location.hash = `#/contractor/${encodeURIComponent(saved.id)}`;
      else await render();
      return;
    }
    if (kind === 'contractor-notes') {
      await store.updateContractor(form.dataset.id, { notes: fd.notes, location: fd.location });
      toast('NOTES AND LOCATION SAVED.');
      await render();
      return;
    }
    if (kind === 'generate') {
      prefs.set('genfilter', JSON.stringify(fd));
      return doGenerate(fd);
    }
    if (kind === 'manual') {
      const m = await store.createMission({ ...fd, ...parseAccess(fd.access), verification: fd.verification.split('\n'), karma: Number(fd.karma) || 0 });
      toast(`${m.id} PUBLISHED.`);
      return render();
    }
    if (kind === 'assign') {
      const a = await store.assign(fd.missionId, fd.contractorId, { override: can('override') && !!fd.override, by: operatorLine(operator()) });
      const c = await store.get('contractors', a.contractorId);
      await render();
      $('#briefing').innerHTML = briefingHtml(a, c, (await store.settings()).economy);
      await drawRefs($('#briefing'));
      $('#briefing').scrollIntoView();
      toast('CONTRACT AUTHORIZATION CONFIRMED.');
      return;
    }
    if (kind === 'assign-here') {
      const a = await store.assign(form.dataset.mission, fd.contractorId, { override: can('override') && !!fd.override, by: operatorLine(operator()) });
      const c = await store.get('contractors', a.contractorId);
      const { economy } = await store.settings();
      await render();
      const m = showMessage('BRIEFING', briefingHtml(a, c, economy));
      m.querySelector('.box').classList.add('wide');
      await drawRefs(m);
      toast('CONTRACT AUTHORIZATION CONFIRMED.');
      return;
    }
    if (kind.startsWith('annex-') && annexOpen()) return annexSubmit(kind, fd);
    if (kind === 'economy') return saveEconomy(form);
    if (kind === 'warplan' && canPlan()) {
      const s = await store.settings();
      s.warPlan = planFromForm(fd);
      await store.saveSettings(s);
      toast('WAR PLAN SAVED. NEW MISSIONS WILL FOLLOW IT.');
      await render();
      window.scrollTo(0, 0);
    }
  });
}

// Puts a new proposal in the draft box with who can do it. ANY: about half of
// the missions that can be bounties become bounties.
function setDraft(m, s, access) {
  const open = access === 'open' || (!access && canBeBounty(m) && m.generation.seed % 2 === 0);
  draft = Object.assign(m, open ? parseAccess('open') : parseAccess(suggestedMinRank(s.economy, m.difficulty)));
}

const genOptions = (fd, base) => ({
  ...base,
  category: CATEGORIES.includes(renameCategory(fd.category)) ? renameCategory(fd.category) : undefined, // a kind that no longer exists is ignored
  difficulty: fd.difficulty || undefined,
  maxMinutes: fd.maxMinutes ? Number(fd.maxMinutes) : undefined,
  selfContained: !!fd.selfContained,
  bountyOnly: fd.access === 'open',
  allowRepeats: !!fd.allowRepeats,
});

async function doGenerate(fd) {
  const s = await store.settings();
  const opts = { ...genOptions(fd, await store.generatorOptions()), recentTemplateIds: s.recentTemplateIds };
  // REGENERATE should offer something different from what is on screen, if anything is left.
  const skip = draft && coreKeyOf(draft);
  let r = generateMission({ ...opts, used: skip ? new Set([...opts.used, skip]) : opts.used });
  if (r.error && skip) r = generateMission(opts);
  if (r.error) { toast(r.error, true); return; }
  setDraft(r.mission, s, fd.access);
  await render();
  $('#draft').scrollIntoView();
}


async function saveEconomy(form) {
  const s = await store.settings();
  const fd = new FormData(form);
  const e = structuredClone(s.economy);
  e.currencies.forEach((c, i) => {
    c.enabled = fd.get(`on-${i}`) === 'on';
    c.physical = fd.get(`phys-${i}`) === 'on';
    c.name = String(fd.get(`name-${i}`) || c.name).trim();
    for (const d of ['easy', 'standard', 'hard']) c.amounts[d] = Number(fd.get(`amt-${i}-${d}`));
    const b = String(fd.get(`budget-${i}`) ?? '').trim();
    e.budget[c.id] = b === '' ? null : Number(b);
  });
  e.scoring = { enabled: fd.get('scoringOn') === 'on', meritId: fd.get('meritId'), creditsId: fd.get('creditsId') };
  e.ranks.enabled = fd.get('ranksOn') === 'on';
  e.ranks.currencyId = fd.get('rankCurrency');
  e.ranks.levels = String(fd.get('ranks')).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [min, ...rest] = l.split(',');
    return { min: Number(min), name: rest.join(',').trim().toUpperCase() };
  });
  e.preset = 'custom';
  for (const [id, p] of Object.entries(PRESETS)) {
    const on = e.currencies.filter((c) => c.enabled).map((c) => c.id).sort().join();
    if (on === [...p.enabled].sort().join()) e.preset = id;
  }
  s.economy = e;
  s.maxActivePerContractor = Math.max(1, Number(fd.get('maxActive')) || 1);
  s.eventName = String(fd.get('eventName') || s.eventName).trim();
  await store.saveSettings(s);
  toast('SETTINGS SAVED. NEW ASSIGNMENTS USE THE NEW REWARDS; EXISTING ONES KEEP THEIR PROMISE.');
  render();
}

async function onChange(ev) {
  const t = ev.target;
  if (refused(needForInput(t.dataset.input)) || offPage(pageForInput(t.dataset.input))) { toast('ACCESS DENIED.', true); return; }
  if (t.dataset.input === 'perm') {
    if (!dev()) return;
    const [mode, id] = t.dataset.id.split('|');
    prefs.set('perms', JSON.stringify(withTick(perms(), mode, id, t.checked)));
    toast('PERMISSIONS SAVED.');
    return;
  }
  if (t.dataset.input === 'pageperm') {
    if (!dev()) return;
    const [mode, id] = t.dataset.id.split('|');
    prefs.set('pages', JSON.stringify(withPage(pagesSaved(), mode, id, t.value)));
    toast(`${TIERS[mode]}: ${PAGES.find((p) => p.id === id)?.label} ${PAGE_CHOICES[t.value]}.`);
    return;
  }
  if (t.dataset.input === 'devswitch') {
    if (!dev()) return;
    const id = t.dataset.id;
    if (!['directoropen', 'agendagen'].includes(id)) return;
    prefs.set(id, t.checked ? 'on' : 'off');
    store.agenda = agendaInMissions();
    toast(`${id === 'directoropen' ? 'DIRECTOR MODE WITHOUT A CODE' : 'THE AGENDA SHAPES GENERATED MISSIONS'}: ${t.checked ? 'ON' : 'OFF'}.`);
    return rerenderKeep('#perms');
  }
  if (t.dataset.input === 'genon' || t.dataset.input === 'genmix') {
    if (!dev()) return;
    const [dept, cat] = t.dataset.id.split('|');
    const change = t.dataset.input === 'genon' ? { dept, on: t.checked } : { dept, cat, mix: Number(t.value) };
    prefs.set('genconfig', JSON.stringify(withGen(genConfig(), change)));
    store.department = department();
    toast('MISSION GENERATION SAVED.');
    return rerenderKeep('#gen');
  }
  if (t.dataset.input === 'chainperm') {
    if (!dev()) return;
    const [mode, id] = t.dataset.id.split('|');
    prefs.set('chainperm', JSON.stringify(withChain(chainsSaved(), mode, id, t.checked)));
    toast('CHAIN MISSIONS SAVED.');
    return;
  }
  if (t.dataset.input?.startsWith('merge-')) {
    if (!dev()) return;
    const k = t.dataset.id;
    if (t.dataset.input === 'merge-files') { await mergeFilesChosen([...t.files]); return; }
    if (t.dataset.input === 'merge-label') mergeState.files[Number(k)].label = t.value.trim().slice(0, 60) || `TERMINAL ${Number(k) + 1}`;
    if (t.dataset.input === 'merge-name') mergeState.names[k] = t.value;
    if (t.dataset.input === 'merge-use') { if (t.checked) mergeState.out.delete(k); else mergeState.out.add(k); }
    await rerenderKeep('#merge');
    return;
  }
  if (t.dataset.input === 'plan-file') {
    if (!canPlan() || !t.files[0]) return;
    await guard(async () => previewPlanFile(await t.files[0].text()));
    return;
  }
  if (t.dataset.input === 'settings-file') {
    if (!dev() || !t.files[0]) return;
    await guard(async () => previewSettingsFile(await t.files[0].text()));
    return;
  }
  if (t.dataset.input === 'csearch') { prefs.set('csearch', t.value); render(); }
  const soundKey = { 'sound-volume': 'volume', 'sound-hum': 'humVolume', 'sound-crunch': 'crunch' }[t.dataset.input];
  if (soundKey) {
    const ss = soundSettings();
    ss[soundKey] = Number(t.value);
    saveSoundSettings(ss);
    if (soundKey !== 'humVolume') play('confirm', { force: true });
    rerenderKeep('#sounds');
  }
  if (t.dataset.input === 'example-cat') { exampleSeen = new Set(); await showExample(); return; }
  if (t.dataset.input === 'distortion') { prefs.set('distortion', Number(t.value)); applyLook(); await rerenderKeep('#distortion'); return; }
  if (t.dataset.input === 'wave') { prefs.set('wave', Number(t.value)); applyLook(); await rerenderKeep('#wave'); pageWave(); return; }
  if (t.dataset.input === 'example-access' && example) { Object.assign(example, parseAccess(t.value)); return; }
  if (t.dataset.input === 'draft-access' && draft) {
    Object.assign(draft, parseAccess(t.value));
    await rerenderKeep('#draft');
    return;
  }
  if (t.dataset.input === 'mission-access') {
    await guard(async () => {
      const m = await store.setMissionAccess(t.dataset.id, parseAccess(t.value));
      toast(`${m.id}: ${accessLabel(m, (await store.settings()).economy)}`);
      await render();
    });
    return;
  }
  if (['contractorId', 'override', 'missionId'].includes(t.name) && t.closest('form[data-form="assign"]')) { markEligible(t.form); showPreview(t.form); }
  if (t.name === 'override' && t.closest('form[data-form="assign-here"]')) {
    for (const o of t.form.elements.contractorId.querySelectorAll('option[data-low]')) o.disabled = !t.checked;
    if (t.form.elements.contractorId.selectedOptions[0]?.disabled) t.form.elements.contractorId.value = '';
  }
  if (t.dataset.input === 'codexsearch') { codexSearch = t.value; await render(); return; }
  if (t.dataset.input === 'codexfile' && t.files[0]) {
    await guard(async () => {
      let payload;
      try { payload = JSON.parse(await t.files[0].text()); } catch { throw new Error('FILE IS NOT A CODEX FILE.'); }
      const r = await importCodex(payload);
      toast(`CODEX LOADED: ${r.added} ADDED, ${r.updated} UPDATED, ${r.unchanged} ALREADY CURRENT${r.skipped ? `, ${r.skipped} SKIPPED` : ''}.`);
      await render();
    });
    return;
  }
  if (t.dataset.input === 'mapfile' && t.files[0]) {
    await guard(async () => {
      const f = t.files[0];
      if (!f.type.startsWith('image/')) throw new Error('THAT FILE IS NOT AN IMAGE.');
      await saveMap(f, `file: ${f.name}`);
      // Waypoints are spots on the old picture: they would land in the wrong places on a new one.
      if (waypoints().length && await confirmBox('CLEAR THE WAYPOINTS?', '<p>The waypoints were placed on the old map, so on the new one they would point to the wrong places.</p>', 'CLEAR WAYPOINTS')) saveWaypoints([]);
      toast('MAP SAVED ON THIS TABLET.');
      await render();
    });
    return;
  }
  if (t.dataset.input === 'autosave') {
    prefs.set('autosave', String(Number(t.value) || 0));
    toast(autosaveMinutes() ? `AUTO-SAVE: EVERY ${autosaveMinutes()} MINUTES WHEN SOMETHING CHANGED.` : 'AUTO-SAVE OFF.');
    await rerenderKeep('#autosave');
    return;
  }
  if (t.dataset.input === 'restore' && t.files[0]) {
    await guard(async () => {
      let payload;
      try { payload = JSON.parse(await t.files[0].text()); } catch { throw new Error('FILE IS NOT A VALID BACKUP.'); }
      const check = await store.checkBackup(payload);
      const box = $('#restore-preview');
      if (!check.ok) { box.innerHTML = `<p class="danger">CANNOT RESTORE:<br>${check.problems.map(esc).join('<br>')}</p>`; return; }
      const from = payload.terminal ? String(payload.terminal) : 'AN UNNAMED TERMINAL (OLDER BACKUP)';
      const other = payload.terminal && payload.terminal !== designation(operator());
      box.innerHTML = `<div class="card"><p>BACKUP FROM <b>${esc(from)}</b>, ${fmtTime(payload.exportedAt)} (${esc(payload.environment.toUpperCase())})</p>
        ${other ? `<p class="caution">THIS BACKUP CAME FROM ANOTHER TERMINAL. THIS ONE IS ${esc(designation(operator()))}.</p>` : ''}
        <p>${Object.entries(check.counts).map(([k, v]) => `${esc(k)}: ${v}`).join(' · ')}</p>
        ${payload.codex?.entries?.length ? `<p>codex: ${payload.codex.entries.length} (added to this terminal's Codex; nothing is removed from it)</p>` : ''}
        <p class="caution">THIS REPLACES EVERYTHING CURRENTLY IN ${store.env.toUpperCase()}. A SAFETY BACKUP OF THE CURRENT DATA WILL BE SAVED FIRST.</p>
        <button class="danger" data-action="do-restore">RESTORE NOW</button></div>`;
      pendingRestore = payload;
    });
  }
}
let pendingRestore = null;

async function downloadBackup(label = 'BACKUP', st = store) {
  const payload = await st.exportData();
  payload.terminal = designation(operator()); // which tablet it came from (not part of the checksum)
  payload.annex = await annex.load(st.env);
  payload.codex = await exportCodex(); // shared by LIVE and TRAINING, so it is added here
  const s = await st.settings();
  const stamp = payload.exportedAt.replace(/[:]/g, '').replace(/\..+/, '').replace('T', '_');
  const name = `${payload.terminal}_${s.eventName.replace(/\W+/g, '')}_${st.env.toUpperCase()}_${label}_${stamp}.json`;
  downloadFile(name, JSON.stringify(payload), 'application/json');
  toast(`BACKUP SAVED: ${name}`);
  return name;
}

async function onClick(ev) {
  const b = ev.target.closest('[data-action]');
  if (!b) return;
  const { action, id } = b.dataset;
  if (action === 'info') { ev.preventDefault(); showInfo(b.dataset.key); return; }
  if (refused(needForAction(action, { ...b.dataset, test: action === 'test-start' ? b.dataset.id : undefined })) || offPage(pageForAction(action))) { toast('ACCESS DENIED.', true); return; }
  if (action === 'fullscreen') { // must run straight from the tap, before anything waits
    const leave = !!document.fullscreenElement;
    (leave ? document.exitFullscreen() : document.documentElement.requestFullscreen())
      .catch(() => toast('FULL SCREEN WAS REFUSED BY THE BROWSER.', true));
    return;
  }
  b.disabled = true; // stops double-taps
  try {
    await guard(async () => {
      const s = await store.settings();
      switch (action) {
        case 'backup': await downloadBackup(); return render();
        case 'regen': return doGenerate(JSON.parse(prefs.get('genfilter', '{}')));
        case 'discard-draft': draft = null; return render();
        case 'publish-draft': {
          const m = await store.createMission(draft);
          draft = null; toast(`${m.id} PUBLISHED TO BOARD.`); return render();
        }
        case 'start-chain': {
          if (!chainOk(CHAINS.find((c) => c.id === id))) { toast('ACCESS DENIED.', true); return undefined; }
          const first = chainStepMission(id, 0, undefined, await store.generatorOptions());
          if (!first) { toast('THIS CHAIN CANNOT START YET.', true); return render(); }
          const m = await store.createMission(first);
          toast(`${m.id} PUBLISHED: CHAIN PART 1.`); return render();
        }
        case 'withdraw': await store.setMissionStatus(id, 'withdrawn'); toast(`${id} WITHDRAWN.`); return render();
        case 'review': {
          const note = $(`[data-note="${CSS.escape(id)}"]`)?.value ?? '';
          const completedBy = b.dataset.decision === 'approve' ? ($(`[data-completer="${CSS.escape(id)}"]`)?.value || null) : null;
          const r = await store.review(id, b.dataset.decision, note, { completedBy });
          const msg = {
            approved: 'OPERATIONAL OBJECTIVES VERIFIED. SERVICE RECORD UPDATED. COMPENSATION AUTHORIZED.',
            failed: 'ASSIGNMENT MARKED FAILED.', cancelled: 'ASSIGNMENT CANCELED.',
          }[r.assignment.status];
          const k = r.assignment.status === 'approved' ? earnedKarma(r.assignment) : 0;
          const undo = r.assignment.status === 'cancelled'
            ? { label: '↺ UNDO', run: async () => { await store.undoCancel(id); toast('CANCELLATION UNDONE. THE ASSIGNMENT IS OPEN AGAIN.'); await render(); } } : null;
          toast([msg, k ? `KARMA ${signed(k)}.` : '', r.unlocked ? `NEXT CHAIN PART ${r.unlocked.id} UNLOCKED.` : ''].filter(Boolean).join(' '), false, undo);
          if (b.dataset.decision === 'approve') { await fileIntel(r.assignment); await announceCommendations(r.assignment); }
          return render();
        }
        case 'cash-in': {
          const bounty = await store.get('missions', id);
          const who = await pickContractor('CASH IN BOUNTY', `Check the deliverable against the list first.${bounty?.ask?.length ? ` Ask them: ${bounty.ask.join(' ')}` : ''} Who brought it in? They are paid and the bounty closes.`, { allowNew: true });
          if (!who) return undefined;
          const r = await store.cashIn(id, who);
          toast(`BOUNTY CLOSED. ${formatReward(s.economy, r.assignment.reward).toUpperCase()} AUTHORIZED FOR ${who}.`);
          await fileIntel(r.assignment);
          await announceCommendations(r.assignment);
          return render();
        }
        case 'contractor-icon': return changeIcon(id);
        case 'commend': return awardCommendation(id);
        case 'revoke-commendation': {
          const ok = await confirmBox('WITHDRAW COMMENDATION?', '<p>This hand-awarded commendation is removed from the service record.</p>', 'WITHDRAW');
          if (!ok) return undefined;
          await store.revokeCommendation(id, b.dataset.cid); toast('COMMENDATION WITHDRAWN.'); return render();
        }
        case 'record-gif': case 'record-page': return saveServiceRecord(id, action === 'record-gif');
        case 'paid': await store.markPaid(id); toast('PAYMENT RECORDED.'); return render();
        case 'reverse': {
          const reason = await ask('REVERSE REWARD', 'Reason for reversing this reward. It is kept on record.');
          if (!reason) return undefined;
          await store.reverseEntry(id, reason); toast('ENTRY REVERSED.'); return render();
        }
        case 'toggle-contractor': {
          const c = await store.get('contractors', id);
          await store.updateContractor(id, { status: c.status === 'active' ? 'inactive' : 'active' });
          return render();
        }
        case 'defaults-save':
          prefs.set('defaults', JSON.stringify({ look: currentLookPrefs(), sound: soundSettings(), order: orders() }));
          toast('CURRENT LOOK, SOUND AND PAGE LAYOUT SAVED AS THE DEFAULT.'); return rerenderKeep('#defaults');
        case 'defaults-apply': applyDefaults(); toast('DISPLAY, SOUNDS AND PAGE LAYOUT RESET TO DEFAULT.'); return render();
        case 'defaults-factory': {
          const ok = await confirmBox('RESTORE FACTORY DEFAULT?', '<p>Your saved default is replaced by the original factory look, sound and page layout. Current screen settings are not changed until you press RESET TO DEFAULT NOW.</p>', 'RESTORE FACTORY DEFAULT');
          if (!ok) return undefined;
          prefs.del('defaults'); toast('FACTORY DEFAULT RESTORED.'); return rerenderKeep('#defaults');
        }
        case 'delete-contractor': await deleteContractorFlow(id); return undefined;
        case 'env': await switchEnv(b.dataset.env); location.hash = '#/home'; return render();
        case 'ranks-default': {
          const ok = await confirmBox('USE DEFAULT RANKS?', '<p>Ranks become based on MISSIONS COMPLETED, with a new title for each of the first 15 missions. The rank list you have now is replaced. Rewards already earned are not changed.</p>', 'USE DEFAULT RANKS');
          if (!ok) return undefined;
          s.economy.ranks = defaultEconomy().ranks; await store.saveSettings(s); toast('RANKS: ONE PER MISSION COMPLETED.'); return render();
        }
        case 'preset': s.economy = applyPreset(s.economy, id); await store.saveSettings(s); toast(`ECONOMY: ${PRESETS[id].label.toUpperCase()}`); return render();
        case 'add-currency': {
          const name = $('[name=newCurrency]').value;
          s.economy = addCurrency(s.economy, name, true); await store.saveSettings(s);
          toast(`REWARD TYPE ADDED: ${name}`); return render();
        }
        case 'theme': prefs.set('theme', look().day ? 'dark' : 'day'); applyLook(); return render();
        case 'color': prefs.set('color', id); applyLook(); toast(`TEXT COLOR: ${PALETTES[id].label}`); return render();
        case 'scanlines': {
          const cur = look().scan;
          prefs.set('scanlines', SCAN_LEVELS[(SCAN_LEVELS.indexOf(cur) + 1) % SCAN_LEVELS.length]); applyLook(); return render();
        }
        case 'textsize': {
          const i = TEXT_SIZES.indexOf(look().text);
          const size = Number(id) === 0 ? 100 : TEXT_SIZES[Math.max(0, Math.min(TEXT_SIZES.length - 1, i + Number(id)))];
          prefs.set('textsize', size);
          applyLook();
          // No full redraw, so anything being typed on the page is kept.
          if (route().name === 'settings') await rerenderKeep('[data-action="textsize"][data-id="0"]');
          toast(`TEXT SIZE ${size}%`);
          return undefined;
        }
        case 'curve': prefs.set('curve', look().curve === 'on' ? 'off' : 'on'); applyLook(); return render();
        case 'karma-undo': await store.editContractor(id, { karmaAdjust: 0 }); toast('KARMA NOW COMES FROM MISSIONS ONLY.'); return render();
        case 'karma-reset': {
          const ok = await confirmBox('ORIGINAL KARMA SETTINGS?', '<p>Level names, where each level starts and the points for every kind of mission go back to the originals. Karma set by hand on service records is kept.</p>', 'RESET KARMA SETTINGS');
          if (!ok) return undefined;
          delete s.karma; await store.saveSettings(s); toast('ORIGINAL KARMA SETTINGS RESTORED.'); return render();
        }
        case 'glow': prefs.set('glow', SCAN_LEVELS[(SCAN_LEVELS.indexOf(look().glow) + 1) % SCAN_LEVELS.length]); applyLook(); return render();
        case 'roll': prefs.set('roll', look().roll === 'on' ? 'off' : 'on'); applyLook(); return render();
        case 'gfx-preset': {
          if (!GRAPHICS_PRESETS[id]) return undefined;
          for (const [k, v] of Object.entries(presetPrefs(id))) prefs.set(k, v);
          applyLook();
          toast(`GRAPHICS QUALITY: ${GRAPHICS_PRESETS[id].label}`);
          return render();
        }
        case 'bootpref': prefs.set('boot', prefs.get('boot', 'on') === 'on' ? 'off' : 'on'); return render();
        case 'to-base': return toBase();
        case 'to-director':
          if (director) return undefined;
          return classifiedAction(classifiedCode() || directorOpen() ? 'classified-enter' : 'classified-set');
        case 'dev-credit':
          if (dev()) { toast('DEVELOPER MODE IS ALREADY ON.'); return undefined; }
          return toDeveloper();
        case 'to-developer': return toDeveloper();
        case 'recover-code': return recoverCode();
        case 'set-code':
          if (!dev()) return undefined;
          if (await setDeveloperPin()) { if (passRecord()) prefs.set('devpass', passRecord().salt); toast('DEVELOPER PIN SAVED.'); }
          return render();
        case 'perms-reset':
          if (!dev()) return undefined;
          prefs.del('perms'); toast('ORIGINAL PERMISSIONS RESTORED.');
          return rerenderKeep('#perms');
        case 'pages-reset':
          if (!dev()) return undefined;
          prefs.set('pages', '{}'); toast('ORIGINAL PAGE SETTINGS RESTORED.');
          return rerenderKeep('#perms');
        case 'gen-reset':
          if (!dev()) return undefined;
          prefs.del('genconfig'); store.department = department(); toast('MISSION GENERATION BACK TO THE ORIGINAL SETTINGS.');
          return rerenderKeep('#gen');
        case 'chains-reset':
          if (!dev()) return undefined;
          prefs.del('chainperm'); toast('CHAIN MISSIONS BACK TO THE ORIGINAL SETTING: ALL OFF.');
          return rerenderKeep('#perms');
        case 'settings-file-save': if (dev()) await saveSettingsFile(); return undefined;
        case 'factory-reset': return factoryReset();
        case 'merge-drop':
          if (!dev()) return undefined;
          mergeState.files.splice(Number(id), 1);
          mergeState.names = {}; mergeState.out = new Set(); // row keys follow file positions
          return rerenderKeep('#merge');
        case 'merge-gif': case 'merge-page': if (dev()) await saveMergedSouvenir(Number(id), action === 'merge-gif'); return undefined;
        case 'settings-file-apply': if (dev()) await applySettingsFile(); return undefined;
        case 'bench': return doBenchmark();
        case 'wear': {
          const next = SCAN_LEVELS[(SCAN_LEVELS.indexOf(look()[id]) + 1) % SCAN_LEVELS.length];
          prefs.set(id, next); applyLook();
          return rerenderKeep(`[data-action="wear"][data-id="${id}"]`);
        }
        case 'tour': { // one tour at a time: turning one on starts it from the beginning
          if (!TOURS[id]) return undefined;
          if (tourKind() === id) { tourOff(); toast(`${TOURS[id].label} OFF.`); return rerenderKeep(`[data-action="tour"][data-id="${id}"]`); }
          prefs.set('tour', id); prefs.set('tour-step', 0);
          toast(`${TOURS[id].label} ON.`);
          return tourGo();
        }
        case 'tour-next': case 'tour-back': {
          const t = tourState();
          if (!t) return drawTour();
          const next = t.i + (action === 'tour-next' ? 1 : -1);
          if (next >= t.steps.length) { tourOff(); toast('TOUR COMPLETE. TURN IT ON AGAIN ANY TIME ON HELP OR UNDER SETTINGS → TUTORIAL.'); return render(); }
          prefs.set('tour-step', Math.max(0, next));
          return tourGo();
        }
        case 'tour-go': return tourGo();
        case 'tour-end': tourOff(); toast('TOUR ENDED. TURN IT ON AGAIN ANY TIME ON HELP OR UNDER SETTINGS → TUTORIAL.'); return render();
        case 'hold-updates': {
          if (!dev()) return undefined;
          const on = !(await updatesHeld());
          await setUpdatesHeld(on);
          toast(on ? 'UPDATES HELD. THIS TABLET KEEPS VERSION ' + APP_VERSION + '.' : 'UPDATES ALLOWED. GO ONLINE TO GET THE NEWEST VERSION.');
          return rerenderKeep('[data-action="hold-updates"]');
        }
        case 'helpmarks':
          prefs.set('helpmarks', helpMarks() ? 'off' : 'on');
          toast(`HELP MARKERS ${helpMarks() ? 'ON' : 'OFF'}.`);
          return rerenderKeep('[data-action="helpmarks"]');
        case 'immersion':
          prefs.set('immersion', immersionOn() ? 'off' : 'on');
          applyImmersion();
          toast(immersionOn() ? 'IMMERSION FILTER ON. REAL-WORLD TERMS HIDDEN.' : 'IMMERSION FILTER OFF.');
          return rerenderKeep('[data-action="immersion"]');
        case 'plan-add-row': {
          const [, , , , ex, columns] = PLAN_FIELDS.find((f) => f[0] === id);
          const box = $(`[data-rows="${id}"]`);
          const n = 1 + Math.max(-1, ...[...box.querySelectorAll('[name]')].map((x) => Number(x.name.split(':')[2])));
          box.insertAdjacentHTML('beforeend', planRow(id, columns, n, {}, ex)); // no redraw, so nothing typed is lost
          $('input', box.lastElementChild).focus();
          return undefined;
        }
        case 'plan-del-row': b.closest('.plan-row').remove(); toast('ROW REMOVED. PRESS SAVE WAR PLAN TO KEEP THE CHANGE.'); return undefined;
        case 'example': return showExample();
        case 'plan-file-save': if (canPlan()) await savePlanFile(); return undefined;
        case 'plan-file-apply':
          if (!canPlan()) return undefined;
          if (id === 'replace' && !(await confirmBox('REPLACE THE WAR PLAN?', '<p>The War Plan on this terminal is replaced by the file. Its own answers are lost (a backup keeps them). Your MISSION FOCUS stays.</p>', 'REPLACE'))) return undefined;
          return applyPlanFile(id === 'replace' ? 'replace' : 'add');
        case 'publish-example': {
          if (!canPlan() || !example) return undefined;
          const plan = cleanPlan(s.warPlan);
          const unsaved = example.goal && !plan[example.goal.list].some((g) => g.name.toLowerCase() === example.goal.name.toLowerCase());
          const m = await store.createMission(example);
          toast(`${m.id} PUBLISHED TO BOARD.${unsaved ? ' PRESS SAVE WAR PLAN SO IT COUNTS TOWARD ITS GOAL.' : ''}`);
          return showExample(); // no redraw of the page, so unsaved answers stay
        }
        case 'arrange': {
          const page = pageKey(route().name, route().arg);
          if (!canArrange(route().name)) return undefined;
          if (arranging()) { stopArranging(); return undefined; }
          startArranging(page, (o) => saveOrders({ ...orders(), ...o }), (keys) => {
            const o = orders();
            keys.forEach((k) => delete o[k]);
            saveOrders(o);
            applyOrder(page, Object.fromEntries(keys.map((k) => [k, originalOrder[k]]))); // no redraw, so nothing typed is lost
            toast(`ORIGINAL ORDER RESTORED FOR THIS PAGE${dev() ? ' AND THE TABS' : ''}.`);
          }, { nav: dev() });
          return undefined;
        }
        case 'contrast': prefs.set('contrast', id); applyLook(); toast(`CONTRAST COLOR: ${CONTRASTS[id].label}`); return rerenderKeep('[data-action="contrast"]');
        case 'goal-mission': {
          const [list, name] = id.split('|');
          const opts = await store.generatorOptions();
          opts.pools = { ...opts.pools, victoryItem: list === 'victory' ? [name] : [], supply: list === 'supplies' ? [name] : [] };
          const ask = { ...opts, templates: TEMPLATES.filter((x) => x.goal?.list === list), focus: 'balanced' };
          let r = generateMission(ask);
          if (r.error) r = generateMission({ ...ask, allowRepeats: true }); // asked for by name, so a repeat is fine
          if (r.error) throw new Error('ENOUGH OF THAT IS ALREADY DELIVERED, ON THE BOARD OR OUT.');
          setDraft(r.mission, s, '');
          location.hash = '#/missions';
          return undefined;
        }
        case 'codex-open': return openCodexEntry(id);
        case 'inbox-accept': {
          const e = await getEntry(id);
          const known = e?.forId ? await getEntry(e.forId) : null;
          // News about someone already on file is added to the end of that file.
          if (known && !known.pending) editCodexEntry({ ...known, description: `${known.description}\n\nFIELD REPORT: ${e.description}`.trim().slice(0, CODEX_LIMITS.description) }, e);
          else if (e) editCodexEntry(e);
          return undefined;
        }
        case 'inbox-discard':
          if (!(await confirmBox('DISCARD REPORT?', '<p class="caution"><b>WARNING: THIS CANNOT BE UNDONE.</b></p><p>The contractor keeps the reward. Only this report is erased.</p>', 'DISCARD REPORT'))) return undefined;
          await removeEntry(id); toast('REPORT DISCARDED.'); return render();
        case 'codex-filter': codexFilter = id; return render();
        case 'codex-add': return editCodexEntry({ category: codexFilter || CODEX_CATEGORIES[0] });
        case 'codex-export': {
          const file = await exportCodex();
          downloadFile(`ECT_CODEX_${file.exportedAt.slice(0, 10)}.json`, JSON.stringify(file), 'application/json');
          toast(`CODEX FILE SAVED: ${file.entries.length} ENTRIES.`); return undefined;
        }
        case 'map-download':
          toast('DOWNLOADING MAP…');
          await downloadBallahackMap().catch((err) => { throw new Error(`COULD NOT GET THE MAP. CHECK WI-FI. (${err.message})`); });
          toast('MAP SAVED ON THIS TABLET. IT NOW WORKS OFFLINE.');
          return render();
        case 'map-remove':
          if (!(await confirmBox('REMOVE MAP?', '<p>The map is deleted from this tablet. You can download it again while online.</p>', 'REMOVE MAP'))) return undefined;
          await removeMap();
          toast('MAP REMOVED.');
          return render();
        case 'lb-board': prefs.set('lb', id); return render();
        case 'test-start': {
          const who = $('#test-who')?.value;
          if (!who) { toast('PICK THE CONTRACTOR TAKING THE TEST FIRST.', true); return undefined; }
          testRun = { kind: id, contractorId: who, questions: drawTest(id), picks: [] };
          return render();
        }
        case 'test-back': return render(); // the result screen is already #/testing, so a link would do nothing
        case 'test-quit': testRun = null; toast('TEST STOPPED. NOTHING SAVED.'); return render();
        case 'test-answer': {
          if (!testRun) return render();
          const run = testRun;
          const ans = run.questions[run.picks.length]?.answers[Number(id)];
          if (!ans) return render();
          run.picks.push(ans);
          if (run.picks.length < run.questions.length) return render();
          testRun = null;
          const result = run.kind === 'special' ? specialFromPicks(run.picks) : diagnosisFromPicks(run.picks);
          await store.recordTest(run.contractorId, run.kind, result);
          testDone = { kind: run.kind, contractorId: run.contractorId };
          toast('TEST COMPLETE. RESULT SAVED TO THE SERVICE RECORD.');
          return render();
        }
        case 'wp-add': placingWaypoint = true; return render();
        case 'wp-cancel': placingWaypoint = false; return render();
        case 'wp-remove': {
          const list = waypoints(); list.splice(Number(id), 1); saveWaypoints(list);
          toast('WAYPOINT REMOVED. THE OTHERS ARE RENUMBERED.');
          return render();
        }
        case 'wp-rename': {
          const list = waypoints();
          const name = await ask(`NAME WAYPOINT ${Number(id) + 1}`, 'A short label, e.g. DEAD DROP, RALLY POINT, HAZARD. Leave empty for none.', { optional: true });
          if (name == null) return undefined;
          list[Number(id)].name = name.trim().toUpperCase().slice(0, 30); saveWaypoints(list);
          return render();
        }
        case 'map-zoom': {
          const steps = [0.5, 0.75, 1, 1.5, 2, 3, 4];
          const i = steps.indexOf(mapZoom);
          const d = Number(id);
          const old = mapZoom;
          mapZoom = d === 0 ? 1 : steps[Math.max(0, Math.min(steps.length - 1, (i < 0 ? 2 : i) + d))];
          // Resize in place (no redraw) and keep the same spot in the middle of the view.
          const wrap = $('#map-wrap');
          const cx = (wrap.scrollLeft + wrap.clientWidth / 2) / old;
          const cy = (wrap.scrollTop + wrap.clientHeight / 2) / old;
          $('#map-stage').style.width = `${mapZoom * 100}%`;
          wrap.scrollLeft = cx * mapZoom - wrap.clientWidth / 2;
          wrap.scrollTop = cy * mapZoom - wrap.clientHeight / 2;
          $('#map-zoom-label').textContent = `ZOOM ${Math.round(mapZoom * 100)}%`;
          mapScroll = { l: wrap.scrollLeft, t: wrap.scrollTop };
          return undefined;
        }
        case 'copy-summary': return copyText(summaryText(await eventStats(s)));
        case 'save-summary': {
          const stamp = new Date().toISOString().slice(0, 10);
          downloadFile(`ECT_${s.eventName.replace(/\W+/g, '')}_SUMMARY_${stamp}.txt`, summaryText(await eventStats(s)));
          toast('SUMMARY SAVED TO DOWNLOADS.'); return undefined;
        }
        case 'sound-master': { const ss = soundSettings(); ss.on = !ss.on; saveSoundSettings(ss); if (ss.on) play('confirm'); return rerenderKeep('#sounds'); }
        case 'sound-toggle': { const ss = soundSettings(); ss[id] = !ss[id]; saveSoundSettings(ss); return rerenderKeep('#sounds'); }
        case 'sound-test': {
          const name = { keys: 'key', buttons: 'button', page: 'page', boot: 'power', confirm: 'confirm', deny: 'deny' }[id];
          play(name, { force: true }); return undefined;
        }
        case 'copy-report': return copyText(reportText(id));
        case 'save-report': {
          const stamp = new Date().toISOString().replace(/[:]/g, '').replace(/\..+/, '').replace('T', '_');
          downloadFile(`ECT_DIAGNOSTICS_${stamp}.txt`, reportText(id)); toast('REPORT SAVED TO DOWNLOADS.'); return undefined;
        }
        case 'bat-start':
          await startBatteryLog(lookSummary());
          toast('BATTERY LOG RUNNING. LEAVE THE TERMINAL OPEN AND UNPLUGGED.'); return render();
        case 'bat-stop': await stopBatteryLog(); toast('BATTERY LOG STOPPED.'); await render(); $('#diagnostics')?.scrollIntoView(); return undefined;
        case 'do-restore': {
          if (!pendingRestore) return undefined;
          await downloadBackup('BEFORE-RESTORE');
          await store.restore(pendingRestore);
          await store.repairMissions();
          if (pendingRestore.annex) await annex.save(store.env, pendingRestore.annex);
          if (pendingRestore.codex) await importCodex(pendingRestore.codex); // adds entries, removes none
          pendingRestore = null; toast('RESTORE COMPLETE.'); location.hash = '#/home'; return render();
        }
        case 'new-event': {
          const name = await ask('START NEW EVENT', 'Name for the new event (e.g. REV 2027). Contractors, assignments, rewards, finished bounties, the War Plan and [CLASSIFIED] records are cleared after a backup is saved.', { value: s.eventName });
          if (!name?.trim()) return undefined;
          await downloadBackup('END-OF-EVENT');
          await store.startNewEvent(name.trim());
          annex.clear(store.env);
          toast(`NEW EVENT INITIALIZED: ${name.trim().toUpperCase()}`); location.hash = '#/home'; return render();
        }
        case 'tablet-move': return showMessage('MOVING DATA BETWEEN TABLETS', TABLET_MOVE);
        case 'kiosk-help': return showMessage('KIOSK MODE (APP PINNING)', KIOSK);
        case 'reset-demo': {
          if (store.env !== 'demo') return undefined;
          if (!(await confirmBox('RESET DEMO DATA?', '<p>Everything in DEMO MODE, including its sample Codex, goes back to the starting sample. Live and training records and the real Codex are not affected.</p>', 'RESET DEMO DATA'))) return undefined;
          await resetDemo(); toast('DEMO DATA RESET.'); location.hash = '#/home'; return render();
        }
        case 'wipe-training': {
          if (store.env !== 'training') return undefined;
          if (!(await confirmBox('ERASE TRAINING DATA?', '<p class="caution"><b>WARNING: THIS CANNOT BE UNDONE.</b></p><p>All training data and training settings are erased. Live records are not affected.</p>', 'ERASE TRAINING DATA'))) return undefined;
          await store.wipeAll(); annex.clear('training'); toast('TRAINING DATA ERASED.'); return render();
        }
        default:
          if (action.startsWith('classified-')) return classifiedAction(action);
          return annexOpen() && action.startsWith('annex-') ? annexAction(action, id, s) : undefined;
      }
    });
  } finally {
    if (b.isConnected) b.disabled = false;
  }
}

start();
