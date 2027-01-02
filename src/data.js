// Real trail data: the official centerline and mile markers (PCTA / CDTC), and the lidar land in src/land.js.
import META from '../data/trail.json';
import FEAT from '../data/features.json';
import * as LAND from './land.js';
META.shelters = META.camps || []; META.landmarks ||= []; META.vistas ||= [];      // the engine calls every camp a shelter
export { META, FEAT };
export const MI = 1609.344;
export const TOTAL_M = META.total * MI;

async function gunzip(b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const s = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

let LAT, LON, ELE;
export async function loadData(B) {
  const path = await gunzip(B.path);
  // one point every META.step (5) metres: second differences of latitude, longitude (1e-6 degrees) and height (5 cm)
  const n = META.n; LAT = new Float64Array(n); LON = new Float64Array(n); ELE = new Float32Array(n);
  [LAT, LON, ELE].forEach((A, q) => { const o = q * 2 * n, k = q === 2 ? 20 : 1e6; let v = META.base[q], d = 0; for (let i = 0; i < n; i++) { const z = path[o + i] | (path[o + n + i] << 8); d += (z >>> 1) ^ -(z & 1); v += d; A[i] = v / k; } });
}

const idx = (s) => Math.max(0, Math.min(META.n - 1.001, s / META.step));
function cr(A, s) { // Catmull-Rom
  const x = idx(s), i = Math.floor(x), t = x - i, n = META.n - 1;
  const p0 = A[Math.max(0, i - 1)], p1 = A[i], p2 = A[Math.min(n, i + 1)], p3 = A[Math.min(n, i + 2)];
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}
export const latAt = (s) => cr(LAT, s);
export const lonAt = (s) => cr(LON, s);
export const eleAt = (s) => cr(ELE, s);
// metres of real ground per metre of `s`, over s-r .. s+r. The line was smoothed after its points were laid, so they are not evenly spaced: in bends 10-60% too
// close, and at Springer 2.5 times too far apart. Anything that moves a body along the trail must divide by this, or it speeds up and slows down by itself.
export function stretchAt(s, r = 6) {
  const a = Math.max(0, s - r), b = Math.min((META.n - 1.001) * META.step, s + r), n = Math.max(2, Math.ceil((b - a) / 3)), ky = 110950, kx = 111320 * Math.cos(latAt(s) * Math.PI / 180);
  let L = 0, y = latAt(a), x = lonAt(a); for (let i = 1; i <= n; i++) { const q = a + (b - a) * i / n, y1 = latAt(q), x1 = lonAt(q); L += Math.hypot((y1 - y) * ky, (x1 - x) * kx); y = y1; x = x1; }
  return b - a < 1 ? 1 : Math.max(0.12, Math.min(3, L / (b - a)));
}
export const gradeAt = (s) => { const a = Math.max(0, s - 15), b = Math.min((META.n - 1.001) * META.step, s + 15); return (eleAt(b) - eleAt(a)) / Math.max(10, (b - a) * stretchAt((a + b) / 2, (b - a) / 2)); };

// Heights are drawn true to scale: the height of the scene is the real elevation in metres.
export const VEX = 1;
export const rY = (e) => e;             // true elevation -> scene height
export const trueY = (y) => y;          // scene height -> true elevation
let here = 0;                           // elevation of the trail where the hiker is: what the land falls back on where nothing is loaded
const farRaw = (lat, lon) => { let h = LAND.farH(lat, lon); if (h === h) return h; h = LAND.hzH(lat, lon); return h === h ? h : here; };
export function demNear(lat, lon) { const h = LAND.midH(lat, lon); return h === h ? h : farRaw(lat, lon); }
// the 3 m lidar ground beside the trail (NaN away from it)
export const demFine = (lat, lon) => LAND.fineH(lat, lon);
export const demFar = farRaw;

// Local flat frame in metres: x east, z south, y elevation
export const frame = { lat0: 36, lon0: -118, kx: 90000, kz: 110950, id: 0 };
export function setFrame(s) {
  frame.lat0 = latAt(s); frame.lon0 = lonAt(s);
  frame.kx = 111320 * Math.cos(frame.lat0 * Math.PI / 180);
  here = eleAt(s);
  frame.id++;
}
// a frame round a spot away from the trail (a bird that has flown off)
export function setFrameAt(s, lat, lon) { setFrame(s); frame.lat0 = lat; frame.lon0 = lon; frame.kx = 111320 * Math.cos(lat * Math.PI / 180); }
// the nearest point of the whole trail to any place on the map: [metres along it, metres away]
export function nearestS(lat, lon) {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), kz = 110950, d2 = (i) => ((LON[i] - lon) * kx) ** 2 + ((LAT[i] - lat) * kz) ** 2; let b = 0, bd = 1e18; for (let i = 0; i < META.n; i += 40) { const d = d2(i); if (d < bd) { bd = d; b = i; } }
  for (let i = Math.max(0, b - 40), e = Math.min(META.n - 1, b + 40); i <= e; i++) { const d = d2(i); if (d < bd) { bd = d; b = i; } } return [b * META.step, Math.sqrt(bd)];
}
export const latOf = (z) => frame.lat0 - z / frame.kz;
export const lonOf = (x) => frame.lon0 + x / frame.kx;
// a footbridge is straight where the mapped line bends: while on it, everybody walks the deck (bridges.js). Without this the walker stepped off the side halfway (AT-30)
export const decks = [];
// where the way is only as wide as its boards (a boardwalk, a footbridge): [from, to, half the width], metres along the trail, filled by bridges.js.
// lane(s, off): how far to the side of the path somebody may really walk there. Everybody but you used to walk beside the boards, in the bog (AT-51)
export const narrow = [];
export function addNarrow(list) { narrow.length = 0; narrow.push(...list.filter((q) => q[2] < 1.3).sort((a, b) => a[0] - b[0])); }
export function lane(s, off) {
  let a = 0, b = narrow.length; while (a < b) { const c = (a + b) >> 1; if (narrow[c][0] < s + 4) a = c + 1; else b = c; }
  let room = Math.abs(off); for (let i = a - 1; i >= 0 && i > a - 5; i--) { const [s0, s1, half] = narrow[i]; room = Math.min(room, Math.max(0, half - 0.16) + Math.max(0, s0 - s - 1, s - s1 - 1) * 0.35); }
  return Math.sign(off) * room;
}
export function pathPos(s, out) {
  out.x = (lonAt(s) - frame.lon0) * frame.kx;
  out.z = -(latAt(s) - frame.lat0) * frame.kz;
  out.y = eleAt(s);
  for (const k of decks) if (s > k.s0 && s < k.s1 && k.frame === frame.id) { const u = (s - k.s0) / (k.s1 - k.s0) * (k.P.length - 1), i = Math.floor(u), a = k.P[i], b = k.P[i + 1]; out.x = a.x + (b.x - a.x) * (u - i); out.z = a.z + (b.z - a.z) * (u - i); break; }
  return out;
}

export function stateAt(mi) {
  let s = META.states[0][1];
  for (const [m, st] of META.states) if (mi >= m) s = st; else break;
  return s;
}
