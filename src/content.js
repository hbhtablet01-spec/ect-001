// Mission content library: the "Mad Lib" pieces the generator mixes.
// Editing rules:
//  - TANGIBLE ONLY: every mission ends with a physical thing handed over at
//    the terminal (caps, gameplay items, a marked item, or a photo or
//    signature as proof) that can be counted and checked. No "write/draw something" missions: those can
//    be faked or rushed.
//  - Whoever brings the deliverable in gets paid, even if the mission was
//    given to someone else (robbing a courier is part of the game).
//  - Words in {braces} are filled from `scale` (by difficulty) first, then the
//    template's own `slots`, then the shared POOLS below.
//  - Fallout / Enclave wording only. The bureau is always called "the CDC": it
//    studies disease to control it. All of it is fiction.
//  - ALWAYS FINISHABLE: if a mission depends on things the field may not
//    provide (caps, gameplay items, a trade partner), list them in `needs` and give
//    a tangible `fallback` that can be handed over instead.
//  - CDC PREP: `prep` says what the director must do first (issue an item,
//    hide a drop). It is shown in the contrast color on the mission card.
//  - `issued: true`: the director hands the contractor something at assignment,
//    so it can never be an open bounty. `single: true`: there is only one of the
//    thing to recover, so only one contractor can hold the mission at a time.
//  - `core`: the slots that change what the player actually has to DO. Together
//    with the difficulty (when quantities scale) they identify a core mission;
//    the generator never repeats one unless told to.
//  - `requires`: War Plan lists that must be filled in. `goal`: counts toward a
//    War Plan goal. `vital: true`: no substitute is accepted.
//  - `sized`: the quantity follows the item's SCARCITY (War Plan), never more
//    than is still needed. `caps: true`: the caps substitute follows it too.
//  - Never mention rules, staff, the event or the game: it breaks immersion.
//  - No printer and no sealed props on the field: proof is a photo, a signature
//    or the item itself.
//  - `intel`: on approval the result goes to the Codex intel inbox.
//  - REWARD SHEET: `score` rates risk, strategic value and initiative 0-2
//    (difficulty is added automatically) and `tier` says how much it benefits
//    the Enclave: minor, useful, major or critical. See economy.js.

// Older versions used other names. Missions already saved are renamed when the app opens.
export const CATEGORY_RENAMES = {
  'Public-Health Levy': 'Bring Caps',
  'Specimen Requisition': 'Bring Items',
  'Exchange Protocol': 'Trade Up',
  'Courier Delivery': 'Deliver a Package',
  'Dead Drop Recovery': 'Recover a Hidden Item',
  'Field Intelligence': 'Gather Intel',
  'Asset Capture': 'Capture Wanted Items',
  'Containment Transfer': 'Deliver a Package',
};
export const renameCategory = (c) => CATEGORY_RENAMES[c] ?? c;

export const CATEGORIES = [
  'Bring Caps',
  'Bring Items',
  'Trade Up',
  'Deliver a Package',
  'Recover a Hidden Item',
  'Gather Intel',
  'Capture Wanted Items',
];

export const DIFFICULTIES = ['easy', 'standard', 'hard'];

// Things a mission may depend on that the field cannot guarantee.
export const NEEDS = {
  caps: 'CAPS',
  items: 'GAMEPLAY ITEMS',
  trade: 'A TRADE PARTNER',
  subject: 'SOMEONE WILLING TO TALK OR SIGN',
  vital: 'THE EXACT ITEM',
};

// How many of an item a mission may ask for, and the extra Merit and Credits it pays.
export const SCARCITY = {
  common: { label: 'COMMON', size: { easy: 2, standard: 4, hard: 6 }, bonus: 0 },
  uncommon: { label: 'UNCOMMON', size: { easy: 1, standard: 2, hard: 3 }, bonus: 0 },
  rare: { label: 'RARE', size: { easy: 1, standard: 1, hard: 2 }, bonus: 1 },
  unique: { label: 'UNIQUE (ONLY ONE)', size: { easy: 1, standard: 1, hard: 1 }, bonus: 2 },
};
// How often an item or place comes up.
export const PRIORITY = { low: 0.5, normal: 1, high: 2, critical: 4 };
// Caps asked for by a levy. Every other amount of caps follows these.
export const LEVY = { easy: 5, standard: 10, hard: 15 };

