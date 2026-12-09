// DEPARTMENTS: the part of the Enclave a terminal works for. It is read from the
// operator's ROLE (typed at TERMINAL REGISTRATION), e.g. "Field Commander, CDC".
// It changes the words of generated missions ("the CDC" or "Enclave Command"),
// the names of chain missions, and which kinds of mission come up more often.
// Fallout / Enclave wording only. All of it is fiction.
import { POOLS, CATEGORIES } from './content.js';

// Words put into mission text: {bureau}, {Bureau}, {bureauOwn}, {BureauOwn}, {BUREAU},
// {bureauFull}, {Experts}, {marker}, {seizeWhy}, {seizeFor}, {levyTitle}, {requisitionTitle},
// {seizureTitle}. The lists `disease` and `program` replace the shared ones of the same name.
const words = (o) => ({
  bureauOwn: `${o.bureau}'s`, BureauOwn: `${o.Bureau}'s`, ...o,
});

export const DEPARTMENTS = [
  {
    id: 'cdc', name: 'ENCLAVE CDC', short: 'CDC',
    keywords: ['cdc', 'disease', 'medic', 'medical', 'health', 'doctor', 'nurse', 'quarantine', 'epidem', 'viro', 'patholog', 'contagion', 'plague', 'surgeon'],
    words: words({
      bureau: 'the CDC', Bureau: 'The CDC', BUREAU: 'CDC', bureauFull: 'the Enclave CDC', Experts: 'CDC pathologists',
      marker: 'CDC QUARANTINE', seizeWhy: '"contaminated" with', seizeFor: '"decontamination"',
      levyTitle: 'PUBLIC-HEALTH LEVY', requisitionTitle: 'SPECIMEN REQUISITION', seizureTitle: 'QUARANTINE SEIZURE',
    }),
    // The shared lists (src/content.js POOLS) are the CDC's own, plus a few code words.
    pools: { codeword: [...POOLS.codeword, 'SICK BAY', 'PATIENT ZERO', 'COLD CHAIN', 'WHITE COAT'] },
    weights: { 'Bring Items': 1.5 },
    chainTitles: {
      'health-levy': 'THE PUBLIC-HEALTH LEVY', 'cold-chain': 'COLD CHAIN', 'field-hospital': 'STOCK THE FIELD HOSPITAL',
      'bureau-archive': 'THE CDC ARCHIVE', 'outbreak-response': 'OUTBREAK RESPONSE',
    },
    featured: ['health-levy', 'cold-chain', 'field-hospital', 'outbreak-response'],
  },
  {
    id: 'intelligence', name: 'ENCLAVE INTELLIGENCE', short: 'INTELLIGENCE',
    keywords: ['intel', 'spy', 'espionage', 'counterintel', 'surveillance', 'analyst', 'recon', 'covert', 'agent', 'interrogat'],
    words: words({
      bureau: 'Enclave Intelligence', Bureau: 'Enclave Intelligence', BUREAU: 'INTELLIGENCE', bureauFull: 'Enclave Intelligence', Experts: 'Intelligence analysts',
      marker: 'ENCLAVE INTELLIGENCE: UNDER WATCH', seizeWhy: 'evidence in', seizeFor: '"examination"',
      levyTitle: 'OPERATIONS LEVY', requisitionTitle: 'EVIDENCE REQUISITION', seizureTitle: 'EVIDENCE SEIZURE',
    }),
    pools: {
      disease: ['Case File Nightjar', 'Case File Lantern', 'Case File Grey Wolf', 'Case File Dust Devil', 'Case File Magpie', 'Case File Paper Moon', 'Case File Black Orchid', 'Case File Tin Soldier'],
      program: ['surveillance operation', 'informant network', 'counter-intelligence sweep', 'codebreaking effort', 'safe-house fund'],
    },
    weights: { 'Gather Intel': 2.5, 'Recover a Hidden Item': 1.5 },
    chainTitles: {
      'health-levy': 'THE SLUSH FUND', 'cold-chain': 'COLD TRAIL', 'field-hospital': 'STOCK THE SAFE HOUSE',
      'bureau-archive': 'THE BLACK FILES', 'outbreak-response': 'DAMAGE CONTROL',
    },
    featured: ['the-informant', 'bureau-archive', 'follow-the-money', 'hearts-and-minds'],
  },
  {
    id: 'science', name: 'ENCLAVE SCIENCE DIVISION', short: 'SCIENCE',
    keywords: ['scien', 'research', 'lab', 'engineer', 'technic', 'chemist', 'physic', 'biolog', 'tech'],
    words: words({
      bureau: 'the Science Division', Bureau: 'The Science Division', BUREAU: 'SCIENCE', bureauFull: 'the Enclave Science Division', Experts: 'Science Division researchers',
      marker: 'SCIENCE DIVISION: TEST SITE', seizeWhy: 'required for', seizeFor: '"analysis"',
      levyTitle: 'RESEARCH LEVY', requisitionTitle: 'SAMPLE REQUISITION', seizureTitle: 'MATERIALS SEIZURE',
    }),
    pools: {
      disease: ['Project Gemini', 'Project Sunbeam', 'Project Bright Ash', 'Project Deep Root', 'Project Halcyon', 'Project Ironwood', 'Project Clear Sky', 'Project Long Rain'],
      program: ['prototype', 'field experiment', 'research grant', 'test series', 'specimen archive'],
    },
    weights: { 'Bring Items': 1.5, 'Recover a Hidden Item': 1.5, 'Capture Wanted Items': 1.5 },
    chainTitles: {
      'health-levy': 'THE RESEARCH LEVY', 'cold-chain': 'SPECIMEN TRANSFER', 'field-hospital': 'STOCK THE LABORATORY',
      'bureau-archive': 'THE RESEARCH ARCHIVE', 'outbreak-response': 'CONTAINMENT BREACH',
    },
    featured: ['cold-chain', 'outbreak-response', 'procurement-order', 'bureau-archive'],
  },
  {
    id: 'logistics', name: 'ENCLAVE QUARTERMASTER CORPS', short: 'QUARTERMASTER',
    keywords: ['quartermaster', 'logistic', 'supply', 'supplies', 'procure', 'requisition', 'treasur', 'finance', 'trade', 'commerce', 'convoy'],
    words: words({
      bureau: 'the Quartermaster Corps', Bureau: 'The Quartermaster Corps', BUREAU: 'QUARTERMASTER', bureauFull: 'the Enclave Quartermaster Corps', Experts: 'Quartermasters',
      marker: 'QUARTERMASTER CORPS: REQUISITIONED', seizeWhy: 'requisitioned for', seizeFor: '"inventory"',
      levyTitle: 'REQUISITION LEVY', requisitionTitle: 'SUPPLY REQUISITION', seizureTitle: 'INVENTORY SEIZURE',
    }),
    pools: {
      disease: ['Supply Route Seven', 'the Northern Depot', 'Convoy Ledger Twelve', 'Depot Charlie', 'the Eastern Stockyard', 'Supply Route Nine', 'the Forward Cache', 'Ration Store Four'],
      program: ['requisition order', 'supply convoy', 'stockpile audit', 'trade agreement', 'ration reserve'],
    },
    weights: { 'Bring Caps': 1.5, 'Trade Up': 2.5, 'Bring Items': 1.5 },
    chainTitles: {
      'health-levy': 'THE REQUISITION LEVY', 'cold-chain': 'CONVOY ESCORT', 'field-hospital': 'STOCK THE DEPOT',
      'bureau-archive': 'THE MASTER LEDGER', 'outbreak-response': 'EMERGENCY RESUPPLY',
    },
    featured: ['procurement-order', 'lost-shipment', 'health-levy', 'relay-run'],
  },
  {
    id: 'communications', name: 'ENCLAVE COMMUNICATIONS', short: 'COMMUNICATIONS',
    keywords: ['radio', 'broadcast', 'communicat', 'signal', 'propaganda', 'public affairs', 'press', 'media', 'relay'],
    words: words({
      bureau: 'Enclave Communications', Bureau: 'Enclave Communications', BUREAU: 'COMMUNICATIONS', bureauFull: 'Enclave Communications', Experts: 'Communications officers',
      marker: 'ENCLAVE RADIO: LISTEN FOR THE TRUTH', seizeWhy: 'banned under', seizeFor: '"review"',
      levyTitle: 'BROADCAST LEVY', requisitionTitle: 'EQUIPMENT REQUISITION', seizureTitle: 'CONTRABAND SEIZURE',
    }),
    pools: {
      disease: ['the Liberty Broadcast', 'Signal Tower Four', 'the Morning Address', 'the Patriot Hour', 'Relay Station Echo', 'the Unity Bulletin', 'Frequency Six', 'the Evening Report'],
      program: ['broadcast campaign', 'relay network', 'loyalty survey', 'leaflet drive', 'listening post'],
    },
    weights: { 'Gather Intel': 1.5, 'Deliver a Package': 2.5 },
    chainTitles: {
      'health-levy': 'THE BROADCAST FUND', 'cold-chain': 'SIGNAL RELAY', 'field-hospital': 'STOCK THE RELAY STATION',
      'bureau-archive': 'THE BROADCAST ARCHIVE', 'outbreak-response': 'RUMOR CONTROL',
    },
    featured: ['hearts-and-minds', 'relay-run', 'the-informant', 'bureau-archive'],
  },
  {
    id: 'military', name: 'ENCLAVE ARMED FORCES', short: 'COMMAND',
    keywords: ['armed forces', 'army', 'military', 'soldier', 'trooper', 'infantry', 'marine', 'vertibird', 'pilot', 'security', 'guard', 'patrol', 'command', 'sergeant', 'squad', 'platoon', 'tactical', 'combat'],
    words: words({
      bureau: 'Enclave Command', Bureau: 'Enclave Command', BUREAU: 'COMMAND', bureauFull: 'Enclave Command', Experts: 'Enclave quartermasters',
      marker: 'ENCLAVE MILITARY ZONE: KEEP OUT', seizeWhy: 'restricted under', seizeFor: '"inspection"',
      levyTitle: 'WAR LEVY', requisitionTitle: 'MATERIEL REQUISITION', seizureTitle: 'CONTRABAND SEIZURE',
    }),
    pools: {
      disease: ['Operation Iron Rain', 'Operation Long Watch', 'Operation Firebreak', 'Operation Black Ridge', 'Operation Steel Tide', 'Operation Dry Creek', 'Operation Hammerfall', 'Operation Night Gate'],
      program: ['war chest', 'forward supply depot', 'armory fund', 'field fortification', 'vertibird fuel reserve'],
    },
    weights: { 'Capture Wanted Items': 2.5, 'Bring Items': 1.5 },
    chainTitles: {
      'health-levy': 'THE WAR LEVY', 'cold-chain': 'SUPPLY LINE', 'field-hospital': 'STOCK THE ARMORY',
      'bureau-archive': 'THE WAR ROOM FILES', 'outbreak-response': 'RAPID DEPLOYMENT',
    },
    featured: ['supply-war', 'field-hospital', 'relay-run', 'follow-the-money'],
  },
  {
    // No department found in the ROLE: the Enclave as a whole.
    id: 'enclave', name: 'THE ENCLAVE', short: 'ENCLAVE',
    keywords: [],
    words: words({
      bureau: 'the Enclave', Bureau: 'The Enclave', BUREAU: 'ENCLAVE', bureauFull: 'the Enclave', Experts: 'Enclave officers',
      marker: 'PROPERTY OF THE ENCLAVE', seizeWhy: 'claimed under', seizeFor: '"safekeeping"',
      levyTitle: 'ENCLAVE LEVY', requisitionTitle: 'ENCLAVE REQUISITION', seizureTitle: 'PROPERTY SEIZURE',
    }),
    pools: {
      disease: ['Directive Seven', 'Operation Clean Slate', 'the Restoration Plan', 'Project Remnant', 'the Eagle Initiative', 'Order Forty-One', 'the Homecoming Plan', 'Operation Long Winter'],
      program: ['reconstruction fund', 'loyalty program', 'field operation', 'supply reserve', 'restoration project'],
    },
    weights: {},
    chainTitles: {
      'health-levy': 'THE ENCLAVE LEVY', 'cold-chain': 'SECURE TRANSFER', 'field-hospital': 'STOCK THE FORWARD POST',
      'bureau-archive': 'THE ENCLAVE ARCHIVE', 'outbreak-response': 'RAPID RESPONSE',
    },
    featured: [],
  },
];
const byId = Object.fromEntries(DEPARTMENTS.map((d) => [d.id, d]));
export const departmentById = (id) => byId[id] ?? byId.cdc;

