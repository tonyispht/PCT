// The people and animals you keep running into on this trail. The hikers and their register notes are invented.
export const NAMES = ['Switchback', 'Manzanita', 'Slowpoke', 'Lantern', 'Blister King', 'Kettle', 'Marmot', 'Sunny Side', 'Root Beer', 'Ridgeline', 'Sugar Pine', 'Two Sticks', 'Glissade', 'Night Owl', 'Gravy', 'Dusty', 'Cowboy Camp', 'Pumice', 'Six Liters', 'Umbrella'];
// four hikers you meet again and again (the ids are their looks in people/looks.js)
export const HIKERS = [
  { id: 'moss', name: 'Sagebrush', coat: 0x4f6b3a, pack: 0x6b4a2a, about: 'a retired geology teacher who stops for every rock',
    lines: ['That boulder is a hundred million years old. Show some respect, sit on it.', 'I taught for thirty-one years. Nobody warned me how much walking retirement had in it.', 'Slow is fine. The mountains are moving two inches a year and they get there.'] },
  { id: 'tinman', name: 'Decimal', coat: 0x3d5470, pack: 0x2f3236, about: 'an engineer who weighs everything, twice',
    lines: ['I cut the handle off my toothbrush. Saved eleven grams. No regrets.', 'Twenty-two dry miles, so four point eight liters. I made a spreadsheet. You want it?', 'Leave at five, nap from noon to four, walk till ten. The desert is just scheduling.'] },
  { id: 'juniper', name: 'Zephyr', coat: 0x7a4560, pack: 0x35596b, about: 'a fast hiker who sleeps in and passes everyone by noon',
    lines: ['I’ll see you at camp. Or I’ll see your tent in the morning.', 'Town has a taco truck. I can think of nothing else.', 'I cowboy camped again. A mouse slept in my hat. We are engaged now.'] },
  { id: 'biscuit', name: 'Skillet', coat: 0x8a5a2c, pack: 0x55422f, about: 'a cook who carries real garlic',
    lines: ['Tortilla, peanut butter, honey, crushed chips. You’re welcome.', 'Shut your canister properly. I have watched a bear roll one down a hill for an hour.', 'Trail magic at the next road, I heard. Or I dreamed it. It was hot.'] }
];
export const TALK = {      // what they say while they walk with you
  moss: ['Hold up. Garnet. Everyone hold up.', 'I used to grade papers at this hour. Look at us.'], tinman: ['We’re averaging 2.9. I’m not saying we should speed up. I’m just saying it.', 'Whose pack is squeaking? It’s yours. I’m not judging. It’s yours.'],
  juniper: ['Race you to the next switchback.', 'If the next town has pancakes I am moving there.'], biscuit: ['Dinner tonight is a surprise. It’s also ramen.', 'I’ve been carrying this garlic for you people since Campo.']
};
export const NOTES = ['Carried six liters. Needed four. Drank all six anyway.', 'Water source is running well. Bless it.', 'Left at 4 am to beat the heat. The heat also got up at 4 am.', 'Slept nine hours. Personal best.', 'If you find a green glove, it has a friend who misses it.', 'Cowboy camped. Counted eleven shooting stars, then stopped counting.',
  'The sun and I are no longer speaking.', 'Day hikers gave me strawberries. I may cry.', 'Knees have filed a formal complaint.', 'An owl talked all night. It had a lot to say.', 'Zero day tomorrow. Do not try to stop me.', 'A marmot ate my trekking pole straps. Watching him now. He is watching me.', 'Passed a man with a full-size umbrella and laughed. Two days later I bought an umbrella.', 'Feet: bad. Views: absurd. Net: good.', 'My pack is 11 lb and I have never been so insufferable.', 'Sixty switchbacks. I named them all after my exes.'];
