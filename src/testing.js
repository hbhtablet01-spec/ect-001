// TESTING page: two questionnaires a contractor takes on the terminal.
// - G.O.A.T. (aptitude test) -> a S.P.E.C.I.A.L. score, 1 to 10 in each of 7 stats.
// - CDC HEALTH SCREENING -> a made-up, joking "diagnosis".
// All questions and results here are written for this terminal (not copied from any game).
// Only the answers' outcome is stored on the contractor (numbers and an id), so the
// wording here can be edited later and old results show the new text.

export const SPECIAL = [
  ['S', 'STRENGTH'], ['P', 'PERCEPTION'], ['E', 'ENDURANCE'], ['C', 'CHARISMA'],
  ['I', 'INTELLIGENCE'], ['A', 'AGILITY'], ['L', 'LUCK'],
];
const KEYS = SPECIAL.map(([k]) => k);
const BASE = 4;

// Each answer adds +2 to one stat and +1 to another.
const a = (text, plus2, plus1) => ({ text, add: { [plus2]: 2, [plus1]: 1 } });
export const GOAT_QUESTIONS = [
  { q: 'A raider points a rusty rifle at you and demands your caps. You:', answers: [
    a('Take the rifle off him and keep it.', 'S', 'A'),
    a('Talk him into paying YOU caps.', 'C', 'L'),
    a('Point out that his rifle is put together backwards.', 'P', 'I'),
    a('Stand perfectly still until he gets bored and leaves.', 'E', 'L')] },
  { q: 'Your canteen is empty. The only water nearby glows faintly. You:', answers: [
    a('Drink it. The glow is extra flavor.', 'E', 'S'),
    a('Build a filter out of a gas mask and a sock.', 'I', 'A'),
    a('Trade a stranger for clean water at a terrible rate.', 'C', 'P'),
    a('Wait for rain. It has to rain eventually.', 'L', 'E')] },
  { q: 'You find a crate stamped "DO NOT OPEN: PROPERTY OF THE CDC". You:', answers: [
    a('Report it to the CDC at once, like a model citizen.', 'C', 'I'),
    a('Open it. It is probably fine.', 'L', 'S'),
    a('Notice that the lid has already been pried open.', 'P', 'A'),
    a('Carry the whole crate to the CDC and ask for a reward.', 'S', 'E')] },
  { q: 'Which one thing do you bring into an abandoned building?', answers: [
    a('A sledgehammer.', 'S', 'E'),
    a('A flashlight and a notebook.', 'P', 'I'),
    a('A friend who goes in first.', 'C', 'L'),
    a('Running shoes.', 'A', 'P')] },
  { q: "Your squad's radio stops working. You:", answers: [
    a('Hit it until it works.', 'S', 'L'),
    a('Rewire it with a paperclip.', 'I', 'A'),
    a('Switch to hand signals nobody else understands.', 'P', 'A'),
    a('Shout. Loudly. For the rest of the day.', 'E', 'C')] },
  { q: 'You find an odd, shiny bottle cap. You:', answers: [
    a('Spend it before anyone asks questions.', 'L', 'C'),
    a('Study it under a magnifying glass.', 'I', 'P'),
    a('Bite it to see if it is real.', 'E', 'S'),
    a('Flick it into a tin can across the room.', 'A', 'P')] },
  { q: 'At the trading post, the merchant says "final offer". You:', answers: [
    a('Smile and wait. It is never the final offer.', 'C', 'P'),
    a('Work out the true value out loud, in front of everyone.', 'I', 'C'),
    a('Lean on the counter until it creaks.', 'S', 'C'),
    a('Buy it and hope it was worth it.', 'L', 'E')] },
  { q: 'A cloud of radioactive dust is rolling in. You:', answers: [
    a('Keep walking. You have had worse.', 'E', 'S'),
    a('Spot the shelter nobody else noticed.', 'P', 'L'),
    a('Sprint for cover before anyone else reacts.', 'A', 'E'),
    a('Start selling umbrellas.', 'C', 'I')] },
  { q: 'Your perfect day off in the wasteland is:', answers: [
    a('Hauling scrap metal, for fun.', 'S', 'E'),
    a('Reading a pre-war manual for a machine that no longer exists.', 'I', 'P'),
    a('Running a card game at the trading post.', 'L', 'C'),
    a('Climbing the tallest structure around for the view.', 'A', 'P')] },
  { q: 'The CDC offers you a position for life. Your first question is:', answers: [
    a('"When do I start?"', 'E', 'C'),
    a('"How does the filing system work?"', 'I', 'P'),
    a('"Is there a signing bonus?"', 'C', 'L'),
    a('"How heavy is the equipment?"', 'S', 'A')] },
];

