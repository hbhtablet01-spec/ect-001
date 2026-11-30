// ARRANGE: a developer can drag the sections of any page into a new order
// (the [CLASSIFIED] page: in [CLASSIFIED] mode, without the tabs).
// Orders are saved per page and used for everyone on this terminal.
// Elements marked data-follow always stay right after the section before them.
const SPOTS = [ // [container, what can be moved inside it, small tiles]
  ['#view', ':scope > .panel, :scope > form[data-form], :scope > .grid, :scope > div:has(> .panel)', false],
  ['#view > form[data-form="warplan"]', ':scope > .panel', false],
  ['#view > .grid', ':scope > .stat', true],
  ['#view > .panel.quick', ':scope > .btn', true],
  ['nav.main', ':scope > a', true],
];

const slug = (t) => t.toUpperCase().replace(/[^A-Z ]/g, '').trim().replace(/\s+/g, '-').slice(0, 40);
function keyOf(el) {
  return el.dataset.fold || el.id || (el.matches('form[data-form]') ? `form-${el.dataset.form}` : '') // before its sections: their order can change
    || el.querySelector(':scope > [data-fold]')?.dataset.fold
    || (el.matches('a[href]') ? el.getAttribute('href') : '')
    || slug(el.querySelector('h2, label')?.textContent ?? (el.matches('.stat') ? el.textContent : '')) || el.className;
}
const spotsOn = () => SPOTS.map(([sel, kids, small], i) => ({ id: i, el: document.querySelector(sel), kids, small })).filter((s) => s.el);
const movable = (spot) => [...spot.el.querySelectorAll(spot.kids)].filter((el) => !('follow' in el.dataset));
const spotKey = (page, spot) => (spot.el.matches('nav.main') ? 'nav' : `${page}:${spot.id}`);

/** Saved keys first, in their saved order; anything new stays behind its old neighbor. */
export function mergeOrder(now, saved = []) {
  const out = saved.filter((k, i) => now.includes(k) && saved.indexOf(k) === i);
  now.forEach((k, i) => {
    if (out.includes(k)) return;
    const before = now.slice(0, i).reverse().find((p) => out.includes(p));
    out.splice(before ? out.indexOf(before) + 1 : 0, 0, k);
  });
  return out;
}

/** The order a page is in now, for going back to it. */
export const currentOrder = (page) => Object.fromEntries(spotsOn().map((s) => [spotKey(page, s), movable(s).map(keyOf)]));

export function applyOrder(page, orders) {
  for (const spot of spotsOn()) {
    const saved = orders[spotKey(page, spot)];
    if (!Array.isArray(saved)) continue;
    const list = movable(spot);
    const keys = list.map(keyOf);
    if (new Set(keys).size !== keys.length) continue; // can't tell two apart: leave the page alone
    const want = mergeOrder(keys, saved);
    if (want.join('|') === keys.join('|')) continue;
    // Leave a marker in each slot, then refill the slots in the wanted order.
    const groups = new Map(list.map((el) => {
      const g = [el];
      for (let n = el.nextElementSibling; n && 'follow' in n.dataset; n = n.nextElementSibling) g.push(n);
      return [keyOf(el), g];
    }));
    const slots = list.map((el) => { const m = document.createComment(''); el.before(m); return m; });
    want.forEach((k, i) => slots[i].replaceWith(...groups.get(k)));
  }
}

const title = (el) => {
  const t = el.querySelector('h2, h3, label')?.cloneNode(true);
  t?.querySelectorAll('button').forEach((b) => b.remove());
  return (t?.textContent || (el.matches('.grid') ? 'STATUS TILES' : 'SECTION')).trim();
};

let stop = null;
export const arranging = () => !!stop;
export const stopArranging = () => stop?.();

