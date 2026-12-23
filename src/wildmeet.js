// Animals you come across by yourself (src/smallwild.js) can be tapped. Watching, a photo or leaving them alone is always fine.
// The things nobody should do are there too, and they cost what they would really cost: a snake that has to defend itself bites, a squirrel nips.
// S: the hike, X: { ask, done, note, dare, hurt(kind), shoot(), snapshot(title), passTime(h), hard(), gone() }
const VENOM = { rattler: 'rattlesnake' }, PLAIN = { garter: 'garter snake', gopher: 'gopher snake', king: 'kingsnake', mtnking: 'mountain kingsnake' };
export function meetWild(kind, K, S, X) {
  const name = VENOM[kind] || PLAIN[kind] || K.n.toLowerCase(), real = X.hard(), end = (msg, entry) => { X.gone(); if (entry) X.note(entry); X.done(msg); }, tire = (n) => { if (real) S.energy = Math.max(0, S.energy - n); };
  const safe = [['👀 Watch from here', () => { X.passTime(0.1); S.energy = Math.min(100, S.energy + 2); end(['You keep still and watch', 'it goes about its day, and so do you'], `Stopped to watch a ${name}.`); }], ...(X.shoot() ? [['📷 Take a photo from here', () => { X.snapshot(K.n); end(['Got it', 'and it never minded you']); }]] : [])];
  const leave = ['🚶 Leave it alone', () => X.done(['You walk on', 'both of you are happier'])];
  const bite = (p, entry, msg, lucky) => { X.dare(); if (Math.random() < p) { end(msg, entry); return X.hurt('snake'); } end(lucky, `Got away with something very stupid involving a ${name}.`); };
  let html, bad;
  if (VENOM[kind]) {
    html = `<p>${'It has seen you and it is buzzing. That is a polite request for more room.'} It is venomous, and it has no wish to bite anything as big as you.</p>`;
    bad = [['🤲 Pick it up', () => bite(0.92, `Picked up a ${name}. It explained why not.`, ['It strikes before you have a grip', 'your hand is on fire'], ['A dry strike at thin air', 'you got away with it. This time'])],
      ['👆 Touch the rattle', () => bite(0.75, `Touched the rattle of a ${name}. The other end objected.`, ['It is quicker than you are', 'two small holes, and they burn'], ['It slides off under a rock', 'your heart is still going'])],
      ['🥾 Step right over it', () => bite(0.4, `Stepped over a ${name} and got it in the calf.`, ['Halfway over, it strikes', 'straight through the sock'], ['You make it over', 'your knees shake for a mile'])]];
  } else if (K.g === 'snake') {
    html = kind === 'gopher' ? '<p>It flattens its head, hisses and shakes its tail in the dry grass. It is a very good impression of a rattlesnake, and nothing more.</p>' : '<p>Harmless, and a good deal more frightened of you than you are of it.</p>';
    bad = [['🤲 Pick it up', () => { X.dare(); tire(3); if (real) S.blisters = Math.min(100, S.blisters + 2); end(['It nips your thumb and empties itself on your shirt', 'no harm done, but you will smell of snake for a week'], `Picked up a ${name}. It bit me, then it did something worse.`); }]];
  } else if (/toad|chorus/.test(kind)) {
    html = '<p>It sits there like a small wet stone with opinions.</p>';
    bad = [['🤲 Pick it up', () => { X.dare(); end(['It pees in your hand', 'fair enough. Wash before you eat'], `Picked up a ${name}. It peed on me.`); }], ['👅 Lick it', () => { X.dare(); if (real) { S.sick = Math.max(S.sick || 0, 25); tire(8); } end(['Your tongue goes numb, then your stomach turns', real ? 'you will feel sick for miles' : 'why would you do that'], `Licked a ${name}. I have no explanation.`); }]];
  } else if (kind === 'tortoise') {
    html = '<p>A desert tortoise, chewing a flower. It may be sixty years old. They are protected, and rarer every year: look all you like, and keep your hands off.</p>';
    bad = [['🤲 Pick it up', () => { X.dare(); end(['It empties its bladder: that was its water for the year', 'you put it down in the shade and feel terrible, as you should'], 'Picked up a desert tortoise. Never again. That was its water for the whole year.'); }], ['🚧 Stand guard while it crosses', () => { X.passTime(0.4); S.energy = Math.min(100, S.energy + 4); end(['It takes twenty minutes to cross the trail', 'nobody has ever been so well escorted'], 'Stood guard for a desert tortoise crossing the trail. Twenty minutes well spent.'); }]];
  } else if (kind === 'marmot') {
    html = '<p>A marmot, flat on a warm rock like a dropped hat. It is looking at your trekking poles, which taste of salt.</p>';
    bad = [['🥾 Leave your pack and go look at the view', () => { X.dare(); if (real) { S.food = Math.max(0, S.food - 0.5); } end(['You come back to a chewed strap and an empty snack pocket', 'it is back on its rock, looking innocent'], 'A marmot ate my pack strap and half a pound of trail mix.'); }], ['🤚 Try to pet it', () => { X.dare(); tire(4); end(['It whistles in your face and bites the glove', 'message received'], 'Tried to pet a marmot.'); }]];
  } else if (kind === 'pika') {
    html = '<p>A pika, all ears, with a mouthful of flowers for its haystack. It says “eep” and expects you to do something about it.</p>'; bad = [['🗣️ Say “eep” back', () => { X.passTime(0.05); end(['It stares at you, deeply offended', 'then goes back to its hay'], 'Had a short conversation with a pika. I think I lost.'); }]];
  } else if (kind === 'grouse') {
    html = '<p>It stands perfectly still in the open, completely sure it is invisible.</p>'; bad = [['🚶 Walk closer', () => { X.dare(); end(['It explodes from under your feet', 'your heart rate will be back to normal by Tuesday'], 'Was attacked by a grouse. It says it was the other way round.'); }]];
  } else if (/squirrel|mantled|chipmunk/.test(kind)) {
    html = '<p>It scolds you from arm’s length, one eye on your food bag.</p>';
    bad = [['🥜 Feed it out of your hand', () => { X.dare(); if (real) S.food = Math.max(0, S.food - 0.4); if (Math.random() < 0.55) { tire(6); if (real) S.blisters = Math.min(100, S.blisters + 4); end(['It takes the peanut and some of your finger', 'clean it well'], 'Fed a squirrel by hand. It bit me.'); } else end(['It takes the peanut, then goes back for the bag', 'now it will never leave you alone'], 'Fed a squirrel. It robbed me.'); }],
      ['🤚 Try to pet it', () => { X.dare(); tire(4); end(['Teeth, claws, gone', 'four neat scratches to remember it by'], 'Tried to pet a squirrel.'); }]];
  } else if (/rabbit|hare|jack/.test(kind)) {
    html = '<p>It has frozen, sure that if it does not move you cannot see it.</p>';
    bad = [['🏃 Chase it', () => { X.dare(); tire(7); end(['It is gone in two hops', 'you are not'], `Chased a ${name}. Lost.`); }]];
  } else {
    html = kind === 'horned' ? '<p>Flat, round, covered in spikes, and convinced it is a rock. A horned lizard: it eats nothing but ants.</p>' : '<p>It does three push-ups at you from a warm rock.</p>';
    bad = kind === 'horned' ? [['🤲 Pick it up', () => { X.dare(); end(['It squirts blood at you out of its eyes', 'yes, really. That is a thing they do'], 'Picked up a horned lizard. It shot blood at me from its eyes. I respect that.'); }]] : [['🤏 Catch it by the tail', () => { X.dare(); end(['You are holding a tail. Only a tail', 'it will grow another. You should feel bad'], `Grabbed a ${name} by the tail and kept the tail.`); }]];
  }
  X.ask(`${K.e} ${K.n}`, html, [...safe, leave, ...bad]);
}
