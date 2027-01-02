// Life on the trail that is not plain walking: the famous places you stop for, creek fords, heat, snow, mosquitoes and thin air, worn-out shoes, laundry and
// mail, a tramily, and small wild things. The places themselves are in src/trail/stops.js; trailui.js and main.js call in through the object makeMoments() returns.
import * as U from './supplies.js';
import * as Gear from './gear.js';
import { lineText } from './statelines.js';
import * as D from './data.js';
import { hiker } from './people/crowd.js';
import { groundH } from './world.js';
import { hash } from './culture.js';
import { TRAIL } from './trail/config.js';
import { STOPS } from './trail/stops.js';
import { TX } from './trail/words.js';
import { TALK, SNAKES, BERRIES } from './trail/folk.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BY = Object.fromEntries(STOPS.map((s) => [s.id, s]));
// big creeks with no bridge: while the snow is melting each one is a decision (TRAIL.melt says how high the water is)
const FORDS = D.FEAT.creeks.filter((c) => c[2] >= 4 && !c[4] && c[5] === 2 && TRAIL.melt(c[0], TRAIL.meltPeak(c[0]), 18) > 0.5 && !STOPS.some((s) => s.ford && Math.abs(s.m - c[0]) < 0.25)).map((c) => ({ id: 'ford' + Math.round(c[0] * 100), m: c[0], name: c[1] || 'The creek', ford: 1, order: c[2] }));
for (const f of FORDS) BY[f.id] = f;
export const MOMENTS = [...STOPS, ...FORDS].map((e) => ({ kind: 'piece', id: e.id, m: e.m, name: e.name, way: e.way }));

// how long somebody who left stays away, in hours: one who takes a week off is not met again the next day (AT-57). S.gone = { id: hour }
const AWAY = { zero: 7 * 24, ahead: 21 * 24, home: 45 * 24 };
const LEFT = [['zero', 'is taking a week off to see family. “Don’t slow down. I’ll catch you.”'], ['ahead', 'has a finish date to make and pulls ahead. There will be notes in the registers.'], ['home', 'is going home. Shin splints, and a long quiet talk on a rock. You carry the pack to the road together.'], ['flip', 'is going to skip ahead and come back for this part in the fall. “See you on the way down.”']];

