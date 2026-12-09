// All saving and loading. Uses IndexedDB (the browser's built-in database).
// LIVE and TRAINING are two completely separate databases, so practice
// data can never leak into the real event.
import {
  defaultEconomy, rewardFor, budgetProblems, validateEconomy, balances, meetsRank, rankNameAt,
} from './economy.js';
import { chainStepMission, validateMission, missingMissionFields, coreKeyOf } from './generator.js';
import { POOLS, renameCategory } from './content.js';
import { isIcon } from './insignia.js';
import { cleanCommendation } from './commendations.js';

// A contractor's picture: one of the 12 icons, or an uploaded picture (gray JPEG, like the Codex).
const PIC_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
function pictureFields({ icon, pic } = {}) {
  if (pic) {
    if (typeof pic !== 'string' || !PIC_PATTERN.test(pic) || pic.length > 400000) throw new Error('PICTURE NOT ACCEPTED');
    return { pic, icon: null };
  }
  return { pic: null, icon: isIcon(icon) ? icon : null };
}
import { cleanPlan, planOptions } from './warplan.js';
import { departmentPools } from './departments.js';

export const SCHEMA_VERSION = 1;
export const APP_VERSION = '1.0.0-dev-49';
const STORES = ['meta', 'contractors', 'missions', 'assignments', 'ledger', 'log'];
// Stores wiped by "Start new event". Missions (the library) and settings are kept.
const EVENT_STORES = ['contractors', 'assignments', 'ledger', 'log'];

export const DB_NAMES = { live: 'ect-live', training: 'ect-training', demo: 'ect-demo' };

const req = (r) => new Promise((resolve, reject) => {
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
const done = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  tx.onerror = () => reject(tx.error || new Error('Transaction failed'));
});

export function defaultSettings() {
  return {
    eventName: 'REV BABYLON',
    maxActivePerContractor: 2,
    economy: defaultEconomy(),
    recentTemplateIds: [],
    warPlan: cleanPlan(),
    lastBackupAt: null,
  };
}

export class Store {
  constructor(env, idb = globalThis.indexedDB) {
    if (!DB_NAMES[env]) throw new Error(`Unknown environment ${env}`);
    this.env = env;
    this.idb = idb;
    this.db = null;
    this.codex = async () => []; // set by the app: where Codex entries come from
    this.agenda = false; // set by the app: may [CLASSIFIED] directives shape generated missions?
    this.department = null; // set by the app: the terminal's department (src/departments.js), from the operator's ROLE
  }

