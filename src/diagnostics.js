// Built-in diagnostics. Measures this device automatically and produces a plain-text
// report the owner can copy and send to the developer. Nothing is sent anywhere by the app.
import { generateMission } from './generator.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

// ---------- frame-rate (graphics) ----------
function measureFrames(ms) {
  return new Promise((resolve) => {
    const box = document.createElement('div');
    box.className = 'bench-box';
    document.body.appendChild(box);
    const gaps = [];
    const start = performance.now();
    let last = start;
    let done = false;
    function finish() {
      if (done) return;
      done = true;
      box.remove();
      gaps.shift();
      // Browsers pause animation when the app is hidden (screen off, switched apps).
      if (gaps.length < 10) { resolve({ fps: 0, p95ms: 0, slowPct: 0, paused: true }); return; }
      const sorted = [...gaps].sort((a, b) => a - b);
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      resolve({
        fps: round(1000 / mean),
        p95ms: round(sorted[Math.floor(sorted.length * 0.95)] ?? 0),
        slowPct: round((gaps.filter((g) => g > 34).length / gaps.length) * 100),
      });
    }
    function frame(t) {
      if (done) return;
      gaps.push(t - last);
      last = t;
      // Moving a box with "left" forces the browser to repaint under the CRT overlay every frame.
      box.style.left = `${((t - start) / 4) % (window.innerWidth - 60)}px`;
      if (t - start < ms) requestAnimationFrame(frame);
      else finish();
    }
    requestAnimationFrame(frame);
    setTimeout(finish, ms + 1500); // never hang
  });
}

// ---------- storage speed (throwaway database, deleted afterwards) ----------
function idbReq(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function measureDatabase(count = 500) {
  const name = 'ect-diagnostics-scratch';
  const db = await new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('t', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const t0 = performance.now();
  await new Promise((res, rej) => {
    const tx = db.transaction('t', 'readwrite');
    const st = tx.objectStore('t');
    for (let i = 0; i < count; i += 1) st.put({ id: i, callsign: `TEST-${i}`, notes: 'x'.repeat(200) });
    tx.oncomplete = res; tx.onerror = () => rej(tx.error);
  });
  const writeMs = performance.now() - t0;
  const t1 = performance.now();
  await idbReq(db.transaction('t').objectStore('t').getAll());
  const readMs = performance.now() - t1;
  db.close();
  await idbReq(indexedDB.deleteDatabase(name)).catch(() => {});
  return { count, writeMs: round(writeMs), readMs: round(readMs) };
}

function measureGenerator(n = 300) {
  const t0 = performance.now();
  let failures = 0;
  for (let i = 0; i < n; i += 1) if (generateMission({ seed: 1000 + i }).error) failures += 1;
  const ms = performance.now() - t0;
  return { n, msEach: round(ms / n, 2), failures };
}

async function deviceInfo() {
  const info = {
    userAgent: navigator.userAgent,
    cpuCores: navigator.hardwareConcurrency ?? 'unknown',
    memoryGB: navigator.deviceMemory ?? 'unknown (browser hides it)',
    screen: `${screen.width}x${screen.height} @${window.devicePixelRatio}x`,
    window: `${window.innerWidth}x${window.innerHeight}`,
    installedApp: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ? 'YES' : 'NO (running in a browser tab)',
    offlineReady: navigator.serviceWorker?.controller ? 'YES' : 'NO',
    online: navigator.onLine ? 'YES' : 'NO (airplane mode?)',
  };
  try {
    const est = await navigator.storage.estimate();
    info.storage = `${round((est.usage || 0) / 1e6, 2)} MB used of ${round((est.quota || 0) / 1e9, 1)} GB allowed`;
    info.storagePersistent = (await navigator.storage.persisted?.()) ? 'YES' : 'NO';
  } catch { info.storage = 'unknown'; }
  try {
    const b = await navigator.getBattery();
    info.battery = `${Math.round(b.level * 100)}%${b.charging ? ' (charging)' : ''}`;
  } catch { info.battery = 'unknown'; }
  return info;
}

/**
 * Runs everything (~20 s). hooks: { setEffects(scan, curve), restoreEffects(), timeScreens(), counts(), lookSummary(), version, progress(msg) }
 */
export async function runBenchmark(hooks) {
  const p = hooks.progress;
  const report = { when: new Date().toISOString(), version: hooks.version, look: hooks.lookSummary() };
  p('READING DEVICE INFORMATION…');
  report.device = await deviceInfo();
  report.records = await hooks.counts();
  try {
    report.graphics = {};
    for (const [label, scan, curve, damage, dust, distortion] of [['EFFECTS OFF', 'off', 'off'], ['LIGHT + CURVE', 'light', 'on'], ['HEAVY + CURVE', 'heavy', 'on'], ['EVERYTHING HEAVY', 'heavy', 'on', 'heavy', 'heavy'], ['ALL + DISTORTION 100', 'heavy', 'on', 'heavy', 'heavy', 100]]) {
      p(`GRAPHICS TEST: ${label}… DO NOT TOUCH THE SCREEN`);
      hooks.setEffects(scan, curve, damage, dust, distortion);
      await sleep(400);
      report.graphics[label] = await measureFrames(4000);
    }
  } finally {
    hooks.restoreEffects();
  }
  p('MISSION GENERATOR TEST…');
  await sleep(50);
  report.generator = measureGenerator();
  p('DATABASE TEST…');
  report.database = await measureDatabase();
  p('SCREEN DRAWING TEST…');
  report.screens = await hooks.timeScreens();
  report.verdict = verdict(report);
  return report;
}

function verdict(r) {
  const notes = [];
  const heavy = r.graphics['HEAVY + CURVE'];
  const off = r.graphics['EFFECTS OFF'];
  if (Object.values(r.graphics).some((g) => g.paused)) {
    notes.push('Graphics: test was interrupted (app hidden or screen turned off). Run it again and keep the terminal on screen.');
  } else if (heavy.fps >= 50) notes.push('Graphics: smooth with HEAVY scanlines. Keep any setting.');
  else if (heavy.fps >= 30) notes.push('Graphics: HEAVY is usable but not perfectly smooth. LIGHT may feel snappier.');
  else notes.push('Graphics: HEAVY is sluggish on this device. Use LIGHT or OFF.');
  if (!off.paused && off.fps < 30) notes.push('Graphics: slow even with effects off. Device may be busy or in battery saver.');
  if (r.generator.msEach > 20) notes.push('Generator: slower than expected.');
  if (r.generator.failures) notes.push(`Generator: ${r.generator.failures} failed attempts (send this report).`);
  const slowScreens = Object.entries(r.screens).filter(([, ms]) => ms > 300).map(([k]) => k);
  if (slowScreens.length) notes.push(`Slow screens (>0.3 s): ${slowScreens.join(', ')}.`);
  if (r.database.writeMs > 2000) notes.push('Database: slow writes.');
  if (notes.length === 1 && !heavy.paused && heavy.fps >= 50) notes.push('No problems found.');
  return notes;
}

export function formatReport(r) {
  if (!r) return '';
  const lines = [
    'ECT DIAGNOSTIC REPORT',
    `When: ${r.when}`,
    `App version: ${r.version}`,
    `Look: ${r.look}`,
    '',
    'DEVICE',
    ...Object.entries(r.device).map(([k, v]) => `  ${k}: ${v}`),
    `  records (${r.records.env}): ${r.records.text}`,
    '',
    'GRAPHICS (frames per second; 60 is perfect, 30+ is fine)',
    ...Object.entries(r.graphics).map(([k, g]) => (g.paused ? `  ${k}: INTERRUPTED (app was hidden)`
      : `  ${k}: ${g.fps} fps, slowest 5% of frames ${g.p95ms} ms, choppy frames ${g.slowPct}%`)),
    '',
    `GENERATOR: ${r.generator.n} missions, ${r.generator.msEach} ms each, ${r.generator.failures} failures`,
    `DATABASE: ${r.database.count} records written in ${r.database.writeMs} ms, read in ${r.database.readMs} ms`,
    `SCREENS (ms to draw): ${Object.entries(r.screens).map(([k, v]) => `${k} ${v}`).join(', ')}`,
    '',
    'VERDICT',
    ...r.verdict.map((v) => `  - ${v}`),
  ];
  return lines.join('\n');
}

// ---------- battery log (runs unattended while the app stays open) ----------
const LOG_KEY = 'ect:batlog';
let timer = null;
let wakeLock = null;

export function batteryLog() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY)) || null; } catch { return null; }
}
function saveLog(log) { try { localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch { /* full */ } }

async function sample() {
  const log = batteryLog();
  if (!log?.active) return;
  try {
    const b = await navigator.getBattery();
    log.samples.push({ t: Date.now(), level: Math.round(b.level * 100), charging: b.charging });
    saveLog(log);
  } catch { /* unsupported */ }
}

async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { wakeLock = null; }
}

