// DISTORTION: the higher the slider (0-100), the more corrupted the picture.
// A constant part (color fringing, static, tracking bars) plus short bursts
// (warping, shifted panels, scrambled characters) that come more often and
// hit harder as it goes up. Every burst puts everything back within half a
// second, nothing typed or stored is ever touched, and there are no rapid
// full-screen flashes. Bursts are off if the device asks for reduced motion.

let level = 0;
let wave = 0; // PAGE WAVE, 0 to 100
let noise = ''; // the tile of static, as a background image
let timer = null;
let undo = [];

// Taps and typing come first. Random bursts wait until nobody has touched the
// screen for a moment, touching it clears a burst at once, and for a moment after
// each touch the endless effects (rolling band, static, tracking bars) hold still
// (class .touching), so the graphics chip draws the answer to the tap first.
const QUIET_MS = 2500;
const HOLD_MS = 900;
let lastInput = -Infinity;
let holdTimer = null;
let listening = false;
function noteInput() {
  lastInput = performance.now();
  if (undo.length) restore();
  const root = document.documentElement;
  root.classList.add('touching');
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => root.classList.remove('touching'), HOLD_MS);
}
function listen() {
  if (listening) return;
  listening = true;
  const opts = { capture: true, passive: true };
  for (const type of ['pointerdown', 'keydown', 'wheel', 'scroll']) window.addEventListener(type, noteInput, opts);
}

function setup() {
  if (document.getElementById('warp')) return;
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="warp" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.002 0.06" numOctaves="2" seed="3" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="A"/></filter></svg>`);
  const crt = document.getElementById('crt');
  const layer = document.createElement('div');
  layer.className = 'corrupt';
  layer.innerHTML = '<i></i><b></b><b></b><b></b>';
  // Under the still pictures (damage, dust, glass), so those share one layer.
  crt.insertBefore(layer, crt.querySelector('.wear') ?? crt.querySelector('.glass'));
  // One tile of static, drawn once and moved around.
  const c = document.createElement('canvas');
  c.width = 160; c.height = 160;
  const ctx = c.getContext('2d');
  const d = ctx.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255;
    d.data[i + 3] = 255;
  }
  ctx.putImageData(d, 0, 0);
  noise = `url(${c.toDataURL()})`;
  layer.firstChild.style.backgroundImage = noise;
}

function restore() {
  for (const f of undo.reverse()) f(); // newest first, so anything hit twice ends up as it began
  undo = [];
}

const GLYPHS = '#%&@$?!/\\|=+*<>[]01▒░█';
// Never while someone is typing or a pop-up is open.
const busy = () => document.hidden || document.getElementById('modal') || document.activeElement?.matches?.('#app input:not([type=range]), #app textarea, #app select');
const rnd = (n) => Math.floor(Math.random() * n);

function burst() {
  const app = document.getElementById('app');
  restore();
  const power = level / 100;
  const last = 90 + 320 * power;
  if (!busy() && app && performance.now() - lastInput > QUIET_MS) {
    const set = (el, prop, value) => {
      const old = el.style[prop];
      el.style[prop] = value;
      undo.push(() => { el.style[prop] = old; });
    };
    const parts = [...app.querySelectorAll('.panel, .card, nav.main a, h1, .stat')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    });
    for (let i = 0; i < Math.ceil(parts.length * power * 0.5); i++) {
      const el = parts[rnd(parts.length)];
      set(el, 'transform', `translateX(${(Math.random() - 0.5) * 60 * power}px) skewX(${(Math.random() - 0.5) * 16 * power}deg)`);
    }
    if (level >= 35) {
      document.querySelector('#warp feDisplacementMap').setAttribute('scale', String(4 + 52 * power ** 1.4));
      document.querySelector('#warp feTurbulence').setAttribute('seed', String(rnd(90)));
      set(app, 'filter', 'url(#warp)');
    }
    if (power >= 0.2) {
      const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.nodeValue.trim().length > 2 && !n.parentElement.closest('textarea, select, option, script, style') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
      });
      const nodes = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
      for (let i = 0; i < Math.min(40, nodes.length * power * 0.4); i++) {
        const n = nodes[rnd(nodes.length)];
        const was = n.nodeValue;
        const bad = [...was].map((ch) => (ch !== ' ' && Math.random() < power * 0.5 ? GLYPHS[rnd(GLYPHS.length)] : ch)).join('');
        n.nodeValue = bad;
        undo.push(() => { n.nodeValue = was; }); // always put back, even if the Immersion Filter touched it
      }
    }
    setTimeout(restore, last);
  }
  schedule();
}

