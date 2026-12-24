// Who lives beside the Pacific Crest Trail. Weights, not chances: the bigger the number, the more often you meet one.
// c: { mi, bio (habitat), month 0-11.99, hour, night, rain, temp, open 0..1, high 0..1, snow }
const dry = (b) => /creosote|mojave|chihua|sagescrub|saltbush|playa/.test(b), brush = (b) => /chap|sagebrush|mtnshrub|pj|grass|oak/.test(b), wet = (b) => /rainforest|sprucefir|mtnhem|parkland/.test(b), talus = (b) => /rock|tundra|parkland|lava/.test(b), woods = (b) => /con|fir|lodge|hem|forest|oak|ponderosa|aspen|eastcasc|limber/.test(b);
// herds well off the trail (src/wildlife.js): [kind, smallest group, largest, how far off, weight(c)]
export const HERDS = [
  ['deer', 1, 3, 1, (c) => (dry(c.bio) ? 0.15 : 1)],
  ['bighorn', 3, 6, 1.5, (c) => ((c.mi > 178 && c.mi < 226) || (c.mi > 770 && c.mi < 830) ? 0.5 : c.mi > 370 && c.mi < 384 ? 0.7 : 0)],
  ['elk', 3, 7, 1.5, (c) => ((c.mi > 1640 && c.mi < 1715) || (c.mi > 1790 && c.mi < 1900) || (c.mi > 2155 && c.mi < 2420) ? 0.6 : 0)],
  ['goat', 2, 5, 1.4, (c) => ((c.mi > 2270 && c.mi < 2292) || (c.mi > 2404 && c.mi < 2466) || (c.mi > 2505 && c.mi < 2652) ? 1.1 : 0)],
  ['turkey', 3, 6, 1, (c) => (/oak|grass/.test(c.bio) && c.mi < 1700 ? 0.7 : 0)],
  ['coyote', 1, 2, 1.3, (c) => (dry(c.bio) || brush(c.bio) ? 0.45 : 0.1)],
  ['cow', 3, 7, 1.2, (c) => (/grass|oak|sagebrush/.test(c.bio) && (c.mi < 180 || (c.mi > 560 && c.mi < 700) || (c.mi > 1370 && c.mi < 1480)) ? 0.7 : 0)],
  ['bear', 1, 1, 1.7, (c) => ((c.mi > 760 && c.mi < 1110) || c.mi > 1300 ? 0.16 : 0)],
  ['lion', 1, 1, 1.9, (c) => (c.mi < 1800 ? 0.02 + 0.03 * c.dusk : 0.02)]
];
// the small ones right by the path (src/smallwild.js). day, low (sun low), warm, dryAir, out (the season they are about), north: see there
export const SMALL = (c, { day, low, warm, dryAir, out }) => {
  const b = c.bio, D = dry(b), T = talus(b), w = {}, sunny = out * warm * dryAir * day, awake = c.month > 3.6 && c.month < 9.4 ? 1 : 0, cold = Math.max(0, Math.min(1, (c.temp - 12) / 16));
  w.squirrel = day * dryAir * cold * (/oak|ponderosa|mixedcon/.test(b) ? 0.9 : 0); w.redsquirrel = day * dryAir * cold * (woods(b) && !/oak/.test(b) && c.mi > 700 ? 1.1 : 0);
  w.mantled = day * dryAir * awake * (woods(b) || T ? (c.mi > 170 ? 1.0 : 0) : 0); w.chipmunk = day * dryAir * awake * (woods(b) ? 1.0 : T ? 0.5 : 0);
  w.marmot = day * dryAir * awake * (c.mi > 740 && (T || /meadow|sierralodge/.test(b)) ? 1.5 : 0); w.pika = day * awake * (T && c.mi > 740 ? 1.2 : 0);
  w.rabbit = Math.max(low, 0.12 * day) * (brush(b) || D ? 0.7 : 0.15); w.jack = Math.max(low, 0.2 * day) * (D || /sagebrush|grass|pj/.test(b) ? 0.9 : 0); w.hare = Math.max(low, 0.1) * (c.mi > 1700 && wet(b) ? 0.8 : 0);
  w.grouse = day * (c.mi > 760 && woods(b) ? 0.35 : 0);
  w.rattler = sunny * (c.mi < 702 ? 0.32 : (c.mi > 1370 && c.mi < 1690) || (c.mi > 1725 && c.mi < 1740) || (c.mi > 2146 && c.mi < 2165) ? 0.22 : 0); w.gopher = sunny * (c.mi < 1700 && !wet(b) ? 0.3 : 0); w.king = sunny * (c.mi < 700 ? 0.16 : 0); w.mtnking = sunny * (c.mi > 160 && c.mi < 1690 && /con|oak|ponderosa/.test(b) ? 0.12 : 0); w.garter = sunny * (/meadow|riparian|wet|forest|hem/.test(b) || c.mi > 1400 ? 0.4 : 0.05);
  w.fencelizard = sunny * (c.high < 0.5 && c.mi < 1760 ? 1.0 : 0); w.sideblotch = sunny * (D || (c.mi < 700 && brush(b)) ? 1.2 : 0); w.horned = sunny * (c.mi < 702 && !woods(b) ? 0.55 : 0); w.skink = sunny * (c.mi > 100 && c.mi < 1750 && woods(b) ? 0.25 : 0);
  w.tortoise = sunny * (D && ((c.mi > 210 && c.mi < 226) || (c.mi > 512 && c.mi < 640)) ? 0.5 : 0) * (c.month > 2.4 && c.month < 5.4 ? 1 : 0.35);
  return w;
};
export const FROGS = ['chorus', 'toad'];
export const MARMOT = (mi) => (mi > 2270 ? 'hoary' : '');
// birds of prey, ravens and owls (src/raptors.js): circling overhead, and sitting on a branch by the path. c as above
export const BIRDS_SKY = (c) => { const fair = (1 - Math.min(1, c.rain * 2)) * (1 - c.night), summer = c.month > 2 && c.month < 9.5 ? 1 : 0.1, D = dry(c.bio) || brush(c.bio), north = c.mi > 1690 ? 1 : 0; return { redtail: fair * (D ? 0.65 : 0.45), vulture: fair * 0.5 * summer * (1 - 0.6 * north), golden: fair * (D || c.high ? 0.22 : 0.08), eagle: fair * (north ? 0.22 : c.mi > 1370 ? 0.15 : 0.04), raven: fair * (0.35 + 0.25 * c.high), peregrine: fair * 0.08 }; };
export const BIRDS_TREE = (c) => { const day = 1 - c.night; return { greathorn: c.night * 0.7, barred: c.night * (c.mi > 1700 && woods(c.bio) ? 0.5 : 0), barnowl: c.night * (c.mi < 1690 && !c.high && (dry(c.bio) || brush(c.bio)) ? 0.2 : 0), raven: day * 0.4, redtail: day * (c.high ? 0.04 : 0.15) }; };
export const BIRD_FACT = { barred: 'an eastern owl that spread across Canada and down the Cascades' };
