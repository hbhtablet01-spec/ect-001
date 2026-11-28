// Mission content library: the "Mad Lib" pieces the generator mixes.
// Editing rules:
//  - Words in {braces} are filled from the template's own `slots` first,
//    then from the shared POOLS below.
//  - Every mission must have a concrete thing the contractor hands back.
//  - No NPCs, strangers, planted items, or unsafe actions.
//  - Fallout / Enclave / RobCo wording only. The bureau is the Enclave's own
//    twisted "CDC": it studies disease to control it. All of it is fictional.
//  - ALWAYS FINISHABLE: if a mission depends on things the field may not
//    provide (caps, game items, trading, prices, posted notices), list them in
//    `needs` and give a `fallback` the contractor can always do instead.
//    The generator refuses a `needs` template without a fallback.
//  - REWARD SHEET: `score` rates risk, strategic value and initiative 0-2
//    (difficulty is added automatically) and `tier` says how much it benefits
//    the Enclave: minor, useful, major or critical. See economy.js.

export const CATEGORIES = [
  'Archival Preservation',
  'Public Information',
  'Technical Research',
  'Administrative Development',
  'Cultural Reconstruction',
  'Resourceful Innovation',
  'Resource Requisition',
  'Field Intelligence',
  'Contagion Research',
];

// Things a mission may depend on that the field cannot guarantee.
export const NEEDS = {
  caps: 'EVENT CAPS',
  items: 'GAME ITEMS',
  trade: 'A TRADE PARTNER',
  market: 'ACTIVE TRADING',
  notices: 'POSTED NOTICES',
};

export const DIFFICULTIES = ['easy', 'standard', 'hard'];

export const POOLS = {
  codeword: [
    'IRON LEDGER', 'PALE HORIZON', 'QUIET DOMINION', 'GREY ARCHIVE', 'COLD SUNRISE',
    'LAST BULWARK', 'SILENT CHARTER', 'EAGLE REGISTRY', 'RUSTED CROWN', 'VERDANT CEASE',
    'HOLLOW REPUBLIC', 'FINAL MEMORANDUM', 'STEEL ALMANAC', 'DUST PROTOCOL', 'AMERICAN INGENUITY',
    'BLIGHTED PROMISE', 'CLEAN SLATE', 'LONG WINTER', 'RED TAPE', 'GOLDEN PRECEDENT',
  ],
  institution: [
    'a pre-war postal service', 'a wasteland water cooperative', 'a raider "town council"',
    'a pre-war amusement park board', 'a settlement trading post', 'a pre-war weather bureau',
    'a scavenger guild', 'a pre-war public library', 'a wasteland radio station',
    'a collapsed pre-war university',
  ],
  device: [
    'atmospheric purifier', 'portable fusion lantern', 'ration synthesizer', 'radiation-scrubbing mask',
    'signal-boosting antenna', 'self-repairing boot', 'cap-counting machine', 'water reclamation still',
    'automated sentry beacon', 'nuclear-powered typewriter',
  ],
  virtue: [
    'order', 'discipline', 'loyalty', 'progress', 'purity', 'preparedness', 'obedience', 'vigilance',
  ],
  wastelandProblem: [
    'contaminated water', 'roaming raiders', 'failing harvests', 'broken radios', 'lost records',
    'unreliable trade', 'radiation storms', 'crumbling shelters',
  ],
  disease: [
    'Rust Lung', 'Glow Pox', 'Ashen Cough', 'Brahmin Blight', 'Mire Fever', 'Vault Sweats',
    'Grey Shakes', 'Rad-Rot', 'Bloatfly Ague', 'Pale Tremor',
  ],
  material: [
    'paper and pen', 'any paper you already carry', 'a page from a notebook', 'cardboard or paper scrap',
  ],
};

