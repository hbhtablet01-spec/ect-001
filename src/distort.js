// DISTORTION: the higher the slider (0-100), the more corrupted the picture.
// A constant part (color fringing, static, tracking bars) plus short bursts
// (warping, shifted panels, scrambled characters) that come more often and
// hit harder as it goes up. Every burst puts everything back within half a
// second, nothing typed or stored is ever touched, and there are no rapid
// full-screen flashes. Bursts are off if the device asks for reduced motion.

let level = 0;
let timer = null;
let undo = [];

function setup() {
  if (document.getElementById('warp')) return;
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="warp" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.002 0.06" numOctaves="2" seed="3" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="A"/></filter></svg>`);
  const crt = document.getElementById('crt');
  const layer = document.createElement('div');
  layer.className = 'corrupt';
  layer.innerHTML = '<i></i><b></b><b></b><b></b>';
  crt.insertBefore(layer, crt.querySelector('.glass'));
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
  layer.firstChild.style.backgroundImage = `url(${c.toDataURL()})`;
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
  if (!busy() && app) {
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

// PAGE CHANGE: the new page arrives on a sideways sine wave that rolls down the
// screen and settles, with a wave trace crossing it. Every moving part is a plain
// transform, which the graphics chip runs by itself, so it stays smooth and the
// page can be used at once.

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

/** Frames for one row: y and h in pixels. Starts and ends exactly in place. */
export function waveFrames(y, h, { height, size, steps = 20 }) {
  const k = (2 * Math.PI) / (height * 0.6);
  const frames = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const env = size * Math.min(1, t / 0.15) * (1 - t) ** 1.6; // swells quickly, then dies away
    const a = k * y - 2 * Math.PI * 1.75 * t;
    const x = env * Math.sin(a);
    const bend = h > 200 ? 0 : (Math.atan(env * k * Math.cos(a)) * 180) / Math.PI; // lean along the curve
    frames.push({ transform: `translateX(${x.toFixed(2)}px) skewX(${bend.toFixed(2)}deg)` });
  }
  return frames;
}

let waveEnd = null;
/** The wave when the page changes. Wider the higher the slider. */
export function pageWave() {
  const app = document.getElementById('app');
  if (!level || !app || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  restore();
  schedule(); // no random burst on top of the wave
  if (busy()) return;
  const power = level / 100;
  const duration = 600 + 250 * power;
  const opts = { height: window.innerHeight, size: 8 + 52 * power };
  const root = document.documentElement;
  root.classList.add('waving');
  document.querySelector('#crt .wave-trace')?.remove();
  for (const r of rows(app)) r.el.animate(waveFrames(r.y, r.h, opts), { duration });
  const layer = document.querySelector('#crt .corrupt');
  if (layer) {
    // Six waves in a strip twice as wide as the screen, sliding sideways by one screen.
    const pts = Array.from({ length: 241 }, (_, i) => `${i * 10},${(100 + 92 * Math.sin((i / 40) * 2 * Math.PI)).toFixed(1)}`).join(' ');
    layer.insertAdjacentHTML('beforeend', `<svg class="wave-trace" viewBox="0 0 2400 200" preserveAspectRatio="none"><polyline points="${pts}"/></svg>`);
    layer.lastElementChild.animate([
      { transform: 'translateX(-50%) scaleY(.1)', opacity: 0 },
      { transform: 'translateX(-40%) scaleY(1)', opacity: 0.35 + 0.45 * power, offset: 0.2 },
      { transform: 'translateX(0) scaleY(0)', opacity: 0 },
    ], { duration, fill: 'forwards' });
  }
  clearTimeout(waveEnd);
  waveEnd = setTimeout(() => {
    root.classList.remove('waving');
    document.querySelector('#crt .wave-trace')?.remove();
  }, duration + 50);
}

export function applyDistortion(value) {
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