function schedule() {
  clearTimeout(timer);
  if (!level || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gap = 14000 - 12600 * (level / 100) ** 0.7; // about 14 s at 1, 1.4 s at 100
  timer = setTimeout(() => burst(), gap * (0.6 + Math.random() * 0.8));
}

// PAGE CHANGE: a wash of static (its strength is the DISTORTION value), while the picture sways sideways and settles like
// a set with a bad signal: it jumps in coarse steps, jitters and tears, more so the
// higher DISTORTION is. PAGE WAVE sets how far it sways (0 = static only). Nothing is
// held still: every moving part is a plain transform or opacity, which the graphics
// chip runs by itself, so the page can be used at once.

// The visible page cut into rows, small enough to bend along the wave.
function rows(app) {
  const out = [];
  const walk = (el) => {
    for (const c of el.children) {
      const r = c.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > window.innerHeight) continue;
      const whole = r.height <= 90 || !c.children.length || c.matches('details:not([open]), #map-wrap, svg, select')
        || [...c.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (whole) out.push({ el: c, y: (Math.max(0, r.top) + Math.min(window.innerHeight, r.bottom)) / 2, h: r.height });
      else walk(c);
    }
  };
  walk(app);
  return out.slice(0, 120);
}

/**
 * Frames for one row: y and h in pixels, size = widest sway, crunch 0 to 1.
 * Starts and ends exactly in place. random is for the jitter (tests pass their own).
 */
export function waveFrames(y, h, { height, size, crunch, duration }, random = Math.random) {
  const k = (2 * Math.PI) / (height * 0.6);
  const steps = Math.max(8, Math.round(duration / (28 + 30 * crunch))); // about 35 down to 17 pictures a second
  const snap = 1 + 5 * crunch; // sways in whole chunks, not smoothly
  const frames = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const env = Math.min(1, t / 0.15) * (1 - t) ** 1.6; // swells quickly, then dies away
    const jitter = (random() - 0.5) * 0.7 * crunch;
    const tear = random() < 0.1 * crunch ? (random() - 0.5) * 2.4 : 0; // a row loses its hold for one step
    const x = Math.round((size * env * Math.max(-1.5, Math.min(1.5, Math.sin(k * y - 2 * Math.PI * 1.75 * t) + jitter + tear))) / snap) * snap;
    frames.push({ transform: `translateX(${x.toFixed(1)}px)`, easing: 'steps(1, end)' });
  }
  return frames;
}

let waveEnd = null;
/** Static and sway when the page changes. */
export function pageWave() {
  const app = document.getElementById('app');
  if (!level || !app || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  restore();
  schedule(); // no random burst on top of it
  if (document.hidden || document.getElementById('modal')) return;
  const power = level / 100;
  const duration = 450 + 250 * power;
  const root = document.documentElement;
  clearTimeout(waveEnd);
  document.querySelectorAll('#crt .page-fx').forEach((el) => el.remove());
  if (wave && !busy()) {
    root.classList.add('waving');
    const opts = { height: window.innerHeight, size: (wave / 100) * (6 + 54 * power), crunch: 0.25 + 0.75 * power, duration };
    for (const r of rows(app)) r.el.animate(waveFrames(r.y, r.h, opts), { duration });
  }
  const layer = document.querySelector('#crt .corrupt');
  if (layer) {
    // Coarse grain over fine grain, and torn lines: all redrawn in jumps, fading out.
    layer.insertAdjacentHTML('beforeend', '<div class="page-fx"><u></u><u></u><s></s></div>');
    const fx = layer.lastElementChild;
    const peak = 0.72 * power; // in step with DISTORTION: faint at 5%, heavy at 100%
    fx.animate([{ opacity: peak * 0.6 }, { opacity: peak, offset: 0.12 }, { opacity: peak * 0.55, offset: 0.45 }, { opacity: 0 }], { duration, fill: 'forwards' });
    const n = Math.round(duration / 45);
    const jump = (far, down = far) => Array.from({ length: n + 1 }, () => ({ transform: `translate(${rnd(far)}px, ${rnd(down)}px)`, easing: 'steps(1, end)' }));
    const [fine, coarse, torn] = fx.children;
    fine.style.backgroundImage = coarse.style.backgroundImage = noise;
    fine.animate(jump(160), { duration });
    coarse.animate(jump(320), { duration });
    torn.animate(jump(1, 240), { duration });
  }
  waveEnd = setTimeout(() => {
    root.classList.remove('waving');
    document.querySelectorAll('#crt .page-fx').forEach((el) => el.remove());
  }, duration + 50);
}

export function applyDistortion(value, sway = wave) {
  listen();
  wave = Math.max(0, Math.min(100, Number(sway) || 0));
  const v = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  if (v === level && (v === 0 || document.getElementById('warp'))) return;
  level = v;
  restore();
  if (v) setup();
  const root = document.documentElement;
  root.style.setProperty('--distort', v / 100);
  root.dataset.distort = v ? 'on' : 'off';
  schedule();
}