export const POOLS = {
  codeword: [
    'IRON LEDGER', 'PALE HORIZON', 'QUIET DOMINION', 'GREY ARCHIVE', 'COLD SUNRISE',
    'LAST BULWARK', 'SILENT CHARTER', 'EAGLE REGISTRY', 'RUSTED CROWN', 'VERDANT CEASE',
    'HOLLOW REPUBLIC', 'FINAL MEMORANDUM', 'STEEL ALMANAC', 'DUST PROTOCOL', 'AMERICAN INGENUITY',
    'BLIGHTED PROMISE', 'CLEAN SLATE', 'LONG WINTER', 'RED TAPE', 'GOLDEN PRECEDENT',
    'SICK BAY', 'PATIENT ZERO', 'COLD CHAIN', 'WHITE COAT',
  ],
  // Fictional diseases the CDC "studies".
  disease: [
    'Rust Lung', 'Glow Pox', 'Ashen Cough', 'Brahmin Blight', 'Mire Fever', 'Vault Sweats',
    'Grey Shakes', 'Rad-Rot', 'Bloatfly Ague', 'Pale Tremor',
  ],
  program: ['vaccine trial', 'quarantine program', 'containment study', 'inoculation drive', 'field-hospital stockpile'],
  // Kinds of item the CDC asks for when the War Plan lists none.
  itemType: [
    'food or drink items', 'medical supplies (not stimpacks)', 'pieces of scrap or salvage',
    'technology components', 'chems', 'paper items found in the field (notes, documents, maps)',
  ],
  serial: Array.from({ length: 90 }, (_, i) => String(i + 10)),
  waypoint: ['WAYPOINT 1', 'WAYPOINT 2', 'WAYPOINT 3'],
  alliesNote: [''], // filled in from the War Plan
  capNote: [''],
  capFlat: ['10'],
  ending: ['the final event'], // the War Plan's own name replaces this everywhere
  levy: LEVY,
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
    'an item said to matter at the final event', 'an item used for healing', 'a document or recording found in the field',
    'an item a trader prizes', 'a trophy taken in battle',
  ],
  concept: [
    'a rumor about how to survive the final event', 'an alliance between two factions', 'a grudge between two factions',
    'a law or code a faction lives by', 'a belief or religion of the wasteland', 'a secret operation',
    'the story of a past battle', 'what the wasteland thinks of the Enclave',
  ],
};

