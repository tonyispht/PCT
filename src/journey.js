// Which way you're hiking, what day it is on the trail, and what that does to sun, weather, snow and leaves.
// Pure functions: no rendering, no DOM. The numbers for each trail are in src/trail/climate.js.
import { TRAIL } from './trail/config.js';
import * as CL from './trail/climate.js';
import { dayNow } from './days.js';
import { secOf } from './section.js';
export const HF = TRAIL.flip.mile;                                  // where a flip-flop starts
export const ROUTES = TRAIL.routes;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// the way you are walking: the route's direction, reversed if you have turned around (S.back)
export const dirOf = (S) => (S.route === 'sobo' || (S.route === 'flip' && S.leg === 2) ? -1 : 1) * (S.back ? -1 : 1);
export const startMile = (route, total, sec) => (sec ? (route === 'sobo' ? sec.b : sec.a) : route === 'sobo' ? total : route === 'flip' ? HF : 0);
// miles of trail completed
export function progress(S, mile, total) {
  if (S.sec) return Math.max(0, S.route === 'sobo' ? S.sec.b - mile : mile - S.sec.a);      // a section hike counts from its own start
  if (S.route === 'sobo') return total - mile;
  if (S.route === 'flip') return S.leg === 2 ? total - HF + Math.max(0, HF - mile) : Math.max(0, mile - HF);
  return mile;
}
// the completed stretch of the whole trail, for the progress bar [from mile, to mile]
export function doneSpan(S, mile, total) {
  const c = secOf(S); if (c) return S.route === 'sobo' ? [Math.min(mile, c.b), c.b] : [c.a, Math.max(mile, c.a)];
  if (S.route === 'sobo') return [mile, total];
  if (S.route === 'flip') return S.leg === 2 ? [Math.min(mile, HF), total] : [HF, Math.max(mile, HF)];
  return [0, mile];
}
export function mileAtProgress(route, p, total) {
  if (route === 'sobo') return total - p;
  if (route === 'flip') return p <= total - HF ? HF + p : HF - (p - (total - HF));
  return p;
}

/* ---------- calendar ---------- */
export const DEFAULT_START = TRAIL.start;
export function dateFor(start, trailDay) {
  const [y, m, d] = (start || DEFAULT_START.nobo).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + trailDay - 1, 12));
}
export const trailDay = (S, mile, total) => dayNow(S, milesDay(S, mile, total));      // nights and midnights, see days.js
export const milesDay = (S, mile, total) => Math.floor(Math.max(0, progress(S, mile, total) + (S.retraced || 0) - (S.yellow || 0) - (S.tp || 0)) / (S.mpd || TRAIL.mpd) + 1e-6) + 1 + (S.zeros || 0);
export const dayOfYear = (date) => Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5);
export const fmtDate = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

// sunrise and sunset on the clocks here (TRAIL.zone: the meridian of the time zone; daylight saving from mid-March to early November)
export function sun(date, lat, lon = TRAIL.zone) {
  const n = dayOfYear(date), dec = 23.44 * Math.sin((n - 81) / 365 * 2 * Math.PI), r = Math.PI / 180;
  const w = Math.acos(clamp(-Math.tan(lat * r) * Math.tan(dec * r) - 0.0145 / (Math.cos(lat * r) * Math.cos(dec * r)), -1, 1)) / r / 15;
  const b = (n - 81) / 364 * 2 * Math.PI, eot = (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60, noon = (n > 72 && n < 311 ? 13 : 12) - (lon - TRAIL.zone) / 15 - eot;
  return { rise: noon - w, set: noon + w, high: Math.sin((90 - lat + dec) * r) };
}

/* ---------- weather and season ---------- */
// a value for the day out of a table of twelve mid-month numbers
const by = (A, n) => { const x = (n - 15.5) / 30.44, i = Math.floor(x + 12) % 12, t = x - Math.floor(x); return A[i] * (1 - t) + A[(i + 1) % 12] * t; };
export function temperature(date, lat, eleM, hour = 12, rain = 0) {
  const n = dayOfYear(date), top = by(CL.HIGH, n) - (lat - CL.REF.lat) * by(CL.PER_LAT, n) - (eleM - CL.REF.ele) / 1000 * by(CL.PER_KM, n), sw = CL.SWING * (1 - rain * 0.5);
  return top - sw + sw * Math.cos((hour - 15) / 24 * 2 * Math.PI) - rain * 7;
}
// metres above which snow lies on this day at this latitude
export const snowLine = (date, lat) => { const L = CL.SNOWLINE; return by(L.m, dayOfYear(date)) - (lat - L.lat) * L.per; };
// the day of the year the snow leaves this height
export function meltDay(lat, eleM) { const L = CL.SNOWLINE, y = eleM + (lat - L.lat) * L.per; for (let n = 60; n < 225; n += 3) if (by(L.m, n) > y) return n; return 225; }
// 0..1 amounts of bare branches, fresh spring green, autumn colour and snow on the ground; green grass, flowers; line: the snow line in metres
export function season(date, lat, eleM) {
  const n = dayOfYear(date), melt = meltDay(lat, eleM), spring = n - ((lat - 39) * 2.5 + (eleM - 2900) / 100 * 2.2), fall = n + (lat - 39) * 1.6 + (eleM - 2900) / 100 * 1.1;
  const bare = Math.max(clamp((150 - spring) / 12), clamp((fall - 284) / 14)), fresh = clamp((spring - 142) / 10) * clamp((184 - spring) / 20), autumn = clamp((fall - 256) / 14) * clamp((298 - fall) / 12);
  const line = snowLine(date, lat), snow = ease(line - 170, line + 260, eleM), g = CL.ground(n, lat, eleM, melt);
  return { bare: n < 45 || n > 345 ? 1 : bare, fresh, autumn, snow, line, green: g.green * (1 - snow), flower: g.flower * (1 - snow), bloom: 0, early: n < 152, winter: n > 334 || n < 75 };
}
export const seasonName = (s) => (s.snow > 0.4 ? (s.winter ? 'Winter' : 'Snowbound') : s.snow > 0.08 ? 'Snow patches' : s.autumn > 0.3 ? 'Autumn colour' : s.winter ? 'Winter' : s.flower > 0.4 ? 'Wildflowers' : s.green > 0.5 ? (s.fresh > 0.3 ? 'Spring' : 'Summer') : s.early ? 'Dry spring' : s.bare > 0.5 ? 'Late autumn' : 'Dry summer');

export function warnings(route, start, mpd, total, days = Math.ceil(total / mpd), north = null) { return TRAIL.warnings({ route, start, mpd, total, days, north, dateFor, fmt: fmtDate, HF, md: (d) => (d.getUTCMonth() + 1) * 100 + d.getUTCDate() }); }