// ---------- MISSION GENERATION settings (PERMISSIONS page, Developer Mode) ----------
// Saved: { off: ['science'], mix: { cdc: { 'Gather Intel': 1.5 } } }, only what differs.
// A department that is OFF: terminals with that ROLE work for THE ENCLAVE instead.
// The mix: how often each kind of mission comes up for that department.
export const MIX_LEVELS = [[0, 'OFF'], [0.5, 'LESS'], [1, 'NORMAL'], [1.5, 'MORE'], [2.5, 'MOST']];
const MIX_VALUES = MIX_LEVELS.map(([v]) => v);
export const mixOf = (d, cat, cfg) => {
  const v = cfg?.mix?.[d.id]?.[cat];
  return MIX_VALUES.includes(v) ? v : (d.weights[cat] ?? 1);
};
export const departmentOn = (d, cfg) => d.id === 'enclave' || !(cfg?.off ?? []).includes(d.id);

/** The saved settings after one change; anything back at its original setting is left out. */
export function withGen(cfg, change) {
  const off = new Set((cfg?.off ?? []).filter((id) => byId[id] && id !== 'enclave'));
  const mix = {};
  for (const d of DEPARTMENTS) {
    for (const cat of CATEGORIES) {
      let v = mixOf(d, cat, cfg);
      if (change?.mix && change.dept === d.id && change.cat === cat && MIX_VALUES.includes(change.mix)) v = change.mix;
      if (change?.mix === 0 && change.dept === d.id && change.cat === cat) v = 0;
      if (v !== (d.weights[cat] ?? 1)) (mix[d.id] ??= {})[cat] = v;
    }
  }
  if (change?.on !== undefined && byId[change.dept] && change.dept !== 'enclave') {
    if (change.on) off.delete(change.dept); else off.add(change.dept);
  }
  return { off: [...off], mix };
}

/** The department named in a ROLE ("Field Commander, CDC" → ENCLAVE CDC), with this tablet's
 *  MISSION GENERATION settings applied. THE ENCLAVE when none is found or it is switched off. */
export function departmentFor(role, cfg) {
  const text = ` ${String(role ?? '').toLowerCase().replace(/[^a-z]+/g, ' ')} `;
  const found = DEPARTMENTS.find((d) => d.keywords.some((k) => text.includes(` ${k}`))) ?? byId.enclave;
  const d = departmentOn(found, cfg) ? found : byId.enclave;
  const weights = Object.fromEntries(CATEGORIES.map((cat) => [cat, mixOf(d, cat, cfg)]));
  // Every kind OFF would leave nothing to make: then all come up as normal.
  return { ...d, weights: Object.values(weights).some((v) => v > 0) ? weights : Object.fromEntries(CATEGORIES.map((c) => [c, 1])) };
}

/** The pools a department adds to the generator: its words, its mix and its own lists. */
export const departmentPools = (d) => ({ dept: [d.id], deptMix: [d.weights], ...d.pools });

/** A chain's name for this department. */
export const chainTitle = (chain, d) => d?.chainTitles?.[chain.id] ?? chain.title;
