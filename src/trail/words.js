// The words that belong to this trail: accidents with wildlife, privies, cat holes, and the speed records.
const REC_SUP = 45 + 20 / 24 + 11 / 1440, REC_UNS = 45 + 17 / 24 + 47 / 1440;
export const TX = {
  REC_SUP, REC_UNS,
  fkt: (d) => (d < REC_UNS ? 'That beats every time on record: Nick Fowler’s 45d 17h 47m, southbound and self-supported, and Aurélien Sanchez’s 45d 20h 11m with a crew, both from 2026.' : d < REC_SUP ? 'You beat the fastest crewed time of 45d 20h 11m (Aurélien Sanchez, 2026). The fastest of all is 45d 17h 47m, and Nick Fowler did it without a crew.' : 'The records, both from 2026: 45d 17h 47m self-supported (Nick Fowler) and 45d 20h 11m with a crew (Aurélien Sanchez).'),
  fktSetup: 'The fastest time for the whole trail is 45 days 17 hours 47 minutes, southbound and without a crew (Nick Fowler, August 2026). With a crew it is 45 days 20 hours 11 minutes (Aurélien Sanchez, July 2026). You carry a small vest pack, meet your crew at road crossings, and sleep in short naps. The clock runs on your moving time plus every stop.',
  wild: {
    bear: { head: '🐻 Swatted by a bear', days: [4, 7], bill: 640, log: 'Clawed by a black bear', intro: 'One paw, one second. The bear is gone before you hit the ground, and your arm and shoulder are open. Two hikers tie it up with a bandana, push the SOS button and wait with you for the helicopter.', why: 'Forty-one stitches, antibiotics, and the first of several rabies shots. The ranger who takes the report asks you to say the part about the petting again, slowly.' },
    snake: { head: '🐍 Bitten by a rattlesnake', days: [3, 6], bill: 900, log: 'Bitten by a rattlesnake', intro: 'It burns, then it swells, then your fingers will not close. You sit still, keep the bite low and push SOS. A search and rescue team flies you off the hillside.', why: 'Antivenom, a drip, and a night of nurses drawing pen lines round the swelling. The doctor says almost everyone who is bitten on the hand was trying to pick it up.' },
    goat: { head: '🐐 Butted by a mountain goat', days: [5, 8], bill: 760, log: 'Gored by a mountain goat', intro: 'It lowers its head and walks into you like a door closing. You go backwards over a rock. When you can breathe again it is licking the place where you were standing.', why: 'Three cracked ribs and a puncture in your thigh. Mountain goats want the salt in your sweat, says the nurse, and they do not ask nicely.' },
    elk: { head: '🦌 Hit by a bull elk', days: [5, 8], bill: 760, log: 'Run over by a bull elk', intro: 'Seven hundred pounds of elk comes at you sideways, antlers first. Then the sky, then the ground. Two bow hunters find you and carry you out.', why: 'Cracked ribs, a concussion and an antler-shaped bruise. It is the rut, the doctor says. He thought you were another elk.' }
  },
  privy: [
    'A spider the size of a quarter watches you from the corner. You watch it back.', 'Someone has written “BRING TP. TRUST ME.” on the wall. You trust them.',
    'It is a throne: a plastic box with a seat, no walls, and a view of three volcanoes. Best seat on the trail.', 'A sign says “Do not leave the lid open. Marmots.” You close the lid.',
    'A vault toilet. It has a door, a lock and actual paper. You consider staying.', 'A chipmunk runs out as you go in. Fair enough, it was here first.',
    'Graffiti on the wall: “Hike your own hike. Poop your own poop.” Wise words.', 'It smells exactly as bad as you feared, and the light through the vent is lovely.'
  ],
  tree: ['You find a nice wide pine. It does not judge.', 'Behind a boulder, well off the trail. Ahh.', 'A juniper gives you some privacy. Some.', 'A ground squirrel watches, unimpressed.', 'There is not one tree for two miles. You choose a direction and hope.'],
  finale: {
    north: 'Five wooden posts in a clearing cut through the forest. You put your hand on the tallest one and leave it there for a while. The book inside the monument is damp and full of names you know. Canada no longer lets hikers walk on across the line here, so tomorrow you turn round and walk thirty miles back to Harts Pass, against a stream of friends coming the other way. Every one of them will hug you.',
    south: 'Five wooden posts on a brown hill, and the steel fence, and Mexico. There is nobody here. You put your hand on the tallest post. A Border Patrol truck slows down, and the man at the wheel gives you a thumbs up.'
  },
  // what the last page says about things you did on the way
  badges: { whitney: 'You stood on top of Mount Whitney at sunrise.', jacinto: 'You climbed San Jacinto on the way.', crater: 'You sat on the rim of Crater Lake until you ran out of words.', thielsen: 'You touched the lightning rod of the Cascades.', fest: 'You went to PCT Days and won somebody else’s raffle prize.' }
};
