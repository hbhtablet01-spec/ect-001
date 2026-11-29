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
const rnd = (n) => Math.floor(Math.random() * n);

function burst(paging = false) {
  const app = document.getElementById('app');
  restore();
  const power = (level / 100) * (paging ? 0.4 : 1); // a page change is a lighter touch than a random burst
  let last = 90 + 320 * power;
  // Never while someone is typing or a pop-up is open.
  const busy = document.hidden || document.getElementById('modal') || document.activeElement?.matches?.('#app input:not([type=range]), #app textarea, #app select');
  if (!busy && app) {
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
    if (level >= 35 && !paging) {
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
    if (paging) { // changing pages always shows something, however low the setting
      last = 100 + 250 * power;
      set(app, 'transform', `translateY(${Math.round(2 + 12 * power)}px) skewX(${((Math.random() - 0.5) * 4 * power).toFixed(2)}deg)`);
      const layer = document.querySelector('#crt .corrupt');
      if (layer) { layer.classList.add('paging'); undo.push(() => layer.classList.remove('paging')); }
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

/** One burst when the page changes. Stronger the higher the slider. */
export function pageBurst() {
  if (!level || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  burst(true);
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
