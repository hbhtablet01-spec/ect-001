// Terminal sound effects. All original: synthesized live with the Web Audio API,
// so there are no audio files and nothing copied from any game.
const KEY = 'ect:sound';

export const SOUND_LIST = [
  ['keys', 'KEYBOARD CLACKS', 'Each key typed into a field.'],
  ['buttons', 'BUTTON PRESSES', 'Each button tapped.'],
  ['page', 'PAGE CHANGE', 'A brief burst of stuttering static and interference hum when the page changes, like the picture losing hold for a moment.'],
  ['boot', 'POWER-ON + STARTUP TEXT', 'The power-up thump and teletype ticks while the startup text prints.'],
  ['confirm', 'CONFIRMATION CHIRP', 'When something saves or succeeds.'],
  ['deny', 'ERROR / ACCESS DENIED', 'When something is refused or goes wrong.'],
  ['hum', 'BACKGROUND HUM', 'A low, steady CRT hum while the terminal is open. Uses a little more battery.'],
];

export const SOUND_DEFAULTS = { on: true, volume: 60, crunch: 65, keys: true, buttons: true, page: true, boot: true, confirm: true, deny: true, hum: false, humVolume: 30 };
const DEFAULTS = SOUND_DEFAULTS;

export function soundSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}
export function saveSoundSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* full */ }
  applyCrunch();
  syncHum();
}

// Crunch 0 = clean; 100 = heavily clipped, bit-crushed sound through a tiny tinny speaker,
// like a Pip-Boy or terminal speaker.
function crunchCurve(crunch) {
  const n = 4096;
  const curve = new Float32Array(n);
  const drive = 1 + (crunch / 100) * 9;
  const bits = 9 - Math.round((crunch / 100) * 5); // 9 bits (clean) down to 4 bits (crushed)
  const steps = 2 ** (bits - 1);
  for (let i = 0; i < n; i += 1) {
    const x = (i * 2) / n - 1;
    const y = Math.tanh(drive * x) / Math.tanh(drive);
    curve[i] = Math.round(y * steps) / steps;
  }
  return curve;
}
function applyCrunch() {
  if (!fx) return;
  const c = soundSettings().crunch / 100;
  fx.shaper.curve = crunchCurve(c * 100);
  fx.hp.frequency.value = 80 + c * 420; // thin out the bass
  fx.mid.gain.value = c * 7; // nasal "small speaker" bump
  fx.lp.frequency.value = 12000 - c * 8000; // roll off the highs
  fx.out.gain.value = 1 - c * 0.45; // clipping makes things louder; compensate
}

let ctx = null;
let master = null;
let fx = null; // the "crunch" chain: drive -> bit-crush/clip -> small-speaker filters
let noiseBuf = null;
let humNodes = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    fx = {
      shaper: ctx.createWaveShaper(),
      hp: ctx.createBiquadFilter(),
      mid: ctx.createBiquadFilter(),
      lp: ctx.createBiquadFilter(),
      out: ctx.createGain(),
    };
    fx.shaper.oversample = 'none'; // aliasing on purpose: it adds grit
    fx.hp.type = 'highpass';
    fx.mid.type = 'peaking'; fx.mid.frequency.value = 1800; fx.mid.Q.value = 0.9;
    fx.lp.type = 'lowpass';
    master.connect(fx.shaper).connect(fx.hp).connect(fx.mid).connect(fx.lp).connect(fx.out).connect(ctx.destination);
    applyCrunch();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  master.gain.value = (soundSettings().volume / 100) * 0.9;
  return ctx;
}

// Browsers only allow sound after the first tap. Unlock on the first touch/key.
export function unlockAudioOnFirstGesture() {
  const go = () => { audio(); syncHum(); };
  window.addEventListener('pointerdown', go, { once: true, capture: true });
  window.addEventListener('keydown', go, { once: true, capture: true });
}

function enabled(kind) {
  const s = soundSettings();
  return s.on && s[kind] && audio() && ctx.state === 'running';
}

// ---------- building blocks ----------
function noise(t, dur, { type = 'bandpass', freq = 2000, q = 1, gain = 0.5 } = {}) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 0.5, dur + 0.02);
}
function tone(t, dur, freq, { type = 'square', gain = 0.12, endFreq = null, attack = 0.004 } = {}) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

