// Terrain (four levels: detailed ground, 1.2 km, 19 km, horizon), streamed vegetation and distant trees.
import * as THREE from 'three';
import * as D from './data.js';
import { ATM } from './sky.js';
import { makeMaterials, bakeTrees, impostorMaterial, uHole, uHoleB, uGndR, uEdgeR, uImp, uOpen, uRock, VISTA, VIEWS } from './materials.js';
export { uHoleB, uOpen };
import * as LAND from './land.js';
import { treadAt } from './bridges.js';
import { HABS, SHRUB } from './habitat.js';
import { rockType, treadSoil } from './trail/country.js';
import { makeFlora } from './flora.js';
import { makeVista } from './vista.js';
import { waterLevel } from './water.js';
import { rng, hash2, noise2, clamp, lerp, smooth } from './util.js';

const CH = 24, VN0 = 17, HALF_B = 1200, CELL_B = 12, FAR_HALF = 18600, CURVE = 14.8e6;
// r: how far real plants are grown (m); lod: stretches the distances at which plants change to simpler versions; imp: density of the distant woods, impR: how far they reach
export const QUALITY = {
  low: { r: 62, ground: 32, density: 0.62, imp: 0.5, impR: 520, brush: 170, lod: 0.82, shadow: 1024, pr: 1.25, msaa: 0, det: 0 },
  med: { r: 84, ground: 48, density: 0.85, imp: 0.85, impR: 700, brush: 210, lod: 0.92, shadow: 1536, pr: 1.35, msaa: 2, det: 1 },
  high: { r: 108, ground: 66, density: 1, imp: 1.1, impR: 900, brush: 260, lod: 1.15, shadow: 2048, pr: 1.8, msaa: 4, det: 1 },
  // Ultra: for flagship phones and gaming PCs. Wider and denser woods (pack < 1 packs the scatter grids tighter), finer terrain mesh (vn),
  // 4K sun shadows over a wider box, volumetric fog and light shafts, sharper AO and soft focus (see post.js), sun flare.
  ultra: { r: 132, ground: 100, density: 1.25, imp: 1.6, impR: 1100, brush: 330, lod: 1.7, shadow: 4096, pr: 2.2, msaa: 4, ultra: true, vn: 25, pack: 0.86, shadowExt: 42, det: 2 }
};

/* ---------- where is the trail? ---------- */
const HS = 24;
let hash = new Map(), pts = [], win = { a: 0, b: 0, frame: -1 };
const key = (i, j) => i * 100003 + j;
export function buildPathIndex(s) {
  const a = Math.max(0, s - 3200), b = Math.min(D.TOTAL_M, s + 3200);
  hash = new Map(); pts = []; win = { a, b, frame: D.frame.id, s };
  const p = {};
  for (let u = a; u <= b + 3; u += 4) {
    D.pathPos(Math.min(u, D.TOTAL_M), p);
    const k = pts.length;
    pts.push({ x: p.x, y: p.y, z: p.z, s: u });
    const h = key(Math.floor(p.x / HS), Math.floor(p.z / HS));
    let l = hash.get(h); if (!l) hash.set(h, l = []); l.push(k);
  }
}
export function needsPathIndex(s) { return win.frame !== D.frame.id || Math.abs(s - win.s) > 900; }
const near = { d: 0, side: 0, y: 0, s: 0, x: 0, z: 0 };
export function nearest(x, z, R) {
  const i = Math.floor(x / HS), j = Math.floor(z / HS), n = Math.ceil(R / HS);
  let best = R * R, bk = -1;
  for (let ring = 0; ring <= n; ring++) {
    if (bk >= 0 && (ring - 1) * HS * (ring - 1) * HS > best) break;
    for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== ring) continue;
      const l = hash.get(key(i + a, j + b)); if (!l) continue;
      for (const k of l) { const p = pts[k], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bk = k; } }
    }
  }
  if (bk < 0) return null;
  let found = false;
  for (const k of [bk - 1, bk]) {
    const p = pts[k], q = pts[k + 1]; if (!p || !q) continue;
    const dx = q.x - p.x, dz = q.z - p.z, L = dx * dx + dz * dz || 1;
    const t = clamp(((x - p.x) * dx + (z - p.z) * dz) / L, 0, 1);
    const cx = p.x + dx * t, cz = p.z + dz * t, d = Math.hypot(x - cx, z - cz);
    if (!found || d < near.d) {
      found = true; near.d = d; near.side = (dx * (z - cz) - dz * (x - cx)) > 0 ? 1 : -1;   // +1 = right of travel
      near.y = lerp(p.y, q.y, t); near.s = lerp(p.s, q.s, t); near.x = cx; near.z = cz;
    }
  }
  return found ? near : null;
}

/* ---------- ground height ---------- */
let meshing = false;                                 // true while terrain meshes are built: solid structures (Fontana Dam) keep the drawn ground well under their deck
export const farBed = { fn: null };                  // lowers the distant terrain under big lakes (src/fontana.js)
export const clears = [];                            // where a camp keeps ferns and brush away {x,z,r}; the ground and the trees are left alone (wildcamp.js)
export const pads = [];                              // flattened shelter sites {x,z,y,r}
const demXZ = (x, z) => D.demNear(D.latOf(z), D.lonOf(x));
const deepK = (la, lo) => Math.min(LAND.waterK(la + 0.0002, lo), LAND.waterK(la - 0.0002, lo), LAND.waterK(la, lo + 0.00026), LAND.waterK(la, lo - 0.00026));      // 1 a good way out from the shore
export function groundH(x, z, info) {
  const la = D.latOf(z), lo = D.lonOf(x); let h = D.demNear(la, lo);
  const n = nearest(x, z, 160), ns = n ? n.s : -1, ny = n ? n.y : 0;      // (kept: a pad's shape may call nearest() too, which reuses the same object)
  let d = 999, side = 0; const wet = smooth(0.3, 0.75, LAND.waterK(la, lo));       // under water the bed is smooth and lies about a metre down
  if (n) {
    d = n.d; side = n.side;
    const nf = D.demFine(D.latOf(n.z), D.lonOf(n.x)), real = nf === nf; let k = 1;                 // real: the lidar ground is loaded here
    if (real && d < 60) { let f = D.demFine(la, lo); if (f === f) { if (wet > 0) f = Math.min(f, f + (h + 0.4 - f) * wet);      // (over a river the lidar sometimes caught the bridge)
      const w = 1 - smooth(42, 60, d); h = lerp(h, f, w); k = 1 - w * 0.72; } }
    const gap = n.y - nf;                                             // a path well above the measured ground is on a bridge: the banks stay as they are
    h += real ? gap * (1 - smooth(1.2, 2.6, gap)) * (1 - smooth(3, 26, d)) : (n.y - demXZ(n.x, n.z)) * (1 - smooth(10, 150, d));
    const rough = (noise2(x * 0.16, z * 0.16) - 0.5) * 1.5 + (noise2(x * 0.55, z * 0.55) - 0.5) * 0.35;
    const sunk = wet * Math.max(smooth(5, 14, d), real ? smooth(1.2, 2.6, gap) : 0);
    h += rough * smooth(1.3, 8, d) * k * (1 - sunk) - sunk * (1.1 + (wet > 0.96 ? deepK(la, lo) * 2.4 : 0));                              // small bumps the 3 m cells cannot hold
    h += Math.min(Math.max(d - 0.9, 0), 2.5) * 0.16 * noise2(x * 0.07, z * 0.07);      // sunken tread
    const high = meshing && real ? smooth(1.2, 2.6, gap) : 0;                       // the drawn ground does not climb up to a high deck
    h = lerp(lerp(n.y, h, high) + (noise2(x * 1.3, z * 1.3) - 0.5) * 0.07, h, smooth(0.6, 3.2, d));
    h -= 0.09 * (1 - smooth(0.35, 0.95, d));
  } else {
    h += (noise2(x * 0.02, z * 0.02) - 0.5) * 0.8 * (1 - wet) - wet * (1.1 + (wet > 0.96 ? deepK(la, lo) * 2.4 : 0));
  }
  for (const p of pads) {
    if (p.shape) { h = (meshing && p.under ? p.under : p.shape)(x, z, h); continue; }   // creek beds sink the ground to the water
    if (p.carve) { h -= p.carve(x, z); continue; }   // cliffs cut below a viewpoint
    if (p.clear) continue;                      // cleared of plants only
    const q = Math.hypot(x - p.x, z - p.z);
    if (q < p.r + 7) h = lerp(p.y, h, p.keep && d < 6 ? Math.max(smooth(p.r, p.r + 7, q), 1 - smooth(1.6, 6, d)) : smooth(p.r, p.r + 7, q));      // keep: the trail holds its own level past a camp
  }
  if (info) { info.d = d; info.side = side; info.s = ns; info.y = n ? ny : h; }
  return h;
}

// water under your feet: { depth, y (its surface), sd } — creeks first, then lakes and rivers
const DRY = { depth: 0, y: -1e9, sd: 99 };
export function waterAt(x, z) {
  for (const p of pads) if (p.wetAt) { const y = p.wetAt(x, z); if (y !== null) { const h = groundH(x, z); return y > h ? { depth: y - h, y, sd: -4 } : DRY; } }
  const la = D.latOf(z), lo = D.lonOf(x); if (LAND.waterK(la, lo) < 0.25) return DRY; const y = waterLevel(D, x, z); if (!(y === y)) return DRY; const h = groundH(x, z); return y > h ? { depth: y - h, y, sd: -4 } : DRY;
}

/* ---------- colour of the land from the air ---------- */
const LIN = new Float32Array(256).map((_, i) => Math.pow(i / 255, 2.2)), lin = (v) => LIN[v < 0 ? 0 : v > 255 ? 255 : v | 0], RGB = [0, 0, 0];
const WOODS = LAND.HAB.map((n) => ({ pj: 0.35, oak: 0.7, ponderosa: 0.7, mixedcon: 1, redfir: 1, sierralodge: 0.85, mtnhem: 1, rainforest: 1, eastcasc: 1, lodgepole: 1, sprucefir: 1, parkland: 0.6, dougfir: 1, aspen: 1, limber: 0.4, montchap: 0.1 })[n] || 0);
const BRUSH = LAND.HAB.map((n) => ({ creosote: 0.9, mojave: 0.9, chihua: 0.9, sagescrub: 0.8, chaparral: 0.75, montchap: 0.8, pj: 0.9, sagebrush: 0.65, saltbush: 0.8, mtnshrub: 0.8, limber: 0.6, lava: 0.5, rock: 0.25, oak: 0.5, ponderosa: 0.3 })[n] || 0.1);
// fills c (3 linear colours) and returns [how wooded, how brushy] for a spot of the 22 m land
const LC = [0, 0, 0], LF = [0, 0];
function landColor(lat, lon) {
  let k = LAND.cover(lat, lon); const out = k < 0; if (out) k = LAND.farHab(lat, lon); if (k === LAND.H.water) { LC[0] = 0.03; LC[1] = 0.055; LC[2] = 0.07; LF[0] = LF[1] = 0; return; }
  if (!(out ? LAND.rgbFar : LAND.rgbAt)(lat, lon, RGB)) { RGB[0] = 120; RGB[1] = 116; RGB[2] = 98; } LC[0] = lin(RGB[0]) * 0.92; LC[1] = lin(RGB[1]) * 0.92; LC[2] = lin(RGB[2]) * 0.92;
  if (k < 0) { LF[0] = 0; LF[1] = 0.2; return; } if (out) {      // 110 m cells: blended into each other, or the edge of the woods runs in squares
    const u = lat / LAND.GLA - 0.5, v = lon / LAND.GLO - 0.5, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b; let w = 0, s = 0; for (let i = 0; i < 4; i++) { const q = LAND.farHab((a + (i & 1) + 0.5) * LAND.GLA, (b + (i >> 1) + 0.5) * LAND.GLO), m = (i & 1 ? f : 1 - f) * (i >> 1 ? g : 1 - g); if (q >= 0) { w += WOODS[q] * m; s += BRUSH[q] * m; } }
    LF[0] = w; LF[1] = s * (1 - w); return;
  }
  const t = LAND.canopy(lat, lon); LF[0] = WOODS[k] * (t >= 3 ? 1 : t >= 1 ? 0.45 : 0.12); LF[1] = BRUSH[k] * (1 - LF[0]);
}

