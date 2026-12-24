// The real land beside the trail, streamed in pieces made by tools/real/ (see its README):
//   data/land/NNN.bin  5 km of trail each: 1 m USGS lidar thinned to 3 m cells within 60 m of the path, every tree crown with its height and kind,
//                      what covers the ground and its colour from the air; then 22 m ground with forest height, habitat, colour and water to 1.4 km
//   data/far/x_y.bin   110 m ground with habitat, and a 55 m colour picture, to 20 km
//   data/hz/x_y.bin    the horizon: 0.005 degree ground with colour, one degree a file, to 175 km
// Everything answers NaN, null or -1 where nothing is loaded.
import { file, lerp } from './util.js';
import META from '../data/trail.json';

export const SEC = 5000, NT = 24;                                   // metres of trail in a file; number of tree kinds
export const HAB = ['none', 'creosote', 'mojave', 'chihua', 'sagescrub', 'chaparral', 'montchap', 'pj', 'oak', 'ponderosa', 'mixedcon', 'redfir', 'sierralodge', 'mtnhem', 'rainforest', 'eastcasc', 'lodgepole', 'sprucefir', 'parkland', 'dougfir', 'aspen', 'limber', 'sagebrush', 'saltbush', 'mtnshrub', 'tundra', 'rock', 'meadow', 'wetmeadow', 'riparian', 'grassland', 'lava', 'ice', 'town', 'farm', 'water', 'playa'];
export const H = Object.fromEntries(HAB.map((n, i) => [n, i]));
const FT = 16, FF = FT * FT, FLA = 0.000027, FLO = 0.000036, MLA = 0.0002, MLO = 0.00026, GT = 50, GLA = 0.001, GLO = 0.0013;
export { MLA, MLO, GLA, GLO };
const K = (x, y) => x * 4194304 + y;                                 // (x is negative here, so never clashes)
const fine = new Map(), mid = new Map(), far = new Map();            // tile key -> tile
const secs = new Map(), farF = new Map(), hzF = new Map(), busy = new Map();
export const land = { on: true, onload: null, onfar: null, onhz: null, count: 0, failed: 0 };

const [FARS, HZS] = __TILES__.split('|').map((l) => new Set(l.split(' ')));                    // the tiles that exist (there is no land data beyond the border or out at sea)
const unz = async (r) => new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
async function fetchBin(path) {
  const r = await fetch(file(path)); if (!r.ok) throw new Error(path + ' ' + r.status); const u = await unz(r), dv = new DataView(u.buffer), n = dv.getUint32(4, true);
  return { u, n, head: u[0] === 72 ? null : JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + n))), o: 8 + n };
}
// heights are stored as the error of a plane guess, low bytes first, then high bytes
function unplane(out, n, T) { for (let k = 0; k < n; k++) { const a = out.subarray(k * T * T, (k + 1) * T * T); for (let x = 1; x < T; x++) a[x] += a[x - 1]; for (let y = 1; y < T; y++) { a[y * T] += a[(y - 1) * T]; for (let x = 1; x < T; x++) a[y * T + x] += a[y * T + x - 1] + a[(y - 1) * T + x] - a[(y - 1) * T + x - 1]; } } return out; }
function heights(u, o, n, T) { const tot = n * T * T, out = new Int16Array(tot); for (let i = 0; i < tot; i++) { const z = u[o + i] | (u[o + tot + i] << 8); out[i] = (z >>> 1) ^ -(z & 1); } return unplane(out, n, T); }
const bytes = (u, o, n, T) => { const a = new Int16Array(n * T * T); for (let i = 0; i < a.length; i++) a[i] = (u[o + i] << 24) >> 24; return unplane(a, n, T); };
const ints = (u, o, n) => new Int32Array(u.slice(o, o + n * 4).buffer);
function put(map, k, t) { const h = map.get(k); if (h) { h.refs++; return k; } t.refs = 1; map.set(k, t); return k; }
const drop = (map, k) => { const h = map.get(k); if (h && --h.refs <= 0) map.delete(k); };
const c8 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

