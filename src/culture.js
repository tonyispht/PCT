// Trail names, the hikers you keep meeting, camp registers, trail magic and trouble spots. The words are in src/trail/folk.js; everyone there is invented.
const hash = (a, b = 0) => { let h = Math.imul((a * 977) ^ 0x5bd1e995, 2654435761) ^ Math.imul(b * 31 + 7, 40503); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export { hash };

import { NAMES, HIKERS, NOTES, AUTHORS, HYPNO, RATE, where, bearCountry } from './trail/folk.js';
export { NAMES, HIKERS, bearCountry };
export function hikerLine(h, ctx) {
  const n = ctx.met || 0, extra = [];
  if (ctx.rain > 0.3) extra.push('Everything I own is damp. Including my opinions.');
  if (ctx.blisters > 45) extra.push('You\'re limping. Tape that foot before it gets worse.');
  if (ctx.water < 0.6) extra.push('You\'re nearly dry. Fill up at the next source.');
  if (ctx.season === 'Autumn colour') extra.push('Have you seen these colours? I keep walking into trees.');
  if (ctx.done > 1000 && n > 1) extra.push(`Over a thousand miles, ${ctx.you}. Can you believe our legs?`);
  if (!n) return `Hey! I'm ${h.name}, ${h.about}. ` + (ctx.you === 'friend' ? 'No trail name yet? One will find you.' : `What's your trail name? ${ctx.you}? I like it.`);
  if (extra.length && hash(Math.round(ctx.done * 3), 5) < 0.6) return extra[Math.floor(hash(Math.round(ctx.done), 9) * extra.length)];
  return `${ctx.you}! ` + h.lines[(n - 1) % h.lines.length];
}

// the game developer signs every register with a spiral
export function logbook(mile) {
  const k = Math.round(mile * 10), out = [];
  for (let i = 0; i < 3; i++) out.push({ n: AUTHORS[Math.floor(hash(k, i + 1) * AUTHORS.length)], t: NOTES[Math.floor(hash(k, i + 11) * NOTES.length)] });
  if (hash(k, 40) < 0.4) { const h = HIKERS[Math.floor(hash(k, 41) * HIKERS.length)]; out.push({ n: h.name, t: h.lines[Math.floor(hash(k, 42) * h.lines.length)] }); }
  const res = out.filter((e, i) => out.findIndex((o) => o.t === e.t) === i);
  res.push({ n: 'Hypno 🌀', t: HYPNO[Math.floor(hash(k, 50) * HYPNO.length)] });
  return res;
}

// encounters are tied to places, so each stretch of trail holds the same surprises on every visit
export function encounters(total) {
  const out = [];
  Object.entries(RATE).forEach(([kind, [every, chance]], ki) => {
    for (let i = 0; i * every < total; i++) {
      if (hash(i, ki * 101 + 3) > chance) continue;
      const m = +(i * every + every * (0.15 + 0.7 * hash(i, ki * 101 + 4))).toFixed(2);
      if (m < 1 || m > total - 1) continue;
      if (!where(kind, m, hash(i, 77 + ki))) continue;
      out.push({ kind, m, id: `${kind}${i}`, pick: hash(i, ki * 101 + 9) });
    }
  });
  return out.sort((a, b) => a.m - b.m);
}