export function batterySupported() { return typeof navigator.getBattery === 'function'; }

export async function startBatteryLog(lookSummary) {
  saveLog({ active: true, startedAt: Date.now(), look: lookSummary, samples: [] });
  await sample();
  resumeBatteryLog();
}

export function resumeBatteryLog() {
  if (!batteryLog()?.active || timer) return;
  keepAwake();
  timer = setInterval(sample, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && batteryLog()?.active) { keepAwake(); sample(); }
  });
}

export async function stopBatteryLog() {
  await sample();
  const log = batteryLog();
  if (log) { log.active = false; log.stoppedAt = Date.now(); saveLog(log); }
  clearInterval(timer); timer = null;
  try { await wakeLock?.release(); } catch { /* already released */ }
  wakeLock = null;
}

export function batterySummary(log = batteryLog()) {
  if (!log || log.samples.length < 2) return null;
  const s = log.samples.filter((x) => !x.charging);
  if (s.length < 2) return { text: 'Tablet was charging during the log, so drain cannot be measured.' };
  const first = s[0]; const last = s[s.length - 1];
  const hours = (last.t - first.t) / 3600e3;
  const drop = first.level - last.level;
  const rate = hours > 0 ? drop / hours : 0;
  const est = rate > 0 ? 100 / rate : null;
  return {
    hours: round(hours, 2), drop, rate: round(rate, 1), estHours: est ? round(est, 1) : null,
    text: `${round(hours, 2)} h logged, ${first.level}% → ${last.level}% (${drop}% used). `
      + `Drain ${round(rate, 1)}%/h. Estimated full-battery runtime: ${est ? `${round(est, 1)} h` : 'not enough drop yet, run longer'}.`
      + (hours < 0.9 ? ' (Under 1 hour: rough estimate only.)' : ''),
  };
}

export function formatBatteryLog(log = batteryLog()) {
  if (!log) return '';
  const sum = batterySummary(log);
  return [
    'ECT BATTERY LOG',
    `Started: ${new Date(log.startedAt).toLocaleString()}${log.stoppedAt ? ` · Stopped: ${new Date(log.stoppedAt).toLocaleString()}` : ' · STILL RUNNING'}`,
    `Look during test: ${log.look}`,
    `Samples: ${log.samples.map((x) => `${new Date(x.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}=${x.level}%${x.charging ? '(chg)' : ''}`).join(', ')}`,
    sum ? `Result: ${sum.text}` : 'Result: needs at least two readings (5+ minutes).',
    'Not measured by the app: screen brightness. Write it down yourself.',
  ].join('\n');
}
