// Mission content library: the "Mad Lib" pieces the generator mixes.
// Editing rules:
//  - TANGIBLE ONLY: every mission ends with a physical thing handed over at
//    the terminal (caps, game items, or a numbered Bureau token/sample) that
//    can be counted and checked. No "write/draw something" missions: those can
//    be faked or rushed.
//  - Whoever brings the deliverable in gets paid, even if the mission was
//    given to someone else (robbing a courier is part of the game).
//  - Words in {braces} are filled from `scale` (by difficulty) first, then the
//    template's own `slots`, then the shared POOLS below.
//  - Fallout / Enclave wording only. The bureau is the Enclave's own twisted
//    "CDC": it studies disease to control it. All of it is fiction.
//  - ALWAYS FINISHABLE: if a mission depends on things the field may not
//    provide (caps, game items, a trade partner), list them in `needs` and give
//    a tangible `fallback` that can be handed over instead.
//  - BUREAU PREP: `prep` says what the director must do first (issue a token,
//    hide a drop). It is shown in pink on the mission card.
//  - `issued: true`: the director hands the contractor something at assignment,
//    so it can never be an open bounty. `single: true`: there is only one of the
//    thing to recover, so only one contractor can hold the mission at a time.
//  - REWARD SHEET: `score` rates risk, strategic value and initiative 0-2
//    (difficulty is added automatically) and `tier` says how much it benefits
//    the Enclave: minor, useful, major or critical. See economy.js.

export const CATEGORIES = [
  'Public-Health Levy',
  'Specimen Requisition',
  'Exchange Protocol',
  'Containment Transfer',
  'Dead Drop Recovery',
];

export const DIFFICULTIES = ['easy', 'standard', 'hard'];

// Things a mission may depend on that the field cannot guarantee.
export const NEEDS = {
  caps: 'EVENT CAPS',
  items: 'GAME ITEMS',
  trade: 'A TRADE PARTNER',
};

export const POOLS = {
  codeword: [
    'IRON LEDGER', 'PALE HORIZON', 'QUIET DOMINION', 'GREY ARCHIVE', 'COLD SUNRISE',
    'LAST BULWARK', 'SILENT CHARTER', 'EAGLE REGISTRY', 'RUSTED CROWN', 'VERDANT CEASE',
    'HOLLOW REPUBLIC', 'FINAL MEMORANDUM', 'STEEL ALMANAC', 'DUST PROTOCOL', 'AMERICAN INGENUITY',
    'BLIGHTED PROMISE', 'CLEAN SLATE', 'LONG WINTER', 'RED TAPE', 'GOLDEN PRECEDENT',
    'SICK BAY', 'PATIENT ZERO', 'COLD CHAIN', 'WHITE COAT',
  ],
  // Fictional diseases the Bureau "studies".
  disease: [
    'Rust Lung', 'Glow Pox', 'Ashen Cough', 'Brahmin Blight', 'Mire Fever', 'Vault Sweats',
    'Grey Shakes', 'Rad-Rot', 'Bloatfly Ague', 'Pale Tremor',
  ],
  program: ['vaccine trial', 'quarantine program', 'containment study', 'inoculation drive', 'field-hospital stockpile'],
  // Kinds of game item the Bureau asks for. Edit to match the items REV actually uses.
  itemType: [
    'food or drink items', 'medical supplies (not stimpacks)', 'pieces of scrap or salvage',
    'technology components', 'chems', 'paper items found in the field (notes, documents, maps)',
  ],
  serial: Array.from({ length: 90 }, (_, i) => String(i + 10)),
  waypoint: ['WAYPOINT 1', 'WAYPOINT 2', 'WAYPOINT 3'],
};