export const AUTHORS = ['Poodle Dog', 'Old Boots', 'Hummingbird', 'Dr. Socks', 'Meander', 'Pickles', 'Snail Mail', 'Mirage', 'Sweet Tea', 'Mountain Goat', 'Cache Money', 'Half Dome'];
export const HYPNO = ['You are doing better than you think. Keep walking.', 'Look into the spiral... you feel an overwhelming urge to drink some water.', 'Whoever reads this: you have excellent socks.', 'Every mile is a free trance. Breathe out slowly.', 'Warning: this camp makes you sleep like a log. Side effects include pancakes.', 'Proud of you for being out here. Seriously.', 'When you read this, your pack gets 2 lb lighter. Results may vary.', 'The trail believes in you. So do I.', 'Coded half a game on a Steam Deck up here. Highly recommend.'];
// [every how many miles, chance]; where(kind, mile) says whether they live there
export const RATE = { hiker: [6.5, 0.75], magic: [31, 0.6], fork: [27, 0.5], bear: [33, 0.62], elk: [27, 0.6], goat: [19, 0.62] };
export const bearCountry = (m) => (m > 702 && m < 1110) || (m > 1290 && m < 1720) || (m > 1780 && m < 1860) || m > 2150;
export const where = (kind, m, luck) => (kind === 'bear' ? bearCountry(m) || luck < 0.18 : kind === 'elk' ? (m > 1640 && m < 1715) || (m > 1790 && m < 1900) || (m > 2155 && m < 2420) : kind === 'goat' ? (m > 2272 && m < 2290) || (m > 2404 && m < 2466) || (m > 2505 && m < 2652) : kind === 'fork' ? m > 40 : true);
export const SNAKES = [[3, 700], [1370, 1400], [1405, 1690], [1725, 1740], [2148, 2165]];       // rattlesnake country
export const BERRIES = [[1810, 2655, 'huckleberries', 725, 925], [1100, 1700, 'thimbleberries', 705, 830]];      // [from mile, to mile, kind, from month-day, to]
// round the fire (or the lamp): one-liners, and little conversations between A, B and C
export const CHAT = [
  '“Is that your first hundred miles? Don’t worry, your feet toughen up. Mostly.”', '“Anyone know if the next creek is running?”', '“I did thirty today. Never again. Okay, tomorrow again.”', '“Pass the peanut butter.”',
  '“There’s a cafe at the next road with pancakes. Real ones.”', '“A bear rolled somebody’s canister into the river back there. Wedge yours in the rocks.”', '“My trail name is Soggy. In the desert. Don’t ask.”', '“Look at that sky. This is why we do it.”',
  '“Hiker midnight is nine o’clock. Goodnight, everybody.”', '“How many liters are you carrying? …Okay, now I’m nervous.”', '“Tell me about your pack. Is it as light as it looks?”', '“Somebody did this whole trail in forty-five days. I can’t do my laundry in forty-five days.”'
];
export const FIRE_NAMES = ['Soggy', 'Two Socks', 'Pebbles', 'Sunrise', 'Ranger Rick', 'Mac & Cheese', 'Tumbleweed', 'Half Pint', 'Duct Tape', 'Moonpie', 'Sherpa', 'Mirage', 'Granola', 'Wrongway', 'Glissade', 'Six Liters'];
export const TALKS = [
  [['A', 'What are you cooking? That smells unreal.'], ['B', 'Ramen with a whole bag of tortilla chips crushed in. Don’t knock it.'], ['A', 'No judgment. I put peanut butter in my oatmeal and cry happy tears.'], ['B', 'Trade you a spoonful of chips for a spoonful of peanut butter?'], ['A', 'Deal.']],
  [['A', 'How far is the next water?'], ['B', 'Twenty-two miles. Unless the spring is running. Which it is. Or isn’t.'], ['A', 'That is not an answer.'], ['B', 'That is the most accurate thing anyone will tell you all week.']],
  [['A', 'You know B? Carried a stranger’s pack two miles when she rolled her ankle.'], ['B', 'Anyone would have.'], ['A', 'Nope. I walked right past her at first and felt terrible. You didn’t.'], ['B', 'Pay it forward, that’s the whole trail.']],
  [['A', 'Best trail meal you’ve had so far?'], ['B', 'A hiker box burrito of unknown age. Then a second one.'], ['A', 'Mine was a gas station burger at mile zero. I think about it daily.'], ['B', 'The bar is very low and I love it.']],
  [['A', 'I nearly stepped on a rattlesnake today.'], ['B', 'How close?'], ['A', 'Close enough to apologize to it. It was very polite about it.'], ['B', 'They never read the guidebook. They just live here.']],
  [['A', 'C is the reason I made it over that big climb today.'], ['B', 'The one with the endless jokes?'], ['A', 'Same one. Told me the worst puns for six miles. I forgot I was tired.'], ['B', 'Good people out here.']],
  [['A', 'My feet hurt less today. Is that a lie the trail tells?'], ['B', 'No, that’s real. Week two, your body gives up arguing.'], ['A', 'Then I’m getting a second dinner as a reward.']],
  [['A', 'A marmot chewed my trekking pole handles off while I was looking at a lake.'], ['B', 'Ha! They want the salt.'], ['A', 'It looked me right in the eye the whole time.'], ['B', 'Power move.']],
  [['A', 'Cowboy camping again tonight?'], ['B', 'Always. Why carry a ceiling?'], ['A', 'Because of what happened with the ants.'], ['B', 'We do not speak of the ants.']],
  [['A', 'Okay, hot take: the best part of the day is taking off your shoes.'], ['B', 'Second best. First is the first cold water after a dry stretch.'], ['A', 'I will not be taking questions.']],
  [['A', 'Do you ever think about how many people have slept on this exact flat spot?'], ['B', 'All the time. My back can feel every one of them.'], ['A', 'Goodnight.']],
  [['A', 'Trail magic at the road today. Ice-cold sodas!'], ['B', 'I got there as the cooler was empty. Heartbreak.'], ['A', 'Here, I saved you one. I’m not a monster.'], ['B', 'You’re my favorite hiker.']],
  [['A', 'I sent my ice axe home.'], ['B', 'I bought my ice axe today.'], ['A', '…One of us is going to be very wrong.'], ['B', 'That is what makes it hiking.']]
];
export const NIGHT = ['Coyotes sing on the far side of the valley, close and then far.', 'A great horned owl talks to another one until two in the morning.', 'A deer walks through camp licking everything that ever had sweat on it.', 'The Milky Way is so bright you can see your own hands.', 'Something small runs over your sleeping bag, stops, thinks about it, and runs on.', 'The wind drops at midnight, and the quiet wakes you up.', 'You get up at three and there are more stars than sky.'];