export function makeMoments(X) {
  const { G, S, ask, done, note, calm, MI, date, esc, snapshot, selfie, dir, HIKERS, points } = X;
  const st = () => S(), mile = () => st().s / MI, abs = () => (st().day - 1) * 24 + st().hour, hard = () => !calm(), md = () => { const d = date(); return (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
  const cost = (en, feet = 0) => { if (hard()) { st().energy = Math.max(0, st().energy - en); st().blisters = Math.min(100, st().blisters + feet); } };
  const friend = (id) => HIKERS.find((h) => h.id === id), melt = (m = mile()) => TRAIL.melt(m, md(), st().hour), snowNow = () => G.season?.().snow || 0;
  // everything a stop may want to know about today
  const ctx = () => ({ st: st(), hard: hard(), md: md(), hour: st().hour, temp: G.temp(), snow: snowNow(), melt: melt(), night: G.night(), rain: G.rain(), wet: (st().wet || 0) > 0.4 || G.rain() > 0.3, dir: dir(), has: (id) => Gear.has(st(), id), lacks: (id) => Gear.lacks(st(), id), can: Gear.has(st(), 'bear') && st().gear.bear.v === 'can', pet: st().dog && !st().dogOut, lb: U.weight(st()), shoot: Gear.canShoot(st()), tram: (st().tram || []).length, name: st().name || 'hiker' });

  /* ---------- the stops ---------- */
  function apply(e, f, c) {                              // what a choice does (the fields are explained at the top of trail/stops.js)
    const s = st(); let say = f.say, n = f.note;
    const p = f.risk ? (typeof f.risk.p === 'function' ? f.risk.p(c) : f.risk.p) : 0, bad = f.risk && hard() && Math.random() < p, q = bad ? f.risk : f;
    if (f.cash && hard()) { if ((s.cash || 0) < f.cash) { G.toast('Not enough cash', `$${Math.round(s.cash || 0)} left`, 3); return handle(e); } s.cash -= f.cash; }
    if (bad) { say = f.risk.say || say; n = f.risk.note || n; }
    if (f.set) f.set(s, c); if (f.photo && c.shoot) snapshot(f.photo);
    if (f.mi) { if (hard()) U.walk(s, f.mi, 0, c.temp, s.wet); s.sideMi = (s.sideMi || 0) + f.mi; s.hikerSec += f.mi / 2.2 * 3600; }
    if (f.day) { s.day += f.day; s.zeros = (s.zeros || 0) + f.day; s.nights++; s.hour = f.at ?? 7; s.energy = 100; } else if (f.at !== undefined) { if (f.at < s.hour) { s.day++; s.zeros = (s.zeros || 0) + 1; s.nights++; s.energy = Math.min(100, s.energy + 70); } s.hour = f.at; } else if (f.t || bad) G.passTime((f.t || 0) + (bad ? f.risk.t || 0 : 0));
    const en = (f.en || 0) + (bad ? f.risk.en || 0 : 0); if (en < 0) cost(-en); else s.energy = Math.min(100, s.energy + en); if (q.feet) cost(0, q.feet); if (f.rest) U.rest(s, f.rest);
    if (f.food) s.food = clamp(s.food + (f.food > 0 || hard() ? f.food : 0), 0, U.foodCap(s)); if (f.water) { U.fill(s, 99, false); s.parch = 0; } if (f.kcal) s.bonusKcal = (s.bonusKcal || 0) + f.kcal; if (f.eat) G.eat(f.eat); if (f.wet || q.wet) s.wet = 1; if (f.clean) s.smell = 0;
    if (f.badge) (s.badges ||= {})[f.badge] = 1; if (n) note(typeof n === 'function' ? n(c) : n); (s.did ||= {})[e.id] = 1;
    if (bad && f.risk.hurt) { done(say || ['Down you go', '']); return G.hurt(f.risk.hurt); }
    done(typeof say === 'function' ? say(c) : say);
  }
  function handle(e) {
    const q = BY[e.id], c = ctx(); if (!q) return done(); if (q.ford && !q.p) return ford(q, c);
    const list = (typeof q.c === 'function' ? q.c(c) : q.c).filter(([, f]) => !f.if || f.if(c));
    ask(q.t || q.name, `<p>${typeof q.p === 'function' ? q.p(c) : q.p}</p>${lineText(e.id, dir())}`, [...list.map(([label, f]) => [label, () => apply(e, f, c)]), ...(q.photo && c.shoot ? [['📷 Photo', () => { snapshot(q.photo); done(); }], ['🤳 Selfie', () => selfie(q.photo, G.signHere?.())]] : []), ...(q.must ? [] : [['🥾 Keep walking', () => done()]])]);
  }
  // a snowmelt ford: colder in the morning, higher by evening
  function ford(q, c) {
    const s = st(), k = melt(q.m), late = s.hour > 11 && s.hour < 23, dog = c.pet ? ' Your companion looks at the water, then at you.' : '';
    const word = k > 0.75 ? 'It is loud enough that you have to shout, and the color of concrete.' : k > 0.5 ? 'It is up over the rocks, fast and white.' : 'It is knee deep, quick, and so cold it aches.';
    const over = (p, how, t = 0.15) => ({ t, wet: 1, en: -5, say: ['Across', 'your feet stop hurting in about a mile'], note: `Forded ${q.name}, ${how}.`, risk: { p, t: 0.4, en: -22, feet: 4, wet: 1, say: ['It takes your feet', 'you go under, get washed fifty feet, and crawl out on the far side with everything soaked'], note: `Got knocked down fording ${q.name}. Washed fifty feet. Everything is wet.` } });
    ask('🌊 ' + esc(q.name), `<p>${word} It is snowmelt${late ? ', and it rises all afternoon' : ', and this early it is as low as it will get today'}.${dog}</p>`, [
      ['🎒 Unbuckle the pack, face upstream, shuffle across', () => apply(q, over(clamp(k * 0.42 * (late ? 1.25 : 0.55) * (c.lacks('poles') ? 1.4 : 1), 0, 0.6), 'slowly, facing upstream'), c)],
      ...(c.tram ? [['🤝 Link arms with your tramily', () => apply(q, over(clamp(k * 0.12, 0, 0.2), 'arms linked, all of us'), c)]] : []),
      ['🪵 Look upstream for a log (30 min)', () => apply(q, Math.random() < 0.72 ? { t: 0.5, en: -3, mi: 0.3, say: ['A big pine, all the way across', 'you scoot over it sitting down, with great dignity'], note: `Found a log over ${q.name}.` } : { ...over(clamp(k * 0.2, 0, 0.35), 'at a wide shallow spot I found upstream', 0.6), say: ['No log, but a wide shallow spot', 'thigh deep, slow, and you can feel the bottom'] }, c)],
      ...(late ? [['⛺ Camp here and cross at first light', () => { s.nights++; if (s.hour < 24) s.day++; s.hour = 5.8; s.energy = 100; note(`Waited out the night beside ${q.name} for the water to drop.`); done(['It dropped a foot overnight', 'frost on the rocks, and a very cold walk across']); s.wet = 0.6; }]] : [])
    ]);
  }
  const tagRow = () => [];

  /* ---------- in camp ---------- */
  const lakeAt = (sh) => points.some((e) => e.kind === 'water' && e.src === 'lake' && Math.abs(e.m - sh.m) < 0.35) || /lake|pond|tarn/i.test(sh.n);
  const buttons = (sh) => (st().type === 'fkt' ? '' : `${lakeAt(sh) && G.temp() > 58 && G.night() < 0.5 ? '<button data-act="swim">🏊 Swim in the lake</button>' : ''}${G.night() > 0.7 && G.rain() < 0.2 ? '<button data-act="stars">🌌 Lie back and look up</button>' : ''}${TX.campButtons?.(sh, ctx()) || ''}`);
  const STARS = ['The Milky Way runs from one ridge to the other. You count four satellites and one very long meteor.', 'You find the Big Dipper, then the North Star, which is where you are going.', 'You mean to look for five minutes. You wake up at two with a stiff neck and no regrets.', 'It is so clear that the stars seem to have depth, near ones and far ones.', 'Coyotes, one owl, no engines at all.'];
  function act(a, sh, redraw) {
    const s = st();
    if (a === 'swim') { G.passTime(0.6); s.smell = Math.max(0, (s.smell || 0) - 45); s.energy = Math.min(100, s.energy + 6); U.rest(s, 8); if (s.swam !== s.day) note(`Swam in the lake at ${sh.n}. Cold enough to make me shout.`); s.swam = s.day; G.toast('🏊 In you go', G.temp() > 75 ? 'twenty minutes of floating on your back' : 'four seconds of screaming, then it is wonderful', 6); redraw(); return true; }
    if (a === 'stars') { G.passTime(0.5); s.energy = Math.min(100, s.energy + 3); G.toast('🌌', pick(STARS), 8); if (s.starred !== s.day) { s.starred = s.day; note(`Lay on my back at ${sh.n} and looked at the stars.`); } redraw(); return true; }
    return TX.campAct?.(a, sh, ctx(), { G, note, redraw, U }) || false;
  }

  /* ---------- in town ---------- */
  function town(e, T, api) {
    const { hub, pay, usd } = api, s = st(), rows = [];
    if ((s.smell || 0) > 12) rows.push([`🚿 Shower and laundry (${usd(12)})`, () => { if (!pay(12)) return hub('Not enough cash.'); G.passTime(1.4); s.smell = 0; s.wet = 0; U.rest(s, 8); hub('The shower runs brown, then grey, then clear. You wear a rain jacket and nothing else while your clothes spin.'); }]);
    rows.push(['📮 Post office', () => post(e, T, api)]);
    if (s.lyme) rows.push([`🩺 See a doctor (${usd(75)})`, () => { if (!pay(75)) return hub('Not enough cash for the clinic.'); G.passTime(2); s.lyme = 0; hub('Antibiotics, rest when you can, and a leaflet.'); }]);
    return rows;
  }
  function post(e, T, api, msg) {
    const { hub, pay, usd, name, cap } = api, s = st(), wd = date().getUTCDay(), open = wd !== 0 && s.hour >= 9 && s.hour < 16.5; s.mail ||= []; const due = s.mail.filter((x) => x.to === e.m), again = (t) => post(e, T, api, t);
    const next = points.filter((p) => p.kind === 'town' && (p.m - mile()) * dir() > 3 && (p.m - mile()) * dir() < 260).sort((a, b) => (a.m - b.m) * dir()).slice(0, 4);
    if (!open) return ask('📮 Post office', `<p>Closed. ${wd === 0 ? 'It is Sunday' : 'Open 9 to 4:30'}. Every thru-hiker learns this one the hard way.</p>`, [[wd === 0 ? '⏳ Wait for Monday (costs a day)' : '⏳ Wait for it to open', () => { if (wd === 0 || s.hour >= 16.5) { s.day++; s.zeros++; } s.hour = 9.1; again(); }], ['⬅️ Back', () => hub()]]);
    ask('📮 Post office', `<p>${due.length ? '“Got a box for you, hiker.”' : 'General delivery, a scale and a very patient clerk.'}</p>${msg ? `<p class="good">${msg}</p>` : ''}${s.mail.length ? `<p><small>On the way: ${s.mail.map((x) => `${x.shoes ? 'new shoes' : `${x.food} lb of food`} to ${esc(points.find((p) => p.kind === 'town' && p.m === x.to)?.name || 'town')}`).join(' · ')}</small></p>` : ''}`, [
      ...due.map((x) => [`📦 Pick up your ${x.shoes ? 'new shoes' : 'mail drop'}`, () => { s.mail.splice(s.mail.indexOf(x), 1); if (x.shoes) { s.shoeMi = 0; s.blisters = Math.max(0, s.blisters - 25); note(`Picked up new shoes in the mail at ${name}.`); again('New shoes. Same model, same size, completely different life.'); } else { s.food = Math.max(s.food, Math.min(cap, s.food + x.food)); s.energy = Math.min(100, s.energy + 6); note(`Picked up a mail drop at ${name}.`); again('Past You packed peanut butter cups. Past You is a genius.'); } }]),
      ...next.slice(0, 3).map((p) => [`📦 Mail 4 days of food to ${esc(p.name)} (${usd(68)})`, () => { if (!pay(68)) return again('Not enough cash.'); s.mail.push({ to: p.m, food: 8 }); again(`Boxed, taped and gone. See it at ${esc(p.name)}.`); }]),
      ...((s.shoeMi || 0) > 250 && next[0] ? [[`👟 Order new shoes to ${esc(next[0].name)} (${usd(140)})`, () => { if (!pay(140)) return again('Not enough cash.'); s.mail.push({ to: next[0].m, shoes: 1 }); again(`Ordered. They will be waiting at ${esc(next[0].name)}.`); }]] : []),
      ...(s.sentWarm ? [[`🧥 Get your warm gear back (${usd(15)})`, () => { if (!pay(15)) return again('Not enough cash.'); Object.assign(s.gear, s.sentWarm); s.sentWarm = null; G.ensurePlayer?.(); again('Puffy jacket, hat and gloves. They smell like your closet at home.'); }]] : Gear.has(s, 'warm') ? [[`🧥 Mail your winter gear home (${usd(15)})`, () => { if (!pay(15)) return again('Not enough cash.'); s.sentWarm = { warm: { ...s.gear.warm }, ...(Gear.has(s, 'hat') ? { hat: { ...s.gear.hat } } : {}) }; s.gear.warm = { ...s.gear.warm, on: false }; if (s.gear.hat) s.gear.hat = { ...s.gear.hat, on: false }; note(`Mailed my winter gear home from ${name}.`); G.ensurePlayer?.(); again('A pound lighter. If it snows on the high ground next week, that is between you and the mountain.'); }]] : []),
      ['✉️ Send a postcard home', () => { if (!pay(1)) return again('Not even a dollar? The clerk stamps it for you anyway.'); s.cards = (s.cards || 0) + 1; note(`Sent a postcard home from ${name}: “Still walking. Feet fine. Love you.”`); again('“Still walking. Feet fine. Love you.”'); }], ['⬅️ Back', () => hub()]
    ]);
  }


  /* ---------- things that build up as you walk ---------- */
  const warnAt = (k, v, lim, a, b) => { const s = st(); s.mm ||= {}; if (v >= lim && !s.mm[k]) { s.mm[k] = 1; G.toast(a, b, 7); } if (v < lim * 0.8) s.mm[k] = 0; };
  function walk(miles) {
    const s = st(), m = mile(); if (!(miles > 0)) return; if (calm()) return tram(miles);
    s.shoeMi = (s.shoeMi || 0) + miles; warnAt('shoe', s.shoeMi, 400, '👟 Your shoes are done', 'the tread is gone and the sides are blowing out. New ones at an outfitter, or by mail'); warnAt('shoe2', s.shoeMi, 520, '👟 Toe through the mesh', 'worn-out shoes blister your feet faster');
    s.smell = Math.min(100, (s.smell || 0) + miles * (G.rain() > 0.4 ? 0.3 : 0.85)); warnAt('smell', s.smell, 70, '🦨 You smell amazing', 'day hikers can tell you are coming before they see you');
    const d = md(), ele = D.eleAt(s.s), t = G.temp(), bugs = TRAIL.bugs(m, d) && t > 50 && G.rain() < 0.3 && (G.wind?.() || 0) < 0.75 ? 1 : 0;
    if (bugs && !s.flies && !s.gear?.bugs?.on) G.toast('🦟 Mosquitoes', 'they found you. Keep moving, or put on every layer you own', 6); s.flies = bugs && s.gear?.bugs?.on ? 0 : bugs; s.buggy = bugs;
    // thin air: the first days above 9,500 feet are hard work, and then your blood catches up
    if (ele > 2900) { const need = clamp((ele - 2900) / 1100, 0, 1) * (1 - clamp((s.high || 0) / 60, 0, 1)); s.high = Math.min(90, (s.high || 0) + miles); if (need > 0.12) { s.energy = Math.max(0, s.energy - miles * need * 3.2); warnAt('alt', need, 0.35, '🏔️ Thin air', 'short breath, a dull headache. Go slow and drink; it passes in a few days'); } } else s.high = Math.max(0, (s.high || 0) - miles * 0.25);
    // the hot part of a desert day
    if (t > 91 && s.hour > 10.8 && s.hour < 15.5 && s.heatDay !== s.day && !G.roaming && s.type !== 'fkt') { s.heatDay = s.day; return heat(t); }
    // soft snow in the afternoon
    const sn = snowNow(); if (sn > 0.45 && s.hour > 11 && s.postDay !== s.day) { s.postDay = s.day; G.toast('❄️ Postholing', 'the snow has gone soft and you go in to the thigh. It is firm at dawn', 7); cost(5, 2); }
    if (sn > 0.5 && !Gear.has(s, 'spikes') && Math.abs(D.gradeAt(s.s)) > 0.16 && Math.random() < miles * 0.12) slide();
    tram(miles);
  }
  function heat(t) {
    const s = st(), shade = Gear.has(s, 'sun');
    ask(`☀️ ${Math.round(t)}°F in the shade, and there is no shade`, `<p>The ground is shimmering. Your water is hot enough for tea. This is the part of the day the desert keeps for itself.</p>`, [
      ['😴 Crawl under a bush and sleep until five', () => { G.passTime(Math.max(0.5, 17 - s.hour)); s.energy = Math.min(100, s.energy + 28); U.rest(s, 10); s.water = Math.max(0, s.water - 0.4); note(`Sat out the heat under a bush. ${Math.round(t)} degrees.`); done(['Long shadows', 'a breeze, quail, and a headlamp in your hip belt. Now you walk']); }],
      ...(shade ? [['⛱️ Umbrella up, slow and steady', () => { cost(3); done(['Your own small patch of night', 'you look ridiculous and you feel fine']); }]] : []),
      ['🥵 Walk through it', () => { cost(shade ? 6 : 13, 3); s.water = Math.max(0, s.water - 0.5); done(['Everything is the same color', 'you stop talking to yourself around two']); }]
    ]);
  }
  function slide() {
    const s = st(); cost(14, 3); G.passTime(0.4); s.wet = 0.8; s.slides = (s.slides || 0) + 1; note('Slid a long way down a snow slope before I could stop.');
    ask('🧊 You are sliding', '<p>One foot goes, then the other. You go down the slope on your hip with your hat over your eyes until the snow flattens out.</p><p><small>Microspikes would have held. So would an ice axe.</small></p>', [['😮‍💨 Count your fingers and climb back up', () => done(['Two hundred feet of altitude, gone', 'you kick steps all the way back'])]]);
  }
  function morning() {                                   // after a night out; returns a line for the camp panel
    const s = st(); let t = ''; if (calm()) return t;
    if (!Gear.has(s, 'shelter')) { if (G.rain() > 0.3) { s.energy = Math.min(s.energy, 60); s.wet = 0.9; t += ' It rained on your face from two o’clock on.'; } else t += pick([' No tent, no walls, and ten thousand stars.', ' Ants were in your quilt. Not many. Enough.', ' You woke up with frost on your eyebrows and a grin.']); }
    if (s.tram?.length) { s.energy = Math.min(100, s.energy + 4); t += ` ${pick([`${friend(s.tram[0].id).name} already has the water hot.`, `${friend(s.tram[s.tram.length - 1].id).name} is awake, packed and pretending to be patient.`])}`; }
    return t;
  }

  /* ---------- a tramily: up to three of the hikers you keep meeting walk with you ---------- */
  function join(h) { const s = st(); (s.tram ||= []).push({ id: h.id, mi: 0, next: 20 + Math.random() * 30 }); note(`${h.name} and I are hiking together now.`); }
  const gone = (id) => (st().gone?.[id] || 0) > abs();
  const canJoin = (h) => !gone(h.id) && st().type !== 'fkt' && (st().tram || []).length < 3 && !(st().tram || []).some((x) => x.id === h.id);
  let talkT = 12;
  function tram(miles) {
    const s = st(); if (!s.tram?.length) return;
    for (const f of [...s.tram]) { f.mi += miles; if (f.mi < f.next || G.roaming) continue; const h = friend(f.id); f.next = f.mi + 90 + Math.random() * 160; if (X.total - X.prog() < 150) continue; if (Math.random() > 0.55) { f.next = f.mi + 30 + Math.random() * 40; return talk(f.id); } const [how, why] = pick(LEFT); (s.gone ||= {})[f.id] = abs() + AWAY[how]; const back = handBack(f.id, h); s.tram.splice(s.tram.indexOf(f), 1); s.met[f.id] = 1; note(`${h.name} left the tramily after ${f.mi.toFixed(0)} miles together.`); return ask(`👋 ${h.name}`, `<p>After ${f.mi.toFixed(0)} miles together, ${h.name} ${why}${back}</p>`, [['🤗 Hug it out', () => { s.energy = Math.min(100, s.energy + 5); done(['It gets quiet', 'you will see them again. The trail is small']); }], ['🥜 Give them your good snacks', () => { s.food = Math.max(0, s.food - 0.5); done(['Half your chocolate, gone', 'worth it']); }]]); }
  }
  // parting ways: whenever you like, from a tap on them, the pack sheet or a shelter
  function part(id) { const s = st(), f = (s.tram || []).find((x) => x.id === id), h = friend(id); if (!f) return done(); const back = handBack(id, h); s.tram.splice(s.tram.indexOf(f), 1); s.met[id] = 1; note(`${h.name} and I parted ways after ${f.mi < 1 ? 'a short stretch' : `${f.mi.toFixed(0)} miles`} together.`); G.save(); done([`👋 See you up the trail, ${h.name}`, back.trim() || 'no hard feelings. Everyone hikes their own hike']); }
  // what a partner carries for you comes back when you part
  function handBack(id, h) { const s = st(), L = [], f = (s.tram || []).find((x) => x.id === id), lb = Math.min(f?.owe || 0, U.foodCap(s) - s.food); if (s.split?.id === id) { L.push(U.SPLIT[s.split.k][2]); delete s.split; } if (lb >= 0.3) { s.food += lb; f.owe = 0; L.push(`${lb.toFixed(1)} lb of food`); } return L.length ? ` ${h.name} hands you back ${L.join(' and ')}.` : ''; }
  // sharing with a partner (a player's wish, AT-47): food goes both ways, and one of them can carry part of the gear you both use
  function share(id, msg) {
    const s = st(), f = (s.tram || []).find((x) => x.id === id), h = friend(id); if (!f) return done(); const now = abs(), owe = f.owe || 0, L = [], cap = U.foodCap(s), room = cap - s.food, mine = s.split, lb = (k) => U.splitOf(s, k);
    if (calm()) return ask(`🎒 ${h.name}`, `<p>${msg || 'What is yours is theirs, and the other way round.'}</p>`, [['🥪 Share a snack', () => { s.energy = Math.min(100, s.energy + 4); share(id, `You split a snack with ${h.name}. Half of it somehow lasts longer.`); }], ['⬅️ Back', () => talk(id)]]);
    if (s.food >= 1.2) L.push(['🥪 Give a pound of food', () => { s.food -= 1; f.owe = owe + 1; note(`Gave ${h.name} a pound of food.`); G.save(); share(id, owe < 0 ? `That squares it. ${h.name} nods.` : `${h.name} grins and packs it away. You will get it back when you run low.`); }]);
    if (room > 0.1 && owe >= 0.5) L.push([`🤲 Get ${Math.min(1, owe, room).toFixed(1)} lb back`, () => { const q = Math.min(1, owe, room); s.food = Math.max(s.food, Math.min(cap, s.food + q)); f.owe = owe - q; G.save(); share(id, `${h.name} digs out what is owed to you.`); }]);
    else if (s.food < 1.5 && room > 0.1 && now - (f.askAt ?? -99) > 30) L.push(['🤲 Ask for some food', () => { f.askAt = now; f.owe = owe - 0.5; s.food = Math.max(s.food, Math.min(cap, s.food + 0.5)); note(`${h.name} shared food with me when my bag was nearly empty.`); G.save(); share(id, `${h.name} hands over half a pound without a second thought.`); }]);
    if (mine?.id === id) L.push([`🎒 Take back ${U.SPLIT[mine.k][2]} (+${lb(mine.k).toFixed(1)} lb)`, () => { delete s.split; G.save(); share(id, 'Back in your own pack.'); }]);
    else if (!mine) for (const k in U.SPLIT) if (lb(k) > 0.05) L.push([`🎒 ${h.name} carries ${U.SPLIT[k][2]} (−${lb(k).toFixed(1)} lb)`, () => { s.split = { id, k }; note(`${h.name} carries ${U.SPLIT[k][2]} for both of us.`); G.save(); share(id, `You use it together in camp, and ${h.name} carries it. Your pack feels lighter already.`); }]);
    ask(`🎒 Share with ${h.name}`, `<p>${msg || `Food bag ${s.food.toFixed(1)} lb · pack ${U.weight(s).toFixed(1)} lb${owe >= 0.1 ? ` · ${h.name} owes you ${owe.toFixed(1)} lb` : owe <= -0.1 ? ` · you owe ${h.name} ${(-owe).toFixed(1)} lb` : ''}`}</p>${!mine || mine.id === id ? '' : `<p class="note">${friend(mine.id)?.name || 'Somebody else'} already carries ${U.SPLIT[mine.k][2]}.</p>`}`, [...L, ['⬅️ Back', () => talk(id)]]);
  }
  function talk(id) { const f = (st().tram || []).find((x) => x.id === id), h = friend(id); if (!f) return; ask(`🥾 ${h.name}`, `<p>${f.mi < 1 ? 'You have only just started walking together.' : `You have walked ${f.mi.toFixed(0)} miles together.`}</p>`, [['🤝 Keep hiking together', () => done()], ['🎒 Share food and gear', () => share(id)], ['👋 Part ways', () => part(id)]]); }
  function friends() { const l = st().tram || []; if (l.length === 1) return talk(l[0].id); if (l.length) ask('🤝 Your hiking partners', '<p>Who do you want to talk to?</p>', [...l.map((x) => [`🥾 ${friend(x.id).name}`, () => talk(x.id)]), ['🤝 Keep hiking together', () => done()]]); }
  // near(position, height, metres): is this under the finger?
  function tapFriend(near) { for (const [id, w] of walkers) if (w.p.group.parent && near(w.p.group.position, 1, 25)) { talk(id); return true; } return false; }
  const walkers = new Map(), P = {}, A = {}, B = {}; let was = null;
  function people(dt, on, speed, close) {                // draws the tramily a few steps ahead of you
    const s = st(), want = on && !close ? (s.tram || []).map((x) => x.id) : [];
    for (const [id, w] of walkers) if (!want.includes(id)) { if (!close) w.p.group.removeFromParent(); walkers.delete(id); }
    const you = was === null || Math.abs(s.s - was) > 40 ? 0 : s.s - was; was = s.s;      // they keep pace with you at any speed: they used to lag at 4x or a run, until you walked into their backs
    want.forEach((id) => {
      // i: a place of their own in the row, kept as long as they are with you. It used to be their number in the list: when one left, the others crossed the path sideways (AT-57)
      let w = walkers.get(id); if (!w) { const p = hiker(id), has = new Set([...walkers.values()].map((q) => q.i)); let i = 0; while (has.has(i)) i++; G.scene.add(p.group); walkers.set(id, w = { p, i, s: s.s + dir() * (5.6 + i * 2.7), yaw: null, v: 0 }); } const i = w.i;
      if (!w.p.group.parent) G.scene.add(w.p.group);
      // w.off: which side of the path, crossed on foot when you turn round (they used to jump across)
      // k: real metres in one metre of s. They judge by real speed: a slow climb used to count as standing still, so they turned to face you and slid uphill backwards (report AT-5)
      const d = dir(), k = D.stretchAt(w.s), goal = s.s + d * (5.6 + i * 2.7) / D.stretchAt(s.s, 10), far = Math.abs(goal - w.s) > 40; if (far) w.s = goal;
      // They walk the trail, they do not copy you. Steered with the stick you wander: a little to the side, a step back, forward again. Every one of those steps used to be theirs too,
      // so they hiked sideways and backwards (AT-57, AT-60). w.y = how fast you get on, smoothed. They keep their distance to you, going forward only; fall back and they wait.
      // Only when you really walk back (18 m behind your place) do they turn round and come along
      const own = far || !(dt > 0) ? 0 : you * d / dt, gap = far ? 0 : (goal - w.s) * d, gm = gap * k; if (far) w.y = w.u = 0; w.y = (w.y || 0) + (own - (w.y || 0)) * (1 - Math.exp(-dt * 6));
      if (!w.rev && gm < -18 && w.y < -0.2) w.rev = true; else if (w.rev && (gm > -1.5 || w.y > 0.3)) w.rev = false;
      const on2 = w.y > 0.08, want2 = w.rev ? Math.min(0, w.y + Math.max(-2, gap * 1.2)) : on2 ? Math.max(0, w.y + Math.max(-20, Math.min(3, gap * 1.6))) : gm > 1.5 || w.go ? Math.max(0, Math.min(2.2, gap * 1.6)) : 0; w.go = !on2 && !w.rev && gm > 0.3 && want2 > 0;
      w.u = (w.u || 0) + (want2 - (w.u || 0)) * (1 - Math.exp(-dt * 8)); if (!want2 && Math.abs(w.u) * k < 0.06) w.u = 0;
      w.s = Math.max(0, Math.min(D.TOTAL_M, w.s + w.u * dt * d)); w.v = w.u * k; w.rest = Math.abs(w.v) < 0.12 ? (w.rest ?? 9) + dt : 0;
      D.pathPos(w.s, P); D.pathPos(Math.max(0, w.s - 2), A); D.pathPos(Math.min(D.TOTAL_M, w.s + 2), B); const l = Math.hypot(B.x - A.x, B.z - A.z) || 1, fx = (B.x - A.x) / l * d, fz = (B.z - A.z) / l * d, lane = (i % 2 ? -0.8 : 0.85) * d, off = (w.off = w.off === undefined || far ? lane : w.off + Math.max(-0.8 * dt, Math.min(0.8 * dt, lane - w.off))) * d, out = D.lane(w.s, off), x = P.x - fz * out, z = P.z + fx * out, still = w.rest > 0.9 && Math.abs(w.y) < 0.08,
        side = w.o === undefined || w.d !== d || far || !(dt > 0) ? 0 : Math.max(-0.7, Math.min(0.7, (out - w.o) / dt)), fwd = w.v < -0.15 ? -Math.max(1, -w.v) : Math.max(1, w.v);      // across the path at a slant, never like a crab
      const yaw = still ? Math.atan2(fx, fz) + Math.PI * 0.8 : Math.atan2(fx * fwd - fz * side, fz * fwd + fx * side), pace = Math.abs(w.v) < 0.12 ? (Math.abs(side) > 0.2 ? 0.6 : 0) : Math.min(Math.abs(w.v), 6); w.o = out; w.d = d;
      w.yaw = w.yaw === null ? yaw : w.yaw + Math.atan2(Math.sin(yaw - w.yaw), Math.cos(yaw - w.yaw)) * Math.min(1, dt * 7); w.p.group.position.set(x, groundH(x, z), z); w.p.group.rotation.y = w.yaw; w.p.update(dt, { speed: pace, run: pace > 3.2, grade: D.gradeAt(w.s) * d, load: 0.3, talk: still });
    });
    if (want.length && speed > 0.3 && (talkT -= dt) < 0) { talkT = 45 + Math.random() * 60; const id = pick(want); G.toast(`“${pick(TALK[id])}”`, friend(id).name, 5); }
  }

  /* ---------- small wild things and trail work ---------- */
  function encounter(e) {
    const s = st(), leave = () => X.leave(e);
    if (e.kind === 'snake') {
      G.rattle?.(); return ask('🐍 Rattlesnake', '<p>A dry buzz, right by your foot. It is coiled at the edge of the trail, and it would very much like you to be somewhere else.</p>', [
        ['👀 Step back and watch it', () => { G.passTime(0.15); s.energy = Math.min(100, s.energy + 3); leave(); note('Watched a rattlesnake from ten feet back until it went on its way.'); done(['It tastes the air, then pours itself into the brush', 'beautiful, from ten feet away']); }],
        ['✋ Freeze, then back away slowly', () => { G.passTime(0.1); leave(); note('A rattlesnake on the trail. Backed off and let it go.'); done(['It uncurls and slides away', 'exactly the right move']); }],
        ['↪️ Give it a wide loop', () => { G.passTime(0.12); cost(3); note('Walked a wide circle around a rattlesnake.'); leave(); done(['Six feet, then ten, then twenty', 'the buzzing stops behind you']); }],
        ...(Gear.canShoot(s) ? [['📷 Zoom in from here', () => { snapshot('Rattlesnake, from a sensible distance'); leave(); done(['Got it', 'zoom lenses exist for this']); }]] : []),
        ...[['🤲 Pick it up', 0.93, 'Picked up a rattlesnake. It explained why not.', ['It strikes before you have a grip', 'two holes in your hand and they burn']], ['🥾 Step right over it', 0.45, 'Stepped over a rattlesnake and got it in the calf.', ['Halfway over, it strikes', 'straight through the sock']]].map(([t, p, n, d]) => [t, () => { s.dares = (s.dares || 0) + 1; leave(); if (Math.random() < p) { note(n); done(d); return G.hurt('snake'); } note('Did something very stupid with a rattlesnake and got away with it.'); done(['A dry strike at thin air', 'you got away with it. This time']); }]),
        ['🥢 Move it along with a trekking pole', () => { leave(); if (e.pick < 0.3) { note('Bitten by a rattlesnake I should have left alone.'); done(['It strikes past the pole', 'and finds your hand']); return G.hurt('snake'); } note('Poked at a rattlesnake with a pole. Got away with it. Will not do it again.'); done(['It strikes the pole', 'your hands shake for an hour']); }]]);
    }
    if (e.kind === 'forage') return ask(`🫐 Wild ${e.food}`, `<p>Low bushes by the trail, loaded. The kind that turn your fingers purple.${TRAIL.bearBerries?.(e.m) ? ' Something large has been here before you: the branches are stripped on one side.' : ''}</p>`, [
      ['🫐 Eat a hat full (20 min)', () => { G.passTime(0.33); s.energy = Math.min(100, s.energy + 14); s.bonusKcal = (s.bonusKcal || 0) + 300; note(`Ate a hat full of wild ${e.food}.`); X.fade(e); done(['Purple hands, purple teeth', 'zero regrets']); }],
      ['🎒 Fill a bag for breakfast (45 min)', () => { G.passTime(0.75); s.food = Math.max(s.food, Math.min(U.foodCap(s), s.food + 0.8)); X.fade(e); note(`Filled a bag with ${e.food} for the oatmeal.`); done(['Breakfast is sorted', 'if they make it to breakfast']); }], ['🥾 Leave them for the bears', () => { X.fade(e); done(); }]]);
    ask('🪚 Trail crew', `<p>A big ${G.season?.() && D.eleAt(s.s) > 2400 ? 'fir' : 'pine'} is down across the trail. Volunteers in hard hats are working at it with a crosscut saw: no chainsaws in the wilderness. ${TRAIL.miles} miles are kept open by people like this, for free.</p>`, [
      ['🪚 Take an end of the saw (2 h)', () => { G.passTime(2); cost(14); s.crew = (s.crew || 0) + 1; s.food = Math.max(s.food, Math.min(U.foodCap(s), s.food + 0.5)); note(`Helped a trail crew cut a big tree out of the ${TRAIL.short}.`); leave(); done(['The log rolls clear', 'sawdust in your teeth and half a sandwich for your trouble']); }], ['⛏️ Dig out a drain with a McLeod (45 min)', () => { G.passTime(0.75); cost(5); s.crew = (s.crew || 0) + 1; note('Dug out two drains with a trail crew, so the next storm leaves the trail where it is.'); leave(); done(['Two drains, no puddles', 'they give you a sticker. You are unreasonably proud of it']); }], ['🙏 Say thank you and climb over', () => { cost(2); done(['“Enjoy it out there!”', 'the saw starts up again behind you']); }]]);
  }
  const offSeason = (e) => { if (!['snake', 'forage', 'crew', 'hiker', 'piece', 'griz', 'bear'].includes(e.kind)) return false; const d = md(); return e.kind === 'snake' ? d < 320 || d > 1020 || G.night() > 0.7 || G.rain() > 0.5 || G.temp() < 56 : e.kind === 'forage' ? d < e.from || d > e.to : e.kind === 'crew' ? G.night() > 0.4 || snowNow() > 0.4 || d < 420 || d > 1015 : e.kind === 'hiker' ? ((id) => gone(id) || (st().tram || []).some((x) => x.id === id))(HIKERS[Math.floor(e.pick * HIKERS.length)].id) : e.kind === 'piece' ? off(BY[e.id], e) : d > 1125 || d < 405; };      // (bears sleep in winter)
  const off = (q, e) => { if (!q) return true; if (q.once && st().did?.[e.id]) return true; if (q.ford && !q.p) return calm() || melt(q.m) < 0.34; if (q.real && calm()) return true; return q.when ? !q.when(ctx()) : false; };
  // what a stranger could notice about you (see passerby.js)
  const mood = () => { const s = st(); return { smell: (s.smell || 0) > 65 && hard(), soil: s.soil > 1, crew: !!s.crew, umbrella: Gear.has(s, 'sun') }; };
  // the last page of the story
  function finale(where) { const s = st(), out = [dir() > 0 ? TX.finale.north : TX.finale.south]; if (s.stone?.n) { out.push(`You take the ${s.stone.n} from ${s.stone.from} out of your pocket and set it down. It looks smaller than it felt.`); s.stone.done = 1; } if (s.tram?.length) out.push(`${s.tram.map((x) => friend(x.id).name).join(' and ')} ${s.tram.length > 1 ? 'are' : 'is'} standing right there with you.`); for (const [k, t] of Object.entries(TX.badges || {})) if (s.badges?.[k]) out.push(t); if (s.crew) out.push(`${s.crew} ${s.crew > 1 ? 'pieces' : 'piece'} of trail you helped keep open.`); return out; }
  const packRow = (row) => { const s = st(); return `${calm() ? '' : row('Shoes', `${Math.round(s.shoeMi || 0)} miles${(s.shoeMi || 0) > 400 ? ' (worn out)' : ''}`)}${calm() || (s.smell || 0) < 20 ? '' : row('Smell', s.smell > 70 ? 'legendary' : s.smell > 45 ? 'strong' : 'hikery')}${s.stone?.n ? row('In your pocket', s.stone.n) : ''}${s.tram?.length ? row('Tramily', s.tram.map((x) => friend(x.id).name + (s.split?.id === x.id ? ` (carries ${U.SPLIT[s.split.k][2]})` : '')).join(', ')) : ''}${s.sentWarm ? row('Warm gear', 'mailed home') : ''}${(s.high || 0) > 20 && !calm() ? row('Altitude', s.high > 55 ? 'you are used to it' : 'getting used to it') : ''}`; };
  return { handle, has: (id) => !!BY[id], encounter, offSeason, buttons, act, town, walk, morning, people, folk: () => [...walkers.values()].filter((w) => w.p.group.parent).map((w) => w.p.group), join, canJoin, friends, tapFriend, mood, finale, packRow, tagRow };
}
// the small encounters, spread along the trail: [every how many miles, chance]
export function wild(total) {
  const out = [], add = (kind, every, chance, k, from, to, extra) => { for (let i = 0; i * every < total; i++) { if (hash(i, k) > chance) continue; const m = +(i * every + every * (0.15 + 0.7 * hash(i, k + 1))).toFixed(2); if (m > from && m < to) out.push({ kind, m, id: `${kind}${k}-${i}`, pick: hash(i, k + 2), ...extra }); } };
  SNAKES.forEach(([a, b], i) => add('snake', 26, 0.62, 901 + i * 7, a, b)); add('crew', 95, 0.75, 951, 12, total - 60); BERRIES.forEach(([a, b, food, from, to], i) => add('forage', 30, 0.65, 981 + i * 5, a, b, { food, from, to })); return out;
}