function parse(i, { u, head: h, o }) {
  const { nf, nm, nt, ns, nx, nw } = h, S = { i, h, f: [], m: [] }, fx = ints(u, o, nf), fy = ints(u, o += nf * 4, nf), mx = ints(u, o += nf * 4, nm), my = ints(u, o += nm * 4, nm); o += nm * 4;
  const fh = heights(u, o, nf, FT); o += nf * FF * 2; const take = (n) => u.subarray(o, o += n), cov = take(nf * 64), gl = take(nf * 64), gh = take(nf * 64), cnt = take(nf), tx = take(nt), ty = take(nt), th = take(nt), tk = take(nt);
  const mh = heights(u, o, nm, FT); o += nm * FF * 2; const mc = take(nm * FF), mk = take(nm * FF), yy = bytes(u, o, nm, FT); o += nm * FF; const cb = bytes(u, o, nm, 8); o += nm * 64; const cr = bytes(u, o, nm, 8); o += nm * 64;
  const wt = new Map(), wi = take(nw * 2); for (let k = 0; k < nw; k++) wt.set(wi[k * 2] | (wi[k * 2 + 1] << 8), take(FF));
  S.rock = u.slice(o, o += ns); S.cove = new Int8Array(u.slice(o, o += ns).buffer); S.hab = u.slice(o, o += ns); S.tint = u.slice(o, o += ns * 3); S.shrub = u.slice(o, o += ns); S.burn = u.slice(o, o += ns); S.mix = u.slice(o, o += nx * NT); S.nx = nx;
  let q = 0;
  for (let k = 0; k < nf; k++) {
    q += cnt[k]; const a = q - cnt[k], key = K(fx[k], fy[k]); if (fine.has(key)) { put(fine, key); S.f.push(key); continue; }
    const hh = new Float32Array(FF), g = new Uint16Array(64); for (let j = 0; j < FF; j++) hh[j] = h.b + fh[k * FF + j] * 0.1; for (let j = 0; j < 64; j++) g[j] = gl[k * 64 + j] | (gh[k * 64 + j] << 8);
    S.f.push(put(fine, key, { h: hh, c: cov.slice(k * 64, (k + 1) * 64), g, tx: tx.slice(a, q), ty: ty.slice(a, q), th: th.slice(a, q), tk: tk.slice(a, q) }));
  }
  for (let k = 0; k < nm; k++) {
    const key = K(mx[k], my[k]); if (mid.has(key)) { put(mid, key); S.m.push(key); continue; }
    const rgb = new Uint8Array(FF * 3), hh = new Float32Array(FF); for (let j = 0; j < FF; j++) { const c = (j >> 5) * 8 + ((j & 15) >> 1) + k * 64, Y = yy[k * FF + j] * 3, B = cb[c] * 3, R = cr[c] * 3; rgb[j * 3] = c8(Y + 1.402 * R); rgb[j * 3 + 1] = c8(Y - 0.344 * B - 0.714 * R); rgb[j * 3 + 2] = c8(Y + 1.772 * B); hh[j] = mh[k * FF + j] * 0.5; }
    S.m.push(put(mid, key, { h: hh, c: mc.slice(k * FF, (k + 1) * FF), k: mk.slice(k * FF, (k + 1) * FF), rgb, w: wt.has(k) ? wt.get(k).slice() : null }));
  }
  secs.set(i, S); return S;
}
function load(i) {
  if (secs.has(i)) return Promise.resolve(secs.get(i)); if (busy.has(i)) return busy.get(i);
  const p = fetchBin(`data/land/${String(i).padStart(3, '0')}.bin`).then((b) => { busy.delete(i); const S = parse(i, b); land.count++; land.onload?.(S.h.s0, S.h.s0 + SEC, S); return S; }, () => { land.failed++; setTimeout(() => busy.delete(i), 15000); return null; });
  busy.set(i, p); return p;
}
const NSEC = Math.ceil(META.total * 1609.344 / SEC), at = (s) => Math.max(0, Math.min(NSEC - 1, Math.floor(s / SEC)));
export const FARX = GLO * GT * 4, FARY = GLA * GT * 4;               // degrees a far file covers
// keep the pieces round this point loaded; resolves when they are in
export function want(s, lat, lon, reach = 2600) {
  if (!land.on) return Promise.resolve(); const a = at(s - reach), b = at(s + reach), L = [];
  for (let i = a; i <= b; i++) L.push(load(i));
  for (const [i, S] of secs) if (i < a || i > b) { S.f.forEach((k) => drop(fine, k)); S.m.forEach((k) => drop(mid, k)); secs.delete(i); }
  if (lat) {
    const fx = Math.floor(lon / FARX), fy = Math.floor(lat / FARY);
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) L.push(loadFar(fx + x, fy + y));
    for (const [k, F] of farF) if (Math.max(Math.abs(F.x - fx), Math.abs(F.y - fy)) > 2) { F.keys.forEach((q) => far.delete(q)); F.pic?.close?.(); farF.delete(k); }
    const hx = Math.floor(lon), hy = Math.floor(lat); for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) L.push(loadHz(hx + x, hy + y));
    for (const [k, F] of hzF) if (Math.abs(F.x - hx) > 3 || Math.abs(F.y - hy) > 3) { F.pic?.close?.(); hzF.delete(k); }
  }
  return Promise.all(L);
}
const pic = (u) => createImageBitmap(new Blob([u], { type: 'image/webp' })).catch(() => null);
function loadFar(x, y) {
  const id = x + '_' + y; if (farF.has(id)) return farF.get(id).wait; if (!FARS.has(id)) return; const F = { x, y, keys: [], pic: null };
  F.wait = fetchBin(`data/far/${id}.bin`).then(async ({ u, head: { n, c }, o }) => {
    const tx = ints(u, o, n), ty = ints(u, o + n * 4, n); o += n * 8; const h = heights(u, o, n, GT), G = GT * GT; o += n * G * 2; const k0 = o; o += n * G; F.pic = await pic(u.slice(o, o + c));
    for (let k = 0; k < n; k++) { const q = K(tx[k], ty[k]); far.set(q, { h: h.subarray(k * G, (k + 1) * G), k: u.slice(k0 + k * G, k0 + (k + 1) * G) }); F.keys.push(q); } F.ok = true; land.onfar?.(F);
  }, () => {}); farF.set(id, F); return F.wait;
}
function loadHz(x, y) {
  const id = x + '_' + y; if (hzF.has(id)) return hzF.get(id).wait; if (!HZS.has(id)) return; const F = { x, y, h: null, pic: null };
  F.wait = fetchBin(`data/hz/${id}.bin`).then(async ({ u, n, o }) => { F.h = heights(u, o, 1, 200); F.pic = await pic(u.slice(8, 8 + n)); land.onhz?.(F); }, () => {}); hzF.set(id, F); return F.wait;
}
export const farFile = (x, y) => farF.get(x + '_' + y), hzFile = (x, y) => hzF.get(x + '_' + y);
export const ready = (s) => secs.has(at(s));
const sec = (s) => secs.get(at(s));