function gridGeo(n) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  const idx = new Uint32Array((n - 1) * (n - 1) * 6);
  let k = 0;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
function gridNormals(g, n) {
  const P = g.attributes.position.array, N = g.attributes.normal.array;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const l = (j * n + Math.max(i - 1, 0)) * 3, r = (j * n + Math.min(i + 1, n - 1)) * 3, u = (Math.max(j - 1, 0) * n + i) * 3, d = (Math.min(j + 1, n - 1) * n + i) * 3;
    const sx = (P[r + 1] - P[l + 1]) / (P[r] - P[l]), sz = (P[d + 1] - P[u + 1]) / (P[d + 2] - P[u + 2]);
    const len = Math.hypot(sx, 1, sz), o = (j * n + i) * 3;
    N[o] = -sx / len; N[o + 1] = 1 / len; N[o + 2] = -sz / len;
  }
}

/* ---------- the world ---------- */
// the 24 kinds of tree the land files tell apart (tools/real/packw.py KN): which model grows it, and its tint
const KIND = [
  ['ponderosa', [1, 1, 1]], ['sugarpine', [0.92, 1, 1.02]], ['lodgepole', [1, 1, 0.9]], ['whitebark', [1.15, 1.08, 1.0]], ['ponderosa', [0.95, 1.06, 1.12]], ['pinyon', [1.05, 1.02, 1.05]], ['juniper', [1.04, 1, 0.96]], ['cedar', [1.08, 1.05, 0.82]], ['cedar', [0.88, 0.96, 0.84]],
  ['whitefir', [1, 1.06, 1.06]], ['redfir', [0.92, 1, 1.04]], ['spire', [0.86, 0.96, 1.0]], ['spruce', [0.86, 0.96, 1.02]], ['douglas', [0.95, 1.0, 0.86]], ['hemlock', [1, 1.05, 0.88]], ['mtnhemlock', [0.86, 0.95, 1.02]], ['larch', [1, 1, 1]], ['aspen', [1, 1, 1]], ['broad', [1, 1, 1]],
  ['oak', [1, 1, 0.9]], ['liveoak', [0.66, 0.68, 0.56]], ['joshua', [1, 1, 1]], ['snag', [1, 1, 1]], ['mahogany', [0.95, 1, 0.85]]];