// The suggested job for the highest stat (ties go to the first in S.P.E.C.I.A.L. order).
export const OCCUPATIONS = {
  S: 'HEAVY CARGO HAULER',
  P: 'LOOKOUT AND RUMOR COLLECTOR',
  E: 'RADIATION ENDURANCE VOLUNTEER',
  C: 'BARTER NEGOTIATOR',
  I: 'TERMINAL TECHNICIAN',
  A: 'URGENT DELIVERY COURIER',
  L: 'CAPS GAMBLER (UNLICENSED)',
};

const clampStat = (n) => Math.max(1, Math.min(10, Math.round(n)));

/** answers: one answer index per question. Returns { S, P, E, C, I, A, L }, each 1 to 10. */
export function specialFromAnswers(answers) {
  if (!Array.isArray(answers) || answers.length !== GOAT_QUESTIONS.length) throw new Error('ANSWER EVERY QUESTION.');
  const out = Object.fromEntries(KEYS.map((k) => [k, BASE]));
  answers.forEach((pick, i) => {
    const ans = GOAT_QUESTIONS[i].answers[pick];
    if (!ans) throw new Error('ANSWER EVERY QUESTION.');
    for (const [k, v] of Object.entries(ans.add)) out[k] += v;
  });
  for (const k of KEYS) out[k] = clampStat(out[k]);
  return out;
}

/** A stored score, checked: null if it is not a usable S.P.E.C.I.A.L. score. */
export function cleanSpecial(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  for (const k of KEYS) {
    const n = Number(raw[k]);
    if (!Number.isFinite(n)) return null;
    out[k] = clampStat(n);
  }
  return out;
}

export const specialTotal = (sp) => (sp ? KEYS.reduce((t, k) => t + sp[k], 0) : 0);
export function occupationFor(sp) {
  let best = KEYS[0];
  for (const k of KEYS) if (sp[k] > sp[best]) best = k;
  return OCCUPATIONS[best];
}

// ---------------- CDC health screening ----------------
// Each answer points at one condition. The one with the most answers wins;
// ties go to the first in this list. Severity comes from how many answers point at it.
export const CONDITIONS = [
  { id: 'glow', name: 'ACUTE GLOW SYNDROME', text: 'Subject gives off a faint light in dark rooms.', rx: 'Avoid puddles. Act natural.', duty: 'FIT FOR NIGHT DUTY (NO FLASHLIGHT NEEDED)' },
  { id: 'mutation', name: 'PROGRESSIVE MUTATIONAL ENTHUSIASM', text: 'Subject describes their skin as "mostly human".', rx: 'Long sleeves. Do not count your fingers in public.', duty: 'FIT FOR DUTY, FROM A DISTANCE' },
  { id: 'snack', name: 'CHRONIC PRE-WAR SNACK CONTAMINATION', text: 'Subject eats canned food without checking the date.', rx: 'Check the date. Eat it anyway.', duty: 'FIT FOR DUTY AFTER A SHORT LIE-DOWN' },
  { id: 'fleas', name: 'BRAHMIN-ADJACENT FLEA EXPOSURE', text: 'Subject itches in places they cannot reach.', rx: 'Do not scratch in front of the officers.', duty: 'FIT FOR DUTY (DO NOT SHARE HATS)' },
  { id: 'optimism', name: 'WASTELAND-INDUCED OPTIMISM', text: 'Subject believes things will get better.', rx: 'Further CDC observation.', duty: 'FIT FOR DUTY, UNDER SUPERVISION' },
  { id: 'hypochondria', name: 'TERMINAL HYPOCHONDRIA (NON-FATAL)', text: 'Subject is certain they have every condition on this list.', rx: 'One (1) placebo, taken with confidence.', duty: 'FIT FOR DUTY, DESPITE PROTESTS' },
  { id: 'healthy', name: 'SUSPICIOUSLY HEALTHY', text: 'No symptoms found. The CDC finds this deeply suspicious.', rx: 'Further testing. Lots of it.', duty: 'FIT FOR DUTY. FOR NOW.' },
];
const SEVERITY = [[6, 'SEVERE'], [4, 'MODERATE'], [0, 'MILD']];