function bil(map, T, q, dla, dlo, lat, lon) {
  const gx = lon / dlo, gy = lat / dla, x = Math.floor(gx), y = Math.floor(gy), fx = gx - x, fy = gy - y, tx = Math.floor(x / T), ty = Math.floor(y / T), a = map.get(K(tx, ty)); if (!a) return NaN;
  const i = x - tx * T, j = y - ty * T; let v00 = a.h[j * T + i], v10, v01, v11;
  if (i < T - 1 && j < T - 1) { v10 = a.h[j * T + i + 1]; v01 = a.h[(j + 1) * T + i]; v11 = a.h[(j + 1) * T + i + 1]; }
  else { const g = (X, Y) => { const t = map.get(K(Math.floor(X / T), Math.floor(Y / T))); return t ? t.h[(Y - Math.floor(Y / T) * T) * T + X - Math.floor(X / T) * T] : NaN; }; v10 = g(x + 1, y); v01 = g(x, y + 1); v11 = g(x + 1, y + 1); }
  return ((v00 + (v10 - v00) * fx) * (1 - fy) + (v01 + (v11 - v01) * fx) * fy) * q;
}
export const fineH = (lat, lon) => bil(fine, FT, 1, FLA, FLO, lat, lon);
export const midH = (lat, lon) => bil(mid, FT, 1, MLA, MLO, lat, lon);
export const farH = (lat, lon) => bil(far, GT, 2, GLA, GLO, lat, lon);
export function hzH(lat, lon) {
  const gx = lon * 200, gy = lat * 200, x = Math.floor(gx), y = Math.floor(gy), fx = gx - x, fy = gy - y, g = (X, Y) => { const tx = Math.floor(X / 200), ty = Math.floor(Y / 200), t = hzF.get(tx + '_' + ty); return t?.h ? t.h[(Y - ty * 200) * 200 + X - tx * 200] : NaN; };
  return ((g(x, y) * (1 - fx) + g(x + 1, y) * fx) * (1 - fy) + (g(x, y + 1) * (1 - fx) + g(x + 1, y + 1) * fx) * fy) * 2;
}
const cell = (map, T, dla, dlo, lat, lon, f) => { const x = Math.floor(lon / dlo), y = Math.floor(lat / dla), t = map.get(K(Math.floor(x / T), Math.floor(y / T))); return t ? t[f][(y - Math.floor(y / T) * T) * T + x - Math.floor(x / T) * T] : -1; };
export const canopy = (lat, lon) => cell(mid, FT, MLA, MLO, lat, lon, 'c');           // height of the forest there, metres
const kv = (lat, lon) => cell(mid, FT, MLA, MLO, lat, lon, 'k');
export const cover = (lat, lon) => { const v = kv(lat, lon); return v < 0 ? -1 : v & 63; };            // habitat number there (HAB)
export const density = (lat, lon) => { const v = kv(lat, lon); return v < 0 ? -1 : [0.08, 0.25, 0.47, 0.75][v >> 6]; };      // share of the ground under plants
// colour of the land from the air, 0..255 sRGB, smooth across the 22 m cells
export function rgbAt(lat, lon, out) {
  const gx = lon / MLO - 0.5, gy = lat / MLA - 0.5, x = Math.floor(gx), y = Math.floor(gy), fx = gx - x, fy = gy - y; let r = 0, g = 0, b = 0, w = 0;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const X = x + i, Y = y + j, tx = Math.floor(X / FT), ty = Math.floor(Y / FT), t = mid.get(K(tx, ty)); if (!t) continue; const o = ((Y - ty * FT) * FT + X - tx * FT) * 3, q = (i ? fx : 1 - fx) * (j ? fy : 1 - fy); r += t.rgb[o] * q; g += t.rgb[o + 1] * q; b += t.rgb[o + 2] * q; w += q; }
  if (w < 0.01) return null; out[0] = r / w; out[1] = g / w; out[2] = b / w; return out;
}
// 0 on land to 1 on open water, smooth, following the mapped shorelines
export function waterK(lat, lon) {
  const gx = lon / MLO - 0.5, gy = lat / MLA - 0.5, x = Math.floor(gx), y = Math.floor(gy), fx = gx - x, fy = gy - y, w = (i, j) => { const tx = Math.floor(i / FT), ty = Math.floor(j / FT), t = mid.get(K(tx, ty)); return t?.w ? t.w[(j - ty * FT) * FT + i - tx * FT] / 255 : 0; };
  const a = w(x, y), b = w(x + 1, y), c = w(x, y + 1), d = w(x + 1, y + 1); return a + b + c + d ? (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy : 0;
}
export const farCover = (lat, lon) => cell(far, GT, GLA, GLO, lat, lon, 'k');
// the ground's colour out there, read from the picture of the land from the air (only made readable once somebody flies that far)
export function rgbFar(lat, lon, out) {
  const u = lon / FARX, v = lat / FARY, x = Math.floor(u), y = Math.floor(v), F = farF.get(x + '_' + y); if (!F?.pic) return null;
  if (!F.px) { const c = document.createElement('canvas'); c.width = F.pic.width; c.height = F.pic.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(F.pic, 0, 0); F.pw = c.width; F.ph = c.height; F.px = g.getImageData(0, 0, c.width, c.height).data; }
  const gx = Math.max(0, Math.min(F.pw - 1.001, (u - x) * F.pw - 0.5)), gy = Math.max(0, Math.min(F.ph - 1.001, (1 - (v - y)) * F.ph - 0.5)), i = Math.floor(gx), j = Math.floor(gy), a = gx - i, b = gy - j, o = (j * F.pw + i) * 4, w = F.pw * 4, P = F.px;
  for (let c = 0; c < 3; c++) out[c] = (P[o + c] * (1 - a) + P[o + 4 + c] * a) * (1 - b) + (P[o + w + c] * (1 - a) + P[o + w + 4 + c] * a) * b; return out;
}
// what grows beyond the 22 m cells, from the 110 m map (birds fly there): habitat number, or -1 where nothing is known; and about how tall its trees are
export const farHab = (lat, lon) => { const v = farCover(lat, lon); return v < 0 ? -1 : v & 63; };
const TALLS = { pj: 4, oak: 8, ponderosa: 18, mixedcon: 22, redfir: 24, sierralodge: 14, mtnhem: 15, rainforest: 30, eastcasc: 19, lodgepole: 14, sprucefir: 15, parkland: 6, dougfir: 20, aspen: 12, limber: 7 };
export const farCanopy = (h, lat, lon) => { const t = TALLS[HAB[h]] || 0; return t && t * (0.85 + 0.25 * Math.sin(lat * 900) * Math.cos(lon * 700)); };
const small = (lat, lon) => { const gx = lon / (FT * FLO), gy = lat / (FT * FLA), x = Math.floor(gx), y = Math.floor(gy), t = fine.get(K(x, y)); return t ? [t, Math.floor((gy - y) * 8) * 8 + Math.floor((gx - x) * 8)] : null; };
// ground right beside the trail: class (0 woods 1 grass 2 bare or rock 3 water 4 shrubs) * 32 + canopy height (woods) or how much of it plants cover (0..31), or -1
export function ground(lat, lon) { const v = small(lat, lon); return v ? v[0].c[v[1]] : -1; }
// the colour of bare ground there (6 m cells), 0..255 sRGB, smoothed
export function soilAt(lat, lon, out) {
  const cx = lon / (2 * FLO) - 0.5, cy = lat / (2 * FLA) - 0.5, x = Math.floor(cx), y = Math.floor(cy), fx = cx - x, fy = cy - y; let r = 0, g = 0, b = 0, w = 0;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const X = x + i, Y = y + j, tx = Math.floor(X / 8), ty = Math.floor(Y / 8), t = fine.get(K(tx, ty)); if (!t) continue; const v = t.g[(Y - ty * 8) * 8 + X - tx * 8], q = (i ? fx : 1 - fx) * (j ? fy : 1 - fy); r += (v >> 11) * 8.2 * q; g += ((v >> 5) & 63) * 4.05 * q; b += (v & 31) * 8.2 * q; w += q; }
  if (w < 0.01) return null; out[0] = r / w; out[1] = g / w; out[2] = b / w; return out;
}
// every tree the canopy map shows inside this box: fn(lat, lon, height, kind)
export function trees(la0, lo0, la1, lo1, fn) {
  for (let x = Math.floor(lo0 / (FT * FLO)); x <= Math.floor(lo1 / (FT * FLO)); x++) for (let y = Math.floor(la0 / (FT * FLA)); y <= Math.floor(la1 / (FT * FLA)); y++) {
    const t = fine.get(K(x, y)); if (!t) continue; const n = t.tx.length;
    for (let j = 0; j < n; j++) { const lo = (x + (t.tx[j] + 0.5) / 128) * FT * FLO, la = (y + (t.ty[j] + 0.5) / 128) * FT * FLA; if (lo >= lo0 && lo < lo1 && la >= la0 && la < la1) fn(la, lo, t.th[j], t.tk[j]); }
  }
}
const ix = (S, s) => Math.max(0, Math.min(S.hab.length - 1, Math.floor((s - S.h.s0) / 20))), st = (f, s) => { const S = sec(s); return S ? S[f][ix(S, s)] : null; };
export const rockAt = (s) => st('rock', s), coveAt = (s) => st('cove', s), habAt = (s) => st('hab', s), shrubAt = (s) => st('shrub', s);
export const burnAt = (s) => { const v = st('burn', s); return v ? v - 1 : v === null ? null : -1; };          // years since the last fire, or -1
export const fireAt = (s) => { const y = burnAt(s); if (y === null || y < 0) return null; const f = sec(s).h.fires?.find((q) => q[0] === 2026 - y); return { year: 2026 - y, name: f ? f[1] : '' }; };
// colour of the soil along the path, 0..255 sRGB
export function tintAt(s, out) { const S = sec(s); if (!S) return null; const u = Math.max(0, Math.min(S.hab.length - 1.001, (s - S.h.s0) / 20 - 0.5)), i = Math.floor(u), f = u - i, n = S.hab.length; for (let c = 0; c < 3; c++) out[c] = lerp(S.tint[c * n + i], S.tint[c * n + Math.min(n - 1, i + 1)], f); return out; }
// the share of each kind of tree in these woods (0..1 each)
export function mixAt(s) { const S = sec(s); if (!S) return null; const k = Math.max(0, Math.min(S.nx - 1, Math.floor((s - S.h.s0) / 200))), o = []; for (let i = 0; i < NT; i++) o.push(S.mix[k * NT + i] / 255); return o; }