const SNAG = 22, JOSHUA = 21, PINES = new Set([0, 1, 2, 3, 4, 5]), FIRS = new Set([7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
const SHADE = [0.15, 0.2, 0.12, 0.15, 0.1, 0.3, 0.2, 0.7, 0.9, 1, 0.8, 1, 1, 0.45, 1, 0.9, 0.05, 0.6, 0.5, 0.35, 0.6, 0, 0, 0.3];       // how readily each grows up in the shade of the others
const SHADOWLESS = new Set(['sward', 'grass', 'drygrass', 'meadow', 'blaze']);
const FLOWERS = ['lupine', 'paintbrush', 'balsamroot', 'beargrass', 'columbine', 'penstemon', 'poppy', 'fireweed'], FLOWER = new Set(FLOWERS);
const COVERS = new Set(['sward', 'grass', 'herb', 'fern', 'evfern', 'stone', 'stick', 'drygrass', 'meadow', ...FLOWERS]);          // only drawn close by
const BROADLEAF = new Set(['oak', 'maple', 'aspen', 'larch', 'bush', 'willow']);
export const CLEAR = { half: 1.1, low: 0.85, high: 2.9 };   // metres the walker needs free of branches
const TALL = ['ponderosa', 'sugarpine', 'lodgepole', 'whitebark', 'pinyon', 'juniper', 'cedar', 'whitefir', 'redfir', 'spire', 'spruce', 'douglas', 'hemlock', 'mtnhemlock', 'larch', 'aspen', 'broad', 'oak', 'sapling', 'liveoak', 'joshua', 'snag', 'mahogany', 'youngfir', 'youngpine', 'krumm', 'bush', 'manzanita', 'ceanothus', 'willow', 'chamise', 'creosote', 'sage', 'yucca', 'sotol', 'ocotillo', 'cholla'];
const CC = new THREE.PerspectiveCamera(), FR = new THREE.Frustum(), SP = new THREE.Sphere();
// add plant i of a packed group to a level's instance buffers (they double in size when full)
const WILD = 4, thinAt = (rho) => 170 / Math.pow(Math.max(rho, 0.02), 0.55);                          // how far off a tree of that rank still stands
const STRIP = 430;                                     // the mapped trees beside the trail stand this far ahead and behind
const OUT = 3, clampN = (v, a, b) => Math.max(a, Math.min(b, v));      // rings of picture-only patches round the grown ones
const WS = 7;                                          // numbers kept per plant: middle x y z, radius, width, height, place in the order
function put(l, g, i) {
  const a0 = l.meshes[0]; if (!a0) return; let cap = a0.instanceMatrix.count;
  if (l.n >= cap) for (const m of l.meshes) { const nm = new Float32Array(cap * 32), nc = new Float32Array(cap * 6); nm.set(m.instanceMatrix.array); nc.set(m.instanceColor.array); m.dispose(); m.instanceMatrix = new THREE.InstancedBufferAttribute(nm, 16); m.instanceColor = new THREE.InstancedBufferAttribute(nc, 3); }
  const M = a0.instanceMatrix.array, C = a0.instanceColor.array, s = g.m, o = l.n * 16, e = i * 16; for (let q = 0; q < 16; q++) M[o + q] = s[e + q];
  C[l.n * 3] = g.t[i * 3]; C[l.n * 3 + 1] = g.t[i * 3 + 1]; C[l.n * 3 + 2] = g.t[i * 3 + 2]; l.n++;
}
function flush(l) {
  const a = l.meshes[0]; if (!a) return;
  l.meshes.forEach((m, j) => { if (j && m.instanceMatrix !== a.instanceMatrix) { m.instanceMatrix = a.instanceMatrix; m.instanceColor = a.instanceColor; } m.count = l.n; m.visible = l.n > 0; });   // bark and leaves share one buffer
  if (l.n) for (const b of [a.instanceMatrix, a.instanceColor]) { b.clearUpdateRanges(); b.addUpdateRange(0, l.n * b.itemSize); b.needsUpdate = true; }
}
const V3 = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();

const TRUNKS = Object.fromEntries(['ponderosa', 'sugarpine', 'lodgepole', 'cedar', 'whitefir', 'redfir', 'spruce', 'douglas', 'hemlock', 'mtnhemlock', 'larch', 'aspen', 'broad', 'oak', 'snag'].map((n) => [n, 1]));
function trunkR(v) { const a = []; const P = v.lods[0][0].geo.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0.9 && P.getY(i) < 2.6) a.push(Math.hypot(P.getX(i), P.getZ(i))); a.sort((x, y) => x - y); return a.length > 6 ? a[Math.floor(a.length * 0.3)] : 0; }

const DENSE = new Set(['chaparral', 'montchap', 'sagebrush', 'sagescrub'].map((n) => LAND.H[n])), d2Bush = (h) => DENSE.has(h);

// something that never moves: three need not work out its place again every frame
const fixed = (m) => { m.updateMatrix(); m.matrixAutoUpdate = false; m.matrixWorldNeedsUpdate = true; return m; };
const markTint = (x, z) => { const a = hash2(Math.round(x * 7), Math.round(z * 7)), b = hash2(Math.round(x * 7) + 5, Math.round(z * 7)); return [0.78 + a * 0.4, 0.82 + a * 0.2 + b * 0.16, 0.8 + b * 0.22]; };      // a marked tree always has the same color, close by and as a picture far off
export class World {
  constructor(scene, farScene, T, renderer, quality) {
    this.scene = scene; this.farScene = farScene;
    this.M = makeMaterials(T);
    const F = makeFlora(COVERS); this.species = F.S;
    this.samples = {};
    for (const name of TALL) {
      if (!this.species[name]) continue; const pts = []; let reach = 0;
      for (const v of this.species[name].v) for (const { geo } of v.lods[0]) {
        const P = geo.attributes.position, step = Math.max(1, Math.floor(P.count / (260 / this.species[name].v.length)));
        for (let i = 0; i < P.count; i++) {
          reach = Math.max(reach, Math.hypot(P.getX(i), P.getZ(i)));
          if (i % step === 0) pts.push(P.getX(i), P.getY(i), P.getZ(i));
        }
      }
      // visit them in a scattered order so an intrusion is found early
      const n = pts.length / 3, mixed = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const j = (i * 97) % n; mixed.set(pts.slice(j * 3, j * 3 + 3), i * 3); }
      this.samples[name] = { pts: mixed, reach };
    }
    // one instanced mesh per variant, level and material, plus simpler stand-ins that only the sun sees (they cast the shadows)
    this.kinds = []; this.kindOf = {};
    for (const [name, sp] of Object.entries(this.species)) sp.v?.forEach((v, vi) => {
      const mk = (parts, shadow) => parts.map((p) => {
        const m = new THREE.InstancedMesh(p.geo, this.M[p.mat], 1); m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(16 * 32), 16); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * 32).fill(1), 3);
        m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = shadow; m.receiveShadow = !shadow;
        if (shadow) { m.onBeforeShadow = () => { m.count = m.userData.n; }; m.onBeforeRender = () => { m.count = 0; }; m.userData.broad = BROADLEAF.has(p.mat); }
        scene.add(fixed(m)); return m;
      });
      const k = { name, v: vi, far: sp.far, h: v.h, reach: v.reach, cell: v.cell, cover: COVERS.has(name), lods: v.lods.map((l) => ({ meshes: mk(l, false), n: 0 })), sh: SHADOWLESS.has(name) ? null : { meshes: mk(v.lods[Math.min(v.lods.length - 1, sp.imp || !COVERS.has(name) ? 1 : v.lods.length - 1)], true), n: 0 } };
      this.kinds.push(k); (this.kindOf[name] ||= []).push(k);
    });
    this.chunks = new Map(); this.outer = new Map(); this.queue = []; this.q = QUALITY.med; this.dirty = true; this.vistas = [];
    // mid terrain
    const nb = HALF_B * 2 / CELL_B + 1;
    this.nb = nb;
    const gb = gridGeo(nb);
    gb.setAttribute('aForest', new THREE.BufferAttribute(new Float32Array(nb * nb * 2), 2));
    this.mid = new THREE.Mesh(gb, this.M.mid); this.mid.receiveShadow = false; this.mid.frustumCulled = false; this.mid.renderOrder = 6; scene.add(this.mid);       // after everything near, so hidden hillsides cost nothing
    // far terrain: spacing grows with distance; its colour and relief come from pictures (src/vista.js)
    this.nf = 201;
    const gf = gridGeo(this.nf); gf.setAttribute('aElev', new THREE.BufferAttribute(new Float32Array(this.nf * this.nf), 1)); gf.attributes.normal.array.fill(1);
    this.far = new THREE.Mesh(gf, this.M.far); this.far.frustumCulled = false; farScene.add(this.far);
    // the horizon: a ring from the edge of that out to 180 km, finest close in
    this.hr = 56; this.ha = 300; { const g = new THREE.BufferGeometry(), nv = (this.hr + 1) * (this.ha + 1), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(1), 3)); g.setAttribute('aElev', new THREE.BufferAttribute(new Float32Array(nv), 1));
      for (let r = 0; r < this.hr; r++) for (let a = 0; a < this.ha; a++) { const q = r * (this.ha + 1) + a; idx.push(q, q + 1, q + this.ha + 1, q + 1, q + this.ha + 2, q + this.ha + 1); } g.setIndex(idx); this.hz = new THREE.Mesh(g, this.M.hz); this.hz.frustumCulled = false; this.hz.renderOrder = 1; farScene.add(this.hz); }
    this.vista = makeVista(); this.jobs = {};
    // distant trees: baked pictures of the trees above, lit live. near = the grown trees past their last level, wide = the woods beyond
    this.bake = bakeTrees(renderer, F.S, this.M, quality === 'high' || quality === 'ultra' ? 2048 : 1536);
    this.bake.broad = F.S.broadCells; this.bake.gold = F.S.goldCells;
    this.M.impostor = impostorMaterial(this.bake);
    const card = (cap) => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3)); g.instanceCount = 0;
      const m = new THREE.Mesh(g, this.M.impostor); m.frustumCulled = false; m.receiveShadow = false; m.userData.cap = cap; scene.add(fixed(m)); return m;
    };
    this.imp = card(22000); this.impNear = card(12000); this.impOut = card(26000); this.impOut.renderOrder = 4; this.impNear = card(12000); this.imp.renderOrder = 4; this.impNear.renderOrder = 3;
    this.midC = null; this.farC = null; this.hzC = null; this.camKey = null; this.shKey = null;
  }

  // the ground changed only at these spots (a camp, a creek, a road or a landmark came or went): rebuild just the pieces they touch.
  // The land further out is left alone: rebuilding all of it on every about-face froze the game for a moment
  refresh(list) {
    if (!list?.length) return; let far = false; const L = []; for (const p of list) { if (!isFinite(p.x) || !isFinite(p.z)) continue; if (p.carve) far = true; L.push([p.x, p.z, p.reach ?? (p.carve ? 150 : Math.max(p.r > 0 ? p.r : 0, p.shape && !(p.r > 0) ? 60 : 0) + 9), p.touch]); }
    for (const [id, c] of this.chunks) { const x0 = c.cx * CH - 2, z0 = c.cz * CH - 2, w = CH + 4; if (L.some(([x, z, r, touch]) => { const dx = Math.max(x0 - x, 0, x - x0 - w), dz = Math.max(z0 - z, 0, z - z0 - w); return dx * dx + dz * dz < r * r && (!touch || touch(x0, z0, w)); })) { this.drop(c); this.chunks.delete(id); } }
    for (const [id, c] of this.outer) { const x0 = c.cx * CH - 2, z0 = c.cz * CH - 2, w = CH + 4; if (L.some(([x, z, r, touch]) => { const dx = Math.max(x0 - x, 0, x - x0 - w), dz = Math.max(z0 - z, 0, z - z0 - w); return dx * dx + dz * dz < r * r && (!touch || touch(x0, z0, w)); })) c.stale = true; }
    if (far) { this.midC = null; this.jobs.mid = null; } this.dirty = true;
  }
  reset() {
    for (const c of this.chunks.values()) this.drop(c);
    this.chunks.clear(); this.outer.clear(); this.outDirty = true; this.queue = []; this.midC = this.farC = this.hzC = null; this.jobs = {}; this.dirty = true;
  }
  // keep shrubs out of the spots where someone or something stands beside the trail
  keepClear(metres) {
    this.clear = new Set();
    for (const s of metres) for (let u = -18; u <= 6; u += 3) this.clear.add(Math.floor((s + u) / 6));
  }
  hidden(ps, d) { return d < 5 && !!this.clear?.has(Math.floor(ps / 6)); }
  setBare(bare) {
    const shade = bare < 0.6;
    if (shade === this.leafShade) return;
    this.leafShade = shade; this.shKey = null;
  }
  setQuality(q) { this.q = QUALITY[q]; ATM.uLodK.value = this.q.lod; ATM.uDet.value = this.q.det; ATM.uShR.value = this.q.shadowExt || 32; this.reset(); }
  // Is this piece of drawn ground still what the ground is? (a road, creek or shelter may have come or gone since it was made)
  stale(c) {
    const a = c.mesh.geometry.attributes.position.array, n = Math.round(Math.sqrt(a.length / 3)), h = n >> 1; meshing = true;
    try { for (const k of [0, n - 1, n * (n - 1), n * n - 1, h * n + h, h, h * n, h * n + n - 1, n * (n - 1) + h]) if (Math.abs(groundH(a[k * 3], a[k * 3 + 2]) - a[k * 3 + 1]) > 0.2) return true; } finally { meshing = false; } return false;
  }
  // the pieces round the hiker are checked all the time, the others in turn; a stale one is swapped in one go, so nothing blinks
  verify(px, pz, busy) {
    const all = [...this.chunks.entries()]; if (!all.length) return; this.vi = ((this.vi || 0) + 1) % 1e6;
    const close = all.filter(([, c]) => Math.abs((c.cx + 0.5) * CH - px) < CH * 1.6 && Math.abs((c.cz + 0.5) * CH - pz) < CH * 1.6), pickd = busy ? [] : [all[this.vi % all.length]]; if (close.length) pickd.push(close[this.vi % close.length]);
    for (const [id, c] of pickd) if (this.chunks.get(id) === c && this.stale(c)) { this.drop(c); this.chunks.set(id, this.buildChunk(c.cx, c.cz)); this.dirty = true; this.fixed = (this.fixed || 0) + 1; for (const [id2, c2] of close) if (c2 !== c && this.chunks.get(id2) === c2 && this.stale(c2)) { this.drop(c2); this.chunks.set(id2, this.buildChunk(c2.cx, c2.cz)); } break; }
  }
  drop(c) { if (c.mesh) { this.scene.remove(c.mesh); c.mesh.geometry.dispose(); } }

  // cleared viewpoints at the Park Service's official vistas
  setVistas(s) {
    this.vistas = [];
    const p = {};
    for (const [mi, name, L, R] of D.META.vistas) {
      const vs = mi * D.MI;
      if (Math.abs(vs - s) > 2500) continue;
      D.pathPos(vs, p);
      this.vistas.push({ x: p.x, z: p.z, L, R, name });
    }
  }
  openedByVista(x, z, d) {
    if (d < 2.2) return false;
    for (const v of this.vistas) {
      const dx = x - v.x, dz = z - v.z, r2 = dx * dx + dz * dz;
      if (r2 > 110 * 110 || r2 < 4) continue;
      if (!v.L && !v.R) { if (r2 < 14 * 14) return true; continue; }
      const b = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, span = (v.R - v.L + 360) % 360 || 360;
      if ((b - v.L + 360) % 360 <= span) return true;
    }
    return false;
  }

  // the height of the ground as drawn (flat triangles between the grid points), for things so small that a few centimetres matter
  drawnH(x, z) {
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH), c = this.chunks.get(cx + ',' + cz); if (!c || onRoad(x, z)) return groundH(x, z); const P = c.mesh.geometry.attributes.position.array, n = Math.round(Math.sqrt(P.length / 3)), u = (x / CH - cx) * (n - 1), v = (z / CH - cz) * (n - 1), i = Math.min(n - 2, Math.floor(u)), j = Math.min(n - 2, Math.floor(v)), a = u - i, b = v - j, y = (q, r) => P[((j + r) * n + i + q) * 3 + 1];
    return a + b < 1 ? y(0, 0) + (y(1, 0) - y(0, 0)) * a + (y(0, 1) - y(0, 0)) * b : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - a) + (y(1, 0) - y(1, 1)) * (1 - b);
  }
  // a tree trunk within r metres: { x, z, y, r } with r its radius at a squirrel's height
  standing(x, z, r) {                                      // every live trunk within r metres: { x, z, r } (r = its radius at chest height)
    const L = []; for (const c of this.chunks.values()) { if (Math.abs((c.cx + 0.5) * CH - x) > CH + r || Math.abs((c.cz + 0.5) * CH - z) > CH + r) continue; for (const p of c.packed || []) { const k = p.k; if (!TRUNKS[k.name] || k.name === 'snag') continue; k.tr ??= trunkR(this.species[k.name].v[k.v]); if (k.tr) for (let i = 0; i < p.n; i++) { const X = p.w[i * WS], Z = p.w[i * WS + 2]; if (Math.hypot(X - x, Z - z) < r) L.push({ x: X, z: Z, r: k.tr * p.w[i * WS + 4] }); } } }
    return L;
  }
  trunkNear(x, z, r, seed = 0) {
    const L = []; for (const c of this.chunks.values()) { if (Math.abs((c.cx + 0.5) * CH - x) > CH + r || Math.abs((c.cz + 0.5) * CH - z) > CH + r) continue; for (const p of c.packed || []) { const w = TRUNKS[p.k.name]; if (!w) continue; for (let i = 0; i < p.n; i++) { const d = Math.hypot(p.w[i * WS] - x, p.w[i * WS + 2] - z); if (d < r && d > 0.8) L.push([d, p, i]); } } }
    if (!L.length) return null; L.sort((a, b) => a[0] - b[0]); const [d, p, i] = L[Math.min(L.length - 1, seed)], k = p.k; k.tr ??= trunkR(this.species[k.name].v[k.v]); return k.tr ? { x: p.w[i * WS], z: p.w[i * WS + 2], y: p.m[i * 16 + 13], r: k.tr * p.w[i * WS + 4], h: k.h * p.w[i * WS + 5], d } : null;
  }

  // branches a bird could land on within r metres: { x, y, z (on the bark), r (half its thickness), yaw (the way the limb runs), top (the tip of a tree) }. Only trees that are really standing there
  perches(x, z, r) {
    const L = [], p = V3; for (const c of this.chunks.values()) { if (Math.abs((c.cx + 0.5) * CH - x) > CH + r || Math.abs((c.cz + 0.5) * CH - z) > CH + r) continue;
      for (const g of c.packed || []) { const P = this.species[g.k.name].v[g.k.v].perch; if (!P?.length) continue; for (let i = 0; i < g.n; i++) { if (Math.hypot(g.w[i * WS] - x, g.w[i * WS + 2] - z) > r + g.k.reach) continue; M4.fromArray(g.m, i * 16); const s = g.w[i * WS + 4], yaw = Math.atan2(g.m[i * 16 + 8], g.m[i * 16 + 10]); for (const q of P) { p.set(q.x, q.y, q.z).applyMatrix4(M4); if (Math.hypot(p.x - x, p.z - z) < r) L.push({ x: p.x, y: p.y, z: p.z, r: q.r * s, yaw: yaw + q.a, top: q.top || 0 }); } } } }
    return L;
  }

  // The woods away from the mapped strip along the trail: one possible tree to every 4 m square, always the same one whoever asks: the grown woods round
  // you, the ring of pictures beyond and the hillsides behind. rho (0..1) = its rank: far off, high ranks are left out first
  wild(i, j, far = 0) {
    const rk = hash2(i + 8, j + 1), most = 0.72 * Math.min(1, this.q.density + 0.1); if (rk > most || (far && far > thinAt(rk / most))) return null;
    const x = (i + hash2(i, j)) * WILD, z = (j + hash2(j, i + 7)) * WILD, la = D.latOf(z), lo = D.lonOf(x); let cp = LAND.canopy(la, lo), dn = LAND.density(la, lo), hb = LAND.cover(la, lo);
    if (cp < 0 && (hb = LAND.farHab(la, lo)) >= 0) { cp = LAND.farCanopy(hb, la, lo); dn = 0.47; }           // beyond the 22 m cells (a bird has flown there): from the 110 m map
    if (cp < 2) return null; const p = (HABS[hb]?.woods ? 0.22 + dn * 0.5 : 0.1 + dn * 0.2) * Math.min(1, this.q.density + 0.1); if (rk > p) return null;
    return { x, z, cp, rho: rk / p, rnd: rng((Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 0) };
  }
  // what grows round here, by the nearest mile of trail (kept for each 96 m square, so it never changes while you walk)
  mixFor(x, z) {
    if (this.mixId !== D.frame.id) { this.mixId = D.frame.id; this.mixes = new Map(); } const a = Math.floor(x / 96), b = Math.floor(z / 96), k = a + ',' + b; let v = this.mixes.get(k); if (v) return v;
    const t = nearest((a + 0.5) * 96, (b + 0.5) * 96, 1300), s = t ? t.s : this.playerMile * D.MI, m = LAND.mixAt(s) || LAND.mixAt(this.playerMile * D.MI); v = { mix: m || KIND.map((_, i) => (i === 2 ? 1 : 0)), burn: LAND.burnAt(s) ?? -1 }; if (m) this.mixes.set(k, v); return v;
  }
  // its kind, size and colour
  treeOf(k, H, burn, R) {
    let [name, tint] = KIND[k]; if (!this.species[name]) name = 'juniper';
    if (k === SNAG) { const j = 0.8 + R() * 0.45, y = burn; tint = y >= 0 && y < 5 ? [0.2 * j, 0.19 * j, 0.19 * j] : y >= 0 && y < 12 ? [0.55 * j, 0.53 * j, 0.52 * j] : [1.02 * j, j, 0.97 * j]; }
    else { if (H < 1.6 && FIRS.has(k)) name = 'krumm'; else if (PINES.has(k) && k !== 3 && k !== 5 && H < 6.5) name = 'youngpine'; else if (FIRS.has(k) && k !== 16 && H < 6) name = 'youngfir'; else if ((k === 17 || k === 18 || k === 19) && H < 6) name = 'sapling'; const j = 0.86 + R() * 0.26, w = 0.95 + R() * 0.1; tint = [tint[0] * j * w, tint[1] * j, tint[2] * j]; }
    const sy = clamp(H / this.species[name].v[0].h, 0.22, 2.1); return { name, tint, sy, s: Math.pow(sy, 0.8), yaw: R() * 7 };
  }
  // the same patch as buildChunk would make, but only its trees and shrubs, as pictures (trees: the trees alone)
  buildOuter(cx, cz, trees = false) {
    meshing = true; try {
      const gi = nearest((cx + 0.5) * CH, (cz + 0.5) * CH, 170), mile = gi ? gi.s / D.MI : this.playerMile, s0 = mile * D.MI, home = LAND.habAt(s0) ?? LAND.H.sagebrush, rough = LAND.rockAt(s0);
      const c = { cx, cz, items: {} }; this.plant(c, home, rough === null ? 0 : clamp((rough - 60) / 110, 0, 1), mile, rockType(mile), trees ? 2 : 1); this.pack(c); const o = this.cards(c); o.trees = trees; return o;
    } finally { meshing = false; }
  }
  buildChunk(cx, cz) { meshing = true; try { return this.buildChunk0(cx, cz); } finally { meshing = false; } }
  buildChunk0(cx, cz) {
    const VN = this.q.vn || VN0, x0 = cx * CH, z0 = cz * CH, step = CH / (VN - 1);
    const g = gridGeo(VN), P = g.attributes.position.array, col = g.attributes.color.array;
    const trail = new Float32Array(VN * VN), mix = new Float32Array(VN * VN * 3), fx = new Float32Array(VN * VN * 4), info = {};
    const gi = nearest(x0 + CH / 2, z0 + CH / 2, 170), mile = gi ? gi.s / D.MI : this.playerMile, s0 = mile * D.MI;
    const home = LAND.habAt(s0) ?? LAND.H.sagebrush, rough = LAND.rockAt(s0), big = rough === null ? 0 : clamp((rough - 60) / 110, 0, 1), rock = rockType(mile), soilT = [0, 0, 0];
    for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++) {
      const k = j * VN + i, x = x0 + i * step, z = z0 + j * step, h = groundH(x, z, info), d = info.d, la = D.latOf(z), lo = D.lonOf(x);
      P[k * 3] = x; P[k * 3 + 1] = h; P[k * 3 + 2] = z;
      trail[k] = d > 50 ? 50 : d * info.side;
      const hx = groundH(x + 1.5, z) - h, hz = groundH(x, z + 1.5) - h, slope = Math.hypot(hx, hz) / 1.5, n = noise2(x * 0.05, z * 0.05);
      const gc = LAND.ground(la, lo), cl = gc < 0 ? -1 : gc >> 5, cv = LAND.cover(la, lo), fh = cv < 0 && d > 170 ? LAND.farHab(la, lo) : -1, hb = d < 16 ? home : cv < 0 ? (fh < 0 ? home : fh) : cv, T = HABS[hb], tall = cl === 0 ? gc & 31 : cl < 0 ? (fh < 0 ? LAND.canopy(la, lo) : LAND.farCanopy(fh, la, lo)) : 0, wood = smooth(1.5, 6, tall), thick = cl > 0 ? (gc & 31) / 31 : 0.4;
      const steep = smooth(0.75, 1.35, slope);
      const duff = Math.max(T.duff * (0.25 + 0.75 * wood), wood * 0.55) + (n - 0.5) * 0.3, stony = T.stony + steep * 0.4 + big * 0.35 + (n - 0.5) * 0.3, slab = clamp(T.slab * (cl === 2 ? 1.2 : 0.7) + big * 0.25 * T.rock + steep * 0.75 - (wood * 0.35), 0, 1) * (0.4 + noise2(x * 0.045 + 9, z * 0.045) * 1.1);
      const turf = T.turf * (cl === 1 ? 0.45 + 0.65 * thick : cl === 2 ? 0.35 : 0.7) * (1 - 0.5 * wood), moss = T.moss * (0.5 + n);
      mix[k * 3] = moss; mix[k * 3 + 1] = clamp(slab, 0, 1); mix[k * 3 + 2] = clamp(turf, 0, 1);
      fx[k * 4] = clamp(duff, 0, 1); fx[k * 4 + 1] = clamp(stony, 0, 1.2); fx[k * 4 + 2] = clamp(slab, 0, 1); fx[k * 4 + 3] = info.wet || 0;
      // the soil: its real colour from the air in the open, brown earth under trees, packed and paler on the tread
      const got = LAND.soilAt(la, lo, RGB) || LAND.rgbAt(la, lo, RGB) || (fh >= 0 && LAND.rgbFar(la, lo, RGB)), E = T.soil, w = got ? 1 - wood * 0.85 : 0, dark = T.black ? 0.75 : 1; let r = lerp(E[0], lin(RGB[0]) * 0.95, w), gg = lerp(E[1], lin(RGB[1]) * 0.93, w), b = lerp(E[2], lin(RGB[2]) * 0.92, w);
      { const gr = gg - Math.max(r, b); if (gr > 0) { gg -= gr * 0.75; r += gr * 0.35; } }                // the green in the photo is grass, not soil
      if (d < 4) { const t = treadSoil(info.s >= 0 ? info.s / D.MI : mile, hb), q = 1 - smooth(0.9, 3.4, d), kO = 0.45 + 0.4 * wood; r = lerp(r, lerp(r * 1.06, t[0], kO), q); gg = lerp(gg, lerp(gg * 1.05, t[1], kO), q); b = lerp(b, lerp(b * 1.04, t[2], kO), q); }
      col[k * 3] = r * dark; col[k * 3 + 1] = gg * dark; col[k * 3 + 2] = b * dark;
    }
    g.setAttribute('aTrail', new THREE.BufferAttribute(trail, 1));
    g.setAttribute('aMix', new THREE.BufferAttribute(mix, 3));
    g.setAttribute('aFx', new THREE.BufferAttribute(fx, 4));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(VN * VN * 2), 2));
    // smooth normals from the height field, matching neighbours
    const N = g.attributes.normal.array, H = (i, j) => (i >= 0 && i < VN && j >= 0 && j < VN) ? P[(j * VN + i) * 3 + 1] : groundH(x0 + i * step, z0 + j * step);
    for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++) {
      const sx = (H(i + 1, j) - H(i - 1, j)) / (2 * step), sz = (H(i, j + 1) - H(i, j - 1)) / (2 * step), l = Math.hypot(sx, 1, sz), o = (j * VN + i) * 3;
      N[o] = -sx / l; N[o + 1] = 1 / l; N[o + 2] = -sz / l;
    }
    const mesh = new THREE.Mesh(g, this.M.ground);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    g.computeBoundingSphere();
    this.scene.add(fixed(mesh));
    const c = { cx, cz, mesh, items: {} };
    this.plant(c, home, big, mile, rock); this.pack(c);
    return c;
  }

  plant(c, home, big, mid, rock, outer = 0) {
    const x0 = c.cx * CH, z0 = c.cz * CH, dens = this.q.density, pk = this.q.pack || 1, lush = pk < 1, sMid = mid * D.MI;
    const R = rng((Math.imul(Math.round(D.latOf(z0) * 4000), 73856093) ^ Math.imul(Math.round(D.lonOf(x0) * 4000), 19349663)) >>> 0);
    const info = {}, items = c.items, real = LAND.ready(sMid), mix = (real && LAND.mixAt(sMid)) || KIND.map((_, i) => (i === 2 ? 1 : 0)), burn = LAND.burnAt(sMid) ?? -1, HT = HABS[home], lat = D.latOf(z0), rt = rock.tint, rs = [rt[0] * 1.0, rt[1] * 1.12, rt[2] * 1.62];      // rs: the scanned rocks are yellowish by themselves, so that is taken out first
    const habOf = (x, z, d) => { if (d < 16) return home; const v = LAND.cover(D.latOf(z), D.lonOf(x)); return v < 0 ? home : v; };
    const cls = (x, z) => { const g = LAND.ground(D.latOf(z), D.lonOf(x)); return g < 0 ? -1 : g >> 5; };       // 0 woods 1 grass 2 bare 3 water 4 shrubs
    // share of the ground under plants at a spot
    const thick = (x, z) => { const la = D.latOf(z), lo = D.lonOf(x), g = LAND.ground(la, lo); if (g >= 0 && g >> 5) return (g & 31) / 31; const v = LAND.density(la, lo); return v < 0 ? 0.4 : v; };
    const add = (name, x, y, z, yaw, s, sy = s, rx = 0, rz = 0, tint) => {
      const sp = this.species[name]; if (!sp) return; let a = items[name]; if (!a) a = items[name] = { m: [], c: [], v: [] };
      a.v.push(hash2(Math.round(x * 13), Math.round(z * 13)) * sp.v.length | 0);
      M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, rz, 'YXZ')), S3.set(s, sy, s));
      for (let i = 0; i < 16; i++) a.m.push(M4.elements[i]);
      if (tint) a.c.push(tint[0], tint[1], tint[2]);
      else { const h = R(); a.c.push(0.82 + h * 0.34, 0.84 + h * 0.2 + R() * 0.14, 0.82 + R() * 0.22); }
      if (clears.length && clears.some((c) => (c.all ? !(Math.hypot(x - c.keep.x, z - c.keep.z) < 0.5) : !TRUNKS[name]) && (x - c.x) ** 2 + (z - c.z) ** 2 < (COVERS.has(name) ? c.r : c.r + 1.5) ** 2)) { a.m.length -= 16; a.c.length -= 3; a.v.pop(); if (!a.v.length) delete items[name]; }          // after the dice are thrown, so nothing else moves
    };
    // anything whose branches would reach into the walking space is stood further back, or left out
    const stand = (name, x, h, z, d, yaw, s, sy, rx, rz, tint) => {
      const sm = this.samples[name];
      if (!sm) return add(name, x, h, z, yaw, s, sy, rx, rz, tint);
      if (d > sm.reach * s + 1.4) return add(name, x, h, z, yaw, s, sy, rx, rz, tint);
      const t = nearest(x, z, sm.reach * s + 3);
      if (!t) return add(name, x, h, z, yaw, s, sy, rx, rz, tint);
      const cx = t.x, cz = t.z, cs = t.s, len = Math.hypot(x - cx, z - cz) || 1, ox = (x - cx) / len, oz = (z - cz) / len;
      const a = D.pathPos(Math.max(0, cs - 2), {}), b = D.pathPos(cs + 2, {}), L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const fx = (b.x - a.x) / L, fz = (b.z - a.z) / L, grade = (b.y - a.y) / L, y0 = groundH(cx, cz);
      for (const push of [0, 0.9, 1.9, 3.2]) {
        const px = x + ox * push, pz = z + oz * push, py = push ? groundH(px, pz) + (h - groundH(x, z)) : h;
        M4.compose(P3.set(px, py, pz), Q.setFromEuler(E.set(rx, yaw, rz, 'YXZ')), S3.set(s, sy, s));
        let hits = 0;
        for (let i = 0; i < sm.pts.length && hits < 2; i += 3) {
          V3.set(sm.pts[i], sm.pts[i + 1], sm.pts[i + 2]).applyMatrix4(M4);
          const along = (V3.x - cx) * fx + (V3.z - cz) * fz, across = Math.abs((V3.x - cx) * fz - (V3.z - cz) * fx), up = V3.y - y0 - grade * along;
          if (across < CLEAR.half && up > CLEAR.low && up < CLEAR.high && Math.abs(along) < 6) hits++;
        }
        if (hits < 2) return add(name, px, py, pz, yaw, s, sy, rx, rz, tint);
      }
    };
    const pick = (list) => { let t = R(); for (const [n, w] of list) { if ((t -= w) <= 0) return n; } return null; };
    const scatter = (spacing, fn) => {
      const n = Math.max(1, Math.round(CH / spacing));
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = x0 + (i + R()) * CH / n, z = z0 + (j + R()) * CH / n;
        const h = groundH(x, z, info);
        fn(x, h, z, info.d, info.side, info.s);
      }
    };
    // grow one tree of a kind to its real height; small ones are young trees, not shrunken giants
    const grow = (k, H, x, h, z, d, side, rnd = R, fire = burn) => {
      const t = this.treeOf(k, H, fire, rnd), lean = k === SNAG ? 0.16 : 0.05;
      stand(t.name, x, h - 0.05, z, d, t.yaw, t.s, t.sy, (rnd() - 0.5) * lean, d < 5 ? -side * 0.03 : (rnd() - 0.5) * lean, t.tint);
    };
    const kindOf = (w, rnd = R) => { let t = 0; for (let i = 0; i < w.length; i++) t += w[i]; t *= rnd(); for (let i = 0; i < w.length; i++) if ((t -= w[i]) <= 0) return i; return 2; };
    const clearOf = (x, z, d, m) => onPad(x, z, m) || (this.hidden(info.s, d) && d < 3);
    { // every tree the canopy map shows within 50 m
      const a = [D.latOf(z0), D.latOf(z0 + CH)], o = [D.lonOf(x0), D.lonOf(x0 + CH)];
      LAND.trees(Math.min(...a), o[0], Math.max(...a), o[1], (la, lo, H, k) => {
        let x = (lo - D.frame.lon0) * D.frame.kx, z = -(la - D.frame.lat0) * D.frame.kz, h = groundH(x, z, info); const side = info.side; let d = info.d; if (d >= 50 || R() > dens + 0.15) return;
        if (d < 1.7) { const n = nearest(x, z, 8); if (!n) return; const l = Math.hypot(x - n.x, z - n.z) || 1, q = 1.75 + R() * 0.6; x = n.x + (x - n.x) / l * q; z = n.z + (z - n.z) / l * q; if (l < 0.05) x += q; h = groundH(x, z, info); d = info.d; if (d < 1.5) return; }       // a crown right over the path: its trunk stands beside it
        if (clearOf(x, z, d, 2.5)) return;
        grow(k, H * (0.94 + R() * 0.1), x, h, z, d, side);
      });
      // what the map cannot see: young trees in the shade under the canopy
      const under = mix.map((w, i) => w * SHADE[i]); if (HT.young > 0) scatter(5.4, (x, h, z, d, side) => {
        if (d < 2 || d >= 50 || R() > dens * HT.young || clearOf(x, z, d, 2)) return; const g = LAND.ground(D.latOf(z), D.lonOf(x)); if (g < 0 || g >> 5 || (g & 31) < 6) return; grow(kindOf(under), 1.0 + R() * R() * Math.min(9, (g & 31) * 0.4), x, h, z, d, side);
      });
    }
    // beyond the mapped strip: right height, right kinds, about the right number
    for (let j = 0; j < CH / WILD; j++) for (let i = 0; i < CH / WILD; i++) {
      const t = this.wild(Math.round(x0 / WILD) + i, Math.round(z0 / WILD) + j); if (!t) continue; const h = groundH(t.x, t.z, info), d = info.d, side = info.side; if (d < 50 || onPad(t.x, t.z, 6)) continue; const m = this.mixFor(t.x, t.z), R2 = t.rnd;
      grow(m.burn >= 0 && m.burn < 9 && R2() < 0.5 ? SNAG : kindOf(m.mix, R2), t.cp * (0.72 + R2() * 0.36), t.x, h, t.z, d, side, R2, m.burn);
    }
    // Joshua trees are too thin for the canopy map
    if (home === LAND.H.mojave || home === LAND.H.pj || home === LAND.H.creosote) { const jt = this.species.joshua && lat > 34.15 && lat < 36.15 ? (home === LAND.H.mojave ? 0.36 : 0.12) : 0; if (jt) scatter(11, (x, h, z, d, side) => { if (d < 2.6 || R() > jt || clearOf(x, z, d, 3) || habOf(x, z, d) !== home) return; grow(JOSHUA, 2 + R() * R() * 6.5, x, h, z, d, side); }); }
    // a burned forest: standing dead trees, black at first, silver later, and the ones that have come down
    if (burn >= 0 && (HT.woods || home === LAND.H.montchap || home === LAND.H.meadow || home === LAND.H.mtnshrub) && mix[17] < 0.6) {
      const p = clamp(0.5 - burn * 0.014, 0.06, 0.5); scatter(5, (x, h, z, d, side) => { if (d < 1.9 || R() > p * dens || clearOf(x, z, d, 2.5)) return; const g = cls(x, z); if (g === 0 || g === 3) return; grow(SNAG, 7 + R() * 15, x, h, z, d, side); });
      if (burn > 4) scatter(8, (x, h, z, d) => { if (d < 2.4 || R() > 0.3 || onPad(x, z, 3)) return; const yaw = R() * 7, s = 0.55 + R() * 0.55, dx = Math.cos(yaw) * 6 * s, dz = -Math.sin(yaw) * 6 * s, h1 = groundH(x + dx, z + dz, info), d1 = info.d, h0 = groundH(x - dx, z - dz, info); if (d1 < 1.6 || info.d < 1.6) return; add('pole', x, (h0 + h1) / 2 + 0.1, z, yaw, s, s, 0, Math.atan2(h1 - h0, 12 * s), burn < 12 ? [0.5, 0.48, 0.46] : [1, 0.97, 0.93]); });
    }

    // the marked trees stand in the far patches too (as pictures): before this they shrank into the ground past 30 m and grew out of it as you came near (AT-16)
    const markAt = (p, q) => { const l = Math.hypot(q.x - p.x, q.z - p.z) || 1, fx = (q.x - p.x) / l, fz = (q.z - p.z) / l, u = Math.round(p.s / 4), e = (hash2(u, 9) < 0.5 ? -1 : 1) * 1.5, x = p.x + fx * 2 - fz * e, z = p.z + fz * 2 + fx * e; return onPad(x, z, 0.2) ? null : { x, z, h: groundH(x, z), open: !HT.woods || cls(x, z) > 0 }; };
    const farMarks = () => { for (let k = 0; k < pts.length - 1; k++) { const p = pts[k]; if (Math.round(p.s / 4) % 104 || p.x < x0 || p.x >= x0 + CH || p.z < z0 || p.z >= z0 + CH || onRoad(p.x, p.z)) continue; const m = markAt(p, pts[k + 1]); if (m && !m.open) add('trunk', m.x, m.h - 0.05, m.z, 0, 1, 1, 0, 0, markTint(m.x, m.z)); } };
    if (outer === 2) return farMarks();
    // shrubs, as thick as the map says
    const [sp, sk] = HT.sp; scatter(Math.max(1.5, sp) * pk * (d2Bush(home) ? 1 : 1.1), (x, h, z, d, side, ps) => {
      if (d < 1.15 || R() > dens + 0.1 || onPad(x, z, 0.8) || this.hidden(ps, d)) return;
      const hb = habOf(x, z, d), T = HABS[hb]; if (!T.sh.length) return; const g = cls(x, z); if (g === 3 || (g === 0 && !T.woods && R() < 0.7)) return;
      const clump = 0.55 + 0.9 * noise2(x * 0.09 + 3, z * 0.09); if (R() > thick(x, z) * T.sp[1] * clump * (g === 2 ? 0.5 : 1)) return;
      const n = pick(T.sh), q = n && SHRUB[n]; if (!q) return; const s = lerp(q[1], q[2], R() * 0.6 + R() * 0.4) * (d < 2.2 ? 0.72 : 1), t = q[4], j = 0.86 + R() * 0.26, w = 0.96 + R() * 0.08;
      stand(q[0], x, h - 0.04, z, d, R() * 7, s, s * q[3], 0, 0, t ? [t[0] * j * w, t[1] * j, t[2] * j] : undefined);
    });
    // brush that comes back after a fire
    if (burn > 2 && burn < 26 && HT.woods && mix[14] + mix[12] + mix[11] < 0.5) scatter(2.6, (x, h, z, d, side, ps) => { if (d < 1.4 || R() > 0.4 * dens || onPad(x, z, 1) || this.hidden(ps, d) || cls(x, z) === 0 || noise2(x * 0.06 + 8, z * 0.06) < 0.42) return; const q = SHRUB[R() < 0.6 ? 'ceanothus' : lat < 43 ? 'manzanita' : 'bush'], s = lerp(q[1], q[2], R()) * clamp(burn / 10, 0.4, 1); stand(q[0], x, h - 0.04, z, d, R() * 7, s, s * q[3], 0, 0, q[4] || undefined); });

    if (outer) return farMarks();                                                      // (everything above draws its random numbers in the same order either way)
    // grass, herbs and flowers. Flowers come in drifts of one or two kinds
    const cool = burn >= 0 && burn < 14 && HT.woods && lat > 38, drift = (x, z) => FLOWERS[Math.floor(noise2(x * 0.045 + 60, z * 0.045 + 7) * 7.99)];
    scatter(0.98 * (lush ? 0.88 : 1), (x, h, z, d, side) => {
      if (d < 0.62 || d > 95 || onPad(x, z, 0)) return; const hb = habOf(x, z, d), T = HABS[hb], g = cls(x, z); if (g === 3 || !T.c.length) return;
      const patch = noise2(x * 0.11 + 40, z * 0.11), open = g === 1 || g < 0 ? 1.15 : g === 2 ? 0.4 : g === 4 ? 0.8 : 0.9; if (R() > dens * T.cd * (0.4 + patch * 1.1) * open) return;
      let n = cool && R() < 0.12 * smooth(0.45, 0.6, noise2(x * 0.05 + 2, z * 0.05)) ? 'fireweed' : pick(T.c); if (!n) return;
      if (FLOWER.has(n) && n !== 'fireweed') { const f = drift(x, z); if (n !== f && T.c.some((q) => q[0] === f)) n = f; }
      const k = d < 1.2 ? 0.6 : 1;
      if (n === 'stick') { if (d > 24) return; return add('stick', x, h + 0.02, z, R() * 7, 0.35 + R() * 0.65, undefined, (R() - 0.5) * 0.2, (R() - 0.5) * 0.35, [1.45, 1.35, 1.2]); }
      if (n === 'stone') { const s = 0.06 + R() * R() * 0.24; return add('stone', x, h + s * 0.1, z, R() * 7, s, s * (0.6 + R()), 0, 0, rs); }
      if (n === 'tgrass') { const s = 0.28 + R() * 0.34; return add('grass', x, h - 0.02, z, R() * 7, s * 1.2, s * k, 0, 0, [0.95, 0.92, 0.72]); }
      if (n === 'cushion') { const s = 0.3 + R() * 0.5; return add('herb', x, h - 0.03, z, R() * 7, s, s * 0.45, 0, 0, R() < 0.25 ? [1.6, 1.0, 1.35] : [0.8, 0.88, 0.66]); }
      const s = (0.55 + R() * 0.7) * k; if (n === 'evfern') return add(n, x, h - 0.02, z, R() * 7, s * 1.25, s * 1.15);
      if (n === 'drygrass') { const t = R(); for (let i = 0, m = R() * 2.6 | 0; i < m; i++) { const a = R() * 7, r2 = 0.22 + R() * 0.5, q = 0.26 + R() * 0.36, X = x + Math.cos(a) * r2, Z = z + Math.sin(a) * r2; if (d - r2 > 0.55) add(n, X, groundH(X, Z) - 0.02, Z, R() * 7, q * 1.1, q, 0, 0, [0.84 + t * 0.24, 0.84 + t * 0.2, 0.72 + R() * 0.2]); } return add(n, x, h - 0.03, z, R() * 7, s * 1.05, s * (d < 2 ? 0.72 : 0.85 + R() * 0.4), (R() - 0.5) * 0.2, (R() - 0.5) * 0.2, [0.86 + t * 0.24, 0.84 + t * 0.22, 0.74 + R() * 0.24]); }
      add(n, x, h - 0.02, z, R() * 7, s, FLOWER.has(n) ? s * (0.8 + R() * 0.4) : s, 0, 0, FLOWER.has(n) ? [0.95 + R() * 0.1, 0.95 + R() * 0.1, 0.95 + R() * 0.1] : undefined);
      if (n === 'fern' && d > 1.8 && d < 16) { const fx = x + (R() - 0.5) * 1.1, fz = z + (R() - 0.5) * 1.1, q = s * (0.45 + R() * 0.45); add('fern', fx, groundH(fx, fz) - 0.03, fz, R() * 7, q, q * (0.8 + R() * 0.4), (R() - 0.5) * 0.3, (R() - 0.5) * 0.3, [0.62 + R() * 0.3, 0.72 + R() * 0.2, 0.6]); }
    });
    // short grass between the tufts
    scatter(1.25, (x, h, z, d) => {
      if (d < 0.8 || d > 60 || onPad(x, z, 0.3)) return; const T = HABS[habOf(x, z, d)], g = cls(x, z); if (g === 3 || !T.c.length) return; const w = (T.gw ??= T.c.reduce((q, [n, v]) => q + (n === 'grass' || n === 'meadow' ? v : n === 'drygrass' ? v * 0.55 : 0), 0) * T.cd); if (w < 0.32) return;
      if (R() > dens * Math.min(1, w * 1.25) * (0.25 + 1.15 * noise2(x * 0.09 + 21, z * 0.09)) * (g === 2 ? 0.3 : g === 0 ? 0.6 : 1)) return; const s = 0.75 + R() * 0.55, dry = T.turf < 0.4 ? 0.16 : 0; add('sward', x, h - 0.01, z, R() * 7, s, s * (d < 1.7 ? 0.5 : 0.62 + R() * 0.62), 0, 0, [1.75 + dry + R() * 0.35, 1.6 + R() * 0.3, 1.15 - dry * 0.6 + R() * 0.2]);
    });
    // rocks and fallen wood
    scatter(4.6, (x, h, z, d) => {
      if (d < 1.6 || onPad(x, z, 1)) return; const T = HABS[habOf(x, z, d)], g = cls(x, z), r = R(), p = (0.03 + T.rock * 0.075 + big * 0.1) * (g === 2 ? 1.5 : 1);
      if (r < p) { const s = 0.22 + R() * R() * (d > 4 ? 1.7 : 0.55); return add(T.moss > 0.4 ? 'mossrock' : rock.sharp || R() < 0.4 ? 'slab' : 'rock', x, h + s * 0.12, z, R() * 7, s, s * (0.6 + R() * 0.6), 0, (R() - 0.5) * 0.3, rs); }
      if (r < p + T.logs * 0.035 && d > 3 && g !== 3) { const st = hash2(Math.round(x * 7), Math.round(z * 7)) < 0.28, ls = 0.6 + R() * 0.7; add(st ? 'stump' : T.moss > 0.4 ? 'mosslog' : 'log', x, h + (st ? 0.3 * ls : 0.16 * ls), z, R() * 7, ls, undefined, 0, (R() - 0.5) * 0.15); }
    });
    // lodgepole and burned woods are strewn with whole fallen trunks
    if (home === LAND.H.lodgepole && burn < 0) scatter(11, (x, h, z, d) => { if (d < 3 || R() > 0.4 || cls(x, z) !== 0 || onPad(x, z, 3)) return; const yaw = R() * 7, s = 0.5 + R() * 0.5, dx = Math.cos(yaw) * 6 * s, dz = -Math.sin(yaw) * 6 * s, h1 = groundH(x + dx, z + dz, info), d1 = info.d, h0 = groundH(x - dx, z - dz, info); if (d1 < 1.6 || info.d < 1.6) return; add('pole', x, (h0 + h1) / 2 + 0.1, z, yaw, s, s, 0, Math.atan2(h1 - h0, 12 * s)); });
    // boulders: granite blocks and domes where the lidar shows broken ground, and on rock, chaparral and desert hills
    { const bl = clamp(rock.boulders * (HT.rock * 0.13 + big * 0.7), 0, 0.8); if (bl > 0.02) scatter(6.5, (x, h, z, d) => {
      if (d < 2 || R() > bl || onPad(x, z, 2) || noise2(x * 0.03 + 5, z * 0.03) < 0.4) return; const s = Math.min((d - 0.9) * 0.75, (0.5 + R() * R() * 2.4)); add('boulder', x, h + s * 0.18, z, R() * 7, s, s * (0.65 + R() * 0.45), (R() - 0.5) * 0.4, (R() - 0.5) * 0.4, rt); }); }
    // talus: slopes of angular blocks
    { const tl = home === LAND.H.rock || home === LAND.H.lava ? 0.6 : home === LAND.H.tundra ? 0.22 : big * 0.3; if (tl > 0.05) scatter(2.9, (x, h, z, d) => {
      if (d < 1.15 || d > 60 || R() > tl * (0.35 + noise2(x * 0.05 + 11, z * 0.05)) || onPad(x, z, 1)) return; const hb = habOf(x, z, d); if (home !== LAND.H.tundra && hb !== LAND.H.rock && hb !== LAND.H.lava && hb !== home) return;
      const s = Math.min(d < 3 ? (d - 0.7) * 0.6 : 9, 0.18 + R() * R() * R() * 1.7); add(R() < 0.55 ? 'rock' : 'slab', x, h + s * 0.12, z, R() * 7, s, s * (0.5 + R() * 0.5), (R() - 0.5) * 0.5, (R() - 0.5) * 0.5, rs); }); }
    // small stones, so no bank is ever smooth
    scatter(2.1, (x, h, z, d) => { if (d < 0.9 || d > 22 || onPad(x, z, 1) || R() > 0.1 + HT.stony * 0.3) return; const s = 0.05 + R() * R() * 0.2; add('stone', x, h + s * 0.1, z, R() * 7, s, s * (0.6 + R()), 0, 0, rs); });

    // things that belong to the path itself
    for (let k = 0; k < pts.length - 1; k++) {
      const p = pts[k];
      if (p.x < x0 || p.x >= x0 + CH || p.z < z0 || p.z >= z0 + CH) continue;
      if (onRoad(p.x, p.z)) continue;                              // no log steps, stones or markers lying on a road
      const q = pts[k + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, rx = -fz, rz = fx;
      const heading = Math.atan2(-fx, -fz), grade = (q.y - p.y) / 4, u = Math.round(p.s / 4), made = treadAt(p.s / D.MI);
      const at = (along, side) => { const x = p.x + fx * along + rx * side, z = p.z + fz * along + rz * side; return [x, groundH(x, z), z]; };
      // log water bars on the steep forest pitches
      if (HT.woods && !made && Math.abs(grade) > 0.13 && hash2(u, 3) > 0.72) { const [x, h, z] = at(R() * 3, 0); add('step', x, h + 0.02, z, heading + 0.35, 0.72 + R() * 0.12, 0.8); }
      const stones = made ? 0 : 1 + (HT.stony + big) * 4;
      for (let i = 0; i < stones; i++) {
        if (R() > 0.6) continue; const [x, h, z] = at(R() * 4, (R() - 0.5) * (R() < 0.6 ? 1.2 : 2.6)), s = 0.035 + R() * R() * (0.1 + big * 0.16);
        add(rock.sharp ? 'slab' : 'stone', x, h + s * 0.08, z, R() * 7, s, s * (0.6 + R() * 0.7), 0, 0, rs);
      }
      if (HT.woods && HT.duff > 0.5 && R() < 0.06) { const [x, h, z] = at(R() * 4, (R() - 0.5) * 0.8); add('root', x, h - 0.015, z, heading + (R() - 0.5) * 1.2, 0.5 + R() * 0.5, 0.5); }
      // rocks set along the edge of the tread in the desert and above the trees
      if (!HT.woods && !made && R() < 0.16) { const e = R() < 0.5 ? -1 : 1, s = 0.08 + R() * 0.14, [x, h, z] = at(R() * 4, e * (0.62 + R() * 0.3)); add('stone', x, h + s * 0.15, z, R() * 7, s, s, 0, 0, rs); }
      // the trail's marker on a tree or a post, every quarter mile or so
      if (u % 104 === 0) {
        const m = markAt(p, q);
        if (m) { const { x, h, z, open } = m; add(open ? 'post' : 'trunk', x, h - 0.05, z, 0, 1, 1, 0, 0, open ? undefined : markTint(x, z)); add('blaze', x + Math.sin(heading) * (open ? 0.085 : 0.2), h + (open ? 1.18 : 1.6), z + Math.cos(heading) * (open ? 0.085 : 0.2), heading, open ? 0.95 : 1.15, open ? 0.95 : 1.15, 0, 0, [1, 1, 1]); }
      }
      // cairns above the trees, across the sage and over slickrock
      if ((home === LAND.H.tundra || home === LAND.H.rock || home === LAND.H.lava || (rock.cairns && !HT.woods)) && u % (home === LAND.H.tundra || home === LAND.H.lava ? 24 : 46) === 0) {
        const e = hash2(u, 4) < 0.5 ? -1 : 1, [x, h, z] = at(1, e * 1.6), n = 5 + (hash2(u, 6) * 3 | 0);
        for (let i = 0; i < n; i++) add('stone', x + (R() - 0.5) * 0.1, h + 0.1 + i * 0.15, z + (R() - 0.5) * 0.1, R() * 7, 0.4 - i * 0.045, 0.3, 0, 0, rs); for (let i = 0; i < 7; i++) { const a = i * 0.9; add('stone', x + Math.cos(a) * 0.36, h + 0.05, z + Math.sin(a) * 0.36, R() * 7, 0.24, 0.24, 0, 0, rs); }
      }
    }
  }

  // pack one chunk's plants per kind: matrices, tints and the spheres used for culling
  pack(c) {
    c.packed = []; let lo = 1e9, hi = -1e9;
    for (const [name, a] of Object.entries(c.items)) this.kindOf[name].forEach((k, vi) => {
      const ids = []; for (let i = 0; i < a.v.length; i++) if (a.v[i] === vi) ids.push(i);
      if (!ids.length) return;
      const n = ids.length, m = new Float32Array(n * 16), t = new Float32Array(n * 3), w = new Float32Array(n * WS);
      ids.forEach((i, j) => {
        for (let q = 0; q < 16; q++) m[j * 16 + q] = a.m[i * 16 + q]; for (let q = 0; q < 3; q++) t[j * 3 + q] = a.c[i * 3 + q];
        const o = i * 16, s = Math.hypot(a.m[o], a.m[o + 1], a.m[o + 2]), sy = Math.hypot(a.m[o + 4], a.m[o + 5], a.m[o + 6]), h = k.h * sy, x = a.m[o + 12], y = a.m[o + 13], z = a.m[o + 14];
        w[j * WS] = x; w[j * WS + 1] = y + h * 0.5; w[j * WS + 2] = z; w[j * WS + 3] = Math.hypot(h * 0.5, k.reach * s) + 0.2; w[j * WS + 4] = s; w[j * WS + 5] = sy; w[j * WS + 6] = (Math.abs(a.m[o]) * 7.13 + Math.abs(a.m[o + 2]) * 11.71) % 1; lo = Math.min(lo, y); hi = Math.max(hi, y + h);
      });
      c.packed.push({ k, n, m, t, w });
    });
    c.items = null; if (lo > hi) lo = hi = 0; c.cy = (lo + hi) / 2; c.rad = Math.hypot(CH * 0.72, (hi - lo) / 2) + 5;
  }
  // the pictures of one patch's trees and shrubs. Beyond the grown patches there is a wide ring of patches that are only this: the very same plants you
  // will walk up to later, so nothing changes places on the way
  cards(c) {
    let n = 0; for (const g of c.packed) if (g.k.cell >= 0) n += g.n; const A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3); let q = 0;
    for (const g of c.packed) if (g.k.cell >= 0) for (let i = 0; i < g.n; i++) this.card(g, i, A, B, C, q++);
    return { cx: c.cx, cz: c.cz, A, B, C, n };
  }
  card(g, i, A, B, C, q) {
    const k = g.k, D2 = this.bake.dims[k.cell], w = g.w, o = i * WS, m = g.m, e = i * 16, a = q * 4;
    A[a] = w[o]; A[a + 1] = m[e + 13]; A[a + 2] = w[o + 2]; A[a + 3] = Math.atan2(-m[e + 2], m[e]); B[a] = D2[0] * w[o + 4]; B[a + 1] = D2[1] * w[o + 5]; B[a + 2] = k.cell; B[a + 3] = k.far[k.lods.length - 1]; C[q * 3] = g.t[i * 3]; C[q * 3 + 1] = g.t[i * 3 + 1]; C[q * 3 + 2] = g.t[i * 3 + 2];
  }
  setOuter() {
    this.outDirty = false; const G = this.impOut.geometry, cap = this.impOut.userData.cap, [a, b, c] = ['iA', 'iB', 'iC'].map((k) => G.attributes[k]); let n = 0;
    for (const o of this.outer.values()) { const k = Math.min(o.n, cap - n); if (k <= 0) continue; a.array.set(k < o.n ? o.A.subarray(0, k * 4) : o.A, n * 4); b.array.set(k < o.n ? o.B.subarray(0, k * 4) : o.B, n * 4); c.array.set(k < o.n ? o.C.subarray(0, k * 3) : o.C, n * 3); n += k; }
    G.instanceCount = n; for (const x of [a, b, c]) { x.clearUpdateRanges(); x.addUpdateRange(0, n * x.itemSize); x.needsUpdate = true; }
  }
  compose() { this.camKey = null; this.shKey = null; }

  // choose what this view needs: drop everything outside the picture, and pick a level of detail for the rest
  cull(cam, force) {
    const K = this.camKey, p = cam.position, q = cam.quaternion, fov = cam.fov;
    if (!force && K && Math.hypot(p.x - K.x, p.y - K.y, p.z - K.z) < 0.6 && Math.abs(q.x * K.qx + q.y * K.qy + q.z * K.qz + q.w * K.qw) > 0.99985 && K.fov === fov && K.a === cam.aspect) return;
    this.camKey = { x: p.x, y: p.y, z: p.z, qx: q.x, qy: q.y, qz: q.z, qw: q.w, fov, a: cam.aspect };
    CC.fov = Math.min(150, fov + 9); CC.aspect = cam.aspect * 1.06; CC.near = 0.1; CC.far = 400; CC.updateProjectionMatrix(); CC.position.copy(p); CC.quaternion.copy(q); CC.updateMatrixWorld(); CC.matrixWorldInverse.copy(CC.matrixWorld).invert();
    FR.setFromProjectionMatrix(M4.multiplyMatrices(CC.projectionMatrix, CC.matrixWorldInverse));
    const pl = FR.planes, LK = this.q.lod, gR = uGndR.value, eR = uEdgeR.value, iA = this.impNear.geometry.attributes.iA.array, iB = this.impNear.geometry.attributes.iB.array, iC = this.impNear.geometry.attributes.iC.array, icap = this.impNear.userData.cap; let ni = 0;
    for (const k of this.kinds) for (const l of k.lods) l.n = 0;
    const list = []; for (const c of this.chunks.values()) { SP.center.set((c.cx + 0.5) * CH, c.cy, (c.cz + 0.5) * CH); SP.radius = c.rad; if (FR.intersectsSphere(SP)) list.push([(SP.center.x - p.x) ** 2 + (SP.center.z - p.z) ** 2, c]); }
    list.sort((a, b) => a[0] - b[0]);                                            // near first: early depth rejection saves the most work
    for (const [d2, c] of list) for (const g of c.packed) {
      const k = g.k, far = k.far, L = k.lods.length, w = g.w, F = far[L - 1] * LK, last = k.cell >= 0 ? 1e9 : Math.min(F, k.cover ? gR : eR), max = last + 1;
      if (d2 > (max + CH) ** 2) continue;
      for (let i = 0, o = 0; i < g.n; i++, o += WS) {
        const x = w[o], y = w[o + 1], z = w[o + 2], r = w[o + 3], d = Math.hypot(x - p.x, z - p.z); if (d > max || (last < 1e9 && d > last * (k.cover ? 0.4 + 0.6 * w[o + 6] : 0.6 + 0.4 * w[o + 6]) + 0.8)) continue;
        let out = false; for (let j = 0; j < 5; j++) { const P = pl[j]; if (P.normal.x * x + P.normal.y * y + P.normal.z * z + P.constant < -r) { out = true; break; } } if (out) continue;
        for (let l = 0; l < L; l++) {                                            // both levels are drawn while one melts into the other
          if (l && d < far[l - 1] * LK - 2.3) break; if (d > far[l] * LK + 2.3) continue;
          put(k.lods[l], g, i);
        }
        if (k.cell >= 0 && d > F * 0.84 - 1.2 && ni < icap) this.card(g, i, iA, iB, iC, ni++);
      }
    }
    for (const k of this.kinds) for (const l of k.lods) flush(l);
    const ig = this.impNear.geometry; ig.instanceCount = ni; for (const n of ['iA', 'iB', 'iC']) { const a = ig.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, ni * a.itemSize); a.needsUpdate = true; }
  }
  // the plants inside the sun's shadow box, whether or not you are looking at them
  cullShadow(x, z) {
    if (this.shKey && Math.hypot(x - this.shKey[0], z - this.shKey[1]) < 3) return; this.shKey = [x, z];
    const R = (this.q.shadowExt || 32) + 5, low = this.q.det === 0, near = low ? 0 : 14 * this.q.lod;
    for (const k of this.kinds) if (k.sh) k.sh.n = 0;
    for (const c of this.chunks.values()) { if (Math.abs((c.cx + 0.5) * CH - x) > R + CH || Math.abs((c.cz + 0.5) * CH - z) > R + CH) continue;
      for (const g of c.packed) { if (!g.k.sh) continue; const lim = g.k.cover ? near : R + 4; if (!lim) continue; for (let i = 0; i < g.n; i++) if (Math.hypot(g.w[i * WS] - x, g.w[i * WS + 2] - z) < lim + (g.k.cover ? 0 : g.w[i * WS + 3] * 0.5)) put(g.k.sh, g, i); } }
    for (const k of this.kinds) if (k.sh) { flush(k.sh); for (const m of k.sh.meshes) { m.userData.n = m.count; if (m.userData.broad && this.leafShade === false) m.visible = false; m.count = 0; } }
  }
  shadowPass(on) { for (const k of this.kinds) if (k.sh) for (const m of k.sh.meshes) m.visible = on && m.userData.n > 0 && !(m.userData.broad && this.leafShade === false); }

  // ---- the wider land is rebuilt a slice at a time in spare arrays and swapped in whole, so walking never stutters ----
  *midJob(px, pz) {
    const cx = Math.round(px / 120) * 120, cz = Math.round(pz / 120) * 120, n = this.nb, info = {}, P = new Float32Array(n * n * 3), C = new Float32Array(n * n * 3), F = new Float32Array(n * n * 2);
    for (let j = 0; j < n; j++) {
      meshing = true;
      for (let i = 0; i < n; i++) {
        const k = j * n + i, x = cx - HALF_B + i * CELL_B, z = cz - HALF_B + j * CELL_B; P[k * 3] = x; P[k * 3 + 1] = groundH(x, z, info); P[k * 3 + 2] = z;
        landColor(D.latOf(z), D.lonOf(x)); C[k * 3] = LC[0]; C[k * 3 + 1] = LC[1]; C[k * 3 + 2] = LC[2]; F[k * 2] = LF[0]; F[k * 2 + 1] = LF[1];
      }
      meshing = false; if (j % 3 === 2) yield;
    }
    const imp = this.impostorList(cx, cz); let r; while (!(r = imp.next()).done) yield;
    const g = this.mid.geometry; g.attributes.position.array.set(P); g.attributes.color.array.set(C); g.attributes.aForest.array.set(F); gridNormals(g, n); for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    this.midC = [cx, cz]; uHoleB.value.set(cx - HALF_B, cz - HALF_B, cx + HALF_B, cz + HALF_B); this.setImpostors(r.value);
  }

  // the trees beyond the grown ones: the real forest, as tall as it is and of the kinds that grow here; and the nearest brush
  *impostorList(cx, cz) {
    const half = this.q.impR, cap = this.imp.userData.cap, A = new Float32Array(cap * 4), B = new Float32Array(cap * 4), C = new Float32Array(cap * 3), info = {}, kindOf = (w, rnd) => { let t = 0; for (let i = 0; i < w.length; i++) t += w[i]; t *= rnd(); for (let i = 0; i < w.length; i++) if ((t -= w[i]) <= 0) return i; return 2; };
    let n = 0, work = 0; const list = [], i0 = Math.floor((cx - half) / WILD), i1 = Math.floor((cx + half) / WILD), j0 = Math.floor((cz - half) / WILD), j1 = Math.floor((cz + half) / WILD);
    for (let j = j0; j <= j1; j++) { for (let i = i0; i <= i1; i++) { const x = (i + 0.5) * WILD, z = (j + 0.5) * WILD, d2 = (x - cx) ** 2 + (z - cz) ** 2; if (d2 > half * half) continue; const t = this.wild(i, j, Math.max(1, Math.sqrt(d2) - 175)); if (t) list.push([d2, t.x, t.z, i, j, 0, t]); } if (j % 6 === 0) yield; }
    { const SB = 4.6, hb = Math.min(this.q.brush, half), a = Math.floor((cx - hb) / SB), b = Math.floor((cx + hb) / SB), c0 = Math.floor((cz - hb) / SB), c1 = Math.floor((cz + hb) / SB); for (let j = c0; j <= c1; j++) for (let i = a; i <= b; i++) { const x = (i + hash2(i, j + 31)) * SB, z = (j + hash2(j, i + 37)) * SB, d2 = (x - cx) ** 2 + (z - cz) ** 2; if (d2 < hb * hb && d2 > 45 * 45) list.push([d2 * 1.6, x, z, i, j, 1]); } }
    list.sort((a, b) => a[0] - b[0]);
    for (const [, x, z, i, j, brush, wt] of list) {
      if (n >= cap) break; if (++work % 200 === 0) yield;
      if (wt) {
        const h = groundH(x, z, info); if (onPad(x, z, 6)) continue; const near = info.d < 50, m = this.mixFor(x, z), R2 = wt.rnd, k = m.burn >= 0 && m.burn < 9 && R2() < 0.5 ? SNAG : kindOf(m.mix, R2), t = this.treeOf(k, wt.cp * (0.72 + R2() * 0.36), m.burn, R2), v = this.kindOf[t.name][0], D2 = this.bake.dims[v.cell]; if (v.cell < 0) continue;
        A[n * 4] = x; A[n * 4 + 1] = h - 0.35; A[n * 4 + 2] = z; A[n * 4 + 3] = Math.atan2(Math.sin(t.yaw), Math.cos(t.yaw)); B[n * 4] = D2[0] * t.s; B[n * 4 + 1] = D2[1] * t.sy + 0.3; B[n * 4 + 2] = v.cell; B[n * 4 + 3] = -Math.min(8000, thinAt(wt.rho)) - (near ? 10000 : 0); C[n * 3] = t.tint[0]; C[n * 3 + 1] = t.tint[1]; C[n * 3 + 2] = t.tint[2]; n++; continue;      // near: the strip along the trail has its own mapped trees, out to where the ring of patches ends
      }
      const la = D.latOf(z), lo = D.lonOf(x), hb = LAND.cover(la, lo); if (hb < 0 || hb === LAND.H.water) continue; const tall = LAND.canopy(la, lo), T = HABS[hb];
      if (brush) {
        if (tall >= 3 || !T.sh.length) continue; const dn = LAND.density(la, lo); if (hash2(i + 5, j + 3) > dn * T.sp[1] * 0.9) continue; let t = hash2(i + 1, j + 8), q = null; for (const [nm, w] of T.sh) if ((t -= w) <= 0) { q = SHRUB[nm]; break; } if (!q) continue; const k0 = this.kindOf[q[0]]; if (!k0 || k0[0].cell < 0) continue;
        const h = groundH(x, z, info); if (info.d < 6 || onPad(x, z, 2)) continue; const k = k0[0], D2 = this.bake.dims[k.cell], s = lerp(q[1], q[2], hash2(i + 7, j)) * 1.25, m = 0.86 + hash2(i + 2, j + 2) * 0.26, tw = q[4] || [1, 1, 1];
        A[n * 4] = x; A[n * 4 + 1] = h - 0.1; A[n * 4 + 2] = z; A[n * 4 + 3] = hash2(i, j + 11) * 6.283; B[n * 4] = D2[0] * s; B[n * 4 + 1] = D2[1] * s * q[3]; B[n * 4 + 2] = k.cell; B[n * 4 + 3] = -8000; C[n * 3] = m * tw[0]; C[n * 3 + 1] = m * tw[1]; C[n * 3 + 2] = m * tw[2]; n++; continue;
      }
    }
    return { A, B, C, n };
  }
  setImpostors({ A, B, C, n }) { const G = this.imp.geometry; for (const [k, v, w] of [['iA', A, 4], ['iB', B, 4], ['iC', C, 3]]) { const a = G.attributes[k]; a.array.set(v.subarray(0, n * w)); a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } G.instanceCount = n; }

  *farJob(px, pz) {
    const cx = Math.round(px / 700) * 700, cz = Math.round(pz / 700) * 700, n = this.nf, P = new Float32Array(n * n * 3), F = new Float32Array(n * n), map = (u) => Math.sign(u) * (2600 * Math.abs(u) + (FAR_HALF - 2600) * Math.pow(Math.abs(u), 2.1));
    for (let j = 0; j < n; j++) {
      const oz = map(j / (n - 1) * 2 - 1), z = cz + oz, lat = D.latOf(z);
      for (let i = 0; i < n; i++) {
        const k = j * n + i, ox = map(i / (n - 1) * 2 - 1), x = cx + ox, lon = D.lonOf(x), d2 = ox * ox + oz * oz; let h = d2 < 2.2e6 ? D.demNear(lat, lon) : D.demFar(lat, lon); if (farBed.fn) h = farBed.fn(x, z, h);
        P[k * 3] = x; P[k * 3 + 1] = h - d2 / CURVE - 2; P[k * 3 + 2] = z; F[k] = h;     // earth curvature, less what the air bends back
      }
      if (j % 12 === 11) yield;
    }
    const g = this.far.geometry; g.attributes.position.array.set(P); g.attributes.aElev.array.set(F); g.attributes.position.needsUpdate = g.attributes.aElev.needsUpdate = true; this.farC = [cx, cz]; VISTA.uRing.value.set(cx, cz, FAR_HALF - 250, 0);
  }
  *hzJob(px, pz) {
    const cx = Math.round(px / 2000) * 2000, cz = Math.round(pz / 2000) * 2000, R = this.hr, A = this.ha, P = new Float32Array((R + 1) * (A + 1) * 3), F = new Float32Array((R + 1) * (A + 1)), r0 = FAR_HALF * 0.86, r1 = 178000;
    for (let r = 0; r <= R; r++) {
      const d = r0 * Math.pow(r1 / r0, r / R);
      for (let a = 0; a <= A; a++) { const t = a / A * Math.PI * 2, x = cx + Math.cos(t) * d, z = cz + Math.sin(t) * d; let h = LAND.hzH(D.latOf(z), D.lonOf(x)); if (!(h === h)) h = 0; const k = r * (A + 1) + a; P[k * 3] = x; P[k * 3 + 1] = h - d * d / CURVE - (r < 5 ? (5 - r) * 14 : 0); P[k * 3 + 2] = z; F[k] = h; }
      if (r % 10 === 9) yield;
    }
    const g = this.hz.geometry; g.attributes.position.array.set(P); g.attributes.aElev.array.set(F); g.attributes.position.needsUpdate = g.attributes.aElev.needsUpdate = true; this.hzC = [cx, cz];
  }
  // run what is waiting: a few milliseconds a frame, or all of it when there is nothing to show yet
  work(ms) {
    const t = performance.now(); for (const k of ['mid', 'far', 'hz']) { const j = this.jobs[k]; if (!j) continue; do { if (j.next().done) { this.jobs[k] = null; break; } } while (ms === 0 || performance.now() - t < ms); if (ms && performance.now() - t >= ms) return; }
  }

  // stream around the player; budget = how many chunks to build this frame
  update(px, pz, s, budget = 1) {
    this.playerMile = s / D.MI;
    if (needsPathIndex(s)) { buildPathIndex(s); this.setVistas(s); }
    const R = this.q.r, k = Math.ceil(R / CH), ko = k + OUT, pcx = Math.floor(px / CH), pcz = Math.floor(pz / CH), all = budget >= 25;
    // nothing was missing last time and you are still on the same patch: look again only every 8th frame
    const spot = pcx + ',' + pcz + ',' + D.frame.id + ',' + this.chunks.size + ',' + this.outer.size, idle = !all && this.still === spot && ++this.nap % 8 !== 0;
    const want = [], out = [];
    if (!idle) for (let j = -ko; j <= ko; j++) for (let i = -ko; i <= ko; i++) {
      const cx = pcx + i, cz = pcz + j, id = cx + ',' + cz, r = Math.max(Math.abs(i), Math.abs(j));
      if (r <= k) { if (!this.chunks.has(id)) want.push([i * i + j * j, id, cx, cz]); continue; }
      const o = this.outer.get(id); if (!this.chunks.has(id) && (!o || o.stale || o.trees)) out.push([i * i + j * j, id, cx, cz]);
    }
    if (!this.strip || Math.hypot(px - this.strip.x, pz - this.strip.z) > 40 || this.strip.id !== D.frame.id) { const set = new Map(); for (let q = 0; q < pts.length; q += 3) { const p = pts[q]; if (Math.max(Math.abs(p.x - px), Math.abs(p.z - pz)) > STRIP) continue; for (const a of [-50, -25, 0, 25, 50]) for (const b of [-50, -25, 0, 25, 50]) { const cx = Math.floor((p.x + a) / CH), cz = Math.floor((p.z + b) / CH); set.set(cx + ',' + cz, [cx, cz]); } } this.strip = { x: px, z: pz, id: D.frame.id, set }; }
    const more = []; if (!idle) for (const [id, [cx, cz]] of this.strip.set) { const o = this.outer.get(id); if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) > ko && (!o || o.stale) && !this.chunks.has(id)) more.push([(cx - pcx) ** 2 + (cz - pcz) ** 2, id, cx, cz, 1]); }
    want.sort((a, b) => a[0] - b[0]);
    const calm = !all && want.length && want[0][0] > 4;                    // only the outer edge is missing: one patch every other frame, the pictures of it are there already
    for (const [, id, cx, cz] of want.slice(0, calm ? ((this.beat = !this.beat) ? 1 : 0) : budget)) { this.chunks.set(id, this.buildChunk(cx, cz)); this.dirty = true; if (this.outer.delete(id)) this.outDirty = true; }
    // the wide ring fills in between, one patch every other frame: there is time, it starts long before anyone gets there
    if (more.length && !out.length && !want.length && (this.tick = !this.tick)) { more.sort((a, b) => a[0] - b[0]); const [, id, cx, cz] = more[0]; this.outer.set(id, this.buildOuter(cx, cz, true)); this.outDirty = true; }
    if (out.length && (all || (!want.length && (this.tick = !this.tick)))) { out.sort((a, b) => a[0] - b[0]); for (const [, id, cx, cz] of out.slice(0, all ? 1e9 : 1)) this.outer.set(id, this.buildOuter(cx, cz)); this.outDirty = true; }
    if (!idle) for (const [id, c] of this.chunks) if (Math.abs(c.cx - pcx) > k + 1 || Math.abs(c.cz - pcz) > k + 1) { this.outer.set(id, this.cards(c)); this.outDirty = true; this.drop(c); this.chunks.delete(id); this.dirty = true; }
    if (!idle) for (const [id, c] of this.outer) if ((Math.abs(c.cx - pcx) > ko + 1 || Math.abs(c.cz - pcz) > ko + 1) && !this.strip.set.has(id)) { this.outer.delete(id); this.outDirty = true; }
    if (this.outDirty) this.setOuter();
    // the hole in the mid terrain = the block of detail chunks that is complete
    if (!idle) {
    let r = 0;
    ring: for (; r <= k; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (!this.chunks.has((pcx + i) + ',' + (pcz + j))) { break ring; }
    r--;
    if (r >= 1) uHole.value.set((pcx - r) * CH, (pcz - r) * CH, (pcx + r + 1) * CH, (pcz + r + 1) * CH); else uHole.value.set(0, 0, 0, 0);
    }
    // how far the real plants reach: fixed numbers, so nothing at the edge ever moves in and out while patches are still being made
    uEdgeR.value = k * CH - 3; { let near = ko * CH; if (out.length) for (const [, , cx, cz] of out) near = Math.min(near, Math.max(Math.abs((cx + 0.5) * CH - px), Math.abs((cz + 0.5) * CH - pz)) - CH / 2); near = Math.max(k * CH, near) - 4; uImp.value = all || near < uImp.value - 60 ? near : uImp.value + clampN(near - uImp.value, -1.5, 0.5); }
    const J = this.jobs, fid = D.frame.id, first = !this.midC || !this.farC || !this.hzC; if (this.fid !== fid) { this.fid = fid; this.jobs = {}; }
    if (!J.mid && (!this.midC || Math.hypot(px - this.midC[0], pz - this.midC[1]) > 170)) this.jobs.mid = this.midJob(px, pz);
    if (!J.far && (!this.farC || Math.hypot(px - this.farC[0], pz - this.farC[1]) > 800)) this.jobs.far = this.farJob(px, pz);
    if (!J.hz && (!this.hzC || Math.hypot(px - this.hzC[0], pz - this.hzC[1]) > 2500)) this.jobs.hz = this.hzJob(px, pz);
    this.vista.update(D.latOf(pz), D.lonOf(px), first); this.work(first ? 0 : want.length ? 2 : 4);
    uGndR.value = this.q.ground;
    { const t = rockType(this.playerMile).bed, v = uRock.value, q = first ? 1 : 0.02; v.x += (t[0] - v.x) * q; v.y += (t[1] - v.y) * q; v.z += (t[2] - v.z) * q; }
    this.verify(px, pz, want.length > 0);
    if (!idle) { this.nap = 0; this.still = want.length || out.length || more.length ? '' : pcx + ',' + pcz + ',' + D.frame.id + ',' + this.chunks.size + ',' + this.outer.size; }
    if (this.dirty) { this.compose(); this.dirty = false; }
    return Math.max(0, want.length - budget);
  }
}
export function onRoad(x, z, m = 0.5) { for (const p of pads) if (p.road && Math.hypot(x - p.x, z - p.z) < p.r + m) return true; return false; }
function onPad(x, z, m) { if (LAND.waterK(D.latOf(z), D.lonOf(x)) > 0.4) return true; for (const p of pads) if (p.avoid ? p.avoid(x, z, m) : Math.hypot(x - p.x, z - p.z) < p.r + m) return true; return false; }
