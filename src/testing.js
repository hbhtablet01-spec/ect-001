// TESTING page: two questionnaires a contractor takes on the terminal.
// - G.O.A.T. (aptitude test) -> a S.P.E.C.I.A.L. score, 1 to 10 in each of 7 stats.
// - CDC HEALTH SCREENING -> a made-up, joking "diagnosis".
// All questions and results here are written for this terminal (not copied from any game).
// Each test draws a few questions at random from a larger bank and shuffles the answers,
// so no two sittings are alike (see drawTest). Every G.O.A.T. answer is worth the same
// (+2 to one stat, +1 to another), so any draw gives the same 30 points to share out.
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
  { q: 'A locked door blocks your way. You:', answers: [
    a('Kick it until it is no longer a door.', 'S', 'E'),
    a('Notice the key taped above the frame.', 'P', 'L'),
    a('Pick the lock with a bent pin.', 'A', 'I'),
    a('Talk someone on the other side into opening it.', 'C', 'L')] },
  { q: 'Your squad leader asks for a volunteer. You:', answers: [
    a('Step forward before they finish the sentence.', 'E', 'S'),
    a('Step back so smoothly that nobody notices.', 'A', 'C'),
    a('Ask what the volunteer gets paid.', 'C', 'I'),
    a('Flip a bottle cap to decide.', 'L', 'A')] },
  { q: 'A mole rat steals your lunch. You:', answers: [
    a('Wrestle it for the sandwich.', 'S', 'A'),
    a('Track it back to its burrow.', 'P', 'E'),
    a('Write a detailed report on mole rat behavior.', 'I', 'P'),
    a('Shrug. Lunch was bad anyway.', 'L', 'E')] },
  { q: 'You have to cross a rickety rope bridge. You:', answers: [
    a('Run across before it notices.', 'A', 'L'),
    a('Test every plank first.', 'P', 'I'),
    a('Hold the ropes together while the others cross.', 'S', 'E'),
    a('Talk someone else into going first.', 'C', 'P')] },
  { q: 'Your boots fall apart in the middle of a patrol. You:', answers: [
    a('Keep marching barefoot.', 'E', 'S'),
    a('Repair them with wire and stubbornness.', 'I', 'E'),
    a('Trade a stranger for their boots on the spot.', 'C', 'A'),
    a('Find a better pair in the very next ruin.', 'L', 'P')] },
  { q: 'Everyone around the campfire tells a story. Yours is about:', answers: [
    a('The time you lifted a car off a friend.', 'S', 'C'),
    a('The time you outran a giant radroach.', 'A', 'E'),
    a('A mystery you solved from one muddy footprint.', 'P', 'I'),
    a('The time you found a box of caps in a mailbox.', 'L', 'C')] },
  { q: 'You are handed a terminal asking for a password. You:', answers: [
    a('Type "PASSWORD". It works.', 'L', 'I'),
    a('Read the note stuck to the side of the screen.', 'P', 'L'),
    a('Hack it the proper way.', 'I', 'A'),
    a('Hit the side of the terminal.', 'S', 'E')] },
  { q: 'A trader offers you a "genuine pre-war" watch. You:', answers: [
    a('Notice that the hands are painted on.', 'P', 'C'),
    a('Haggle until he gives you two.', 'C', 'L'),
    a('Wear it anyway. Nobody needs to know.', 'L', 'E'),
    a('Take it apart to see how it works.', 'I', 'A')] },
  { q: 'Your water purifier starts making a strange noise. You:', answers: [
    a('Fix it with the manual and a wrench.', 'I', 'S'),
    a('Listen closely and find the loose part.', 'P', 'I'),
    a('Drink faster, before it breaks.', 'E', 'L'),
    a('Kick it once, firmly.', 'S', 'L')] },
  { q: 'A sandstorm hides your camp. You find it again by:', answers: [
    a('Following your own footprints back.', 'P', 'E'),
    a('Walking in a straight line until you walk into it.', 'E', 'S'),
    a('Climbing a rock to look around.', 'A', 'P'),
    a('Sitting down and waiting to be found.', 'L', 'C')] },
  { q: 'The officers announce a push-up contest. You:', answers: [
    a('Win it.', 'S', 'E'),
    a('Win the betting pool on it.', 'L', 'C'),
    a("Count everyone's push-ups and catch two cheaters.", 'P', 'I'),
    a('Sell water to the contestants.', 'C', 'I')] },
  { q: 'You discover a jukebox that still works. You:', answers: [
    a('Carry it back to camp on your back.', 'S', 'E'),
    a('Fix the one record that skips.', 'I', 'P'),
    a('Start a dance and charge admission.', 'C', 'A'),
    a('Put in one cap and win a jackpot it does not have.', 'L', 'A')] },
  { q: 'A stranger at the gate says they are an old friend of yours. You:', answers: [
    a('Notice they are wearing your old jacket.', 'P', 'I'),
    a('Welcome them in. The more the merrier.', 'C', 'L'),
    a('Ask a question only a real friend could answer.', 'I', 'C'),
    a('Block the gate until they leave.', 'S', 'E')] },
  { q: 'You have one bullet left. You use it:', answers: [
    a('On one perfectly aimed shot.', 'A', 'P'),
    a('As a trade good. Bullets are money.', 'C', 'I'),
    a('Not at all. You keep it for luck.', 'L', 'E'),
    a('To hammer in a nail.', 'S', 'L')] },
  { q: 'You are lost in an old subway tunnel. You:', answers: [
    a('Count the turns and work out a map.', 'I', 'P'),
    a('Follow the draft of fresh air.', 'P', 'E'),
    a('Keep walking until something changes.', 'E', 'S'),
    a('Take a random turn. It works out.', 'L', 'A')] },
  { q: 'Someone challenges you to arm wrestling for caps. You:', answers: [
    a('Accept, and win.', 'S', 'C'),
    a('Notice they are cheating with their elbow.', 'P', 'S'),
    a('Raise the bet and let them win the first round.', 'C', 'L'),
    a('Agree, but only if you pick the table.', 'I', 'A')] },
  { q: 'Your radio picks up a strange signal. You:', answers: [
    a('Decode it.', 'I', 'P'),
    a('Follow it to where it comes from.', 'E', 'A'),
    a('Hum along. It is catchy.', 'L', 'C'),
    a('Report it to the CDC, with full details.', 'C', 'I')] },
  { q: 'A crate falls off a truck right in front of you. You:', answers: [
    a('Catch it before it hits the ground.', 'A', 'S'),
    a('Read the label first.', 'P', 'I'),
    a('Carry it back to the driver and ask for a reward.', 'S', 'C'),
    a('Decide it was clearly meant for you.', 'L', 'C')] },
  { q: 'Your patrol must hold position all night in the cold. You:', answers: [
    a('Stay awake and alert until dawn.', 'E', 'P'),
    a('Build a windbreak out of scrap.', 'I', 'S'),
    a('Tell stories to keep everyone cheerful.', 'C', 'E'),
    a('Find the only warm spot on the field.', 'L', 'P')] },
  { q: 'The CDC needs someone to carry supplies up a hill. You:', answers: [
    a('Carry it all in one trip.', 'S', 'E'),
    a('Build a pulley.', 'I', 'A'),
    a('Organize a relay of volunteers.', 'C', 'I'),
    a('Find a shortcut nobody knew about.', 'P', 'L')] },
  { q: 'A wild dog follows you home. You:', answers: [
    a('Train it to fetch bottle caps.', 'I', 'L'),
    a('Share your rations with it for a week.', 'E', 'C'),
    a('Notice it is wearing a collar with a name tag.', 'P', 'I'),
    a('Race it, just to see who is faster.', 'A', 'E')] },
  { q: 'You find a book with half of its pages missing. You:', answers: [
    a('Read the half that is left and guess the ending.', 'I', 'L'),
    a('Use it to start a fire.', 'E', 'S'),
    a('Sell it as a "limited edition".', 'C', 'L'),
    a('Spot a hidden note tucked between the last pages.', 'P', 'I')] },
  { q: 'The officers want to know who broke the generator. You:', answers: [
    a('Explain exactly how it broke, and how to fix it.', 'I', 'C'),
    a('Point out the muddy footprints leading away from it.', 'P', 'A'),
    a('Slip out before the questions start.', 'A', 'L'),
    a('Lift it so they can look underneath.', 'S', 'E')] },
  { q: 'Your canteen, your map and your flashlight all break at once. You:', answers: [
    a('Laugh. The day cannot get any worse.', 'L', 'E'),
    a('Fix all three with one roll of tape.', 'I', 'A'),
    a('Keep going. You know the way.', 'E', 'P'),
    a("Borrow everyone else's.", 'C', 'L')] },
  { q: 'A bloatfly buzzes around your head during inspection. You:', answers: [
    a('Snatch it out of the air.', 'A', 'P'),
    a('Stand perfectly still and ignore it.', 'E', 'C'),
    a('Wait. It lands on the officer instead.', 'L', 'C'),
    a('Work out its flight path.', 'I', 'P')] },
  { q: 'You find a pre-war vending machine. You:', answers: [
    a('Shake it until something falls out.', 'S', 'L'),
    a('Pick the coin lock.', 'A', 'I'),
    a('Find the one button that still works.', 'P', 'L'),
    a('Talk a trader into paying for what is inside.', 'C', 'A')] },
  { q: 'Your squad needs a new name. You suggest:', answers: [
    a('Something short and loud, like "THE ANVILS".', 'S', 'C'),
    a('Something clever with three meanings.', 'I', 'C'),
    a('Whatever was painted on the first wall you saw.', 'P', 'L'),
    a('"THE LUCKY SEVENS".', 'L', 'A')] },
  { q: 'A storm floods your tent. You:', answers: [
    a('Bail it out with a helmet all night.', 'E', 'S'),
    a('Dig a trench to lead the water away.', 'I', 'S'),
    a("Move into someone else's tent.", 'C', 'L'),
    a('Somehow wake up dry anyway.', 'L', 'E')] },
  { q: 'A CDC officer drops a stack of forms. You:', answers: [
    a('Catch half of them before they land.', 'A', 'P'),
    a('Pick them all up and put them back in order.', 'I', 'P'),
    a('Help, and make a lasting impression while you do.', 'C', 'I'),
    a('Carry the whole stack to the office for them.', 'S', 'E')] },
  { q: 'The CDC wants a new motto. You suggest:', answers: [
    a('"STRONGER TOGETHER. MOSTLY STRONGER."', 'S', 'C'),
    a('"WE SAW IT FIRST."', 'P', 'I'),
    a('"STILL STANDING."', 'E', 'L'),
    a('"IT WILL PROBABLY BE FINE."', 'L', 'C')] },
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