/** onSave(orders for this page) runs after every move; onReset(keys) when the original order is wanted. */
export function startArranging(page, onSave, onReset, { nav = true } = {}) {
  stop?.();
  document.documentElement.dataset.arranging = 'on';
  const spots = spotsOn().filter((s) => nav || !s.el.matches('nav.main'));
  const bar = document.createElement('div');
  bar.className = 'panel arrange-bar';
  bar.innerHTML = `<b>ARRANGE THIS PAGE</b> <span class="muted">Drag a section by its ⠿ bar, or press ▲ ▼.${nav ? ' Tabs and small tiles drag directly.' : ''} Moves save themselves.</span><div><button class="primary" data-arr="done">✓ DONE</button><button class="warn" data-arr="reset">↺ ORIGINAL ORDER</button></div>`;
  document.querySelector('nav.main').after(bar);
  for (const s of spots) {
    for (const el of movable(s)) {
      if (s.small) { el.classList.add('arr-small'); continue; }
      const h = document.createElement('div');
      h.className = 'arr-handle';
      h.innerHTML = '<span></span><button type="button" data-arr="up" aria-label="Move up">▲</button><button type="button" data-arr="down" aria-label="Move down">▼</button>';
      h.firstChild.textContent = `⠿ ${title(el)}`;
      if (el.tagName === 'DETAILS') { // goes in the heading, so a closed section still shows it
        el.querySelector('summary').prepend(h);
        el.dataset.was = el.open ? '1' : '';
        el.open = false;
      } else el.prepend(h);
    }
  }
  const owner = (node) => { // the movable section a handle or tile belongs to
    for (let el = node; el; el = el.parentElement) {
      const s = spots.find((x) => x.el === el.parentElement);
      if (s && movable(s).includes(el)) return el;
    }
    return null;
  };
  const spotOf = (el) => spots.find((s) => s.el === el.parentElement);
  const save = () => onSave(Object.fromEntries(spots.map((s) => [spotKey(page, s), movable(s).map(keyOf)])));
  // The others move around the dragged section, so it never leaves the page mid-drag.
  const step = (el, dir) => {
    const list = movable(spotOf(el));
    const other = list[list.indexOf(el) + dir];
    if (!other) return false;
    if (dir > 0) el.before(other); else el.after(other);
    return true;
  };
  let drag = null;
  const down = (e) => {
    if (e.target.closest('[data-arr]')) return;
    const grip = e.target.closest('.arr-small, .arr-handle');
    const el = grip && owner(grip);
    if (!el) return;
    e.preventDefault();
    drag = el;
    el.classList.add('arr-drag');
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  };
  const move = (e) => {
    e.preventDefault();
    if (e.clientY < 70) window.scrollBy(0, -14); else if (e.clientY > window.innerHeight - 70) window.scrollBy(0, 14);
    const past = (o, dir) => {
      const r = drag.getBoundingClientRect();
      const b = o.getBoundingClientRect();
      const sameRow = b.top < r.bottom - 4 && b.bottom > r.top + 4;
      const p = sameRow ? e.clientX : e.clientY;
      const mid = sameRow ? b.left + b.width / 2 : b.top + b.height / 2;
      return dir > 0 ? p > mid : p < mid;
    };
    for (const dir of [1, -1]) {
      let moved = false;
      for (;;) {
        const list = movable(spotOf(drag));
        const next = list[list.indexOf(drag) + dir];
        if (!next || !past(next, dir)) break;
        step(drag, dir);
        moved = true;
      }
      if (moved) break; // one direction per move, so it can't flicker back
    }
  };
  const up = () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    if (drag) { drag.classList.remove('arr-drag'); drag = null; save(); }
  };
  // Nothing else on the page works while arranging, so a drag can't press a button.
  const click = (e) => {
    if (!e.target.closest('#app')) return;
    const b = e.target.closest('[data-arr]');
    if (!b && e.target.closest('header.top')) return;
    e.preventDefault();
    e.stopPropagation();
    if (!b) return;
    if (b.dataset.arr === 'done') stop();
    else if (b.dataset.arr === 'reset') { stop(); onReset(spots.map((s) => spotKey(page, s))); } else if (step(owner(b), b.dataset.arr === 'up' ? -1 : 1)) { save(); b.focus(); b.scrollIntoView({ block: 'nearest' }); }
  };
  const noLinkDrag = (e) => { if (e.target.closest?.('#app')) e.preventDefault(); };
  document.addEventListener('dragstart', noLinkDrag);
  document.addEventListener('pointerdown', down);
  document.addEventListener('click', click, true);
  stop = () => {
    stop = null;
    up();
    document.removeEventListener('pointerdown', down);
    document.removeEventListener('click', click, true);
    document.removeEventListener('dragstart', noLinkDrag);
    delete document.documentElement.dataset.arranging;
    bar.remove();
    document.querySelectorAll('.arr-handle').forEach((h) => h.remove());
    document.querySelectorAll('[data-was]').forEach((d) => { d.open = !!d.dataset.was; delete d.dataset.was; });
    document.querySelectorAll('.arr-small').forEach((el) => el.classList.remove('arr-small'));
  };
}
