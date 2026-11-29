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
//    hide a drop). It is shown in the contrast color on the mission card.
//  - `issued: true`: the director hands the contractor something at assignment,
//    so it can never be an open bounty. `single: true`: there is only one of the
//    thing to recover, so only one contractor can hold the mission at a time.
//  - `core`: the slots that change what the player actually has to DO. Together
//    with the difficulty (when quantities scale) they identify a core mission;
//    the generator never repeats one unless told to.
//  - `requires`: War Plan lists that must be filled in. `goal`: counts toward a
//    War Plan goal. `vital: true`: no substitute is accepted.
//  - `intel`: on approval the result goes to the Codex intel inbox.
//  - REWARD SHEET: `score` rates risk, strategic value and initiative 0-2
//    (difficulty is added automatically) and `tier` says how much it benefits
//    the Enclave: minor, useful, major or critical. See economy.js.

export const CATEGORIES = [
  'Public-Health Levy',
  'Specimen Requisition',
  'Exchange Protocol',
  'Containment Transfer',
  'Dead Drop Recovery',
  'Field Intelligence',
  'Asset Capture',
];

export const DIFFICULTIES = ['easy', 'standard', 'hard'];

// Things a mission may depend on that the field cannot guarantee.
export const NEEDS = {
  caps: 'EVENT CAPS',
  items: 'GAME ITEMS',
  trade: 'A TRADE PARTNER',
  subject: 'A WILLING SUBJECT',
  vital: 'THE EXACT ITEM',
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
  alliesNote: [''], // filled in from the War Plan
  // Intel subjects used when the War Plan names none (or runs out).
  person: [
    'the leader of another faction', 'the second-in-command of another faction', 'a merchant or trader',
    'an information broker', 'a medic or doctor', 'a mercenary or bounty hunter',
    'someone who refuses to name their faction', 'someone who has crossed the Enclave',
  ],
  place: [
    'a trading post', "another faction's headquarters", 'a common meeting point', 'a building that changes hands',
    'a choke point or crossing', 'a place known for loot', 'a lookout position', 'a place wastelanders avoid',
  ],
  thing: [
    'an item carrying a faction marking', 'an item nobody can identify', 'a piece of unusual technology',
    'an item said to matter at the end', 'an item used for healing', 'a document or recording found in the field',
    'an item a trader prizes', 'a trophy taken in battle',
  ],
  concept: [
    'a rumor about how to survive the end', 'an alliance between two factions', 'a grudge between two factions',
    'a law or code a faction lives by', 'a belief or religion of the wasteland', 'a secret operation',
    'the story of a past battle', 'what the wasteland thinks of the Enclave',
  ],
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
    id: 'specimen-requisition', core: ['itemType'], category: 'Specimen Requisition', weight: 3,
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 45],
    title: 'SPECIMEN REQUISITION {codeword}',
    objective: 'Bureau pathologists need {itemCount} {itemType} for the {disease} {program}. Trade for them, scavenge them, or take them under the event rules.{alliesNote}',
    deliverable: '{itemCount} {itemType}.',
    verification: ['{itemCount} items handed over', 'All of the requested kind', 'Genuine event game items'],
    benefit: 'Trade inventory for the Bureau.',
    scale: { easy: { itemCount: '1', capSub: '3' }, standard: { itemCount: '2', capSub: '6' }, hard: { itemCount: '3', capSub: '10' } },
    needs: ['items'],
    fallback: 'Can\'t find the requested kind? Pay {capSub} event caps instead.',
    score: { risk: 1, value: 2, initiative: 0 }, tier: 'useful',
  },
  {
    id: 'quarantine-seizure', core: ['itemType'], category: 'Specimen Requisition', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'QUARANTINE SEIZURE {codeword}',
    objective: 'The Bureau has declared all {itemType} in the area "contaminated with {disease}". Seize {itemCount} by any means the rules allow and surrender them for "decontamination".{alliesNote}',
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
    id: 'dead-drop', core: ['waypoint'], category: 'Dead Drop Recovery', weight: 2,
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

  // ---------- intel: results feed the Codex ----------
  {
    id: 'intel-person', category: 'Field Intelligence', weight: 2, focus: 'intel', core: ['person'],
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'DOSSIER {codeword}',
    objective: 'The Bureau wants fresh intelligence on {person}. Find them, learn who they are, who they serve and what they want, and bring back proof.',
    deliverable: 'A completed Bureau intel slip on {person}, signed by the subject in their own hand (or a photo of the subject, with their OK).',
    verification: ['Names the subject, their faction and one thing they want', 'Subject\'s own signature, or a clear photo of them', 'Contractor answers a follow-up question without reading the slip'],
    benefit: 'A new Codex file on a person.',
    prep: 'Keep blank intel slips and pencils at the terminal.',
    needs: ['subject'],
    fallback: 'Subject missing or unwilling? Bring two slips signed by two witnesses from different factions.',
    intel: { kind: 'person', slot: 'person', category: 'WASTELANDERS' },
    score: { risk: 1, value: 2, initiative: 2 }, tier: 'useful',
  },
  {
    id: 'intel-place', category: 'Field Intelligence', weight: 2, focus: 'intel', core: ['place'],
    difficulties: ['easy', 'standard'], minutes: [20, 40],
    title: 'SITE SURVEY {codeword}',
    objective: 'The Bureau needs eyes on {place}. Go there, note who controls it and how to get in and out, and bring back proof. Stay out of off-limits areas.',
    deliverable: 'A pencil rubbing or photo taken at {place}, with a completed Bureau intel slip.',
    verification: ['Rubbing or photo clearly comes from the place', 'Grid square on the slip matches the MAP page', 'Names who controls it and two ways in or out'],
    benefit: 'A new Codex file on a location.',
    prep: 'Keep blank intel slips, paper and pencils at the terminal.',
    intel: { kind: 'location', slot: 'place', category: 'LOCATIONS' },
    score: { risk: 1, value: 2, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'intel-item', category: 'Field Intelligence', weight: 2, focus: 'intel', core: ['thing'],
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'ARTIFACT INSPECTION {codeword}',
    objective: 'Bring {thing} to the terminal so the Bureau can inspect and record it. It is handed back afterwards.',
    deliverable: 'The item itself, shown at the terminal, with a completed Bureau intel slip.',
    verification: ['Item is physically shown', 'Slip says where it came from and what it is used for', 'Item is handed back'],
    benefit: 'A new Codex file on an item.',
    prep: 'Keep blank intel slips and pencils at the terminal.',
    needs: ['items'],
    fallback: 'Owner will not part with it? Bring a clear photo of it with a slip signed by the owner.',
    intel: { kind: 'item', slot: 'thing', category: 'ITEMS & TECHNOLOGY' },
    score: { risk: 1, value: 1, initiative: 2 }, tier: 'useful',
  },
  {
    id: 'intel-concept', category: 'Field Intelligence', weight: 2, focus: 'intel', core: ['concept'],
    difficulties: ['standard', 'hard'], minutes: [25, 45],
    title: 'TESTIMONY {codeword}',
    objective: 'The Bureau wants the truth about {concept}. Get accounts from two different factions.',
    deliverable: 'Two completed Bureau intel slips, each signed by someone from a different faction.',
    verification: ['Two slips, two different signatures', 'Each signer gives a callsign and faction', 'The accounts agree on at least one fact'],
    benefit: 'A new Codex file on the history and lore of the wasteland.',
    prep: 'Keep blank intel slips and pencils at the terminal.',
    needs: ['subject'],
    fallback: 'Only one faction will talk? Bring three slips signed by three different members of it.',
    intel: { kind: 'concept', slot: 'concept', category: 'HISTORY & LORE' },
    score: { risk: 1, value: 1, initiative: 2 }, tier: 'useful',
  },
  {
    id: 'intel-faction', category: 'Field Intelligence', weight: 2, focus: 'intel', core: ['faction'], requires: ['faction'],
    difficulties: ['standard', 'hard'], minutes: [25, 60],
    title: 'FACTION DOSSIER {codeword}',
    objective: 'Build a file on {faction}: who leads them, how many they field, and what they are after this year.',
    deliverable: 'A completed Bureau intel slip on {faction}, plus a photo of their insignia or an item carrying it.',
    verification: ['Names a leader, a rough headcount and a goal', 'Insignia photo or marked item is genuine', 'Contractor answers a follow-up question without reading the slip'],
    benefit: 'A new Codex file on a rival faction.',
    prep: 'Keep blank intel slips and pencils at the terminal.',
    needs: ['subject'],
    fallback: 'Cannot get near them? Bring two slips signed by two witnesses from other factions.',
    intel: { kind: 'faction', slot: 'faction', category: 'FACTIONS' },
    score: { risk: 2, value: 2, initiative: 1 }, tier: 'major',
  },

  // ---------- built from named Codex / War Plan entries ----------
  {
    id: 'courier', category: 'Containment Transfer', weight: 3, focus: 'intel', core: ['contact'], requires: ['contact'],
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'SEALED DISPATCH {codeword}',
    objective: 'Carry sealed Bureau parcel #{serial} to {contact} and bring back a signed receipt. Rivals may try to take it: whoever returns the signed receipt gets paid.',
    deliverable: 'Receipt slip for parcel #{serial}, signed by {contact}.',
    verification: ['Receipt names parcel #{serial}', 'Signed by {contact} in their own hand', 'Contractor says where the hand-over happened'],
    benefit: 'Opens a line to a useful contact.',
    prep: 'Hand the contractor sealed parcel #{serial} and a blank receipt when assigning.',
    issued: true, single: true,
    needs: ['subject'],
    fallback: 'Contact cannot be found or refuses? Return parcel #{serial} with its seal unbroken.',
    score: { risk: 2, value: 1, initiative: 2 }, tier: 'useful',
  },
  {
    id: 'site-drop', category: 'Dead Drop Recovery', weight: 2, core: ['knownPlace'], requires: ['knownPlace'],
    difficulties: ['standard', 'hard'], minutes: [15, 40],
    title: 'FIELD CACHE {codeword}',
    objective: 'A Bureau cache is hidden at {knownPlace}. Recover token #{serial} and bring it in before anyone else does.',
    deliverable: 'Bureau token #{serial}.',
    verification: ['Token #{serial} handed over', 'It is the Bureau original'],
    benefit: 'Proves a contractor can move through hostile ground.',
    prep: 'Before publishing: hide Bureau token #{serial} at {knownPlace}.',
    single: true,
    score: { risk: 2, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'item-recovery', category: 'Asset Capture', weight: 2, core: ['knownItem'], requires: ['knownItem'],
    difficulties: ['standard', 'hard'], minutes: [20, 60],
    title: 'ARTIFACT RECOVERY {codeword}',
    objective: 'The Bureau wants this item in its vault: {knownItem}. Find it, trade for it or take it by any means the rules allow, and hand it over.{alliesNote}',
    deliverable: 'The item: {knownItem}.',
    verification: ['The item is handed over to keep', 'Genuine event item, transferable under the rules'],
    benefit: 'A known artifact in Enclave hands.',
    needs: ['items'],
    fallback: 'Owner will never part with it? Pay 10 event caps, plus a photo of the item.',
    score: { risk: 2, value: 2, initiative: 1 }, tier: 'major',
  },

  // ---------- War Plan: what we need to win this year ----------
  {
    id: 'victory-capture', category: 'Asset Capture', weight: 3, focus: 'victory', core: ['victoryItem', 'rival'], requires: ['victoryItem', 'rival'],
    difficulties: ['standard', 'hard'], minutes: [30, 60],
    title: 'ASSET CAPTURE {codeword}',
    objective: 'Intelligence report: {rival} may hold an item vital to the Enclave ({victoryItem}). Take {count} from them by any means the rules allow and bring it in.{alliesNote}',
    deliverable: '{count} × {victoryItem} (the genuine item).',
    verification: ['{count} × {victoryItem} handed over', 'Genuine event item', 'Contractor says who it was taken from and where'],
    benefit: 'Brings the Enclave closer to victory and denies a rival.',
    scale: { standard: { count: '1' }, hard: { count: '2' } },
    needs: ['vital'], vital: true, goal: { list: 'victory', slot: 'victoryItem' },
    score: { risk: 2, value: 2, initiative: 2 }, tier: 'critical',
  },
  {
    id: 'victory-recovery', category: 'Asset Capture', weight: 3, focus: 'victory', core: ['victoryItem'], requires: ['victoryItem'],
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 60],
    title: 'VITAL RECOVERY {codeword}',
    objective: 'Vital to the Enclave: {victoryItem}. Find it, trade for it or win it, and bring in {count}.{alliesNote}',
    deliverable: '{count} × {victoryItem} (the genuine item).',
    verification: ['{count} × {victoryItem} handed over', 'Genuine event item'],
    benefit: 'Brings the Enclave closer to victory.',
    scale: { easy: { count: '1' }, standard: { count: '2' }, hard: { count: '3' } },
    needs: ['vital'], vital: true, goal: { list: 'victory', slot: 'victoryItem' },
    score: { risk: 1, value: 2, initiative: 2 }, tier: 'critical',
  },
  {
    id: 'stockpile', category: 'Asset Capture', weight: 3, focus: 'supplies', core: ['supply'], requires: ['supply'],
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 45],
    title: 'STOCKPILE ORDER {codeword}',
    objective: 'The Enclave is stockpiling {supply} for the end. Bring in {count} by any means the rules allow.{alliesNote}',
    deliverable: '{count} × {supply} (the genuine item).',
    verification: ['{count} × {supply} handed over', 'Genuine event item'],
    benefit: 'Keeps Enclave personnel alive at the end.',
    scale: { easy: { count: '1' }, standard: { count: '2' }, hard: { count: '4' } },
    needs: ['vital'], vital: true, goal: { list: 'supplies', slot: 'supply' },
    score: { risk: 1, value: 2, initiative: 1 }, tier: 'major',
  },
  {
    id: 'rival-raid', category: 'Asset Capture', weight: 2, focus: 'supplies', core: ['itemType', 'rival'], requires: ['rival'],
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'SUPPLY INTERDICTION {codeword}',
    objective: '{rival} must be kept short of supplies. Take {itemCount} {itemType} from them by any means the rules allow.{alliesNote}',
    deliverable: '{itemCount} {itemType}.',
    verification: ['{itemCount} items handed over', 'All of the requested kind', 'Contractor says who they were taken from and where'],
    benefit: 'Weakens a rival and stocks the Bureau.',
    scale: { standard: { itemCount: '1', capSub: '4' }, hard: { itemCount: '2', capSub: '8' } },
    needs: ['items'],
    fallback: 'They carry none? Take {capSub} event caps from them instead.',
    score: { risk: 2, value: 2, initiative: 1 }, tier: 'major',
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
  {
    id: 'bureau-archive', title: 'THE BUREAU ARCHIVE',
    steps: ['intel-place', 'intel-person', 'intel-concept'],
  },
];