// what passing hikers say about the place you are in: [does it fit?, lines]. c is described in passerby.js
export const PASSERS = [
  [(c) => c.mi < 60 && c.dir > 0, ['“Just started? Me too! My pack is so heavy!”', '“Next stop, Canada!”', '“Only 2,600 miles to go. When you say it fast it’s nothing.”', '“I packed a hair dryer. I don’t know why. I mailed it home from Mount Laguna.”']],
  [(c) => c.mi > 77 && c.mi < 101, ['“The San Felipe Hills. Twenty-four miles and one tree.”', '“Barrel Spring is running! I drank so much of it.”']],
  [(c) => c.mi > 151 && c.mi < 192, ['“There’s a burger at the cafe. It’s not a burger, it’s a religious experience.”', '“Fuller Ridge had ice on it. I used my whole vocabulary.”']],
  [(c) => c.mi > 195 && c.mi < 220, ['“Down, down, down, and it gets hotter every step.”', '“The wind in this pass took my hat to Arizona.”']],
  [(c) => c.mi > 300 && c.mi < 318, ['“There are hot springs ahead. And also people with no clothes on. Just so you know.”']],
  [(c) => c.mi > 510 && c.mi < 560, ['“Do the aqueduct at night. Trust me.”', '“I walked on a river today. A river in a pipe. Los Angeles is drinking it.”', '“I have been walking beside this pipe for four hours. We’re friends now.”']],
  [(c) => c.mi > 630 && c.mi < 702 && c.dir > 0, ['“Kennedy Meadows is close! They clap when you walk in. I’m going to cry.”', '“You can smell the Sierra from here. Or that’s me.”']],
  [(c) => c.mi > 702 && c.mi < 1000, ['“My canister is full of tortillas and regret.”', '“A pass a day keeps the doctor away.”', '“I swam in three lakes today and I’m still not clean.”', '“A bear walked through camp last night like he was checking the parking.”', '“I’ve run out of words for ‘pretty’. I’ve been saying ‘dang’.”']],
  [(c) => c.mi > 1100 && c.mi < 1110, ['“Lake Aloha! I stayed for lunch and then for dinner.”']],
  [(c) => c.mi > 1300 && c.mi < 1345, ['“It’s been burned for years and it still smells like a campfire.”', '“We’re about halfway, you know. Halfway! I sat down on it.”']],
  [(c) => c.mi > 1376 && c.mi < 1410, ['“Thirty miles on the rim and no water. I walked it by moonlight.”', '“You can see Shasta from here. You’ll see it for two weeks.”']],
  [(c) => c.mi > 1500 && c.mi < 1693 && c.dir > 0, ['“Still California. I checked.”', '“Will California ever end? I’m starting to think it’s a circle.”']],
  [(c) => c.mi > 1693 && c.mi < 2150, ['“Oregon is flat, they said. I would like to speak to them.”', '“I did forty today. Oregon does things to people.”', '“Found huckleberries. My miles per hour went to zero.”', '“The mosquitoes carried off my friend. We wish them well.”']],
  [(c) => c.mi > 1810 && c.mi < 1840, ['“I got to the rim and said a bad word. Everybody does. It’s so blue.”']],
  [(c) => c.mi > 2085 && c.mi < 2101, ['“The breakfast at Timberline! They have a waffle machine. Run.”']],
  [(c) => c.mi > 2150 && c.mi < 2400, ['“Washington! Up all day, down all day, repeat till Canada.”', '“My tent hasn’t been dry since Trout Lake.”', '“Goat Rocks. Walk it on a clear day even if you have to wait for one.”']],
  [(c) => c.mi > 2400 && c.mi < 2656, ['“These mountains didn’t read the part about switchbacks being gentle.”', '“I saw a goat. It saw me. It was not impressed.”', '“The bakery in Stehekin. That’s all. That’s the message.”']],
  [(c) => c.mi > 2590 && c.dir > 0, ['“The larches are going gold. We’re nearly there.”', '“I don’t want it to end. My knees do.”']]
];