const h = (text, condition) => ({ text, condition });
export const HEALTH_QUESTIONS = [
  { q: 'How many eyes does your reflection usually have?', answers: [
    h('Two.', 'healthy'), h('Two, but one of them is always late.', 'optimism'),
    h('It depends on the puddle.', 'glow'), h('I avoid reflections, just in case.', 'hypochondria')] },
  { q: 'When you sit in a completely dark room, you:', answers: [
    h('See nothing, like a normal person.', 'healthy'), h('Can read by your own light.', 'glow'),
    h('Feel something crawling, somewhere.', 'fleas'), h('Hear the walls cheering you on.', 'optimism')] },
  { q: 'How often do you eat food from before the war?', answers: [
    h('Never.', 'healthy'), h('Only when the can is not swollen.', 'snack'),
    h('Mostly when the can IS swollen.', 'snack'), h('I do not eat. I absorb.', 'mutation')] },
  { q: 'Have you grown anything recently that you did not have before?', answers: [
    h('No.', 'healthy'), h('A rash in the shape of the old world.', 'fleas'),
    h('A positive attitude.', 'optimism'), h('Yes, and it waves back.', 'mutation')] },
  { q: 'How would you describe your relationship with chems?', answers: [
    h('What are chems?', 'healthy'), h('Strictly medicinal.', 'snack'),
    h('Complicated.', 'snack'), h('I read every warning label twice. Then once more.', 'hypochondria')] },
  { q: 'When a Geiger counter is pointed at you, it:', answers: [
    h('Stays quiet.', 'healthy'), h('Clicks politely.', 'glow'),
    h('Screams and tries to get away.', 'mutation'), h('I do not trust Geiger counters.', 'hypochondria')] },
  { q: 'Which of these have you had this week?', answers: [
    h('None of them.', 'healthy'), h('All of them.', 'hypochondria'),
    h('Itching in places I cannot reach.', 'fleas'), h('A strong urge to howl at the moon.', 'mutation')] },
  { q: 'How do you feel about the CDC?', answers: [
    h('Grateful.', 'healthy'), h('Very grateful. Unusually grateful.', 'optimism'),
    h('I would like a second opinion.', 'hypochondria'), h('It glows a little when I think about it.', 'glow')] },
];

/** answers: one answer index per question. Returns { condition, severity } (severity null for SUSPICIOUSLY HEALTHY). */
export function diagnosisFromAnswers(answers) {
  if (!Array.isArray(answers) || answers.length !== HEALTH_QUESTIONS.length) throw new Error('ANSWER EVERY QUESTION.');
  const count = Object.fromEntries(CONDITIONS.map((c) => [c.id, 0]));
  answers.forEach((pick, i) => {
    const ans = HEALTH_QUESTIONS[i].answers[pick];
    if (!ans) throw new Error('ANSWER EVERY QUESTION.');
    count[ans.condition] += 1;
  });
  let best = CONDITIONS[0].id;
  for (const c of CONDITIONS) if (count[c.id] > count[best]) best = c.id;
  const severity = best === 'healthy' ? null : SEVERITY.find(([min]) => count[best] >= min)[1];
  return { condition: best, severity };
}

/** A stored diagnosis, checked; with its text. null if unusable. */
export function diagnosisView(raw) {
  const c = CONDITIONS.find((x) => x.id === raw?.condition);
  if (!c) return null;
  const severity = c.id === 'healthy' ? null : SEVERITY.some(([, s]) => s === raw.severity) ? raw.severity : 'MILD';
  return { ...c, severity, title: severity ? `${severity} ${c.name}` : c.name };
}