// How many questions one sitting asks.
export const GOAT_LENGTH = 10;
export const HEALTH_LENGTH = 8;

/** picks: the answer chosen for each question asked. Returns { S, P, E, C, I, A, L }, each 1 to 10. */
export function specialFromPicks(picks) {
  if (!Array.isArray(picks) || picks.length !== GOAT_LENGTH || picks.some((p) => !p?.add)) throw new Error('ANSWER EVERY QUESTION.');
  const out = Object.fromEntries(KEYS.map((k) => [k, BASE]));
  for (const p of picks) for (const [k, v] of Object.entries(p.add)) out[k] += v;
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
export const SEVERITIES = ['MILD', 'MODERATE', 'SEVERE'];
const COUNT0 = Object.fromEntries(CONDITIONS.map((c) => [c.id, 0]));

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
  { q: 'How do you usually wake up in the morning?', answers: [
    h('Rested.', 'healthy'), h('Glowing slightly.', 'glow'),
    h('Scratching.', 'fleas'), h('Certain that today is the day everything gets better.', 'optimism')] },
  { q: 'When you drink water, it tastes like:', answers: [
    h('Water.', 'healthy'), h('Batteries.', 'glow'),
    h('I do not drink it. I soak it up through my skin.', 'mutation'), h('Poison, probably. Everything is probably poison.', 'hypochondria')] },
  { q: 'Your favorite meal is:', answers: [
    h('Fresh vegetables.', 'healthy'), h('Anything from a can with no label.', 'snack'),
    h('Whatever is still moving.', 'mutation'), h('Something that glows in the dark.', 'glow')] },
  { q: 'How many fingers do you have on each hand?', answers: [
    h('Five.', 'healthy'), h('Six, but the sixth one is shy.', 'mutation'),
    h('I am afraid to count.', 'hypochondria'), h('Enough. Plenty, really.', 'optimism')] },
  { q: 'When you scratch your head, you feel:', answers: [
    h('Hair.', 'healthy'), h('Something scratching back.', 'fleas'),
    h('A lump that was not there yesterday.', 'hypochondria'), h('Warmth. A lot of warmth.', 'glow')] },
  { q: 'How do you sleep at night?', answers: [
    h('Soundly.', 'healthy'), h('With a nightlight. I am the nightlight.', 'glow'),
    h('Itching.', 'fleas'), h('Smiling. Always smiling.', 'optimism')] },
  { q: 'Have you ever eaten something that went off before the war?', answers: [
    h('No.', 'healthy'), h('Yes, and it was delicious.', 'snack'),
    h('Yes, and it bit me back.', 'mutation'), h('Yes, and I have been worried ever since.', 'hypochondria')] },
  { q: 'How do animals react to you?', answers: [
    h('Normally.', 'healthy'), h('They follow me around. So do their fleas.', 'fleas'),
    h('They bow.', 'mutation'), h('They squint.', 'glow')] },
  { q: 'Your last medical check-up was:', answers: [
    h('Recent, and it went fine.', 'healthy'), h('This one. I think it is going great!', 'optimism'),
    h('This morning. I do my own, every hour.', 'hypochondria'), h('Cut short when the doctor ran out of the room.', 'mutation')] },
  { q: 'How would you describe your appetite?', answers: [
    h('Normal.', 'healthy'), h('I will eat anything that comes in a can.', 'snack'),
    h('Hungry for a brighter tomorrow.', 'optimism'), h('Strong. I ate the can too.', 'mutation')] },
  { q: 'When you sneeze, it is:', answers: [
    h('Just a sneeze.', 'healthy'), h('Sparkly.', 'glow'),
    h('Followed by something hopping off you.', 'fleas'), h('A sign of something serious. Probably several things.', 'hypochondria')] },
  { q: 'You notice a new bump on your arm. You:', answers: [
    h('Ignore it.', 'healthy'), h('Give it a name. It is a friend now.', 'optimism'),
    h('Write your will.', 'hypochondria'), h('Notice that it blinks.', 'mutation')] },
  { q: 'How often do you check canned food for dents?', answers: [
    h('Every time.', 'healthy'), h('Never. Dents add flavor.', 'snack'),
    h('I eat the can whole, so it does not matter.', 'mutation'), h('Only in the dark, so I can see the glow.', 'glow')] },
  { q: 'How would your friends describe your mood?', answers: [
    h('Steady.', 'healthy'), h('Alarmingly cheerful.', 'optimism'),
    h('Itchy.', 'fleas'), h('Worried, mostly about rashes.', 'hypochondria')] },
  { q: 'Do you have any allergies?', answers: [
    h('None.', 'healthy'), h('Baths.', 'fleas'),
    h('Everything, I suspect.', 'hypochondria'), h('Bad news. I simply do not accept it.', 'optimism')] },
  { q: 'What color is your tongue?', answers: [
    h('Pink.', 'healthy'), h('Green, but in a good way.', 'optimism'),
    h('It glows.', 'glow'), h('It depends on what was in the last can.', 'snack')] },
  { q: 'How do you feel after a long day of patrolling?', answers: [
    h('Tired.', 'healthy'), h('Wonderful! The wasteland is beautiful!', 'optimism'),
    h('Itchy all over.', 'fleas'), h('Stronger, and a little taller than this morning.', 'mutation')] },
  { q: 'Where do you keep your food?', answers: [
    h('In a clean container.', 'healthy'), h('In my pockets. For years.', 'snack'),
    h('In a lead box, to keep the glow in.', 'glow'), h('My fleas guard it.', 'fleas')] },
  { q: 'When you look at your shadow, it:', answers: [
    h('Looks like you.', 'healthy'), h('Has one more arm than you do.', 'mutation'),
    h('Is missing. You are too bright to have one.', 'glow'), h('Seems proud of you.', 'optimism')] },
  { q: 'How do you treat a small cut?', answers: [
    h('Clean it and bandage it.', 'healthy'), h('Rub some pre-war snack cake on it.', 'snack'),
    h('It closes by itself and grows a small tooth.', 'mutation'), h('With every medicine in camp, just in case.', 'hypochondria')] },
  { q: 'What do you dream about?', answers: [
    h('Nothing much.', 'healthy'), h('Cans. Rows and rows of cans.', 'snack'),
    h('Scratching.', 'fleas'), h('A sunrise, every night. It is beautiful.', 'optimism')] },
  { q: 'How do you feel about hats?', answers: [
    h('Hats are fine.', 'healthy'), h('I cannot take mine off. Something lives in it.', 'fleas'),
    h('I wear three, for protection.', 'hypochondria'), h('They light up when I put them on.', 'glow')] },
  { q: 'What is your biggest health worry?', answers: [
    h('I do not have one.', 'healthy'), h('All of them.', 'hypochondria'),
    h('Running out of canned peaches.', 'snack'), h('The extra knee.', 'mutation')] },
  { q: 'If the CDC gave you medicine, you would:', answers: [
    h('Take it as directed.', 'healthy'), h('Wash it down with something from a very old can.', 'snack'),
    h('Take all of it at once, to be safe.', 'hypochondria'), h('Thank them warmly and feel better straight away.', 'optimism')] },
];