export const TEMPLATES = [
  {
    id: 'recruit-poster', category: 'Public Information', weight: 3,
    difficulties: ['easy', 'standard'], minutes: [15, 25],
    title: 'OPERATION {codeword}',
    objective: 'Design an original Enclave {medium} that promotes {virtue} to wasteland citizens.',
    deliverable: 'One hand-made {medium} with a headline, a slogan, and a drawn symbol.',
    verification: ['Original work (not copied)', 'Headline and slogan are readable', 'Mentions the Enclave'],
    benefit: 'Reusable propaganda for the bureau.',
    slots: { medium: ['recruitment poster', 'handbill', 'leaflet'] },

    score: { risk: 0, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'slogan', category: 'Public Information', weight: 2,
    difficulties: ['easy'], minutes: [5, 10],
    title: 'DIRECTIVE {codeword}',
    objective: 'Write three original Enclave slogans about {virtue}.',
    deliverable: 'Three slogans written on {material}.',
    verification: ['Three slogans', 'Each is 12 words or fewer', 'Each mentions {virtue} or the Enclave'],
    benefit: 'Material for future broadcasts and posters.',

    score: { risk: 0, value: 0, initiative: 0 }, tier: 'minor',
  },
  {
    id: 'case-file', category: 'Archival Preservation', weight: 3,
    difficulties: ['standard', 'hard'], minutes: [15, 30],
    title: 'CASE FILE {codeword}',
    objective: 'Write a fictional case file explaining how {institution} collapsed.',
    deliverable: 'A case file of at least five sentences with a date, a cause of collapse, and a conclusion.',
    verification: ['Has a date and title', 'Names a cause of collapse', 'Ends with an Enclave conclusion'],
    benefit: 'Lore for the bureau archive and future mission hooks.',

    score: { risk: 0, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'obsolescence', category: 'Archival Preservation', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [10, 20],
    title: 'OBSOLESCENCE REGISTER {codeword}',
    objective: 'Catalog three imaginary wasteland institutions the Enclave considers obsolete.',
    deliverable: 'Three entries, each with a name and a one-line reason it is obsolete.',
    verification: ['Three entries', 'Each has a name and a reason', 'All are fictional'],
    benefit: 'Lore and narrative prompts for the bureau.',

    score: { risk: 0, value: 0, initiative: 0 }, tier: 'minor',
  },
  {
    id: 'schematic', category: 'Technical Research', weight: 3,
    difficulties: ['standard', 'hard'], minutes: [15, 30],
    title: 'OPERATION {codeword}',
    objective: 'Draw an original schematic of a fictional pre-war {device}.',
    deliverable: 'A labeled drawing with at least three named parts and a one-line purpose.',
    verification: ['Drawing is original', 'At least three labeled parts', 'States what the device does'],
    benefit: 'Expands the Enclave technical archive.',

    score: { risk: 0, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'field-manual', category: 'Technical Research', weight: 2,
    difficulties: ['standard'], minutes: [15, 25],
    title: 'MANUAL {codeword}',
    objective: 'Write a short fictional maintenance procedure for a {device}.',
    deliverable: 'A numbered list of at least five steps, including one safety warning.',
    verification: ['At least five numbered steps', 'Includes a safety warning', 'Fits the Fallout setting'],
    benefit: 'Training material for future Enclave technicians.',

    score: { risk: 0, value: 1, initiative: 0 }, tier: 'useful',
  },
  {
    id: 'form', category: 'Administrative Development', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [10, 20],
    title: 'FORM {codeword}',
    objective: 'Design an official Enclave form for reporting {wastelandProblem}.',
    deliverable: 'A hand-drawn form with a title, a form number, and at least four fields to fill in.',
    verification: ['Has a title and form number', 'At least four fields', 'Looks official and bureaucratic'],
    benefit: 'Bureaucratic infrastructure for the bureau.',

    score: { risk: 0, value: 1, initiative: 0 }, tier: 'minor',
  },
  {
    id: 'denial', category: 'Administrative Development', weight: 2,
    difficulties: ['standard'], minutes: [10, 20],
    title: 'MEMORANDUM {codeword}',
    objective: 'Write a fictional official letter denying a request to fix {wastelandProblem}, and propose an Enclave alternative instead.',
    deliverable: 'A letter with a heading, a refusal, a reason, and an Enclave alternative.',
    verification: ['Clearly refuses the request', 'Gives a reason', 'Offers an Enclave alternative'],
    benefit: 'Sets the tone of Enclave bureaucracy; creates story hooks.',

    score: { risk: 0, value: 0, initiative: 1 }, tier: 'minor',
  },
  {
    id: 'broadcast', category: 'Cultural Reconstruction', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [15, 25],
    title: 'BROADCAST {codeword}',
    objective: 'Write a short fictional Enclave radio broadcast about {wastelandProblem}.',
    deliverable: 'A script of 6 to 10 lines that ends with a call to action.',
    verification: ['6 to 10 lines', 'Ends with a call to action', 'Clearly in-game and fictional'],
    benefit: 'Material for optional approved announcements.',

    score: { risk: 0, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'history', category: 'Cultural Reconstruction', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [15, 30],
    title: 'PROJECT {codeword}',
    objective: 'Create an original fictional pre-war historical document about {institution}.',
    deliverable: 'A document with a date, an author name, and at least four sentences.',
    verification: ['Has date and author', 'At least four sentences', 'Original and fictional'],
    benefit: 'Builds the Enclave version of American history.',

    score: { risk: 0, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'salvage', category: 'Resourceful Innovation', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [10, 20],
    title: 'SALVAGE MANIFEST {codeword}',
    objective: 'Document three game items you already own, with their condition and a proposed Enclave use.',
    deliverable: 'A written list of three items, each with condition and proposed use.',
    verification: ['Three items listed', 'Items belong to the contractor', 'Each has a proposed use'],
    benefit: 'Resource accounting and trade information.',
    needs: ['items'],
    fallback: 'Own no game items? Describe three fictional pre-war items the Bureau should hunt for, each with a proposed Enclave use.',

    score: { risk: 0, value: 1, initiative: 0 }, tier: 'useful',
  },
  {
    id: 'trade-offer', category: 'Resourceful Innovation', weight: 1,
    difficulties: ['easy'], minutes: [5, 15],
    title: 'TRADE CIRCULAR {codeword}',
    objective: 'Write a trade offer using only items you actually own. No buyer is needed.',
    deliverable: 'A written offer listing what you give and what you want in return.',
    verification: ['Lists what is offered', 'Lists what is wanted', 'Only uses owned items'],
    benefit: 'Future trading opportunities for the Enclave.',
    needs: ['items'],
    fallback: 'Own nothing to trade? Write a Bureau "want list" of three item types the Enclave CDC is buying and what it offers for each.',

    score: { risk: 0, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'quarantine', category: 'Public Information', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [10, 20],
    title: 'NOTICE {codeword}',
    objective: 'Design a fictional Enclave quarantine notice warning about {wastelandProblem}.',
    deliverable: 'A hand-made notice for display at the bureau only, with a warning and an instruction.',
    verification: ['Has a clear warning', 'Has an instruction to citizens', 'Obviously fictional'],
    benefit: 'Atmosphere and display material for the bureau.',

    score: { risk: 0, value: 0, initiative: 1 }, tier: 'minor',
  },
  {
    id: 'ruins-sketch', category: 'Archival Preservation', weight: 1,
    difficulties: ['standard', 'hard'], minutes: [20, 30],
    title: 'SURVEY {codeword}',
    objective: 'Sketch a field structure you can safely see from an open area and describe it as a fictional pre-war ruin.',
    deliverable: 'A sketch plus two sentences of fictional history. Do not enter off-limits areas.',
    verification: ['Sketch is included', 'Two sentences of fictional history', 'Made from a safe, open area'],
    benefit: 'Archive of wasteland "ruins" for the bureau.',

    score: { risk: 1, value: 1, initiative: 0 }, tier: 'useful',
  },

  // ---------- Enclave CDC directives ----------
  {
    id: 'cap-levy', category: 'Resource Requisition', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [20, 40],
    title: 'PUBLIC-HEALTH LEVY {codeword}',
    objective: 'Collect {capCount} legitimately earned event caps as a "public-health levy" for the Bureau treasury.',
    deliverable: '{capCount} event-issued caps handed over at the terminal.',
    verification: ['{capCount} caps counted at hand-over', 'Caps are official event caps', 'Earned within event rules'],
    benefit: 'Currency reserves for the Enclave CDC.',
    slots: { capCount: ['5', '10'] },
    needs: ['caps'],
    fallback: 'No caps to spare? Design a Bureau levy notice instead: title, form number, the "health reason" for the levy, and four fields to fill in.',
    score: { risk: 1, value: 2, initiative: 1 }, tier: 'major',
  },
  {
    id: 'specimen-intake', category: 'Resource Requisition', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [20, 40],
    title: 'SPECIMEN INTAKE {codeword}',
    objective: 'Surrender {itemCount} different transferable game items you got legitimately, each tagged as a Bureau "specimen".',
    deliverable: '{itemCount} game items, each with a paper tag: specimen number, where it was found, and a fictional contamination class.',
    verification: ['{itemCount} different game items', 'Each has a specimen tag', 'Items are transferable under event rules'],
    benefit: 'Trade inventory for the Bureau.',
    slots: { itemCount: ['2', '3'] },
    needs: ['items'],
    fallback: 'No items to give? Write a specimen intake log for three fictional samples: number, origin, contamination class and a one-line note.',
    score: { risk: 1, value: 2, initiative: 0 }, tier: 'major',
  },
  {
    id: 'market-survey', category: 'Field Intelligence', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [15, 30],
    title: 'MARKET SURVEILLANCE {codeword}',
    objective: 'Record five in-game prices you see offered: the item, the price, and where it was offered.',
    deliverable: 'A written price ledger with five entries.',
    verification: ['Five entries', 'Each has item, price and place', 'Observed, not made up'],
    benefit: 'Market intelligence: what the wasteland is short of.',
    needs: ['market'],
    fallback: 'No trading going on? Write a fictional scarcity forecast: three goods the Bureau expects to run short, and why.',
    score: { risk: 1, value: 2, initiative: 0 }, tier: 'useful',
  },
  {
    id: 'trade-conversion', category: 'Resource Requisition', weight: 1,
    difficulties: ['standard', 'hard'], minutes: [20, 40],
    title: 'EXCHANGE PROTOCOL {codeword}',
    objective: 'Trade one item you own for something more useful to the Bureau, or for more caps, through a fair voluntary trade.',
    deliverable: 'The item you received, plus a trade record: what you gave, what you got, and the callsign you traded with.',
    verification: ['Trade record is complete', 'The received item is handed over', 'Trade was voluntary and within event rules'],
    benefit: 'Turns spare goods into what the Bureau needs.',
    needs: ['items', 'trade'],
    fallback: 'No trade partner? Write a trade circular offering one item you own, with what the Bureau wants in return.',
    score: { risk: 1, value: 2, initiative: 2 }, tier: 'major',
  },
  {
    id: 'notice-survey', category: 'Field Intelligence', weight: 1,
    difficulties: ['easy', 'standard'], minutes: [15, 25],
    title: 'BULLETIN WATCH {codeword}',
    objective: 'Copy down three public in-game notices or signs, with where each one is posted.',
    deliverable: 'Three written notices with their locations.',
    verification: ['Three notices', 'Each has a location', 'Copied from public, in-game postings'],
    benefit: 'Keeps the Bureau aware of what other factions announce.',
    needs: ['notices'],
    fallback: 'No notices posted? Write three fictional notices the Enclave CDC would post, each with a warning and an order.',
    score: { risk: 1, value: 1, initiative: 0 }, tier: 'useful',
  },
  {
    id: 'outbreak-map', category: 'Field Intelligence', weight: 3,
    difficulties: ['easy', 'standard', 'hard'], minutes: [20, 40],
    title: 'OUTBREAK ZONE SURVEY {codeword}',
    objective: 'Map {siteCount} field locations you can safely reach and mark each as a fictional {disease} outbreak zone.',
    deliverable: 'A labeled map with {siteCount} locations, each with one useful real observation (cover, routes, who uses it).',
    verification: ['{siteCount} locations marked', 'Each has a useful observation', 'Made from safe, open areas only'],
    benefit: 'Navigation and planning intelligence for the Enclave.',
    slots: { siteCount: ['3', '4', '5'] },
    score: { risk: 1, value: 2, initiative: 1 }, tier: 'major',
  },
  {
    id: 'pathology-report', category: 'Contagion Research', weight: 3,
    difficulties: ['standard', 'hard'], minutes: [15, 30],
    title: 'PATHOLOGY REPORT {codeword}',
    objective: 'Write a fictional Bureau pathology report on {disease}: symptoms, how it spreads, and how the Enclave could "manage" it.',
    deliverable: 'A report with a case number, three symptoms, a spread route, and a containment recommendation.',
    verification: ['Has a case number', 'Three symptoms and a spread route', 'Ends with a recommendation', 'Entirely fictional'],
    benefit: 'Lore and story hooks for the Enclave CDC.',
    score: { risk: 0, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'false-cure', category: 'Contagion Research', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [15, 25],
    title: 'MIRACLE CURE {codeword}',
    objective: 'Make an advertisement for a terrible Enclave "cure" for {disease}.',
    deliverable: 'An ad with a product name, three promised benefits, and a fine-print disclaimer.',
    verification: ['Product name', 'Three benefits', 'A disclaimer', 'Obviously satirical'],
    benefit: 'Satirical propaganda for the Bureau.',
    score: { risk: 0, value: 1, initiative: 1 }, tier: 'minor',
  },
  {
    id: 'obituary', category: 'Archival Preservation', weight: 2,
    difficulties: ['standard'], minutes: [15, 25],
    title: 'OBITUARY COLUMN {codeword}',
    objective: 'Write three fictional obituaries for wasteland institutions, each "lost" to {disease}.',
    deliverable: 'Three obituaries of at least 40 words each.',
    verification: ['Three obituaries', 'Each at least 40 words', 'All fictional'],
    benefit: 'Propaganda for the Bureau archive.',
    score: { risk: 0, value: 1, initiative: 0 }, tier: 'minor',
  },
  {
    id: 'failure-blueprint', category: 'Technical Research', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [20, 30],
    title: 'FAILURE ANALYSIS {codeword}',
    objective: 'Sketch a fictional disease-spreading failure, such as a tainted water tower, inspired by a field structure you can safely see.',
    deliverable: 'A sketch plus three imagined consequences. Never touch or tamper with real equipment.',
    verification: ['Sketch included', 'Three consequences listed', 'Fictional only; nothing real touched'],
    benefit: 'Future roleplay scenarios for the Bureau.',
    score: { risk: 1, value: 1, initiative: 1 }, tier: 'useful',
  },
  {
    id: 'manifesto', category: 'Public Information', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [20, 30],
    title: 'DOCTRINE {codeword}',
    objective: 'Write a one-page Enclave CDC recruitment manifesto: the wasteland must be "cured" from the ground up. Include three things you have seen at this event.',
    deliverable: 'A one-page manifesto with three real event observations.',
    verification: ['One page', 'Three identifiable observations', "Makes the Bureau's case"],
    benefit: 'Recruitment material for the Bureau.',
    score: { risk: 0, value: 2, initiative: 1 }, tier: 'useful',
  },
];

// Hand-written chain missions: each step is its own mission with its own reward.
export const CHAINS = [
  {
    id: 'last-office', title: 'THE LAST OFFICE OF THE OLD WORLD',
    steps: ['case-file', 'denial', 'form'],
  },
  {
    id: 'bureau-voice', title: "THE BUREAU'S VOICE",
    steps: ['slogan', 'recruit-poster', 'broadcast'],
  },
  {
    id: 'american-heritage', title: 'PROJECT AMERICAN HERITAGE',
    steps: ['history', 'recruit-poster', 'obsolescence'],
  },
  {
    id: 'health-levy', title: 'THE PUBLIC-HEALTH LEVY',
    steps: ['cap-levy', 'market-survey', 'specimen-intake'],
  },
  {
    id: 'outbreak-response', title: 'OUTBREAK RESPONSE PLAN',
    steps: ['outbreak-map', 'failure-blueprint', 'pathology-report'],
  },
  {
    id: 'gospel-cure', title: 'THE GOSPEL OF THE CURE',
    steps: ['manifesto', 'slogan', 'recruit-poster'],
  },
];
