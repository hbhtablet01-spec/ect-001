// Encrypted storage for the private annex, plus its arithmetic.
// A random data key encrypts the records (AES-GCM). That key is itself locked
// twice: once with the private code, once with a recovery key. Without one of
// the two, the records cannot be read, not even from a backup file.
const ROUNDS = 310000;
export const MIN_CODE = 8;
const enc = new TextEncoder();
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const un64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const random = (n) => crypto.getRandomValues(new Uint8Array(n));
const normal = (code) => String(code).toUpperCase().replace(/[^A-Z0-9]/g, '');

async function lockerFor(code, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(normal(code)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key, bytes) {
  const iv = random(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
  let s = '';
  for (const b of ct) s += String.fromCharCode(b); // one at a time: records can be long
  return { iv: b64(iv), ct: btoa(s) };
}
const unseal = async (key, box) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(box.iv) }, key, un64(box.ct)));
async function wrap(raw, code) {
  const salt = random(16);
  return { salt: b64(salt), ...(await seal(await lockerFor(code, salt), raw)) };
}
async function unwrap(box, code) {
  try { return await unseal(await lockerFor(code, un64(box.salt)), box); } catch { return null; }
}

export class Annex {
  /** box: text storage { get(key, fallback), set(key, text), del(key) } */
  constructor(box) { this.box = box; this.key = null; this.raw = null; }

  get record() { try { return JSON.parse(this.box.get('annexkey', 'null')); } catch { return null; } }
  get open() { return !!this.key; }

  async create(code, recovery) {
    const raw = random(32);
    this.box.set('annexkey', JSON.stringify({ id: b64(random(9)), code: await wrap(raw, code), recovery: await wrap(raw, recovery) }));
    await this._use(raw);
  }
  async _use(raw) {
    this.raw = raw;
    this.key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }

  /** Opens with the private code (or, with recovery: true, the recovery key). */
  async unlock(code, { recovery = false } = {}) {
    const rec = this.record;
    if (!rec || normal(code).length < MIN_CODE) return false;
    const raw = await unwrap(recovery ? rec.recovery : rec.code, code);
    if (!raw) return false;
    await this._use(raw);
    return true;
  }
  /** Is this the private code? Changes nothing. */
  async matches(code) {
    const rec = this.record;
    return !!rec && normal(code).length >= MIN_CODE && !!(await unwrap(rec.code, code));
  }
  lock() { this.key = null; this.raw = null; }

  async changeCode(code) {
    const rec = this.record;
    rec.code = await wrap(this.raw, code);
    this.box.set('annexkey', JSON.stringify(rec));
  }

  async load(env) {
    const blob = this.box.get(`annex:${env}`, null);
    if (!blob) return cleanData();
    return cleanData(JSON.parse(new TextDecoder().decode(await unseal(this.key, JSON.parse(blob)))));
  }
  async save(env, data) {
    if (!this.key) throw new Error('LOCKED. NOTHING SAVED.');
    this.box.set(`annex:${env}`, JSON.stringify(await seal(this.key, enc.encode(JSON.stringify(cleanData(data))))));
  }
  clear(env) { this.box.del(`annex:${env}`); }
  destroy() { this.lock(); ['annexkey', 'annex:live', 'annex:training', 'annexnote'].forEach((k) => this.box.del(k)); }

  // Backups carry the records still encrypted.
  forBackup(env) {
    const rec = this.record;
    return rec ? { key: rec, blob: this.box.get(`annex:${env}`, null) } : undefined;
  }
  fromBackup(env, saved) {
    if (!saved?.key?.id || !saved.key.code || !saved.key.recovery) return;
    const mine = this.record;
    // Records made under a different key can't be read here, so this terminal's own are kept.
    if (mine && mine.id !== saved.key.id) { this.box.set('annexnote', '1'); return; }
    if (!mine) this.box.set('annexkey', JSON.stringify(saved.key));
    if (typeof saved.blob === 'string') this.box.set(`annex:${env}`, saved.blob);
    else this.clear(env);
  }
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