/** picks: the answer chosen for each question asked. Returns { condition, severity } (severity null for SUSPICIOUSLY HEALTHY). */
export function diagnosisFromPicks(picks) {
  if (!Array.isArray(picks) || picks.length !== HEALTH_LENGTH || picks.some((p) => !(p?.condition in COUNT0))) throw new Error('ANSWER EVERY QUESTION.');
  const count = { ...COUNT0 };
  for (const p of picks) count[p.condition] += 1;
  let best = CONDITIONS[0].id;
  for (const c of CONDITIONS) if (count[c.id] > count[best]) best = c.id;
  const severity = best === 'healthy' ? null : SEVERITY.find(([min]) => count[best] >= min)[1];
  return { condition: best, severity };
}

/**
 * Results typed in from another terminal (INPUT RESULTS). special: { S..L } 1-10 each;
 * health: { condition, severity }. Throws if anything is missing.
 */
export function enteredResult(kind, fields) {
  if (kind === 'special') {
    const out = {};
    for (const k of KEYS) {
      const n = Number(fields?.[k]);
      if (!Number.isInteger(n) || n < 1 || n > 10) throw new Error('EVERY S.P.E.C.I.A.L. STAT MUST BE A WHOLE NUMBER FROM 1 TO 10.');
      out[k] = n;
    }
    return { ...out, entered: true };
  }
  if (kind === 'health') {
    const c = CONDITIONS.find((x) => x.id === fields?.condition);
    if (!c) throw new Error('PICK THE DIAGNOSIS.');
    if (c.id === 'healthy') return { condition: c.id, severity: null, entered: true };
    if (!SEVERITIES.includes(fields?.severity)) throw new Error('PICK THE SEVERITY.');
    return { condition: c.id, severity: fields.severity, entered: true };
  }
  throw new Error('UNKNOWN TEST');
}