export const TEMPLATES = [
  {
    id: 'cap-levy', category: 'Bring Caps', weight: 3,
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 45],
    title: 'PUBLIC-HEALTH LEVY {codeword}',
    objective: 'The CDC\'s {disease} {program} needs funding. Collect {capCount} caps\' worth of official currency by any means necessary and bring it to the terminal.{capNote}',
    deliverable: '{capCount} caps\' worth of official currency.',
    verification: ['{capCount} caps\' worth counted at hand-over', 'Official currency only'],
    benefit: 'Currency reserves for the Enclave CDC.',
    scale: { easy: { capCount: '5', itemSub: '1' }, standard: { capCount: '10', itemSub: '2' }, hard: { capCount: '15', itemSub: '3' } },
    needs: ['caps'],
    fallback: 'Short on caps? {itemSub} gameplay items of any kind are accepted instead.',
    score: { risk: 1, value: 2, initiative: 1 }, tier: 'major',
  },
  {
    id: 'specimen-requisition', core: ['itemType'], category: 'Bring Items', weight: 3,
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 45],
    title: 'SPECIMEN REQUISITION {codeword}',
    objective: 'CDC pathologists need {itemCount} {itemType} for the {disease} {program}. Get them by any means necessary.{alliesNote}',
    deliverable: '{itemCount} {itemType}.',
    verification: ['{itemCount} items handed over', 'All of the requested kind', 'Genuine gameplay items'],
    benefit: 'Trade inventory for the CDC.',
    sized: { slot: 'itemType', key: 'itemCount', caps: true },
    needs: ['items'],
    fallback: 'Can\'t find the requested kind? Pay {capSub} caps instead.',
    score: { risk: 1, value: 2, initiative: 0 }, tier: 'useful',
  },
  {
    id: 'quarantine-seizure', core: ['itemType'], category: 'Bring Items', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'QUARANTINE SEIZURE {codeword}',
    objective: 'The CDC has declared all {itemType} across the wasteland "contaminated with {disease}". Seize {itemCount} by any means necessary and surrender them for "decontamination".{alliesNote}',
    deliverable: '{itemCount} {itemType}.',
    verification: ['{itemCount} items handed over', 'All of the declared kind', 'Genuine gameplay items'],
    benefit: 'Takes supplies out of circulation and stocks the CDC.',
    sized: { slot: 'itemType', key: 'itemCount', caps: true },
    needs: ['items'],
    fallback: 'None to be found? Pay {capSub} caps as a "quarantine fine" instead.',
    score: { risk: 2, value: 2, initiative: 1 }, tier: 'major',
  },
  {
    id: 'salvage-drive', category: 'Bring Items', weight: 2,
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 40],
    title: 'SALVAGE DRIVE {codeword}',
    objective: 'The {disease} {program} will burn through supplies. Bring in {itemCount} gameplay items of any kind.',
    deliverable: '{itemCount} gameplay items (any kind, no duplicates of the same item).',
    verification: ['{itemCount} different gameplay items', 'Genuine gameplay items'],
    benefit: 'General stock for CDC trading and rewards.',
    scale: { easy: { itemCount: '2', capSub: '4' }, standard: { itemCount: '3', capSub: '7' }, hard: { itemCount: '5', capSub: '12' } },
    needs: ['items'],
    fallback: 'Not enough items? Pay {capSub} caps instead.',
    score: { risk: 1, value: 1, initiative: 0 }, tier: 'useful',
  },
  {
    id: 'exchange', category: 'Trade Up', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'EXCHANGE PROTOCOL {codeword}',
    objective: 'Take the Enclave Trade Item you are issued and trade it up. Come back with at least {capCount} caps or {itemCount} gameplay items for it.',
    deliverable: 'At least {capCount} caps or {itemCount} gameplay items, and the Enclave Trade Item no longer in your hands.',
    verification: ['Enclave Trade Item is gone (traded)', 'At least {capCount} caps or {itemCount} items handed over'],
    benefit: 'Turns spare Enclave goods into caps and supplies.',
    prep: 'Hand the contractor one Enclave Trade Item when assigning.',
    issued: true,
    scale: { standard: { capCount: '5', itemCount: '2', capSub: '2' }, hard: { capCount: '10', itemCount: '3', capSub: '3' } },
    needs: ['trade'],
    fallback: 'No trade partner? Return the Enclave Trade Item plus {capSub} caps instead.',
    score: { risk: 1, value: 2, initiative: 2 }, tier: 'major',
  },
  {
    id: 'dead-drop', core: ['waypoint'], category: 'Recover a Hidden Item', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [15, 40],
    title: 'DEAD DROP {codeword}',
    objective: 'A CDC dead drop is waiting at {waypoint} on the field map. Recover the item marked #{serial} and bring it in before anyone else does.',
    deliverable: 'The item marked #{serial}.',
    verification: ['Item marked #{serial} handed over', 'It is the original'],
    benefit: 'Proves a contractor can move through hostile ground.',
    prep: 'Before publishing: mark any small item #{serial}, hide it at {waypoint}, and set that waypoint on the MAP page.',
    single: true,
    score: { risk: 2, value: 1, initiative: 1 }, tier: 'useful',
  },

  // ---------- intel: results feed the Codex. `ask` questions come from QUESTIONS. ----------
  {
    id: 'intel-person', category: 'Gather Intel', weight: 2, focus: 'intel', core: ['person'],
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'DOSSIER {codeword}',
    objective: 'The CDC wants fresh intelligence on {person}. Find them, learn who they are, who they serve and what they want, and bring back proof.',
    deliverable: 'A clear photo of {person}, taken with their OK, or any note they signed.',
    verification: ['Photo or signature is genuine', 'Contractor names the subject, their faction and one thing they want', 'Contractor answers both follow-up questions'],
    benefit: 'A new Codex file on a person.',
    needs: ['subject'],
    fallback: 'Subject missing or unwilling? Bring photos or signed notes from two witnesses of different factions.',
    intel: { kind: 'person', slot: 'person', category: 'WASTELANDERS' },
    score: { risk: 1, value: 2, initiative: 2 }, tier: 'useful',
  },
  {
    id: 'intel-place', category: 'Gather Intel', weight: 2, focus: 'intel', core: ['place'],
    difficulties: ['easy', 'standard'], minutes: [20, 40],
    title: 'SITE SURVEY {codeword}',
    objective: 'The CDC needs eyes on {place}. Go there, learn who controls it and how to get in and out, and bring back proof. Stay out of any area marked off-limits.',
    deliverable: 'A clear photo taken at {place}.',
    verification: ['Photo clearly comes from the place', 'Contractor points it out on the MAP page', 'Contractor names who controls it and two ways in or out', 'Contractor answers both follow-up questions'],
    benefit: 'A new Codex file on a location.',
    intel: { kind: 'location', slot: 'place', category: 'LOCATIONS' },
    score: { risk: 1, value: 2, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'intel-item', category: 'Gather Intel', weight: 2, focus: 'intel', core: ['thing'],
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'ARTIFACT INSPECTION {codeword}',
    objective: 'Bring {thing} to the terminal so the CDC can inspect and record it. It is handed back afterwards.',
    deliverable: 'The item itself, shown at the terminal.',
    verification: ['Item is physically shown', 'Contractor says where it came from and what it is used for', 'Contractor answers both follow-up questions', 'Item is handed back'],
    benefit: 'A new Codex file on an item.',
    needs: ['items'],
    fallback: 'Owner will not part with it? Bring a clear photo of it with its owner.',
    intel: { kind: 'item', slot: 'thing', category: 'ITEMS & TECHNOLOGY' },
    score: { risk: 1, value: 1, initiative: 2 }, tier: 'useful',
  },
  {
    id: 'intel-concept', category: 'Gather Intel', weight: 2, focus: 'intel', core: ['concept'],
    difficulties: ['standard', 'hard'], minutes: [25, 45],
    title: 'TESTIMONY {codeword}',
    objective: 'The CDC wants the truth about {concept}. Get accounts from two different factions.',
    deliverable: 'A photo of, or signed note from, one witness in each of two different factions.',
    verification: ['Two witnesses, two different factions', 'Contractor gives each witness\'s callsign and what they said', 'The accounts agree on at least one fact', 'Contractor answers both follow-up questions'],
    benefit: 'A new Codex file on the history and lore of the wasteland.',
    needs: ['subject'],
    fallback: 'Only one faction will talk? Bring photos or signed notes from three different members of it.',
    intel: { kind: 'concept', slot: 'concept', category: 'HISTORY & LORE' },
    score: { risk: 1, value: 1, initiative: 2 }, tier: 'useful',
  },
  {
    id: 'intel-faction', category: 'Gather Intel', weight: 2, focus: 'intel', core: ['faction'], requires: ['faction'],
    difficulties: ['standard', 'hard'], minutes: [25, 60],
    title: 'FACTION DOSSIER {codeword}',
    objective: 'Build a file on {faction}: who leads them, how many they field, and what they are after this year.',
    deliverable: 'A photo of their insignia or of one of their members, or an item carrying their insignia.',
    verification: ['Photo or marked item is genuine', 'Contractor names a leader, a rough headcount and a goal', 'Contractor answers both follow-up questions'],
    benefit: 'A new Codex file on a faction.',
    needs: ['subject'],
    fallback: 'Cannot get near them? Bring photos or signed notes from two witnesses of other factions.',
    intel: { kind: 'faction', slot: 'faction', category: 'FACTIONS' },
    score: { risk: 2, value: 2, initiative: 1 }, tier: 'major',
  },

  // ---------- built from named Codex / War Plan entries ----------
  {
    id: 'courier', category: 'Deliver a Package', weight: 3, focus: 'intel', core: ['contact'], requires: ['contact'],
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'CDC DISPATCH {codeword}',
    objective: 'Deliver the package you are issued to {contact} and bring back proof. Others may try to take it: whoever makes the delivery gets paid.',
    deliverable: 'A photo of {contact} with the package, or a note {contact} signed for it.',
    verification: ['Photo or signature is genuine', 'Contractor says where the hand-over happened'],
    benefit: 'Opens a line to a useful contact.',
    prep: 'Hand the contractor the package when assigning: any item you want {contact} to have.',
    issued: true, single: true,
    needs: ['subject'],
    fallback: 'Contact cannot be found or refuses? Return the package as it was issued.',
    score: { risk: 2, value: 1, initiative: 2 }, tier: 'useful',
  },
  {
    id: 'site-drop', category: 'Recover a Hidden Item', weight: 2, core: ['knownPlace'], requires: ['knownPlace'],
    difficulties: ['standard', 'hard'], minutes: [15, 40],
    title: 'FIELD CACHE {codeword}',
    objective: 'A CDC cache is hidden at {knownPlace}. Recover the item marked #{serial} and bring it in before anyone else does.',
    deliverable: 'The item marked #{serial}.',
    verification: ['Item marked #{serial} handed over', 'It is the original'],
    benefit: 'Proves a contractor can move through hostile ground.',
    prep: 'Before publishing: mark any small item #{serial} and hide it at {knownPlace}.',
    single: true,
    score: { risk: 2, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'item-recovery', category: 'Capture Wanted Items', weight: 2, core: ['knownItem'], requires: ['knownItem'],
    difficulties: ['standard', 'hard'], minutes: [20, 60],
    title: 'ARTIFACT RECOVERY {codeword}',
    objective: 'The CDC wants this item in its vault: {knownItem}. Get it by any means necessary and hand it over.{alliesNote}',
    deliverable: 'The item: {knownItem}.',
    verification: ['The item is handed over to keep', 'Genuine gameplay item'],
    benefit: 'A known artifact in Enclave hands.',
    needs: ['items'],
    fallback: 'Owner will never part with it? Pay {capFlat} caps, plus a photo of the item.',
    score: { risk: 2, value: 2, initiative: 1 }, tier: 'major',
  },

  // ---------- War Plan: what we need to win this year ----------
  {
    id: 'victory-capture', category: 'Capture Wanted Items', weight: 3, focus: 'victory', core: ['victoryItem', 'rival'], requires: ['victoryItem', 'rival'],
    difficulties: ['standard', 'hard'], minutes: [30, 60],
    title: 'ASSET CAPTURE {codeword}',
    objective: 'Intelligence report: {rival} may hold an item vital to the Enclave ({victoryItem}). Take {count} from them by any means necessary and bring it in.{alliesNote}',
    deliverable: '{count} × {victoryItem} (the genuine item).',
    verification: ['{count} × {victoryItem} handed over', 'Genuine gameplay item', 'Contractor says who it was taken from and where'],
    benefit: 'Brings the Enclave closer to victory and denies a rival.',
    sized: { slot: 'victoryItem', key: 'count' },
    needs: ['vital'], vital: true, goal: { list: 'victory', slot: 'victoryItem' },
    score: { risk: 2, value: 2, initiative: 2 }, tier: 'critical',
  },
  {
    id: 'victory-recovery', category: 'Capture Wanted Items', weight: 3, focus: 'victory', core: ['victoryItem'], requires: ['victoryItem'],
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 60],
    title: 'VITAL RECOVERY {codeword}',
    objective: 'Vital to the Enclave: {victoryItem}. Find it, trade for it or win it, and bring in {count}.{alliesNote}',
    deliverable: '{count} × {victoryItem} (the genuine item).',
    verification: ['{count} × {victoryItem} handed over', 'Genuine gameplay item'],
    benefit: 'Brings the Enclave closer to victory.',
    sized: { slot: 'victoryItem', key: 'count' },
    needs: ['vital'], vital: true, goal: { list: 'victory', slot: 'victoryItem' },
    score: { risk: 1, value: 2, initiative: 2 }, tier: 'critical',
  },
  {
    id: 'stockpile', category: 'Capture Wanted Items', weight: 3, focus: 'supplies', core: ['supply'], requires: ['supply'],
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 45],
    title: 'STOCKPILE ORDER {codeword}',
    objective: 'The Enclave is stockpiling {supply} for {ending}. Bring in {count} by any means necessary.{alliesNote}',
    deliverable: '{count} × {supply} (the genuine item).',
    verification: ['{count} × {supply} handed over', 'Genuine gameplay item'],
    benefit: 'Keeps Enclave personnel alive through {ending}.',
    sized: { slot: 'supply', key: 'count' },
    needs: ['vital'], vital: true, goal: { list: 'supplies', slot: 'supply' },
    score: { risk: 1, value: 2, initiative: 1 }, tier: 'major',
  },
  {
    id: 'rival-raid', category: 'Capture Wanted Items', weight: 2, focus: 'supplies', core: ['itemType', 'rival'], requires: ['rival'],
    difficulties: ['standard', 'hard'], minutes: [20, 45],
    title: 'SUPPLY INTERDICTION {codeword}',
    objective: '{rival} must be kept short of supplies. Take {itemCount} {itemType} from them by any means necessary.{alliesNote}',
    deliverable: '{itemCount} {itemType}.',
    verification: ['{itemCount} items handed over', 'All of the requested kind', 'Contractor says who they were taken from and where'],
    benefit: 'Weakens a rival and stocks the CDC.',
    sized: { slot: 'itemType', key: 'itemCount', caps: true },
    needs: ['items'],
    fallback: 'They carry none? Take {capSub} caps from them instead.',
    score: { risk: 2, value: 2, initiative: 1 }, tier: 'major',
  },
];