export const TEMPLATES = [
  {
    id: 'cap-levy', category: 'Public-Health Levy', weight: 3,
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 45],
    title: 'PUBLIC-HEALTH LEVY {codeword}',
    objective: 'The Bureau\'s {disease} {program} needs funding. Collect {capCount} event caps by any means the rules allow and bring them to the terminal.',
    deliverable: '{capCount} official event caps.',
    verification: ['{capCount} caps counted at hand-over', 'Official event caps only'],
    benefit: 'Currency reserves for the Enclave CDC.',
    scale: { easy: { capCount: '5', itemSub: '1' }, standard: { capCount: '10', itemSub: '2' }, hard: { capCount: '15', itemSub: '3' } },
    needs: ['caps'],
    fallback: 'Short on caps? {itemSub} game items of any kind are accepted instead.',
    score: { risk: 1, value: 2, initiative: 1 }, tier: 'major',
  },
  {
    id: 'specimen-requisition', category: 'Specimen Requisition', weight: 3,
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 45],
    title: 'SPECIMEN REQUISITION {codeword}',
    objective: 'Bureau pathologists need {itemCount} {itemType} for the {disease} {program}. Trade for them, scavenge them, or take them under the event rules.',
    deliverable: '{itemCount} {itemType}.',
    verification: ['{itemCount} items handed over', 'All of the requested kind', 'Genuine event game items'],
    benefit: 'Trade inventory for the Bureau.',
    scale: { easy: { itemCount: '1', capSub: '3' }, standard: { itemCount: '2', capSub: '6' }, hard: { itemCount: '3', capSub: '10' } },
    needs: ['items'],
    fallback: 'Can\'t find the requested kind? Pay {capSub} event caps instead.',
    score: { risk: 1, value: 2, initiative: 0 }, tier: 'useful',
  },
  {
    id: 'quarantine-seizure', category: 'Specimen Requisition', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'QUARANTINE SEIZURE {codeword}',
    objective: 'The Bureau has declared all {itemType} in the area "contaminated with {disease}". Seize {itemCount} by any means the rules allow and surrender them for "decontamination".',
    deliverable: '{itemCount} {itemType}.',
    verification: ['{itemCount} items handed over', 'All of the declared kind', 'Genuine event game items'],
    benefit: 'Removes supplies from rivals and stocks the Bureau.',
    scale: { standard: { itemCount: '2', capSub: '6' }, hard: { itemCount: '4', capSub: '12' } },
    needs: ['items'],
    fallback: 'None to be found? Pay {capSub} event caps as a "quarantine fine" instead.',
    score: { risk: 2, value: 2, initiative: 1 }, tier: 'major',
  },
  {
    id: 'salvage-drive', category: 'Specimen Requisition', weight: 2,
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 40],
    title: 'SALVAGE DRIVE {codeword}',
    objective: 'The {disease} {program} will burn through supplies. Bring in {itemCount} game items of any kind.',
    deliverable: '{itemCount} game items (any kind, no duplicates of the same item).',
    verification: ['{itemCount} different game items', 'Genuine event game items'],
    benefit: 'General stock for Bureau trading and rewards.',
    scale: { easy: { itemCount: '2', capSub: '4' }, standard: { itemCount: '3', capSub: '7' }, hard: { itemCount: '5', capSub: '12' } },
    needs: ['items'],
    fallback: 'Not enough items? Pay {capSub} event caps instead.',
    score: { risk: 1, value: 1, initiative: 0 }, tier: 'useful',
  },
  {
    id: 'exchange', category: 'Exchange Protocol', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'EXCHANGE PROTOCOL {codeword}',
    objective: 'Take the Bureau trade good you are issued and trade it up. Come back with at least {capCount} caps or {itemCount} game items for it.',
    deliverable: 'At least {capCount} event caps or {itemCount} game items, and the Bureau trade good no longer in your hands.',
    verification: ['Bureau trade good is gone (traded)', 'At least {capCount} caps or {itemCount} items handed over'],
    benefit: 'Turns spare Bureau goods into caps and supplies.',
    prep: 'Hand the contractor one Bureau trade good when assigning.',
    issued: true,
    scale: { standard: { capCount: '5', itemCount: '2', capSub: '2' }, hard: { capCount: '10', itemCount: '3', capSub: '3' } },
    needs: ['trade'],
    fallback: 'No trade partner? Return the Bureau trade good plus {capSub} event caps instead.',
    score: { risk: 1, value: 2, initiative: 2 }, tier: 'major',
  },
  {
    id: 'containment-transfer', category: 'Containment Transfer', weight: 3,
    difficulties: ['easy', 'standard', 'hard'], minutes: [30, 60],
    title: 'CONTAINMENT TRANSFER {codeword}',
    objective: 'Carry sealed Bureau sample #{serial} ({disease}) for at least {holdMinutes} minutes, then bring it back. Rivals may try to take it: whoever returns it after the time is up gets paid.',
    deliverable: 'Sealed Bureau sample #{serial}.',
    verification: ['Sample #{serial} returned', 'Seal intact', 'Returned at least {holdMinutes} minutes after it was issued (check the assignment time)'],
    benefit: 'Tests the Bureau\'s cold chain and draws rivals into the open.',
    prep: 'Hand the contractor sealed Bureau sample #{serial} when assigning.',
    issued: true, single: true,
    scale: { easy: { holdMinutes: '30' }, standard: { holdMinutes: '45' }, hard: { holdMinutes: '60' } },
    score: { risk: 2, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'dead-drop', category: 'Dead Drop Recovery', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [15, 40],
    title: 'DEAD DROP {codeword}',
    objective: 'A Bureau dead drop is waiting at {waypoint} on the field map. Recover token #{serial} and bring it in before anyone else does.',
    deliverable: 'Bureau token #{serial}.',
    verification: ['Token #{serial} handed over', 'It is the Bureau original'],
    benefit: 'Proves a contractor can move through hostile ground.',
    prep: 'Before publishing: hide Bureau token #{serial} at {waypoint} and mark it on the MAP page.',
    single: true,
    score: { risk: 2, value: 1, initiative: 1 }, tier: 'useful',
  },
];

// Hand-built chain missions: each part is its own mission with its own reward.
export const CHAINS = [
  {
    id: 'health-levy', title: 'THE PUBLIC-HEALTH LEVY',
    steps: ['cap-levy', 'specimen-requisition', 'exchange'],
  },
  {
    id: 'cold-chain', title: 'COLD CHAIN',
    steps: ['containment-transfer', 'dead-drop', 'quarantine-seizure'],
  },
  {
    id: 'field-hospital', title: 'STOCK THE FIELD HOSPITAL',
    steps: ['salvage-drive', 'specimen-requisition', 'cap-levy'],
  },
];
