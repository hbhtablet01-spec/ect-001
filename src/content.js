// Mission content library: the "Mad Lib" pieces the generator mixes.
// Editing rules:
//  - Words in {braces} are filled from the template's own `slots` first,
//    then from the shared POOLS below.
//  - Every mission must have a concrete thing the contractor hands back.
//  - No NPCs, strangers, planted items, or unsafe actions.
//  - Fallout / Enclave / RobCo wording only.

export const CATEGORIES = [
  'Archival Preservation',
  'Public Information',
  'Technical Research',
  'Administrative Development',
  'Cultural Reconstruction',
  'Resourceful Innovation',
];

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
  },
  {
    id: 'slogan', category: 'Public Information', weight: 2,
    difficulties: ['easy'], minutes: [5, 10],
    title: 'DIRECTIVE {codeword}',
    objective: 'Write three original Enclave slogans about {virtue}.',
    deliverable: 'Three slogans written on {material}.',
    verification: ['Three slogans', 'Each is 12 words or fewer', 'Each mentions {virtue} or the Enclave'],
    benefit: 'Material for future broadcasts and posters.',
  },
  {
    id: 'case-file', category: 'Archival Preservation', weight: 3,
    difficulties: ['standard', 'hard'], minutes: [15, 30],
    title: 'CASE FILE {codeword}',
    objective: 'Write a fictional case file explaining how {institution} collapsed.',
    deliverable: 'A case file of at least five sentences with a date, a cause of collapse, and a conclusion.',
    verification: ['Has a date and title', 'Names a cause of collapse', 'Ends with an Enclave conclusion'],
    benefit: 'Lore for the bureau archive and future mission hooks.',
  },
  {
    id: 'obsolescence', category: 'Archival Preservation', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [10, 20],
    title: 'OBSOLESCENCE REGISTER {codeword}',
    objective: 'Catalog three imaginary wasteland institutions the Enclave considers obsolete.',
    deliverable: 'Three entries, each with a name and a one-line reason it is obsolete.',
    verification: ['Three entries', 'Each has a name and a reason', 'All are fictional'],
    benefit: 'Lore and narrative prompts for the bureau.',
  },
  {
    id: 'schematic', category: 'Technical Research', weight: 3,
    difficulties: ['standard', 'hard'], minutes: [15, 30],
    title: 'OPERATION {codeword}',
    objective: 'Draw an original schematic of a fictional pre-war {device}.',
    deliverable: 'A labeled drawing with at least three named parts and a one-line purpose.',
    verification: ['Drawing is original', 'At least three labeled parts', 'States what the device does'],
    benefit: 'Expands the Enclave technical archive.',
  },
  {
    id: 'field-manual', category: 'Technical Research', weight: 2,
    difficulties: ['standard'], minutes: [15, 25],
    title: 'MANUAL {codeword}',
    objective: 'Write a short fictional maintenance procedure for a {device}.',
    deliverable: 'A numbered list of at least five steps, including one safety warning.',
    verification: ['At least five numbered steps', 'Includes a safety warning', 'Fits the Fallout setting'],
    benefit: 'Training material for future Enclave technicians.',
  },
  {
    id: 'form', category: 'Administrative Development', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [10, 20],
    title: 'FORM {codeword}',
    objective: 'Design an official Enclave form for reporting {wastelandProblem}.',
    deliverable: 'A hand-drawn form with a title, a form number, and at least four fields to fill in.',
    verification: ['Has a title and form number', 'At least four fields', 'Looks official and bureaucratic'],
    benefit: 'Bureaucratic infrastructure for the bureau.',
  },
  {
    id: 'denial', category: 'Administrative Development', weight: 2,
    difficulties: ['standard'], minutes: [10, 20],
    title: 'MEMORANDUM {codeword}',
    objective: 'Write a fictional official letter denying a request to fix {wastelandProblem}, and propose an Enclave alternative instead.',
    deliverable: 'A letter with a heading, a refusal, a reason, and an Enclave alternative.',
    verification: ['Clearly refuses the request', 'Gives a reason', 'Offers an Enclave alternative'],
    benefit: 'Sets the tone of Enclave bureaucracy; creates story hooks.',
  },
  {
    id: 'broadcast', category: 'Cultural Reconstruction', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [15, 25],
    title: 'BROADCAST {codeword}',
    objective: 'Write a short fictional Enclave radio broadcast about {wastelandProblem}.',
    deliverable: 'A script of 6 to 10 lines that ends with a call to action.',
    verification: ['6 to 10 lines', 'Ends with a call to action', 'Clearly in-game and fictional'],
    benefit: 'Material for optional approved announcements.',
  },
  {
    id: 'history', category: 'Cultural Reconstruction', weight: 2,
    difficulties: ['standard', 'hard'], minutes: [15, 30],
    title: 'PROJECT {codeword}',
    objective: 'Create an original fictional pre-war historical document about {institution}.',
    deliverable: 'A document with a date, an author name, and at least four sentences.',
    verification: ['Has date and author', 'At least four sentences', 'Original and fictional'],
    benefit: 'Builds the Enclave version of American history.',
  },
  {
    id: 'salvage', category: 'Resourceful Innovation', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [10, 20],
    title: 'SALVAGE MANIFEST {codeword}',
    objective: 'Document three game items you already own, with their condition and a proposed Enclave use.',
    deliverable: 'A written list of three items, each with condition and proposed use.',
    verification: ['Three items listed', 'Items belong to the contractor', 'Each has a proposed use'],
    benefit: 'Resource accounting and trade information.',
  },
  {
    id: 'trade-offer', category: 'Resourceful Innovation', weight: 1,
    difficulties: ['easy'], minutes: [5, 15],
    title: 'TRADE CIRCULAR {codeword}',
    objective: 'Write a trade offer using only items you actually own. No buyer is needed.',
    deliverable: 'A written offer listing what you give and what you want in return.',
    verification: ['Lists what is offered', 'Lists what is wanted', 'Only uses owned items'],
    benefit: 'Future trading opportunities for the Enclave.',
  },
  {
    id: 'quarantine', category: 'Public Information', weight: 2,
    difficulties: ['easy', 'standard'], minutes: [10, 20],
    title: 'NOTICE {codeword}',
    objective: 'Design a fictional Enclave quarantine notice warning about {wastelandProblem}.',
    deliverable: 'A hand-made notice for display at the bureau only, with a warning and an instruction.',
    verification: ['Has a clear warning', 'Has an instruction to citizens', 'Obviously fictional'],
    benefit: 'Atmosphere and display material for the bureau.',
  },
  {
    id: 'ruins-sketch', category: 'Archival Preservation', weight: 1,
    difficulties: ['standard', 'hard'], minutes: [20, 30],
    title: 'SURVEY {codeword}',
    objective: 'Sketch a field structure you can safely see from an open area and describe it as a fictional pre-war ruin.',
    deliverable: 'A sketch plus two sentences of fictional history. Do not enter off-limits areas.',
    verification: ['Sketch is included', 'Two sentences of fictional history', 'Made from a safe, open area'],
    benefit: 'Archive of wasteland "ruins" for the bureau.',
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
];