// Asked when a contractor returns from an intel mission. Two are picked per mission.
export const QUESTIONS = {
  person: ['What were they carrying or wearing that stood out?', 'Who were they with?', 'Where exactly did you find them?', 'What did they ask you in return?', 'What would it take to buy their help?', 'Who do they distrust most?'],
  location: ['How many people were there?', 'What would you use as cover on the way in?', 'What is it being used for?', 'What was guarded, or should have been?', 'What could be heard or seen from there?', 'Where would you hide something there?'],
  item: ['Who had it before its owner?', 'What marks or damage does it have?', 'What was its owner asking for it?', 'Who else wants it?', 'How does it work?', 'Where would another one be found?'],
  concept: ['Who benefits if it is true?', 'What did the two accounts disagree on?', 'Who told them?', 'When did it start?', 'What would prove it false?', 'Who would rather it stayed quiet?'],
  faction: ['Where do they gather?', 'Who are their friends?', 'How are they armed?', 'What do they need most?', 'How do they treat outsiders?', 'Who would replace their leader?'],
};

// Hand-built chain missions: each part is its own mission with its own reward.
export const CHAINS = [
  {
    id: 'health-levy', title: 'THE PUBLIC-HEALTH LEVY',
    steps: ['cap-levy', 'specimen-requisition', 'exchange'],
  },
  {
    id: 'cold-chain', title: 'COLD CHAIN',
    steps: ['dead-drop', 'exchange', 'quarantine-seizure'],
  },
  {
    id: 'field-hospital', title: 'STOCK THE FIELD HOSPITAL',
    steps: ['salvage-drive', 'specimen-requisition', 'cap-levy'],
  },
  {
    id: 'bureau-archive', title: 'THE CDC ARCHIVE',
    steps: ['intel-place', 'intel-person', 'intel-concept'],
  },
];