/** A stored diagnosis, checked; with its text. null if unusable. */
export function diagnosisView(raw) {
  const c = CONDITIONS.find((x) => x.id === raw?.condition);
  if (!c) return null;
  const severity = c.id === 'healthy' ? null : SEVERITY.some(([, s]) => s === raw.severity) ? raw.severity : 'MILD';
  return { ...c, severity, title: severity ? `${severity} ${c.name}` : c.name };
}

// ---------------- drawing a sitting ----------------
// A fair draw: in the G.O.A.T. every stat is offered as the +2 answer in at least
// GOAT_REACH questions, so every stat can still reach 10 (4 + 3 x 2). In the health
// screening every condition is offered in at least HEALTH_REACH questions.
export const GOAT_REACH = 3;
export const HEALTH_REACH = 3;
const shuffled = (list, rand) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};
const plus2 = (ans) => Object.keys(ans.add).find((k) => ans.add[k] === 2);
function fair(kind, questions) {
  const offered = {};
  for (const q of questions) {
    const seen = new Set(q.answers.map((ans) => (kind === 'special' ? plus2(ans) : ans.condition)));
    for (const k of seen) offered[k] = (offered[k] ?? 0) + 1;
  }
  if (kind === 'special') return KEYS.every((k) => (offered[k] ?? 0) >= GOAT_REACH);
  return CONDITIONS.filter((c) => c.id !== 'healthy').every((c) => (offered[c.id] ?? 0) >= HEALTH_REACH);
}

/** One sitting: questions picked at random from the bank, answers in a random order. rand: () => [0, 1). */
export function drawTest(kind, rand = Math.random) {
  const bank = kind === 'special' ? GOAT_QUESTIONS : kind === 'health' ? HEALTH_QUESTIONS : null;
  if (!bank) throw new Error('UNKNOWN TEST');
  const length = kind === 'special' ? GOAT_LENGTH : HEALTH_LENGTH;
  let pick = shuffled(bank, rand).slice(0, length);
  for (let tries = 0; tries < 500 && !fair(kind, pick); tries += 1) pick = shuffled(bank, rand).slice(0, length);
  return pick.map((q) => ({ q: q.q, answers: shuffled(q.answers, rand) }));
}