  async open() {
    const r = this.idb.open(DB_NAMES[this.env], SCHEMA_VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) {
          const os = db.createObjectStore(name, { keyPath: name === 'meta' ? 'key' : 'id' });
          if (name === 'assignments') {
            os.createIndex('byContractor', 'contractorId');
            os.createIndex('byStatus', 'status');
          }
          if (name === 'ledger') os.createIndex('byContractor', 'contractorId');
        }
      }
    };
    this.db = await req(r);
    // Best effort: ask the browser not to clear our data under storage pressure.
    try { await globalThis.navigator?.storage?.persist?.(); } catch { /* not supported */ }
    if (!(await this.getMeta('settings'))) await this.saveSettings(defaultSettings());
    await this.repairMissions();
    return this;
  }

  close() { this.db?.close(); this.db = null; }

  // ---------- low level ----------
  async getMeta(key) {
    const tx = this.db.transaction('meta');
    const row = await req(tx.objectStore('meta').get(key));
    return row?.value;
  }
  async all(store) {
    const tx = this.db.transaction(store);
    return req(tx.objectStore(store).getAll());
  }
  async get(store, id) {
    const tx = this.db.transaction(store);
    return req(tx.objectStore(store).get(id));
  }

  // Next readable ID like CTR-0001, computed inside the caller's transaction.
  // taken: an extra check, so a number someone typed in by hand is skipped.
  async _nextId(tx, prefix, taken = null) {
    const meta = tx.objectStore('meta');
    const row = (await req(meta.get(`counter:${prefix}`))) ?? { key: `counter:${prefix}`, value: 0 };
    let id;
    do { row.value += 1; id = `${prefix}-${String(row.value).padStart(4, '0')}`; } while (taken && await taken(id));
    meta.put(row);
    return id;
  }
  // A contractor ID is taken if a contractor has it, or if history still uses it (a deleted contractor's).
  async _contractorIdTaken(tx, id) {
    if (await req(tx.objectStore('contractors').get(id))) return true;
    if ((await req(tx.objectStore('ledger').index('byContractor').count(id))) > 0) return true;
    return (await req(tx.objectStore('assignments').getAll())).some((a) => a.contractorId === id || a.completedBy === id);
  }
  _log(tx, action, details) {
    tx.objectStore('log').put({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, at: new Date().toISOString(), action, details });
  }

  // ---------- settings ----------
  async settings() {
    const s = { ...defaultSettings(), ...(await this.getMeta('settings')) };
    // dev-49: the Enclave currency's default name is Credits (a name someone changed is kept).
    for (const c of s.economy?.currencies ?? []) if (c.id === 'chits' && c.name === 'Requisition Chits') c.name = 'Credits';
    return s;
  }
  async saveSettings(s) {
    const problems = validateEconomy(s.economy);
    if (problems.length) throw new Error(`Settings not saved: ${problems.join('; ')}`);
    const tx = this.db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put({ key: 'settings', value: s });
    await done(tx);
  }

  // ---------- contractors ----------
  async registerContractor({ callsign, affiliation = '', notes = '', icon = null, pic = null }) {
    const name = String(callsign || '').trim();
    if (!name) throw new Error('CALLSIGN REQUIRED');
    const look = pictureFields({ icon, pic });
    const tx = this.db.transaction(['meta', 'contractors', 'assignments', 'ledger', 'log'], 'readwrite');
    const id = await this._nextId(tx, 'CTR', (x) => this._contractorIdTaken(tx, x));
    const c = { id, callsign: name.toUpperCase(), affiliation: affiliation.trim(), notes: notes.trim(), status: 'active', registeredAt: new Date().toISOString() };
    if (look.icon) c.icon = look.icon;
    if (look.pic) c.pic = look.pic;
    tx.objectStore('contractors').add(c);
    this._log(tx, 'register', { id });
    await done(tx);
    return c;
  }

  async updateContractor(id, changes) {
    const tx = this.db.transaction(['contractors', 'log'], 'readwrite');
    const os = tx.objectStore('contractors');
    const c = await req(os.get(id));
    if (!c) throw new Error('CONTRACTOR NOT FOUND');
    const allowed = ['callsign', 'affiliation', 'notes', 'status', 'location'];
    for (const k of allowed) if (k in changes) c[k] = k === 'callsign' ? String(changes[k]).trim().toUpperCase() : changes[k];
    if ('location' in changes) { // last known location: a short line, gone when emptied
      const where = String(changes.location ?? '').trim().slice(0, 120);
      if (where) c.location = where; else delete c.location;
    }
    os.put(c);
    this._log(tx, 'contractor-edit', { id });
    await done(tx);
    return c;
  }

  /**
   * EDIT PROFILE: callsign, affiliation, rank adjustment and the ID itself.
   * Callsigns may repeat; IDs may not (history of deleted contractors counts too).
   * A new ID is carried over to every assignment, reward and reserved mission at once.
   */
  async editContractor(id, { callsign, affiliation, rankAdjust, karmaAdjust, newId, icon, pic } = {}) {
    const stores = ['contractors', 'assignments', 'ledger', 'missions', 'log'];
    const tx = this.db.transaction(stores, 'readwrite');
    const fail = (msg) => { tx.abort(); throw new Error(msg); };
    const c = await req(tx.objectStore('contractors').get(id));
    if (!c) fail('CONTRACTOR NOT FOUND');
    if (callsign !== undefined) {
      const name = String(callsign).trim().toUpperCase().slice(0, 40);
      if (!name) fail('CALLSIGN REQUIRED');
      c.callsign = name;
    }
    if (affiliation !== undefined) c.affiliation = String(affiliation).trim().slice(0, 60);
    if (icon !== undefined || pic !== undefined) {
      let look;
      try { look = pictureFields({ icon, pic }); } catch (e) { fail(e.message); }
      delete c.icon; delete c.pic;
      if (look.icon) c.icon = look.icon;
      if (look.pic) c.pic = look.pic;
    }
    if (rankAdjust !== undefined) {
      const n = Math.round(Number(rankAdjust));
      if (Number.isFinite(n) && n) c.rankAdjust = n; else delete c.rankAdjust;
    }
    if (karmaAdjust !== undefined) { // karma set by hand, on top of what missions earned
      const n = Math.max(-999, Math.min(999, Math.round(Number(karmaAdjust))));
      if (Number.isFinite(n) && n) c.karmaAdjust = n; else delete c.karmaAdjust;
    }
    const to = newId === undefined ? id : String(newId).trim().toUpperCase();
    if (to !== id) {
      if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(to)) fail('ID: 1 TO 20 LETTERS, NUMBERS OR DASHES');
      if (await this._contractorIdTaken(tx, to)) fail(`ID ${to} IS ALREADY IN USE`);
      for (const a of await req(tx.objectStore('assignments').getAll())) {
        if (a.contractorId !== id && a.completedBy !== id) continue;
        if (a.contractorId === id) a.contractorId = to;
        if (a.completedBy === id) a.completedBy = to;
        tx.objectStore('assignments').put(a);
      }
      for (const e of await req(tx.objectStore('ledger').index('byContractor').getAll(id))) tx.objectStore('ledger').put({ ...e, contractorId: to });
      for (const m of await req(tx.objectStore('missions').getAll())) if (m.reservedFor === id) tx.objectStore('missions').put({ ...m, reservedFor: to });
      tx.objectStore('contractors').delete(id);
      c.id = to;
    }
    tx.objectStore('contractors').put(c);
    this._log(tx, 'contractor-profile', to === id ? { id } : { id: to, was: id });
    await done(tx);
    return c;
  }

  /**
   * A TESTING page result, kept on the contractor (so it follows ID changes and is in backups).
   * kind 'special' = { S, P, E, C, I, A, L }; kind 'health' = { condition, severity }. Replaces the old one.
   */
  async recordTest(id, kind, result) {
    if (!['special', 'health'].includes(kind)) throw new Error('UNKNOWN TEST');
    const tx = this.db.transaction(['contractors', 'log'], 'readwrite');
    const c = await req(tx.objectStore('contractors').get(id));
    if (!c) { tx.abort(); throw new Error('CONTRACTOR NOT FOUND'); }
    c[kind] = { ...result, at: new Date().toISOString() };
    tx.objectStore('contractors').put(c);
    this._log(tx, 'test', { id, kind });
    await done(tx);
    return c;
  }

  /** A commendation written by the director. Kept on the contractor, so it follows ID changes. */
  async commend(id, raw) {
    const entry = cleanCommendation(raw);
    const tx = this.db.transaction(['contractors', 'log'], 'readwrite');
    const c = await req(tx.objectStore('contractors').get(id));
    if (!c) { tx.abort(); throw new Error('CONTRACTOR NOT FOUND'); }
    const h = { id: `H-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, ...entry, at: new Date().toISOString() };
    c.commendations = [...(c.commendations ?? []), h];
    tx.objectStore('contractors').put(c);
    this._log(tx, 'commend', { id, name: h.name });
    await done(tx);
    return h;
  }
  async revokeCommendation(id, commendationId) {
    const tx = this.db.transaction(['contractors', 'log'], 'readwrite');
    const c = await req(tx.objectStore('contractors').get(id));
    if (!c || !(c.commendations ?? []).some((h) => h.id === commendationId)) { tx.abort(); throw new Error('COMMENDATION NOT FOUND'); }
    c.commendations = c.commendations.filter((h) => h.id !== commendationId);
    tx.objectStore('contractors').put(c);
    this._log(tx, 'revoke-commendation', { id, commendationId });
    await done(tx);
  }

  /**
   * Permanently deletes a contractor's record (callsign, affiliation, notes).
   * In the same transaction: their active assignments are canceled and chain parts reserved for them are withdrawn.
   * Completed history and ledger entries stay (under the bare ID, with no callsign) so event totals and owed
   * rewards remain correct.
   */
  async deleteContractor(id) {
    const tx = this.db.transaction(['contractors', 'assignments', 'missions', 'log'], 'readwrite');
    const c = await req(tx.objectStore('contractors').get(id));
    if (!c) { tx.abort(); throw new Error('CONTRACTOR NOT FOUND'); }
    const now = new Date().toISOString();
    const theirs = await req(tx.objectStore('assignments').index('byContractor').getAll(id));
    let canceled = 0;
    const released = new Set(); // one-of-a-kind missions they were holding go back on the board
    for (const a of theirs) {
      if (a.status !== 'assigned') continue;
      a.status = 'cancelled';
      a.reviewedAt = now;
      a.history.push({ at: now, status: 'cancelled', note: 'contractor deleted' });
      tx.objectStore('assignments').put(a);
      canceled += 1;
      released.add(a.missionId);
    }
    const missions = await req(tx.objectStore('missions').getAll());
    let withdrawn = 0;
    for (const m of missions) {
      if (m.status === 'taken' && released.has(m.id)) { m.status = 'available'; tx.objectStore('missions').put(m); }
      if (m.reservedFor === id && m.status === 'available') { m.status = 'withdrawn'; tx.objectStore('missions').put(m); withdrawn += 1; }
    }
    tx.objectStore('contractors').delete(id);
    this._log(tx, 'contractor-delete', { id, canceled, withdrawn });
    await done(tx);
    return { canceled, withdrawn };
  }

  // ---------- missions (the library / board) ----------
  /** Puts back fields that dev-9/dev-10 lost on publish. Promised rewards are never touched. */
  async repairMissions() {
    const tx = this.db.transaction(['missions', 'assignments'], 'readwrite');
    let fixed = 0;
    for (const m of await req(tx.objectStore('missions').getAll())) {
      const add = { ...(m.status === 'available' ? missingMissionFields(m) : null) };
      if (renameCategory(m.category) !== m.category) add.category = renameCategory(m.category);
      if (Object.keys(add).length) { tx.objectStore('missions').put({ ...m, ...add }); fixed += 1; }
    }
    for (const a of await req(tx.objectStore('assignments').getAll())) {
      const add = { ...(a.status === 'assigned' ? missingMissionFields(a.snapshot) : null) };
      if (a.snapshot && renameCategory(a.snapshot.category) !== a.snapshot.category) add.category = renameCategory(a.snapshot.category);
      if (Object.keys(add).length) { a.snapshot = { ...a.snapshot, ...add }; tx.objectStore('assignments').put(a); fixed += 1; }
    }
    await done(tx);
    return fixed;
  }

  async createMission(data, { reservedFor = null } = {}) {
    const m = {
      title: String(data.title || '').trim().toUpperCase(),
      category: renameCategory(data.category) || 'Bring Items',
      difficulty: data.difficulty || 'standard',
      minutes: Number(data.minutes) || 15,
      objective: String(data.objective || '').trim(),
      deliverable: String(data.deliverable || '').trim(),
      verification: (data.verification || []).map((v) => String(v).trim()).filter(Boolean),
      benefit: String(data.benefit || '').trim() || 'Serves the Enclave.',
      templateId: data.templateId ?? null,
      generation: data.generation ?? null,
      chain: data.chain ?? null,
      ...this._access(data),
    };
    // Everything else the generator made that must survive publishing.
    for (const k of ['needs', 'fallback', 'prep', 'score', 'tier', 'issued', 'single', 'vital', 'intel', 'goal', 'sponsor', 'refs', 'scarcity', 'ask', 'karma', 'directive']) {
      if (data[k] != null) m[k] = structuredClone(data[k]);
    }
    this._checkAccess(m);
    const problems = validateMission(m);
    if (problems.length) throw new Error(`MISSION REJECTED: ${problems.join(', ')}`);
    const tx = this.db.transaction(['meta', 'missions', 'log'], 'readwrite');
    m.id = await this._nextId(tx, 'OP');
    m.status = 'available';
    m.reservedFor = reservedFor;
    m.createdAt = new Date().toISOString();
    tx.objectStore('missions').add(m);
    this._log(tx, 'mission-create', { id: m.id, generated: !!m.generation });
    await done(tx);
    if (m.templateId) {
      const s = await this.settings();
      s.recentTemplateIds = [m.templateId, ...s.recentTemplateIds.filter((x) => x !== m.templateId)].slice(0, 5);
      await this.saveSettings(s);
    }
    return m;
  }

  // access: 'open' = open bounty (anyone who delivers is paid, any rank);
  // 'ranked' = assigned to a contractor with at least `minRank` of the rank reward.
  _access({ access, minRank }) {
    if (access === 'open') return { access: 'open', minRank: 0 };
    return { access: 'ranked', minRank: Math.max(0, Number(minRank) || 0) };
  }
  _checkAccess(m) {
    if (m.access !== 'open') return;
    if (m.chain) throw new Error('CHAIN PARTS CANNOT BE OPEN BOUNTIES');
    if (m.issued) throw new Error('THIS MISSION NEEDS AN ITEM ISSUED, SO IT CANNOT BE AN OPEN BOUNTY');
  }

  /** Core missions already on the board or played this event, so the generator won't repeat them. */
  async usedCores() {
    const [ms, as] = await Promise.all([this.all('missions'), this.all('assignments')]);
    const played = new Set(as.map((a) => a.missionId));
    return new Set(ms.filter((m) => m.status !== 'withdrawn' || played.has(m.id)).map(coreKeyOf).filter(Boolean));
  }

  /** Generator options from this event's War Plan, plus the cores already used. */
  async generatorOptions() {
    const s = await this.settings();
    const o = planOptions(s.warPlan, POOLS, await this.codex().catch(() => []), await this.goalState(), { directives: this.agenda });
    if (this.department) o.pools = { ...departmentPools(this.department), ...o.pools };
    return { ...o, used: await this.usedCores() };
  }

  /** War Plan goals: how many are in, and how many are on the board or out. */
  async goalState() {
    const [ms, as] = await Promise.all([this.all('missions'), this.all('assignments')]);
    const state = {};
    const add = (g, key) => {
      if (!g) return;
      const s = (state[`${g.list}|${g.name.toLowerCase()}`] ??= { delivered: 0, onOrder: 0 });
      s[key] += Number(g.count) || 0;
    };
    for (const m of ms) if (m.status === 'available') add(m.goal, 'onOrder');
    for (const a of as) {
      if (a.status === 'approved') add(a.snapshot?.goal, 'delivered');
      if (a.status === 'assigned') add(a.snapshot?.goal, 'onOrder');
    }
    return state;
  }

  async setMissionAccess(id, access) {
    const tx = this.db.transaction(['missions', 'log'], 'readwrite');
    const m = await req(tx.objectStore('missions').get(id));
    if (!m || m.status !== 'available') { tx.abort(); throw new Error('MISSION NOT AVAILABLE'); }
    Object.assign(m, this._access(access));
    try { this._checkAccess(m); } catch (e) { tx.abort(); throw e; }
    tx.objectStore('missions').put(m);
    this._log(tx, 'mission-access', { id, access: m.access, minRank: m.minRank });
    await done(tx);
    return m;
  }

  async setMissionStatus(id, status) {
    if (!['available', 'withdrawn'].includes(status)) throw new Error('bad status');
    const tx = this.db.transaction(['missions', 'log'], 'readwrite');
    const m = await req(tx.objectStore('missions').get(id));
    if (!m) throw new Error('MISSION NOT FOUND');
    m.status = status;
    tx.objectStore('missions').put(m);
    this._log(tx, 'mission-status', { id, status });
    await done(tx);
    return m;
  }

  // ---------- assignments ----------
  // by: who assigned it (the terminal operator, "RANK NAME"), kept on the record.
  async assign(missionId, contractorId, { override = false, by = '' } = {}) {
    const settings = await this.settings();
    const ledger = await this.all('ledger');
    const tx = this.db.transaction(['meta', 'missions', 'contractors', 'assignments', 'log'], 'readwrite');
    const m = await req(tx.objectStore('missions').get(missionId));
    const c = await req(tx.objectStore('contractors').get(contractorId));
    if (!m || m.status !== 'available') { tx.abort(); throw new Error('MISSION NOT AVAILABLE'); }
    if (!c || c.status !== 'active') { tx.abort(); throw new Error('CONTRACTOR NOT ACTIVE'); }
    if (m.reservedFor && m.reservedFor !== contractorId) { tx.abort(); throw new Error(`RESERVED FOR ${m.reservedFor}`); }
    if (m.access === 'open') { tx.abort(); throw new Error('OPEN BOUNTY: NO ASSIGNMENT NEEDED. USE CASH IN WHEN IT IS DELIVERED'); }
    // Rank check. A chain part already earned by this contractor is always theirs.
    if (!override && m.reservedFor !== contractorId
      && !meetsRank(settings.economy, balances(ledger)[contractorId], m.minRank, c.rankAdjust)) {
      tx.abort(); throw new Error(`RANK TOO LOW: REQUIRES ${rankNameAt(settings.economy, m.minRank)}`);
    }
    const theirs = await req(tx.objectStore('assignments').index('byContractor').getAll(contractorId));
    const active = theirs.filter((a) => a.status === 'assigned');
    if (active.some((a) => a.missionId === missionId)) { tx.abort(); throw new Error('ALREADY ASSIGNED TO THIS CONTRACTOR'); }
    if (!override && active.length >= settings.maxActivePerContractor) {
      tx.abort(); throw new Error(`ACTIVE LIMIT REACHED (${settings.maxActivePerContractor})`);
    }
    const reward = rewardFor(settings.economy, m.difficulty, m);
    const over = budgetProblems(settings.economy, ledger, reward);
    if (over.length && !override) { tx.abort(); throw new Error(`REWARD BUDGET EXCEEDED: ${over.join('; ')}`); }
    const id = await this._nextId(tx, 'ASN');
    const a = {
      id, missionId, contractorId, status: 'assigned',
      // Snapshot: exactly what was promised, frozen at assignment time.
      snapshot: { ...m },
      reward,
      assignedAt: new Date().toISOString(),
      history: [{ at: new Date().toISOString(), status: 'assigned' }],
    };
    const who = String(by ?? '').trim().slice(0, 82);
    if (who) a.assignedBy = who;
    tx.objectStore('assignments').add(a);
    if (m.reservedFor) { m.status = 'withdrawn'; tx.objectStore('missions').put(m); }
    // One-of-a-kind items: off the board while someone holds the mission.
    else if (m.single) { m.status = 'taken'; tx.objectStore('missions').put(m); }
    this._log(tx, 'assign', { id, missionId, contractorId, override });
    await done(tx);
    return a;
  }

  /**
   * decision: 'approve' | 'fail' | 'cancel'. (NEEDS REVISION was removed in dev-40: to send
   * someone back out, just leave the mission open. Old records may still show it in their history.)
   * Approval writes the assignment AND its reward entries in ONE transaction,
   * and reward entries use fixed IDs, so a double-tap can never pay twice.
   * completedBy: on approval, the contractor who actually brought the
   * deliverable in (e.g. took it from the original contractor). They get paid
   * and any next chain part. Defaults to the assigned contractor.
   */
  async review(assignmentId, decision, note = '', { completedBy = null } = {}) {
    if (!['approve', 'fail', 'cancel'].includes(decision)) throw new Error('bad decision');
    const settings = await this.settings();
    const genOptions = await this.generatorOptions();
    const tx = this.db.transaction(['meta', 'assignments', 'ledger', 'missions', 'contractors', 'log'], 'readwrite');
    const os = tx.objectStore('assignments');
    const a = await req(os.get(assignmentId));
    if (!a) { tx.abort(); throw new Error('ASSIGNMENT NOT FOUND'); }
    if (a.status !== 'assigned') { tx.abort(); throw new Error(`ALREADY ${a.status.toUpperCase()}`); }
    let payee = a.contractorId;
    if (decision === 'approve' && completedBy && completedBy !== a.contractorId) {
      const who = await req(tx.objectStore('contractors').get(completedBy));
      if (!who) { tx.abort(); throw new Error('COMPLETING CONTRACTOR NOT FOUND'); }
      payee = completedBy;
      a.completedBy = completedBy;
      note = [`COMPLETED BY ${who.callsign} (${who.id})`, note].filter(Boolean).join(' · ');
    }
    const now = new Date().toISOString();
    let unlocked = null;
    a.status = { approve: 'approved', fail: 'failed', cancel: 'cancelled' }[decision];
    a.reviewedAt = now;
    a.history.push({ at: now, status: a.status, note });
    a.lastNote = note;
    if (decision === 'approve') {
      for (const [currencyId, amount] of Object.entries(a.reward)) {
        const cur = settings.economy.currencies.find((c) => c.id === currencyId);
        tx.objectStore('ledger').add({
          id: `${a.id}:${currencyId}`, assignmentId: a.id, contractorId: payee,
          currencyId, amount, physical: cur ? cur.physical : true,
          earnedAt: now, paidAt: null, reversed: false,
        });
      }
      const ch = a.snapshot.chain;
      if (ch && ch.step + 1 < ch.total) {
        // Seed from the assignment ID: varied across assignments, but the same for the same records (DEMO MODE).
        const seed = [...a.id].reduce((h, ch2) => (Math.imul(h, 31) + ch2.charCodeAt(0)) >>> 0, 7 + ch.step);
        const next = chainStepMission(ch.id, ch.step + 1, seed, genOptions);
        if (next) {
          next.id = await this._nextId(tx, 'OP');
          next.status = 'available';
          next.reservedFor = payee;
          next.createdAt = now;
          tx.objectStore('missions').add(next);
          unlocked = next;
        }
      }
    }
    if (decision === 'fail' || decision === 'cancel') {
      const m = await req(tx.objectStore('missions').get(a.missionId));
      if (m?.status === 'taken') { m.status = 'available'; tx.objectStore('missions').put(m); }
    }
    os.put(a);
    this._log(tx, 'review', { id: a.id, decision, completedBy: payee, unlocked: unlocked?.id ?? null });
    await done(tx);
    return { assignment: a, unlocked };
  }

  /**
   * Open bounty: whoever brings the deliverable in is paid on the spot, with
   * no assignment beforehand and whatever their rank. One transaction, and the
   * bounty closes with it, so it can never be paid twice. The active-mission
   * limit does not apply; the reward budget does.
   */
  async cashIn(missionId, contractorId) {
    const settings = await this.settings();
    const tx = this.db.transaction(['meta', 'missions', 'contractors', 'assignments', 'ledger', 'log'], 'readwrite');
    const m = await req(tx.objectStore('missions').get(missionId));
    const c = await req(tx.objectStore('contractors').get(contractorId));
    const stop = (msg) => { tx.abort(); throw new Error(msg); };
    if (!m || m.status !== 'available') stop('BOUNTY ALREADY CLOSED');
    if (m.access !== 'open') stop('NOT AN OPEN BOUNTY');
    if (!c || c.status !== 'active') stop('CONTRACTOR NOT ACTIVE');
    const reward = rewardFor(settings.economy, m.difficulty, m);
    const over = budgetProblems(settings.economy, await req(tx.objectStore('ledger').getAll()), reward);
    if (over.length) stop(`REWARD BUDGET EXCEEDED: ${over.join('; ')}`);
    const now = new Date().toISOString();
    const a = {
      id: await this._nextId(tx, 'ASN'), missionId, contractorId, status: 'approved', bounty: true,
      snapshot: { ...m }, reward, assignedAt: now, reviewedAt: now, lastNote: 'BOUNTY CASH-IN',
      history: [{ at: now, status: 'approved', note: 'BOUNTY CASH-IN' }],
    };
    tx.objectStore('assignments').add(a);
    for (const [currencyId, amount] of Object.entries(reward)) {
      const cur = settings.economy.currencies.find((x) => x.id === currencyId);
      tx.objectStore('ledger').add({
        id: `${a.id}:${currencyId}`, assignmentId: a.id, contractorId,
        currencyId, amount, physical: cur ? cur.physical : true,
        earnedAt: now, paidAt: null, reversed: false,
      });
    }
    m.status = 'claimed';
    tx.objectStore('missions').put(m);
    this._log(tx, 'bounty', { id: a.id, missionId, contractorId });
    await done(tx);
    return { assignment: a };
  }

  async markPaid(ledgerId) {
    const tx = this.db.transaction(['ledger', 'log'], 'readwrite');
    const e = await req(tx.objectStore('ledger').get(ledgerId));
    if (!e) { tx.abort(); throw new Error('ENTRY NOT FOUND'); }
    if (e.paidAt) { tx.abort(); throw new Error('ALREADY PAID'); }
    e.paidAt = new Date().toISOString();
    tx.objectStore('ledger').put(e);
    this._log(tx, 'paid', { id: e.id });
    await done(tx);
    return e;
  }

  async reverseEntry(ledgerId, reason) {
    if (!String(reason || '').trim()) throw new Error('REASON REQUIRED');
    const tx = this.db.transaction(['ledger', 'log'], 'readwrite');
    const e = await req(tx.objectStore('ledger').get(ledgerId));
    if (!e || e.reversed) { tx.abort(); throw new Error('CANNOT REVERSE'); }
    e.reversed = true; e.reversedReason = reason; e.reversedAt = new Date().toISOString();
    tx.objectStore('ledger').put(e);
    this._log(tx, 'reverse', { id: e.id, reason });
    await done(tx);
  }

  // ---------- backup / restore / reset ----------
  async exportData() {
    // Stamp the backup time first so it is included inside the backup itself.
    const exportedAt = new Date().toISOString();
    const st = await this.settings();
    st.lastBackupAt = exportedAt;
    await this.saveSettings(st);
    const data = {};
    for (const s of STORES) data[s] = await this.all(s);
    const payload = {
      format: 'ECT-BACKUP', schemaVersion: SCHEMA_VERSION, appVersion: APP_VERSION,
      environment: this.env, exportedAt,
      counts: Object.fromEntries(STORES.map((s) => [s, data[s].length])),
      data,
    };
    payload.checksum = await checksum(JSON.stringify(payload.data));
    return payload;
  }

  /** When the records last changed (the newest log entry), or null. Log ids start with the time, so the last key is the newest. */
  async lastChangeAt() {
    const tx = this.db.transaction('log');
    const cur = await req(tx.objectStore('log').openCursor(null, 'prev'));
    return cur?.value?.at ?? null;
  }

  /** Checks a backup without changing anything. Returns { ok, problems, counts }. */
  async checkBackup(payload) {
    const problems = [];
    if (!payload || payload.format !== 'ECT-BACKUP') problems.push('Not an ECT backup file');
    else {
      if (payload.schemaVersion > SCHEMA_VERSION) problems.push('Backup is from a newer app version');
      if (payload.environment !== this.env) problems.push(`Backup is for ${String(payload.environment).toUpperCase()}, but you are in ${this.env.toUpperCase()}`);
      for (const s of STORES) if (!Array.isArray(payload.data?.[s])) problems.push(`Missing section: ${s}`);
      if (!problems.length) {
        const sum = await checksum(JSON.stringify(payload.data));
        if (payload.checksum && sum !== payload.checksum) problems.push('File is damaged (checksum mismatch)');
        const settings = payload.data.meta.find((m) => m.key === 'settings');
        if (!settings) problems.push('Backup has no settings');
        else {
          const ep = validateEconomy(settings.value.economy);
          if (ep.length) problems.push(...ep);
        }
      }
    }
    return { ok: problems.length === 0, problems, counts: payload?.counts ?? {} };
  }

  /** Replaces everything in this environment with the backup, all-or-nothing. */
  async restore(payload) {
    const check = await this.checkBackup(payload);
    if (!check.ok) throw new Error(`RESTORE BLOCKED: ${check.problems.join('; ')}`);
    const tx = this.db.transaction(STORES, 'readwrite');
    for (const s of STORES) {
      const os = tx.objectStore(s);
      os.clear();
      for (const row of payload.data[s]) os.put(row);
    }
    await done(tx);
  }

  /** Puts a canceled assignment back to open, if its mission has not been taken by someone else since. */
  async undoCancel(assignmentId) {
    const tx = this.db.transaction(['assignments', 'missions', 'log'], 'readwrite');
    const a = await req(tx.objectStore('assignments').get(assignmentId));
    if (!a) { tx.abort(); throw new Error('ASSIGNMENT NOT FOUND'); }
    if (a.status !== 'cancelled') { tx.abort(); throw new Error('ONLY A CANCELED ASSIGNMENT CAN BE UNDONE'); }
    const m = await req(tx.objectStore('missions').get(a.missionId));
    // Reserved chain parts stay withdrawn while out; everything else must still be on the board.
    if (m && m.status !== (m.reservedFor ? 'withdrawn' : 'available')) { tx.abort(); throw new Error('CANNOT UNDO: THE MISSION HAS BEEN TAKEN OR CLOSED SINCE'); }
    if (m?.single) { m.status = 'taken'; tx.objectStore('missions').put(m); } // only single-use missions are held while out
    a.status = 'assigned';
    delete a.reviewedAt;
    a.history.push({ at: new Date().toISOString(), status: 'cancellation undone', note: '' });
    a.lastNote = '';
    tx.objectStore('assignments').put(a);
    this._log(tx, 'undo-cancel', { id: a.id });
    await done(tx);
    return a;
  }

  /** Clears contractors, assignments, rewards and log. Keeps missions + settings. */
  async startNewEvent(eventName) {
    const tx = this.db.transaction([...EVENT_STORES, 'meta', 'missions'], 'readwrite');
    for (const s of EVENT_STORES) tx.objectStore(s).clear();
    const meta = tx.objectStore('meta');
    for (const p of ['CTR', 'ASN']) meta.delete(`counter:${p}`);
    // Chain follow-ups were reserved for old contractors; drop them.
    const missions = await req(tx.objectStore('missions').getAll());
    for (const m of missions) {
      // Finished bounties are gone too, so their core missions can come up again.
      if (m.reservedFor || m.status === 'claimed') tx.objectStore('missions').delete(m.id);
      else if (m.status === 'taken') { m.status = 'available'; tx.objectStore('missions').put(m); }
    }
    const row = await req(meta.get('settings'));
    if (eventName) row.value.eventName = eventName;
    row.value.warPlan = cleanPlan(); // circumstances change every year
    meta.put(row);
    await done(tx);
  }

  async wipeAll() {
    const tx = this.db.transaction(STORES, 'readwrite');
    for (const s of STORES) tx.objectStore(s).clear();
    await done(tx);
    await this.saveSettings(defaultSettings());
  }
}

async function checksum(text) {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const buf = await subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback (non-secure context): simple FNV-1a hash.
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `fnv-${(h >>> 0).toString(16)}`;
}