// ---------- the sounds ----------
const SOUNDS = {
  // Mechanical keyboard: a sharp plastic tick on top of a dull thump, slightly random each time.
  key(t) {
    const v = 0.85 + Math.random() * 0.3;
    noise(t, 0.03, { freq: 2600 * v, q: 1.4, gain: 0.45 });
    tone(t, 0.04, 140 * v, { type: 'sine', gain: 0.25 });
  },
  // Heavier click for buttons and tabs.
  button(t) {
    noise(t, 0.05, { freq: 1500, q: 0.9, gain: 0.55 });
    tone(t, 0.06, 95, { type: 'sine', gain: 0.35 });
    tone(t + 0.01, 0.03, 2200, { type: 'square', gain: 0.03 });
  },
  // Page change: the picture loses hold for a moment. A swell of static whose
  // color drifts, with a low interference hum under it, both stuttering on and
  // off and slowing down as the picture settles. No click, no chirp.
  page(t) {
    const dur = 0.26;
    const flutter = ctx.createGain(); // stutter: 0.1 to 1.0, slowing from 30 to 12 times a second
    flutter.gain.value = 0.55;
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.setValueAtTime(30, t);
    lfo.frequency.linearRampToValueAtTime(12, t + dur);
    const depth = ctx.createGain();
    depth.gain.value = 0.45;
    lfo.connect(depth).connect(flutter.gain);
    flutter.connect(master);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(1100, t);
    bp.frequency.linearRampToValueAtTime(2900, t + 0.07);
    bp.frequency.exponentialRampToValueAtTime(700, t + dur);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.exponentialRampToValueAtTime(0.3, t + 0.035);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(sg).connect(flutter);
    const hum = ctx.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.setValueAtTime(118, t);
    hum.frequency.linearRampToValueAtTime(92, t + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 850;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.0001, t);
    hg.gain.exponentialRampToValueAtTime(0.06, t + 0.03);
    hg.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.9);
    hum.connect(lp).connect(hg).connect(flutter);
    src.start(t, Math.random() * 0.5, dur + 0.03);
    for (const o of [lfo, hum]) { o.start(t); o.stop(t + dur + 0.03); }
    tone(t + 0.01, 0.2, 6400, { type: 'sine', gain: 0.01, endFreq: 4700, attack: 0.03 }); // faint whine of the scan wavering
  },
  // Teletype tick while startup text prints.
  print(t) { noise(t, 0.012, { freq: 3400, q: 2, gain: 0.18 }); },
  // CRT power-on: deep thump, a rising whine and a crackle.
  power(t) {
    noise(t, 0.5, { type: 'lowpass', freq: 220, q: 0.7, gain: 0.8 });
    tone(t, 0.45, 48, { type: 'sine', gain: 0.5, endFreq: 70 });
    tone(t + 0.05, 1.1, 900, { type: 'sine', gain: 0.03, endFreq: 7800, attack: 0.3 });
    for (let i = 0; i < 6; i += 1) noise(t + 0.08 + Math.random() * 0.4, 0.02, { freq: 4000, q: 3, gain: 0.15 });
  },
  // Two rising beeps.
  confirm(t) {
    tone(t, 0.09, 880, { gain: 0.08 });
    tone(t + 0.1, 0.13, 1320, { gain: 0.08 });
  },
  // Low double buzz.
  deny(t) {
    tone(t, 0.16, 160, { type: 'sawtooth', gain: 0.12 });
    tone(t + 0.2, 0.22, 120, { type: 'sawtooth', gain: 0.12 });
  },
};
const KIND = { key: 'keys', button: 'buttons', page: 'page', print: 'boot', power: 'boot', confirm: 'confirm', deny: 'deny' };

let lastKey = 0;
export function play(name, { force = false } = {}) {
  if (force) { if (!audio() || ctx.state !== 'running') return; } else if (!enabled(KIND[name])) return;
  const t = ctx.currentTime + 0.005;
  if (name === 'key' || name === 'print') { // don't stack dozens of ticks
    if (t - lastKey < 0.025) return;
    lastKey = t;
  }
  SOUNDS[name](t);
}

// ---------- background hum ----------
export function syncHum() {
  const s = soundSettings();
  const want = s.on && s.hum;
  if (!ctx || ctx.state !== 'running') return;
  if (want && !humNodes) {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(master);
    const oscs = [[60, 1], [120, 0.5], [180, 0.15]].map(([f, a]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const og = ctx.createGain(); og.gain.value = a;
      o.connect(og).connect(g); o.start(); return o;
    });
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 9000;
    const ng = ctx.createGain(); ng.gain.value = 0.04;
    n.connect(nf).connect(ng).connect(g); n.start();
    humNodes = { g, stop: () => { oscs.forEach((o) => o.stop()); n.stop(); g.disconnect(); } };
  }
  if (humNodes) {
    if (want) humNodes.g.gain.setTargetAtTime((s.humVolume / 100) * 0.06, ctx.currentTime, 0.3);
    else { humNodes.stop(); humNodes = null; }
  }
}
// Pause the hum when the app is hidden, so it doesn't drain the battery in the background.
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.visibilityState === 'hidden') ctx.suspend().catch(() => {});
  else ctx.resume().then(syncHum).catch(() => {});
});
