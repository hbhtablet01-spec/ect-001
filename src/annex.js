// The private annex: item quotas, the real purpose of orders, and hiding places.
// How it is opened is undecided, so nothing in the app leads to it yet.
const random = (n) => crypto.getRandomValues(new Uint8Array(n));

export class Annex {
  /** box: text storage { get(key, fallback), set(key, text), del(key) } */
  constructor(box) { this.box = box; }
  async load(env) {
    try { return cleanData(JSON.parse(this.box.get(`annex:${env}`, '{}'))); } catch { return cleanData(); }
  }
  async save(env, data) { this.box.set(`annex:${env}`, JSON.stringify(cleanData(data))); }
  clear(env) { this.box.del(`annex:${env}`); }
}

// ---------- records ----------
export const BASIS = { person: 'PER PERSON', group: 'PER GROUP', total: 'FIXED TOTAL' };
export const EXTRAS = { hide: 'HIDE THEM', hold: 'HOLD THEM MYSELF', trade: 'TRADE THEM AWAY' };
const text = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const int = (v, lo, hi, d) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && v !== '' && v != null ? Math.max(lo, Math.min(hi, n)) : d;
};
export const newId = () => [...random(8)].map((b) => b.toString(16).padStart(2, '0')).join('');

export function cleanItem(i = {}) {
  return {
    id: text(i.id, 20) || newId(), name: text(i.name, 60).replace(/[{}|]/g, ''),
    each: int(i.each, 1, 999, 1), basis: BASIS[i.basis] ? i.basis : 'person', units: int(i.units, 1, 999, 1),
    spare: int(i.spare, 0, 999, 0), exists: int(i.exists, 1, 9999, null),
    extras: EXTRAS[i.extras] ? i.extras : 'hide', byHand: int(i.byHand, -9999, 9999, 0),
  };
}
export function cleanData(d = {}) {
  return {
    items: (d.items ?? []).map(cleanItem).filter((i) => i.name),
    orders: (d.orders ?? []).map((o) => ({
      missionId: text(o.missionId, 20), itemId: o.itemId ? text(o.itemId, 20) : null, count: int(o.count, 0, 999, 0),
      kind: ['secure', 'deny'].includes(o.kind) ? o.kind : 'note', purpose: text(o.purpose, 300), at: o.at ?? null,
    })),
    caches: (d.caches ?? []).map((c) => ({
      id: text(c.id, 20) || newId(), itemId: text(c.itemId, 20), count: int(c.count, 1, 999, 1),
      where: text(c.where, 120), recovered: !!c.recovered, at: c.at ?? null,
    })),
  };
}

/** How many to keep. Per person and per group multiply by how many there are. */
export const keepTarget = (i) => i.each * (i.basis === 'total' ? 1 : i.units) + i.spare;

/** Where an item stands, worked out from approved missions and hand counts. */
export function itemStatus(item, data, missions, assignments) {
  const orders = Object.fromEntries(data.orders.filter((o) => o.itemId === item.id).map((o) => [o.missionId, o]));
  const count = (ids) => ids.reduce((n, id) => n + (orders[id]?.count ?? 0), 0);
  const delivered = Math.max(0, count(assignments.filter((a) => a.status === 'approved').map((a) => a.missionId)) + item.byHand);
  const out = assignments.filter((a) => a.status === 'assigned').map((a) => a.missionId);
  const board = missions.filter((m) => m.status === 'available' && !out.includes(m.id)).map((m) => m.id);
  const onOrder = count([...out, ...board]);
  const target = keepTarget(item);
  const extra = Math.max(0, delivered - target);
  const hidden = data.caches.filter((c) => c.itemId === item.id && !c.recovered).reduce((n, c) => n + c.count, 0);
  const inPlay = item.exists == null ? null : Math.max(0, item.exists - delivered);
  const need = Math.max(0, target - delivered);
  return {
    target, delivered, kept: delivered - extra, extra, hidden, toHide: Math.max(0, extra - hidden), onOrder, inPlay,
    wantSecure: Math.max(0, need - onOrder),
    wantDeny: inPlay == null ? null : Math.max(0, inPlay - Math.max(need, onOrder)),
  };
}
